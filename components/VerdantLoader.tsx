import React from "react";

export function VerdantLoader({
  label = "Loading Verdant Step...",
  sublabel = "Curating shoes & apparel",
  variant = "full",
}: {
  label?: string;
  sublabel?: string;
  variant?: "full" | "inline";
}) {
  if (variant === "inline") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-center gap-gutter-sm py-gutter-md"
      >
        <span className="relative flex h-6 w-6 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-verdant-orbit" />
          <span className="h-2 w-2 rounded-full bg-secondary animate-verdant-pulse" />
        </span>
        <span className="font-label text-label-md text-on-surface-variant">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen w-full max-w-[390px] md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto bg-surface flex flex-col items-center justify-center px-page-margin md:px-8 gap-gutter-xl"
    >
      {/* Branded Orbit + Leaf Emblem */}
      <div className="relative flex items-center justify-center w-20 h-20">
        <div className="absolute inset-0 rounded-full border-[3px] border-surface-variant border-t-primary border-r-secondary animate-verdant-orbit" />
        <div className="w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm animate-verdant-pulse">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 15.5C4 11.5 8.5 6 19 5C18.5 13 13.5 18 7.5 18C5.5 18 4 17 4 15.5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M4 16.5C8 14.5 12.5 11.5 16.5 7.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* Text & Subtle Shimmer Cards */}
      <div className="flex flex-col items-center gap-gutter-xs text-center">
        <span className="font-headline text-title-lg text-on-surface tracking-tight">
          {label}
        </span>
        <span className="font-body text-body-sm text-on-surface-variant">
          {sublabel}
        </span>
      </div>

      {/* Subtle Bento Preview Shimmer */}
      <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-gutter-md opacity-70">
        <div className="col-span-2 h-28 md:h-40 rounded-md bg-surface-container-low border border-outline-variant/40 animate-pulse" />
        <div className="h-32 md:h-40 rounded-md bg-surface-container-low border border-outline-variant/40 animate-pulse" />
        <div className="h-32 md:h-40 rounded-md bg-surface-container-low border border-outline-variant/40 animate-pulse" />
      </div>
    </div>
  );
}
