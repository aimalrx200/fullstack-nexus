import mongoose from "mongoose";
import { attachDatabasePool } from "@vercel/functions";
import env from "./env.js";
import { logger } from "./logger.js";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME,
);
const IS_PROD = env.NODE_ENV === "production";

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
    listenersAttached: false,
    poolAttached: false,
  };
}

export const connectDB = async () => {
  // 1. Fast-path: return active ready connection
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // 2. If disconnected or in an errored state, discard stale promise/connection
  if (
    cached.conn &&
    mongoose.connection.readyState !== 1 &&
    mongoose.connection.readyState !== 2
  ) {
    logger.warn({
      msg: "MongoDB connection is stale or disconnected. Resetting cache.",
      readyState: mongoose.connection.readyState,
    });
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    // Serverless pool tuning: attachDatabasePool closes idle connections
    // before Vercel suspends the instance. minPoolSize MUST be 0 for idle
    // cleanup to work (per Vercel docs). Keep maxPoolSize small: total
    // connections = warm_instances × maxPoolSize must stay < Atlas limit.
    const opts = {
      bufferCommands: false, // fail fast, don't queue while disconnected
      autoIndex: !IS_PROD, // Auto-index only in local dev
      maxPoolSize: 5, // balanced: avoids queuing on parallel requests while staying < Atlas M0 limit
      minPoolSize: 0, // must be 0 for idle cleanup to work
      maxIdleTimeMS: 30000, // 30s: stays warm while browsing, still closes cleanly when idle
      serverMonitoringMode: "poll", // avoid extra streaming RTT monitor sockets per node
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 30000,
    };

    // Attach lifecycle event listeners once across lambda re-use
    if (!cached.listenersAttached) {
      mongoose.connection.on("error", (err) => {
        logger.error({ msg: "MongoDB connection error", error: err.message });
      });

      mongoose.connection.on("disconnected", () => {
        logger.warn({ msg: "MongoDB connection dropped" });
        cached.conn = null;
        cached.promise = null;
      });

      mongoose.connection.on("connected", () => {
        logger.info({
          msg: "🛍️ Commerce MongoDB connected successfully",
          mode: IS_SERVERLESS ? "serverless-edge" : "container-persistent",
        });
      });

      cached.listenersAttached = true;
    }

    cached.promise = mongoose
      .connect(env.MONGO_URI, opts)
      .then((mongooseInstance) => {
        if (IS_SERVERLESS && !cached.poolAttached) {
          // Attach the underlying MongoClient once so Vercel keeps the function
          // alive long enough to close idle connections before suspension
          const client = mongooseInstance.connection.getClient();
          attachDatabasePool(client);
          cached.poolAttached = true;
        }
        return mongooseInstance;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    logger.error({ msg: "❌ MongoDB connection failed", error: error.message });
    throw error;
  }

  return cached.conn;
};
