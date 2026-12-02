import React from "react";
import { VerdantLoader } from "@/components/VerdantLoader";

export default function AdminLoading() {
  return (
    <VerdantLoader
      label="RAJ SHOP Admin"
      sublabel="Checking permissions & catalog..."
    />
  );
}