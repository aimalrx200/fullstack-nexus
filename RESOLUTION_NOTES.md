# Resolution Notes

- **Item 18**: Resolved via synchronous email send (`sendEmailVerificationEmail` / `sendPasswordResetEmail`). Vercel Hobby cannot run minute-level crons. Signup/password-reset endpoints now await SMTP (~1–2s added latency). Trade-off accepted. Other job types that still use `enqueueJob` (e.g., order receipts, support tickets) will not send on Vercel without a background worker or cron drainer.
