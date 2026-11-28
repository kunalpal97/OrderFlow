import React, { useState } from 'react';
import { useCartStore } from '../../store/cartStore';
import { createOrder } from '../../api';
import toast from 'react-hot-toast';
import {
  ShoppingBag,
  Trash2,
  FileText,
  Loader2,
  X,
  Plus,
  Minus,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import type { QueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { ProductImage } from '../catalogue/ProductImage';

interface CartPanelProps {
  queryClient: QueryClient;
}

export const CartPanel: React.FC<CartPanelProps> = ({ queryClient }) => {
  const { items, removeFromCart, updateQuantity, clearCart, total, itemCount } = useCartStore();
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const totalUnits = itemCount();

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const order = await createOrder({
        items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        notes: notes.trim() || undefined,
      });
      clearCart();
      setNotes('');
      await queryClient.invalidateQueries('products');
      await queryClient.invalidateQueries('orders');
      await queryClient.invalidateQueries('dashboard');
      toast.success(
        <span>
          Order <strong>{order.reference}</strong> placed!
        </span>
      );
      navigate(`/orders/${order.id}`);
    } catch (err: unknown) {
      const e = err as { friendlyMessage?: string; fieldErrors?: string[] };
      const msg = e.friendlyMessage ?? 'Failed to place order. Please try again.';
      const details = e.fieldErrors?.length ? ` ${e.fieldErrors.join(' ')}` : '';
      setErrorMsg(`${msg}${details}`);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-500 dark:bg-brand-900/20">
          <ShoppingBag size={22} />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-800 dark:text-gray-200">Your Order Bag is Empty</p>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
            Click any product to view details or add items to your bag
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white">
          <ShoppingBag size={16} className="text-brand-500" />
          Order Bag ({totalUnits})
        </h3>
        <button
          onClick={() => {
            clearCart();
            setErrorMsg(null);
          }}
          className="flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
          title="Clear bag"
        >
          <Trash2 size={13} />
          Clear
        </button>
      </div>

      {/* Inline Error Alert */}
      {errorMsg && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-900/20 dark:text-red-300">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span className="flex-1 leading-relaxed">{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-400 hover:text-red-600"
            aria-label="Dismiss error"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Items with small product thumbnails */}
      <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto pr-1 dark:divide-gray-800">
        {items.map((item) => (
          <li key={item.product.id} className="flex items-center gap-3 py-3">
            {/* Small Product Thumbnail */}
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800">
              <ProductImage
                product={item.product}
                iconSize={18}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Name, SKU & Stepper */}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                {item.product.name}
              </p>
              <p className="font-mono text-[10px] text-gray-400 dark:text-gray-500">
                {item.product.sku} · ₹{Number(item.product.price).toLocaleString('en-IN')} each
              </p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                  className="flex h-6 w-6 items-center justify-center rounded border border-gray-200 text-gray-600 transition-colors hover:border-brand-400 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300"
                  aria-label="Decrease quantity"
                >
                  <Minus size={11} />
                </button>
                <span className="w-5 text-center text-xs font-bold tabular-nums text-gray-900 dark:text-white">
                  {item.quantity}
                </span>
                <button
                  onClick={() =>
                    updateQuantity(
                      item.product.id,
                      Math.min(item.product.stock, item.quantity + 1)
                    )
                  }
                  disabled={item.quantity >= item.product.stock}
                  className="flex h-6 w-6 items-center justify-center rounded border border-gray-200 text-gray-600 transition-colors hover:border-brand-400 hover:text-brand-500 disabled:opacity-30 dark:border-gray-700 dark:text-gray-300"
                  aria-label="Increase quantity"
                >
                  <Plus size={11} />
                </button>
              </div>
            </div>

            {/* Line subtotal & remove */}
            <div className="flex flex-col items-end justify-between self-stretch py-0.5">
              <button
                onClick={() => removeFromCart(item.product.id)}
                className="text-gray-300 transition-colors hover:text-red-500 dark:text-gray-600"
                title="Remove item"
                aria-label={`Remove ${item.product.name}`}
              >
                <X size={14} />
              </button>
              <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                ₹{(item.product.price * item.quantity).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </li>
        ))}
      </ul>

      {/* Price breakdown */}
      <div className="space-y-1.5 rounded-lg bg-gray-50 p-3.5 text-xs dark:bg-gray-800/60">
        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Price Details
        </p>
        <div className="flex justify-between text-gray-600 dark:text-gray-300">
          <span>Total Items</span>
          <span className="font-semibold tabular-nums">
            {totalUnits} {totalUnits === 1 ? 'unit' : 'units'}
          </span>
        </div>
        <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-extrabold text-gray-900 dark:border-gray-700 dark:text-white">
          <span>Total Amount</span>
          <span className="tabular-nums">
            ₹{total().toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </span>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          <FileText size={12} />
          Staff Notes (Optional)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="e.g. Phone order — customer requested express dispatch"
          className="w-full rounded-lg border border-gray-200 p-2.5 text-xs text-gray-900 outline-none transition-colors focus:border-brand-400 focus:ring-1 focus:ring-brand-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500"
        />
      </div>

      {/* Place order */}
      <button
        onClick={handlePlaceOrder}
        disabled={loading}
        className="flex items-center justify-center gap-2 rounded-lg bg-brand-500 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-brand-600 active:scale-[0.98] disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Placing Order…
          </>
        ) : (
          <>
            Place Order · ₹{total().toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            <ArrowRight size={16} />
          </>
        )}
      </button>
    </div>
  );
};
