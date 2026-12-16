import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import {
  adminRouter,
  authRouter,
  productsRouter,
  categoriesRouter,
  orderRouter,
  deliveryInfoRouter,
  cartRouter,
  paymentRouter,
  testRouter,
  userRouter,
} from "./routes/route.js";

import { errorHandler } from "./middlewares/error.js";

dotenv.config({ path: [".env.local", ".env"] });

const port = process.env.PORT || 5000;
const app = express();
app.set("trust proxy", 1);

const normalizeOrigin = (url) => String(url || "").trim().replace(/\/$/, "");

const allowedOrigins = [
  "https://harifwear.vercel.app",
  "https://onlineshet.netlify.app",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://192.168.1.5:5173",
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : []),
]
  .map(normalizeOrigin)
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      const normalized = normalizeOrigin(origin);
      if (
        !origin ||
        allowedOrigins.includes(normalized) ||
        /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/products", productsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/order", orderRouter);
app.use("/api/delivery-info", deliveryInfoRouter);
app.use("/api/cart", cartRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/user", userRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/test", testRouter);

app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});
