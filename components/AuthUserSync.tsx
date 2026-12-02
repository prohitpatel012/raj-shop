"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "@clerk/nextjs";
import type { DbUser } from "@/lib/types";

interface AuthUserSyncContextValue {
  dbUser: DbUser | null;
  syncing: boolean;
  refreshDbUser: () => Promise<DbUser | null>;
}

const AuthUserSyncContext = createContext<AuthUserSyncContextValue>({
  dbUser: null,
  syncing: false,
  refreshDbUser: async () => null,
});

export function AuthUserSyncProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [syncing, setSyncing] = useState(false);

  const refreshDbUser = useCallback(async (): Promise<DbUser | null> => {
    setSyncing(true);
    try {
      const res = await fetch("/api/auth/sync", { method: "POST" });
      if (!res.ok) {
        setDbUser(null);
        return null;
      }
      const data = (await res.json()) as { user: DbUser | null };
      setDbUser(data.user ?? null);
      return data.user ?? null;
    } catch {
      return null;
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    fetch("/api/auth/sync", { method: "POST" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: DbUser | null }) => {
        if (!cancelled) {
          setDbUser(data.user ?? null);
        }
      })
      .catch(() => {
        // Ignore silent sync errors
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn]);

  const activeDbUser = isSignedIn ? dbUser : null;

  return (
    <AuthUserSyncContext.Provider
      value={{ dbUser: activeDbUser, syncing, refreshDbUser }}
    >
      {children}
    </AuthUserSyncContext.Provider>
  );
}

export function useDbUser(): AuthUserSyncContextValue {
  return useContext(AuthUserSyncContext);
}
