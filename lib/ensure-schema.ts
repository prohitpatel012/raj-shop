import { query } from "./db";

export const SEED_CATEGORIES = [
  {
    name: "Mens",
    slug: "mens",
    image_url:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
  },
  {
    name: "Womens",
    slug: "womens",
    image_url:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
  },
  {
    name: "Children",
    slug: "children",
    image_url:
      "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&auto=format&fit=crop&q=80",
  },
];

export const SEED_SUBCATEGORIES = ["Shoes", "Cloths", "Sneakers", "Outerwear"];
export const SEED_BRANDS = [
  "Adidas",
  "Puma",
  "One8",
  "Raymond",
  "Nike",
  "New Balance",
];
export const SEED_SIZES = [
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "S",
  "M",
  "L",
  "XL",
];
export const SEED_COLOURS = [
  "Red",
  "Yellow",
  "Blue",
  "Green",
  "Orange",
  "Purple",
  "Pink",
  "Cyan",
  "Gold",
  "Coral",
  "Black",
  "Olive",
  "Sand",
  "White",
];

export const SEED_PRODUCTS = [
  {
    sku: "VS-M101",
    slug: "knit-trail-runner",
    name: "Knit Trail Runner",
    description:
      "Breathable engineered knit upper paired with a cushioned dual-density EVA sole for all-day urban and trail comfort.",
    category: "Mens",
    subcategory: "Shoes",
    brand: "Adidas",
    sizes: ["7", "8", "9", "10", "11"],
    colours: ["Red", "Black"],
    price: 3499,
    original_price: 4399,
    discount: "20%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800&auto=format&fit=crop&q=80",
    ],
    featured: true,
  },
  {
    sku: "VS-W102",
    slug: "sand-suede-court",
    name: "Sand Suede Court",
    description: "Soft brushed suede with natural gum outsole.",
    category: "Womens",
    subcategory: "Shoes",
    brand: "Puma",
    sizes: ["4", "5", "6", "7", "8"],
    colours: ["Sand", "White"],
    price: 2799,
    original_price: 3699,
    discount: "25%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-C103",
    slug: "velcro-play-shoe",
    name: "Velcro Play Shoe",
    description: "Easy dual-strap canvas for playground days.",
    category: "Children",
    subcategory: "Shoes",
    brand: "One8",
    sizes: ["1", "2", "3", "4", "5"],
    colours: ["Yellow", "Blue"],
    price: 1599,
    original_price: 1999,
    discount: "20%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-W104",
    slug: "linen-crop-coat",
    name: "Linen Crop Coat",
    description: "Relaxed-fit woven linen blend for crisp mornings.",
    category: "Womens",
    subcategory: "Outerwear",
    brand: "Raymond",
    sizes: ["XS", "S", "M", "L", "XL"],
    colours: ["Sand", "Olive"],
    price: 4199,
    original_price: 5599,
    discount: "25%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80",
    ],
    featured: true,
  },
  {
    sku: "VS-M105",
    slug: "twill-overshirt",
    name: "Twill Overshirt",
    description: "Heavyweight organic cotton twill with chest pockets.",
    category: "Mens",
    subcategory: "Cloths",
    brand: "Raymond",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colours: ["Blue", "Black"],
    price: 2499,
    original_price: 3199,
    discount: "22%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-C106",
    slug: "oat-fleece-hoodie",
    name: "Oat Fleece Hoodie",
    description: "Brushed organic cotton fleece with ribbed cuffs.",
    category: "Children",
    subcategory: "Cloths",
    brand: "Puma",
    sizes: ["4Y", "6Y", "8Y", "10Y", "12Y"],
    colours: ["Sand", "Yellow"],
    price: 1299,
    original_price: 1849,
    discount: "30%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-M107",
    slug: "stride-knit-low",
    name: "Stride Knit Low",
    description: "Lightweight everyday trainer with arch support.",
    category: "Mens",
    subcategory: "Sneakers",
    brand: "One8",
    sizes: ["7", "8", "9", "10", "11"],
    colours: ["Blue", "White"],
    price: 3899,
    original_price: 4899,
    discount: "20%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-W108",
    slug: "cloud-suede-slip",
    name: "Cloud Suede Slip",
    description: "Minimalist court silhouette with memory foam.",
    category: "Womens",
    subcategory: "Sneakers",
    brand: "Adidas",
    sizes: ["4", "5", "6", "7", "8"],
    colours: ["White", "Sand"],
    price: 2999,
    original_price: 3999,
    discount: "25%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&auto=format&fit=crop&q=80",
    ],
    featured: true,
  },
  {
    sku: "VS-C109",
    slug: "canvas-step-in",
    name: "Canvas Step-In",
    description: "Flexible rubber sole built for active feet.",
    category: "Children",
    subcategory: "Sneakers",
    brand: "Puma",
    sizes: ["1", "2", "3", "4", "5"],
    colours: ["Red", "White"],
    price: 1449,
    original_price: 1899,
    discount: "24%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-M110",
    slug: "field-cotton-jacket",
    name: "Field Cotton Jacket",
    description: "Breathable woven cotton layer for daily commute.",
    category: "Mens",
    subcategory: "Outerwear",
    brand: "Raymond",
    sizes: ["M", "L", "XL", "XXL"],
    colours: ["Olive", "Black"],
    price: 2699,
    original_price: 3499,
    discount: "23%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-W111",
    slug: "breeze-linen-blazer",
    name: "Breeze Linen Blazer",
    description: "Tailored light-weave jacket for warm afternoons.",
    category: "Womens",
    subcategory: "Outerwear",
    brand: "Raymond",
    sizes: ["XS", "S", "M", "L"],
    colours: ["Yellow", "Sand"],
    price: 4499,
    original_price: 5999,
    discount: "25%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-C112",
    slug: "warm-cotton-crew",
    name: "Warm Cotton Crew",
    description: "Soft-washed pullover for cool evenings.",
    category: "Children",
    subcategory: "Cloths",
    brand: "One8",
    sizes: ["4Y", "6Y", "8Y", "10Y", "12Y"],
    colours: ["Blue", "White"],
    price: 1199,
    original_price: 1599,
    discount: "25%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-M113",
    slug: "apex-leather-boot",
    name: "Apex Leather Boot",
    description: "Weather-treated full-grain leather with lugged sole.",
    category: "Mens",
    subcategory: "Shoes",
    brand: "New Balance",
    sizes: ["7", "8", "9", "10", "11"],
    colours: ["Black", "Sand"],
    price: 4999,
    original_price: 6299,
    discount: "21%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-W114",
    slug: "tempo-mesh-trainer",
    name: "Tempo Mesh Trainer",
    description: "Featherweight studio-to-street trainer with flex grooves.",
    category: "Womens",
    subcategory: "Sneakers",
    brand: "Nike",
    sizes: ["4", "5", "6", "7", "8"],
    colours: ["White", "Blue"],
    price: 3699,
    original_price: 4599,
    discount: "20%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-M115",
    slug: "aero-sprint-v2",
    name: "Aero Sprint V2",
    description: "Responsive nitrogen-infused foam for road miles.",
    category: "Mens",
    subcategory: "Sneakers",
    brand: "Nike",
    sizes: ["7", "8", "9", "10", "11"],
    colours: ["Olive", "Black"],
    price: 4299,
    original_price: 5399,
    discount: "20%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&auto=format&fit=crop&q=80",
    ],
    featured: true,
  },
  {
    sku: "VS-W116",
    slug: "horizon-retro-low",
    name: "Horizon Retro Low",
    description: "Heritage court paneling with tonal contrast stitching.",
    category: "Womens",
    subcategory: "Shoes",
    brand: "New Balance",
    sizes: ["4", "5", "6", "7", "8"],
    colours: ["Red", "White"],
    price: 3299,
    original_price: 4199,
    discount: "21%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-C117",
    slug: "junior-court-classic",
    name: "Junior Court Classic",
    description: "Cushioned collar and non-marking sole for school and play.",
    category: "Children",
    subcategory: "Shoes",
    brand: "Adidas",
    sizes: ["1", "2", "3", "4", "5"],
    colours: ["White", "Blue"],
    price: 1799,
    original_price: 2299,
    discount: "22%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-M118",
    slug: "obsidian-moto-jacket",
    name: "Obsidian Moto Jacket",
    description: "Structured matte shell jacket with zippered utility pockets.",
    category: "Mens",
    subcategory: "Outerwear",
    brand: "One8",
    sizes: ["S", "M", "L", "XL"],
    colours: ["Black", "Olive"],
    price: 5299,
    original_price: 6999,
    discount: "24%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-W119",
    slug: "cloud-runner-knit",
    name: "Cloud Runner Knit",
    description: "Sculpted midsole and seamless sock-fit knit upper.",
    category: "Womens",
    subcategory: "Sneakers",
    brand: "Puma",
    sizes: ["4", "5", "6", "7", "8"],
    colours: ["Sand", "Blue"],
    price: 3599,
    original_price: 4499,
    discount: "20%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1595341888016-a392ef81b7de?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1595341888016-a392ef81b7de?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
  {
    sku: "VS-M120",
    slug: "essential-oxford-tee",
    name: "Essential Oxford Tee",
    description: "Combed 220gsm organic jersey knit with clean crewneck.",
    category: "Mens",
    subcategory: "Cloths",
    brand: "Raymond",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colours: ["White", "Black", "Olive"],
    price: 999,
    original_price: 1399,
    discount: "29%",
    thumbnail_url:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&auto=format&fit=crop&q=80",
    image_urls: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&auto=format&fit=crop&q=80",
    ],
    featured: false,
  },
];

