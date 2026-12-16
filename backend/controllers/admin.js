import { createClient } from "@supabase/supabase-js";
import asynchandler from "express-async-handler";
import dotenv from "dotenv";
import { supabaseAdmin, sDatabaseAdmin } from "../config/supabase.js";
import wc from "../config/woocommerce.js";
import { decrementWooCommerceStock } from "../utils/utils.js";
import {
  sendOrderShippedEmail,
  sendPaymentVerifiedEmail,
  sendReceiptRejectedEmail,
} from "../utils/email.js";

dotenv.config({ path: [".env.local", ".env"] });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_API_KEY = process.env.SUPABASE_API_KEY;

const VALID_STATUSES = ["pending", "shipped", "delivered", "cancelled"];

// Short-lived cache for WooCommerce product images so admin order lists load fast
const productImageCache = new Map();

const createStatelessAuthClient = () =>
  createClient(SUPABASE_URL, SUPABASE_API_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const isProd = process.env.NODE_ENV === "production";

const cookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  sameSite: isProd ? "none" : "lax",
  secure: isProd,
  maxAge: maxAgeMs,
  path: "/",
});

const setAuthCookies = (res, session) => {
  res.cookie(
    "admin_access_token",
    session.access_token,
    cookieOptions(60 * 60 * 1000) // 1 hour
  );
  if (session.refresh_token) {
    res.cookie(
      "admin_refresh_token",
      session.refresh_token,
      cookieOptions(7 * 24 * 60 * 60 * 1000) // 7 days
    );
  }
};

const clearAuthCookies = (res) => {
  res.clearCookie("admin_access_token", { path: "/" });
  res.clearCookie("admin_refresh_token", { path: "/" });
};

const getCustomerEmail = async (userId) => {
  if (!userId) return null;
  try {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    return data?.user?.email || null;
  } catch {
    return null;
  }
};

const getProductPhoto = async (productId) => {
  if (!productId) return "";
  const key = String(productId);
  if (productImageCache.has(key)) return productImageCache.get(key);

  try {
    const { data } = await wc.get(`products/${key}`);
    const src = data?.images?.[0]?.src || "";
    productImageCache.set(key, src);
    return src;
  } catch {
    return "";
  }
};

const resolveCustomOrderImageUrl = async (row) => {
  if (row.p_image_url) return row.p_image_url;

  let objectPath = row.p_image_path;

  if (!objectPath && row.p_image_id) {
    try {
      const { data: obj } = await supabaseAdmin
        .schema("storage")
        .from("objects")
        .select("name, bucket_id")
        .eq("id", row.p_image_id)
        .maybeSingle();

      if (obj?.name) {
        objectPath = obj.name;
      }
    } catch {
      // Ignore storage lookup errors
    }
  }

  if (!objectPath) return "";

  try {
    const { data } = await supabaseAdmin.storage
      .from("c_order_image")
      .createSignedUrl(objectPath, 60 * 60);
    return data?.signedUrl || "";
  } catch {
    return "";
  }
};

const resolveReceiptImageUrl = async (row) => {
  if (row.receipt_image_url) return row.receipt_image_url;
  const receiptPath =
    row.receipt_image_path || row.delivery_info?.receiptImagePath;
  if (!receiptPath) return "";

  try {
    const { data } = await supabaseAdmin.storage
      .from("payment_receipts")
      .createSignedUrl(receiptPath, 60 * 60);
    return data?.signedUrl || "";
  } catch {
    return "";
  }
};

// ==========================================
// ADMIN AUTH
// ==========================================

// @desc    Admin sign in
// @route   POST /api/admin/auth/sign-in
// @access  Public
export const adminSignIn = asynchandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const tempClient = createStatelessAuthClient();
  const { data, error } = await tempClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data?.user || !data?.session) {
    res.status(401);
    throw new Error(error?.message || "Invalid email or password");
  }

  const { data: roleRow, error: roleError } = await sDatabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (roleError) {
    res.status(500);
    throw new Error(roleError.message);
  }

  if (!roleRow || roleRow.role !== "admin") {
    res.status(403);
    throw new Error(
      `Access denied: ${data.user.email} has role '${
        roleRow?.role || "customer"
      }' (needs 'admin' in onlinesh.user_roles).`
    );
  }

  setAuthCookies(res, data.session);

  res.status(200).json({
    accessToken: data.session.access_token,
    user: {
      id: data.user.id,
      email: data.user.email,
      role: "admin",
    },
  });
});

// @desc    Get current signed-in admin user
// @route   GET /api/admin/auth/user
// @access  Private (Admin)
export const getAdminCurrentUser = asynchandler(async (req, res) => {
  res.status(200).json({ user: req.adminUser });
});

