import React, { useState } from "react";
import { UserCheck, X } from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";

export function GuestMergeBanner({ onSignIn }) {
  const { isAuthenticated } = useAuth();
  const [isDismissed, setIsDismissed] = useState(false);

  if (isAuthenticated || isDismissed) return null;

  return (
    <div className="mb-2 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-2 transition-all">
      <div className="flex items-center gap-2 min-w-0">
        <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
        <span className="truncate text-[11px] sm:text-xs font-medium">
          Sign in to sync your cart across devices.
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onSignIn}
          className="font-bold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer text-[11px] sm:text-xs touch-manipulation"
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="text-blue-500 hover:text-blue-800 dark:hover:text-white p-1 rounded-md touch-manipulation"
          aria-label="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
