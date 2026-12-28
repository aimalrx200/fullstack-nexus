import React, { useState, useEffect } from "react";
import { AlertCircle, Mail, Loader2, Check } from "lucide-react";
import { authApi } from "../../lib/api/authApi";
import { useAuth } from "../../hooks/useAuth";
import { toast } from "sonner";

export function VerifyEmailBanner() {
  const { user, isAuthenticated, isEmailVerified, refetchUser } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [hasResent, setHasResent] = useState(false);

  // While unverified, re-check verification status when the user returns to this tab
  // (covers verifying the email link on another device or browser).
  useEffect(() => {
    if (!isAuthenticated || isEmailVerified) return;

    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        refetchUser();
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);
    return () => {
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [isAuthenticated, isEmailVerified, refetchUser]);

  if (!isAuthenticated || isEmailVerified || !user?.email) {
    return null;
  }

  const handleResend = async () => {
    setIsResending(true);
    try {
      await authApi.resendVerification(user.email);
      setHasResent(true);
      toast.success("Verification link dispatched to your email");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to dispatch email");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <aside
      aria-label="Email verification notice"
      className="w-full bg-amber-100 dark:bg-amber-900/95 border-b border-amber-500 dark:border-amber-500/80 px-4 py-2.5 text-xs font-medium text-amber-950 dark:text-amber-50 flex flex-col sm:flex-row items-center justify-between gap-2.5 z-30 transition-colors"
    >
      <div className="flex items-center gap-2 text-center sm:text-left">
        <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
        <span>
          Please verify your email (
          <strong className="font-bold">{user.email}</strong>) to receive order
          tracking alerts and live invoices.
        </span>
      </div>

      <button
        type="button"
        onClick={handleResend}
        disabled={isResending || hasResent}
        className="min-h-8 px-3.5 rounded-lg bg-amber-900 hover:bg-amber-800 text-white dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-amber-950 font-semibold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0 shadow-xs"
      >
        {isResending ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : hasResent ? (
          <Check className="w-3.5 h-3.5" />
        ) : (
          <Mail className="w-3.5 h-3.5" />
        )}
        <span>
          {hasResent ? "Email Dispatched" : "Resend Verification Email"}
        </span>
      </button>
    </aside>
  );
}
