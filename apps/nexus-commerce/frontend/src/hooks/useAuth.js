// apps/nexus-commerce/frontend/src/hooks/useAuth.js

import { useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../lib/api/authApi";
import { cartApi } from "../lib/api/cartApi";
import { queryKeys } from "../lib/api/queryKeys";
import { AuthManager } from "../lib/auth/AuthManager";
import { STORAGE_KEYS } from "../config/constants";
import { toast } from "sonner";

const AUTH_MERGE_COOLDOWN_MS = 5000;
let activeAuthMergePromise = null;
// Module-scoped so mounting additional components that call useAuth()
// doesn't falsely re-broadcast AUTH_LOGIN to every other open tab.
let lastBroadcastUserId = null;

export function useAuth() {
  const queryClient = useQueryClient();

  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch: refetchUser,
  } = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: authApi.getMe,
    retry: false,
    retryOnMount: false,
    refetchInterval: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const user = data || null;
  const isAuthenticated = Boolean(data);
  const isInitialized = !isLoading;

  const triggerGuestCartMerge = useCallback(async () => {
    const guestId = localStorage.getItem(STORAGE_KEYS.GUEST_SESSION_ID);
    if (!guestId) return;

    const lastMergedAt = Number(
      localStorage.getItem("nexus_cart_merged_at") || 0,
    );
    if (Date.now() - lastMergedAt < AUTH_MERGE_COOLDOWN_MS) return;

    if (activeAuthMergePromise) return;

    localStorage.setItem("nexus_cart_merged_at", String(Date.now()));

    activeAuthMergePromise = cartApi
      .mergeGuestCart(guestId)
      .then((mergedData) => {
        if (mergedData?.cart) {
          queryClient.invalidateQueries({ queryKey: queryKeys.cart.current() });
        }
        localStorage.removeItem(STORAGE_KEYS.GUEST_SESSION_ID);
        return mergedData;
      })
      .catch((err) => {
        console.warn("Guest cart auto-merge skipped:", err);
      })
      .finally(() => {
        activeAuthMergePromise = null;
      });

    await activeAuthMergePromise;
  }, [queryClient]);

  useEffect(() => {
    const currentId = user?._id || null;

    if (currentId && lastBroadcastUserId !== currentId) {
      // User just logged in (this tab) — merge guest cart + broadcast once to other tabs
      lastBroadcastUserId = currentId;
      triggerGuestCartMerge();
      AuthManager.notifyLoginSuccess(user);
    }

    if (!currentId) {
      lastBroadcastUserId = null;
    }
  }, [user, triggerGuestCartMerge]);

  useEffect(() => {
    const unsubscribe = AuthManager.subscribe((type, payload) => {
      if (type === "AUTH_LOGIN") {
        // Prevent echoing AUTH_LOGIN back to the originating tab
        lastBroadcastUserId = payload?._id || null;
        triggerGuestCartMerge();
      } else if (type === "AUTH_LOGOUT") {
        lastBroadcastUserId = null;
      }
      // Cache set/invalidate/clear is handled once per tab in AuthManager.js
    });

    return unsubscribe;
  }, [triggerGuestCartMerge]);

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.auth.me(), null);
      AuthManager.notifySessionTerminated();
      toast.success("Signed out successfully");
    },
    onError: () => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.auth.me(), null);
      AuthManager.notifySessionTerminated();
    },
  });

  const demoLoginMutation = useMutation({
    mutationFn: (role) => authApi.demoLogin(role),
    onSuccess: (d) => {
      queryClient.setQueryData(queryKeys.auth.me(), d.user);
      queryClient.invalidateQueries();
      triggerGuestCartMerge();
      toast.success(d.message || `Signed in as Demo ${d.user.role}`);
    },
  });

  const role = user?.role || "customer";
  const isSuperAdmin = role === "super_admin";
  const isMerchantAdmin = role === "merchant_admin" || isSuperAdmin;
  const isSupportAgent = role === "support_agent" || isMerchantAdmin;
  const isStaff = isSupportAgent || isMerchantAdmin || isSuperAdmin;
  const isAdmin = isMerchantAdmin;
  const isEmailVerified = Boolean(user?.isEmailVerified);

  const markVerified = useCallback(
    () =>
      queryClient.setQueryData(queryKeys.auth.me(), (old) =>
        old ? { ...old, isEmailVerified: true } : old,
      ),
    [queryClient],
  );

  return {
    user,
    isAuthenticated,
    isInitialized,
    isLoading,
    isFetching,
    isError: isError ?? false,
    role,
    isSuperAdmin,
    isMerchantAdmin,
    isSupportAgent,
    isStaff,
    isAdmin,
    isEmailVerified,
    logout: useCallback(async () => {
      try {
        await logoutMutation.mutateAsync();
      } catch {
        // Handled in mutation onError
      }
    }, [logoutMutation]),
    demoLogin: useCallback(
      async (r) => {
        const d = await demoLoginMutation.mutateAsync(r);
        return d.user;
      },
      [demoLoginMutation],
    ),
    isLoggingOut: logoutMutation.isPending,
    isDemoLoggingIn: demoLoginMutation.isPending,
    markVerified,
    refetchUser,
    triggerGuestCartMerge,
  };
}
