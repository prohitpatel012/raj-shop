"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  PackagePlus,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import type { InventoryLog, Product } from "@/lib/types";

type StockFilter = "all" | "in_stock" | "low" | "out";

function formatINR(val: number): string {
  return "₹" + Number(val).toLocaleString("en-IN");
}

function getRemaining(product: Product): number {
  return Math.max(0, (product.stock_total ?? 0) - (product.sold_count ?? 0));
}

export function AdminInventoryView({
  products,
  logs,
  onInventoryUpdated,
  onToast,
}: {
  products: Product[];
  logs: InventoryLog[];
  onInventoryUpdated: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [busyProductId, setBusyProductId] = useState<number | null>(null);
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [draftTotal, setDraftTotal] = useState("");
  const [draftSold, setDraftSold] = useState("");

  const totals = useMemo(() => {
    let available = 0;
    let sold = 0;
    let remaining = 0;
    let lowCount = 0;
    let outCount = 0;

    for (const p of products) {
      const total = Math.max(0, p.stock_total ?? 0);
      const soldUnits = Math.max(0, p.sold_count ?? 0);
      const rem = Math.max(0, total - soldUnits);
      available += total;
      sold += soldUnits;
      remaining += rem;
      if (rem === 0) outCount += 1;
      else if (rem <= 5) lowCount += 1;
    }

    return { available, sold, remaining, lowCount, outCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const rem = getRemaining(p);
      const matchesFilter =
        stockFilter === "all"
          ? true
          : stockFilter === "out"
            ? rem === 0
            : stockFilter === "low"
              ? rem > 0 && rem <= 5
              : rem > 5;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [products, searchQuery, stockFilter]);

  const mutateInventory = async (
    productId: number,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setBusyProductId(productId);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, ...payload }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onToast(data.error ?? "Unable to update stock");
        return;
      }
      await onInventoryUpdated();
      onToast(successMsg);
    } catch {
      onToast("Network error updating stock");
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Phone-First 3-Column Real-Time Inventory Counters */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/70 p-2.5 sm:p-4 flex flex-col gap-0.5">
          <span className="font-label text-[11px] sm:text-label-sm text-on-surface-variant truncate">
            Total Stock
          </span>
          <span className="font-headline text-title-lg sm:text-headline-md text-on-surface tabular-nums">
            {totals.available}
          </span>
          <span className="font-body text-[10px] sm:text-body-sm text-on-surface-variant truncate">
            {products.length} items
          </span>
        </div>

        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/70 p-2.5 sm:p-4 flex flex-col gap-0.5">
          <span className="font-label text-[11px] sm:text-label-sm text-on-surface-variant truncate">
            Total Sold
          </span>
          <span className="font-headline text-title-lg sm:text-headline-md text-secondary tabular-nums">
            {totals.sold}
          </span>
          <span className="font-body text-[10px] sm:text-body-sm text-secondary truncate">
            Units sold
          </span>
        </div>

        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/70 p-2.5 sm:p-4 flex flex-col gap-0.5">
          <span className="font-label text-[11px] sm:text-label-sm text-on-surface-variant truncate">
            Remaining
          </span>
          <span className="font-headline text-title-lg sm:text-headline-md text-primary tabular-nums">
            {totals.remaining}
          </span>
          <span className="font-body text-[10px] sm:text-body-sm text-error truncate">
            {totals.lowCount + totals.outCount > 0
              ? `${totals.lowCount} low · ${totals.outCount} out`
              : "All healthy"}
          </span>
        </div>
      </div>

      {/* Search + Quick Status Filter Pills */}
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU, name, brand..."
            aria-label="Search inventory products"
            className="w-full rounded-full border border-outline-variant bg-surface-container-lowest pl-9 pr-3 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { key: "all", label: `All (${products.length})` },
              { key: "in_stock", label: "In Stock" },
              { key: "low", label: `Low (${totals.lowCount})` },
              { key: "out", label: `Sold Out (${totals.outCount})` },
            ] as { key: StockFilter; label: string }[]
          ).map((f) => {
            const active = stockFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setStockFilter(f.key)}
                className={`shrink-0 rounded-full px-3 py-1.5 font-label text-label-sm border cursor-pointer transition-colors ${
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-lowest text-on-surface border-outline-variant"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile-First Inventory Cards */}
      {filteredProducts.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant py-6 text-center rounded-md bg-surface-container-lowest border border-outline-variant/60">
          No matching products in this stock view.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredProducts.map((p) => {
            const total = Math.max(0, p.stock_total ?? 0);
            const sold = Math.max(0, p.sold_count ?? 0);
            const remaining = Math.max(0, total - sold);
            const pct = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0;
            const isBusy = busyProductId === p.id;
            const isAdjusting = adjustingId === p.id;

            const statusBadge =
              remaining === 0
                ? {
                    text: "Sold Out",
                    cls: "bg-error-container text-on-error-container",
                    Icon: AlertTriangle,
                  }
                : remaining <= 5
                  ? {
                      text: `Low (${remaining})`,
                      cls: "bg-tertiary-container text-on-tertiary-container",
                      Icon: AlertTriangle,
                    }
                  : {
                      text: "In Stock",
                      cls: "bg-secondary-container text-on-secondary-container",
                      Icon: CheckCircle2,
                    };
            const StatusIcon = statusBadge.Icon;

            return (
              <article
                key={p.id}
                className="rounded-md bg-surface-container-lowest border border-outline-variant/70 p-3 flex flex-col gap-2.5"
              >
                {/* Product Top Row */}
                <div className="flex items-start gap-2.5 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.thumbnail_url}
                    alt={p.name}
                    className="w-12 h-12 rounded-sm object-cover shrink-0 bg-surface-container-low border border-outline-variant/50"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-label text-[11px] text-on-surface-variant truncate">
                        {p.sku} · {p.brand}
                      </span>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-label text-[10px] ${statusBadge.cls}`}
                      >
                        <StatusIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{statusBadge.text}</span>
                      </span>
                    </div>
                    <h3 className="font-title text-title-sm text-on-surface truncate mt-0.5">
                      {p.name}
                    </h3>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {formatINR(p.price)}
                    </span>
                  </div>
                </div>

                {/* 3-Box Available / Sold / Remain Breakdown */}
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-sm bg-surface-container-low px-2 py-1.5">
                    <div className="font-body text-[10px] text-on-surface-variant">
                      Available
                    </div>
                    <div className="font-title text-title-sm text-on-surface tabular-nums">
                      {total}
                    </div>
                  </div>
                  <div className="rounded-sm bg-surface-container-low px-2 py-1.5">
                    <div className="font-body text-[10px] text-on-surface-variant">
                      Sold
                    </div>
                    <div className="font-title text-title-sm text-secondary tabular-nums">
                      {sold}
                    </div>
                  </div>
                  <div className="rounded-sm bg-surface-variant/60 px-2 py-1.5">
                    <div className="font-body text-[10px] text-on-surface-variant">
                      Remain
                    </div>
                    <div
                      className={`font-title text-title-sm tabular-nums ${
                        remaining === 0 ? "text-error" : "text-primary"
                      }`}
                    >
                      {remaining}
                    </div>
                  </div>
                </div>

                {/* Stock Bar */}
                <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      remaining === 0
                        ? "bg-error"
                        : remaining <= 5
                          ? "bg-tertiary"
                          : "bg-secondary"
                    }`}
                  />
                </div>

                {/* Phone Thumb-Friendly Quick Actions */}
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    disabled={isBusy || remaining <= 0}
                    onClick={() =>
                      void mutateInventory(
                        p.id,
                        { action: "sell", quantity: 1 },
                        `Sold 1 × ${p.name}`
                      )
                    }
                    className="col-span-2 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-full bg-primary text-on-primary px-2 py-1.5 font-label text-label-sm hover:bg-primary-container active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>+1 Sold</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      void mutateInventory(
                        p.id,
                        { action: "restock", quantity: 5 },
                        `Added +5 stock to ${p.name}`
                      )
                    }
                    className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-full bg-secondary-container text-on-secondary-container px-2 py-1.5 font-label text-label-sm active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>+5</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isBusy || sold <= 0}
                      title="Undo 1 sold"
                      aria-label={`Undo 1 sold for ${p.name}`}
                      onClick={() =>
                        void mutateInventory(
                          p.id,
                          { action: "undo_sale", quantity: 1 },
                          `Reverted 1 sold for ${p.name}`
                        )
                      }
                      className="flex-1 min-h-[38px] inline-flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-low text-on-surface active:scale-95 disabled:opacity-40 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      title="Adjust exact stock"
                      aria-label={`Set exact stock for ${p.name}`}
                      onClick={() => {
                        if (isAdjusting) {
                          setAdjustingId(null);
                        } else {
                          setAdjustingId(p.id);
                          setDraftTotal(String(total));
                          setDraftSold(String(sold));
                        }
                      }}
                      className={`flex-1 min-h-[38px] inline-flex items-center justify-center rounded-full border cursor-pointer ${
                        isAdjusting
                          ? "border-primary bg-surface-variant text-primary"
                          : "border-outline-variant bg-surface-container-low text-on-surface"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Inline Exact Stock Adjustment Drawer */}
                {isAdjusting && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const nextTotal = Math.max(0, Number(draftTotal) || 0);
                      const nextSold = Math.min(
                        nextTotal,
                        Math.max(0, Number(draftSold) || 0)
                      );
                      void mutateInventory(
                        p.id,
                        {
                          action: "set",
                          stockTotal: nextTotal,
                          soldCount: nextSold,
                        },
                        `Stock saved for ${p.name}`
                      ).then(() => setAdjustingId(null));
                    }}
                    className="pt-2 border-t border-outline-variant/60 grid grid-cols-3 gap-2 items-end"
                  >
                    <label className="flex flex-col gap-0.5">
                      <span className="font-label text-[10px] text-on-surface-variant">
                        Total Qty
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={draftTotal}
                        onChange={(e) => setDraftTotal(e.target.value)}
                        className="w-full rounded-md border border-outline-variant bg-surface px-2 py-1 font-body text-body-sm text-on-surface tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="font-label text-[10px] text-on-surface-variant">
                        Sold Qty
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={draftSold}
                        onChange={(e) => setDraftSold(e.target.value)}
                        className="w-full rounded-md border border-outline-variant bg-surface px-2 py-1 font-body text-body-sm text-on-surface tabular-nums"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="rounded-full bg-primary text-on-primary py-1.5 px-3 font-label text-label-sm cursor-pointer disabled:opacity-50"
                    >
                      Save
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Recent Inventory Activity Feed */}
      <section
        aria-label="Recent stock activity"
        className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-3 sm:p-4 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-sm text-on-surface">
            Recent Inventory Updates
          </h2>
          <span className="font-body text-body-sm text-on-surface-variant">
            {logs.length} logs
          </span>
        </div>

        {logs.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            Tap +1 Sold or +5 Restock above to log live shopkeeper stock movements.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-outline-variant/40">
            {logs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="py-2 flex items-center justify-between gap-2 text-body-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`shrink-0 rounded-sm px-1.5 py-0.5 font-label text-[10px] uppercase ${
                      log.action_type === "sale"
                        ? "bg-primary text-on-primary"
                        : log.action_type === "restock"
                          ? "bg-secondary-container text-on-secondary-container"
                          : "bg-surface-container text-on-surface"
                    }`}
                  >
                    {log.action_type}
                  </span>
                  <span className="font-title text-body-sm text-on-surface truncate">
                    {log.product_name ?? `Product #${log.product_id}`}
                  </span>
                </div>
                <div className="shrink-0 flex items-center gap-2 text-on-surface-variant tabular-nums">
                  <span className="font-label text-label-sm text-on-surface">
                    {log.action_type === "sale"
                      ? `-${log.quantity}`
                      : log.action_type === "restock"
                        ? `+${log.quantity}`
                        : `${log.quantity}`}
                  </span>
                  <span className="hidden sm:inline text-[11px]">
                    {log.note}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
