import express from "express";

import { getCategories } from "../controllers/categories.js";
import {
  getNewCol,
  getProduct,
  getProducts,
  getTags,
  getTrending,
} from "../controllers/products.js";

import { authMiddleware } from "../middlewares/auth.js";
import { adminAuthMiddleware } from "../middlewares/adminAuth.js";
import {
  adminLogout,
  adminSignIn,
  deleteAdminCustomOrder,
  deleteAdminOrder,
  getAdminCurrentUser,
  getAdminCustomOrders,
  getAdminOrders,
  getAdminUserById,
  getAdminUsers,
  refreshAdminSession,
  reviewOrderReceipt,
  updateAdminCustomOrder,
  updateAdminOrderStatus,
  updateAdminUserRole,
} from "../controllers/admin.js";
import { placeCustomOrder, placeOrder } from "../controllers/order.js";
import { getInfos, saveInfo } from "../controllers/deliveryInfo.js";
import { getCart, updateCart } from "../controllers/cart.js";
import { supabaseAdmin } from "../config/supabase.js";
import expressAsyncHandler from "express-async-handler";
import { deleteAccount, updateProfile } from "../controllers/user.js";
import {
  chapaWebhook,
  completeMockChapaPayment,
  initializeChapaPayment,
  submitReceiptOrder,
  verifyChapaPayment,
} from "../controllers/payment.js";

// PRODUCT ROUTER
export const productsRouter = express.Router();
productsRouter.route("/").get(getProducts);
productsRouter.route("/new").get(getNewCol);
productsRouter.route("/tags").get(getTags);
productsRouter.route("/trending").get(getTrending);
productsRouter.route("/:id").get(getProduct);

// CATEGORY ROUTER
export const categoriesRouter = express.Router();
categoriesRouter.route("/").get(getCategories);

// AUTH ROUTER
export const authRouter = express.Router();
authRouter.route("/sign-up").get(() => {});
authRouter.route("/sign-in").get(() => {});
authRouter.route("/verify-email").get(() => {});
authRouter.route("/reset-password").get(() => {});
authRouter.route("/refresh").post(refreshAdminSession);

// USER ROUTER
export const userRouter = express.Router();
userRouter.use(authMiddleware);
userRouter.route("/update-profile").post(updateProfile);
userRouter.route("/delete-account").delete(deleteAccount);
// userRouter.route("/change-password").post();

// ORDER ROUTER
export const orderRouter = express.Router();
orderRouter.use(authMiddleware);
orderRouter.route("/place-order").post(placeOrder);
orderRouter.route("/place-custom-order").post(placeCustomOrder);

// DELIVERY INFO ROUTER
export const deliveryInfoRouter = express.Router();
deliveryInfoRouter.use(authMiddleware);
deliveryInfoRouter.route("/get-infos").get(getInfos);
deliveryInfoRouter.route("/save-info").post(saveInfo);

// CART ROUTER
export const cartRouter = express.Router();
cartRouter.use(authMiddleware);
cartRouter.route("/get-items").get(getCart);
cartRouter.route("/update-items").post(updateCart);

// PAYMENT ROUTER
export const paymentRouter = express.Router();
paymentRouter.route("/chapa/webhook").post(chapaWebhook);
paymentRouter.use(authMiddleware);
paymentRouter.route("/chapa/initialize").post(initializeChapaPayment);
paymentRouter.route("/chapa/mock-complete").post(completeMockChapaPayment);
paymentRouter.route("/chapa/verify/:txRef").get(verifyChapaPayment);
paymentRouter.route("/receipt/submit").post(submitReceiptOrder);

// TEST ROUTER
export const testRouter = express.Router();
testRouter.route("/").get(expressAsyncHandler(async (req, res) => {}));

// ADMIN ROUTER
export const adminRouter = express.Router();
adminRouter.route("/auth/sign-in").post(adminSignIn);
adminRouter.route("/auth/logout").post(adminLogout);
adminRouter.route("/auth/refresh").post(refreshAdminSession);
adminRouter.use(adminAuthMiddleware);
adminRouter.route("/auth/user").get(getAdminCurrentUser);
adminRouter.route("/order/custom").get(getAdminCustomOrders);
adminRouter
  .route("/order/custom/:customOrderId")
  .patch(updateAdminCustomOrder)
  .delete(deleteAdminCustomOrder);
adminRouter.route("/order").get(getAdminOrders);
adminRouter.route("/order/:orderId/receipt").patch(reviewOrderReceipt);
adminRouter
  .route("/order/:orderId")
  .patch(updateAdminOrderStatus)
  .delete(deleteAdminOrder);
adminRouter.route("/users").get(getAdminUsers);
adminRouter.route("/user/:userId").get(getAdminUserById);
adminRouter.route("/user/:userId/role").patch(updateAdminUserRole);
