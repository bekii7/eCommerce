import React from "react";
import { Link } from "react-router-dom";

const Dashboard: React.FC = () => {
  return (
<<<<<<< HEAD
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
=======
    <div className="px-2 py-8 text-black">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold text-gray-800">
            Admin Dashboard
          </h1>
          <p className="text-sm text-gray-600">
            Dashbaord for managing Harifwear orders and operations.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            to="/orders"
            className="w-full max-w-xl p-6 transition bg-white border border-orange-100 shadow-sm rounded-2xl hover:shadow-md hover:bg-orange-50"
          >
            <h2 className="text-lg font-medium text-orange-700">
              Order Management
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              View, update, and track customer orders.
            </p>
          </Link>

          <div className="w-full max-w-xl p-6 border border-gray-300 border-dashed shadow-inner opacity-50 cursor-not-allowed select-none rounded-2xl bg-gray-50">
            <h2 className="text-lg font-medium text-gray-500">
              User Management
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Manage roles and permissions.
            </p>
          </div>
        </div>
>>>>>>> 40a510bb83e370e9570320c42887622f16cd2a1f
      </div>
    </div>
  );
};

export default Dashboard;
