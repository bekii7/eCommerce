import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import clsx from "clsx";
import OrdersCard from "@/components/OrdersCard";
import { OrderStatus } from "@/libs/Interface";

const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function OrdersStatus() {
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>("pending");
  const [orderType, setOrderType] = useState<"regular" | "custom">("regular");

  return (
    <div className="p-4 mx-auto font-sans">
      <h1 className="mb-6 text-2xl font-bold text-center text-gray-900">
        Order Status Management
      </h1>

      <div className="flex flex-wrap justify-center gap-2 mb-6">
        {ORDER_STATUSES.map((statusItem) => (
          <button
            key={statusItem.value}
            onClick={() => setSelectedStatus(statusItem.value)}
            className={clsx(
              "px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors",
              selectedStatus === statusItem.value
                ? "bg-orange-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            )}
          >
            {statusItem.label}
          </button>
        ))}
      </div>

      <Tabs.Root
        value={orderType}
        onValueChange={(val) => setOrderType(val as "regular" | "custom")}
      >
        <Tabs.List className="flex justify-center mb-6 border-b border-gray-200">
          <Tabs.Trigger
            value="regular"
            className={clsx(
              "px-5 py-2.5 font-semibold text-sm border-b-2 cursor-pointer",
              orderType === "regular"
                ? "text-orange-600 border-orange-600"
                : "text-gray-600 border-transparent"
            )}
          >
            Regular Orders
          </Tabs.Trigger>
          <Tabs.Trigger
            value="custom"
            className={clsx(
              "px-5 py-2.5 font-semibold text-sm border-b-2 cursor-pointer",
              orderType === "custom"
                ? "text-orange-600 border-orange-600"
                : "text-gray-600 border-transparent"
            )}
          >
            Custom Orders
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="regular">
          <OrdersCard
            type="regular"
            status={selectedStatus}
            orderStatuses={ORDER_STATUSES.map((s) => s.value)}
          />
        </Tabs.Content>
        <Tabs.Content value="custom">
          <OrdersCard
            type="custom"
            status={selectedStatus}
            orderStatuses={ORDER_STATUSES.map((s) => s.value)}
          />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
