import React from 'react';
import { clsx } from 'clsx';
import type { Product } from '../../types';
import { useCartStore } from '../../store/cartStore';
import { Plus, Minus, ShoppingBag, AlertTriangle, Eye } from 'lucide-react';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { items, addToCart, removeFromCart, updateQuantity } = useCartStore();
  const cartItem = items.find((i) => i.product.id === product.id);
  const qty = cartItem?.quantity ?? 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (qty === 0) {
      addToCart(product, 1);
    }
  };

  const handleInc = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (qty < product.stock) updateQuantity(product.id, qty + 1);
  };

  const handleDec = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (qty === 1) removeFromCart(product.id);
    else updateQuantity(product.id, qty - 1);
  };

  return (
    <div
      onClick={() => onSelect(product)}
      className={clsx(
        'group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border bg-white transition-all duration-300 dark:bg-gray-900',
        !product.in_stock
          ? 'border-gray-200/80 opacity-80 dark:border-gray-800'
          : qty > 0
          ? 'border-brand-400 shadow-md ring-1 ring-brand-300/60 dark:border-brand-500 dark:ring-brand-700/60'
          : 'border-gray-200/80 hover:-translate-y-1 hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:hover:border-gray-700'
      )}
    >
      {/* Image Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-gray-50 via-gray-100/80 to-gray-200/50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-900">
        <ProductImage
          product={product}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Top-left Category tag */}
        {product.category && (
          <span className="absolute left-3 top-3 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-700 shadow-sm dark:bg-gray-900/90 dark:text-gray-200">
            {product.category}
          </span>
        )}

        {/* Top-right Low stock pill */}
        {product.in_stock && product.low_stock && (
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded bg-orange-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
            <AlertTriangle size={10} />
            Only {product.stock} left
          </span>
        )}

        {/* Quick View Pill on hover */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
          <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-800 shadow-md dark:bg-gray-900/95 dark:text-white">
            <Eye size={12} className="text-brand-500" />
            View Details
          </span>
        </div>

        {/* Out of stock overlay */}
        {!product.in_stock && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900/45 backdrop-blur-[1px]">
            <span className="rounded bg-red-600 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white shadow-md">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Card Body — fixed rhythm for uniform row alignment */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {product.category || 'Item'}
          </span>
          <span className="shrink-0 font-mono text-[10px] font-medium text-gray-400 dark:text-gray-500">
            {product.sku}
          </span>
        </div>

        <h3 className="mt-1.5 min-h-[2.5rem] line-clamp-2 text-[15px] font-bold leading-snug text-gray-900 transition-colors group-hover:text-brand-500 dark:text-white dark:group-hover:text-brand-400">
          {product.name}
        </h3>

        <p className="mt-1 min-h-[2.25rem] line-clamp-2 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
          {product.description || 'Standard catalogue item.'}
        </p>

        {/* Bottom Price + CTA Bar */}
        <div className="mt-auto pt-3.5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-base font-extrabold tabular-nums text-gray-900 dark:text-white">
              ₹{Number(product.price).toLocaleString('en-IN', { minimumFractionDigits: 0 })}
            </p>
            <p
              className={clsx(
                'text-[11px] font-semibold tabular-nums',
                !product.in_stock
                  ? 'text-red-500'
                  : product.low_stock
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              )}
            >
              {product.in_stock ? `${product.stock} in stock` : 'Unavailable'}
            </p>
          </div>

          {product.in_stock ? (
            <div onClick={(e) => e.stopPropagation()}>
              {qty === 0 ? (
                <button
                  onClick={handleAdd}
                  className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-brand-600 active:scale-95"
                >
                  <ShoppingBag size={13} />
                  Add
                </button>
              ) : (
                <div className="flex items-center gap-1 rounded-lg border border-brand-400 bg-brand-50 px-1.5 py-1 dark:border-brand-600 dark:bg-brand-900/30">
                  <button
                    onClick={handleDec}
                    className="rounded p-1 text-brand-600 hover:bg-brand-100 dark:text-brand-400 dark:hover:bg-brand-800/50"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="w-6 text-center text-xs font-bold tabular-nums text-brand-700 dark:text-brand-300">
                    {qty}
                  </span>
                  <button
                    onClick={handleInc}
                    disabled={qty >= product.stock}
                    className="rounded p-1 text-brand-600 hover:bg-brand-100 disabled:opacity-30 dark:text-brand-400 dark:hover:bg-brand-800/50"
                    aria-label="Increase quantity"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <span className="rounded-lg bg-gray-100 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:bg-gray-800 dark:text-gray-500">
              Sold Out
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
