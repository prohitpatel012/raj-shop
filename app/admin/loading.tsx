import React from "react";
import { VerdantLoader } from "@/components/VerdantLoader";

export default function AdminLoading() {
  return (
    <VerdantLoader
      label="Verdant Step Admin"
      sublabel="Checking permissions & catalog..."
    />
  );
}
