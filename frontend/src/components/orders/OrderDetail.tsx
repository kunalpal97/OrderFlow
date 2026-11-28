import React, { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from 'react-query';
import { fetchOrder, updateOrderStatus } from '../../api';
import { StatusBadge } from '../layout/StatusBadge';
import { VALID_TRANSITIONS, STATUS_LABELS } from '../../types';
import type { OrderStatus } from '../../types';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  XCircle,
  Package,
  Truck,
  Clock,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';
import { clsx } from 'clsx';

const STATUS_ICONS: Record<OrderStatus, React.ReactNode> = {
  placed: <Clock size={16} />,
  packed: <Package size={16} />,
  shipped: <Truck size={16} />,
  cancelled: <XCircle size={16} />,
};

const TRANSITION_BUTTON_STYLES: Partial<Record<OrderStatus, string>> = {
  packed: 'bg-yellow-500 hover:bg-yellow-600 text-white',
  shipped: 'bg-green-600 hover:bg-green-700 text-white',
  cancelled: 'bg-red-500 hover:bg-red-600 text-white',
};

interface OrderDetailProps {
  orderId: number;
}

export const OrderDetail: React.FC<OrderDetailProps> = ({ orderId }) => {
  const qc = useQueryClient();
  const [noteInput, setNoteInput] = useState('');

  const { data: order, isLoading, error } = useQuery(
    ['order', orderId],
    () => fetchOrder(orderId),
    { refetchInterval: 10000 }
  );

  const mutation = useMutation(
    (newStatus: OrderStatus) =>
      updateOrderStatus(orderId, { status: newStatus, note: noteInput.trim() || undefined }),
    {
      onSuccess: (updated) => {
        qc.setQueryData(['order', orderId], updated);
        qc.invalidateQueries('orders');
        qc.invalidateQueries('dashboard');
        toast.success(`Order ${updated.reference} → ${STATUS_LABELS[updated.status]}`);
        setNoteInput('');
      },
      onError: (err: unknown) => {
        const e = err as { friendlyMessage?: string };
        toast.error(e.friendlyMessage ?? 'Status update failed.');
      },
    }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-brand-600" size={32} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
        Order not found or failed to load.
      </div>
    );
  }

  const allowedTransitions = VALID_TRANSITIONS[order.status];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-mono text-2xl font-bold text-gray-900 dark:text-white">
              {order.reference}
            </h2>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Placed {format(new Date(order.created_at), 'dd MMM yyyy, HH:mm')}
          </p>
          {order.notes && (
            <p className="mt-2 text-sm italic text-gray-600 dark:text-gray-300">
              "{order.notes}"
            </p>
          )}
        </div>

        <div className="text-right">
          <p className="text-3xl font-bold text-gray-900 dark:text-white">
            ₹{Number(order.total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-sm text-gray-400">{order.items.length} item{order.items.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Items table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 overflow-hidden">
        <div className="border-b border-gray-100 px-6 py-3 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">Order Items</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <th className="px-6 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Product</th>
              <th className="px-6 py-3 text-left font-medium text-gray-500 dark:text-gray-400">SKU</th>
              <th className="px-6 py-3 text-right font-medium text-gray-500 dark:text-gray-400">Unit Price</th>
              <th className="px-6 py-3 text-right font-medium text-gray-500 dark:text-gray-400">Qty</th>
              <th className="px-6 py-3 text-right font-medium text-gray-500 dark:text-gray-400">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {order.items.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                <td className="px-6 py-3 font-medium text-gray-900 dark:text-white">{item.product_name}</td>
                <td className="px-6 py-3 font-mono text-xs text-gray-400">{item.product_sku}</td>
                <td className="px-6 py-3 text-right text-gray-600 dark:text-gray-300">
                  ₹{Number(item.unit_price).toLocaleString('en-IN')}
                </td>
                <td className="px-6 py-3 text-right text-gray-600 dark:text-gray-300">×{item.quantity}</td>
                <td className="px-6 py-3 text-right font-semibold text-gray-900 dark:text-white">
                  ₹{Number(item.subtotal).toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <td colSpan={4} className="px-6 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">
                Total
              </td>
              <td className="px-6 py-3 text-right text-lg font-bold text-gray-900 dark:text-white">
                ₹{Number(order.total).toLocaleString('en-IN')}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Status Management */}
      {allowedTransitions.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-4 font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <RefreshCw size={16} />
            Update Status
          </h3>
          <div className="mb-3">
            <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
              Note (optional)
            </label>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g. Packed by warehouse team at 2pm"
              className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-500"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            {allowedTransitions.map((next) => (
              <button
                key={next}
                onClick={() => mutation.mutate(next)}
                disabled={mutation.isLoading}
                className={clsx(
                  'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50',
                  TRANSITION_BUTTON_STYLES[next] ?? 'bg-gray-200 text-gray-800'
                )}
              >
                {mutation.isLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  STATUS_ICONS[next]
                )}
                Mark as {STATUS_LABELS[next]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status Timeline */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h3 className="mb-4 font-semibold text-gray-900 dark:text-white">Status Timeline</h3>
        <ol className="relative ml-3 border-l border-gray-200 dark:border-gray-700">
          {order.status_logs.map((log, idx) => (
            <li key={idx} className="mb-6 ml-6 last:mb-0">
              <span
                className={clsx(
                  'absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full text-white ring-4 ring-white dark:ring-gray-800',
                  log.to_status === 'cancelled'
                    ? 'bg-red-500'
                    : log.to_status === 'shipped'
                    ? 'bg-green-600'
                    : log.to_status === 'packed'
                    ? 'bg-yellow-500'
                    : 'bg-brand-600'
                )}
              >
                {STATUS_ICONS[log.to_status]}
              </span>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {log.from_status ? (
                      <span className="flex items-center gap-1 text-sm">
                        <StatusBadge status={log.from_status} size="sm" />
                        <ChevronRight size={12} className="text-gray-400" />
                        <StatusBadge status={log.to_status} size="sm" />
                      </span>
                    ) : (
                      <StatusBadge status={log.to_status} size="sm" />
                    )}
                  </p>
                  {log.note && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 italic">
                      {log.note}
                    </p>
                  )}
                </div>
                <time className="shrink-0 text-xs text-gray-400 dark:text-gray-500">
                  {format(new Date(log.changed_at), 'dd MMM, HH:mm')}
                </time>
              </div>
            </li>
          ))}
        </ol>
        {order.status === 'shipped' && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-green-700 dark:bg-green-900/20 dark:text-green-400">
            <CheckCircle2 size={18} />
            <span className="text-sm font-medium">Order fulfilled successfully</span>
          </div>
        )}
      </div>
    </div>
  );
};
