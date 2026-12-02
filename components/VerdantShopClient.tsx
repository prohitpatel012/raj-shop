"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import type { CategoryItem, Product } from "@/lib/types";
import {
  buildShopkeeperWhatsAppMessage,
  buildShopkeeperWhatsAppUrl,
} from "@/lib/whatsapp";
import { StoreHeader } from "./StoreHeader";
import { StoreFooter } from "./StoreFooter";
import { HeroTinderCarousel } from "./HeroTinderCarousel";
import { ShopkeeperChatModal } from "./ShopkeeperChatModal";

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

const PAGE_SIZE = 4;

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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [wishlist, setWishlist] = useState<Record<number, boolean>>({});
  const [chatProduct, setChatProduct] = useState<Product | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [animateCards, setAnimateCards] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const catalogHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    <div className="min-h-screen w-full max-w-[390px] md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto bg-surface flex flex-col relative">
      <StoreHeader />

      <main id="top" className="flex-1 flex flex-col">
        {/* 3 Category Menu Buttons: Mens, Womens, Children */}
        <nav
          aria-label="Shop categories"
          className="px-page-margin md:px-8 py-gutter-md md:py-gutter-lg bg-surface"
        >
          <div className="grid grid-cols-3 md:max-w-2xl md:mx-auto gap-gutter-md md:gap-gutter-lg">
            {menuCategories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  aria-pressed={isSelected}
                  className={`category-btn group flex flex-col md:flex-row md:justify-center items-center gap-gutter-xs md:gap-gutter-md p-gutter-sm md:px-gutter-lg md:py-gutter-md rounded-md md:rounded-full border transition-transform duration-state-change ease-state-change hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary cursor-pointer ${
                    isSelected
                      ? "border-primary bg-surface-variant"
                      : "border-outline-variant bg-surface-container-lowest"
                  }`}
                >
                  <span className="w-14 h-14 md:w-10 md:h-10 rounded-full bg-surface-container-low overflow-hidden border border-outline-variant transition-transform duration-state-change group-hover:scale-105 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={`${cat.label} shoes and clothing`}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <span className="font-label text-label-md text-on-surface">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Full-Width & Full-Height Tinder Swipe-In/Out Hero Section */}
        <HeroTinderCarousel products={initialProducts} />

        {/* Bento Grid Product Collection */}
        <section
          aria-label="Product catalog"
          className="px-page-margin md:px-8 py-section flex flex-col gap-gutter-lg"
        >
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h1
                ref={catalogHeadingRef}
                id="catalog-heading"
                className="font-headline text-headline-md md:text-headline-lg text-on-surface"
              >
                {headingLabel}
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Showing {shownProducts.length} of {filteredProducts.length} shoes
                &amp; apparel
              </p>
            </div>
            {activeCategory !== "all" && (
              <button
                type="button"
                onClick={() => handleSelectCategory("all")}
                className="rounded-full bg-surface-container text-on-surface px-gutter-md py-gutter-xs font-label text-label-md transition-transform duration-state-change active:scale-95 cursor-pointer"
              >
                View All
              </button>
            )}
          </div>

          <div
            id="bento-grid"
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-gutter-md md:gap-gutter-lg lg:gap-gutter-xl items-stretch"
          >
            {shownProducts.map((item, idx) => {
              const isWideBento =
                (activeCategory === "all" && item.featured) ||
                (activeCategory !== "all" && idx === 0);
              const isWished = !!wishlist[item.id];
              const discountText = item.discount.startsWith("-")
                ? item.discount
                : `-${item.discount}`;
              const delayMs = animateCards ? (idx % PAGE_SIZE) * 45 : 0;

              if (isWideBento) {
                return (
                  <article
                    key={item.id}
                    style={
                      animateCards
                        ? { animationDelay: `${delayMs}ms` }
                        : undefined
                    }
                    className={`${
                      animateCards ? "animate-filter-in " : ""
                    }col-span-2 rounded-md bg-surface-container-lowest border border-outline-variant/60 overflow-hidden grid grid-cols-2 items-stretch md:hover:shadow-md md:transition-shadow`}
                  >
                    <div className="relative bg-surface-container-low overflow-hidden min-h-[180px] md:min-h-[260px]">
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
                      <span
                        role="status"
                        className="absolute top-gutter-sm left-gutter-sm rounded-sm bg-primary text-on-primary px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums pointer-events-none"
                      >
                        {discountText}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id)}
                        aria-label={`Save ${item.name} to wishlist`}
                        className="absolute top-gutter-sm right-gutter-sm w-8 h-8 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant transition-transform duration-state-change active:scale-90 cursor-pointer"
                      >
                        <span
                          className={`material-symbols-outlined text-title-sm ${
                            isWished ? "text-primary" : "text-on-surface"
                          }`}
                          style={
                            isWished
                              ? { fontVariationSettings: "'FILL' 1" }
                              : undefined
                          }
                          aria-hidden="true"
                        >
                          favorite
                        </span>
                      </button>
                    </div>

                    <div className="p-gutter-md flex flex-col justify-between gap-gutter-sm">
                      <Link
                        href={`/products/${item.slug}`}
                        className="flex flex-col gap-gutter-xs"
                      >
                        <span className="inline-flex self-start rounded-sm bg-secondary-container text-on-secondary-container px-gutter-xs py-gutter-xs font-label text-label-sm">
                          {formatSizesLabel(item.sizes)}
                        </span>
                        <h3 className="font-title text-title-md text-on-surface">
                          {item.name}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-variant text-pretty line-clamp-2">
                          {item.description}
                        </p>
                      </Link>
                      <footer className="flex flex-col gap-gutter-sm pt-gutter-xs">
                        <div className="flex items-baseline gap-gutter-xs">
                          <span className="font-title text-title-md text-on-surface tabular-nums">
                            {formatINR(item.price)}
                          </span>
                          <span className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                            {formatINR(item.original_price)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTalkWithShopkeeper(item)}
                          className="w-full min-w-0 inline-flex items-center justify-center rounded-full bg-surface-container text-on-surface px-gutter-sm py-gutter-xs font-label text-label-sm transition-transform duration-state-change hover:bg-primary hover:text-on-primary active:scale-95 cursor-pointer"
                        >
                          <span>Talk With Shopkeeper</span>
                        </button>
                      </footer>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={item.id}
                  style={
                    animateCards
                      ? { animationDelay: `${delayMs}ms` }
                      : undefined
                  }
                  className={`${
                    animateCards ? "animate-filter-in " : ""
                  }col-span-1 rounded-md bg-surface-container-lowest border border-outline-variant/60 overflow-hidden flex flex-col justify-between md:hover:shadow-md md:transition-shadow`}
                >
                  <div>
                    <div className="relative aspect-square bg-surface-container-low overflow-hidden">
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
                      <span
                        role="status"
                        className="absolute top-gutter-sm left-gutter-sm rounded-sm bg-primary text-on-primary px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums pointer-events-none"
                      >
                        {discountText}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.id)}
                        aria-label={`Save ${item.name} to wishlist`}
                        className="absolute top-gutter-sm right-gutter-sm w-8 h-8 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant transition-transform duration-state-change active:scale-90 cursor-pointer"
                      >
                        <span
                          className={`material-symbols-outlined text-title-sm ${
                            isWished ? "text-primary" : "text-on-surface"
                          }`}
                          style={
                            isWished
                              ? { fontVariationSettings: "'FILL' 1" }
                              : undefined
                          }
                          aria-hidden="true"
                        >
                          favorite
                        </span>
                      </button>
                    </div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="p-gutter-md flex flex-col gap-gutter-xs"
                    >
                      <span className="inline-flex self-start rounded-sm bg-secondary-container text-on-secondary-container px-gutter-xs py-gutter-xs font-label text-label-sm">
                        {formatSizesLabel(item.sizes)}
                      </span>
                      <h3 className="font-title text-title-sm text-on-surface">
                        {item.name}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-variant text-pretty line-clamp-2">
                        {item.description}
                      </p>
                    </Link>
                  </div>
                  <footer className="px-gutter-md pb-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-baseline gap-gutter-xs">
                      <span className="font-title text-title-sm text-on-surface tabular-nums">
                        {formatINR(item.price)}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                        {formatINR(item.original_price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTalkWithShopkeeper(item)}
                      className="w-full min-w-0 inline-flex items-center justify-center rounded-full bg-surface-container text-on-surface px-gutter-sm py-gutter-xs font-label text-label-sm transition-transform duration-state-change hover:bg-primary hover:text-on-primary active:scale-95 cursor-pointer"
                    >
                      <span>Talk With Shopkeeper</span>
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>

          {/* Infinite Scroll Sentinel */}
          <div
            ref={sentinelRef}
            className="py-gutter-md flex items-center justify-center"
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
