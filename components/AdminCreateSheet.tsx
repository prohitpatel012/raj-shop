"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  GitBranch,
  ImagePlus,
  Images,
  LayoutGrid,
  Package,
  Palette,
  Ruler,
  X,
} from "lucide-react";
import type {
  CatalogData,
  CategoryItem,
  NamedOption,
  Product,
} from "@/lib/types";

export type CreateEntityType =
  | "product"
  | "category"
  | "subcategory"
  | "brand"
  | "size"
  | "colour";

export type AdminEditTarget =
  | { type: "product"; item: Product }
  | { type: "category"; item: CategoryItem }
  | {
      type: "subcategory" | "brand" | "size" | "colour";
      item: NamedOption;
    };

const CREATE_OPTIONS: {
  type: CreateEntityType;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
}[] = [
  { type: "product", Icon: Package, label: "Product" },
  { type: "category", Icon: LayoutGrid, label: "Category" },
  { type: "subcategory", Icon: GitBranch, label: "Sub Cat." },
  { type: "brand", Icon: BadgeCheck, label: "Brand" },
  { type: "size", Icon: Ruler, label: "Size" },
  { type: "colour", Icon: Palette, label: "Colour" },
];

export function AdminCreateSheet({
  open,
  catalog,
  initialType = "product",
  editTarget = null,
  onClose,
  onSaved,
}: {
  open: boolean;
  catalog: CatalogData;
  initialType?: CreateEntityType;
  editTarget?: AdminEditTarget | null;
  onClose: () => void;
  onSaved: (createdType: CreateEntityType) => Promise<void> | void;
}) {
  const isEditing = Boolean(editTarget);
  const editingProduct =
    editTarget?.type === "product" ? editTarget.item : null;
  const editingCategory =
    editTarget?.type === "category" ? editTarget.item : null;

  const [ctype, setCtype] = useState<CreateEntityType>(
    editTarget ? editTarget.type : initialType
  );

  // Product fields
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [category, setCategory] = useState(
    editingProduct?.category ?? catalog.categories[0]?.name ?? "Mens"
  );
  const [subcategory, setSubcategory] = useState(
    editingProduct?.subcategory ?? catalog.subcategories[0]?.name ?? "Shoes"
  );
  const [brand, setBrand] = useState(
    editingProduct?.brand ?? catalog.brands[0]?.name ?? "Puma"
  );
  const [sizes, setSizes] = useState(
    editingProduct ? editingProduct.sizes.join(", ") : "7, 8, 9"
  );
  const [price, setPrice] = useState(
    editingProduct
      ? String(editingProduct.original_price || editingProduct.price)
      : ""
  );
  const [discount, setDiscount] = useState(
    editingProduct?.discount ?? "10%"
  );
  const [colours, setColours] = useState(
    editingProduct ? editingProduct.colours.join(", ") : "Red, Blue"
  );
  const [description, setDescription] = useState(
    editingProduct?.description ?? ""
  );
  const [thumbnailUrl, setThumbnailUrl] = useState(
    editingProduct?.thumbnail_url ?? ""
  );
  const [imageUrls, setImageUrls] = useState(
    editingProduct ? editingProduct.image_urls.join(", ") : ""
  );
  const [featured, setFeatured] = useState(editingProduct?.featured ?? false);
  const [stockTotal, setStockTotal] = useState(
    editingProduct ? String(editingProduct.stock_total ?? 25) : "25"
  );
  const [soldCount, setSoldCount] = useState(
    editingProduct ? String(editingProduct.sold_count ?? 0) : "0"
  );

  // Single-entity fields
  const [singleValue, setSingleValue] = useState(
    editTarget && editTarget.type !== "product" ? editTarget.item.name : ""
  );
  const [categoryImageUrl, setCategoryImageUrl] = useState(
    editingCategory?.image_url ?? ""
  );

  // Upload & submit states
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const uploadFiles = async (
    files: FileList | null,
    mode: "thumb" | "gallery" | "category"
  ) => {
    if (!files || files.length === 0) return;
    setError(null);
    if (mode === "gallery") {
      setUploadingGallery(true);
    } else {
      setUploadingThumb(true);
    }

    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("files", f));
      formData.append(
        "folder",
        mode === "category"
          ? "/verdant-step/categories"
          : "/verdant-step/products"
      );

      const res = await fetch("/api/imagekit/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        files?: { url: string }[];
        error?: string;
      };

      if (!res.ok || !data.files) {
        setError(data.error ?? "ImageKit upload failed");
        return;
      }

      const urls = data.files.map((f) => f.url);
      if (mode === "thumb" && urls[0]) {
        setThumbnailUrl(urls[0]);
      } else if (mode === "category" && urls[0]) {
        setCategoryImageUrl(urls[0]);
      } else if (mode === "gallery") {
        setImageUrls((prev) => {
          const existing = prev
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          return [...existing, ...urls].join(", ");
        });
      }
    } catch {
      setError("Network error while uploading to ImageKit");
    } finally {
      setUploadingThumb(false);
      setUploadingGallery(false);
    }
  };

  const numericAmount = Math.max(0, Math.round(Number(price) || 0));
  const discountPct = Math.min(
    99,
    Math.max(0, parseFloat(discount.replace(/[^0-9.]/g, "")) || 0)
  );
  const finalAmount =
    numericAmount > 0
      ? discountPct > 0
        ? Math.max(1, Math.round(numericAmount * (1 - discountPct / 100)))
        : numericAmount
      : 0;
  const savedAmount = Math.max(0, numericAmount - finalAmount);

  const resetForm = () => {
    setName("");
    setPrice("");
    setDiscount("10%");
    setDescription("");
    setThumbnailUrl("");
    setImageUrls("");
    setSingleValue("");
    setCategoryImageUrl("");
    setFeatured(false);
    setStockTotal("25");
    setSoldCount("0");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploadingThumb || uploadingGallery) return;
    setSaving(true);
    setError(null);

    try {
      const parsedTotal = Math.max(0, Math.round(Number(stockTotal) || 0));
      const parsedSold = Math.min(
        parsedTotal,
        Math.max(0, Math.round(Number(soldCount) || 0))
      );

      const payload =
        ctype === "product"
          ? {
              ...(editTarget ? { id: editTarget.item.id } : {}),
              type: "product",
              name: name.trim(),
              category,
              subcategory,
              brand,
              sizes,
              originalPrice: numericAmount || 999,
              price: finalAmount || 999,
              discount: `${discountPct}%`,
              colours,
              description: description.trim(),
              thumbnailUrl: thumbnailUrl.trim(),
              imageUrls,
              featured,
              stockTotal: parsedTotal,
              soldCount: parsedSold,
            }
          : {
              ...(editTarget ? { id: editTarget.item.id } : {}),
              type: ctype,
              name: singleValue.trim(),
              imageUrl:
                ctype === "category" ? categoryImageUrl.trim() : undefined,
            };

      const res = await fetch("/api/admin/catalog", {
        method: editTarget ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save item");
        return;
      }

      resetForm();
      await onSaved(ctype);
    } catch {
      setError("Network error while saving item");
    } finally {
      setSaving(false);
    }
  };

  const singleFieldMeta: Record<
    Exclude<CreateEntityType, "product">,
    { label: string; placeholder: string }
  > = {
    category: {
      label: "Category Name",
      placeholder: "e.g. Mens, Womens, Children",
    },
    subcategory: {
      label: "Sub Category Name",
      placeholder: "e.g. Shoes, Cloths",
    },
    brand: {
      label: "Brand Name",
      placeholder: "e.g. Adidas, Puma, One8, Raymond",
    },
    size: { label: "Size Value", placeholder: "e.g. 7, 8, 9, 10" },
    colour: { label: "Colour Name", placeholder: "e.g. Yellow, Red, Blue" },
  };

  const galleryPreviews = imageUrls
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-end md:items-center justify-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Create catalog item"
    >
      <section className="animate-sheet-up w-full max-w-[390px] md:max-w-xl max-h-[92vh] md:max-h-[88vh] overflow-y-auto rounded-t-xl md:rounded-xl bg-surface-container-lowest px-gutter-xl md:px-8 pt-gutter-md pb-section flex flex-col gap-gutter-lg border-t md:border border-outline-variant md:shadow-2xl">
        {/* Drag Handle */}
        <div className="w-10 h-1 rounded-full bg-outline-variant mx-auto shrink-0 md:hidden" />

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-on-surface">
              {isEditing
                ? `Edit ${CREATE_OPTIONS.find((o) => o.type === ctype)?.label ?? "Item"}`
                : "Create New"}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {isEditing
                ? "Update details and save changes to PostgreSQL"
                : "Choose what to add to your store"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEditing ? "Close edit sheet" : "Close create sheet"}
            className="w-9 h-9 rounded-full bg-surface-container-low text-on-surface flex items-center justify-center border border-outline-variant shrink-0 cursor-pointer hover:bg-surface-container"
          >
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>

        {/* All 6 Creation Options Grid (shown when creating new item) */}
        {!isEditing && (
          <div className="grid grid-cols-3 gap-gutter-sm">
            {CREATE_OPTIONS.map((opt) => {
              const active = ctype === opt.type;
              const Icon = opt.Icon;
              return (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => {
                    setCtype(opt.type);
                    setError(null);
                  }}
                  className={`rounded-md border px-gutter-sm py-gutter-sm flex flex-col items-center gap-gutter-xs cursor-pointer transition-colors ${
                    active
                      ? "border-primary bg-surface-variant text-primary"
                      : "border-outline-variant bg-surface-container-lowest text-on-surface"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                  <span className="font-label text-label-sm truncate max-w-full">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <p className="rounded-md bg-error-container text-on-error-container px-gutter-md py-gutter-sm font-body text-body-sm">
            {error}
          </p>
        )}

        {/* Dynamic Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          {ctype === "product" ? (
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Product Name
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sand Suede Court"
                  className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Category
                  </span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-sm font-body text-body-md text-on-surface"
                  >
                    {(catalog.categories.length > 0
                      ? catalog.categories.map((c) => c.name)
                      : ["Mens", "Womens", "Children"]
                    ).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Sub Category
                  </span>
                  <select
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-sm font-body text-body-md text-on-surface"
                  >
                    {(catalog.subcategories.length > 0
                      ? catalog.subcategories.map((s) => s.name)
                      : ["Shoes", "Cloths"]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Brand
                  </span>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-sm font-body text-body-md text-on-surface"
                  >
                    {(catalog.brands.length > 0
                      ? catalog.brands.map((b) => b.name)
                      : ["Adidas", "Puma", "One8", "Raymond"]
                    ).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Sizes
                  </span>
                  <input
                    type="text"
                    value={sizes}
                    onChange={(e) => setSizes(e.target.value)}
                    placeholder="7, 8, 9"
                    className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Amount / MRP (₹)
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="2499"
                    className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Discount (%)
                  </span>
                  <input
                    type="text"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="20%"
                    className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface"
                  />
                </label>
              </div>

              {/* Quick Discount Selector Chips & Live Final Price Preview */}
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {["0%", "10%", "15%", "20%", "25%", "30%", "50%"].map(
                    (preset) => {
                      const activePreset =
                        `${discountPct}%` === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDiscount(preset)}
                          className={`rounded-full px-2.5 py-0.5 font-label text-label-sm border cursor-pointer transition-colors ${
                            activePreset
                              ? "bg-primary text-on-primary border-primary"
                              : "bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container"
                          }`}
                        >
                          {preset === "0%" ? "No Discount" : preset}
                        </button>
                      );
                    }
                  )}
                </div>

                {numericAmount > 0 && (
                  <div className="rounded-md bg-secondary-container/60 border border-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm flex-wrap">
                    <span className="font-label text-label-sm text-on-secondary-container">
                      Selling Price after {discountPct}% off:
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-title text-title-md text-primary tabular-nums">
                        ₹{finalAmount.toLocaleString("en-IN")}
                      </span>
                      {savedAmount > 0 && (
                        <>
                          <span className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                            ₹{numericAmount.toLocaleString("en-IN")}
                          </span>
                          <span className="font-label text-label-sm text-secondary tabular-nums">
                            (-₹{savedAmount.toLocaleString("en-IN")})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Total Stock Qty
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={stockTotal}
                    onChange={(e) => setStockTotal(e.target.value)}
                    placeholder="25"
                    className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Units Sold
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={soldCount}
                    onChange={(e) => setSoldCount(e.target.value)}
                    placeholder="0"
                    className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Colours
                </span>
                <input
                  type="text"
                  value={colours}
                  onChange={(e) => setColours(e.target.value)}
                  placeholder="Red, Blue"
                  className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Description
                </span>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Soft brushed suede with natural gum outsole."
                  className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface"
                />
              </label>

              {/* Thumbnail: ImageKit Picker + URL Input */}
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Thumbnail (ImageKit.io)
                </span>
                <div className="flex items-center gap-gutter-sm">
                  <label className="shrink-0 inline-flex items-center gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface cursor-pointer hover:bg-surface-container active:scale-95 transition-transform duration-state-change">
                    <ImagePlus
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span>{uploadingThumb ? "..." : "Pick"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingThumb}
                      onChange={(e) => void uploadFiles(e.target.files, "thumb")}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="Or paste thumbnail URL"
                    className="flex-1 min-w-0 rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
                  />
                </div>
                {thumbnailUrl && (
                  <div className="flex items-center gap-gutter-sm pt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailUrl}
                      alt="Thumbnail preview"
                      className="w-10 h-10 rounded-sm object-cover border border-outline-variant"
                    />
                    <span className="font-body text-body-sm text-secondary truncate">
                      Uploaded &amp; ready
                    </span>
                  </div>
                )}
              </div>

              {/* Product Images: Multi-ImageKit Picker + URL Input */}
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Product Images (ImageKit.io)
                </span>
                <div className="flex items-center gap-gutter-sm">
                  <label className="shrink-0 inline-flex items-center gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface cursor-pointer hover:bg-surface-container active:scale-95 transition-transform duration-state-change">
                    <Images
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span>{uploadingGallery ? "..." : "Pick"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingGallery}
                      onChange={(e) =>
                        void uploadFiles(e.target.files, "gallery")
                      }
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrls}
                    onChange={(e) => setImageUrls(e.target.value)}
                    placeholder="Or paste image URLs (comma-separated)"
                    className="flex-1 min-w-0 rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
                  />
                </div>
                {galleryPreviews.length > 0 && (
                  <div className="flex items-center gap-gutter-xs flex-wrap pt-1">
                    {galleryPreviews.map((url, idx) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={`${url}-${idx}`}
                        src={url}
                        alt={`Product upload ${idx + 1}`}
                        className="w-10 h-10 rounded-sm object-cover border border-outline-variant"
                      />
                    ))}
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="rounded border-outline-variant text-primary focus:ring-0"
                />
                <span className="font-label text-label-sm text-on-surface">
                  Feature as wide Bento card in storefront
                </span>
              </label>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  {singleFieldMeta[ctype].label}
                </span>
                <input
                  type="text"
                  required
                  value={singleValue}
                  onChange={(e) => setSingleValue(e.target.value)}
                  placeholder={singleFieldMeta[ctype].placeholder}
                  className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                />
              </label>

              {ctype === "category" && (
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Category Avatar (Optional ImageKit.io)
                  </span>
                  <div className="flex items-center gap-gutter-sm">
                    <label className="shrink-0 inline-flex items-center gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface cursor-pointer">
                      <ImagePlus
                        className="w-4 h-4 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span>{uploadingThumb ? "..." : "Pick"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingThumb}
                        onChange={(e) =>
                          void uploadFiles(e.target.files, "category")
                        }
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="url"
                      value={categoryImageUrl}
                      onChange={(e) => setCategoryImageUrl(e.target.value)}
                      placeholder="Or paste image URL"
                      className="flex-1 min-w-0 rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface"
                    />
                  </div>
                  {categoryImageUrl && (
                    <div className="flex items-center gap-gutter-sm pt-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={categoryImageUrl}
                        alt="Category avatar preview"
                        className="w-10 h-10 rounded-full object-cover border border-outline-variant"
                      />
                      <span className="font-body text-body-sm text-secondary truncate">
                        Category avatar ready
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || uploadingThumb || uploadingGallery}
            className="w-full rounded-full bg-primary text-on-primary py-gutter-md font-label text-label-lg hover:bg-primary-container active:scale-95 transition-transform duration-state-change disabled:opacity-60 cursor-pointer"
          >
            <span>
              {saving
                ? isEditing
                  ? "Updating..."
                  : "Saving..."
                : uploadingThumb || uploadingGallery
                  ? "Uploading Image..."
                  : isEditing
                    ? "Update Item"
                    : "Save Item"}
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
