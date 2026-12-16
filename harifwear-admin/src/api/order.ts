import { api } from "@/api";
<<<<<<< HEAD
import { Order, OrderStatus } from "@/libs/Interface";

export type { OrderStatus };
export type ReceiptReviewAction = "approve" | "approve_and_ship" | "reject";
=======
import { OrderStatus } from "@/types/order";
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

// -------------------------------
// Normal Orders
// -------------------------------

<<<<<<< HEAD
export const getAllOrders = async (status?: string): Promise<Order[]> => {
  const params = status ? { status: status.toLowerCase() } : undefined;
  const { data } = await api.get<Order[]>("/api/admin/order", { params });
  return data;
};

export const updateOrderStatus = (
  orderId: string | number,
  status: OrderStatus
) => api.patch(`/api/admin/order/${orderId}`, { status });
=======
export const getAllOrders = () => api.get("/api/admin/order");
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

export const reviewOrderReceipt = (
  orderId: string | number,
  action: ReceiptReviewAction
) => api.patch(`/api/admin/order/${orderId}/receipt`, { action });

<<<<<<< HEAD
export const deleteOrder = (orderId: string | number) =>
=======
export const deleteOrder = (orderId: string) =>
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
  api.delete(`/api/admin/order/${orderId}`);

// -------------------------------
// Custom Orders
// -------------------------------

<<<<<<< HEAD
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
=======
export const getAllCustomOrders = () => api.get("/api/admin/order/custom");
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f

export const updateCustomOrderStatus = (
  customOrderId: string | number,
  status: OrderStatus
) => updateCustomOrder(customOrderId, { status });

export const deleteCustomOrder = (customOrderId: string | number) =>
  api.delete(`/api/admin/order/custom/${customOrderId}`);

// -------------------------------
// Single Order
// -------------------------------

export const getOrderById = (orderId: string) =>
  api.get(`/api/admin/order/${orderId}`);

export const getCustomOrderById = (customOrderId: string) =>
  api.get(`/api/admin/order/custom/${customOrderId}`);
