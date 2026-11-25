import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { resetReviews, reviewsInLastDay } from "../lib/demo";
import { insertRows } from "../lib/load";
import { applyReview, getLog, getQueue } from "../lib/review";

describe("demo reset (real Postgres in memory)", () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await PGlite.create();
    await db.exec(readFileSync("db/schema.sql", "utf8"));
    await insertRows(db, "review_items", ["tag", "dimensions", "facts", "llm_label", "confidence", "rule_label"], [
      { tag: "Debtors", dimensions: "", facts: "10", llm_label: "none", confidence: "0.9", rule_label: "debtors" },
      { tag: "Cash", dimensions: "", facts: "5", llm_label: "cash", confidence: "0.7", rule_label: null },
    ]);
  });

  it("counts the reviews made in the last day", async () => {
    expect(await reviewsInLastDay(db)).toBe(0);
    await applyReview(db, { itemId: 1, label: "debtors", reviewer: "A", note: null });
    await applyReview(db, { itemId: 2, label: "cash", reviewer: "B", note: null });
    expect(await reviewsInLastDay(db)).toBe(2);
  });

  it("clears the log and reopens every item", async () => {
    await applyReview(db, { itemId: 1, label: "debtors", reviewer: "A", note: null });
    await resetReviews(db);
    expect(await getLog(db)).toEqual([]);
    const queue = await getQueue(db);
    expect(queue.every((i) => i.status === "open" && i.final_label === null)).toBe(true);
  });
});
