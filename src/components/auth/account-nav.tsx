"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth/client";
import { SignOutButton } from "./sign-out-button";

export function AccountNav() {
  const { data, isPending, error, refetch } = authClient.useSession();
  if (isPending) return <p role="status" className="account-status">Loading account…</p>;
  if (error) return <button type="button" onClick={() => refetch()} className="account-link">Account unavailable · Retry</button>;
  return data ? (
    <div className="account-links-inline"><Link href="/account" className="account-link">Account</Link><SignOutButton /></div>
  ) : <Link href="/sign-in" className="account-link">Sign in</Link>;
}
