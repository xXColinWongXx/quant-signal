import "server-only";

import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { getDb } from "@/db";
import { users, sessions, accounts, verifications, rateLimits } from "@/db/schema";
import { getAuthEnvironment } from "./env";
import { authOptions } from "./options";

function createAuth() {
  const environment = getAuthEnvironment();
  return betterAuth({
    ...authOptions,
    ...environment,
    trustedOrigins: [environment.baseURL],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      transaction: true,
      schema: { user: users, session: sessions, account: accounts, verification: verifications, rateLimit: rateLimits },
    }),
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

// Keep builds and public pages independent of database/secret initialization.
export function getAuth() {
  return auth ??= createAuth();
}
