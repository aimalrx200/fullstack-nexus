// apps/nexus-commerce/frontend/src/pages/storefront/AccountPage.jsx

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { usePasskey } from "../../hooks/usePasskey";
import { useDelayedLoading } from "../../hooks/useDelayedLoading";
import { authApi } from "../../lib/api/authApi";
import { orderApi } from "../../lib/api/orderApi";
import { queryKeys } from "../../lib/api/queryKeys";
import { OrderSummaryCard } from "../../components/storefront/orders/OrderSummaryCard";
import { OrderCardSkeleton } from "../../components/feedback/OrderCardSkeleton";
import { AddressFormModal } from "../../components/storefront/account/AddressFormModal";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { CurrencySwitcher } from "../../components/common/CurrencySwitcher";
import { ThemeSelector } from "../../components/common/ThemeSelector";
import {
  Package,
  MapPin,
  Plus,
  Edit2,
  Trash2,
  Home,
  Building2,
  Briefcase,
  Fingerprint,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";

export function AccountPage() {
  const queryClient = useQueryClient();
  const { user, isEmailVerified } = useAuth();
  const { registerPasskey, isPasskeyLoading, isSupported } = usePasskey();
  const userId = user?._id || user?.id;

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [removingPasskeyId, setRemovingPasskeyId] = useState(null);

  const passkeys = user?.passkeys || [];

  const deletePasskeyMutation = useMutation({
    mutationFn: (passkeyId) => authApi.deletePasskey(passkeyId),
    onMutate: (passkeyId) => {
      setRemovingPasskeyId(passkeyId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      toast.success("Passkey removed.");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to remove passkey.");
    },
    onSettled: () => {
      setRemovingPasskeyId(null);
    },
  });

  // 1. Fetch Past Orders
  const { data: ordersData, isLoading: isLoadingOrders } = useQuery({
    queryKey: queryKeys.orders.customerList(userId),
    queryFn: () => orderApi.getCustomerOrders(),
    enabled: Boolean(userId),
    refetchOnMount: "always",
    refetchOnWindowFocus: true, // fresh when user comes back to the tab
    refetchOnReconnect: true,
  });

  // 2. Fetch Customer Addresses
  const { data: addresses = [] } = useQuery({
    queryKey: queryKeys.auth.addresses(userId),
    queryFn: () => authApi.getAddresses(),
    enabled: Boolean(userId),
    placeholderData: user?.addresses || [],
  });

  const showSkeleton = useDelayedLoading(isLoadingOrders, {
    delay: 120,
    minDuration: 3000,
  });

  // 3. Add / Edit Address Mutation
  const saveAddressMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingAddress?._id) {
        return await authApi.updateAddress(editingAddress._id, payload);
      }
      return await authApi.addAddress(payload);
    },
    onSuccess: (updatedAddresses) => {
      queryClient.setQueryData(
        queryKeys.auth.addresses(userId),
        updatedAddresses,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });

      if (user) {
        queryClient.setQueryData(queryKeys.auth.me(), {
          ...user,
          addresses: updatedAddresses,
        });
      }

      setIsAddressModalOpen(false);
      setEditingAddress(null);
      toast.success(
        editingAddress ? "Address updated!" : "New address saved to book!",
      );
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to save address.");
    },
  });

  // 4. Delete Address Mutation
  const deleteAddressMutation = useMutation({
    mutationFn: (addressId) => authApi.deleteAddress(addressId),
    onSuccess: (updatedAddresses) => {
      queryClient.setQueryData(
        queryKeys.auth.addresses(userId),
        updatedAddresses,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });

      if (user) {
        queryClient.setQueryData(queryKeys.auth.me(), {
          ...user,
          addresses: updatedAddresses,
        });
      }

      toast.info("Address removed from book.");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Failed to delete address.");
    },
  });

  const getLabelIcon = (lbl) => {
    const clean = lbl?.toLowerCase();
    if (clean === "office" || clean === "work") return Briefcase;
    if (clean === "apartment") return Building2;
    return Home;
  };

  const roleBadge = {
    super_admin: { label: "SUPER ADMIN", variant: "brand" },
    merchant_admin: { label: "MERCHANT ADMIN", variant: "brand" },
    support_agent: { label: "SUPPORT AGENT", variant: "brand" },
    customer: { label: "VIP SHOPPER", variant: "glow" },
  }[user?.role] || { label: "SHOPPER", variant: "glow" };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Profile Header */}
      <div className="p-6 rounded-3xl bg-surface-card border border-border-main flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary font-bold text-xl font-mono">
            {user?.name ? user.name[0].toUpperCase() : "U"}
          </div>
          <div className="space-y-0.5">
            <h1 className="text-lg font-bold text-text-main">{user?.name}</h1>
            <p className="text-xs text-text-muted font-mono">{user?.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isEmailVerified ? "success" : "warning"} size="sm">
            {isEmailVerified ? "EMAIL VERIFIED" : "UNVERIFIED"}
          </Badge>
          <Badge variant={roleBadge.variant} size="sm">
            {roleBadge.label}
          </Badge>
          {passkeys.length > 0 && (
            <Badge variant="brand" size="sm">
              <Fingerprint className="w-3.5 h-3.5 mr-1 inline" />
              {passkeys.length} PASSKEY(S)
            </Badge>
          )}
        </div>
      </div>

      {/* Display Preferences Section */}
      <div className="p-5 rounded-3xl bg-surface-card border border-border-main flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-text-main flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-brand-primary" />
            <span>Display Preferences</span>
          </h2>
          <p className="text-xs text-text-muted">
            Customize your preferred store currency and color theme.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-text-muted">
              Currency
            </span>
            <CurrencySwitcher />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-text-muted">Theme</span>
            <ThemeSelector showLabels />
          </div>
        </div>
      </div>

      {/* Passkey Management Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-text-main flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-brand-primary" />
              <span>Passkeys & Biometric Sign-In</span>
            </h2>
            <p className="text-xs text-text-muted">
              Sign in passwordlessly with Touch ID, Face ID, or Windows Hello.
            </p>
          </div>

          {isSupported && (
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              isLoading={isPasskeyLoading}
              onClick={async () => {
                const res = await registerPasskey({
                  email: user?.email,
                  name: user?.name,
                });
                if (res?.success) {
                  queryClient.invalidateQueries({
                    queryKey: queryKeys.auth.me(),
                  });
                }
              }}
            >
              Add Passkey to This Device
            </Button>
          )}
        </div>

        {isPasskeyLoading && passkeys.length === 0 ? (
          <div className="p-6 rounded-2xl bg-surface-card border border-border-main text-center text-xs text-text-muted font-mono">
            Registering passkey...
          </div>
        ) : passkeys.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-card border border-border-main text-center text-xs text-text-muted space-y-3">
            <p className="font-mono">
              {isSupported
                ? "No passkeys registered yet. Add one for faster, phishing-resistant sign-in."
                : "Passkeys are not supported on this browser or device."}
            </p>
            {isSupported && (
              <Button
                variant="primary"
                size="sm"
                icon={Fingerprint}
                isLoading={isPasskeyLoading}
                onClick={async () => {
                  const res = await registerPasskey({
                    email: user?.email,
                    name: user?.name,
                  });
                  if (res?.success) {
                    queryClient.invalidateQueries({
                      queryKey: queryKeys.auth.me(),
                    });
                  }
                }}
              >
                Add Passkey to This Device
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {passkeys.map((pk, idx) => (
              <div
                key={pk.id || idx}
                className="p-4 rounded-2xl bg-surface-card border border-border-main flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                      <Fingerprint className="w-3.5 h-3.5 text-brand-primary" />
                      <span>
                        {pk.deviceType === "multiDevice"
                          ? "Synced Passkey"
                          : "Device Passkey"}
                      </span>
                    </span>
                    {pk.backedUp && (
                      <Badge variant="success" size="sm">
                        BACKED UP
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-text-muted space-y-0.5 font-mono">
                    <p>
                      Added:{" "}
                      {pk.createdAt
                        ? new Date(pk.createdAt).toLocaleDateString()
                        : "Unknown"}
                    </p>
                    {pk.transports?.length > 0 && (
                      <p className="text-[11px] text-text-faint">
                        {pk.transports.join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-border-subtle flex items-center justify-end">
                  <button
                    type="button"
                    disabled={removingPasskeyId === pk.id}
                    onClick={() => deletePasskeyMutation.mutate(pk.id)}
                    className="min-h-8 px-2.5 rounded-lg text-text-faint hover:text-rose-400 hover:bg-rose-500/10 text-xs flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>
                      {removingPasskeyId === pk.id ? "Removing..." : "Remove"}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved Address Book Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-text-main flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand-primary" />
              <span>Saved Delivery Addresses</span>
            </h2>
            <p className="text-xs text-text-muted">
              Used for 1-click checkout and automated GPS dispatch calculations.
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingAddress(null);
              setIsAddressModalOpen(true);
            }}
          >
            Add Address
          </Button>
        </div>

        {addresses.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-card border border-border-main text-center text-xs text-text-muted space-y-3">
            <p className="font-mono">
              No saved addresses found. Add an address to speed up checkout.
            </p>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingAddress(null);
                setIsAddressModalOpen(true);
              }}
            >
              Add Your First Address
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {addresses.map((addr) => {
              const LabelIcon = getLabelIcon(addr.label);
              return (
                <div
                  key={addr._id}
                  className={`p-4 rounded-2xl bg-surface-card border transition-all flex flex-col justify-between space-y-3 ${
                    addr.isDefault
                      ? "border-brand-primary/50 shadow-md shadow-brand-primary/5"
                      : "border-border-main"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                        <LabelIcon className="w-3.5 h-3.5 text-brand-primary" />
                        <span>{addr.label || "Home"}</span>
                      </span>

                      {addr.isDefault && (
                        <Badge variant="brand" size="sm">
                          DEFAULT
                        </Badge>
                      )}
                    </div>

                    <div className="text-xs text-text-muted space-y-0.5">
                      <p className="font-semibold text-text-main">
                        {addr.recipientName}
                      </p>
                      <p>{addr.street}</p>
                      <p>
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="font-mono text-[11px] pt-1 text-text-faint">
                        {addr.phone}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border-subtle flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddress(addr);
                        setIsAddressModalOpen(true);
                      }}
                      className="min-h-8 px-2.5 rounded-lg bg-surface-elevated hover:bg-surface-hover text-text-muted hover:text-text-main text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAddressMutation.mutate(addr._id)}
                      disabled={deleteAddressMutation.isPending}
                      className="min-h-8 px-2.5 rounded-lg text-text-faint hover:text-rose-400 hover:bg-rose-500/10 text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order History & Live Radar Section */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-text-main flex items-center gap-2">
          <Package className="w-5 h-5 text-brand-primary" />
          <span>Past Orders & Live Tracking</span>
        </h2>

        {showSkeleton ? (
          <OrderCardSkeleton count={4} />
        ) : ordersData?.orders?.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-card border border-border-main text-center text-xs text-text-muted font-mono">
            You have not placed any orders yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">
            {ordersData?.orders?.map((ord) => (
              <OrderSummaryCard key={ord._id} order={ord} showTrackingLink />
            ))}
          </div>
        )}
      </div>

      {/* Address Form Modal */}
      <AddressFormModal
        isOpen={isAddressModalOpen}
        onClose={() => {
          setIsAddressModalOpen(false);
          setEditingAddress(null);
        }}
        initialData={editingAddress}
        onSave={saveAddressMutation.mutate}
        isLoading={saveAddressMutation.isPending}
      />
    </div>
  );
}
