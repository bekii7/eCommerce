import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { toast } from "react-toastify";
import { completeMockChapaPayment } from "../api";

const PAYMENT_METHODS = [
  { id: "telebirr", label: "Telebirr", hint: "09XXXXXXXX" },
  { id: "cbebirr", label: "CBE Birr", hint: "09XXXXXXXX" },
  { id: "mpesa", label: "M-Pesa", hint: "07XXXXXXXX" },
  { id: "card", label: "Bank Card (Mock)", hint: "4242 •••• •••• 4242" },
];

const ChapaMockCheckoutPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const txRef = searchParams.get("tx_ref") || "";
  const amount = searchParams.get("amount") || "0.00";
  const currency = searchParams.get("currency") || "ETB";

  const [selectedMethod, setSelectedMethod] = useState("telebirr");
  const [accountInput, setAccountInput] = useState("0911223344");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAction = async (action: "success" | "failed" | "cancel") => {
    if (!txRef) {
      toast.error("Missing transaction reference.");
      return;
    }

    setIsProcessing(true);
    try {
      const response = await completeMockChapaPayment({
        txRef,
        action,
        method: selectedMethod,
      });

      if (response.status === 401) {
        navigate("/sign-in");
        throw new Error("You need to be signed in!");
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Payment request failed");
      }

      if (action === "success") {
        navigate(`/checkout/success?tx_ref=${encodeURIComponent(txRef)}`);
      } else if (action === "failed") {
        toast.error("Simulated payment failed. You can retry or cancel.");
      } else {
        navigate("/checkout/cancel");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!txRef) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4 py-nav min-h-navOffset">
        <div className="w-full max-w-md p-6 text-center bg-white rounded-lg shadow-md">
          <h1 className="text-xl font-bold text-red-600">
            Invalid Payment Session
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            No transaction reference was provided.
          </p>
          <button
            onClick={() => navigate("/checkout")}
            className="px-6 py-2 mt-4 font-semibold text-white bg-orange-500 rounded-md hover:bg-orange-600"
          >
            Back to Checkout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center px-4 py-nav min-h-navOffset">
      <div className="w-full max-w-md p-6 bg-white border border-gray-200 rounded-xl shadow-lg">
        <div className="flex items-center justify-between pb-4 border-b">
          <div>
            <span className="px-2 py-0.5 text-xs font-semibold text-emerald-700 bg-emerald-100 rounded-full">
              CHAPA SANDBOX MOCK
            </span>
            <h1 className="mt-2 text-xl font-bold text-gray-900">
              Complete Payment
            </h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Total Amount</p>
            <p className="text-xl font-extrabold text-emerald-600">
              {Number(amount).toFixed(2)} {currency}
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-500 break-all">
          Ref: <span className="font-mono">{txRef}</span>
        </p>

        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold text-gray-700">
            Select Payment Method
          </p>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method.id}
                type="button"
                onClick={() => setSelectedMethod(method.id)}
                className={`p-3 text-sm font-medium text-left border rounded-lg transition-all ${
                  selectedMethod === method.id
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                {method.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <label className="block mb-1 text-sm font-medium text-gray-700">
            {selectedMethod === "card" ? "Test Card Number" : "Phone Number"}
          </label>
          <input
            type="text"
            value={accountInput}
            onChange={(e) => setAccountInput(e.target.value)}
            placeholder={
              PAYMENT_METHODS.find((m) => m.id === selectedMethod)?.hint
            }
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-col gap-2 mt-6">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => handleAction("success")}
            className="relative flex items-center justify-center w-full px-4 py-2.5 font-bold text-white bg-emerald-600 rounded-md hover:bg-emerald-700 disabled:bg-emerald-400"
          >
            {isProcessing && (
              <ClipLoader size={16} color="white" className="mr-2" />
            )}
            Pay {Number(amount).toFixed(2)} {currency} (Simulate Success)
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => handleAction("failed")}
            className="w-full px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-50"
          >
            Simulate Failed Payment
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => handleAction("cancel")}
            className="w-full px-4 py-2 text-sm font-medium text-gray-600 rounded-md hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel & Return to Store
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChapaMockCheckoutPage;
