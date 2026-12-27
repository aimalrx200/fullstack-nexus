import mongoose from "mongoose";
import app from "../src/app.js";
import { initEmailService } from "../src/services/emailService.js";

let connPromise = null;
let emailInitPromise = null;

async function ensureConnected() {
  if (mongoose.connection.readyState === 1) return;
  if (connPromise) return connPromise;
  connPromise = mongoose
    .connect(process.env.MONGO_URI, {
      maxIdleTimeMS: 60000,
      minPoolSize: 1,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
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
