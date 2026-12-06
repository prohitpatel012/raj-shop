export type CollectionTheme = "shoes" | "cloths";
export type CollectionFilter = "all" | CollectionTheme;

export type BrightThemeId =
  | "shoes"
  | "cloths"
  | "red"
  | "yellow"
  | "blue"
  | "green"
  | "orange"
  | "purple"
  | "pink"
  | "cyan";

export const BRIGHT_COLOR_OPTIONS: {
  id: Exclude<BrightThemeId, "shoes" | "cloths">;
  label: string;
  hex: string;
}[] = [
  { id: "red", label: "Red", hex: "#EF4444" },
  { id: "yellow", label: "Yellow", hex: "#FACC15" },
  { id: "blue", label: "Blue", hex: "#2563EB" },
  { id: "green", label: "Green", hex: "#10B981" },
  { id: "orange", label: "Orange", hex: "#F97316" },
  { id: "purple", label: "Purple", hex: "#8B5CF6" },
  { id: "pink", label: "Pink", hex: "#EC4899" },
  { id: "cyan", label: "Cyan", hex: "#06B6D4" },
];

const SHOES_SUBCATEGORIES = new Set(["shoes", "sneakers", "footwear", "boots"]);

export function getProductCollectionTheme(
  subcategory?: string | null
): CollectionTheme {
  const lower = (subcategory ?? "").toLowerCase().trim();
  if (SHOES_SUBCATEGORIES.has(lower)) {
    return "shoes";
  }
  if (lower.includes("shoe") || lower.includes("sneaker")) {
    return "shoes";
  }
  return "cloths";
}

export function getBrightThemeFromProduct(product?: {
  subcategory?: string | null;
  colours?: string[] | null;
} | null): BrightThemeId {
  if (!product) return "shoes";
  const colorText = (product.colours ?? []).join(" ").toLowerCase();

  if (colorText.includes("red") || colorText.includes("crimson")) return "red";
  if (colorText.includes("yellow") || colorText.includes("gold")) return "yellow";
  if (colorText.includes("blue") || colorText.includes("cobalt")) return "blue";
  if (colorText.includes("green") || colorText.includes("olive") || colorText.includes("mint"))
    return "green";
  if (colorText.includes("orange") || colorText.includes("coral")) return "orange";
  if (colorText.includes("purple") || colorText.includes("violet")) return "purple";
  if (colorText.includes("pink") || colorText.includes("rose")) return "pink";
  if (colorText.includes("cyan") || colorText.includes("teal")) return "cyan";

  return getProductCollectionTheme(product.subcategory);
}
