"use client";

import React, { useEffect, useState } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import type { Product, ShopkeeperMessage } from "@/lib/types";
import {
  buildShopkeeperWhatsAppMessage,
  buildShopkeeperWhatsAppUrl,
} from "@/lib/whatsapp";
import { useDbUser } from "./AuthUserSync";
import { VerdantLoader } from "./VerdantLoader";

function formatINR(val: number): string {
  return "₹" + Number(val).toLocaleString("en-IN");
}

function ShopkeeperChatInner({
  product,
  selectedSize,
  onClose,
  onSent,
}: {
  product: Product;
  selectedSize?: string;
  onClose: () => void;
  onSent: (msg: string) => void;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const { dbUser, refreshDbUser } = useDbUser();

  const [messages, setMessages] = useState<ShopkeeperMessage[]>([]);
  const [text, setText] = useState(() =>
    buildShopkeeperWhatsAppMessage(
      product,
      selectedSize,
      typeof window !== "undefined" ? window.location.origin : undefined
    )
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;
    void refreshDbUser();
    fetch(`/api/chat?productId=${product.id}`)
      .then((res) => (res.ok ? res.json() : { messages: [] }))
      .then((data: { messages?: ShopkeeperMessage[] }) => {
        if (!cancelled) {
          setMessages(data.messages ?? []);
        }
      })
      .catch(() => {
        // Ignore silent fetch errors
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, product.id, refreshDbUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    const trimmed = text.trim();
    const waUrl = buildShopkeeperWhatsAppUrl(
      product,
      selectedSize,
      trimmed,
      typeof window !== "undefined" ? window.location.origin : undefined
    );

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productTitle: product.name,
          selectedSize: selectedSize ?? null,
          message: trimmed,
        }),
      });
      const data = (await res.json()) as {
        message?: ShopkeeperMessage;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setError(data.error ?? "Unable to send message.");
        return;
      }
      setMessages((prev) => [...prev, data.message!]);
      onSent("Opening WhatsApp chat...");
      const win = window.open(waUrl, "_blank", "noopener,noreferrer");
      if (!win) {
        window.location.href = waUrl;
      }
      onClose();
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-end md:items-center justify-center p-page-margin md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopkeeper-title"
    >
      <div className="animate-sheet-up w-full max-w-[358px] md:max-w-lg rounded-lg md:rounded-xl bg-surface-container-lowest p-gutter-xl md:p-8 flex flex-col gap-gutter-lg border border-outline-variant max-h-[85vh] md:shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-title-lg text-primary"
              aria-hidden="true"
            >
              chat_bubble
            </span>
            <h2
              id="shopkeeper-title"
              className="font-headline text-headline-md text-on-surface"
            >
              Talk With Shopkeeper
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="w-8 h-8 rounded-full bg-surface-container-low text-on-surface flex items-center justify-center cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-title-sm"
              aria-hidden="true"
            >
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant bg-surface-container-low px-gutter-md py-gutter-sm rounded-md">
          Asking about: {product.name}
          {selectedSize ? ` · ${selectedSize}` : ""} ({formatINR(product.price)})
        </p>

        {!isLoaded ? (
          <VerdantLoader variant="inline" label="Checking session..." />
        ) : !isSignedIn ? (
          <div className="flex flex-col gap-gutter-md py-gutter-sm">
            <div className="rounded-md bg-surface-variant/60 border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-title text-title-sm text-on-surface">
                Sign in required to chat
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">
                Browsing is open to everyone. Sign in with Clerk to continue to
                our shopkeeper on WhatsApp with pre-filled product details.
              </p>
            </div>
            <SignInButton mode="modal">
              <button
                type="button"
                className="w-full rounded-full bg-primary text-on-primary py-gutter-md font-label text-label-lg hover:bg-primary-container active:scale-95 transition-transform duration-state-change cursor-pointer"
              >
                Sign In to Chat on WhatsApp
              </button>
            </SignInButton>
          </div>
        ) : (
          <>
            {dbUser && (
              <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
                <span>Signed in as {dbUser.name ?? dbUser.email}</span>
                <span className="rounded-sm bg-secondary-container text-on-secondary-container px-gutter-xs py-0.5 font-label text-label-sm capitalize">
                  {dbUser.role}
                </span>
              </div>
            )}

            {messages.length > 0 && (
              <div className="flex flex-col gap-gutter-sm max-h-36 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-md px-gutter-md py-gutter-sm text-body-sm max-w-[85%] ${
                      m.sender_role === "customer"
                        ? "self-end bg-primary text-on-primary"
                        : "self-start bg-surface-container-low text-on-surface border border-outline-variant/60"
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.message}</p>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <p className="font-body text-body-sm text-error">{error}</p>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-gutter-md"
            >
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Pre-filled WhatsApp Message
                </span>
                <textarea
                  rows={4}
                  required
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="rounded-md border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-0"
                  placeholder="Ask about sizes, colors, or delivery..."
                />
              </label>
              <button
                type="submit"
                disabled={sending}
                className="rounded-full bg-secondary text-on-secondary py-gutter-md font-label text-label-lg hover:opacity-95 active:scale-95 transition-transform duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {sending ? "Opening WhatsApp..." : "Continue to WhatsApp"}
                </span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function ShopkeeperChatModal({
  open,
  product,
  selectedSize,
  onClose,
  onSent,
}: {
  open: boolean;
  product: Product | null;
  selectedSize?: string;
  onClose: () => void;
  onSent: (msg: string) => void;
}) {
  if (!open || !product) return null;
  return (
    <ShopkeeperChatInner
      key={`${product.id}-${selectedSize ?? ""}`}
      product={product}
      selectedSize={selectedSize}
      onClose={onClose}
      onSent={onSent}
    />
  );
}
