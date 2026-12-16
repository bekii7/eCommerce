import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Order, OrderStatus } from "@/libs/Interface";
import {
  deleteCustomOrder,
  deleteOrder,
  getAllCustomOrders,
  getAllOrders,
  ReceiptReviewAction,
  reviewOrderReceipt,
  updateCustomOrderStatus,
  updateOrderStatus,
} from "@/api/order";

interface OrdersCardProps {
  type: "regular" | "custom";
  status: string;
  paymentFilter?: "all" | "receipt_pending" | "paid";
  reusableButton?: (order: Order, refetch: () => void) => React.ReactNode;
  orderStatuses?: OrderStatus[];
}

const NEXT_STATUS: Record<string, OrderStatus | undefined> = {
  pending: "shipped",
  shipped: "delivered",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_BADGE: Record<
  string,
  { label: string; className: string }
> = {
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  pending_verification: {
    label: "Receipt Needs Approval",
    className: "bg-amber-100 text-amber-800 border-amber-300",
  },
  rejected: {
    label: "Receipt Rejected",
    className: "bg-red-100 text-red-800 border-red-200",
  },
  pending: {
    label: "Payment Pending",
    className: "bg-gray-100 text-gray-700 border-gray-200",
  },
};

const OrdersCard = ({
  type,
  status,
  paymentFilter = "all",
  reusableButton,
}: OrdersCardProps) => {
  const queryClient = useQueryClient();
  const normalizedStatus = status ? status.toLowerCase() : "";
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(
    null
  );

  const {
    data: rawOrders = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-orders", type, normalizedStatus],
    queryFn: () =>
      type === "custom"
        ? getAllCustomOrders(normalizedStatus || undefined)
        : getAllOrders(normalizedStatus || undefined),
  });

  const orders = rawOrders.filter((o) => {
    if (type !== "regular" || paymentFilter === "all") return true;
    if (paymentFilter === "receipt_pending") {
      return o.paymentStatus === "pending_verification";
    }
    if (paymentFilter === "paid") {
      return o.paymentStatus === "paid";
    }
    return true;
  });

  const statusMutation = useMutation({
    mutationFn: ({
      orderId,
      newStatus,
    }: {
      orderId: number;
      newStatus: OrderStatus;
    }) =>
      type === "custom"
        ? updateCustomOrderStatus(orderId, newStatus)
        : updateOrderStatus(orderId, newStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const receiptMutation = useMutation({
    mutationFn: ({
      orderId,
      action,
    }: {
      orderId: number;
      action: ReceiptReviewAction;
    }) => reviewOrderReceipt(orderId, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (orderId: number) =>
      type === "custom" ? deleteCustomOrder(orderId) : deleteOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-gray-500">Loading orders...</div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center text-red-600">
        Failed to load orders: {(error as Error)?.message || "Unknown error"}
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="p-8 text-center text-gray-500 bg-white border rounded-lg">
        No matching{" "}
        {normalizedStatus ? STATUS_LABELS[normalizedStatus] || status : ""}{" "}
        {type} orders found.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {orders.map((order) => {
          const currentStatus = (
            order.status ||
            normalizedStatus ||
            "pending"
          ).toLowerCase();
          const nextStatus = NEXT_STATUS[currentStatus];
          const paymentStatus = order.paymentStatus || "paid";
          const paymentBadge =
            PAYMENT_STATUS_BADGE[paymentStatus] || PAYMENT_STATUS_BADGE.paid;
          const isReceiptPending =
            type === "regular" && paymentStatus === "pending_verification";

          return (
            <div
              key={order.id}
              className="p-5 text-left text-black bg-white border-2 border-orange-500 rounded-xl shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">Order #{order.id}</h2>
                    {type === "regular" && (
                      <span className="px-2.5 py-0.5 text-xs font-medium text-gray-700 bg-gray-100 border rounded-full">
                        {order.paymentMethod === "receipt"
                          ? "Receipt Upload"
                          : "Chapa"}
                      </span>
                    )}
                    {type === "regular" && (
                      <span
                        className={`px-2.5 py-0.5 text-xs font-semibold border rounded-full ${paymentBadge.className}`}
                      >
                        {paymentBadge.label}
                      </span>
                    )}
                  </div>
                  {order.createdAt && (
                    <p className="mt-0.5 text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className="px-3 py-1 text-xs font-semibold text-orange-800 uppercase bg-orange-100 rounded-full">
                    {STATUS_LABELS[currentStatus] || currentStatus}
                  </span>
                  {order.totalAmount !== undefined && order.totalAmount > 0 && (
                    <span className="text-sm font-bold text-gray-900">
                      Total: {order.totalAmount.toFixed(2)} Birr
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1 mt-3 text-sm sm:grid-cols-3">
                <p>
                  <strong>Customer:</strong> {order.name}
                </p>
                <p>
                  <strong>Phone:</strong> {order.phone}
                </p>
                <p>
                  <strong>Address:</strong> {order.address}
                </p>
              </div>

              {order.deliveryInstructions && (
                <p className="mt-2 text-sm text-gray-600">
                  <strong>Delivery Notes:</strong> {order.deliveryInstructions}
                </p>
              )}

              {order.paymentRef && (
                <p className="mt-1 text-xs text-gray-500 break-all">
                  <strong>Payment Ref:</strong>{" "}
                  <span className="font-mono">{order.paymentRef}</span>
                </p>
              )}

              {/* Payment Receipt Photo Box */}
              {type === "regular" &&
                (order.paymentMethod === "receipt" || order.receiptUrl) && (
                  <div className="p-4 mt-4 border border-amber-200 rounded-lg bg-amber-50/50">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        {order.receiptUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewReceiptUrl(order.receiptUrl || null)
                            }
                            className="overflow-hidden border-2 border-amber-400 rounded-lg cursor-pointer shrink-0 hover:opacity-90"
                            title="Click to view full receipt"
                          >
                            <img
                              src={order.receiptUrl}
                              alt={`Receipt for order #${order.id}`}
                              className="object-cover w-24 h-24"
                            />
                          </button>
                        ) : (
                          <div className="flex items-center justify-center w-24 h-24 text-xs text-gray-400 bg-white border rounded-lg">
                            No Receipt Image
                          </div>
                        )}

                        <div className="text-sm">
                          <p className="font-bold text-gray-900">
                            Customer Payment Receipt
                          </p>
                          <p className="mt-0.5 text-xs text-gray-600">
                            {isReceiptPending
                              ? "Verify the receipt image matches the order total before approving."
                              : paymentStatus === "paid"
                              ? "Receipt verified and approved."
                              : "Receipt was rejected."}
                          </p>
                          {order.receiptUrl && (
                            <div className="flex gap-3 mt-2 text-xs font-semibold">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewReceiptUrl(order.receiptUrl || null)
                                }
                                className="text-orange-600 underline cursor-pointer"
                              >
                                View Larger
                              </button>
                              <a
                                href={order.receiptUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-gray-600 underline"
                              >
                                Open in New Tab
                              </a>
                            </div>
                          )}
                        </div>
                      </div>

                      {isReceiptPending && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={receiptMutation.isPending}
                            onClick={() =>
                              receiptMutation.mutate({
                                orderId: order.id,
                                action: "approve",
                              })
                            }
                            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                          >
                            Approve Receipt
                          </button>
                          <button
                            type="button"
                            disabled={receiptMutation.isPending}
                            onClick={() =>
                              receiptMutation.mutate({
                                orderId: order.id,
                                action: "approve_and_ship",
                              })
                            }
                            className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-50"
                          >
                            Approve & Ship
                          </button>
                          <button
                            type="button"
                            disabled={receiptMutation.isPending}
                            onClick={() =>
                              receiptMutation.mutate({
                                orderId: order.id,
                                action: "reject",
                              })
                            }
                            className="px-3 py-2 text-xs font-semibold text-red-600 bg-white border border-red-400 rounded-lg hover:bg-red-50 cursor-pointer disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {order.externalLink && (
                <p className="mt-2 text-sm">
                  <strong>Product Link:</strong>{" "}
                  <a
                    href={order.externalLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-orange-600 underline break-all"
                  >
                    {order.externalLink}
                  </a>
                </p>
              )}

              <h3 className="mt-4 mb-2 text-sm font-bold text-gray-700">
                Products ({order.products.length})
              </h3>
              <div className="space-y-3">
                {order.products.map((product, idx) => (
                  <div
                    key={`${product.id}-${idx}`}
                    className="flex flex-col gap-4 p-3 border border-gray-200 rounded-lg sm:flex-row sm:items-center"
                  >
                    {product.photo ? (
                      <img
                        src={product.photo}
                        alt={product.name}
                        className="object-cover w-20 h-20 border rounded-md shrink-0"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-20 h-20 text-xs text-gray-400 bg-gray-100 border rounded-md shrink-0">
                        No Image
                      </div>
                    )}

                    <div className="flex-1 min-w-0 text-sm">
                      <p className="font-semibold break-words">
                        {product.name}
                      </p>
                      <div className="flex flex-wrap gap-4 mt-1 text-gray-600">
                        <span>
                          <strong>Price:</strong> {product.price} Birr
                        </span>
                        <span>
                          <strong>Qty:</strong> {product.quantity}
                        </span>
                        {product.size && product.size !== "-" && (
                          <span>
                            <strong>Size:</strong> {product.size}
                          </span>
                        )}
                        {product.color && product.color !== "-" && (
                          <span>
                            <strong>Color:</strong> {product.color}
                          </span>
                        )}
                      </div>
                      {product.description && (
                        <p className="mt-1 text-xs text-gray-500">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t">
                {reusableButton ? (
                  reusableButton(order, () => refetch())
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {!isReceiptPending && nextStatus && (
                      <button
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            orderId: order.id,
                            newStatus: nextStatus,
                          })
                        }
                        className="px-4 py-2 text-sm font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-50"
                      >
                        Mark as {STATUS_LABELS[nextStatus]}
                      </button>
                    )}
                    {!isReceiptPending &&
                      currentStatus !== "cancelled" &&
                      currentStatus !== "delivered" && (
                        <button
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              orderId: order.id,
                              newStatus: "cancelled",
                            })
                          }
                          className="px-4 py-2 text-sm font-semibold text-red-600 border border-red-500 rounded-lg hover:bg-red-50 cursor-pointer disabled:opacity-50"
                        >
                          Cancel Order
                        </button>
                      )}
                    {isReceiptPending && (
                      <span className="text-xs font-medium text-amber-700">
                        Approve or reject the payment receipt above to proceed.
                      </span>
                    )}
                  </div>
                )}

                <button
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (window.confirm(`Delete order #${order.id}?`)) {
                      deleteMutation.mutate(order.id);
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-600 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fullscreen Receipt Lightbox Modal */}
      {previewReceiptUrl && (
        <div
          onClick={() => setPreviewReceiptUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl max-h-[90vh] bg-white p-3 rounded-xl shadow-2xl overflow-auto"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b">
              <h3 className="text-sm font-bold text-gray-800">
                Payment Receipt Preview
              </h3>
              <button
                type="button"
                onClick={() => setPreviewReceiptUrl(null)}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-gray-800 rounded hover:bg-gray-700 cursor-pointer"
              >
                Close
              </button>
            </div>
            <img
              src={previewReceiptUrl}
              alt="Full payment receipt"
              className="max-h-[80vh] w-auto mx-auto rounded"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default OrdersCard;
