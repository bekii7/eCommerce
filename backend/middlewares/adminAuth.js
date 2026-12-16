import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { supabaseAdmin, sDatabaseAdmin } from "../config/supabase.js";

dotenv.config({ path: [".env.local", ".env"] });

const hmacSecret = process.env.SUPABASE_JWT_SECRET;

export const adminAuthMiddleware = async (req, res, next) => {
  let token = req.cookies?.admin_access_token || req.headers.authorization;

  if (!token || token === "undefined" || token === "null") {
    res.status(401);
    return next(new Error("Unauthorized: Admin session missing"));
  }

  if (token.startsWith("Bearer ")) {
    token = token.split(" ")[1];
  }

  let userId = null;
  let userEmail = null;

  if (hmacSecret) {
    try {
      const decoded = jwt.verify(token, hmacSecret);
      userId = decoded.sub;
      userEmail = decoded.email;
    } catch {
      // Fall back to Supabase Auth getUser
    }
  }

  if (!userId) {
    try {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !data?.user) {
        res.status(401);
        return next(new Error(error?.message || "Invalid or expired session"));
      }
      userId = data.user.id;
      userEmail = data.user.email;
    } catch (err) {
      res.status(401);
      return next(new Error(err.message || "Unauthorized"));
    }
  }

  // Verify admin role in onlinesh.user_roles
  const { data: roleRow, error: roleError } = await sDatabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (roleError) {
    res.status(500);
    return next(new Error(roleError.message));
  }

  if (!roleRow || roleRow.role !== "admin") {
    res.status(403);
    return next(new Error("Access denied: Admin privileges required"));
  }

  req.adminUser = {
    id: userId,
    email: userEmail,
    role: "admin",
  };
  req.id = userId;
  req.email = userEmail;

  return next();
};
