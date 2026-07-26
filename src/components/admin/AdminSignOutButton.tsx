"use client";

import { signOut } from "next-auth/react";

export function AdminSignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/ops/login" })}
      className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink transition hover:border-wall hover:text-wall"
    >
      Sign out
    </button>
  );
}
