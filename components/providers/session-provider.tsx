"use client";

import { createContext, useContext } from "react";

type SessionInfo = { email: string; name: string | null; isAdmin: boolean } | null;
const C = createContext<SessionInfo>(null);

/** Minimal, non-sensitive session info for UI (header account menu). Server re-checks everything. */
export function SessionProvider({ user, children }: { user: SessionInfo; children: React.ReactNode }) {
  return <C.Provider value={user}>{children}</C.Provider>;
}

export const useSession = () => useContext(C);
