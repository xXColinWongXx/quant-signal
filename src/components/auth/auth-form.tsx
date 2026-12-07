"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { safeResearchReturn } from "@/lib/watchlists/research-return";
import { authClient } from "@/lib/auth/client";

export function AuthForm({ mode, returnTo }: { mode: "sign-in" | "sign-up"; returnTo?: string | null }) {
  const router = useRouter();
  const signUp = mode === "sign-up";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    setError("");
    if (signUp && !name) { setError("Enter your name."); return; }
    setPending(true);
    try {
      const result = signUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(result.error.status === 429
          ? "Too many attempts. Please wait a minute and try again."
          : result.error.status >= 500
            ? "Authentication is temporarily unavailable. Please try again."
            : signUp ? "Could not create your account. Check your details, or sign in if you already have an account."
              : "Could not sign in. Check your email and password.");
      } else {
        router.replace(safeResearchReturn(returnTo) ?? "/account");
        router.refresh();
      }
    } catch {
      setError("Could not reach authentication. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  const inputClass = "archive-input auth-input min-h-11";
  return (
    <div className="auth-workspace archive-page"><div className="auth-statement" aria-hidden="true"><span>QuantSignal / Account</span><p>{signUp ? <>Keep your<br/>research together.</> : <>Return to<br/>your research.</>}</p><span>Watchlists are saved to your account. Market, Screener and stock analysis stay open without one.</span></div><section className="auth-panel">
      <h1>{signUp ? "Create your account" : "Sign in to QuantSignal"}</h1>
      <p className="auth-lede">{signUp ? "Use your name, email, and a password to get started." : "Welcome back. Enter your email and password."}</p>
      <form onSubmit={submit} className="auth-fields" aria-busy={pending}>
        {signUp && <div><label htmlFor="auth-name">Name</label><input id="auth-name" name="name" autoComplete="name" required maxLength={100} disabled={pending} className={inputClass} /></div>}
        <div><label htmlFor="auth-email">Email</label><input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} disabled={pending} className={inputClass} /></div>
        <div>
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} required minLength={signUp ? 12 : undefined} maxLength={128} disabled={pending} aria-describedby={signUp ? "password-help" : undefined} className={inputClass} />
          {signUp && <p id="password-help" className="auth-help">Use 12–128 characters.</p>}
        </div>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <button disabled={pending} className="archive-button auth-submit min-h-11">{pending ? "Please wait…" : signUp ? "Create account" : "Sign in"}</button>
      </form>
      <p className="auth-switch">{signUp ? "Already have an account? " : "New to QuantSignal? "}<Link href={`${signUp ? "/sign-in" : "/sign-up"}${safeResearchReturn(returnTo) ? `?returnTo=${encodeURIComponent(returnTo!)}` : ""}`} >{signUp ? "Sign in" : "Create an account"}</Link></p>
    </section><p className="auth-context">Your account keeps your watchlists together. <Link href="/market">Explore Market without signing in</Link>.</p></div>
  );
}
