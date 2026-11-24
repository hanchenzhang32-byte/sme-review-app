// Build the local database from the CSV files in data/. Run with: npm run seed
// Stop `npm run dev` first: only one process can open the database folder at a time.
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { csvToObjects } from "../lib/csv";
import { insertRows } from "../lib/load";

async function main() {
  const root = process.cwd();
  const dir = process.env.PGLITE_DIR ?? path.join(root, ".pglite");
  rmSync(dir, { recursive: true, force: true });

  const db = await PGlite.create(dir);
  await db.exec(readFileSync(path.join(root, "db/schema.sql"), "utf8"));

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
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
