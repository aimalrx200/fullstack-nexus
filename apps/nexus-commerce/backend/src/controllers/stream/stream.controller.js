// apps/nexus-commerce/backend/src/controllers/stream/stream.controller.js
import { WS_CHANNELS } from "#websockets/wsChannels.js";
import { subscribeToChannel } from "#services/pubSubService.js";
import { Order, Conversation } from "#models/index.js";
import { redisClient, isRedisAlive } from "#config/redis.js";
import { logger } from "#config/logger.js";

const initSSEStream = (req, res, channelName, onCleanup) => {
  let isCleanedUp = false;

  if (!res.headersSent) {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
  }

  const safeWrite = (payload) => {
    if (isCleanedUp || res.writableEnded || res.destroyed) return false;
    try {
      res.write(payload);
      if (typeof res.flush === "function") res.flush();
      return true;
    } catch (err) {
      logger.debug({
        msg: "SSE safeWrite failed; triggering cleanup",
        error: err.message,
      });
      cleanup();
      return false;
    }
  };

  // ⚡ CRITICAL FOR VERCEL: Vercel function maxDuration ends the stream
  // (10s on Hobby, 60s on Pro). Browsers auto-reconnect using this `retry`
  // value. 3000ms prevents reconnect storms across serverless instances.
  safeWrite("retry: 3000\n\n");
  safeWrite(
    `event: connected\ndata: ${JSON.stringify({
      status: "connected",
      channel: channelName,
      timestamp: new Date().toISOString(),
    })}\n\n`,
  );

  const heartbeatTimer = setInterval(() => {
    const success = safeWrite(": keep-alive\n\n");
    if (!success) clearInterval(heartbeatTimer);
  }, 15000);

  const MAX_DURATION = 60000;
  const timeout = setTimeout(() => cleanup(), MAX_DURATION);

  const cleanup = () => {
    if (isCleanedUp) return;
    isCleanedUp = true;
    clearTimeout(timeout);
    clearInterval(heartbeatTimer);

    if (onCleanup && typeof onCleanup === "function") {
      try {
        onCleanup();
      } catch (err) {
        logger.error({
          msg: "Error executing SSE onCleanup hook",
          error: err.message,
        });
      }
    }

    if (!res.writableEnded && !res.destroyed) {
      try {
        res.end();
      } catch {
        // Stream already ended
      }
    }
    logger.debug({
      msg: "SSE connection cleanly closed",
      channel: channelName,
    });
  };

  req.on("close", cleanup);
  req.on("end", cleanup);
  res.on("close", cleanup);
  res.on("finish", cleanup);
  res.on("error", cleanup);

  return { safeWrite, cleanup };
};

