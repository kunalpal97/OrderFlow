import React from 'react';
import { useQuery } from 'react-query';
import { fetchDashboardStats } from '../../api';
import {
  TrendingUp,
  ShoppingBag,
  Package,
  Truck,
  XCircle,
  Clock,
  AlertTriangle,
  IndianRupee,
  Loader2,
} from 'lucide-react';
import { clsx } from 'clsx';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  sub?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color, sub }) => (
  <div className="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
    <div className={clsx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', color)}>
      {icon}
    </div>
    <div>
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
        {label}
      </p>
      <p className="mt-0.5 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export const DashboardStats: React.FC = () => {
  const { data, isLoading } = useQuery('dashboard', fetchDashboardStats, {
    refetchInterval: 15000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-brand-600" size={28} />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={data.total_orders}
          icon={<ShoppingBag size={22} className="text-white" />}
          color="bg-brand-600"
          sub={`${data.today_orders} today`}
        />
        <StatCard
          label="Total Revenue"
          value={`₹${Number(data.total_revenue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
          icon={<IndianRupee size={22} className="text-white" />}
          color="bg-emerald-600"
          sub={`₹${Number(data.today_revenue).toLocaleString('en-IN', { maximumFractionDigits: 0 })} today`}
        />
        <StatCard
          label="Awaiting Fulfilment"
          value={data.placed + data.packed}
          icon={<TrendingUp size={22} className="text-white" />}
          color="bg-blue-600"
          sub={`${data.placed} placed, ${data.packed} packed`}
        />
        <StatCard
          label="Low Stock Products"
          value={data.low_stock_products}
          icon={<AlertTriangle size={22} className="text-white" />}
          color={data.low_stock_products > 0 ? 'bg-orange-500' : 'bg-gray-400'}
          sub={data.low_stock_products > 0 ? 'Restock soon' : 'All good'}
        />
      </div>

      {/* Status breakdown */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h3 className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
          Orders by Status
        </h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: 'Placed', value: data.placed, icon: <Clock size={18} />, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
            { label: 'Packed', value: data.packed, icon: <Package size={18} />, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' },
            { label: 'Shipped', value: data.shipped, icon: <Truck size={18} />, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
            { label: 'Cancelled', value: data.cancelled, icon: <XCircle size={18} />, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className={clsx('flex items-center gap-3 rounded-lg p-4', color)}>
              {icon}
              <div>
                <p className="text-xs font-medium opacity-70">{label}</p>
                <p className="text-xl font-bold">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
