import { apiClient } from './client';
import type {
  Product,
  Order,
  OrderListPage,
  DashboardStats,
  CreateOrderPayload,
  UpdateStatusPayload,
  OrderStatus,
} from '../types';

// ── Products ──────────────────────────────────────────────────────────────
export const fetchProducts = async (): Promise<Product[]> => {
  const { data } = await apiClient.get<Product[]>('/products/');
  return data;
};

// ── Orders ────────────────────────────────────────────────────────────────
export const createOrder = async (payload: CreateOrderPayload): Promise<Order> => {
  const { data } = await apiClient.post<Order>('/orders/', payload);
  return data;
};

export const fetchOrders = async (params: {
  search?: string;
  status?: OrderStatus | '';
  page?: number;
  page_size?: number;
}): Promise<OrderListPage> => {
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)
  );
  const { data } = await apiClient.get<OrderListPage>('/orders/', { params: cleaned });
  return data;
};

export const fetchOrder = async (id: number): Promise<Order> => {
  const { data } = await apiClient.get<Order>(`/orders/${id}`);
  return data;
};

export const updateOrderStatus = async (
  id: number,
  payload: UpdateStatusPayload
): Promise<Order> => {
  const { data } = await apiClient.patch<Order>(`/orders/${id}/status`, payload);
  return data;
};

export const fetchDashboardStats = async (): Promise<DashboardStats> => {
  const { data } = await apiClient.get<DashboardStats>('/orders/stats/dashboard');
  return data;
};