let schemaReadyPromise: Promise<void> | null = null;

async function createTables(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      clerk_id TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      name TEXT,
      image_url TEXT,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      image_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS subcategories (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS brands (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS sizes (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS colours (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      sku TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      brand TEXT NOT NULL,
      sizes TEXT[] NOT NULL DEFAULT '{}',
      colours TEXT[] NOT NULL DEFAULT '{}',
      price INTEGER NOT NULL,
      original_price INTEGER NOT NULL,
      discount TEXT NOT NULL DEFAULT '10%',
      thumbnail_url TEXT NOT NULL,
      image_urls TEXT[] NOT NULL DEFAULT '{}',
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      stock_total INTEGER NOT NULL DEFAULT 25,
      sold_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE products
      ADD COLUMN IF NOT EXISTS stock_total INTEGER NOT NULL DEFAULT 25;
    ALTER TABLE products
      ADD COLUMN IF NOT EXISTS sold_count INTEGER NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS inventory_logs (
      id SERIAL PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL CHECK (action_type IN ('sale', 'restock', 'adjust')),
      quantity INTEGER NOT NULL,
      note TEXT,
      actor_email TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS shopkeeper_messages (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      clerk_id TEXT NOT NULL,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_title TEXT,
      selected_size TEXT,
      sender_role TEXT NOT NULL DEFAULT 'customer' CHECK (sender_role IN ('customer', 'admin')),
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function insertSeedData(): Promise<void> {
  for (const c of SEED_CATEGORIES) {
    await query(
      `INSERT INTO categories (name, slug, image_url) VALUES ($1, $2, $3) ON CONFLICT (name) DO UPDATE SET image_url = EXCLUDED.image_url`,
      [c.name, c.slug, c.image_url]
    );
  }
  for (const s of SEED_SUBCATEGORIES) {
    await query(
      `INSERT INTO subcategories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [s]
    );
  }
  for (const b of SEED_BRANDS) {
    await query(
      `INSERT INTO brands (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [b]
    );
  }
  for (const sz of SEED_SIZES) {
    await query(
      `INSERT INTO sizes (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [sz]
    );
  }
  for (const col of SEED_COLOURS) {
    await query(
      `INSERT INTO colours (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [col]
    );
  }
  for (const p of SEED_PRODUCTS) {
    await query(
      `INSERT INTO products (
        sku, slug, name, description, category, subcategory, brand,
        sizes, colours, price, original_price, discount,
        thumbnail_url, image_urls, featured
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      ON CONFLICT (slug) DO UPDATE SET
        thumbnail_url = EXCLUDED.thumbnail_url,
        image_urls = EXCLUDED.image_urls`,
      [
        p.sku,
        p.slug,
        p.name,
        p.description,
        p.category,
        p.subcategory,
        p.brand,
        p.sizes,
        p.colours,
        p.price,
        p.original_price,
        p.discount,
        p.thumbnail_url,
        p.image_urls,
        p.featured,
      ]
    );
  }
}

async function initSchemaAndSeed(): Promise<void> {
  await createTables();

  for (const col of SEED_COLOURS) {
    await query(
      `INSERT INTO colours (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [col]
    );
  }

  const { rows: prodCount } = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM products`
  );

  if (Number(prodCount[0]?.count ?? 0) === 0) {
    await insertSeedData();
  }

  // One-time realistic starter inventory backfill for seeded catalog if untouched
  const { rows: invCheck } = await query<{
    total_sold: string;
    log_count: string;
  }>(
    `SELECT COALESCE((SELECT SUM(sold_count) FROM products), 0)::text AS total_sold,
            (SELECT COUNT(*) FROM inventory_logs)::text AS log_count`
  );
  if (
    Number(invCheck[0]?.total_sold ?? 0) === 0 &&
    Number(invCheck[0]?.log_count ?? 0) === 0
  ) {
    await query(
      `UPDATE products
       SET stock_total = CASE
             WHEN id % 5 = 0 THEN 12
             WHEN id % 3 = 0 THEN 30
             ELSE 24
           END,
           sold_count = CASE
             WHEN id % 7 = 0 THEN 10
             WHEN id % 5 = 0 THEN 9
             WHEN id % 3 = 0 THEN 11
             ELSE 4 + (id % 6)
           END`
    );
  }
}

export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = initSchemaAndSeed().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}
