import type { PGlite } from "@electric-sql/pglite";
import { isItem } from "./items";

export type ReviewInput = { itemId: number; label: string; reviewer: string; note: string | null };

export type Validation =
  | { ok: true; value: ReviewInput }
  | { ok: false; errors: Record<string, string> };

/** Check a review form before anything touches the database. */
export function validateReview(raw: {
  itemId: unknown;
  label: unknown;
  reviewer: unknown;
  note: unknown;
}): Validation {
  const errors: Record<string, string> = {};
  const itemId = Number(raw.itemId);
  if (!Number.isInteger(itemId) || itemId <= 0) errors.itemId = "Unknown item.";

  const label = typeof raw.label === "string" ? raw.label.trim() : "";
  if (!isItem(label)) errors.label = "Pick one of the standard items.";

  const reviewer = typeof raw.reviewer === "string" ? raw.reviewer.trim() : "";
  if (reviewer.length < 2) errors.reviewer = "Enter your name (at least 2 letters).";
  else if (reviewer.length > 60) errors.reviewer = "Name is too long.";

  const noteText = typeof raw.note === "string" ? raw.note.trim() : "";
  if (noteText.length > 500) errors.note = "Keep the note under 500 characters.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { itemId, label, reviewer, note: noteText === "" ? null : noteText } };
}

export type ReviewItem = {
  item_id: number;
  tag: string;
  dimensions: string;
  facts: number;
  llm_label: string;
  confidence: number;
  rule_label: string | null;
  status: "open" | "reviewed";
  final_label: string | null;
};

export type ReviewRecord = {
  review_id: number;
  item_id: number;
  tag: string;
  dimensions: string;
  decision: "confirmed" | "corrected";
  old_label: string;
  new_label: string;
  reviewer: string;
  note: string | null;
  created_at: string;
};

/** Open items first, then the ones that cover the most figures. */
export async function getQueue(db: PGlite): Promise<ReviewItem[]> {
  const { rows } = await db.query<ReviewItem>(
    `SELECT * FROM review_items ORDER BY (status = 'open') DESC, facts DESC, item_id`,
  );
  return rows;
}

export async function getLog(db: PGlite, limit = 200): Promise<ReviewRecord[]> {
  const { rows } = await db.query<ReviewRecord>(
    `SELECT r.review_id, r.item_id, i.tag, i.dimensions, r.decision, r.old_label, r.new_label,
            r.reviewer, r.note, to_char(r.created_at, 'YYYY-MM-DD HH24:MI') AS created_at
     FROM mapping_reviews r JOIN review_items i USING (item_id)
     ORDER BY r.review_id DESC
     LIMIT $1`,
    [limit],
  );
  return rows;
}

/**
 * Save a decision. The item and the audit log change together in one transaction, and the old
 * label is read inside it, so two people reviewing the same item cannot lose each other's change.
 */
export async function applyReview(db: PGlite, input: ReviewInput) {
  return db.transaction(async (tx) => {
    const found = await tx.query<{ llm_label: string; final_label: string | null }>(
      `SELECT llm_label, final_label FROM review_items WHERE item_id = $1 FOR UPDATE`,
      [input.itemId],
    );
    const item = found.rows[0];
    if (!item) throw new Error(`Item ${input.itemId} does not exist.`);

    const oldLabel = item.final_label ?? item.llm_label;
    const decision = input.label === oldLabel ? "confirmed" : "corrected";

    const saved = await tx.query<ReviewRecord>(
      `INSERT INTO mapping_reviews (item_id, decision, old_label, new_label, reviewer, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING review_id, item_id, decision, old_label, new_label, reviewer, note`,
      [input.itemId, decision, oldLabel, input.label, input.reviewer, input.note],
    );
    await tx.query(`UPDATE review_items SET status = 'reviewed', final_label = $2 WHERE item_id = $1`, [
      input.itemId,
      input.label,
    ]);
    return saved.rows[0];
  });
}
