"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth/client";
import { SignOutButton } from "./sign-out-button";

export function AccountNav() {
  const { data, isPending, error, refetch } = authClient.useSession();
  if (isPending) return <p role="status" className="px-3 text-sm text-slate-500">Loading account…</p>;
  if (error) return <button type="button" onClick={() => refetch()} className="rounded px-3 py-2 text-sm text-slate-600 underline">Account unavailable · Retry</button>;
  return data ? (
    <div className="flex items-center gap-3"><Link href="/account" className="rounded-lg px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50">Account</Link><SignOutButton /></div>
  ) : <Link href="/sign-in" className="rounded-lg px-3 py-2 text-sm font-medium text-teal-800 hover:bg-teal-50">Sign in</Link>;
}
