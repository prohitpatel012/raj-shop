"use client";

import React, { useRef, useState } from "react";

export function Tilt3DCard({
  children,
  className = "",
  style,
  maxTilt = 7,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  maxTilt?: number;
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState<{
    rx: number;
    ry: number;
    gx: number;
    gy: number;
    active: boolean;
  }>({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = (0.5 - py) * 2 * maxTilt;

    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      style={{
        ...style,
        transform: tilt.active
          ? `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-4px) scale(1.01)`
          : "perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)",
        transition: tilt.active
          ? "transform 90ms ease-out, box-shadow 200ms ease"
          : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease",
        transformStyle: "preserve-3d",
      }}
      className={`relative ${className}`}
    >
      {/* Subtle dynamic 3D specular light sheen */}
      <div
        aria-hidden="true"
        style={{
          opacity: tilt.active ? 0.45 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.42), transparent 62%)`,
          transition: "opacity 220ms ease",
        }}
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
      />
      {children}
    </article>
  );
}
