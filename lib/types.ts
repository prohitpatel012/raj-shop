export type UserRole = "customer" | "admin";

export interface DbUser {
  id: number;
  clerk_id: string;
  email: string;
  name: string | null;
  image_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  brand: string;
  sizes: string[];
  colours: string[];
  price: number;
  original_price: number;
  discount: string;
  thumbnail_url: string;
  image_urls: string[];
  featured: boolean;
  stock_total: number;
  sold_count: number;
  created_at: string;
}

export type InventoryAction = "sale" | "restock" | "adjust";

export interface InventoryLog {
  id: number;
  product_id: number;
  product_name?: string | null;
  product_sku?: string | null;
  action_type: InventoryAction;
  quantity: number;
  note: string | null;
  actor_email: string | null;
  created_at: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  image_url: string | null;
}

export interface NamedOption {
  id: number;
  name: string;
}

export interface CatalogData {
  products: Product[];
  categories: CategoryItem[];
  subcategories: NamedOption[];
  brands: NamedOption[];
  sizes: NamedOption[];
  colours: NamedOption[];
}

export interface ShopkeeperMessage {
  id: number;
  user_id: number | null;
  clerk_id: string;
  product_id: number | null;
  product_title: string | null;
  selected_size: string | null;
  sender_role: "customer" | "admin";
  message: string;
  created_at: string;
  customer_name?: string | null;
  customer_email?: string | null;
}
