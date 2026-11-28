import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { StatusBadge } from '../layout/StatusBadge';
import { ChevronRight, Package } from 'lucide-react';
import type { OrderListItem } from '../../types';

interface OrderRowProps {
  order: OrderListItem;
}

export const OrderRow: React.FC<OrderRowProps> = ({ order }) => {
  return (
    <Link
      to={`/orders/${order.id}`}
      className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm transition-all hover:border-brand-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:border-brand-800"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700">
        <Package size={18} className="text-gray-500 dark:text-gray-400" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
            {order.reference}
          </span>
          <StatusBadge status={order.status} size="sm" />
        </div>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          {order.item_count} item{order.item_count !== 1 ? 's' : ''} ·{' '}
          {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
        </p>
      </div>

      <div className="text-right">
        <p className="font-semibold text-gray-900 dark:text-white">
          ₹{Number(order.total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </p>
      </div>

      <ChevronRight size={16} className="text-gray-400 shrink-0" />
    </Link>
  );
};
