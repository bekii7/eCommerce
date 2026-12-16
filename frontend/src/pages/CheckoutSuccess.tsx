import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "react-query";
import { PulseLoader } from "react-spinners";
import { verifyChapaPayment } from "../api";
import useCartContext from "../hooks/useCartContext";
import { CartActions } from "../contexts/CartContext";

const CheckoutSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { cartDispatch } = useCartContext();

  const mode = searchParams.get("mode");
  const orderId = searchParams.get("order_id");
  const receiptAmount = searchParams.get("amount");
  const receiptCurrency = searchParams.get("currency") || "Birr";
  const txRef = searchParams.get("tx_ref");

  const [status, setStatus] = useState<
    "loading" | "paid" | "receipt_submitted" | "error"
  >(mode === "receipt" ? "receipt_submitted" : "loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentInfo, setPaymentInfo] = useState<{
    amount?: number;
    currency?: string;
  }>({});
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (mode === "receipt") {
      setStatus("receipt_submitted");
      return;
    }

    if (!txRef) {
      setStatus("error");
      setErrorMessage("Missing transaction reference.");
      return;
    }

    if (verifiedRef.current) return;
    verifiedRef.current = true;

    const verify = async () => {
      try {
        const response = await verifyChapaPayment(txRef);
        const data = await response.json();

        if (!response.ok || data.status !== "paid") {
          throw new Error(
            data.message || "Payment has not been completed yet."
          );
        }

        setPaymentInfo({ amount: data.amount, currency: data.currency });
        cartDispatch({ type: CartActions.CLEAR_CART, from: "placeOrder" });
        queryClient.invalidateQueries();
        setStatus("paid");
      } catch (err: any) {
        setStatus("error");
        setErrorMessage(err.message || "Could not verify payment.");
      }
    };

    verify();
  }, [mode, txRef, cartDispatch, queryClient]);

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-nav min-h-navOffset">
        <PulseLoader color="#f97316" size={16} />
        <p className="text-gray-600">Verifying your payment...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-nav min-h-navOffset">
        <div className="w-full max-w-md p-6 text-center bg-white rounded-lg shadow-md">
          <h1 className="text-2xl font-bold text-red-600">
            Payment Verification Failed
          </h1>
          <p className="mt-2 text-sm text-gray-600">{errorMessage}</p>
          <button
            onClick={() => navigate("/checkout")}
            className="px-6 py-2 mt-5 font-semibold text-white bg-orange-500 rounded-md hover:bg-orange-600"
          >
            Return to Checkout
          </button>
        </div>
      </div>
    );
  }

  if (status === "receipt_submitted") {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-nav min-h-navOffset">
        <div className="w-full max-w-md p-8 text-center bg-white rounded-lg shadow-md">
          <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 text-2xl text-amber-600 bg-amber-100 rounded-full">
            ✓
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            Receipt Submitted!
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Your order has been received and your payment receipt is being
            reviewed by our admin team.
          </p>

          <div className="p-3.5 mt-4 text-xs text-left text-amber-900 border border-amber-200 rounded-lg bg-amber-50 space-y-1.5">
            <p className="font-semibold">What happens next?</p>
            <p>
              • <strong>Please wait for our payment approval email</strong> once
              the admin verifies your receipt.
            </p>
            <p>
              • <strong>Please wait for a shipping confirmation email</strong>{" "}
              as soon as your order is packed and shipped to your address.
            </p>
          </div>

          {receiptAmount && (
            <p className="mt-4 text-lg font-semibold text-orange-600">
              Total: {Number(receiptAmount).toFixed(2)} {receiptCurrency}
            </p>
          )}

          {orderId && (
            <p className="mt-1 text-xs text-gray-500">
              Order ID:{" "}
              <span className="font-mono font-semibold">#{orderId}</span>
            </p>
          )}

          <div className="flex flex-col gap-2 mt-6">
            <button
              onClick={() => navigate("/products")}
              className="w-full px-6 py-2 font-semibold text-white bg-orange-500 rounded-md hover:bg-orange-600"
            >
              Continue Shopping
            </button>
            <button
              onClick={() => navigate("/")}
              className="w-full px-6 py-2 font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center px-4 py-nav min-h-navOffset">
      <div className="w-full max-w-md p-8 text-center bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 text-2xl text-emerald-600 bg-emerald-100 rounded-full">
          ✓
        </div>
        <h1 className="text-2xl font-bold text-gray-900">
          Payment Successful!
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Your payment is confirmed and your order has been placed.
        </p>

        <div className="p-3.5 mt-4 text-xs text-left text-emerald-900 border border-emerald-200 rounded-lg bg-emerald-50 space-y-1">
          <p className="font-semibold">What happens next?</p>
          <p>
            • <strong>Please wait for a shipping confirmation email</strong> —
            we will email you as soon as our admin team ships your order!
          </p>
        </div>

        {paymentInfo.amount !== undefined && (
          <p className="mt-4 text-lg font-semibold text-emerald-600">
            Paid: {Number(paymentInfo.amount).toFixed(2)}{" "}
            {paymentInfo.currency || "Birr"}
          </p>
        )}

        <p className="mt-1 text-xs text-gray-500 break-all">
          Transaction Ref: <span className="font-mono">{txRef}</span>
        </p>

        <div className="flex flex-col gap-2 mt-6">
          <button
            onClick={() => navigate("/products")}
            className="w-full px-6 py-2 font-semibold text-white bg-orange-500 rounded-md hover:bg-orange-600"
          >
            Continue Shopping
          </button>
          <button
            onClick={() => navigate("/")}
            className="w-full px-6 py-2 font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSuccessPage;
