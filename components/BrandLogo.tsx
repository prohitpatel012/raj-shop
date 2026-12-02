import React from "react";

export function BrandLogo({ size = "md" }: { size?: "md" | "sm" }) {
  const circleClass =
    size === "sm"
      ? "inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-on-primary"
      : "inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary";
  const svgSize = size === "sm" ? 14 : 18;

  return (
    <span className={circleClass}>
      <svg
        width={svgSize}
        height={svgSize}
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
        {size === "md" && (
          <path
            d="M4 16.5C8 14.5 12.5 11.5 16.5 7.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </svg>
    </span>
  );
}
