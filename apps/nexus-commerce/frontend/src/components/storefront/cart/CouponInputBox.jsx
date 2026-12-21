import React, { useState } from "react";
import {
  Tag,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useCart } from "../../../hooks/useCart";

export function CouponInputBox() {
  const { appliedCoupon, applyCoupon, isUpdatingCart } = useCart();
  const [code, setCode] = useState("");
  const [isOpen, setIsOpen] = useState(Boolean(appliedCoupon));

  const handleApply = (e) => {
    e?.preventDefault();
    if (!code.trim()) return;
    applyCoupon(code.trim().toUpperCase());
    setCode("");
  };

  return (
    <div className="rounded-xl border border-border-main bg-surface-elevated/50 overflow-hidden transition-all">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-text-main hover:bg-surface-elevated transition-colors cursor-pointer touch-manipulation"
      >
        <div className="flex items-center gap-2">
          <Tag className="w-3.5 h-3.5 text-brand-primary" />
          <span>
            {appliedCoupon ? "Promo Code Applied" : "Have a promo code?"}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {appliedCoupon && (
            <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {appliedCoupon.code}
            </span>
          )}
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-text-muted" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-text-muted" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="p-3 pt-1 border-t border-border-subtle bg-surface-card">
          {appliedCoupon ? (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-between">
              <div className="text-xs">
                <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400">
                  {appliedCoupon.code}
                </span>
                <span className="text-emerald-700 dark:text-emerald-300 text-[11px] ml-1.5 font-medium">
                  ({appliedCoupon.discountPercent}% Discount Applied)
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleApply} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. NEXUS20"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="flex-1 min-h-10 px-3 rounded-xl bg-surface-elevated border border-border-main text-xs font-mono uppercase font-semibold text-text-main focus:outline-hidden focus:border-brand-primary transition-colors"
              />
              <button
                type="submit"
                disabled={!code.trim() || isUpdatingCart}
                className="min-h-10 px-4 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50 touch-manipulation active:scale-95"
              >
                {isUpdatingCart ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  "Apply"
                )}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
