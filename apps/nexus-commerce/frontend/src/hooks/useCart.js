// apps/nexus-commerce/frontend/src/hooks/useCart.js

import { useEffect, useCallback, useMemo, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./useAuth";
import {
  setCartState,
  openCartDrawer,
  closeCartDrawer,
  toggleCartDrawer,
  clearCartState,
} from "../redux/slices/cartSlice";
import {
  selectCartItems,
  selectCartItemCount,
  selectCartTotals,
  selectAppliedCoupon,
  selectIsCartDrawerOpen,
  selectActiveCartDisplayTotal,
} from "../redux/selectors/cartSelectors";
import { cartApi } from "../lib/api/cartApi";
import { queryKeys } from "../lib/api/queryKeys";
import { toast } from "sonner";

const EMPTY_CART_RESPONSE = {
  success: true,
  cart: { _id: null, items: [] },
  totals: {
    subtotalUSD: 0,
    subtotalPKR: 0,
    discountUSD: 0,
    discountPKR: 0,
    totalUSD: 0,
    totalPKR: 0,
    itemCount: 0,
  },
};

/**
 * Per-user in-flight merge tracker.
 * Keyed by userId so different users in the same tab don't collide
 * (e.g. sequential demo login flows), while the SAME user's concurrent
 * `useCart` instances all share a single in-flight promise.
 */
const mergeInFlightByUser = new Map();

const MERGE_COOLDOWN_MS = 5000;

export function useCart() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isInitialized } = useAuth();

  const cartId = useSelector((state) => state.cart.cartId);
  const items = useSelector(selectCartItems);
  const itemCount = useSelector(selectCartItemCount);
  const totals = useSelector(selectCartTotals);
  const appliedCoupon = useSelector(selectAppliedCoupon);
  const isCartDrawerOpen = useSelector(selectIsCartDrawerOpen);
  const displayTotal = useSelector(selectActiveCartDisplayTotal);

  const userId = user?._id || user?.id;

  const cartQueryKey = useMemo(
    () => [...queryKeys.cart.current(), isAuthenticated ? userId : "guest"],
    [isAuthenticated, userId],
  );

  // ⚡ Ref to keep cartQueryKey fresh inside the merge effect WITHOUT listing
  // cartQueryKey as a dependency — otherwise the effect re-fires every time
  // user._id changes (initial fetch → enrichment), which is one root cause of
  // the 8-merge storm.
  const cartQueryKeyRef = useRef(cartQueryKey);
  useEffect(() => {
    cartQueryKeyRef.current = cartQueryKey;
  }, [cartQueryKey]);

  // Sync Cart with Backend
  const {
    isLoading: isCartLoading,
    isFetching: isCartFetching,
    data: cartQueryData,
  } = useQuery({
    queryKey: cartQueryKey,
    queryFn: () => cartApi.getCart(),
    enabled: isInitialized,
    staleTime: 1000 * 60 * 2,
  });

  // Keep Redux in sync with React Query
  useEffect(() => {
    if (cartQueryData) {
      dispatch(setCartState(cartQueryData));
    }
  }, [cartQueryData, dispatch]);

  // ⚡ AUTO-MERGE GUEST CART ON LOGIN — deduplicated per-user
  useEffect(() => {
    if (!isAuthenticated || !isInitialized) return;

    // Wait until userId is fully resolved. Earlier code used `isAuthenticated`
    // alone as the gate — but user._id can be transiently undefined right after
    // login, causing re-fires when it resolves.
    if (!userId) return;

    const guestSessionId = localStorage.getItem("nexus_guest_session_id");
    if (!guestSessionId) return;

    // Belt-and-suspenders: short cooldown via localStorage.
    // Prevents tight retry loops if the effect re-fires with stale state
    // (e.g. React StrictMode, user object rehydration).
    const lastMergedAt = Number(
      localStorage.getItem("nexus_cart_merged_at") || 0,
    );
    if (Date.now() - lastMergedAt < MERGE_COOLDOWN_MS) return;

    // Per-user in-flight guard
    if (mergeInFlightByUser.has(userId)) return;

    const promise = cartApi
      .mergeGuestCart(guestSessionId)
      .then((data) => {
        localStorage.removeItem("nexus_guest_session_id");
        localStorage.setItem("nexus_cart_merged_at", String(Date.now()));
        dispatch(setCartState(data));
        queryClient.setQueryData(cartQueryKeyRef.current, data);
        queryClient.invalidateQueries({ queryKey: queryKeys.cart.current() });
        return data;
      })
      .catch((err) => {
        console.error("Cart auto-merge error:", err);
        // Also set cooldown on failure — prevents rapid retry storms if the
        // API is persistently erroring (e.g. 401 from stale cookie)
        localStorage.setItem("nexus_cart_merged_at", String(Date.now()));
      })
      .finally(() => {
        mergeInFlightByUser.delete(userId);
      });

    mergeInFlightByUser.set(userId, promise);
  }, [isAuthenticated, isInitialized, userId, dispatch, queryClient]);

  const addToCartMutation = useMutation({
    mutationFn: cartApi.addToCart,
    onSuccess: (data) => {
      dispatch(setCartState(data));
      queryClient.setQueryData(cartQueryKey, data);
      toast.success("Added to shopping bag", {
        description: "Items reserved during checkout.",
      });
      dispatch(openCartDrawer());
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to add item to bag");
    },
  });

  const updateQuantityMutation = useMutation({
    mutationFn: cartApi.updateQuantity,
    onSuccess: (data) => {
      dispatch(setCartState(data));
      queryClient.setQueryData(cartQueryKey, data);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to update quantity");
    },
  });

  const removeFromCartMutation = useMutation({
    mutationFn: cartApi.removeFromCart,
    onSuccess: (data) => {
      dispatch(setCartState(data));
      queryClient.setQueryData(cartQueryKey, data);
      toast.info("Item removed from bag");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to remove item");
    },
  });

  const applyCouponMutation = useMutation({
    mutationFn: cartApi.applyCoupon,
    onSuccess: (data) => {
      dispatch(setCartState(data));
      queryClient.setQueryData(cartQueryKey, data);
      toast.success(data.message || "Coupon applied successfully!");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Invalid coupon code");
    },
  });

  const clearCart = useCallback(() => {
    dispatch(clearCartState());
    queryClient.setQueryData(cartQueryKey, EMPTY_CART_RESPONSE);
    queryClient.invalidateQueries({ queryKey: queryKeys.cart.current() });
  }, [dispatch, queryClient, cartQueryKey]);

  return {
    cartId: cartId || cartQueryData?.cart?._id || null,
    items,
    itemCount,
    totals,
    appliedCoupon,
    isCartDrawerOpen,
    displayTotal,
    isCartLoading: !isInitialized || isCartLoading || isCartFetching,
    openCart: () => dispatch(openCartDrawer()),
    closeCart: () => dispatch(closeCartDrawer()),
    toggleCart: () => dispatch(toggleCartDrawer()),
    clearCart,
    addToCart: (variantId, quantity = 1) =>
      addToCartMutation.mutate({ variantId, quantity }),
    updateQuantity: (variantId, quantity) =>
      updateQuantityMutation.mutate({ variantId, quantity }),
    removeFromCart: (variantId) => removeFromCartMutation.mutate(variantId),
    applyCoupon: (code) => applyCouponMutation.mutate(code),
    isUpdatingCart:
      addToCartMutation.isPending ||
      updateQuantityMutation.isPending ||
      removeFromCartMutation.isPending ||
      applyCouponMutation.isPending,
  };
}
