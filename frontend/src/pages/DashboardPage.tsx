import React from 'react';
import { DashboardStats } from '../components/dashboard/DashboardStats';
import { Link } from 'react-router-dom';
import { Plus, ClipboardList } from 'lucide-react';

const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-6 animate-slide-up">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-200/80 pb-4 dark:border-gray-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-500">
            Operations Overview
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Live overview of orders and inventory status
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/create"
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-brand-600 active:scale-95"
          >
            <Plus size={15} />
            New Order
          </Link>
          <Link
            to="/orders"
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
          >
            <ClipboardList size={15} />
            All Orders
          </Link>
        </div>
      </div>

      <DashboardStats />
    </div>
  );
};

export default DashboardPage;
