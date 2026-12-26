// apps/nexus-commerce/frontend/src/hooks/useCart.js

import { useEffect, useCallback, useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./useAuth";
import {
  openCartDrawer,
  closeCartDrawer,
  toggleCartDrawer,
} from "../redux/slices/uiSlice";
import { cartApi } from "../lib/api/cartApi";
import { queryKeys } from "../lib/api/queryKeys";
import { toast } from "sonner";

const mergeInFlightByUser = new Map();

const EMPTY_TOTALS = {
  subtotalUSD: 0,
  subtotalPKR: 0,
  discountUSD: 0,
  discountPKR: 0,
  totalUSD: 0,
  totalPKR: 0,
  itemCount: 0,
};

const EMPTY_CART_RESPONSE = {
  success: true,
  cart: { _id: null, items: [] },
  totals: EMPTY_TOTALS,
};

export function useCart() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isInitialized } = useAuth();

  const isCartDrawerOpen = useSelector((s) => s.ui.isCartDrawerOpen);
  const activeCurrency = useSelector((s) => s.currency.activeCurrency);

  const userId = user?._id || user?.id;

  const cartQueryKey = useMemo(
    () => [...queryKeys.cart.current(), isAuthenticated ? userId : "guest"],
    [isAuthenticated, userId],
  );

  const {
    isLoading: isCartLoading,
    isFetching: isCartFetching,
    data,
  } = useQuery({
    queryKey: cartQueryKey,
    queryFn: cartApi.getCart,
    enabled: isInitialized,
    staleTime: 120000,
  });

  useEffect(() => {
    if (!isAuthenticated || !isInitialized || !userId) return;

    const guestId = localStorage.getItem("nexus_guest_session_id");
    if (!guestId) return;

    if (mergeInFlightByUser.has(userId)) return;

    const mergePromise = cartApi
      .mergeGuestCart(guestId)
      .then((response) => {
        queryClient.setQueryData(cartQueryKey, response);
        localStorage.removeItem("nexus_guest_session_id");
      })
      .catch((err) => {
        console.warn("Cart auto-merge error:", err);
      })
      .finally(() => {
        mergeInFlightByUser.delete(userId);
      });

    mergeInFlightByUser.set(userId, mergePromise);
  }, [isAuthenticated, isInitialized, userId, cartQueryKey, queryClient]);

  const items = data?.cart?.items || [];
  const totals = data?.totals || EMPTY_TOTALS;
  const itemCount =
    items.length === 0
      ? 0
      : (totals.itemCount ??
        items.reduce((acc, item) => acc + (item.quantity || 1), 0));
  const appliedCoupon = data?.cart?.appliedCoupon || null;

  const displayTotal = useMemo(() => {
    const isPKR = activeCurrency === "PKR";
    return {
      currency: activeCurrency,
      symbol: isPKR ? "₨" : "$",
      subtotal: isPKR ? totals.subtotalPKR : totals.subtotalUSD,
      discount: isPKR ? totals.discountPKR : totals.discountUSD,
      total: isPKR ? totals.totalPKR : totals.totalUSD,
    };
  }, [activeCurrency, totals]);

  const addToCartMutation = useMutation({
    mutationFn: cartApi.addToCart,
    onSuccess: (response) => {
      queryClient.setQueryData(cartQueryKey, response);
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
    onSuccess: (response) => {
      queryClient.setQueryData(cartQueryKey, response);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to update quantity");
    },
  });

  const removeFromCartMutation = useMutation({
    mutationFn: cartApi.removeFromCart,
    onSuccess: (response) => {
      queryClient.setQueryData(cartQueryKey, response);
      toast.info("Item removed from bag");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to remove item");
    },
  });

  const applyCouponMutation = useMutation({
    mutationFn: cartApi.applyCoupon,
    onSuccess: (response) => {
      queryClient.setQueryData(cartQueryKey, response);
      toast.success(response.message || "Coupon applied successfully!");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Invalid coupon code");
    },
  });

  const clearCart = useCallback(() => {
    queryClient.setQueryData(cartQueryKey, EMPTY_CART_RESPONSE);
    queryClient.invalidateQueries({ queryKey: queryKeys.cart.current() });
  }, [queryClient, cartQueryKey]);

  return {
    cartId: data?.cart?._id || null,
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
