import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getProductByIdOrSlug } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { VerdantLoader } from "@/components/VerdantLoader";

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const product = await getProductByIdOrSlug(id);
  if (!product) {
    notFound();
  }
  return <ProductDetailClient product={product} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <VerdantLoader
          label="Loading Product"
          sublabel="Fetching sizes, photos & pricing..."
        />
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
