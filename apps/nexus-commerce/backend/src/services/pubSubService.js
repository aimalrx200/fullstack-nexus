// apps/nexus-commerce/backend/src/services/pubSubService.js

import { EventEmitter } from "events";
import { redisClient } from "#config/redis.js";
import { logger } from "#config/logger.js";

const localBus = new EventEmitter();
localBus.setMaxListeners(200);

let subClient = null;
const activeSubscriptions = new Map();

const attachSubscriberHandlers = (client) => {
  client.on("message", (channel, message) => {
    try {
      const parsed = JSON.parse(message);
      const callbacks = activeSubscriptions.get(channel);
      if (callbacks) {
        callbacks.forEach((cb) => {
          try {
            cb(parsed);
          } catch (cbErr) {
            logger.error({
              msg: "PubSub callback error",
              error: cbErr.message,
              channel,
            });
          }
        });
      }
    } catch (err) {
      logger.error({
        msg: "PubSub JSON parse error",
        error: err.message,
        channel,
      });
    }
  });

  client.on("error", (err) => {
    logger.warn({
      msg: "Redis PubSub subscriber socket notice",
      error: err.message,
    });
  });

  client.on("ready", () => {
    logger.info({ msg: "⚡ Redis PubSub subscriber ready" });
    for (const channel of activeSubscriptions.keys()) {
      client.subscribe(channel).catch((err) =>
        logger.error({
          msg: "Redis resubscribe failed",
          channel,
          error: err.message,
        }),
      );
    }
  });
};

const initRedisSubscriber = () => {
  if (subClient || !redisClient) return;
  try {
    subClient = redisClient.duplicate();
    attachSubscriberHandlers(subClient);
    logger.info({ msg: "⚡ Redis PubSub subscriber client initializing" });
  } catch (err) {
    logger.error({
      msg: "Failed to initialize Redis Subscriber",
      error: err.message,
    });
    subClient = null;
  }
};

initRedisSubscriber();

export const publishEvent = async (channel, data) => {
  const payloadString = JSON.stringify(data);

  // ⚡ Prefer Redis. When Redis is alive, the publish echoes back to our
  // own subClient (on the same instance) — so callbacks fire exactly once.
  // Previously we also did localBus.emit() which caused double-delivery.
  if (redisClient) {
    try {
      await redisClient.publish(channel, payloadString);
      return;
    } catch (err) {
      logger.warn({
        msg: "Redis publish failed, falling back to local bus",
        error: err.message,
        channel,
      });
    }
  }

  // Fallback: emit to in-memory bus (Redis unavailable)
  localBus.emit(channel, data);
};

export const subscribeToChannel = (channel, callback) => {
  // ⚡ Register on Redis only when subClient is available. The Redis echo
  // from publishEvent() fires the callback — no need for a localBus parallel
  // path (which was causing double-delivery on the same instance).
  if (subClient) {
    if (!activeSubscriptions.has(channel)) {
      activeSubscriptions.set(channel, new Set());
      subClient.subscribe(channel).catch((err) => {
        logger.error({
          msg: "Redis channel subscription error",
          channel,
          error: err.message,
        });
      });
    }
    activeSubscriptions.get(channel).add(callback);
  } else {
    // Redis unavailable → fall back to local bus
    localBus.on(channel, callback);
  }

  return () => {
    if (subClient && activeSubscriptions.has(channel)) {
      const set = activeSubscriptions.get(channel);
      set.delete(callback);
      if (set.size === 0) {
        activeSubscriptions.delete(channel);
        subClient.unsubscribe(channel).catch(() => {});
      }
    } else {
      localBus.off(channel, callback);
    }
  };
};
