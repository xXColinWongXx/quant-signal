import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { getDatabaseUrl } from "./src/db/env";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // Generation/checking work offline. Migrate/studio require DATABASE_URL.
  ...(process.env.DATABASE_URL ? { dbCredentials: { url: getDatabaseUrl() } } : {}),
  strict: true,
});
