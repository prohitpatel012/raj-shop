"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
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
  const [slides, setSlides] = useState<Product[]>(() => products.slice(0, 8));
  const [heroIndex, setHeroIndex] = useState(0);
  const [exitingSlide, setExitingSlide] = useState<{
    product: Product;
    direction: "left" | "right";
    key: number;
  } | null>(null);
  const [enterDirection, setEnterDirection] = useState<"next" | "prev" | null>(
    null
  );

  // Real-time Tinder drag, hover/click full-width 3D expand, & 3D pointer tilt
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPinnedFull, setIsPinnedFull] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; active: boolean }>({
    rx: 0,
    ry: 0,
    active: false,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const didSwipeRef = useRef(false);
  const exitKeyRef = useRef(0);

  const isExpanded = isHovered || isPinnedFull;

  // Shuffle slides gently on mount without hydration mismatch
  useEffect(() => {
    const pool = products.slice(0, 8);
    const frame = requestAnimationFrame(() => {
      if (pool.length <= 1) {
        setSlides(pool);
        setHeroIndex(0);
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
    if ((e.target as HTMLElement).closest("button, a")) return;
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
    if (isDragging && pointerStartRef.current) {
      const dx = e.clientX - pointerStartRef.current.x;
      if (Math.abs(dx) > 8) {
        didSwipeRef.current = true;
      }
      setDragX(dx);
      return;
    }

    if (e.pointerType !== "touch" && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width && rect.height) {
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        setTilt({
          rx: (0.5 - py) * 7,
          ry: (px - 0.5) * 9,
          active: true,
        });
      }
    }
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
      if (!didSwipeRef.current) {
        setIsPinnedFull((prev) => !prev);
      }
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
    const discountNum = parseFloat(item.discount) || 0;
    const discountText = item.discount.startsWith("-")
      ? item.discount
      : `-${item.discount}`;

    return (
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`${idx + 1} of ${total}`}
        style={style}
        className={`preserve-3d absolute inset-0 w-full h-full bg-surface-container-low overflow-hidden select-none md:grid md:grid-cols-12 transition-all duration-500 ${
          interactive ? "cursor-grab active:cursor-grabbing" : ""
        } ${extraClass}`}
      >
        <div
          className={`depth-layer-1 relative w-full h-full overflow-hidden bg-surface-container-low transition-all duration-500 ${
            isExpanded ? "md:col-span-12" : "md:col-span-7"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.thumbnail_url}
            alt={item.name}
            draggable={false}
            className={`w-full h-full object-cover pointer-events-none transition-transform duration-700 ease-out ${
              isExpanded ? "scale-105" : "scale-100"
            }`}
          />

          {discountNum > 0 && (
            <span
              role="status"
              className="absolute top-gutter-md left-3 sm:left-6 lg:left-8 rounded-sm bg-primary text-on-primary px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums shadow-md pointer-events-none"
            >
              {discountText}
            </span>
          )}
        </div>

        {interactive && Math.abs(dragX) > 18 && (
          <div
            style={{ opacity: Math.min(1, (Math.abs(dragX) - 18) / 60) }}
            className={`absolute top-gutter-md right-3 sm:right-8 rounded-full px-gutter-md py-gutter-xs font-label text-label-md border z-20 ${
              dragX < 0
                ? "bg-primary text-on-primary border-on-primary/30"
                : "bg-secondary text-on-secondary border-on-secondary/30"
            }`}
          >
            {dragX < 0 ? "NEXT →" : "← PREV"}
          </div>
        )}

        <div
          className={`depth-layer-2 bg-inverse-surface/90 backdrop-blur-md text-inverse-on-surface flex flex-col gap-1 sm:gap-gutter-xs transition-all duration-500 ${
            isExpanded
              ? "absolute inset-x-0 bottom-0 p-4 pb-10 md:inset-x-8 md:bottom-8 md:max-w-lg md:rounded-xl md:border md:border-inverse-on-surface/15 md:shadow-2xl md:p-7"
              : "absolute inset-x-0 bottom-0 p-4 pb-10 md:static md:col-span-5 md:justify-center md:p-10 lg:p-12 md:pb-14 lg:pb-14 md:gap-gutter-md"
          }`}
        >
          <span className="font-label text-label-sm uppercase tracking-wider text-inverse-primary truncate">
            {item.category} · {formatSizesLabel(item.sizes)}
          </span>
          <h2 className="font-display text-headline-md sm:text-display-lg-mobile lg:text-display-lg text-inverse-on-surface text-balance">
            {item.name}
          </h2>
          <p className="hidden md:block font-body text-body-md text-inverse-on-surface/85 text-pretty line-clamp-2">
            {item.description}
          </p>
          <div className="flex items-center justify-between gap-gutter-sm flex-wrap mt-1">
            <div className="flex items-baseline gap-gutter-sm">
              <span className="font-headline text-title-lg sm:text-headline-md lg:text-headline-lg text-inverse-on-surface tabular-nums">
                {formatINR(item.price)}
              </span>
              {item.original_price > item.price && (
                <span className="font-body text-body-sm sm:text-body-md text-inverse-on-surface/80 line-through tabular-nums">
                  {formatINR(item.original_price)}
                </span>
              )}
            </div>

            <Link
              href={`/products/${item.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-gutter-md py-1.5 sm:px-gutter-lg sm:py-gutter-sm font-label text-label-sm sm:text-label-md shadow-md hover:bg-primary-container transition-transform active:scale-95"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Featured randomized products"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setTilt({ rx: 0, ry: 0, active: false });
      }}
      className={`perspective-stage relative w-full bg-surface-container-low overflow-hidden touch-pan-y border-y border-outline-variant/50 transition-all duration-500 ${
        isExpanded
          ? "min-h-[460px] sm:min-h-[540px] md:min-h-[580px] lg:min-h-[620px] shadow-2xl"
          : "min-h-[420px] sm:min-h-[500px] md:min-h-[480px] lg:min-h-[540px]"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full bg-primary/25 blur-3xl transition-colors duration-1000 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-12 w-80 h-80 rounded-full bg-secondary-container/60 blur-3xl transition-colors duration-1000 z-0"
      />

      <div
        ref={stageRef}
        id="hero-track"
        aria-live="polite"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`preserve-3d relative w-full transition-all duration-500 ${
          isExpanded
            ? "min-h-[460px] sm:min-h-[540px] md:min-h-[580px] lg:min-h-[620px]"
            : "min-h-[420px] sm:min-h-[500px] md:min-h-[480px] lg:min-h-[540px]"
        }`}
      >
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
            "pointer-events-none z-0 depth-layer-back",
            isDragging
              ? {
                  transform: `translateZ(${-36 + dragProgress * 36}px) scale(${0.94 + dragProgress * 0.06})`,
                  opacity: 0.65 + dragProgress * 0.35,
                  transition: "none",
                }
              : undefined,
            false
          )}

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
                  transform: `translate3d(${dragX}px, ${dragTranslateY}px, 16px) rotate(${dragRotate}deg)`,
                  transition: "none",
                }
              : isExpanded && tilt.active
                ? {
                    transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(24px) scale(1.015)`,
                    transition: "transform 120ms ease-out",
                  }
                : tilt.active
                  ? {
                      transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(10px)`,
                      transition: "transform 120ms ease-out",
                    }
                  : {
                      transform: isPinnedFull
                        ? "translateZ(20px) scale(1.01)"
                        : "translate3d(0, 0, 0) rotate(0deg)",
                      transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                    },
            true
          )}
        </React.Fragment>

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
        className="absolute left-2.5 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-8 h-8 md:w-11 md:h-11 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm text-on-surface flex items-center justify-center border border-outline-variant md:shadow-md transition-transform duration-state-change active:scale-90 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => goToSlide(heroIndex + 1, "next")}
        aria-label="Next featured product"
        className="absolute right-2.5 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-8 h-8 md:w-11 md:h-11 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm text-on-surface flex items-center justify-center border border-outline-variant md:shadow-md transition-transform duration-state-change active:scale-90 cursor-pointer"
      >
        <ChevronRight className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
      </button>

      {/* Progress Dots */}
      <div
        role="group"
        aria-label="Hero slide indicators"
        className="absolute bottom-3 inset-x-0 z-30 flex items-center justify-center gap-gutter-xs"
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
