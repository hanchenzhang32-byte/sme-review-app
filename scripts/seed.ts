// Build the database from the CSV files in data/.
//   npm run seed       rebuild from scratch (local PGlite, or DATABASE_URL if it is set)
//   npm run db:setup   only load the data if the database is still empty (used by the Vercel build)
// Locally, stop `npm run dev` first: only one process can open the PGlite folder at a time.
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { csvToObjects } from "../lib/csv";
import type { Db } from "../lib/db";
import { insertRows } from "../lib/load";

type Conn = { db: Db; exec: (sql: string) => Promise<void>; close: () => Promise<void> };

const root = process.cwd();
const ifEmpty = process.argv.includes("--if-empty");

async function open(): Promise<Conn> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { fromPool, makePool } = await import("../lib/pg");
    const pool = makePool(url);
    return {
      db: fromPool(pool),
      exec: async (sql) => void (await pool.query(sql)),
      close: () => pool.end(),
    };
  }
  const dir = process.env.PGLITE_DIR ?? path.join(root, ".pglite");
  if (!ifEmpty) rmSync(dir, { recursive: true, force: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const db = await PGlite.create(dir);
  return { db, exec: async (sql) => void (await db.exec(sql)), close: () => db.close() };
}

async function alreadyLoaded(db: Db): Promise<number> {
  const t = await db.query<{ t: string | null }>(`SELECT to_regclass('public.companies')::text AS t`);
  if (!t.rows[0]?.t) return 0;
  const c = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM companies`);
  return c.rows[0]?.n ?? 0;
}

async function main() {
  const { db, exec, close } = await open();
  try {
    if (ifEmpty) {
      const n = await alreadyLoaded(db);
      if (n > 0) {
        console.log(`Database already has ${n} companies, nothing to load.`);
        return;
      }
    }

    await exec(`DROP TABLE IF EXISTS mapping_reviews, review_items, data_issues, companies CASCADE`);
    await exec(readFileSync(path.join(root, "db/schema.sql"), "utf8"));

    const read = (name: string) => csvToObjects(readFileSync(path.join(root, "data", name), "utf8"));

    const companies = read("companies.csv");
    await insertRows(db, "companies", Object.keys(companies[0]), companies);

    const issues = read("data_issues.csv");
    await insertRows(db, "data_issues", ["filing_id", "check_name", "detail"], issues);

    const queue = read("review_queue.csv").map((r) => ({ ...r, dimensions: r.dimensions ?? "" }));
    await insertRows(db, "review_items", ["tag", "dimensions", "facts", "llm_label", "confidence", "rule_label"], queue);

    const counts = await db.query<{ t: string; n: number }>(
      `SELECT 'companies' AS t, count(*)::int AS n FROM companies
       UNION ALL SELECT 'data_issues', count(*)::int FROM data_issues
       UNION ALL SELECT 'review_items', count(*)::int FROM review_items`,
    );
    for (const r of counts.rows) console.log(`${r.t}: ${r.n}`);
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
