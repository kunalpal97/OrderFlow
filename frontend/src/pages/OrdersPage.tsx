import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { fetchOrders } from '../api';
import { OrderRow } from '../components/orders/OrderRow';
import { Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import type { OrderStatus } from '../types';
import { clsx } from 'clsx';

const STATUS_OPTIONS: { label: string; value: '' | OrderStatus }[] = [
  { label: 'All', value: '' },
  { label: 'Placed', value: 'placed' },
  { label: 'Packed', value: 'packed' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Cancelled', value: 'cancelled' },
];

const OrdersPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<'' | OrderStatus>('');
  const [page, setPage] = useState(1);

  // Debounce search
  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout((handleSearch as unknown as { timer?: ReturnType<typeof setTimeout> }).timer);
    (handleSearch as unknown as { timer?: ReturnType<typeof setTimeout> }).timer = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 350);
  };

  const { data, isLoading, isFetching } = useQuery(
    ['orders', debouncedSearch, status, page],
    () => fetchOrders({ search: debouncedSearch, status, page, page_size: 15 }),
    { keepPreviousData: true, refetchInterval: 15000 }
  );

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="border-b border-gray-200/80 pb-4 dark:border-gray-800">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-500">
          Fulfilment Queue
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Orders
        </h1>
        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
          Search, filter, and manage all orders
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by reference…"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
        </div>
        <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-800">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setStatus(opt.value); setPage(1); }}
              className={clsx(
                'rounded-md px-3 py-1 text-sm font-medium transition-colors',
                status === opt.value
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders list */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-brand-600" size={28} />
          </div>
        ) : data?.items.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-16 text-center dark:border-gray-700">
            <p className="text-gray-400">No orders found</p>
          </div>
        ) : (
          <>
            <div className={clsx('space-y-2 transition-opacity', isFetching && 'opacity-60')}>
              {data?.items.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </div>

            {/* Pagination */}
            {data && data.total_pages > 1 && (
              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Showing {((page - 1) * 15) + 1}–{Math.min(page * 15, data.total)} of {data.total} orders
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium disabled:opacity-40 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  <span className="flex items-center px-3 text-sm text-gray-600 dark:text-gray-300">
                    {page} / {data.total_pages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                    disabled={page === data.total_pages}
                    className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium disabled:opacity-40 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
