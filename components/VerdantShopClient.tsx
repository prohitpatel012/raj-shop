"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Heart, MessageCircle } from "lucide-react";
import { BRIGHT_COLOR_OPTIONS, type BrightThemeId } from "@/lib/theme";
import type { CategoryItem, Product } from "@/lib/types";
import {
  buildShopkeeperWhatsAppMessage,
  buildShopkeeperWhatsAppUrl,
} from "@/lib/whatsapp";
import { StoreHeader } from "./StoreHeader";
import { StoreFooter } from "./StoreFooter";
import { HeroTinderCarousel } from "./HeroTinderCarousel";
import { ShopkeeperChatModal } from "./ShopkeeperChatModal";
import { Tilt3DCard } from "./Tilt3DCard";

function formatINR(val: number): string {
  return "₹" + Number(val).toLocaleString("en-IN");
}

function formatSizesLabel(sizes: string[]): string {
  if (!sizes || sizes.length === 0) return "One Size";
  if (sizes.length === 1) return sizes[0];
  return `${sizes[0]}–${sizes[sizes.length - 1]}`;
}

function normalizeCategorySlug(cat: string): string {
  const lower = cat.toLowerCase().trim();
  if (lower === "child" || lower === "children") return "children";
  return lower;
}

const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  mens: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
  womens:
    "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
  children:
    "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&auto=format&fit=crop&q=80",
};

const AUTO_THEME_SEQUENCE: BrightThemeId[] = BRIGHT_COLOR_OPTIONS.map(
  (c) => c.id
);
const PAGE_SIZE = 12;

