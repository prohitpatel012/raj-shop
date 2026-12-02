import type { Metadata } from "next";
import { Suspense } from "react";
import { Outfit, Hanken_Grotesk } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { AuthUserSyncProvider } from "@/components/AuthUserSync";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-outfit",
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-hanken-grotesk",
});

export const metadata: Metadata = {
  title: "Verdant Step — Shoes & Apparel",
  description:
    "Curated shoes and apparel for Mens, Womens, and Children. Lighter steps daily.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${hankenGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-surface text-on-surface font-body antialiased flex flex-col">
        <Suspense fallback={null}>
          <ClerkProvider>
            <AuthUserSyncProvider>{children}</AuthUserSyncProvider>
          </ClerkProvider>
        </Suspense>
      </body>
    </html>
  );
}
