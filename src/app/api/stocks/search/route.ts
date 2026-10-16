import { searchStocks } from "@/lib/stocks/catalog";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  if (query.length > 100) {
    return Response.json({ error: "Search must be 100 characters or fewer." }, { status: 400 });
  }
  try { return Response.json({ results: await searchStocks(query) }); }
  catch { return Response.json({ error: "Search is temporarily unavailable." }, { status: 503 }); }
}
