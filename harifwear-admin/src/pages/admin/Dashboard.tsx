import React from "react";
import { Link } from "react-router-dom";

const Dashboard: React.FC = () => {
  return (
    <div className="p-4 text-black">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Admin Dashboard</h1>
      <div className="flex flex-col max-w-sm gap-4">
        <Link
          className="px-6 py-3 font-semibold text-left text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors"
          to="/normal_orders"
        >
          Normal orders
        </Link>

        <Link
          className="px-6 py-3 font-semibold text-left text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors"
          to="/custom_orders"
        >
          Custom orders
        </Link>

        <Link
          to="/order_status"
          className="flex items-center justify-between w-full px-6 py-3 font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors"
        >
          Order status
        </Link>

        <Link
          className="px-6 py-3 font-semibold text-left text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors"
          to="/users"
        >
          User account management
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
