import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { supabaseAdmin } from "../config/supabase.js";

dotenv.config({ path: [".env.local", ".env"] });

const hmacSecret = process.env.SUPABASE_JWT_SECRET;

export const authMiddleware = async (req, res, next) => {
  let token = req.headers.authorization;

  if (!token || token === "undefined" || token === "null") {
    res.status(401);
    return next(new Error("Unauthorized"));
  }

  if (token.includes("Bearer")) token = token.split(" ")[1];

  // 1. Try fast local HS256 verification when SUPABASE_JWT_SECRET is set
  if (hmacSecret) {
    try {
      const decoded = jwt.verify(token, hmacSecret);
      req.email = decoded.email;
      req.id = decoded.sub;
      return next();
    } catch {
      // Fall through to Supabase Auth verification (handles ES256 / rotated keys)
    }
  }

  // 2. Fallback: verify token directly via Supabase Admin Auth
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      res.status(401);
      return next(new Error(error?.message || "Unauthorized"));
    }

    req.email = data.user.email;
    req.id = data.user.id;
    return next();
  } catch (err) {
    res.status(401);
    return next(new Error(err.message || "Unauthorized"));
  }
};
