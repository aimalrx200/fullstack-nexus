// apps/nexus-commerce/frontend/src/hooks/useRealTimeStream.js
import { useEffect, useRef, useState, useCallback } from "react";
import { env } from "../config/env";

const API_BASE_URL = env.VITE_API_URL || "/api/v1";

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
              console.error(`Error processing SSE event "${eventName}":`, err);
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

    const closeSSE = () => {
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
      updateConnectionState(false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Pause SSE in background tabs so Vercel instances aren't pinned 24/7
        closeSSE();
      } else {
        connectSSE();
      }
    };

    if (typeof document === "undefined" || !document.hidden) {
      connectSSE();
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      }
      closeSSE();
      hasConnectedOnceRef.current = false;
    };
  }, [channelType, id, enabled, getStreamUrl, updateConnectionState]);

  return { isConnected, lastEvent };
}
