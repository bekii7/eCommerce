import { useNavigate } from "react-router-dom";

const CheckoutCancelPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center px-4 py-nav min-h-navOffset">
      <div className="w-full max-w-md p-8 text-center bg-white rounded-lg shadow-md">
        <h1 className="text-2xl font-bold text-gray-900">Payment Cancelled</h1>
        <p className="mt-2 text-sm text-gray-600">
          Your payment was cancelled. Your cart items are still saved so you can
          try again whenever you're ready.
        </p>
        <div className="flex flex-col gap-2 mt-6">
          <button
            onClick={() => navigate("/checkout")}
            className="w-full px-6 py-2 font-semibold text-white bg-orange-500 rounded-md hover:bg-orange-600"
          >
            Return to Checkout
          </button>
          <button
            onClick={() => navigate("/products")}
            className="w-full px-6 py-2 font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Browse Products
          </button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutCancelPage;
