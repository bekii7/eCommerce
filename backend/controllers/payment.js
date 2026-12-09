import crypto from "crypto";
import asynchandler from "express-async-handler";
import { sDatabaseAdmin as sDatabase } from "../config/supabase.js";
import wc from "../config/woocommerce.js";
import { decrementWooCommerceStock } from "../utils/utils.js";

// In-memory store for mock and pending Chapa payment sessions
const paymentSessions = new Map();

const isMockMode = () =>
  process.env.CHAPA_MOCK === "true" || !process.env.CHAPA_SECRET_KEY;

const calculateDeliveryFee = (subtotal) => subtotal * 0.05;

/**
 * Resolve authoritative product prices from WooCommerce when available,
 * falling back to validated positive client prices if WooCommerce is unreachable.
 */
const resolveOrderItems = async (products) => {
  const resolved = [];

  for (const item of products) {
    const { id, quantity, price, name } = item;
    if (!id || !quantity || quantity <= 0 || !price || !name) {
      const err = new Error("Product information is not complete!");
      err.statusCode = 400;
      throw err;
    }

    let unitPrice = parseFloat(price);
    try {
      const wcRes = await wc.get(`products/${id}`);
      const wcProduct = wcRes?.data;
      const wcPrice = parseFloat(wcProduct?.price);
      if (!Number.isNaN(wcPrice) && wcPrice > 0) {
        unitPrice = wcPrice;
      }

      if (wcProduct?.stock_status === "outofstock") {
        const err = new Error(`"${name}" is currently out of stock.`);
        err.statusCode = 400;
        throw err;
      }

      if (
        typeof wcProduct?.stock_quantity === "number" &&
        Number(quantity) > wcProduct.stock_quantity
      ) {
        const err = new Error(
          `Only ${wcProduct.stock_quantity} left in stock for "${name}".`
        );
        err.statusCode = 400;
        throw err;
      }
    } catch (err) {
      if (err?.statusCode === 400) throw err;
      // Fallback to client price when WooCommerce lookup is unavailable
    }

    resolved.push({
      id,
      name,
      quantity: Number(quantity),
      price: unitPrice,
    });
  }

  return resolved;
};

const saveOrderToDatabase = async (session) => {
  if (session.orderSaved) return session.orderData;

  const { fullName, contactPhone, address, city, deliveryInstructions } =
    session.deliveryInfo;

  const { data, error } = await sDatabase
    .from("order")
    .insert({
      user_id: session.userId,
      products: session.products,
      delivery_info: {
        fullName,
        contactPhone,
        address,
        city,
        deliveryInstructions,
      },
    })
    .select();

  if (error) {
    throw error;
  }

  session.orderSaved = true;
  session.orderData = data;
  await decrementWooCommerceStock(session.products);
  return data;
};

// @desc    Initialize Chapa (or Chapa Mock) payment session
// @route   POST /api/payment/chapa/initialize
// @access  Private
export const initializeChapaPayment = asynchandler(async (req, res) => {
  const { products, deliveryInfo, frontendUrl } = req.body;

  if (!products || !deliveryInfo) {
    res.status(400);
    throw new Error("Cannot initialize payment without products and delivery info!");
  }

  if (!Array.isArray(products) || !products.length) {
    res.status(400);
    throw new Error("Cart is empty!");
  }

  const { fullName, contactPhone, address } = deliveryInfo;
  if (!fullName || !contactPhone || !address) {
    res.status(400);
    throw new Error("Delivery information is not complete!");
  }

  let resolvedProducts;
  try {
    resolvedProducts = await resolveOrderItems(products);
  } catch (err) {
    res.status(err.statusCode || 400);
    throw err;
  }

  const subtotal = resolvedProducts.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const deliveryFee = calculateDeliveryFee(subtotal);
  const totalAmount = Number((subtotal + deliveryFee).toFixed(2));
  const currency = process.env.CHAPA_CURRENCY || "ETB";
  const txRef = `chapa-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

  const origin =
    frontendUrl || req.headers.origin || "http://localhost:5173";

  const session = {
    txRef,
    userId: req.id,
    email: req.email,
    products: resolvedProducts,
    deliveryInfo,
    amount: totalAmount,
    currency,
    status: "pending",
    orderSaved: false,
    orderData: null,
    createdAt: Date.now(),
  };

  paymentSessions.set(txRef, session);

  if (isMockMode()) {
    return res.status(200).json({
      mock: true,
      txRef,
      amount: totalAmount,
      currency,
      checkoutUrl: `${origin}/payment/chapa-mock?tx_ref=${encodeURIComponent(
        txRef
      )}&amount=${totalAmount}&currency=${currency}`,
    });
  }

  const nameParts = fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || "Customer";
  const lastName = nameParts.slice(1).join(" ") || "User";

  // Normalize Ethiopian phone number for Chapa (09xxxxxxxx / 07xxxxxxxx)
  const digits = String(contactPhone).replace(/\D/g, "");
  const normalizedPhone = digits.startsWith("251")
    ? `0${digits.slice(3)}`
    : digits;

  const serverUrl = `${req.protocol}://${req.get("host")}`;
  const chapaPayload = {
    amount: totalAmount.toString(),
    currency,
    email: req.email || "customer@example.com",
    first_name: firstName,
    last_name: lastName,
    tx_ref: txRef,
    callback_url: `${serverUrl}/api/payment/chapa/webhook`,
    return_url: `${origin}/checkout/success?tx_ref=${encodeURIComponent(
      txRef
    )}`,
    customization: {
      title: "Online Shop",
      description: "Order payment",
    },
  };

  if (/^0[79]\d{8}$/.test(normalizedPhone)) {
    chapaPayload.phone_number = normalizedPhone;
  }

  const chapaResponse = await fetch(
    "https://api.chapa.co/v1/transaction/initialize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(chapaPayload),
    }
  );

  const chapaData = await chapaResponse.json();
  if (!chapaResponse.ok || chapaData.status !== "success") {
    res.status(502);
    throw new Error(chapaData.message || "Failed to initialize Chapa payment");
  }

  return res.status(200).json({
    mock: false,
    txRef,
    amount: totalAmount,
    currency,
    checkoutUrl: chapaData.data.checkout_url,
  });
});

