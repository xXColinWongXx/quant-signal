import { safeResearchReturn } from "@/lib/watchlists/research-return";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create account" };
export default async function SignUpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { return <AuthForm mode="sign-up" returnTo={safeResearchReturn((await searchParams).returnTo)} />; }
