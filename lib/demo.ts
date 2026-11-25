import type { Db, Queryable } from "./db";

/** The public demo lets anyone try the review form, so it has a daily limit and a daily reset. */
export const DEMO_DAILY_LIMIT = 300;

export function isDemo(): boolean {
  return process.env.DEMO_MODE === "1";
}

export async function reviewsInLastDay(db: Queryable): Promise<number> {
  const { rows } = await db.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM mapping_reviews WHERE created_at > now() - interval '1 day'`,
  );
  return rows[0]?.n ?? 0;
}

/** Clear the demo's decisions and reopen every item. Only called by the daily reset in demo mode. */
export async function resetReviews(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.query(`DELETE FROM mapping_reviews`);
    await tx.query(`UPDATE review_items SET status = 'open', final_label = NULL`);
  });
}
