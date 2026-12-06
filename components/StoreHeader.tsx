"use client";

import React from "react";
import Link from "next/link";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { BrandLogo } from "./BrandLogo";
import { useDbUser } from "./AuthUserSync";

export function StoreHeader({ isAdminPage = false }: { isAdminPage?: boolean }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { dbUser } = useDbUser();

  return (
    <header className="sticky top-0 z-30 w-full bg-surface border-b border-outline-variant px-3 sm:px-6 lg:px-8 py-gutter-md flex items-center justify-between gap-gutter-sm transition-colors duration-500">
      <Link
        href="/"
        className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
      >
        {/* <BrandLogo size="md" /> */}
        <div className="flex items-center gap-gutter-xs">
          <span className="font-headline text-title-lg text-on-surface tracking-tight ">
            RAJ SHOP
          </span>
          {isAdminPage && (
            <span className="rounded-sm bg-secondary-container text-on-secondary-container px-gutter-xs py-gutter-xs font-label text-label-sm">
              Admin
            </span>
          )}
        </div>
      </Link>

      <div className="flex items-center gap-gutter-sm">
        {!isAdminPage && dbUser?.role === "admin" && (
          <Link
            href="/admin"
            className="inline-flex items-center justify-center rounded-sm bg-secondary-container text-on-secondary-container px-gutter-sm py-gutter-xs font-label text-label-sm hover:opacity-90 transition-opacity"
          >
            Admin
          </Link>
        )}

        {isAdminPage && (
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-surface-container text-on-surface px-gutter-md py-gutter-xs font-label text-label-sm hover:bg-surface-container-high transition-colors"
          >
            Shop
          </Link>
        )}

        {isLoaded && isSignedIn ? (
          <UserButton
            appearance={{
              elements: {
                avatarBox: "w-8 h-8",
              },
            }}
          />
        ) : (
          <SignInButton mode="modal">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-primary text-on-primary px-gutter-lg py-gutter-xs font-label text-label-lg transition-transform duration-state-change ease-state-change hover:bg-primary-container active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
            >
              <span>Sign In</span>
            </button>
          </SignInButton>
        )}
      </div>
    </header>
  );
}
