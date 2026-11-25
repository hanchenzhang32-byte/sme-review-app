import { Pool, type PoolClient } from "pg";
import type { Db, Queryable } from "./db";

export function makePool(url: string): Pool {
  // Serverless functions run many small copies of the app, so each keeps only a few connections.
  // Neon's pooled connection string (host with "-pooler") shares them on the database side.
  return new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
}

function wrap(client: Pool | PoolClient): Queryable {
  return {
    async query<T>(sql: string, params?: unknown[]) {
      const result = await client.query(sql, params as unknown[] | undefined);
      return { rows: result.rows as T[] };
    },
  };
}

/** Adapt a node-postgres pool to the same shape as PGlite, including transactions. */
export function fromPool(pool: Pool): Db {
  return {
    ...wrap(pool),
    async transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(wrap(client));
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
