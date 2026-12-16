import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllCustomOrders, updateCustomOrder } from "@/api/order";
import { OrderStatus } from "@/libs/Interface";

const Custom_order = () => {
  const queryClient = useQueryClient();
  const [prices, setPrices] = useState<Record<number, string>>({});

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["admin-orders", "custom", "pending"],
    queryFn: () => getAllCustomOrders("pending"),
  });

  const mutation = useMutation({
    mutationFn: ({
      id,
      price,
      status,
    }: {
      id: number;
      price?: number;
      status?: OrderStatus;
    }) => updateCustomOrder(id, { price, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading custom orders...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center text-red-600">
        Failed to load custom orders:{" "}
        {(error as Error)?.message || "Unknown error"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">
        Pending Custom Orders
      </h1>

      {orders.length === 0 ? (
        <div className="p-8 text-center text-gray-500 bg-white border rounded-lg">
          No pending custom orders found.
        </div>
      ) : (
        orders.map((order) => {
          const inputPrice =
            prices[order.id] !== undefined
              ? prices[order.id]
              : order.quotedPrice
              ? String(order.quotedPrice)
              : "";

          return (
            <div
              key={order.id}
              className="p-5 bg-white border-2 border-orange-500 rounded-xl shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b">
                <div>
                  <h2 className="text-lg font-bold">
                    Custom Order #{order.id}
                  </h2>
                  {order.createdAt && (
                    <p className="text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <span className="px-3 py-1 text-xs font-semibold uppercase bg-orange-100 text-orange-800 rounded-full">
                  {order.status || "Pending"}
                </span>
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

              {order.externalLink && (
                <p className="mt-2 text-sm">
                  <strong>External Link:</strong>{" "}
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

              {order.notes && (
                <p className="mt-1 text-sm text-gray-600">
                  <strong>Notes:</strong> {order.notes}
                </p>
              )}

              <div className="mt-4 space-y-3">
                {order.products.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-col gap-4 p-3 border border-gray-200 rounded-lg sm:flex-row sm:items-center"
                  >
                    {product.photo ? (
                      <img
                        src={product.photo}
                        alt={product.name}
                        className="object-cover w-24 h-24 border rounded-md shrink-0"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-24 h-24 text-xs text-gray-400 bg-gray-100 border rounded-md shrink-0">
                        No Image
                      </div>
                    )}

                    <div className="flex-1 space-y-2 text-sm">
                      <p className="text-base font-semibold">{product.name}</p>
                      {product.description && (
                        <p className="text-gray-600">
                          <strong>Description:</strong> {product.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <label className="font-semibold">
                          Price (Birr):
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={inputPrice}
                            onChange={(e) =>
                              setPrices((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="0.00"
                            className="w-32 px-2 py-1 ml-2 border border-gray-300 rounded focus:outline-none focus:border-orange-500"
                          />
                        </label>

                        <button
                          disabled={mutation.isPending}
                          onClick={() => {
                            const parsed = Number(inputPrice);
                            if (!inputPrice || Number.isNaN(parsed) || parsed <= 0) {
                              alert("Please enter a valid price in Birr.");
                              return;
                            }
                            mutation.mutate({
                              id: order.id,
                              price: parsed,
                              status: "shipped",
                            });
                          }}
                          className="px-4 py-1.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                        >
                          Save Price & Approve
                        </button>

                        <button
                          disabled={mutation.isPending}
                          onClick={() =>
                            mutation.mutate({
                              id: order.id,
                              status: "cancelled",
                            })
                          }
                          className="px-4 py-1.5 text-sm font-semibold text-red-600 border border-red-500 rounded-lg hover:bg-red-50 cursor-pointer disabled:opacity-50"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default Custom_order;