// @desc    Complete a mock Chapa payment
// @route   POST /api/payment/chapa/mock-complete
// @access  Private
export const completeMockChapaPayment = asynchandler(async (req, res) => {
  const { txRef, action, method } = req.body;

  if (!txRef || !action) {
    res.status(400);
    throw new Error("txRef and action are required");
  }

  const session = paymentSessions.get(txRef);
  if (!session) {
    res.status(404);
    throw new Error("Payment session not found or expired");
  }

  if (session.userId !== req.id) {
    res.status(403);
    throw new Error("Not authorized to access this payment session");
  }

  if (action === "success") {
    session.status = "paid";
    session.method = method || "telebirr";
    await saveOrderToDatabase(session);
    return res.status(200).json({
      status: "paid",
      txRef,
      amount: session.amount,
      currency: session.currency,
      message: "Mock payment completed and order saved",
    });
  }

  if (action === "failed" || action === "cancel") {
    session.status = action;
    return res.status(200).json({
      status: action,
      txRef,
      message: `Mock payment ${action}`,
    });
  }

  res.status(400);
  throw new Error("Invalid mock payment action");
});

// @desc    Verify Chapa (or Mock) payment status
// @route   GET /api/payment/chapa/verify/:txRef
// @access  Private
export const verifyChapaPayment = asynchandler(async (req, res) => {
  const { txRef } = req.params;
  const session = paymentSessions.get(txRef);

  if (session && session.userId !== req.id) {
    res.status(403);
    throw new Error("Not authorized to verify this payment");
  }

  if (isMockMode()) {
    if (!session) {
      res.status(404);
      throw new Error("Payment session not found");
    }

    return res.status(200).json({
      mock: true,
      txRef,
      status: session.status,
      amount: session.amount,
      currency: session.currency,
    });
  }

  const verifyResponse = await fetch(
    `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
      },
    }
  );

  const verifyData = await verifyResponse.json();
  if (!verifyResponse.ok || verifyData.status !== "success") {
    res.status(400);
    throw new Error(verifyData.message || "Payment verification failed");
  }

  if (session && verifyData.data?.status === "success") {
    session.status = "paid";
    await saveOrderToDatabase(session);
  }

  return res.status(200).json({
    mock: false,
    txRef,
    status: verifyData.data?.status === "success" ? "paid" : "pending",
    amount: verifyData.data?.amount,
    currency: verifyData.data?.currency,
  });
});

// @desc    Chapa webhook callback
// @route   POST /api/payment/chapa/webhook
// @access  Public (verified via Chapa signature when configured)
export const chapaWebhook = asynchandler(async (req, res) => {
  const secret = process.env.CHAPA_WEBHOOK_SECRET;
  if (secret) {
    const signature =
      req.headers["chapa-signature"] || req.headers["x-chapa-signature"];
    const expected = crypto
      .createHmac("sha256", secret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (!signature || signature !== expected) {
      res.status(401);
      throw new Error("Invalid webhook signature");
    }
  }

  const txRef = req.body?.tx_ref;
  const status = req.body?.status;
  const session = txRef ? paymentSessions.get(txRef) : null;

  if (session && status === "success") {
    session.status = "paid";
    await saveOrderToDatabase(session);
  }

  return res.status(200).json({ received: true });
});