// @desc    Refresh admin session cookies
// @route   POST /api/admin/auth/refresh & POST /api/auth/refresh
// @access  Public (uses refresh cookie)
export const refreshAdminSession = asynchandler(async (req, res) => {
  const refreshToken = req.cookies?.admin_refresh_token;

  if (!refreshToken) {
    res.status(401);
    throw new Error("No refresh token available");
  }

  const tempClient = createStatelessAuthClient();
  const { data, error } = await tempClient.auth.refreshSession({
    refresh_token: refreshToken,
  });

  if (error || !data?.session || !data?.user) {
    clearAuthCookies(res);
    res.status(401);
    throw new Error(error?.message || "Failed to refresh session");
  }

  const { data: roleRow } = await sDatabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!roleRow || roleRow.role !== "admin") {
    clearAuthCookies(res);
    res.status(403);
    throw new Error("Admin access revoked");
  }

  setAuthCookies(res, data.session);
  res.status(200).json({
    message: "Session refreshed",
    accessToken: data.session.access_token,
  });
});

// @desc    Admin logout
// @route   POST /api/admin/auth/logout
// @access  Public
export const adminLogout = asynchandler(async (req, res) => {
  clearAuthCookies(res);
  res.status(200).json({ message: "Signed out successfully" });
});

// ==========================================
// ADMIN REGULAR ORDERS
// ==========================================

// @desc    Get all regular orders
// @route   GET /api/admin/order
// @access  Private (Admin)
export const getAdminOrders = asynchandler(async (req, res) => {
  const { status } = req.query;

  let query = sDatabaseAdmin
    .from("order")
    .select("*")
    .order("created_at", { ascending: false });

  if (status && VALID_STATUSES.includes(String(status).toLowerCase())) {
    query = query.eq("status", String(status).toLowerCase());
  }

  const { data, error } = await query;

  if (error) {
    res.status(500);
    throw new Error(error.message);
  }

  const formatted = await Promise.all(
    (data || []).map(async (row) => {
      const delivery = row.delivery_info || {};
      const receiptUrl = await resolveReceiptImageUrl(row);
      const paymentMethod =
        row.payment_method || delivery.paymentMethod || "chapa";
      const paymentStatus =
        row.payment_status || delivery.paymentStatus || "paid";
      const paymentRef = row.payment_ref || delivery.paymentRef || "";

      const products = await Promise.all(
        (row.products || []).map(async (p) => {
          const photo =
            p.photo || p.image || p.images?.[0] || (await getProductPhoto(p.id));
          return {
            id: Number(p.id) || p.id,
            name: p.name || "Unnamed Product",
            photo,
            size: p.size || p.selectedSize || "-",
            color: p.color || p.selectedColor || "-",
            description: delivery.deliveryInstructions || null,
            price: Number(p.price) || 0,
            quantity: Number(p.quantity) || 1,
          };
        })
      );

      const computedSubtotal =
        Number(row.subtotal) ||
        products.reduce((sum, p) => sum + p.price * p.quantity, 0);
      const computedDeliveryFee =
        Number(row.delivery_fee) || Number((computedSubtotal * 0.05).toFixed(2));

      return {
        id: row.id,
        createdAt: row.created_at,
        userId: row.user_id,
        status: row.status,
        paymentMethod,
        paymentStatus,
        paymentRef,
        receiptUrl,
        subtotal: Number(computedSubtotal.toFixed(2)),
        deliveryFee: Number(computedDeliveryFee.toFixed(2)),
        totalAmount: Number((computedSubtotal + computedDeliveryFee).toFixed(2)),
        name: delivery.fullName || "Unknown Customer",
        address: [delivery.address, delivery.city].filter(Boolean).join(", "),
        phone: delivery.contactPhone || "N/A",
        deliveryInstructions: delivery.deliveryInstructions || "",
        products,
      };
    })
  );

  res.status(200).json(formatted);
});

