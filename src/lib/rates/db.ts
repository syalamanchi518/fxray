/**
 * The database connection. Everything else only sees the small `Db` interface,
 * so tests and local previews can use an in-memory Postgres instead of the real one.
 *
 * DATABASE_URL (server only, never sent to the browser):
 *   postgres://...        a hosted Postgres such as Neon
 *   pglite:<folder>       a Postgres that runs inside Node, for your own computer
 *   not set               no database: the site shows the hand-checked prices in the code
 */
import { neon } from "@neondatabase/serverless";

export type Row = Record<string, unknown>;

export interface Db {
  query(text: string, params?: unknown[]): Promise<Row[]>;
}

const globalForDb = globalThis as unknown as { fxrayDb?: { url: string; db: Promise<Db> } };

async function connect(url: string): Promise<Db> {
  if (url.startsWith("pglite:")) {
    // A development tool only, so the bundler must not pack it into the deployed site.
    const { PGlite } = await import(/* webpackIgnore: true */ "@electric-sql/pglite");
    const local = new PGlite(url.slice("pglite:".length));
    return { query: async (text, params) => (await local.query<Row>(text, params)).rows };
  }
  const sql = neon(url, { fetchOptions: { cache: "no-store" } });
  return { query: async (text, params = []) => (await sql.query(text, params)) as Row[] };
}

export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

export async function getDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (globalForDb.fxrayDb?.url !== url) globalForDb.fxrayDb = { url, db: connect(url) };
  return globalForDb.fxrayDb.db;
}
