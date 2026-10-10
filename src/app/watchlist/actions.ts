"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth/server";
import { getDb } from "@/db";
import { watchlistRepository } from "@/lib/watchlists/repository";
import { watchlistCommands, type Command } from "@/lib/watchlists/commands";

function commands() {
  return watchlistCommands(
    async () => (await getAuth().api.getSession({ headers: await headers() }))?.user.id ?? null,
    () => watchlistRepository(getDb()),
  );
}

export async function loadWatchlists() {
  return commands().list();
}

export async function mutateWatchlist(command: Command, form: FormData) {
  const result = await commands().mutate(command, form);
  if (result.ok) revalidatePath("/watchlist");
  return result;
}
