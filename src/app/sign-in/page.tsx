import { safeResearchReturn } from "@/lib/watchlists/research-return";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Sign in" };
export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { return <AuthForm mode="sign-in" returnTo={safeResearchReturn((await searchParams).returnTo)} />; }
