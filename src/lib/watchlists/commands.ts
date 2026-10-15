import { findStock } from "../stocks/catalog.ts";
import type { SavedWatchlist, WatchlistRepository } from "./repository.ts";

export type Command = "create" | "rename" | "delete" | "add" | "remove";
export type ActionResult = { ok: boolean; message: string; id?: string; unauthenticated?: boolean };
export type ListResult = { ok: true; lists: SavedWatchlist[] } | { ok: false; message: string; unauthenticated?: boolean };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const failure = (message: string): ActionResult => ({ ok: false, message });
const signedOut = { ok: false as const, unauthenticated: true, message: "Sign in to manage your watchlists." };

/** Inject session lookup and lazy persistence so anonymous requests never open a database query here. */
export function watchlistCommands(getUserId: () => Promise<string | null>, getRepository: () => WatchlistRepository, resolveStock = findStock) {
  return {
    async list(): Promise<ListResult> {
      try {
        const userId = await getUserId();
        if (!userId) return signedOut;
        return { ok: true, lists: await getRepository().list(userId) };
      } catch {
        return { ok: false, message: "Watchlists are temporarily unavailable. Please try again." };
      }
    },
    async mutate(command: Command, form: FormData): Promise<ActionResult> {
      try {
        const userId = await getUserId();
        if (!userId) return signedOut;
        const text = (key: string) => typeof form.get(key) === "string" ? (form.get(key) as string).trim() : "";
        const id = text("id");
        const name = text("name");
        if (command !== "create" && !uuid.test(id)) return failure("Choose a valid watchlist.");
        if ((command === "create" || command === "rename") && (!name || name.length > 80)) {
          return failure("Enter a watchlist name between 1 and 80 characters.");
        }
        const repository = getRepository();
        if (command === "create") return { ok: true, message: "Watchlist created.", id: await repository.create(userId, name) };
        if (command === "rename") return await repository.rename(userId, id, name)
          ? { ok: true, message: "Watchlist renamed." } : failure("Watchlist not found. Refresh and try again.");
        if (command === "delete") return await repository.delete(userId, id)
          ? { ok: true, message: "Watchlist deleted." } : failure("Watchlist not found. Refresh and try again.");
        const symbol = text("symbol").toUpperCase();
        if (command === "remove") {
          if (!symbol || symbol.length > 32) return failure("Choose a valid stock symbol.");
          return await repository.remove(userId, id, symbol)
            ? { ok: true, message: `${symbol} removed.` } : failure("Watchlist item not found. Refresh and try again.");
        }
        if (command === "add") {
          const stock = await resolveStock(symbol);
          if (!stock) return failure("Choose a stock from the supported catalog.");
          const result = await repository.add(userId, id, stock);
          if (result === "not_found") return failure("Watchlist not found. Refresh and try again.");
          return { ok: true, message: result === "duplicate" ? `${symbol} is already in this watchlist.` : `${symbol} added to watchlist.` };
        }
        return failure("Unsupported watchlist action.");
      } catch {
        return failure("Could not save your change. Refresh to check its status before retrying.");
      }
    },
  };
}
