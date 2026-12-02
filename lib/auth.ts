import { auth, currentUser } from "@clerk/nextjs/server";
import { query } from "./db";
import { ensureSchema } from "./ensure-schema";
import type { DbUser } from "./types";

export async function syncCurrentClerkUser(): Promise<DbUser | null> {
  const { userId } = await auth();
  if (!userId) {
    return null;
  }

  await ensureSchema();
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return null;
  }

  const email =
    clerkUser.emailAddresses.find(
      (e) => e.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    `${userId}@clerk.local`;

  const fullName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    clerkUser.username ||
    email.split("@")[0] ||
    "Customer";

  const { rows } = await query<DbUser>(
    `INSERT INTO users (clerk_id, email, name, image_url, role)
     VALUES ($1, $2, $3, $4, 'customer')
     ON CONFLICT (clerk_id) DO UPDATE SET
       email = EXCLUDED.email,
       name = COALESCE(NULLIF(EXCLUDED.name, ''), users.name),
       image_url = COALESCE(EXCLUDED.image_url, users.image_url),
       updated_at = NOW()
     RETURNING id, clerk_id, email, name, image_url, role, created_at::text, updated_at::text`,
    [userId, email, fullName, clerkUser.imageUrl ?? null]
  );

  return rows[0] ?? null;
}

export async function getDbUserByClerkId(
  clerkId: string
): Promise<DbUser | null> {
  await ensureSchema();
  const { rows } = await query<DbUser>(
    `SELECT id, clerk_id, email, name, image_url, role, created_at::text, updated_at::text
     FROM users
     WHERE clerk_id = $1
     LIMIT 1`,
    [clerkId]
  );
  return rows[0] ?? null;
}

export async function requireAdminDbUser(): Promise<
  | { ok: true; user: DbUser }
  | { ok: false; status: 401 | 403; user: DbUser | null; error: string }
> {
  const synced = await syncCurrentClerkUser();
  if (!synced) {
    return {
      ok: false,
      status: 401,
      user: null,
      error: "Authentication required",
    };
  }

  // Re-verify directly in DB that role === 'admin'
  const freshUser = await getDbUserByClerkId(synced.clerk_id);
  if (!freshUser || freshUser.role !== "admin") {
    return {
      ok: false,
      status: 403,
      user: freshUser ?? synced,
      error: "Admin role required",
    };
  }

  return { ok: true, user: freshUser };
}
