import { api } from "@/api";
import { Order, OrderStatus } from "@/libs/Interface";

export type { OrderStatus };
export type ReceiptReviewAction = "approve" | "approve_and_ship" | "reject";

// -------------------------------
// Normal Orders
// -------------------------------

export const getAllOrders = async (status?: string): Promise<Order[]> => {
  const params = status ? { status: status.toLowerCase() } : undefined;
  const { data } = await api.get<Order[]>("/api/admin/order", { params });
  return data;
};

export const updateOrderStatus = (
  orderId: string | number,
  status: OrderStatus
) => api.patch(`/api/admin/order/${orderId}`, { status });

export const reviewOrderReceipt = (
  orderId: string | number,
  action: ReceiptReviewAction
) => api.patch(`/api/admin/order/${orderId}/receipt`, { action });

export const deleteOrder = (orderId: string | number) =>
  api.delete(`/api/admin/order/${orderId}`);

// -------------------------------
// Custom Orders
// -------------------------------

export const getAllCustomOrders = async (status?: string): Promise<Order[]> => {
  const params = status ? { status: status.toLowerCase() } : undefined;
  const { data } = await api.get<Order[]>("/api/admin/order/custom", {
    params,
  });
  return data;
};

export const updateCustomOrder = (
  customOrderId: string | number,
  payload: { status?: OrderStatus; price?: number }
) => api.patch(`/api/admin/order/custom/${customOrderId}`, payload);

export const updateCustomOrderStatus = (
  customOrderId: string | number,
  status: OrderStatus
) => updateCustomOrder(customOrderId, { status });

export const deleteCustomOrder = (customOrderId: string | number) =>
  api.delete(`/api/admin/order/custom/${customOrderId}`);
