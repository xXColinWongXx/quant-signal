import "server-only";
import { getDb } from "../../db/index.ts";
import { marketRepository } from "./repository.ts";
export function getMarketRepository() { return marketRepository(getDb()); }
