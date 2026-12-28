// apps/nexus-commerce/frontend/src/pages/storefront/CheckoutPage.jsx

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { CheckoutStepper } from "../../components/storefront/checkout/CheckoutStepper";
import { AddressAutocomplete } from "../../components/storefront/checkout/AddressAutocomplete";
import { DeliveryPinMap } from "../../components/storefront/checkout/DeliveryPinMap";
import { PhoneInputField } from "../../components/storefront/checkout/PhoneInputField";
import { PaymentSelector } from "../../components/storefront/checkout/PaymentSelector";
import { WalletAuthorizationModal } from "../../components/storefront/checkout/WalletAuthorizationModal";
import { CartSummary } from "../../components/storefront/cart/CartSummary";
import { Button } from "../../components/common/Button";
import { useCart } from "../../hooks/useCart";
import { useAuth } from "../../hooks/useAuth";
import { orderApi } from "../../lib/api/orderApi";
import { authApi } from "../../lib/api/authApi";
import { toast } from "sonner";
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  MapPin,
  ShoppingBag,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../lib/api/queryKeys";
import { CheckoutPageSkeleton } from "../../components/feedback/CheckoutPageSkeleton";
import { EmptyState } from "../../components/feedback/EmptyState";

function CheckoutFormContent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { cartId, items, totals, clearCart, isCartLoading } = useCart();
  const { user, isAuthenticated, isEmailVerified, logout } = useAuth();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailUnverifiedBanner, setEmailUnverifiedBanner] = useState(false);
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const isFirstStepRender = useRef(true);

  useEffect(() => {
    if (isFirstStepRender.current) {
      isFirstStepRender.current = false;
      return;
    }
    const frameId = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frameId);
  }, [step]);

  // Address & Contact Information State
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.addresses?.[0]?.phone || "");
  const [recipientName, setRecipientName] = useState(
    user?.addresses?.[0]?.recipientName || user?.name || "",
  );
  const [street, setStreet] = useState(user?.addresses?.[0]?.street || "");
  const [city, setCity] = useState(user?.addresses?.[0]?.city || "Lahore");
  const [state, setState] = useState(user?.addresses?.[0]?.state || "Punjab");
  const [postalCode, setPostalCode] = useState(
    user?.addresses?.[0]?.postalCode || "54000",
  );
  const [coordinates, setCoordinates] = useState(
    user?.addresses?.[0]?.coordinates || { lat: 31.5204, lng: 74.3587 },
  );

  // Sync saved default address when user hydrates after login (only fills empty fields)
  const addressSeedKey = user
    ? `${user._id || user.id || ""}:${user.addresses?.length || 0}`
    : "";
  const [seededUserKey, setSeededUserKey] = useState(addressSeedKey);

  if (addressSeedKey && addressSeedKey !== seededUserKey) {
    setSeededUserKey(addressSeedKey);
    setEmail((prev) => prev || user.email || "");
    setRecipientName((prev) => prev || user.name || "");

    if (user.addresses?.length) {
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      setPhone((prev) => prev || def.phone || "");
      setRecipientName((prev) => prev || def.recipientName || "");
      setStreet((prev) => prev || def.street || "");
      setCity((prev) => prev || def.city || "");
      setState((prev) => prev || def.state || "");
      setPostalCode((prev) => prev || def.postalCode || "");
      if (def.coordinates) {
        setCoordinates((prev) => prev || def.coordinates);
      }
    }
  }

  // Gateway Selection State
  const [paymentMethod, setPaymentMethod] = useState("stripe");
  const [mobileNumber, setMobileNumber] = useState("");

  // In-App Mobile Wallet MPIN Modal State
  const [pendingWalletOrder, setPendingWalletOrder] = useState(null);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isAuthorizingWallet, setIsAuthorizingWallet] = useState(false);
  const [isOrderCompleted, setIsOrderCompleted] = useState(false);

  // Embedded Stripe Checkout Sessions State (ui_mode: 'elements')
  const [stripeSession, setStripeSession] = useState(null); // { order, clientSecret, sessionId }
  const [stripeActions, setStripeActions] = useState(null);

  const handleStripeActionsReady = useCallback((actions) => {
    setStripeActions(actions || null);
  }, []);

  const handleStripeError = useCallback((msg) => {
    if (msg) toast.error(msg);
  }, []);

  // Stored in ref and generated only inside event handler (keeps render 100% pure)
  const idempotencyKeyRef = useRef(null);

  const getOrCreateIdempotencyKey = () => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `idem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
    return idempotencyKeyRef.current;
  };

  const handleAddressChange = (key, val) => {
    if (key === "street") setStreet(val);
    if (key === "city") setCity(val);
    if (key === "state") setState(val);
    if (key === "postalCode") setPostalCode(val);
  };

  const handleSelectSavedAddress = (addr) => {
    if (!addr) return;
    setRecipientName(addr.recipientName || recipientName);
    setPhone(addr.phone || phone);
    setStreet(addr.street || "");
    setCity(addr.city || "Lahore");
    setState(addr.state || "Punjab");
    setPostalCode(addr.postalCode || "54000");
    if (addr.coordinates) setCoordinates(addr.coordinates);
    toast.info(`Applied address: ${addr.label || "Saved Address"}`);
  };

  const validateDeliveryDetails = () => {
    if (!recipientName || recipientName.trim().length < 2) {
      toast.error("Please enter a valid recipient name.");
      return false;
    }
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error("Please enter a valid email address.");
      return false;
    }
    if (!phone || phone.trim().length < 8) {
      toast.error("Please enter a valid contact phone number.");
      return false;
    }
    if (!street || street.trim().length < 3) {
      toast.error("Please enter your street address.");
      return false;
    }
    if (!city || city.trim().length < 2) {
      toast.error("Please select or enter your city.");
      return false;
    }
    if (!state || state.trim().length < 2) {
      toast.error("Please select your province / state.");
      return false;
    }
    if (!postalCode || postalCode.trim().length < 2) {
      toast.error("Please enter a valid postal code (e.g. 54000).");
      return false;
    }
    return true;
  };

  const handleProceedToPayment = () => {
    if (validateDeliveryDetails()) {
      setStep(2);
    }
  };

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;

    // 2. If Stripe Checkout Elements session is already initialized, confirm via actions.confirm()
    if (paymentMethod === "stripe" && stripeSession?.clientSecret) {
      if (!stripeActions) {
        toast.info("Payment form is still initializing. Please wait a moment.");
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await stripeActions.confirm();

        if (result?.type === "error") {
          toast.error(
            result.error?.message ||
              "Card verification failed. Please check your details.",
          );
          setIsSubmitting(false);
          return;
        }

        // If confirm() completes without redirecting, verify session on backend immediately
        const confirmRes = await orderApi.confirmStripePayment({
          orderId: stripeSession.order._id,
          sessionId: stripeSession.sessionId,
          email: email.trim().toLowerCase(),
        });

        const paidOrder = confirmRes?.order || {
          ...stripeSession.order,
          paymentStatus: "paid",
          fulfillmentStatus:
            confirmRes?.order?.fulfillmentStatus || "confirmed",
        };

        queryClient.setQueryData(
          queryKeys.orders.detail(stripeSession.order._id),
          paidOrder,
        );
        queryClient.setQueryData(
          queryKeys.orders.detail(stripeSession.order.orderNumber),
          paidOrder,
        );
        queryClient.invalidateQueries({
          queryKey: queryKeys.orders.detail(stripeSession.order._id),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.orders.detail(stripeSession.order.orderNumber),
        });

        toast.success("Payment authorized with Stripe Checkout!");
        idempotencyKeyRef.current = null;
        setIsOrderCompleted(true);
        clearCart();
        navigate(
          `/orders/track/${stripeSession.order.orderNumber || stripeSession.order._id}`,
        );
      } catch (err) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Payment confirmation failed.",
        );
        setIsSubmitting(false);
      }
      return;
    }

    if (!validateDeliveryDetails()) {
      setStep(1);
      return;
    }

    if (isCartLoading) {
      toast.info("Updating shopping bag details, please wait...");
      return;
    }

    if (items.length === 0) {
      toast.error("Your shopping bag is empty.");
      navigate("/catalog");
      return;
    }

    if (
      (paymentMethod === "jazzcash" || paymentMethod === "easypaisa") &&
      !mobileNumber &&
      !phone
    ) {
      toast.error(
        `Please provide your ${paymentMethod.toUpperCase()} mobile account number.`,
      );
      return;
    }

    setIsSubmitting(true);
    const idempotencyKey = getOrCreateIdempotencyKey();

    try {
      const activeCartId =
        cartId ||
        localStorage.getItem("nexus_guest_session_id") ||
        "active_cart";

      const orderPayload = {
        cartId: activeCartId,
        customerEmail: email.trim().toLowerCase(),
        customerPhone: phone.trim(),
        paymentMethod,
        mobileNumber: (mobileNumber || phone).trim(),
        idempotencyKey,
        shippingAddress: {
          recipientName: recipientName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: "Pakistan",
          countryCode: "PK",
          coordinates,
        },
      };

      // 1. Create initial order record on the backend with idempotency enforcement
      const data = await orderApi.createOrder(orderPayload, idempotencyKey);
      const createdOrder = data.order;
      const paymentInfo = data.payment;

      // 2. Handle Stripe Embedded Checkout Session (ui_mode: 'elements')
      if (paymentMethod === "stripe") {
        if (!paymentInfo?.clientSecret) {
          throw new Error(
            "Stripe Checkout Session did not return a client secret.",
          );
        }

        setStripeSession({
          order: createdOrder,
          clientSecret: paymentInfo.clientSecret,
          sessionId: paymentInfo.sessionId || paymentInfo.transactionId,
        });
        setIsSubmitting(false);
        return;
      } else if (
        paymentMethod === "jazzcash" ||
        paymentMethod === "easypaisa"
      ) {
        setPendingWalletOrder(createdOrder);
        setIsWalletModalOpen(true);
        setIsSubmitting(false);
      } else if (paymentMethod === "cod") {
        // Cache COD confirmed order immediately
        queryClient.setQueryData(
          queryKeys.orders.detail(createdOrder._id),
          createdOrder,
        );
        queryClient.setQueryData(
          queryKeys.orders.detail(createdOrder.orderNumber),
          createdOrder,
        );

        idempotencyKeyRef.current = null;
        toast.success("Cash on Delivery booking confirmed!");
        setIsOrderCompleted(true);
        clearCart();
        navigate(
          `/orders/track/${createdOrder?.orderNumber || createdOrder?._id}`,
        );
      }
    } catch (err) {
      if (err?.response?.data?.code === "EMAIL_NOT_VERIFIED") {
        setEmailUnverifiedBanner(true);
      }
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Order placement failed",
      );
      setIsSubmitting(false);
    }
  };

  const handleAuthorizeWallet = async (authPayload) => {
    setIsAuthorizingWallet(true);
    try {
      const res = await orderApi.authorizeWalletPayment({
        ...authPayload,
        email: email.trim().toLowerCase(),
      });

      if (res?.order) {
        queryClient.setQueryData(
          queryKeys.orders.detail(res.order._id),
          res.order,
        );
        queryClient.setQueryData(
          queryKeys.orders.detail(res.order.orderNumber),
          res.order,
        );
      }

      toast.success(
        `${paymentMethod === "jazzcash" ? "JazzCash" : "Easypaisa"} payment authorized!`,
      );
      idempotencyKeyRef.current = null;
      setIsOrderCompleted(true);
      clearCart();
      setTimeout(() => {
        setIsWalletModalOpen(false);
        navigate(
          `/orders/track/${pendingWalletOrder.orderNumber || pendingWalletOrder._id}`,
        );
      }, 1200);
      return true;
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          "Failed to authorize mobile wallet debit.",
      );
      return false;
    } finally {
      setIsAuthorizingWallet(false);
    }
  };

  if (
    items.length === 0 &&
    !isSubmitting &&
    !isWalletModalOpen &&
    !pendingWalletOrder &&
    !stripeSession &&
    !isOrderCompleted
  ) {
    return (
      <div className="max-w-2xl mx-auto py-8 animate-in fade-in duration-300">
        <div className="p-6 sm:p-10 rounded-3xl bg-surface-card border border-border-main flex flex-col items-center">
          <EmptyState
            icon={ShoppingBag}
            title="Your shopping bag is empty"
            description="Add items to your shopping bag before proceeding to checkout."
            actionLabel="Explore Catalog"
            onAction={() => navigate("/catalog")}
            className="py-6"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/")}
            className="text-text-muted hover:text-text-main"
          >
            Return to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      <CheckoutStepper currentStep={step} onStepClick={setStep} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {step === 1 && (
            <div className="p-6 rounded-3xl bg-surface-card border border-border-main space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-text-main flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-primary" />
                  <span>1. Delivery & Contact Details</span>
                </h3>

                {isAuthenticated && user?.addresses?.length > 0 && (
                  <select
                    onChange={(e) => {
                      const selected = user.addresses.find(
                        (a) => a._id === e.target.value,
                      );
                      if (selected) handleSelectSavedAddress(selected);
                    }}
                    className="min-h-8 px-2.5 rounded-lg bg-surface-elevated border border-border-subtle text-[11px] text-text-main focus:outline-hidden cursor-pointer"
                  >
                    <option value="">Choose Saved Address...</option>
                    {user.addresses.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.label} ({a.city})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-text-muted">
                  Recipient Name <span className="text-brand-primary">*</span>
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full min-h-11 px-3.5 rounded-xl bg-surface-elevated border border-border-main text-text-main text-xs focus:outline-hidden focus:border-brand-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-text-muted">
                  Email for Receipt & Live Tracking{" "}
                  <span className="text-brand-primary">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full min-h-11 px-3.5 rounded-xl bg-surface-elevated border border-border-main text-text-main text-xs focus:outline-hidden focus:border-brand-primary"
                />
              </div>

              <PhoneInputField value={phone} onChange={setPhone} />

              <AddressAutocomplete
                street={street}
                city={city}
                state={state}
                postalCode={postalCode}
                onChange={handleAddressChange}
              />

              <DeliveryPinMap
                coordinates={coordinates}
                onPinChange={setCoordinates}
                city={city}
              />

              <Button
                variant="primary"
                size="lg"
                icon={ArrowRight}
                onClick={handleProceedToPayment}
                className="w-full font-bold"
              >
                Proceed to Payment Method
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="p-6 rounded-3xl bg-surface-card border border-border-main space-y-6">
              <h3 className="text-sm font-bold text-text-main">
                2. Select Payment Method
              </h3>

              <PaymentSelector
                selectedMethod={paymentMethod}
                onSelectMethod={setPaymentMethod}
                mobileNumber={mobileNumber}
                onMobileNumberChange={setMobileNumber}
                totalUSD={totals.totalUSD}
                totalPKR={totals.totalPKR}
                stripeClientSecret={stripeSession?.clientSecret || null}
                onStripeActionsReady={handleStripeActionsReady}
                onStripeError={handleStripeError}
              />

              <div className="flex gap-3">
                <Button
                  variant="ghost"
                  size="lg"
                  onClick={() => setStep(1)}
                  disabled={isSubmitting}
                >
                  Back
                </Button>
                <Button
                  variant="luxury"
                  size="lg"
                  icon={ShieldCheck}
                  disabled={
                    isSubmitting ||
                    (items.length === 0 && !stripeSession) ||
                    (paymentMethod === "stripe" &&
                      Boolean(stripeSession?.clientSecret) &&
                      !stripeActions)
                  }
                  isLoading={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="flex-1 font-bold shadow-lg shadow-indigo-500/25"
                >
                  {paymentMethod === "stripe"
                    ? stripeSession?.clientSecret
                      ? "Pay & Complete Order"
                      : "Continue to Secure Payment"
                    : "Confirm & Place Order"}
                </Button>
              </div>
              {emailUnverifiedBanner && !isEmailVerified && (
                <div className="p-4 rounded-2xl bg-amber-100 dark:bg-amber-900/90 border border-amber-500 dark:border-amber-500/80 text-xs text-amber-950 dark:text-amber-50 space-y-2">
                  <p className="font-bold text-amber-950 dark:text-amber-100">
                    Please verify your email address before completing checkout.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      isLoading={isResendingVerification}
                      onClick={async () => {
                        setIsResendingVerification(true);
                        try {
                          await authApi.resendVerification(
                            user?.email || email,
                          );
                          toast.success("Verification email resent!");
                        } catch (resendErr) {
                          toast.error(
                            resendErr?.response?.data?.message ||
                              "Failed to resend verification email.",
                          );
                        } finally {
                          setIsResendingVerification(false);
                        }
                      }}
                    >
                      Resend verification
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        setEmailUnverifiedBanner(false);
                      }}
                      className="text-xs underline text-text-muted hover:text-text-main cursor-pointer"
                    >
                      Sign out and check out as guest
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 rounded-3xl bg-surface-card border border-border-main h-fit space-y-4">
          <h4 className="text-xs font-bold text-text-main uppercase font-mono">
            Order Review ({items.length} items)
          </h4>
          <CartSummary />
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-faint pt-2 border-t border-border-subtle">
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>256-Bit Encrypted Multi-Gateway Transaction</span>
          </div>
        </div>
      </div>

      {/* In-App Mobile Wallet MPIN Authorization Modal */}
      {isWalletModalOpen && (
        <WalletAuthorizationModal
          isOpen={isWalletModalOpen}
          onClose={() => {
            setIsWalletModalOpen(false);
            if (pendingWalletOrder) {
              navigate(
                `/orders/track/${pendingWalletOrder.orderNumber || pendingWalletOrder._id}`,
              );
            }
          }}
          order={pendingWalletOrder}
          paymentMethod={paymentMethod}
          mobileNumber={mobileNumber || phone}
          onAuthorize={handleAuthorizeWallet}
          isLoading={isAuthorizingWallet}
        />
      )}
    </div>
  );
}

export function CheckoutPage() {
  const { isCartLoading } = useCart();
  const { isLoading: isAuthLoading, isInitialized } = useAuth();

  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const isDataReady = isInitialized && !isAuthLoading && !isCartLoading;

  if (!hasInitiallyLoaded && isDataReady) {
    setHasInitiallyLoaded(true);
  }

  if (!hasInitiallyLoaded) {
    return <CheckoutPageSkeleton />;
  }

  return <CheckoutFormContent />;
}