// @desc    Approve or reject a receipt payment on a regular order
// @route   PATCH /api/admin/order/:orderId/receipt
// @access  Private (Admin)
export const reviewOrderReceipt = asynchandler(async (req, res) => {
  const { orderId } = req.params;
  const { action } = req.body; // "approve" | "approve_and_ship" | "reject"

  if (!["approve", "approve_and_ship", "reject"].includes(action)) {
    res.status(400);
    throw new Error(
      "Invalid action. Must be 'approve', 'approve_and_ship', or 'reject'."
    );
  }

  const { data: existing, error: fetchErr } = await sDatabaseAdmin
    .from("order")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (fetchErr) {
    res.status(500);
    throw new Error(fetchErr.message);
  }
  if (!existing) {
    res.status(404);
    throw new Error("Order not found");
  }

  const prevPaymentStatus =
    existing.payment_status || existing.delivery_info?.paymentStatus || "pending";

  const isApprove = action === "approve" || action === "approve_and_ship";
  const newPaymentStatus = isApprove ? "paid" : "rejected";
  const newOrderStatus =
    action === "approve_and_ship"
      ? "shipped"
      : action === "reject"
      ? "cancelled"
      : existing.status;

  const updatedDeliveryInfo = {
    ...(existing.delivery_info || {}),
    paymentStatus: newPaymentStatus,
  };

  let updateRes = await sDatabaseAdmin
    .from("order")
    .update({
      payment_status: newPaymentStatus,
      status: newOrderStatus,
      delivery_info: updatedDeliveryInfo,
    })
    .eq("id", orderId)
    .select();

  if (
    updateRes.error &&
    (updateRes.error.code === "42703" ||
      updateRes.error.code === "PGRST204" ||
      String(updateRes.error.message || "").includes("column"))
  ) {
    updateRes = await sDatabaseAdmin
      .from("order")
      .update({
        status: newOrderStatus,
        delivery_info: updatedDeliveryInfo,
      })
      .eq("id", orderId)
      .select();
  }

  if (updateRes.error) {
    res.status(500);
    throw new Error(updateRes.error.message);
  }

  // Decrement WooCommerce stock once when receipt payment transitions to "paid"
  if (isApprove && prevPaymentStatus !== "paid") {
    await decrementWooCommerceStock(existing.products || []);
  }

  // Send email notification to the customer
  const customerEmail = await getCustomerEmail(existing.user_id);
  const delivery = existing.delivery_info || {};
  const computedSubtotal =
    Number(existing.subtotal) ||
    (existing.products || []).reduce(
      (sum, p) => sum + Number(p.price || 0) * Number(p.quantity || 1),
      0
    );
  const computedFee =
    Number(existing.delivery_fee) || Number((computedSubtotal * 0.05).toFixed(2));
  const totalAmount = Number((computedSubtotal + computedFee).toFixed(2));

  let emailResult = { sent: false };
  if (isApprove) {
    emailResult = await sendPaymentVerifiedEmail({
      to: customerEmail,
      customerName: delivery.fullName,
      orderId: existing.id,
      products: existing.products || [],
      totalAmount,
      alsoShipped: action === "approve_and_ship",
    });
  } else if (action === "reject") {
    emailResult = await sendReceiptRejectedEmail({
      to: customerEmail,
      customerName: delivery.fullName,
      orderId: existing.id,
    });
  }

  res.status(200).json({
    message: isApprove
      ? "Receipt approved and payment confirmed"
      : "Receipt rejected and order cancelled",
    emailSent: emailResult.sent,
    emailReason: emailResult.reason || null,
    order: updateRes.data?.[0],
  });
});

