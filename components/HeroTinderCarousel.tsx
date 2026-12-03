"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";

function formatINR(val: number): string {
  return "₹" + Number(val).toLocaleString("en-IN");
}

function formatSizesLabel(sizes: string[]): string {
  if (!sizes || sizes.length === 0) return "One Size";
  if (sizes.length === 1) return sizes[0];
  return `${sizes[0]}–${sizes[sizes.length - 1]}`;
}

export function HeroTinderCarousel({ products }: { products: Product[] }) {
  const router = useRouter();
  const [slides, setSlides] = useState<Product[]>(() => products.slice(0, 6));
  const [heroIndex, setHeroIndex] = useState(0);
  const [exitingSlide, setExitingSlide] = useState<{
    product: Product;
    direction: "left" | "right";
    key: number;
  } | null>(null);
  const [enterDirection, setEnterDirection] = useState<"next" | "prev" | null>(
    null
  );

  // Real-time Tinder drag state
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const didSwipeRef = useRef(false);
  const exitKeyRef = useRef(0);

  // Shuffle slides gently on mount without hydration mismatch
  useEffect(() => {
    const pool = products.slice(0, 6);
    const frame = requestAnimationFrame(() => {
      if (pool.length <= 1) {
        setSlides(pool);
        return;
      }
      const rest = pool.slice(1);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = rest[i];
        rest[i] = rest[j];
        rest[j] = tmp;
      }
      setSlides([pool[0], ...rest]);
      setHeroIndex(0);
    });
    return () => cancelAnimationFrame(frame);
  }, [products]);

  const total = slides.length;

  const goToSlide = useCallback(
    (nextIdx: number, direction: "next" | "prev") => {
      if (total <= 1) return;
      const targetIdx = ((nextIdx % total) + total) % total;
      if (targetIdx === heroIndex) return;

      const currentProduct = slides[heroIndex];
      if (currentProduct) {
        exitKeyRef.current += 1;
        setExitingSlide({
          product: currentProduct,
          direction: direction === "prev" ? "right" : "left",
          key: exitKeyRef.current,
        });
      }

      setEnterDirection(direction);
      setHeroIndex(targetIdx);
      setDragX(0);
    },
    [heroIndex, slides, total]
  );

  useEffect(() => {
    if (!exitingSlide) return;
    const t = setTimeout(() => {
      setExitingSlide(null);
    }, 380);
    return () => clearTimeout(t);
  }, [exitingSlide]);

  // Automatic Tinder swipe-out / swipe-in every 5 seconds
  useEffect(() => {
    if (total <= 1 || isDragging) return;
    const timer = setTimeout(() => {
      goToSlide(heroIndex + 1, "next");
    }, 5000);
    return () => clearTimeout(timer);
  }, [goToSlide, heroIndex, isDragging, total]);

  if (total === 0) {
    return null;
  }

  const currentProduct = slides[heroIndex] ?? slides[0];
  const nextPreviewIndex = (heroIndex + 1) % total;
  const prevPreviewIndex = (heroIndex - 1 + total) % total;
  const peekProduct =
    dragX > 0 ? slides[prevPreviewIndex] : slides[nextPreviewIndex];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
    };
    didSwipeRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    if (Math.abs(dx) > 8) {
      didSwipeRef.current = true;
    }
    setDragX(dx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dt = Math.max(1, Date.now() - pointerStartRef.current.time);
    const velocity = Math.abs(dx) / dt;

    setIsDragging(false);
    pointerStartRef.current = null;

    if (Math.abs(dx) > 65 || (Math.abs(dx) > 28 && velocity > 0.45)) {
      if (dx < 0) {
        goToSlide(heroIndex + 1, "next");
      } else {
        goToSlide(heroIndex - 1, "prev");
      }
    } else {
      setDragX(0);
    }
  };

  const dragProgress = Math.min(1, Math.abs(dragX) / 140);
  const dragRotate = dragX * 0.045;
  const dragTranslateY = Math.abs(dragX) * 0.06;

  const renderSlideCard = (
    item: Product,
    idx: number,
    extraClass = "",
    style?: React.CSSProperties,
    interactive = false
  ) => {
    const discountText = item.discount.startsWith("-")
      ? item.discount
      : `-${item.discount}`;

    return (
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`${idx + 1} of ${total}`}
        style={style}
        onClick={() => {
          if (interactive && !didSwipeRef.current) {
            router.push(`/products/${item.slug}`);
          }
        }}
        className={`absolute inset-0 w-full mt-4 min-h-[540px] md:min-h-[480px] lg:min-h-[520px] md:h-full bg-surface-container-low overflow-hidden select-none md:grid md:grid-cols-12 ${
          interactive ? "cursor-grab active:cursor-grabbing" : ""
        } ${extraClass}`}
      >
        <div className="relative w-full h-[540px] md:h-full md:col-span-7 overflow-hidden bg-surface-container-low">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.thumbnail_url}
            alt={item.name}
            draggable={false}
            className="w-full h-[540px] md:h-full object-cover pointer-events-none"
          />

          <span
            role="status"
            className="absolute top-gutter-lg left-gutter-lg rounded-sm bg-primary text-on-primary px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums"
          >
            {discountText}
          </span>
        </div>

        {interactive && Math.abs(dragX) > 18 && (
          <div
            style={{ opacity: Math.min(1, (Math.abs(dragX) - 18) / 60) }}
            className={`absolute top-gutter-lg right-gutter-lg rounded-full px-gutter-md py-gutter-xs font-label text-label-md border z-20 ${
              dragX < 0
                ? "bg-primary text-on-primary border-on-primary/30"
                : "bg-secondary text-on-secondary border-on-secondary/30"
            }`}
          >
            {dragX < 0 ? "NEXT →" : "← PREV"}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 p-gutter-xl pb-section bg-inverse-surface text-inverse-on-surface flex flex-col gap-gutter-xs md:static md:col-span-5 md:justify-center md:p-10 lg:p-12 md:pb-14 lg:pb-14 md:gap-gutter-md">
          <span className="font-label text-label-sm uppercase tracking-wider text-inverse-primary">
            {item.category} · {formatSizesLabel(item.sizes)}
          </span>
          <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-inverse-on-surface text-balance">
            {item.name}
          </h2>
          <p className="hidden md:block font-body text-body-md text-inverse-on-surface/80 text-pretty line-clamp-3">
            {item.description}
          </p>
          <div className="flex items-baseline gap-gutter-sm mt-gutter-xs">
            <span className="font-headline text-headline-md lg:text-headline-lg text-inverse-on-surface tabular-nums">
              {formatINR(item.price)}
            </span>
            <span className="font-body text-body-md text-inverse-on-surface/80 line-through tabular-nums">
              {formatINR(item.original_price)}
            </span>
          </div>
          <span className="hidden md:inline-flex items-center gap-gutter-xs self-start mt-gutter-sm rounded-full bg-primary text-on-primary px-gutter-lg py-gutter-sm font-label text-label-md">
            <span>View Product</span>
            <span
              className="material-symbols-outlined text-title-sm"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </span>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Featured randomized products"
      aria-roledescription="carousel"
      className="relative w-full md:w-auto min-h-[540px] md:min-h-[480px] lg:min-h-[520px] md:mx-8 md:rounded-xl md:border md:border-outline-variant/60 bg-surface-container-low overflow-hidden touch-pan-y"
    >
      <div
        id="hero-track"
        aria-live="polite"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative w-full min-h-[540px] md:min-h-[480px] lg:min-h-[520px]"
      >
        {/* Underlying Tinder stack card revealed during drag or exit */}
        {(isDragging || exitingSlide) &&
          peekProduct &&
          total > 1 &&
          renderSlideCard(
            isDragging ? peekProduct : currentProduct,
            isDragging
              ? dragX > 0
                ? prevPreviewIndex
                : nextPreviewIndex
              : heroIndex,
            "pointer-events-none z-0",
            isDragging
              ? {
                  transform: `scale(${0.95 + dragProgress * 0.05})`,
                  opacity: 0.65 + dragProgress * 0.35,
                  transition: "none",
                }
              : undefined,
            false
          )}

        {/* Active interactive Tinder card */}
        <React.Fragment key={`${currentProduct.id}-${heroIndex}`}>
          {renderSlideCard(
            currentProduct,
            heroIndex,
            `z-10 ${
              isDragging
                ? ""
                : enterDirection === "next"
                  ? "hero-enter-next"
                  : enterDirection === "prev"
                    ? "hero-enter-prev"
                    : ""
            }`,
            isDragging
              ? {
                  transform: `translate3d(${dragX}px, ${dragTranslateY}px, 0) rotate(${dragRotate}deg)`,
                  transition: "none",
                }
              : {
                  transform: "translate3d(0, 0, 0) rotate(0deg)",
                  transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                },
            true
          )}
        </React.Fragment>

        {/* Exiting card flying out above incoming card */}
        {exitingSlide && (
          <React.Fragment key={`exit-${exitingSlide.key}`}>
            {renderSlideCard(
              exitingSlide.product,
              heroIndex,
              `pointer-events-none z-20 ${
                exitingSlide.direction === "left"
                  ? "hero-exit-left"
                  : "hero-exit-right"
              }`
            )}
          </React.Fragment>
        )}
      </div>

      {/* Left/Right Swipe Controls */}
      <button
        type="button"
        onClick={() => goToSlide(heroIndex - 1, "prev")}
        aria-label="Previous featured product"
        className="absolute left-gutter-md md:left-6 top-1/2 -translate-y-1/2 z-30 w-9 h-9 md:w-11 md:h-11 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant md:shadow-md transition-transform duration-state-change active:scale-90 cursor-pointer"
      >
        <span
          className="material-symbols-outlined text-title-md"
          aria-hidden="true"
        >
          chevron_left
        </span>
      </button>
      <button
        type="button"
        onClick={() => goToSlide(heroIndex + 1, "next")}
        aria-label="Next featured product"
        className="absolute right-gutter-md md:right-6 top-1/2 -translate-y-1/2 z-30 w-9 h-9 md:w-11 md:h-11 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant md:shadow-md transition-transform duration-state-change active:scale-90 cursor-pointer"
      >
        <span
          className="material-symbols-outlined text-title-md"
          aria-hidden="true"
        >
          chevron_right
        </span>
      </button>

      {/* Progress Dots */}
      <div
        role="group"
        aria-label="Hero slide indicators"
        className="absolute bottom-gutter-md inset-x-0 z-30 flex items-center justify-center gap-gutter-xs"
      >
        {slides.map((s, idx) => {
          const isCurrent = idx === heroIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() =>
                goToSlide(idx, idx >= heroIndex ? "next" : "prev")
              }
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={isCurrent ? "true" : "false"}
              className={`h-1.5 rounded-full transition-all duration-hero-slide cursor-pointer ${
                isCurrent
                  ? "w-6 bg-inverse-on-surface"
                  : "w-1.5 bg-inverse-on-surface/50"
              }`}
            />
          );
        })}
      </div>

      {/* 5-second Auto-Swipe Progress Bar */}
      {total > 1 && !isDragging && (
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-inverse-on-surface/15 z-30 pointer-events-none">
          <div
            key={`bar-${heroIndex}`}
            className="h-full w-full bg-secondary-container hero-progress-5s"
          />
        </div>
      )}
    </section>
  );
}
