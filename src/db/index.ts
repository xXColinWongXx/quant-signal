import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getDatabaseUrl } from "./env.ts";
import * as schema from "./schema.ts";

function createDatabase() {
  const client = postgres(getDatabaseUrl(), {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return drizzle(client, { schema });
}

// Reuse the connection pool across Next.js development hot reloads.
const globalForDatabase = globalThis as typeof globalThis & {
  quantSignalDb?: ReturnType<typeof createDatabase>;
};

/** Call from server code only. No connection is made until the first query. */
export function getDb() {
  return globalForDatabase.quantSignalDb ??= createDatabase();
}
