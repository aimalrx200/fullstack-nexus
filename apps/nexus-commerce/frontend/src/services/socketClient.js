// apps/nexus-commerce/frontend/src/services/socketClient.js

import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";

let socket = null;

export const getSocket = () => {
  if (!socket && typeof window !== "undefined") {
    socket = io(SOCKET_URL, {
      withCredentials: true,
      autoConnect: false,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
  }
  return socket;
};

/**
 * Disconnects and reconnects the socket with fresh browser cookies.
 * Call this when a user logs in or out.
 */
export const reconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket.connect();
  }
};

/**
 * Completely terminates the active socket connection.
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
  }
};
