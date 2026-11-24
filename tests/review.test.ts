import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { insertRows } from "../lib/load";
import { applyReview, getLog, getQueue, validateReview } from "../lib/review";
import { likePattern } from "../lib/companies";

describe("validateReview", () => {
  it("accepts a good form and trims the text", () => {
    const r = validateReview({ itemId: "3", label: "cash", reviewer: "  Hanchen ", note: "" });
    expect(r).toEqual({ ok: true, value: { itemId: 3, label: "cash", reviewer: "Hanchen", note: null } });
  });

  it("rejects an unknown label, a missing name and a bad id", () => {
    const r = validateReview({ itemId: "abc", label: "profit", reviewer: " ", note: null });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["itemId", "label", "reviewer"]);
  });

  it("rejects a note over 500 characters", () => {
    const r = validateReview({ itemId: 1, label: "none", reviewer: "Al", note: "x".repeat(501) });
    expect(r.ok).toBe(false);
  });
});

describe("likePattern", () => {
  it("escapes wildcards so they are searched as text", () => {
    expect(likePattern("100%_A")).toBe("%100\\%\\_A%");
  });
});

describe("applyReview (real Postgres in memory)", () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await PGlite.create();
    await db.exec(readFileSync("db/schema.sql", "utf8"));
    await insertRows(db, "review_items", ["tag", "dimensions", "facts", "llm_label", "confidence", "rule_label"], [
      { tag: "Debtors", dimensions: "FinancialInstrumentCurrentNon-currentDimension=CurrentFinancialInstruments", facts: "1010", llm_label: "none", confidence: "0.9", rule_label: "debtors" },
      { tag: "CashCashEquivalents", dimensions: "", facts: "91", llm_label: "cash", confidence: "0.7", rule_label: null },
    ]);
  });

  it("records a correction and closes the item", async () => {
    const saved = await applyReview(db, { itemId: 1, label: "debtors", reviewer: "Hanchen", note: "rule is right" });
    expect(saved.decision).toBe("corrected");
    expect(saved.old_label).toBe("none");
    const item = (await getQueue(db)).find((i) => i.item_id === 1);
    expect(item?.status).toBe("reviewed");
    expect(item?.final_label).toBe("debtors");
  });

  it("records a confirmation when the reviewer keeps the LLM answer", async () => {
    const saved = await applyReview(db, { itemId: 2, label: "cash", reviewer: "Hanchen", note: null });
    expect(saved.decision).toBe("confirmed");
  });

  it("keeps every decision in the log, newest first, and compares with the last decision", async () => {
    await applyReview(db, { itemId: 2, label: "cash", reviewer: "A", note: null });
    const second = await applyReview(db, { itemId: 2, label: "none", reviewer: "B", note: "group figure" });
    expect(second.old_label).toBe("cash");
    const log = await getLog(db);
    expect(log.map((r) => r.reviewer)).toEqual(["B", "A"]);
  });

  it("changes nothing when the item does not exist", async () => {
    await expect(applyReview(db, { itemId: 99, label: "cash", reviewer: "A", note: null })).rejects.toThrow();
    expect(await getLog(db)).toHaveLength(0);
  });

  it("lists open items before reviewed ones", async () => {
    await applyReview(db, { itemId: 1, label: "debtors", reviewer: "A", note: null });
    const queue = await getQueue(db);
    expect(queue.map((i) => i.status)).toEqual(["open", "reviewed"]);
  });

  it("refuses an unknown decision at database level too", async () => {
    await expect(
      db.query(`INSERT INTO mapping_reviews (item_id, decision, old_label, new_label, reviewer) VALUES (1, 'maybe', 'a', 'b', 'c')`),
    ).rejects.toThrow();
  });
});
