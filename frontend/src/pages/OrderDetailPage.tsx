import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { OrderDetail } from '../components/orders/OrderDetail';
import { ChevronLeft } from 'lucide-react';

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);

  if (!orderId || isNaN(orderId)) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
        Invalid order ID.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
      >
        <ChevronLeft size={16} />
        Back to Orders
      </Link>
      <OrderDetail orderId={orderId} />
    </div>
  );
};

export default OrderDetailPage;
