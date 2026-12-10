import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL environment variable is not set.");

/**
 * Neon over HTTP: no connection pool to manage on serverless.
 * No interactive transactions on this driver — use `db.batch([...])`,
 * which runs all statements in one transaction.
 */
export const db = drizzle({ client: neon(url), schema, casing: "snake_case" });

export * as t from "./schema";