// @desc    Update regular order status
// @route   PATCH /api/admin/order/:orderId
// @access  Private (Admin)
export const updateAdminOrderStatus = asynchandler(async (req, res) => {
  const { orderId } = req.params;
  const normalizedStatus = String(req.body?.status || "").toLowerCase();

  if (!VALID_STATUSES.includes(normalizedStatus)) {
    res.status(400);
    throw new Error(
      `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`
    );
  }

  const { data: existing, error: fetchErr } = await sDatabaseAdmin
    .from("order")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (fetchErr) {
    res.status(500);
    throw new Error(fetchErr.message);
  }
  if (!existing) {
    res.status(404);
    throw new Error("Order not found");
  }

  const prevPaymentStatus =
    existing.payment_status || existing.delivery_info?.paymentStatus || "paid";
  const shouldAutoApproveReceipt =
    (normalizedStatus === "shipped" || normalizedStatus === "delivered") &&
    prevPaymentStatus === "pending_verification";

  const updates = { status: normalizedStatus };
  if (shouldAutoApproveReceipt) {
    updates.payment_status = "paid";
    updates.delivery_info = {
      ...(existing.delivery_info || {}),
      paymentStatus: "paid",
    };
  }

  let updateRes = await sDatabaseAdmin
    .from("order")
    .update(updates)
    .eq("id", orderId)
    .select();

  if (
    updateRes.error &&
    shouldAutoApproveReceipt &&
    String(updateRes.error.message || "").includes("column")
  ) {
    updateRes = await sDatabaseAdmin
      .from("order")
      .update({
        status: normalizedStatus,
        delivery_info: updates.delivery_info,
      })
      .eq("id", orderId)
      .select();
  }

  if (updateRes.error) {
    res.status(500);
    throw new Error(updateRes.error.message);
  }

  if (shouldAutoApproveReceipt) {
    await decrementWooCommerceStock(existing.products || []);
  }

  // Notify customer via email when order transitions to "shipped"
  let emailResult = { sent: false };
  if (normalizedStatus === "shipped" && existing.status !== "shipped") {
    const customerEmail = await getCustomerEmail(existing.user_id);
    const delivery = existing.delivery_info || {};
    const address = [delivery.address, delivery.city].filter(Boolean).join(", ");

    if (shouldAutoApproveReceipt) {
      const subtotal =
        Number(existing.subtotal) ||
        (existing.products || []).reduce(
          (sum, p) => sum + Number(p.price || 0) * Number(p.quantity || 1),
          0
        );
      const fee =
        Number(existing.delivery_fee) || Number((subtotal * 0.05).toFixed(2));

      emailResult = await sendPaymentVerifiedEmail({
        to: customerEmail,
        customerName: delivery.fullName,
        orderId: existing.id,
        products: existing.products || [],
        totalAmount: Number((subtotal + fee).toFixed(2)),
        alsoShipped: true,
      });
    } else {
      emailResult = await sendOrderShippedEmail({
        to: customerEmail,
        customerName: delivery.fullName,
        orderId: existing.id,
        products: existing.products || [],
        address,
        isCustomOrder: false,
      });
    }
  }

  res.status(200).json({
    message: "Order status updated",
    emailSent: emailResult.sent,
    emailReason: emailResult.reason || null,
    order: updateRes.data?.[0],
  });
});

// @desc    Delete regular order
// @route   DELETE /api/admin/order/:orderId
// @access  Private (Admin)
export const deleteAdminOrder = asynchandler(async (req, res) => {
  const { orderId } = req.params;

  const { error } = await sDatabaseAdmin
    .from("order")
    .delete()
    .eq("id", orderId);

  if (error) {
    res.status(500);
    throw new Error(error.message);
  }

  res.status(200).json({ message: "Order deleted successfully" });
});

// ==========================================
// ADMIN CUSTOM ORDERS
// ==========================================

// @desc    Get all custom orders
// @route   GET /api/admin/order/custom
// @access  Private (Admin)
export const getAdminCustomOrders = asynchandler(async (req, res) => {
  const { status } = req.query;

  let query = sDatabaseAdmin
    .from("custom_order")
    .select("*")
    .order("created_at", { ascending: false });

  if (status && VALID_STATUSES.includes(String(status).toLowerCase())) {
    query = query.eq("status", String(status).toLowerCase());
  }

  const { data, error } = await query;

  if (error) {
    res.status(500);
    throw new Error(error.message);
  }

  const formatted = await Promise.all(
    (data || []).map(async (row) => {
      const delivery = row.delivery_info || {};
      const photo = await resolveCustomOrderImageUrl(row);
      const quotedPrice = Number(delivery.quotedPrice) || 0;

      return {
        id: row.id,
        createdAt: row.created_at,
        userId: row.user_id,
        status: row.status,
        name: delivery.fullName || "Unknown Customer",
        address: [delivery.address, delivery.city].filter(Boolean).join(", "),
        phone: delivery.contactPhone || "N/A",
        deliveryInstructions: delivery.deliveryInstructions || "",
        externalLink: row.p_link,
        notes: row.p_notes || "",
        quotedPrice,
        products: [
          {
            id: row.id,
            name: row.p_name,
            photo,
            size: "-",
            color: "-",
            description: row.p_description || row.p_notes || null,
            price: quotedPrice,
            quantity: 1,
          },
        ],
      };
    })
  );

  res.status(200).json(formatted);
});