export function VerdantShopClient({
  initialProducts,
  categories,
  initialCategory = "all",
}: {
  initialProducts: Product[];
  categories: CategoryItem[];
  initialCategory?: string;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const [activeCategory, setActiveCategory] = useState<string>(
    normalizeCategorySlug(initialCategory) || "all"
  );
  const [themeIndex, setThemeIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [wishlist, setWishlist] = useState<Record<number, boolean>>({});
  const [chatProduct, setChatProduct] = useState<Product | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [animateCards, setAnimateCards] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const catalogHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeTheme: BrightThemeId =
    AUTO_THEME_SEQUENCE[themeIndex % AUTO_THEME_SEQUENCE.length] ?? "red";

  // Automatically change the ENTIRE landing page background & bright accent theme every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setThemeIndex((prev) => (prev + 1) % AUTO_THEME_SEQUENCE.length);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Apply activeTheme to root <html> so full page body & every section transitions together
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-collection", activeTheme);
    return () => {
      root.removeAttribute("data-collection");
    };
  }, [activeTheme]);

  // Sync URL ?category=... query param cleanly on client without blocking SSR
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qCat = params.get("category");
    if (qCat) {
      const normalized = normalizeCategorySlug(qCat);
      const frame = requestAnimationFrame(() => {
        setActiveCategory(normalized);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  const menuCategories = useMemo(() => {
    if (categories.length > 0) {
      return categories.slice(0, 3).map((c) => {
        const slug = normalizeCategorySlug(c.slug || c.name);
        return {
          slug,
          label: slug === "children" ? "Children" : c.name,
          image:
            c.image_url ||
            DEFAULT_CATEGORY_IMAGES[slug] ||
            DEFAULT_CATEGORY_IMAGES.mens,
        };
      });
    }
    return [
      {
        slug: "mens",
        label: "Mens",
        image: DEFAULT_CATEGORY_IMAGES.mens,
      },
      {
        slug: "womens",
        label: "Womens",
        image: DEFAULT_CATEGORY_IMAGES.womens,
      },
      {
        slug: "children",
        label: "Children",
        image: DEFAULT_CATEGORY_IMAGES.children,
      },
    ];
  }, [categories]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return initialProducts;
    return initialProducts.filter(
      (p) => normalizeCategorySlug(p.category) === activeCategory
    );
  }, [activeCategory, initialProducts]);

  const shownProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  // Infinite scroll observer
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) =>
            prev >= filteredProducts.length
              ? prev
              : Math.min(prev + PAGE_SIZE, filteredProducts.length)
          );
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [filteredProducts.length]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 1800);
  };

  const handleSelectCategory = (cat: string) => {
    const normalized = normalizeCategorySlug(cat);
    const next =
      activeCategory === normalized && normalized !== "all" ? "all" : normalized;
    setActiveCategory(next);
    setVisibleCount(PAGE_SIZE);
    setAnimateCards(true);
  };

  const toggleWishlist = (id: number) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleTalkWithShopkeeper = (item: Product) => {
    if (isLoaded && isSignedIn) {
      const origin =
        typeof window !== "undefined" ? window.location.origin : undefined;
      const prefilled = buildShopkeeperWhatsAppMessage(item, undefined, origin);
      const waUrl = buildShopkeeperWhatsAppUrl(
        item,
        undefined,
        prefilled,
        origin
      );

      // Save inquiry log in PostgreSQL in background
      void fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.id,
          productTitle: item.name,
          message: prefilled,
        }),
      }).catch(() => {});

      showToast("Opening WhatsApp chat...");
      const win = window.open(waUrl, "_blank", "noopener,noreferrer");
      if (!win) {
        window.location.href = waUrl;
      }
      return;
    }

    // Not logged in -> open Clerk-protected shopkeeper modal
    setChatProduct(item);
  };

  const headingLabel =
    activeCategory === "all"
      ? "All Arrivals"
      : `${activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)} Collection`;

  return (
    <div
      data-collection={activeTheme}
      className="min-h-screen w-full max-w-none bg-surface text-on-surface flex flex-col relative transition-colors duration-1000"
    >
      <StoreHeader />

      <main id="top" className="w-full flex-1 flex flex-col">
        {/* Clean 3 Category Buttons: Mens, Womens, Children */}
        <nav
          aria-label="Shop categories"
          className="w-full px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-4 transition-colors duration-1000"
        >
          <div className="w-full grid grid-cols-3 md:flex md:items-center md:justify-center gap-2 sm:gap-4">
            {menuCategories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  aria-pressed={isSelected}
                  className={`category-btn group flex flex-col md:flex-row md:justify-center items-center gap-1 md:gap-3 p-2 md:px-6 md:py-2 rounded-md md:rounded-full border transition-all duration-state-change ease-state-change hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary cursor-pointer ${
                    isSelected
                      ? "border-primary bg-surface-variant"
                      : "border-outline-variant bg-surface-container-lowest"
                  }`}
                >
                  <span className="w-10 h-10 rounded-full bg-surface-container-low overflow-hidden border border-outline-variant transition-transform duration-state-change group-hover:scale-105 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={`${cat.label} shoes and clothing`}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <span className="font-label text-label-sm sm:text-label-md text-on-surface truncate max-w-full">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Full-Width 3D Perspective Hero Section */}
        <HeroTinderCarousel products={initialProducts} />

        {/* Clean Uniform Grid: 2 cols Phone, 3 cols Tablet, 4 cols Desktop */}
        <section
          aria-label="Product catalog"
          className="w-full px-2.5 sm:px-6 lg:px-8 py-4 sm:py-7 flex flex-col gap-3 sm:gap-5"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex flex-col gap-0.5 min-w-0">
              <h1
                ref={catalogHeadingRef}
                id="catalog-heading"
                className="font-headline text-title-lg sm:text-headline-md md:text-headline-lg text-on-surface truncate"
              >
                {headingLabel}
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Showing {shownProducts.length} of {filteredProducts.length}{" "}
                products
              </p>
            </div>
            {activeCategory !== "all" && (
              <button
                type="button"
                onClick={() => handleSelectCategory("all")}
                className="shrink-0 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-1 font-label text-label-sm sm:text-label-md transition-transform duration-state-change active:scale-95 cursor-pointer"
              >
                View All
              </button>
            )}
          </div>

          <div
            id="bento-grid"
            className="w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 lg:gap-5 items-stretch"
          >
            {shownProducts.map((item, idx) => {
              const isWished = !!wishlist[item.id];
              const discountNum = parseFloat(item.discount) || 0;
              const discountText = item.discount.startsWith("-")
                ? item.discount
                : `-${item.discount}`;
              const delayMs = animateCards ? (idx % PAGE_SIZE) * 35 : 0;

              return (
                <Tilt3DCard
                  key={item.id}
                  style={
                    animateCards
                      ? { animationDelay: `${delayMs}ms` }
                      : undefined
                  }
                  className={`${
                    animateCards ? "animate-filter-in " : ""
                  }col-span-1 rounded-md bg-surface-container-lowest border border-outline-variant/60 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-xl`}
                >
                  <div className="min-w-0">
                    <div className="relative aspect-[4/3] sm:aspect-square bg-surface-container-low overflow-hidden">
                      <Link
                        href={`/products/${item.slug}`}
                        className="block w-full h-full"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.thumbnail_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      {discountNum > 0 && (
                        <span
                          role="status"
                          className="absolute top-2 left-2 rounded-sm bg-primary text-on-primary px-1.5 py-0.5 font-label text-[10px] sm:text-label-sm tabular-nums pointer-events-none"
                        >
                          {discountText}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id)}
                        aria-label={`Save ${item.name} to wishlist`}
                        className="absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant transition-transform duration-state-change active:scale-90 cursor-pointer"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                            isWished
                              ? "text-primary fill-primary"
                              : "text-on-surface"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="p-2 sm:p-3 flex flex-col gap-1 min-w-0"
                    >
                      <span className="inline-flex self-start max-w-full truncate rounded-sm bg-secondary-container text-on-secondary-container px-1.5 py-0.5 font-label text-[10px] sm:text-label-sm">
                        {formatSizesLabel(item.sizes)}
                      </span>
                      <h3 className="font-title text-[13px] sm:text-title-sm text-on-surface truncate leading-snug">
                        {item.name}
                      </h3>
                    </Link>
                  </div>
                  <footer className="px-2 pb-2 sm:px-3 sm:pb-3 flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-title text-[13px] sm:text-title-sm text-on-surface tabular-nums">
                        {formatINR(item.price)}
                      </span>
                      {item.original_price > item.price && (
                        <span className="font-body text-[11px] sm:text-body-sm text-on-surface-variant line-through tabular-nums">
                          {formatINR(item.original_price)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTalkWithShopkeeper(item)}
                      className="w-full min-w-0 inline-flex items-center justify-center gap-1 rounded-full bg-surface-container-low text-on-surface px-2 py-1.5 sm:px-gutter-sm sm:py-gutter-xs font-label text-[11px] sm:text-label-sm border border-outline-variant/60 transition-transform duration-state-change hover:bg-primary hover:text-on-primary hover:border-primary active:scale-95 cursor-pointer text-center"
                    >
                      <MessageCircle
                        className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">Talk With Shopkeeper</span>
                    </button>
                  </footer>
                </Tilt3DCard>
              );
            })}
          </div>

          {/* Infinite Scroll Sentinel */}
          <div
            ref={sentinelRef}
            className="py-3 flex items-center justify-center"
          >
            <span className="font-body text-body-sm text-on-surface-variant">
              {shownProducts.length >= filteredProducts.length
                ? "You've reached the end of the collection"
                : "Scroll for more styles"}
            </span>
          </div>
        </section>
      </main>

      <StoreFooter
        onSelectCategory={(cat) => {
          handleSelectCategory(cat);
          catalogHeadingRef.current?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <ShopkeeperChatModal
        open={Boolean(chatProduct)}
        product={chatProduct}
        onClose={() => setChatProduct(null)}
        onSent={(msg) => showToast(msg)}
      />

      {toastMsg && (
        <div className="fixed bottom-gutter-xl left-1/2 -translate-x-1/2 z-40 rounded-full bg-inverse-surface text-inverse-on-surface px-gutter-lg py-gutter-sm font-label text-label-md whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
