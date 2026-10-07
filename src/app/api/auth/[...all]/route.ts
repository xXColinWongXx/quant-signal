import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";

async function handle(request: Request) {
  try {
    return await getAuth().handler(request);
  } catch {
    // Never send configuration values or database errors to the browser.
    return Response.json({ message: "Authentication is temporarily unavailable." }, { status: 503 });
  }
}

export { handle as GET, handle as POST };
