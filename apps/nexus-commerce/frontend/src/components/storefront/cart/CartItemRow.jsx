import React from "react";
import { Plus, Minus, Trash2 } from "lucide-react";
import { useCurrency } from "../../../hooks/useCurrency";

export function CartItemRow({ item, onUpdateQuantity, onRemove }) {
  const { formatPrice } = useCurrency();

  const variant = item?.variantId;
  const product = item?.productId;
  const targetId = variant?._id || item?.variantId;

  const itemImage =
    variant?.image ||
    product?.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80";

  const unitPriceUSD =
    item.priceAtAdditionUSD ||
    variant?.priceOverrideUSD ||
    product?.basePriceUSD ||
    0;
  const unitPricePKR =
    item.priceAtAdditionPKR ||
    variant?.priceOverridePKR ||
    product?.basePricePKR ||
    0;

  const maxStock = variant?.stock ?? 99;

  const handleDecrease = () => {
    if (item.quantity <= 1) {
      onRemove(targetId);
    } else {
      onUpdateQuantity(targetId, item.quantity - 1);
    }
  };

  const handleIncrease = () => {
    if (item.quantity < maxStock) {
      onUpdateQuantity(targetId, item.quantity + 1);
    }
  };

  return (
    <div className="py-3.5 flex items-center gap-3 border-b border-border-subtle last:border-b-0 animate-in fade-in">
      {/* Thumbnail */}
      <div className="w-16 h-16 rounded-xl bg-surface-elevated p-1.5 shrink-0 border border-border-main flex items-center justify-center overflow-hidden">
        <img
          src={itemImage}
          alt={product?.title || "Product item"}
          className="w-full h-full object-contain"
          loading="lazy"
        />
      </div>

      {/* Info: Crisp High Contrast Typography */}
      <div className="flex-1 min-w-0 pr-1">
        <h4 className="text-xs sm:text-sm font-bold text-text-main truncate leading-snug">
          {product?.title || "Product"}
        </h4>
        <p className="text-[11px] font-mono text-text-muted truncate mt-0.5">
          {variant?.title || variant?.sku || "Standard"}
        </p>
        <p className="text-xs sm:text-sm font-mono font-bold text-brand-primary mt-1">
          {formatPrice(unitPriceUSD, unitPricePKR)}
        </p>
      </div>

      {/* Stepper & Trash: Mobile Friendly Touch Targets (>= 40px) */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center rounded-xl bg-surface-elevated border border-border-main p-0.5 shadow-xs">
          <button
            type="button"
            onClick={handleDecrease}
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-surface-card active:scale-90 transition-all cursor-pointer touch-manipulation"
            aria-label={
              item.quantity === 1 ? "Remove item" : "Decrease quantity"
            }
          >
            {item.quantity === 1 ? (
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            ) : (
              <Minus className="w-3.5 h-3.5" />
            )}
          </button>

          <span className="w-8 text-center font-mono font-bold text-xs sm:text-sm text-text-main select-none">
            {item.quantity}
          </span>

          <button
            type="button"
            disabled={item.quantity >= maxStock}
            onClick={handleIncrease}
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-text-main hover:bg-surface-card active:scale-90 transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none touch-manipulation"
            aria-label="Increase quantity"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onRemove(targetId)}
          className="w-9 h-9 sm:w-8 sm:h-8 rounded-xl text-text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center justify-center transition-all cursor-pointer active:scale-90 touch-manipulation"
          aria-label="Remove item completely"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
