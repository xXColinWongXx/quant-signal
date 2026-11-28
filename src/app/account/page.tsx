import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const metadata: Metadata = { title: "Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { user } = await requireSession();
  return (
    <div className="auth-workspace archive-page">
      <div className="auth-statement" aria-hidden="true"><span>QuantSignal / Account</span><p>Signed in.<br/>Research saved.</p><span>Your watchlists are kept with this account.</span></div>
      <section className="account-panel">
        <h1>Your account</h1>
        <p className="auth-lede">You’re signed in to QuantSignal.</p>
        <dl className="account-details">
          <div><dt>Name</dt><dd>{user.name || "Not provided"}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
        </dl>
        <nav className="account-links"><Link href="/watchlist" className="archive-button min-h-11">Open your watchlists</Link><Link href="/market">Return to Market →</Link></nav><SignOutButton />
      </section>
    </div>
  );
}
