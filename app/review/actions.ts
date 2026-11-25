"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { DEMO_DAILY_LIMIT, isDemo, reviewsInLastDay } from "@/lib/demo";
import { applyReview, validateReview } from "@/lib/review";

export type ReviewState = { ok: boolean; message?: string; errors: Record<string, string> };

export async function reviewMapping(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const checked = validateReview({
    itemId: formData.get("itemId"),
    label: formData.get("label"),
    reviewer: formData.get("reviewer"),
    note: formData.get("note"),
  });
  if (!checked.ok) return { ok: false, errors: checked.errors };

  try {
    const db = await getDb();
    if (isDemo() && (await reviewsInLastDay(db)) >= DEMO_DAILY_LIMIT) {
      return { ok: false, errors: { form: "The demo has had a lot of reviews today. Please try again tomorrow." } };
    }
    const saved = await applyReview(db, checked.value);
    revalidatePath("/review");
    revalidatePath("/review/log");
    revalidatePath("/");
    return { ok: true, message: `Saved: ${saved.decision} as ${saved.new_label}.`, errors: {} };
  } catch (err) {
    return { ok: false, errors: { form: err instanceof Error ? err.message : "Could not save." } };
  }
}
