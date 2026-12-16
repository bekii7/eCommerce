import React, { useState } from "react";
import useCartContext from "../hooks/useCartContext";
import { deliveryFee, fixLength, priceOfCart } from "../utils";
import { CartActions } from "../contexts/CartContext";
import { FiMinus, FiUpload, FiX } from "react-icons/fi";
import ConfirmBeforeAction from "../components/ConfirmBeforeAction";
import { useNavigate } from "react-router-dom";
import { FormProvider, SubmitHandler, useForm } from "react-hook-form";
import { cn } from "../lib/utils";
import { ClipLoader } from "react-spinners";
import { Order } from "../types";
import DeliveryInfoForm from "../components/DeliveryInfoForm";
import { toast } from "react-toastify";
import {
  initializeChapaPayment,
  saveDeliveryInfo,
  submitReceiptOrder,
} from "../api";
import { useDeliveryInfoContext } from "../contexts/DeliveryInfoContext";
import { siteUrl } from "../config";

type PaymentChoice = "chapa" | "receipt";

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

const CheckoutPage = () => {
  const { cartState, cartDispatch } = useCartContext();
  const navigate = useNavigate();

  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>("chapa");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [transactionRef, setTransactionRef] = useState("");

  const methods = useForm<Order>();
  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  const { triggerRefresh } = useDeliveryInfoContext();

  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      toast.error("Receipt photo must be smaller than 8MB.");
      return;
    }

    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };

  const clearReceipt = () => {
    setReceiptFile(null);
    setReceiptPreview(null);
  };

  const onSubmit: SubmitHandler<Order> = async (data) => {
    try {
      if (paymentChoice === "receipt") {
        if (!receiptFile) {
          toast.error("Please upload a photo of your payment receipt!");
          return;
        }

        const receiptDataUrl = await readFileAsDataUrl(receiptFile);
        const response = await submitReceiptOrder({
          body: {
            products: cartState.items,
            ...data,
            receiptDataUrl,
            receiptFileName: receiptFile.name,
            transactionRef,
          },
        });

        if (data.deliveryInfo.saveInfo) {
          await saveDeliveryInfo(data.deliveryInfo, triggerRefresh);
        }

        if (response.status === 401) {
          navigate("/sign-in");
          throw new Error("You need to be signed in!");
        }

        const resData = await response.json();
        if (!response.ok) {
          throw new Error(resData.message || "Failed to submit receipt order");
        }

        cartDispatch({ type: CartActions.CLEAR_CART, from: "placeOrder" });
        navigate(
          `/checkout/success?mode=receipt&order_id=${encodeURIComponent(
            resData.orderId || ""
          )}&amount=${encodeURIComponent(
            resData.amount || ""
          )}&currency=${encodeURIComponent(resData.currency || "Birr")}`
        );
        return;
      }

      // Option 1: Pay with Chapa
      const response = await initializeChapaPayment({
        body: {
          products: cartState.items,
          ...data,
          frontendUrl: siteUrl,
        },
      });

      if (data.deliveryInfo.saveInfo) {
        await saveDeliveryInfo(data.deliveryInfo, triggerRefresh);
      }

      if (response.status === 401) {
        navigate("/sign-in");
        throw new Error("You need to be signed in!");
      }

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.message);
      }

      if (resData.mock) {
        const target = new URL(resData.checkoutUrl);
        navigate(`${target.pathname}${target.search}`);
      } else {
        window.location.href = resData.checkoutUrl;
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const subtotal = priceOfCart(cartState.items);
  const fee = deliveryFee(subtotal);
  const total = (subtotal + fee).toFixed(2);

  return (
    <div className="flex flex-col items-center gap-4 xl:px-12 py-nav">
      <h1 className="text-2xl font-black md:text-3xl">Check Out</h1>
      <main className="relative grid w-full grid-cols-1 gap-y-6 xl:gap-x-6 py-4 max-w-[90vw] md:max-w-[75vw] xl:max-w-[90vw] md:px-6 xl:grid-cols-3">
        {/* Order Summary */}
        <section className="col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="mb-4 text-lg font-bold md:text-xl">Order Summary</h2>
            <ConfirmBeforeAction
              title="Are you sure?"
              description="This will delete all the items in your cart. This action is not reversible!"
              onClick={() => {
                cartDispatch({ type: CartActions.CLEAR_CART });
              }}
              disabled={cartState.size == 0}
            >
              <span
                className={`px-2 text-red-700 disabled:text-gray-600 ${
                  cartState.size != 0 && "hover:text-red-600"
                }`}
              >
                Clear All
              </span>
            </ConfirmBeforeAction>
          </div>
          <div className="p-6 bg-white rounded-lg shadow-md">
            {cartState.size == 0 ? (
              <div className="text-center">
                <p className="text-xl font-light">No items in cart</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-[60%_15%_25%] text-base md:text-lg font-semibold">
                  <p>Item</p>
                  <p>Qty</p>
                  <p className="w-full text-start">Price</p>
                </div>
                {cartState.items.map((item) => (
                  <div
                    onClick={() => navigate(`/product/${item.id}`)}
                    key={item.id}
                    className="grid grid-cols-[60%_15%_25%] cursor-pointer"
                  >
                    <div>
                      <p>{fixLength(item.name, 42)}</p>
                    </div>
                    <p className="w-full">{item.quantity}</p>
                    <div className="flex items-start justify-between">
                      <p>{(item.price * item.quantity).toFixed(2)} Birr</p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          cartDispatch({
                            type: CartActions.REMOVE_ITEM,
                            payload: {
                              id: item.id,
                              quantity: item.quantity,
                              name: item.name,
                            },
                          });
                        }}
                      >
                        <FiMinus
                          size={24}
                          className="text-red-600 border-red-600 rounded-full hover:border-2"
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
            <hr className="my-4" />
            <div className="flex justify-between">
              <p className="font-medium">Delivery Fee</p>
              <p className="font-medium">{fee.toFixed(2)} Birr</p>
            </div>
            <hr className="my-4" />
            <div className="flex justify-between text-lg font-semibold md:text-xl">
              <p>Total</p>
              <p>{total} Birr</p>
            </div>
          </div>
        </section>

        {/* Delivery Information + Payment Choice */}
        <FormProvider {...methods}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col self-start w-full"
          >
            <h2 className="mb-4 text-lg font-bold md:text-xl">
              Delivery Information
            </h2>
            <DeliveryInfoForm className="w-full p-6 text-sm bg-white rounded-md shadow-md xl:p-4" />

            {/* Payment Method Choice */}
            <h2 className="mt-6 mb-3 text-lg font-bold md:text-xl">
              Payment Method
            </h2>
            <div className="p-4 space-y-3 bg-white rounded-md shadow-md">
              <label
                className={cn(
                  "flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-all",
                  paymentChoice === "chapa"
                    ? "border-orange-500 bg-orange-50"
                    : "border-gray-200 hover:border-gray-300"
                )}
              >
                <input
                  type="radio"
                  name="paymentChoice"
                  value="chapa"
                  checked={paymentChoice === "chapa"}
                  onChange={() => setPaymentChoice("chapa")}
                  className="mt-1 accent-orange-500"
                />
                <div>
                  <p className="text-sm font-bold text-gray-900">
                    Pay Online with Chapa
                  </p>
                  <p className="text-xs text-gray-600">
                    Instant payment via Telebirr, CBE Birr, M-Pesa, or Card.
                  </p>
                </div>
              </label>

              <label
                className={cn(
                  "flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-all",
                  paymentChoice === "receipt"
                    ? "border-orange-500 bg-orange-50"
                    : "border-gray-200 hover:border-gray-300"
                )}
              >
                <input
                  type="radio"
                  name="paymentChoice"
                  value="receipt"
                  checked={paymentChoice === "receipt"}
                  onChange={() => setPaymentChoice("receipt")}
                  className="mt-1 accent-orange-500"
                />
                <div>
                  <p className="text-sm font-bold text-gray-900">
                    Upload Payment Receipt
                  </p>
                  <p className="text-xs text-gray-600">
                    Transfer {total} Birr and upload a photo/screenshot of your
                    receipt for admin approval.
                  </p>
                </div>
              </label>

              {paymentChoice === "receipt" && (
                <div className="pt-3 mt-2 space-y-3 border-t border-gray-200">
                  <div className="p-3 text-xs text-gray-700 border border-orange-200 rounded-md bg-orange-50/60">
                    <p className="font-semibold text-gray-900">
                      Transfer Instructions:
                    </p>
                    <p className="mt-1">
                      {import.meta.env.VITE_BANK_ACCOUNT_INFO ||
                        `Transfer ${total} Birr via Bank / Telebirr, then upload a clear photo or screenshot of the receipt below.`}
                    </p>
                  </div>

                  <div>
                    <label className="block mb-1 text-xs font-semibold text-gray-700">
                      Transaction Reference (Optional)
                    </label>
                    <input
                      type="text"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="e.g. FT24310... or Telebirr ref"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block mb-1 text-xs font-semibold text-gray-700">
                      Receipt Photo <span className="text-red-500">*</span>
                    </label>

                    {!receiptPreview ? (
                      <label className="flex flex-col items-center justify-center w-full p-5 text-center border-2 border-gray-300 border-dashed rounded-lg cursor-pointer hover:border-orange-400 hover:bg-orange-50/30">
                        <FiUpload size={22} className="mb-1 text-orange-500" />
                        <span className="text-xs font-medium text-gray-700">
                          Click to upload receipt photo
                        </span>
                        <span className="text-[11px] text-gray-400">
                          PNG, JPG, or WEBP (max 8MB)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleReceiptChange}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="relative p-2 border border-gray-200 rounded-lg">
                        <img
                          src={receiptPreview}
                          alt="Receipt preview"
                          className="object-contain w-full rounded max-h-48"
                        />
                        <button
                          type="button"
                          onClick={clearReceipt}
                          className="absolute p-1 text-white bg-red-600 rounded-full top-3 right-3 hover:bg-red-700"
                          title="Remove receipt"
                        >
                          <FiX size={14} />
                        </button>
                        <p className="mt-1 text-xs text-gray-500 truncate">
                          {receiptFile?.name}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              className={cn(
                "relative flex items-center justify-center w-full px-4 py-2.5 mt-4 font-bold text-white bg-orange-500 rounded-md transition-all outline-none disabled:bg-orange-400",
                { "hover:bg-orange-600": !isSubmitting }
              )}
              disabled={isSubmitting || cartState.size === 0}
            >
              {isSubmitting && (
                <ClipLoader
                  size={16}
                  color="white"
                  className="absolute left-4"
                />
              )}
              {isSubmitting
                ? paymentChoice === "receipt"
                  ? "Uploading Receipt..."
                  : "Redirecting..."
                : paymentChoice === "receipt"
                ? "Submit Order & Receipt"
                : "Pay with Chapa"}
            </button>
          </form>
        </FormProvider>
      </main>
    </div>
  );
};

export default CheckoutPage;
