// Shared TypeScript types mirroring the backend schemas

export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'cancelled';

export interface Product {
  id: number;
  name: string;
  sku: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  category: string | null;
  is_active: boolean;
  in_stock: boolean;
  low_stock: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItemResponse {
  id: number;
  product_id: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface StatusLog {
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  note: string | null;
  changed_at: string;
}

export interface Order {
  id: number;
  reference: string;
  status: OrderStatus;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItemResponse[];
  status_logs: StatusLog[];
}

export interface OrderListItem {
  id: number;
  reference: string;
  status: OrderStatus;
  total: number;
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface OrderListPage {
  items: OrderListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_orders: number;
  placed: number;
  packed: number;
  shipped: number;
  cancelled: number;
  total_revenue: number;
  today_revenue: number;
  today_orders: number;
  low_stock_products: number;
}

export interface CreateOrderPayload {
  items: { product_id: number; quantity: number }[];
  notes?: string;
}

export interface UpdateStatusPayload {
  status: OrderStatus;
  note?: string;
}

// Valid transitions (mirrors backend VALID_TRANSITIONS)
export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: [],
  cancelled: [],
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'Placed',
  packed: 'Packed',
  shipped: 'Shipped',
  cancelled: 'Cancelled',
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  placed: 'bg-blue-100 text-blue-800',
  packed: 'bg-yellow-100 text-yellow-800',
  shipped: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};
