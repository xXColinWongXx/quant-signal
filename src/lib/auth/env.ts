export function getAuthEnvironment(env: NodeJS.ProcessEnv = process.env) {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32 || secret.includes("REPLACE_")) {
    throw new Error("Set BETTER_AUTH_SECRET to a randomly generated secret of at least 32 characters.");
  }
  let url: URL;
  try {
    url = new URL(env.BETTER_AUTH_URL ?? "");
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
        !(url.protocol === "https:" || (local && url.protocol === "http:"))) {
      throw new Error("Invalid origin");
    }
  } catch {
    throw new Error("Set BETTER_AUTH_URL to your app's HTTPS origin (HTTP is allowed for localhost).");
  }
  return { secret, baseURL: url.origin };
}
