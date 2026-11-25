import path from "node:path";

/** The part of a Postgres client the app uses. PGlite and the node-postgres adapter both fit it. */
export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

export interface Db extends Queryable {
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
}

// Keep one connection for the whole server process. In development Next.js reloads modules,
// so it is stored on globalThis to avoid opening the database twice.
const store = globalThis as unknown as { db?: Promise<Db> };

/**
 * With DATABASE_URL set (the deployed site), connect to a hosted Postgres such as Neon.
 * Without it (local development), use PGlite: Postgres in WebAssembly, stored in .pglite/.
 */
export function getDb(): Promise<Db> {
  if (!store.db) {
    store.db = process.env.DATABASE_URL ? openPostgres(process.env.DATABASE_URL) : openPglite();
  }
  return store.db;
}

async function openPostgres(url: string): Promise<Db> {
  const { fromPool, makePool } = await import("./pg");
  return fromPool(makePool(url));
}

async function openPglite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite");
  return PGlite.create(dir);
}
