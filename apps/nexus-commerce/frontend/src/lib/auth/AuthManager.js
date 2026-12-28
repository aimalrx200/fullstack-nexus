import { AUTH_CHANNELS } from "../../config/constants";
import { queryClient } from "../../config/queryClient";
import { queryKeys } from "../api/queryKeys";

const isAuthMeQuery = (queryKey) =>
  Array.isArray(queryKey) &&
  queryKey.length === 2 &&
  queryKey[0] === "auth" &&
  queryKey[1] === "me";

/**
 * Clears all cached session data while keeping the ["auth", "me"] query entry
 * intact so mounted useAuth() observers (RoleGuard, ProtectedRoute, AdminLayout)
 * stay subscribed and redirect to /login immediately in every tab.
 */
export const clearSessionCache = () => {
  queryClient.cancelQueries();
  queryClient.removeQueries({
    predicate: (query) => !isAuthMeQuery(query.queryKey),
  });
  queryClient.setQueryData(queryKeys.auth.me(), null);
};

/**
 * Cross-Tab Session Synchronizer using BroadcastChannel API
 * Ensures logging in or out in one tab instantly updates all other open tabs.
 * Cache invalidation/clearing is handled ONCE here per tab (not in every useAuth instance).
 */
class AuthManagerSingleton {
  constructor() {
    this.channel =
      typeof window !== "undefined" && "BroadcastChannel" in window
        ? new BroadcastChannel(AUTH_CHANNELS.CROSS_TAB)
        : null;

    this.listeners = new Set();

    if (this.channel) {
      this.channel.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === "AUTH_LOGIN") {
          if (payload) {
            queryClient.setQueryData(queryKeys.auth.me(), payload);
          }
          queryClient.invalidateQueries();
        } else if (type === "AUTH_REFRESHED") {
          queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
        } else if (type === "AUTH_EMAIL_VERIFIED") {
          queryClient.setQueryData(queryKeys.auth.me(), (old) =>
            old ? { ...old, isEmailVerified: true } : old,
          );
        } else if (type === "AUTH_LOGOUT") {
          clearSessionCache();
        }
        this.listeners.forEach((callback) => {
          try {
            callback(type, payload);
          } catch (err) {
            console.error("AuthManager listener callback error:", err);
          }
        });
      };
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyLoginSuccess(user) {
    if (this.channel) {
      this.channel.postMessage({ type: "AUTH_LOGIN", payload: user });
    }
  }

  notifyRefreshSuccess() {
    if (this.channel) {
      this.channel.postMessage({ type: "AUTH_REFRESHED", payload: null });
    }
  }

  notifyEmailVerified() {
    if (this.channel) {
      this.channel.postMessage({ type: "AUTH_EMAIL_VERIFIED", payload: null });
    }
    this.listeners.forEach((callback) => {
      try {
        callback("AUTH_EMAIL_VERIFIED", null);
      } catch (err) {
        console.error("AuthManager listener callback error:", err);
      }
    });
  }

  notifySessionTerminated() {
    // Broadcast to other tabs
    if (this.channel) {
      this.channel.postMessage({ type: "AUTH_LOGOUT", payload: null });
    }
    // Also notify current tab subscribers (e.g. reset lastBroadcastUserId in useAuth)
    // BroadcastChannel.postMessage never fires on the originating tab.
    this.listeners.forEach((callback) => {
      try {
        callback("AUTH_LOGOUT", null);
      } catch (err) {
        console.error("AuthManager listener callback error:", err);
      }
    });
  }
}

export const AuthManager = new AuthManagerSingleton();
