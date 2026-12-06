"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, Heart, MessageCircle } from "lucide-react";
import type { Product } from "@/lib/types";
import {
  buildShopkeeperWhatsAppMessage,
  buildShopkeeperWhatsAppUrl,
} from "@/lib/whatsapp";
import { StoreFooter } from "./StoreFooter";
import { ShopkeeperChatModal } from "./ShopkeeperChatModal";

function formatINR(val: number): string {
  return "₹" + Number(val).toLocaleString("en-IN");
}

export function ProductDetailClient({ product }: { product: Product }) {
  const { isLoaded, isSignedIn } = useAuth();
  const sizes = useMemo(
    () =>
      product.sizes && product.sizes.length > 0
        ? product.sizes
        : ["7", "8", "9", "10", "11"],
    [product.sizes]
  );
  const gallery = useMemo(() => {
    const imgs = [product.thumbnail_url, ...(product.image_urls ?? [])].filter(
      Boolean
    );
    return Array.from(new Set(imgs));
  }, [product.image_urls, product.thumbnail_url]);

  const [selectedSize, setSelectedSize] = useState<string>(
    sizes.includes("8") ? "UK 8" : /^\d+$/.test(sizes[0]) ? `UK ${sizes[0]}` : sizes[0]
  );
  const [activeImage, setActiveImage] = useState<string>(
    gallery[0] ?? product.thumbnail_url
  );
  const [wished, setWished] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 1800);
  };

  const handleTalkWithShopkeeper = () => {
    if (isLoaded && isSignedIn) {
      const origin =
        typeof window !== "undefined" ? window.location.origin : undefined;
      const prefilled = buildShopkeeperWhatsAppMessage(
        product,
        selectedSize,
        origin
      );
      const waUrl = buildShopkeeperWhatsAppUrl(
        product,
        selectedSize,
        prefilled,
        origin
      );

      void fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productTitle: product.name,
          selectedSize,
          message: prefilled,
        }),
      }).catch(() => { });

      showToast("Opening WhatsApp chat...");
      const win = window.open(waUrl, "_blank", "noopener,noreferrer");
      if (!win) {
        window.location.href = waUrl;
      }
      return;
    }

    setChatOpen(true);
  };

  const remainingStock = Math.max(
    0,
    (product.stock_total ?? 25) - (product.sold_count ?? 0)
  );
  const parsedDiscount = parseFloat(product.discount) || 0;
  const discountText = product.discount.startsWith("-")
    ? product.discount
    : `-${product.discount}`;
  const savings = Math.max(0, product.original_price - product.price);

  return (
    <div className="min-h-screen w-full bg-surface flex flex-col relative transition-colors duration-500">
      {/* Contextual Header: Back + Title + Wishlist */}
      <header className="sticky top-0 z-30 w-full bg-surface border-b border-outline-variant px-3 sm:px-6 lg:px-8 py-gutter-md flex items-center justify-between gap-gutter-sm">
        <Link
          href="/"
          aria-label="Back to shop"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-low text-on-surface border border-outline-variant transition-transform duration-state-change active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>

        <span className="font-headline text-title-md text-on-surface truncate">
          Product Detail
        </span>

        <button
          type="button"
          onClick={() => setWished((w) => !w)}
          aria-label="Save to wishlist"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-low text-on-surface border border-outline-variant transition-transform duration-state-change active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${wished ? "text-primary fill-primary" : "text-on-surface"
              }`}
            aria-hidden="true"
          />
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg pb-section lg:grid lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-8 lg:items-start">
        {/* Product Hero Image with Discount Badge */}
        <section
          aria-label="Product image"
          className="relative w-full bg-surface-container-low lg:col-span-6 lg:sticky lg:top-24 lg:rounded-xl lg:overflow-hidden lg:border lg:border-outline-variant/60"
        >
          <div className="relative aspect-[4/5] lg:aspect-square w-full overflow-hidden bg-surface-container-low">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {parsedDiscount > 0 && (
              <span
                role="status"
                className="absolute top-gutter-lg left-gutter-lg rounded-sm bg-primary text-on-primary px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums"
              >
                {discountText}
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="px-page-margin py-gutter-sm flex items-center gap-gutter-sm overflow-x-auto no-scrollbar">
              {gallery.map((imgUrl, idx) => {
                const isSelected = imgUrl === activeImage;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(imgUrl)}
                    className={`w-14 h-14 rounded-sm overflow-hidden border shrink-0 cursor-pointer ${isSelected
                      ? "border-primary border-2"
                      : "border-outline-variant"
                      }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Core Product Info */}
        <section
          aria-label="Product details"
          className="px-page-margin lg:px-0 flex flex-col gap-gutter-lg lg:col-span-6"
        >
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                className={`inline-flex rounded-sm px-gutter-sm py-gutter-xs font-label text-label-sm ${
                  remainingStock === 0
                    ? "bg-error-container text-on-error-container"
                    : remainingStock <= 5
                      ? "bg-tertiary-container text-on-tertiary-container"
                      : "bg-secondary-container text-on-secondary-container"
                }`}
              >
                {remainingStock === 0
                  ? `${product.category} · Out of Stock`
                  : remainingStock <= 5
                    ? `${product.category} · Only ${remainingStock} left`
                    : `${product.category} · ${remainingStock} In Stock`}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance mt-gutter-xs">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-gutter-sm mt-gutter-xs">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                {formatINR(product.price)}
              </span>
              <span className="font-body text-body-md text-on-surface-variant line-through tabular-nums">
                {formatINR(product.original_price)}
              </span>
              {savings > 0 && (
                <span className="font-label text-label-sm text-secondary">
                  Save {formatINR(savings)}
                </span>
              )}
            </div>

            <p className="font-body text-body-md text-on-surface-variant text-pretty mt-gutter-xs">
              {product.description}
            </p>
          </div>

          {/* Size Selector */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">
                Select Size (UK)
              </span>
              <span className="font-label text-label-sm text-primary">
                {selectedSize}
              </span>
            </div>
            <div
              className="grid grid-cols-5 gap-gutter-sm"
              role="radiogroup"
              aria-label="Shoe size"
            >
              {sizes.map((sz) => {
                const label = /^\d+$/.test(sz) ? `UK ${sz}` : sz;
                const isSelected = selectedSize === label;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(label)}
                    className={`size-pill rounded-md border py-gutter-sm font-label text-label-md transition-transform duration-state-change active:scale-95 cursor-pointer ${isSelected
                      ? "border-primary bg-surface-variant text-primary"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface"
                      }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {product.colours && product.colours.length > 0 && (
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-label text-label-sm text-on-surface-variant">
                Colours:
              </span>
              {product.colours.map((col) => (
                <span
                  key={col}
                  className="rounded-full bg-surface-container-low border border-outline-variant px-gutter-sm py-0.5 font-label text-label-sm text-on-surface"
                >
                  {col}
                </span>
              ))}
            </div>
          )}

          {/* Primary Action: Talk With Shopkeeper */}
          <button
            type="button"
            onClick={handleTalkWithShopkeeper}
            className="w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary text-on-primary py-gutter-md px-gutter-lg font-label text-label-lg transition-transform duration-state-change ease-state-change hover:bg-primary-container active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Talk With Shopkeeper</span>
          </button>

          {/* Product Highlights */}
          {/* <div className="rounded-md bg-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm border border-outline-variant/60">
            <h2 className="font-title text-title-sm text-on-surface">
              Highlights
            </h2>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-on-surface-variant">
              <li className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-sm text-secondary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span>
                  Brand: {product.brand} · {product.subcategory}
                </span>
              </li>
              <li className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-sm text-secondary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span>Cushioned everyday comfort with durable construction</span>
              </li>
              <li className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-sm text-secondary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span>Free 30-day size exchange at our store</span>
              </li>
            </ul>
          </div> */}
        </section>
      </main>

      <StoreFooter />

      <ShopkeeperChatModal
        open={chatOpen}
        product={product}
        selectedSize={selectedSize}
        onClose={() => setChatOpen(false)}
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
