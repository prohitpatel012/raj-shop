import React from "react";
import { getCatalogData } from "@/lib/catalog";
import { VerdantShopClient } from "@/components/VerdantShopClient";

export default async function HomePage() {
  const catalog = await getCatalogData();

  return (
    <VerdantShopClient
      initialProducts={catalog.products}
      categories={catalog.categories}
    />
  );
}
