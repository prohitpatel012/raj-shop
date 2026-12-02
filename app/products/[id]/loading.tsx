import React from "react";
import { VerdantLoader } from "@/components/VerdantLoader";

export default function ProductLoading() {
  return (
    <VerdantLoader
      label="Loading Product"
      sublabel="Fetching sizes, photos & pricing..."
    />
  );
}
