// apps/nexus-commerce/backend/src/gateways/StripeAdapter.js

import Stripe from "stripe";
import { PaymentGatewayInterface } from "./PaymentGateway.interface.js";
import env from "#config/env.js";
import currency from "currency.js";
import { logger } from "#config/logger.js";

const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: "2026-12-16.endive",
  typescript: false,
});

export class StripeAdapter extends PaymentGatewayInterface {
  /**
   * Initiates payment with Stripe by creating an Embedded Checkout Session
   * (ui_mode: 'elements') for use with initCheckoutElementsSdk on the client.
   */
  async initiatePayment({ order, idempotencyKey }) {
    if (
      !env.STRIPE_SECRET_KEY ||
      env.STRIPE_SECRET_KEY === "sk_test_placeholder_key"
    ) {
      logger.warn({
        msg: "Stripe running with test placeholder keys (Set STRIPE_SECRET_KEY in .env for live test API)",
      });
    }

    const currencyCode = (order.pricing.currency || "USD").toLowerCase();
    const isPKR = currencyCode === "pkr";
    const frontendUrl = (
      process.env.FRONTEND_URL ||
      env.CLIENT_URL ||
      "http://localhost:5173"
    ).replace(/\/$/, "");

    const lineItems = (order.items || []).map((item) => {
      const unitAmount = isPKR
        ? currency(item.unitPricePKR || item.unitPriceUSD * 280).multiply(100)
            .value
        : currency(item.unitPriceUSD).multiply(100).value;

      return {
        price_data: {
          currency: currencyCode,
          product_data: {
            name: item.title || "Nexus Commerce Item",
            ...(item.variantTitle ? { description: item.variantTitle } : {}),
            ...(item.image ? { images: [item.image] } : {}),
          },
          unit_amount: Math.round(unitAmount),
        },
        quantity: Math.max(1, Number(item.quantity) || 1),
      };
    });

    const shippingFee = Number(order.pricing.shippingFee || 0);
    if (shippingFee > 0) {
      lineItems.push({
        price_data: {
          currency: currencyCode,
          product_data: {
            name: "Shipping & Handling",
          },
          unit_amount: Math.round(currency(shippingFee).multiply(100).value),
        },
        quantity: 1,
      });
    }

    const sessionParams = {
      mode: "payment",
      ui_mode: "elements",
      line_items: lineItems,
      customer_email: order.customerEmail,
      metadata: {
        pendingCheckoutId: order._id.toString(),
        orderNumber: order.orderNumber,
      },
      return_url: `${frontendUrl}/orders/track/${order.orderNumber || order._id}?session_id={CHECKOUT_SESSION_ID}`,
    };

    const discountAmount = Number(order.pricing.discount || 0);
    if (discountAmount > 0) {
      const coupon = await stripe.coupons.create({
        amount_off: Math.round(currency(discountAmount).multiply(100).value),
        currency: currencyCode,
        duration: "once",
        name: `Order #${order.orderNumber} Discount`,
      });
      sessionParams.discounts = [{ coupon: coupon.id }];
    }

    const session = await stripe.checkout.sessions.create(
      sessionParams,
      idempotencyKey
        ? { idempotencyKey: `stripe_session_${idempotencyKey}` }
        : undefined,
    );

    return {
      success: true,
      gateway: "stripe",
      sessionId: session.id,
      clientSecret: session.client_secret,
      transactionId: session.id,
      status: session.payment_status === "paid" ? "paid" : "initiated",
      message:
        "Stripe Checkout Session created. Complete payment in the embedded form.",
    };
  }

  /**
   * Retrieves a Checkout Session from Stripe by ID.
   */
  async retrieveCheckoutSession(sessionId) {
    return stripe.checkout.sessions.retrieve(sessionId);
  }

  /**
   * Cryptographically verifies inbound Stripe webhook events.
   * Supports legitimate Stripe CLI signatures and dev mock fallbacks.
   */
  async verifyWebhook(rawBodyBuffer, signatureHeader) {
    const isDev = env.NODE_ENV !== "production";
    const isPlaceholderSecret =
      !env.STRIPE_WEBHOOK_SECRET ||
      env.STRIPE_WEBHOOK_SECRET === "whsec_placeholder_webhook_secret";

    if (
      isDev &&
      (isPlaceholderSecret || signatureHeader?.includes("mock_signature"))
    ) {
      logger.warn({
        msg: "⚠️ Stripe webhook verified via development mock fallback (Placeholder or mock signature detected)",
      });

      if (Buffer.isBuffer(rawBodyBuffer)) {
        return JSON.parse(rawBodyBuffer.toString("utf8"));
      } else if (typeof rawBodyBuffer === "string") {
        return JSON.parse(rawBodyBuffer);
      }
      return rawBodyBuffer;
    }

    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw new Error(
        "STRIPE_WEBHOOK_SECRET is not configured in server environment.",
      );
    }

    if (!signatureHeader) {
      throw new Error("Missing stripe-signature header.");
    }

    return stripe.webhooks.constructEvent(
      rawBodyBuffer,
      signatureHeader,
      env.STRIPE_WEBHOOK_SECRET,
    );
  }

  /**
   * Processes a refund back to the customer's card.
   * Accepts either a Checkout Session ID (cs_...) or a PaymentIntent ID (pi_...).
   */
  async processRefund(transactionId, amount, reason = "requested_by_customer") {
    let paymentIntentId = transactionId;
    if (typeof transactionId === "string" && transactionId.startsWith("cs_")) {
      const session = await stripe.checkout.sessions.retrieve(transactionId);
      paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;
    }

    const amountInCents = currency(amount).multiply(100).value;

    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: Math.round(amountInCents),
      reason: reason === "fraudulent" ? "fraudulent" : "requested_by_customer",
    });

    return {
      success: true,
      refundId: refund.id,
      amountRefunded: currency(refund.amount).divide(100).value,
      status: refund.status,
    };
  }
}
