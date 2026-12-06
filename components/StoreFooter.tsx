"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function StoreFooter({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const categories = [
    { label: "Mens", value: "mens" },
    { label: "Womens", value: "womens" },
    { label: "Children", value: "children" },
    { label: "All Products", value: "all" },
  ];

  return (
    <footer className="w-full bg-surface-container-low border-t border-outline-variant px-3 sm:px-6 lg:px-8 py-gutter-xl flex flex-col gap-gutter-lg transition-colors duration-500">
      <div className="flex flex-col gap-gutter-lg md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between md:justify-start gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            {/* <BrandLogo size="sm" /> */}
            <span className="font-headline text-title-sm text-on-surface">
              RAJ SHOP
            </span>
          </div>
          <span className="font-body text-body-sm text-on-surface-variant">
            Lighter steps daily.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-lg md:gap-gutter-xl">
          {categories.map((cat) =>
            onSelectCategory ? (
              <button
                key={cat.value}
                type="button"
                onClick={() => onSelectCategory(cat.value)}
                className="font-label text-label-md text-on-surface-variant hover:text-primary cursor-pointer"
              >
                {cat.label}
              </button>
            ) : (
              <Link
                key={cat.value}
                href={cat.value === "all" ? "/" : `/?category=${cat.value}`}
                className="font-label text-label-md text-on-surface-variant hover:text-primary"
              >
                {cat.label}
              </Link>
            )
          )}
        </div>
      </div>

      <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
        {/* <span className="font-body text-body-sm text-on-surface-variant">
          Free 30-day returns
        </span> */}
        <span className="font-body text-body-sm text-on-surface-variant">
          © 2026 RAJ SHOP
        </span>
      </div>
    </footer>
  );
}
