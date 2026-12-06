import { cacheLife, cacheTag } from "next/cache";
import { query } from "./db";
import { ensureSchema } from "./ensure-schema";
import type {
  CatalogData,
  CategoryItem,
  NamedOption,
  Product,
} from "./types";

export async function getCatalogData(): Promise<CatalogData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  await ensureSchema();

  const [productsRes, categoriesRes, subcatsRes, brandsRes, sizesRes, coloursRes] =
    await Promise.all([
      query<Product>(
        `SELECT id, sku, slug, name, description, category, subcategory, brand,
                sizes, colours, price, original_price, discount,
                thumbnail_url, image_urls, featured, stock_total, sold_count,
                created_at::text
         FROM products
         ORDER BY id DESC`
      ),
      query<CategoryItem>(
        `SELECT id, name, slug, image_url FROM categories ORDER BY id ASC`
      ),
      query<NamedOption>(
        `SELECT id, name FROM subcategories ORDER BY id ASC`
      ),
      query<NamedOption>(`SELECT id, name FROM brands ORDER BY id ASC`),
      query<NamedOption>(`SELECT id, name FROM sizes ORDER BY id ASC`),
      query<NamedOption>(`SELECT id, name FROM colours ORDER BY id ASC`),
    ]);

  return {
    products: productsRes.rows,
    categories: categoriesRes.rows,
    subcategories: subcatsRes.rows,
    brands: brandsRes.rows,
    sizes: sizesRes.rows,
    colours: coloursRes.rows,
  };
}

export async function getProductByIdOrSlug(
  idOrSlug: string
): Promise<Product | null> {
  await ensureSchema();
  const isNumeric = /^\d+$/.test(idOrSlug);
  const { rows } = await query<Product>(
    isNumeric
      ? `SELECT id, sku, slug, name, description, category, subcategory, brand,
                sizes, colours, price, original_price, discount,
                thumbnail_url, image_urls, featured, stock_total, sold_count,
                created_at::text
         FROM products
         WHERE id = $1
         LIMIT 1`
      : `SELECT id, sku, slug, name, description, category, subcategory, brand,
                sizes, colours, price, original_price, discount,
                thumbnail_url, image_urls, featured, stock_total, sold_count,
                created_at::text
         FROM products
         WHERE slug = $1 OR sku = $1
         LIMIT 1`,
    [isNumeric ? Number(idOrSlug) : idOrSlug]
  );

  return rows[0] ?? null;
}
