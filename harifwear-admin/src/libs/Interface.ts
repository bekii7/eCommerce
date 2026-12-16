export type OrderStatus = "pending" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "chapa" | "receipt";
export type PaymentStatus =
  | "paid"
  | "pending_verification"
  | "rejected"
  | "pending";

export type Product = {
  id: number | string;
  name: string;
  photo: string;
  size: string;
  color: string;
  description: string | null;
  price: number;
  quantity: number;
};

export type Order = {
  id: number;
  createdAt?: string;
  userId?: string;
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentRef?: string;
  receiptUrl?: string;
  subtotal?: number;
  deliveryFee?: number;
  totalAmount?: number;
  name: string;
  address: string;
  phone: string;
  deliveryInstructions?: string;
  externalLink?: string;
  notes?: string;
  quotedPrice?: number;
  products: Product[];
};

export type AdminUserItem = {
  id: string;
  email: string;
  fullName?: string;
  username: string;
  phone?: string;
  gender?: string;
  role: "admin" | "customer";
  createdAt: string;
};
