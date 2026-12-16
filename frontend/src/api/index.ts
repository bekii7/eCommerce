import { CustomOrder, DeliveryInfo } from "../types";
import { baseServerUrl } from "../config";
import { getToken } from "../hooks/useSupabase";
// import { toast } from "react-toastify";
import { cartItem } from "../contexts/CartContext";

export const getNewCollectionProducts = async () => {
  const response = await fetch(`${baseServerUrl}/api/products/new`);
  return response;
};

export const getTrendingProducts = async () => {
  const response = await fetch(`${baseServerUrl}/api/products/trending`);
  return response;
};

export const getProducts = async ({ query }: { query?: string }) => {
  const response = await fetch(`${baseServerUrl}/api/products/?${query}`);

  return response;
};

export const getCategories = async () => {
  const response = await fetch(`${baseServerUrl}/api/categories`);

  return response;
};

export const getProductDetails = async (id: string | number | undefined) => {
  const response = await fetch(`${baseServerUrl}/api/products/${id}`);
  return response;
};

export const getDeliveryInfo = async () => {
  const response = await fetch(`${baseServerUrl}/api/delivery-info/get-infos`, {
    headers: {
      authorization: getToken(),
    },
  });

  return response;
};

export const saveDeliveryInfo = async (
  deliveryInfo: DeliveryInfo,
  triggerRefresh?: () => void
) => {
  try {
    const response = await fetch(
      `${baseServerUrl}/api/delivery-info/save-info`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: getToken(),
        },
        body: JSON.stringify({ deliveryInfo }),
      }
    );

    const resData = await response.json();

    if (!response.ok) {
      throw new Error(resData.message);
    }

    // Trigger refetch after successful save
    if (triggerRefresh) triggerRefresh();
  } catch (error: any) {
    // toast.error(error.message);
  }
};

export const placeOrder = async ({
  body,
}: {
  body: { products: cartItem[]; deliveryInfo: DeliveryInfo };
}) => {
  const response = await fetch(`${baseServerUrl}/api/order/place-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      authorization: getToken(),
    },
    body: JSON.stringify(body),
  });

  return response;
};

export const initializeChapaPayment = async ({
  body,
}: {
  body: {
    products: cartItem[];
    deliveryInfo: DeliveryInfo;
    frontendUrl: string;
  };
}) => {
  const response = await fetch(
    `${baseServerUrl}/api/payment/chapa/initialize`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: getToken(),
      },
      body: JSON.stringify(body),
    }
  );

  return response;
};

export const completeMockChapaPayment = async ({
  txRef,
  action,
  method,
}: {
  txRef: string;
  action: "success" | "failed" | "cancel";
  method?: string;
}) => {
  const response = await fetch(
    `${baseServerUrl}/api/payment/chapa/mock-complete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: getToken(),
      },
      body: JSON.stringify({ txRef, action, method }),
    }
  );

  return response;
};

export const verifyChapaPayment = async (txRef: string) => {
  const response = await fetch(
    `${baseServerUrl}/api/payment/chapa/verify/${encodeURIComponent(txRef)}`,
    {
      headers: {
        authorization: getToken(),
      },
    }
  );

  return response;
};

export const submitReceiptOrder = async ({
  body,
}: {
  body: {
    products: cartItem[];
    deliveryInfo: DeliveryInfo;
    receiptDataUrl: string;
    receiptFileName?: string;
    transactionRef?: string;
  };
}) => {
  const response = await fetch(`${baseServerUrl}/api/payment/receipt/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      authorization: getToken(),
    },
    body: JSON.stringify(body),
  });

  return response;
};

export const placeCustomOrder = async ({
  body,
}: {
  body: { orderInfo: CustomOrder };
}) => {
  const response = await fetch(
    `${baseServerUrl}/api/order/place-custom-order`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: getToken(),
      },
      body: JSON.stringify(body),
    }
  );

  return response;
};

export const getCartItems = async () => {
  const response = await fetch(`${baseServerUrl}/api/cart/get-items`, {
    headers: {
      authorization: getToken(),
    },
  });

  return response;
};

export const updateCartItems = async (cartItems: cartItem[]) => {
  const response = await fetch(`${baseServerUrl}/api/cart/update-items`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      authorization: getToken(),
    },
    body: JSON.stringify({ items: cartItems }),
  });

  return response;
};

export const updateUser = async ({
  email,
  username,
  fullName,
  phone,
  gender,
}: {
  email?: string;
  username?: string;
  fullName?: string;
  phone?: string;
  gender?: string;
}) => {
  if (
    !email &&
    !username &&
    fullName === undefined &&
    phone === undefined &&
    gender === undefined
  )
    throw new Error("At least one profile field is required!");

  const response = await fetch(`${baseServerUrl}/api/user/update-profile`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      authorization: getToken(),
    },
    body: JSON.stringify({ email, username, fullName, phone, gender }),
  });

  return response;
};

export const deleteUser = async () => {
  const response = await fetch(`${baseServerUrl}/api/user/delete-account`, {
    method: "DELETE",
    headers: {
      authorization: getToken(),
    },
  });

  return response;
};