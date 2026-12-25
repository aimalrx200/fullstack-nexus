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

  localBus.emit(channel, data);

  if (redisClient) {
    try {
      await redisClient.publish(channel, payloadString);
    } catch (err) {
      logger.warn({
        msg: "Redis publish failed, message handled locally",
        error: err.message,
        channel,
      });
    }
  }
};

export const subscribeToChannel = (channel, callback) => {
  localBus.on(channel, callback);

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
  }

  return () => {
    localBus.off(channel, callback);

    if (subClient && activeSubscriptions.has(channel)) {
      const set = activeSubscriptions.get(channel);
      set.delete(callback);
      if (set.size === 0) {
        activeSubscriptions.delete(channel);
        subClient.unsubscribe(channel).catch(() => {});
      }
    }
  };
};