// @desc    Update custom order status and/or quoted price
// @route   PATCH /api/admin/order/custom/:customOrderId
// @access  Private (Admin)
export const updateAdminCustomOrder = asynchandler(async (req, res) => {
  const { customOrderId } = req.params;
  const { status, price } = req.body;

  const updates = {};

  if (status !== undefined) {
    const normalizedStatus = String(status).toLowerCase();
    if (!VALID_STATUSES.includes(normalizedStatus)) {
      res.status(400);
      throw new Error(
        `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`
      );
    }
    updates.status = normalizedStatus;
  }

  if (price !== undefined) {
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      res.status(400);
      throw new Error("Invalid price value");
    }

    const { data: existing, error: fetchErr } = await sDatabaseAdmin
      .from("custom_order")
      .select("delivery_info")
      .eq("id", customOrderId)
      .maybeSingle();

    if (fetchErr) {
      res.status(500);
      throw new Error(fetchErr.message);
    }
    if (!existing) {
      res.status(404);
      throw new Error("Custom order not found");
    }

    updates.delivery_info = {
      ...(existing.delivery_info || {}),
      quotedPrice: numericPrice,
    };
  }

  if (Object.keys(updates).length === 0) {
    res.status(400);
    throw new Error("Provide status and/or price to update");
  }

  const { data, error } = await sDatabaseAdmin
    .from("custom_order")
    .update(updates)
    .eq("id", customOrderId)
    .select();

  if (error) {
    res.status(500);
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    res.status(404);
    throw new Error("Custom order not found");
  }

  const updatedOrder = data[0];
  let emailResult = { sent: false };

  if (updates.status === "shipped") {
    const customerEmail = await getCustomerEmail(updatedOrder.user_id);
    const delivery = updatedOrder.delivery_info || {};
    const address = [delivery.address, delivery.city].filter(Boolean).join(", ");

    emailResult = await sendOrderShippedEmail({
      to: customerEmail,
      customerName: delivery.fullName,
      orderId: updatedOrder.id,
      products: [
        {
          name: updatedOrder.p_name,
          quantity: 1,
          price: Number(delivery.quotedPrice) || 0,
        },
      ],
      address,
      isCustomOrder: true,
      quotedPrice: delivery.quotedPrice,
    });
  }

  res.status(200).json({
    message: "Custom order updated",
    emailSent: emailResult.sent,
    order: updatedOrder,
  });
});

// @desc    Delete custom order
// @route   DELETE /api/admin/order/custom/:customOrderId
// @access  Private (Admin)
export const deleteAdminCustomOrder = asynchandler(async (req, res) => {
  const { customOrderId } = req.params;

  const { error } = await sDatabaseAdmin
    .from("custom_order")
    .delete()
    .eq("id", customOrderId);

  if (error) {
    res.status(500);
    throw new Error(error.message);
  }

  res.status(200).json({ message: "Custom order deleted successfully" });
});

// ==========================================
// ADMIN USERS
// ==========================================

// @desc    List all users with their roles
// @route   GET /api/admin/users
// @access  Private (Admin)
export const getAdminUsers = asynchandler(async (req, res) => {
  const { data: usersData, error: usersErr } =
    await supabaseAdmin.auth.admin.listUsers();

  if (usersErr) {
    res.status(500);
    throw new Error(usersErr.message);
  }

  const { data: rolesData } = await sDatabaseAdmin
    .from("user_roles")
    .select("id, role");

  const roleMap = new Map(
    (rolesData || []).map((r) => [r.id, r.role])
  );

  const users = (usersData?.users || []).map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.user_metadata?.full_name || u.user_metadata?.name || "",
    username: u.user_metadata?.username || "",
    phone: u.user_metadata?.phone || "",
    gender: u.user_metadata?.gender || "",
    role: roleMap.get(u.id) || "customer",
    createdAt: u.created_at,
  }));

  res.status(200).json(users);
});

// @desc    Get a single user's info
// @route   GET /api/admin/user/:userId
// @access  Private (Admin)
export const getAdminUserById = asynchandler(async (req, res) => {
  const { userId } = req.params;

  const { data: userData, error: userErr } =
    await supabaseAdmin.auth.admin.getUserById(userId);

  if (userErr || !userData?.user) {
    res.status(404);
    throw new Error(userErr?.message || "User not found");
  }

  const { data: roleRow } = await sDatabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  res.status(200).json({
    id: userData.user.id,
    email: userData.user.email,
    fullName:
      userData.user.user_metadata?.full_name ||
      userData.user.user_metadata?.name ||
      "",
    username: userData.user.user_metadata?.username || "",
    phone: userData.user.user_metadata?.phone || "",
    gender: userData.user.user_metadata?.gender || "",
    role: roleRow?.role || "customer",
    createdAt: userData.user.created_at,
  });
});

// @desc    Update a user's role (admin / customer)
// @route   PATCH /api/admin/user/:userId/role
// @access  Private (Admin)
export const updateAdminUserRole = asynchandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  if (!["admin", "customer"].includes(role)) {
    res.status(400);
    throw new Error("Role must be 'admin' or 'customer'");
  }

  const { data, error } = await sDatabaseAdmin
    .from("user_roles")
    .upsert({ id: userId, role })
    .select();

  if (error) {
    res.status(500);
    throw new Error(error.message);
  }

  res.status(200).json({ message: "User role updated", data: data[0] });
});
