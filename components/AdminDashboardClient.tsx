"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";
import type { CatalogData, DbUser, ShopkeeperMessage } from "@/lib/types";
import { StoreHeader } from "./StoreHeader";
import {
  AdminCreateSheet,
  type AdminEditTarget,
  type CreateEntityType,
} from "./AdminCreateSheet";

type AdminTab =
  | "products"
  | "categories"
  | "subcategories"
  | "brands"
  | "sizes"
  | "colours"
  | "chats";

function formatINR(val: number): string {
  return "₹" + Number(val).toLocaleString("en-IN");
}

export function AdminDashboardClient({
  initialAuthStatus,
  initialUser,
  initialCatalog,
  initialMessages,
}: {
  initialAuthStatus: "authenticated" | "unauthenticated" | "forbidden";
  initialUser: DbUser | null;
  initialCatalog: CatalogData | null;
  initialMessages: ShopkeeperMessage[];
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const [authStatus, setAuthStatus] = useState(initialAuthStatus);
  const [dbUser, setDbUser] = useState<DbUser | null>(initialUser);
  const [catalog, setCatalog] = useState<CatalogData>(
    initialCatalog ?? {
      products: [],
      categories: [],
      subcategories: [],
      brands: [],
      sizes: [],
      colours: [],
    }
  );
  const [messages, setMessages] = useState<ShopkeeperMessage[]>(initialMessages);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminEditTarget | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const summaryRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 1800);
  };

  const reloadAdminData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/catalog");
      if (res.status === 401) {
        setAuthStatus("unauthenticated");
        return;
      }
      if (res.status === 403) {
        const body = (await res.json()) as { user?: DbUser | null };
        setDbUser(body.user ?? null);
        setAuthStatus("forbidden");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        user: DbUser;
        catalog: CatalogData;
        messages: ShopkeeperMessage[];
      };
      setDbUser(data.user);
      setCatalog(data.catalog);
      setMessages(data.messages ?? []);
      setAuthStatus("authenticated");
    } catch {
      // Ignore silent refresh error
    }
  }, []);

  // Re-verify automatically when Clerk sign-in state changes on client
  useEffect(() => {
    if (!isLoaded || !isSignedIn || authStatus === "authenticated") return;
    let cancelled = false;
    fetch("/api/admin/catalog")
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setAuthStatus("unauthenticated");
          return;
        }
        if (res.status === 403) {
          const body = (await res.json()) as { user?: DbUser | null };
          setDbUser(body.user ?? null);
          setAuthStatus("forbidden");
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          user: DbUser;
          catalog: CatalogData;
          messages: ShopkeeperMessage[];
        };
        setDbUser(data.user);
        setCatalog(data.catalog);
        setMessages(data.messages ?? []);
        setAuthStatus("authenticated");
      })
      .catch(() => {
        // Ignore silent fetch error
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, authStatus]);

  const effectiveAuthStatus =
    isLoaded && !isSignedIn ? "unauthenticated" : authStatus;

  const handleDelete = async (
    type: AdminTab,
    id: number,
    label?: string
  ) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete ${label ?? "this item"}?`)
    ) {
      return;
    }
    try {
      const res = await fetch(
        `/api/admin/catalog?type=${encodeURIComponent(type)}&id=${id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        showToast("Unable to delete item");
        return;
      }
      await reloadAdminData();
      showToast("Removed from catalog");
    } catch {
      showToast("Delete failed");
    }
  };

  const handleSendReply = async (msg: ShopkeeperMessage) => {
    const draft = (replyDrafts[msg.clerk_id] ?? "").trim();
    if (!draft) return;
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "reply",
          clerkId: msg.clerk_id,
          productId: msg.product_id,
          productTitle: msg.product_title,
          message: draft,
        }),
      });
      if (res.ok) {
        setReplyDrafts((prev) => ({ ...prev, [msg.clerk_id]: "" }));
        await reloadAdminData();
        showToast("Reply sent");
      }
    } catch {
      showToast("Failed to send reply");
    }
  };

  if (effectiveAuthStatus === "unauthenticated") {
    return (
      <div className="min-h-screen w-full max-w-[390px] md:max-w-3xl lg:max-w-6xl mx-auto bg-surface flex flex-col relative">
        <StoreHeader isAdminPage />
        <main className="flex-1 px-page-margin md:px-8 py-section flex flex-col items-center justify-center gap-gutter-lg text-center">
          <div className="w-full max-w-md rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <h1 className="font-headline text-headline-md text-on-surface">
              Admin Sign In
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Sign in with Clerk to access the Verdant Step Admin Dashboard.
              Access is verified against your role in PostgreSQL.
            </p>
            <SignInButton mode="modal">
              <button
                type="button"
                className="w-full rounded-full bg-primary text-on-primary py-gutter-md font-label text-label-lg hover:bg-primary-container active:scale-95 transition-transform duration-state-change cursor-pointer"
              >
                Sign In to Admin
              </button>
            </SignInButton>
            <Link
              href="/"
              className="font-label text-label-md text-primary hover:underline"
            >
              Back to Storefront
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (effectiveAuthStatus === "forbidden") {
    return (
      <div className="min-h-screen w-full max-w-[390px] md:max-w-3xl lg:max-w-6xl mx-auto bg-surface flex flex-col relative">
        <StoreHeader isAdminPage />
        <main className="flex-1 px-page-margin md:px-8 py-section flex flex-col items-center justify-center gap-gutter-lg text-center">
          <div className="w-full max-w-md rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <span className="inline-flex self-center rounded-full bg-error-container text-on-error-container px-gutter-md py-gutter-xs font-label text-label-sm">
              Admin Access Only
            </span>
            <h1 className="font-headline text-headline-md text-on-surface">
              Customer Account
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Signed in as{" "}
              <strong className="text-on-surface">
                {dbUser?.email ?? "Customer"}
              </strong>{" "}
              with role{" "}
              <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-body-sm">
                {dbUser?.role ?? "customer"}
              </code>{" "}
              in PostgreSQL. Only users with{" "}
              <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-body-sm">
                admin
              </code>{" "}
              role can manage the store.
            </p>
            <Link
              href="/"
              className="w-full rounded-full bg-primary text-on-primary py-gutter-md font-label text-label-lg hover:bg-primary-container transition-colors text-center"
            >
              Return to Shop
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const tabs: { key: AdminTab; label: string }[] = [
    { key: "products", label: "Products" },
    { key: "categories", label: "Category" },
    { key: "subcategories", label: "Sub Category" },
    { key: "brands", label: "Brand" },
    { key: "sizes", label: "Size" },
    { key: "colours", label: "Colour" },
    { key: "chats", label: `Chats (${messages.length})` },
  ];

  const simpleTabMap: Record<
    Exclude<AdminTab, "products" | "chats">,
    { id: number; name: string }[]
  > = {
    categories: catalog.categories.map((c) => ({ id: c.id, name: c.name })),
    subcategories: catalog.subcategories,
    brands: catalog.brands,
    sizes: catalog.sizes,
    colours: catalog.colours,
  };

  const tabToCreateMap: Record<AdminTab, CreateEntityType> = {
    products: "product",
    categories: "category",
    subcategories: "subcategory",
    brands: "brand",
    sizes: "size",
    colours: "colour",
    chats: "product",
  };

  return (
    <div className="min-h-screen w-full max-w-[390px] md:max-w-3xl lg:max-w-6xl mx-auto bg-surface flex flex-col relative pb-20 md:pb-12">
      <StoreHeader isAdminPage />

      <main className="flex-1 flex flex-col gap-section px-page-margin md:px-8 py-gutter-lg">
        {/* Summary Section */}
        <section
          ref={summaryRef}
          id="summary-section"
          aria-label="Inventory summary"
          className="flex flex-col gap-gutter-md"
        >
          <div className="flex items-baseline justify-between">
            <h1 className="font-headline text-headline-md md:text-headline-lg text-on-surface">
              Summary
            </h1>
            <div className="flex items-center gap-gutter-md">
              <span className="font-body text-body-sm text-on-surface-variant">
                Live store catalog
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditTarget(null);
                  setCreateOpen(true);
                }}
                className="hidden md:inline-flex items-center justify-center gap-gutter-xs rounded-full bg-primary text-on-primary py-gutter-xs px-gutter-lg font-label text-label-md transition-transform duration-state-change hover:bg-primary-container active:scale-95 cursor-pointer"
              >
                <span
                  className="material-symbols-outlined text-title-sm"
                  aria-hidden="true"
                >
                  add
                </span>
                <span>Create New</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-6 gap-gutter-sm md:gap-gutter-md">
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-on-surface-variant">
                Products
              </span>
              <span className="font-headline text-headline-md text-primary tabular-nums">
                {catalog.products.length}
              </span>
            </div>
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-on-surface-variant">
                Categories
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {catalog.categories.length}
              </span>
            </div>
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-on-surface-variant">
                Sub Cat.
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {catalog.subcategories.length}
              </span>
            </div>
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-on-surface-variant">
                Brands
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {catalog.brands.length}
              </span>
            </div>
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-on-surface-variant">
                Sizes
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {catalog.sizes.length}
              </span>
            </div>
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-body text-body-sm text-on-surface-variant">
                Colours
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {catalog.colours.length}
              </span>
            </div>
          </div>
        </section>

        {/* Catalog Entity Tabs & List */}
        <section
          aria-label="Manage catalog"
          className="flex flex-col gap-gutter-md"
        >
          <div
            className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar pb-gutter-xs"
            role="tablist"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={`shrink-0 rounded-full px-gutter-md py-gutter-xs font-label text-label-md cursor-pointer ${
                    isActive
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-gutter-md">
            {activeTab === "products" ? (
              <div className="flex flex-col gap-gutter-md md:grid md:grid-cols-2 lg:grid-cols-3">
                {catalog.products.map((p) => {
                  const discountText = p.discount.startsWith("-")
                    ? p.discount
                    : `-${p.discount}`;
                  return (
                    <article
                      key={p.id}
                      className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex gap-gutter-md"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.thumbnail_url}
                        alt={p.name}
                        className="w-20 h-24 rounded-sm object-cover shrink-0 bg-surface-container-low"
                      />
                      <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-label text-label-sm text-on-surface-variant truncate">
                            {p.sku} · {p.brand}
                          </span>
                          <div className="flex items-center gap-gutter-xs shrink-0">
                            <span className="rounded-sm bg-primary text-on-primary px-gutter-xs py-gutter-xs font-label text-label-sm tabular-nums">
                              {discountText}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditTarget({ type: "product", item: p });
                                setCreateOpen(true);
                              }}
                              aria-label={`Edit ${p.name}`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary cursor-pointer"
                            >
                              <span
                                className="material-symbols-outlined text-title-sm"
                                aria-hidden="true"
                              >
                                edit
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDelete("products", p.id, p.name)
                              }
                              aria-label={`Delete ${p.name}`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:bg-error-container hover:text-error cursor-pointer"
                            >
                              <span
                                className="material-symbols-outlined text-title-sm"
                                aria-hidden="true"
                              >
                                delete
                              </span>
                            </button>
                          </div>
                        </div>
                        <h3 className="font-title text-title-sm text-on-surface">
                          {p.name}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {p.category} · {p.subcategory} · Sizes:{" "}
                          {p.sizes.join(", ")}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Colours: {p.colours.join(", ")}
                        </p>
                        <div className="flex items-center justify-between pt-gutter-xs">
                          <span className="font-title text-title-sm text-on-surface tabular-nums">
                            {formatINR(p.price)}
                          </span>
                          <span className="font-body text-body-sm text-secondary">
                            {p.image_urls.length} images
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : activeTab === "chats" ? (
              messages.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant py-gutter-md">
                  No shopkeeper inquiries yet.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-md md:grid md:grid-cols-2">
                  {messages.map((m) => (
                    <article
                      key={m.id}
                      className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className="font-title text-title-sm text-on-surface">
                          {m.customer_name ?? m.customer_email ?? m.clerk_id}
                        </span>
                        <div className="flex items-center gap-gutter-xs">
                          <span className="rounded-sm bg-secondary-container text-on-secondary-container px-gutter-xs py-0.5 font-label text-label-sm">
                            {m.sender_role}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDelete("chats", m.id, "inquiry")
                            }
                            aria-label="Delete inquiry"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:bg-error-container hover:text-error cursor-pointer"
                          >
                            <span
                              className="material-symbols-outlined text-title-sm"
                              aria-hidden="true"
                            >
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                      {m.product_title && (
                        <span className="font-label text-label-sm text-primary">
                          {m.product_title}
                          {m.selected_size ? ` · ${m.selected_size}` : ""}
                        </span>
                      )}
                      <p className="font-body text-body-md text-on-surface">
                        {m.message}
                      </p>
                      {m.sender_role === "customer" && (
                        <div className="flex items-center gap-gutter-xs pt-gutter-xs">
                          <input
                            type="text"
                            value={replyDrafts[m.clerk_id] ?? ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [m.clerk_id]: e.target.value,
                              }))
                            }
                            placeholder="Reply as shopkeeper..."
                            className="flex-1 min-w-0 rounded-md border border-outline-variant bg-surface px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSendReply(m)}
                            className="rounded-full bg-primary text-on-primary px-gutter-md py-gutter-xs font-label text-label-sm cursor-pointer"
                          >
                            Reply
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )
            ) : activeTab === "categories" ? (
              <div className="flex flex-col gap-gutter-sm md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-gutter-md">
                {catalog.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-md bg-surface-container-lowest border border-outline-variant/60 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      {cat.image_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-outline-variant bg-surface-container-low"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-surface-variant text-primary inline-flex items-center justify-center font-headline text-title-sm shrink-0">
                          {cat.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-on-surface truncate">
                          {cat.name}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant truncate">
                          /{cat.slug}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditTarget({ type: "category", item: cat });
                          setCreateOpen(true);
                        }}
                        aria-label={`Edit ${cat.name}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-primary cursor-pointer"
                      >
                        <span
                          className="material-symbols-outlined text-title-sm"
                          aria-hidden="true"
                        >
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDelete("categories", cat.id, cat.name)
                        }
                        aria-label={`Delete ${cat.name}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-error-container hover:text-error cursor-pointer"
                      >
                        <span
                          className="material-symbols-outlined text-title-sm"
                          aria-hidden="true"
                        >
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-gutter-sm">
                {simpleTabMap[activeTab].map((item) => {
                  const singularTypeMap: Record<
                    Exclude<AdminTab, "products" | "categories" | "chats">,
                    "subcategory" | "brand" | "size" | "colour"
                  > = {
                    subcategories: "subcategory",
                    brands: "brand",
                    sizes: "size",
                    colours: "colour",
                  };
                  const singularType = singularTypeMap[activeTab];
                  return (
                    <div
                      key={item.id}
                      className="inline-flex items-center gap-gutter-sm rounded-full bg-surface-container-lowest border border-outline-variant px-gutter-md py-gutter-sm"
                    >
                      <span className="font-label text-label-md text-on-surface">
                        {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditTarget({ type: singularType, item });
                          setCreateOpen(true);
                        }}
                        aria-label={`Edit ${item.name}`}
                        className="text-on-surface-variant hover:text-primary cursor-pointer inline-flex items-center"
                      >
                        <span
                          className="material-symbols-outlined text-title-sm"
                          aria-hidden="true"
                        >
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDelete(activeTab, item.id, item.name)
                        }
                        aria-label={`Delete ${item.name}`}
                        className="text-on-surface-variant hover:text-error cursor-pointer inline-flex items-center"
                      >
                        <span
                          className="material-symbols-outlined text-title-sm"
                          aria-hidden="true"
                        >
                          delete
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Sticky Admin Bar on Phone: Summary + Create (+) */}
      <nav
        aria-label="Admin actions"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 max-w-[390px] mx-auto bg-surface border-t border-outline-variant px-page-margin py-gutter-sm flex items-center justify-between gap-gutter-md"
      >
        <button
          type="button"
          onClick={() =>
            summaryRef.current?.scrollIntoView({ behavior: "smooth" })
          }
          className="flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-full bg-surface-container text-on-surface py-gutter-sm px-gutter-md font-label text-label-lg transition-transform duration-state-change active:scale-95 cursor-pointer"
        >
          <span
            className="material-symbols-outlined text-title-md"
            aria-hidden="true"
          >
            analytics
          </span>
          <span>Summary</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setEditTarget(null);
            setCreateOpen(true);
          }}
          className="flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-full bg-primary text-on-primary py-gutter-sm px-gutter-md font-label text-label-lg transition-transform duration-state-change hover:bg-primary-container active:scale-95 cursor-pointer"
        >
          <span
            className="material-symbols-outlined text-title-md"
            aria-hidden="true"
          >
            add
          </span>
          <span>Create</span>
        </button>
      </nav>

      {/* Animated Bottom-to-Top Create / Edit Sheet */}
      <AdminCreateSheet
        key={
          createOpen
            ? editTarget
              ? `edit-${editTarget.type}-${editTarget.item.id}`
              : `create-${activeTab}`
            : "closed"
        }
        open={createOpen}
        catalog={catalog}
        initialType={tabToCreateMap[activeTab]}
        editTarget={editTarget}
        onClose={() => {
          setCreateOpen(false);
          setEditTarget(null);
        }}
        onSaved={async (savedType) => {
          const wasEditing = Boolean(editTarget);
          setCreateOpen(false);
          setEditTarget(null);
          const tabMap: Record<CreateEntityType, AdminTab> = {
            product: "products",
            category: "categories",
            subcategory: "subcategories",
            brand: "brands",
            size: "sizes",
            colour: "colours",
          };
          setActiveTab(tabMap[savedType]);
          await reloadAdminData();
          showToast(wasEditing ? "Updated in catalog" : "Saved to catalog");
        }}
      />

      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 rounded-full bg-inverse-surface text-inverse-on-surface px-gutter-lg py-gutter-sm font-label text-label-md whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
