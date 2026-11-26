import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const metadata: Metadata = { title: "Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { user } = await requireSession();
  return (
    <section className="account-panel panel p-5">
      <h1 className="text-3xl font-semibold tracking-tight">Your account</h1>
      <p className="mt-3 text-slate-600">You’re signed in to QuantSignal.</p>
      <dl className="my-8 space-y-5">
        <div><dt className="text-sm text-slate-500">Name</dt><dd className="mt-1 break-words font-medium">{user.name || "Not provided"}</dd></div>
        <div><dt className="text-sm text-slate-500">Email</dt><dd className="mt-1 break-words font-medium">{user.email}</dd></div>
      </dl>
      <nav className="account-links"><Link href="/watchlist" className="primary-action">Open your watchlists</Link><Link href="/market">Return to Market →</Link></nav><SignOutButton />
    </section>
  );
}
