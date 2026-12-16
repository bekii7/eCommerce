import { useState } from "react";
import OrdersCard from "@/components/OrdersCard";

type FilterTab = "all" | "receipt_pending" | "paid";

export default function Regular_Orders() {
  const [paymentFilter, setPaymentFilter] = useState<FilterTab>("all");

  const tabs: { id: FilterTab; label: string }[] = [
    { id: "all", label: "All Pending Orders" },
    { id: "receipt_pending", label: "Receipts Awaiting Approval" },
    { id: "paid", label: "Paid (Ready to Ship)" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">
          Pending Normal Orders
        </h1>

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPaymentFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full cursor-pointer transition-colors ${
                paymentFilter === tab.id
                  ? "bg-orange-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <OrdersCard
        type="regular"
        status="pending"
        paymentFilter={paymentFilter}
      />
    </div>
  );
}