const eventLine = (event) => {
  const id = Date.now();
  return `id: ${id}\nevent: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
};

export const streamAdminOrders = async (req, res) => {
  const orderChannel = WS_CHANNELS.ADMIN_ORDERS_ROOM;
  const supportChannel = "admin:support_desk";

  let unsubOrders = null;
  let unsubSupport = null;

  const { safeWrite } = initSSEStream(req, res, "admin:master_feed", () => {
    if (unsubOrders) unsubOrders();
    if (unsubSupport) unsubSupport();
  });

  unsubOrders = subscribeToChannel(orderChannel, (event) => {
    safeWrite(eventLine(event));
  });

  unsubSupport = subscribeToChannel(supportChannel, (event) => {
    safeWrite(eventLine(event));
  });
};

export const streamOrderTracking = async (req, res) => {
  const { orderId } = req.params;
  const queryEmail = (
    req.query.email ||
    req.query.customerEmail ||
    req.headers["x-customer-email"] ||
    ""
  )
    .trim()
    .toLowerCase();

  const order = await Order.findOne({
    $or: [
      { _id: orderId?.match(/^[0-9a-fA-F]{24}$/) ? orderId : null },
      { orderNumber: orderId },
    ].filter(Boolean),
  });

  if (!order) {
    return res
      .status(404)
      .json({ success: false, message: "Order not found." });
  }

  const queryGuestId =
    req.query.guestSessionId || req.headers["x-guest-session-id"] || "";

  const isStaff = ["support_agent", "merchant_admin", "super_admin"].includes(
    req.user?.role,
  );
  const isRegisteredOwner =
    req.user && order.userId && req.user.id === order.userId.toString();
  // ⚡ Guest access: session-id match (same-browser) OR email match (receipt link)
  const isGuestSessionMatch =
    !order.userId &&
    queryGuestId &&
    order.guestSessionId &&
    order.guestSessionId === queryGuestId;
  const isGuestEmailMatch =
    !order.userId &&
    queryEmail &&
    queryEmail === order.customerEmail.toLowerCase();

  if (
    !isStaff &&
    !isRegisteredOwner &&
    !isGuestSessionMatch &&
    !isGuestEmailMatch
  ) {
    return res.status(403).json({
      success: false,
      message: "Unauthorized access to live order stream.",
    });
  }

  const channel = `${WS_CHANNELS.TRACKING_ROOM_PREFIX}${order._id}`;
  let unsubscribe = null;

  const { safeWrite } = initSSEStream(req, res, channel, () => {
    if (unsubscribe) unsubscribe();
  });

  unsubscribe = subscribeToChannel(channel, (event) => {
    safeWrite(eventLine(event));
  });
};

export const streamProductStock = async (req, res) => {
  const { productId } = req.params;

  // ⚡ Per-IP concurrent connection cap (defensive).
  // StockTicker now polls GET /api/v1/products/:id — this stream gets zero
  // traffic from our frontend. The cap only defends against direct abuse.
  const ip =
    req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.ip || "unknown";
  const connKey = `sse:conn:products:${ip}`;
  let connTracked = false;

  if (isRedisAlive() && redisClient) {
    try {
      const count = await redisClient.incr(connKey);
      await redisClient.expire(connKey, 90); // 90s TTL — longer than maxDuration 60s
      if (count > 20) {
        // Undo the increment so we don't penalize legitimate retries after a burst
        await redisClient.decr(connKey);
        logger.warn({
          msg: "SSE product stream connection cap exceeded",
          ip,
          count,
        });
        return res.status(429).json({
          success: false,
          message:
            "Too many concurrent stock streams. Use GET /api/v1/products/:id for stock data.",
        });
      }
      connTracked = true;
    } catch (err) {
      // Fail open — allow the connection if Redis is unavailable
      logger.warn({
        msg: "SSE connection throttle error — allowing request",
        error: err.message,
      });
    }
  }

  const channel = `${WS_CHANNELS.STOCK_ROOM_PREFIX}${productId}`;
  let unsubscribe = null;

  const { safeWrite } = initSSEStream(req, res, channel, () => {
    if (unsubscribe) unsubscribe();
    if (connTracked && isRedisAlive() && redisClient) {
      redisClient.decr(connKey).catch(() => {});
    }
  });

  unsubscribe = subscribeToChannel(channel, (event) => {
    safeWrite(eventLine(event));
  });
};

export const streamChat = async (req, res) => {
  const { conversationId } = req.params;
  const guestSessionId =
    req.query.guestSessionId ||
    req.headers["x-guest-session-id"] ||
    req.query["x-guest-session-id"];

  if (
    !conversationId ||
    conversationId === "null" ||
    conversationId === "undefined"
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Conversation ID is required." });
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return res
      .status(404)
      .json({ success: false, message: "Conversation not found." });
  }

  const isOwner =
    (req.user &&
      conversation.customerId &&
      conversation.customerId.toString() === req.user.id) ||
    (guestSessionId && conversation.guestSessionId === guestSessionId) ||
    (!conversation.customerId && !req.user) ||
    (!conversation.customerId && guestSessionId);

  const isStaff = ["support_agent", "merchant_admin", "super_admin"].includes(
    req.user?.role,
  );

  if (!isOwner && !isStaff) {
    return res.status(403).json({
      success: false,
      message: "Unauthorized access to chat stream.",
    });
  }

  const channel = `${WS_CHANNELS.CHAT_ROOM_PREFIX}${conversationId}`;
  let unsubscribe = null;

  const { safeWrite } = initSSEStream(req, res, channel, () => {
    if (unsubscribe) unsubscribe();
  });

  unsubscribe = subscribeToChannel(channel, (event) => {
    safeWrite(eventLine(event));
  });
};
