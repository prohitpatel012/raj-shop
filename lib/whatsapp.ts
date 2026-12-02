import type { Product } from "./types";

export const SHOPKEEPER_WHATSAPP_NUMBER = "917318092275";

export function buildShopkeeperWhatsAppMessage(
  product: Product,
  selectedSize?: string,
  origin?: string
): string {
  const sizeLabel =
    selectedSize ||
    (product.sizes && product.sizes.length > 0
      ? product.sizes.join(", ")
      : "Standard");
  const productUrl = origin
    ? `${origin}/products/${product.slug}`
    : `/products/${product.slug}`;

  return [
    "Hello Verdant Step!",
    "I'm interested in this item:",
    `• Product: ${product.name} (${product.sku})`,
    `• Brand: ${product.brand} · ${product.category} ${product.subcategory}`,
    `• Price: ₹${Number(product.price).toLocaleString("en-IN")}`,
    `• Size: ${sizeLabel}`,
    `• Link: ${productUrl}`,
    "",
    "Is this available?",
  ].join("\n");
}

export function buildShopkeeperWhatsAppUrl(
  product: Product,
  selectedSize?: string,
  customMessage?: string,
  origin?: string
): string {
  const text =
    customMessage && customMessage.trim().length > 0
      ? customMessage.trim()
      : buildShopkeeperWhatsAppMessage(product, selectedSize, origin);

  return `https://wa.me/${SHOPKEEPER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
