"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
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
        router.replace("/account");
        router.refresh();
      }
    } catch {
      setError("Could not reach authentication. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  const inputClass = "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900";
  return (
    <div className="auth-workspace"><aside className="auth-editorial"><p className="eyebrow">Your independent perspective</p><h2>A little curiosity.<br /><em>A clearer picture.</em></h2><p>Discover unusual activity, understand the evidence, and keep your research in view.</p><div className="auth-principles"><span>01 / Discover</span><span>02 / Understand</span><span>03 / Track</span><span>04 / Validate</span></div></aside><section className="auth-panel panel p-5">
      <h1 className="text-2xl font-semibold tracking-tight">{signUp ? "Create your account" : "Sign in to QuantSignal"}</h1>
      <p className="mt-2 text-sm text-slate-600">{signUp ? "Use your name, email, and a password to get started." : "Welcome back. Enter your email and password."}</p>
      <form onSubmit={submit} className="mt-6 space-y-5" aria-busy={pending}>
        {signUp && <div><label htmlFor="auth-name" className="text-sm font-medium">Name</label><input id="auth-name" name="name" autoComplete="name" required maxLength={100} disabled={pending} className={inputClass} /></div>}
        <div><label htmlFor="auth-email" className="text-sm font-medium">Email</label><input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} disabled={pending} className={inputClass} /></div>
        <div>
          <label htmlFor="auth-password" className="text-sm font-medium">Password</label>
          <input id="auth-password" name="password" type="password" autoComplete={signUp ? "new-password" : "current-password"} required minLength={signUp ? 12 : undefined} maxLength={128} disabled={pending} aria-describedby={signUp ? "password-help" : undefined} className={inputClass} />
          {signUp && <p id="password-help" className="mt-2 text-xs text-slate-500">Use 12–128 characters.</p>}
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={pending} className="w-full rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:cursor-wait disabled:opacity-60">{pending ? "Please wait…" : signUp ? "Create account" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-sm text-slate-600">{signUp ? "Already have an account? " : "New to QuantSignal? "}<Link href={signUp ? "/sign-in" : "/sign-up"} className="rounded font-medium text-teal-800 underline">{signUp ? "Sign in" : "Create an account"}</Link></p>
    </section></div>
  );
}
