import type { PGlite } from "@electric-sql/pglite";

/** Insert rows in batches with parameters (never by pasting values into the SQL text). */
export async function insertRows(
  db: PGlite,
  table: string,
  columns: string[],
  rows: Record<string, string | null>[],
  batchSize = 500,
): Promise<number> {
  if (!/^[a-z_]+$/.test(table) || columns.some((c) => !/^[a-z_0-9]+$/.test(c))) {
    throw new Error("Unexpected table or column name");
  }
  for (let start = 0; start < rows.length; start += batchSize) {
    const batch = rows.slice(start, start + batchSize);
    const params: (string | null)[] = [];
    const tuples = batch.map((row) => {
      const marks = columns.map((c) => {
        params.push(row[c] ?? null);
        return `$${params.length}`;
      });
      return `(${marks.join(", ")})`;
    });
    await db.query(`INSERT INTO ${table} (${columns.join(", ")}) VALUES ${tuples.join(", ")}`, params);
  }
  return rows.length;
}
