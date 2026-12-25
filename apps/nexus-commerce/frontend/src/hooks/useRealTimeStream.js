// apps/nexus-commerce/frontend/src/hooks/useRealTimeStream.js
import { useEffect, useRef, useState, useCallback } from "react";
import { getSocket } from "../services/socketClient";
import { env } from "../config/env";

const API_BASE_URL = env.VITE_API_URL || "/api/v1";
const IS_PROD = import.meta.env.PROD || env.VITE_APP_ENV === "production";

export function useRealTimeStream({
  channelType,
  id = "",
  events = {},
  enabled = true,
  onReconnect, // optional callback invoked on SSE reconnect (Vercel gap catch-up)
  email = "",
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);

  const eventsRef = useRef(events);
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  const onReconnectRef = useRef(onReconnect);
  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  const isConnectedRef = useRef(false);
  const hasConnectedOnceRef = useRef(false);

  const updateConnectionState = useCallback((status) => {
    isConnectedRef.current = status;
    setIsConnected(status);
  }, []);

  const getStreamUrl = useCallback(() => {
    let guestSessionId = "";
    if (typeof window !== "undefined") {
      guestSessionId =
        localStorage.getItem("nexus_guest_session_id") ||
        sessionStorage.getItem("nexus_client_instance_id") ||
        "";
    }
    const queryParams = new URLSearchParams();
    if (guestSessionId) queryParams.set("guestSessionId", guestSessionId);
    if (email) queryParams.set("email", email);
    const queryStr = queryParams.toString() ? `?${queryParams.toString()}` : "";

    switch (channelType) {
      case "admin":
        return `${API_BASE_URL}/stream/admin`;
      case "order":
        return `${API_BASE_URL}/stream/orders/${id}${queryStr}`;
      case "product":
        return `${API_BASE_URL}/stream/products/${id}`;
      case "chat":
        return `${API_BASE_URL}/stream/chat/${id}${queryStr}`;
      default:
        return null;
    }
  }, [channelType, id, email]);

  useEffect(() => {
    if (!enabled) return;

    // ⚡ PRODUCTION: Server-Sent Events (Vercel)
    if (IS_PROD) {
      const streamUrl = getStreamUrl();
      if (!streamUrl) return;

      let eventSource = null;

      const connectSSE = () => {
        try {
          if (eventSource) eventSource.close();
          eventSource = new EventSource(streamUrl, { withCredentials: true });

          eventSource.onopen = () => {
            updateConnectionState(true);
          };

          // Server sends `event: connected` at stream start (with `retry: 500`
          // sent inline). EventSource auto-reconnects after the retry interval
          // when the Vercel function hits maxDuration.
          eventSource.addEventListener("connected", () => {
            const wasReconnect = hasConnectedOnceRef.current;
            hasConnectedOnceRef.current = true;
            updateConnectionState(true);

            // Catch up on events missed during the reconnect gap
            if (wasReconnect && onReconnectRef.current) {
              try {
                onReconnectRef.current();
              } catch (err) {
                console.error("onReconnect callback error:", err);
              }
            }
          });

          Object.keys(eventsRef.current).forEach((eventName) => {
            eventSource.addEventListener(eventName, (e) => {
              try {
                const parsed = JSON.parse(e.data);
                setLastEvent({
                  type: eventName,
                  data: parsed,
                  timestamp: Date.now(),
                });
                const handler = eventsRef.current[eventName];
                if (handler) handler(parsed);
              } catch (err) {
                console.error(
                  `Error processing SSE event "${eventName}":`,
                  err,
                );
              }
            });
          });

          eventSource.onerror = () => {
            updateConnectionState(false);
            // ⚡ DO NOT call eventSource.close() — that stops auto-reconnect.
            // ⚡ DO NOT manually reconnect — EventSource uses the server's
            // `retry:` value (500ms) to reconnect after the Vercel function
            // maxDuration closes the stream.
          };
        } catch (err) {
          console.error("SSE connection creation failed:", err);
        }
      };

      connectSSE();

      return () => {
        if (eventSource) eventSource.close();
        updateConnectionState(false);
        hasConnectedOnceRef.current = false;
      };
    }

    // ⚡ DEVELOPMENT: Socket.IO
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const onConnect = () => {
      updateConnectionState(true);
      if (channelType === "admin") socket.emit("admin:join_order_stream");
      if (channelType === "order" && id) {
        const guestSessionId =
          typeof window !== "undefined"
            ? localStorage.getItem("nexus_guest_session_id") || ""
            : "";
        socket.emit("order:subscribe_tracking", {
          orderId: id,
          guestSessionId,
          email,
        });
      }
      if (channelType === "product" && id)
        socket.emit("product:subscribe_stock", { productId: id });
      if (channelType === "chat" && id)
        socket.emit("chat:join", { conversationId: id });
    };

    const onDisconnect = () => updateConnectionState(false);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    if (socket.connected) onConnect();

    Object.keys(eventsRef.current).forEach((eventName) => {
      socket.on(eventName, (data) => {
        setLastEvent({ type: eventName, data, timestamp: Date.now() });
        const handler = eventsRef.current[eventName];
        if (handler) handler(data);
      });
    });

    return () => {
      if (channelType === "admin") socket.emit("admin:leave_order_stream");
      if (channelType === "order" && id)
        socket.emit("order:unsubscribe_tracking", { orderId: id });
      if (channelType === "product" && id)
        socket.emit("product:unsubscribe_stock", { productId: id });
      if (channelType === "chat" && id)
        socket.emit("chat:leave", { conversationId: id });

      Object.keys(eventsRef.current).forEach((eventName) => {
        socket.off(eventName);
      });
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      updateConnectionState(false);
    };
  }, [channelType, id, enabled, getStreamUrl, updateConnectionState]);

  return { isConnected, lastEvent };
}
