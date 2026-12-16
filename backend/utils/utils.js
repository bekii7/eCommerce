import wc from "../config/woocommerce.js";

export const PRICE_MULTIPLIER = Number(process.env.PRICE_MULTIPLIER) || 23;

export const multiplyProductPriceNumber = (rawPrice) => {
  const parsed = parseFloat(rawPrice);
  if (Number.isNaN(parsed)) return 0;
  return Number((parsed * PRICE_MULTIPLIER).toFixed(2));
};

export const multiplyProductPrice = (rawPrice) => {
  const parsed = parseFloat(rawPrice);
  if (Number.isNaN(parsed)) return rawPrice;
  return (parsed * PRICE_MULTIPLIER).toFixed(2);
};

const ProductsProp = [
  "id",
  "name",
  "slug",
  // "permalink",
  "price",
  "categories",
  "tags",
  "images",
  "stock_status",
  "stock_quantity",
  // "attributes",
];

const ProductProp = [
  "id",
  "name",
  "slug",
  // "permalink",
  "price",
  "categories",
  "tags",
  "images",
  "description",
  "stock_status",
  "stock_quantity",
  "average_rating",
  "related_ids",
  "attributes",
];

const CategoryProp = ["id", "name", "slug", "description", "image"];

const TagProp = ["id", "name", "slug"];

export const filterProductsData = (data, filter = ProductsProp) => {
  // modify the images prop to be a list of srcs and apply *23 price multiplier
  data.forEach((item) => {
    item.images = item.images.map((img) => img.src);
    item.price = multiplyProductPrice(item.price);
  });

  // filter only the required props and return
  return data.map((item) =>
    Object.fromEntries(
      Object.entries(item).filter(([key]) => filter.includes(key))
    )
  );
};

export const filterProductData = (data, filter = ProductProp) => {
  // modify the images prop to be a list of srcs and apply *23 price multiplier
  data.images = data.images.map((img) => img.src);
  data.price = multiplyProductPrice(data.price);

  // filter only the required props and return
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => filter.includes(key))
  );
};

export const filterCategoryData = (data, filter = CategoryProp) => {
  return data.map((item) =>
    Object.fromEntries(
      Object.entries(item).filter(([key]) => filter.includes(key))
    )
  );
};

export const filterOrderData = (data, filter) => {
  return data.map((item) =>
    Object.fromEntries(
      Object.entries(item).filter(([key]) => filter.includes(key))
    )
  );
};

export const filterTagData = (data, filter = TagProp) => {
  return data.map((item) =>
    Object.fromEntries(
      Object.entries(item).filter(([key]) => filter.includes(key))
    )
  );
};

export const getTagIdByName = (tags, tagName) => {
  const tag = tags.find((t) => t.name.toLowerCase() === tagName.toLowerCase());
  return tag ? tag.id : null;
};

/**
 * Decrement WooCommerce stock_quantity for each ordered item.
 * Requires Read/Write WooCommerce REST API keys and manage_stock enabled on products.
 */
export const decrementWooCommerceStock = async (products) => {
  for (const item of products) {
    try {
      const { data: product } = await wc.get(`products/${item.id}`);
      if (
        product?.manage_stock ||
        typeof product?.stock_quantity === "number"
      ) {
        const currentQty = Number(product.stock_quantity ?? 0);
        const orderedQty = Number(item.quantity ?? 0);
        const newQty = Math.max(0, currentQty - orderedQty);

        await wc.put(`products/${item.id}`, {
          stock_quantity: newQty,
          stock_status: newQty > 0 ? "instock" : "outofstock",
        });
      }
    } catch (err) {
      console.error(
        `Failed to decrement stock for product ${item.id}:`,
        err?.response?.data || err.message
      );
    }
  }
};
