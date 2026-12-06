import React, { Suspense } from "react";
import { connection } from "next/server";
import { requireAdminDbUser } from "@/lib/auth";
import { getCatalogData } from "@/lib/catalog";
import { query } from "@/lib/db";
import type { InventoryLog, ShopkeeperMessage } from "@/lib/types";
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
        initialInventoryLogs={[]}
      />
    );
  }

  const [catalog, messagesRes, logsRes] = await Promise.all([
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
    query<InventoryLog>(
      `SELECT l.id, l.product_id, l.action_type, l.quantity, l.note,
              l.actor_email, l.created_at::text,
              p.name AS product_name, p.sku AS product_sku
       FROM inventory_logs l
       LEFT JOIN products p ON p.id = l.product_id
       ORDER BY l.created_at DESC
       LIMIT 30`
    ),
  ]);

  return (
    <AdminDashboardClient
      initialAuthStatus="authenticated"
      initialUser={guard.user}
      initialCatalog={catalog}
      initialMessages={messagesRes.rows}
      initialInventoryLogs={logsRes.rows}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <VerdantLoader
          label="RAJ SHOP"
          sublabel="Checking permissions & catalog..."
        />
      }
    >
      <AdminPageLoader />
    </Suspense>
  );
}
