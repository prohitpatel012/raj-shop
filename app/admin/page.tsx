import React, { Suspense } from "react";
import { connection } from "next/server";
import { requireAdminDbUser } from "@/lib/auth";
import { getCatalogData } from "@/lib/catalog";
import { query } from "@/lib/db";
import type { ShopkeeperMessage } from "@/lib/types";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { VerdantLoader } from "@/components/VerdantLoader";

async function AdminPageLoader() {
  await connection();
  const guard = await requireAdminDbUser();

  if (!guard.ok) {
    return (
      <AdminDashboardClient
        initialAuthStatus={guard.status === 401 ? "unauthenticated" : "forbidden"}
        initialUser={guard.user}
        initialCatalog={null}
        initialMessages={[]}
      />
    );
  }

  const [catalog, messagesRes] = await Promise.all([
    getCatalogData(),
    query<ShopkeeperMessage>(
      `SELECT m.id, m.user_id, m.clerk_id, m.product_id, m.product_title,
              m.selected_size, m.sender_role, m.message, m.created_at::text,
              u.name AS customer_name, u.email AS customer_email
       FROM shopkeeper_messages m
       LEFT JOIN users u ON u.clerk_id = m.clerk_id
       ORDER BY m.created_at DESC
       LIMIT 100`
    ),
  ]);

  return (
    <AdminDashboardClient
      initialAuthStatus="authenticated"
      initialUser={guard.user}
      initialCatalog={catalog}
      initialMessages={messagesRes.rows}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <VerdantLoader
          label="Verdant Step Admin"
          sublabel="Checking permissions & catalog..."
        />
      }
    >
      <AdminPageLoader />
    </Suspense>
  );
}
