import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";
import { initEmailService } from "../src/services/emailService.js";

let emailInitPromise = null;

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
    await connectDB(); // shared global.mongoose cache
    ensureEmailInit().catch(() => {}); // fire and forget
  } catch (err) {
    console.error("Init error:", err);
  }
  return app(req, res);
}
