import mongoose from "mongoose";
import { attachDatabasePool } from "@vercel/functions";
import app from "../src/app.js";
import { initEmailService } from "../src/services/emailService.js";

let connPromise = null;
let emailInitPromise = null;

async function ensureConnected() {
  if (mongoose.connection.readyState === 1) return;
  if (connPromise) return connPromise;
  // Serverless pool tuning: attachDatabasePool closes idle connections
  // before Vercel suspends the instance. minPoolSize MUST be 0 for idle
  // cleanup to work (per Vercel docs). Keep maxPoolSize small: total
  // connections = warm_instances × maxPoolSize must stay < Atlas limit.
  connPromise = mongoose
    .connect(process.env.MONGO_URI, {
      maxPoolSize: 2, // keep small: warm_instances × (pool + monitoring) < Atlas M0 limit
      minPoolSize: 0, // must be 0 for idle cleanup to work
      maxIdleTimeMS: 5000, // short idle timeout (Vercel recommends short)
      serverMonitoringMode: "poll", // avoid extra streaming RTT monitor sockets per node
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 30000,
      bufferCommands: false, // fail fast, don't queue while disconnected
    })
    .then((conn) => {
      // Attach the underlying MongoClient so Vercel keeps the function
      // alive long enough to close idle connections before suspension
      const client = conn.connection.getClient();
      attachDatabasePool(client);
      return conn;
    })
    .finally(() => {
      connPromise = null;
    });
  return connPromise;
}

async function ensureEmailInit() {
  if (emailInitPromise) return emailInitPromise;
  emailInitPromise = initEmailService().catch((err) => {
    console.warn("Email init failed:", err.message);
    emailInitPromise = null;
  });
  return emailInitPromise;
}

export default async function handler(req, res) {
  try {
    await ensureConnected(); // await only MongoDB
    ensureEmailInit().catch(() => {}); // fire and forget
  } catch (err) {
    console.error("Init error:", err);
  }
  return app(req, res);
}
