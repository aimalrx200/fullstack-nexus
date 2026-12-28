// apps/nexus-commerce/frontend/src/components/storefront/checkout/StripeCheckoutElement.jsx

import React, { useEffect, useRef, useState } from "react";
import { Lock, ShieldCheck, Loader2, AlertCircle } from "lucide-react";
import { env } from "../../../config/env";

const getPublishableKey = () =>
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ||
  env.VITE_STRIPE_PUBLIC_KEY ||
  "pk_test_placeholder_key";

export function StripeCheckoutElement({
  clientSecret = null,
  onActionsReady,
  onError,
}) {
  const contactContainerRef = useRef(null);
  const paymentContainerRef = useRef(null);
  const [checkoutState, setCheckoutState] = useState({
    secret: null,
    status: "idle", // idle | loading | ready | error
    error: "",
  });

  const initState = !clientSecret
    ? "idle"
    : checkoutState.secret === clientSecret
      ? checkoutState.status
      : "loading";
  const errorMessage =
    checkoutState.secret === clientSecret ? checkoutState.error : "";

  useEffect(() => {
    if (!clientSecret) {
      onActionsReady?.(null);
      return;
    }

    let isCancelled = false;
    let contactElement = null;
    let paymentElement = null;

    const mountCheckoutElements = async () => {
      await Promise.resolve();
      if (isCancelled) return;
      onActionsReady?.(null);

      try {
        if (
          typeof window === "undefined" ||
          typeof window.Stripe !== "function"
        ) {
          throw new Error(
            "Stripe.js failed to load. Please refresh the page and try again.",
          );
        }

        const stripe = window.Stripe(getPublishableKey());
        const checkout = stripe.initCheckoutElementsSdk({
          clientSecret,
          elementsOptions: {
            appearance: {
              theme: document.documentElement.classList.contains("dark")
                ? "night"
                : "stripe",
              variables: {
                borderRadius: "12px",
                fontFamily: "Inter, sans-serif",
              },
            },
          },
        });

        const loadResult = await checkout.loadActions();
        if (isCancelled) return;

        if (loadResult.type !== "success") {
          const msg =
            loadResult.error?.message ||
            "Unable to initialize Stripe Checkout session.";
          throw new Error(msg);
        }

        contactElement = checkout.createContactDetailsElement();
        paymentElement = checkout.createPaymentElement();

        if (contactContainerRef.current) {
          contactContainerRef.current.innerHTML = "";
          contactElement.mount(contactContainerRef.current);
        }

        if (paymentContainerRef.current) {
          paymentContainerRef.current.innerHTML = "";
          paymentElement.mount(paymentContainerRef.current);
        }

        onActionsReady?.(loadResult.actions);
        setCheckoutState({ secret: clientSecret, status: "ready", error: "" });
      } catch (err) {
        if (isCancelled) return;
        const msg =
          err?.message || "Failed to initialize embedded Stripe Checkout.";
        setCheckoutState({ secret: clientSecret, status: "error", error: msg });
        onError?.(msg);
      }
    };

    mountCheckoutElements();

    return () => {
      isCancelled = true;
      onActionsReady?.(null);
      try {
        contactElement?.destroy?.();
      } catch {
        // Ignore teardown errors during fast unmount
      }
      try {
        paymentElement?.destroy?.();
      } catch {
        // Ignore teardown errors during fast unmount
      }
    };
  }, [clientSecret, onActionsReady, onError]);

  return (
    <div className="p-4 rounded-2xl bg-surface-elevated border border-border-main space-y-4 animate-in fade-in">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-text-main">
          Credit or Debit Card
        </h4>
        <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
          <Lock className="w-3 h-3" /> PCI-DSS Level 1 Certified
        </span>
      </div>

      {!clientSecret && (
        <div className="p-4 rounded-xl bg-surface-card border border-border-subtle text-xs text-text-muted leading-relaxed">
          Click{" "}
          <span className="font-semibold text-text-main">
            Continue to Secure Payment
          </span>{" "}
          below to initialize your encrypted Stripe Checkout session and enter
          your contact &amp; card details.
        </div>
      )}

      {clientSecret && initState === "loading" && (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-text-muted font-mono">
          <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
          <span>Initializing Stripe Checkout Elements...</span>
        </div>
      )}

      {clientSecret && initState === "error" && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {clientSecret && (
        <div
          className={`space-y-4 ${initState === "ready" ? "block" : "hidden"}`}
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-text-muted">
              Contact Details
            </p>
            <div
              ref={contactContainerRef}
              id="stripe-contact-details-element"
              className="p-3.5 rounded-xl bg-surface-card border border-border-main"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-text-muted">
              Payment Details
            </p>
            <div
              ref={paymentContainerRef}
              id="stripe-payment-element"
              className="p-3.5 rounded-xl bg-surface-card border border-border-main"
            />
          </div>
        </div>
      )}

      <div className="flex items-center gap-1.5 text-[10px] font-mono text-text-muted">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
        <span>Stripe Embedded Checkout Sessions &amp; 3D-Secure 2.0 (SCA)</span>
      </div>
    </div>
  );
}
