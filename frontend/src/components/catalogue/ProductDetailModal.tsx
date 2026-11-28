import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Tag,
  Layers,
  ShieldCheck,
  Boxes,
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Product } from '../../types';
import { useCartStore } from '../../store/cartStore';
import { ProductImage } from './ProductImage';
import toast from 'react-hot-toast';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
}) => {
  const { items, addToCart, updateQuantity } = useCartStore();
  const [selectedQty, setSelectedQty] = useState(1);

  const cartItem = product ? items.find((i) => i.product.id === product.id) : undefined;
  const inCartQty = cartItem?.quantity ?? 0;

  useEffect(() => {
    if (product) {
      setSelectedQty(inCartQty > 0 ? inCartQty : 1);
    }
  }, [product, inCartQty]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (product) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const handleAction = () => {
    if (!product.in_stock) return;
    if (inCartQty > 0) {
      updateQuantity(product.id, selectedQty);
      toast.success(`Updated ${product.name} to ×${selectedQty} in bag`);
    } else {
      addToCart(product, selectedQty);
      toast.success(`Added ${product.name} (×${selectedQty}) to bag`);
    }
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prominent Close (X) Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-600 shadow-md transition-all hover:scale-105 hover:bg-gray-100 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800/95 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
          aria-label="Close product details"
        >
          <X size={18} />
        </button>

        <div className="grid grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left: Full-bleed Product Image Showcase (5 cols) */}
          <div className="relative md:col-span-5 min-h-[280px] md:min-h-[460px] bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <ProductImage
              product={product}
              iconSize={44}
              className="h-full w-full object-cover"
            />

            {product.category && (
              <span className="absolute left-4 top-4 rounded bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-800 shadow-sm dark:bg-gray-900/90 dark:text-gray-100">
                {product.category}
              </span>
            )}

            {!product.in_stock && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gray-900/45 backdrop-blur-[1px]">
                <span className="rounded bg-red-600 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white shadow-lg">
                  Out of Stock
                </span>
              </div>
            )}
          </div>

          {/* Right: Structured Product Details (7 cols) */}
          <div className="md:col-span-7 flex flex-col justify-between p-6 md:p-8">
            <div className="space-y-5">
              {/* Breadcrumb & Title */}
              <div className="pr-8">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  <span className="text-brand-500">{product.category || 'Catalogue'}</span>
                  <span className="text-gray-300 dark:text-gray-600">/</span>
                  <span className="font-mono text-gray-400 dark:text-gray-500">{product.sku}</span>
                </div>
                <h2 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white">
                  {product.name}
                </h2>
              </div>

              {/* Price & Stock Status Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-y border-gray-100 py-3.5 dark:border-gray-800">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl font-extrabold tabular-nums text-gray-900 dark:text-white">
                    ₹{Number(product.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    incl. of all taxes
                  </span>
                </div>

                <span
                  className={clsx(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums',
                    !product.in_stock
                      ? 'bg-red-50 text-red-600 dark:bg-red-900/25 dark:text-red-400'
                      : product.low_stock
                      ? 'bg-orange-50 text-orange-600 dark:bg-orange-900/25 dark:text-orange-400'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-400'
                  )}
                >
                  {product.in_stock ? (
                    product.low_stock ? (
                      <AlertTriangle size={13} />
                    ) : (
                      <CheckCircle2 size={13} />
                    )
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                  {product.in_stock
                    ? product.low_stock
                      ? `Low Stock (${product.stock} left)`
                      : `In Stock (${product.stock} units)`
                    : 'Out of Stock'}
                </span>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                  Product Description
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                  {product.description || 'No additional description provided for this item.'}
                </p>
              </div>

              {/* Specifications Table */}
              <div>
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                  Specifications
                </h4>
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-4 text-xs dark:border-gray-800 dark:bg-gray-800/50">
                  <div className="flex items-start gap-2.5">
                    <Tag size={15} className="mt-0.5 text-gray-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        SKU Code
                      </p>
                      <p className="mt-0.5 font-mono font-bold text-gray-800 dark:text-gray-200">
                        {product.sku}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Layers size={15} className="mt-0.5 text-gray-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        Category
                      </p>
                      <p className="mt-0.5 font-bold text-gray-800 dark:text-gray-200">
                        {product.category || 'General'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Boxes size={15} className="mt-0.5 text-gray-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        Stock Available
                      </p>
                      <p className="mt-0.5 font-bold tabular-nums text-gray-800 dark:text-gray-200">
                        {product.stock} units
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck size={15} className="mt-0.5 text-gray-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                        Fulfilment
                      </p>
                      <p className="mt-0.5 font-bold text-gray-800 dark:text-gray-200">
                        {product.in_stock ? 'Ready to pack' : 'Unavailable'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom CTA */}
            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
              {product.in_stock ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
                    <button
                      type="button"
                      onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                      disabled={selectedQty <= 1}
                      className="p-3 text-gray-600 hover:text-brand-500 disabled:opacity-30 dark:text-gray-300"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="w-9 text-center text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                      {selectedQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedQty((q) => Math.min(product.stock, q + 1))}
                      disabled={selectedQty >= product.stock}
                      className="p-3 text-gray-600 hover:text-brand-500 disabled:opacity-30 dark:text-gray-300"
                      aria-label="Increase quantity"
                    >
                      <Plus size={15} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAction}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-brand-600 active:scale-[0.98]"
                  >
                    <ShoppingBag size={16} />
                    {inCartQty > 0 ? 'Update Bag' : 'Add to Bag'} · ₹
                    {(product.price * selectedQty).toLocaleString('en-IN', {
                      maximumFractionDigits: 0,
                    })}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full cursor-not-allowed rounded-lg bg-gray-200 py-3 text-sm font-bold uppercase tracking-wider text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                >
                  Currently Out of Stock
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
