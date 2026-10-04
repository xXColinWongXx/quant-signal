/** Validate without including connection strings or credentials in errors. */
export function getDatabaseUrl(): string {
  const value = process.env.DATABASE_URL?.trim();
  if (!value) {
    throw new Error("DATABASE_URL is required for database access. Set it in .env.local or your environment.");
  }

  try {
    const url = new URL(value);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.pathname.length <= 1) {
      throw new Error("Invalid PostgreSQL URL");
    }
  } catch {
    throw new Error("DATABASE_URL must be a PostgreSQL connection URL with a hostname and database name.");
  }
  return value;
}
