"use client";

import { useActionState, useEffect, useState } from "react";
import { ITEMS } from "@/lib/items";
import { reviewMapping, type ReviewState } from "./actions";

const initial: ReviewState = { ok: false, errors: {} };

export function ReviewForm({ itemId, suggested }: { itemId: number; suggested: string }) {
  const [state, formAction, pending] = useActionState(reviewMapping, initial);
  const [reviewer, setReviewer] = useState("");

  // Remember the reviewer's name in this browser, and keep every row on the page in step,
  // so it only needs typing once
  useEffect(() => {
    const load = () => {
      try {
        setReviewer(window.localStorage.getItem("reviewer") ?? "");
      } catch {
        // storage can be blocked; the field still works
      }
    };
    load();
    window.addEventListener("reviewer-change", load);
    return () => window.removeEventListener("reviewer-change", load);
  }, []);

  function changeReviewer(value: string) {
    setReviewer(value);
    try {
      window.localStorage.setItem("reviewer", value);
      window.dispatchEvent(new Event("reviewer-change"));
    } catch {}
  }

  return (
    <form action={formAction} className="review-form">
      <input type="hidden" name="itemId" value={itemId} />
      <div className="row">
        <select name="label" defaultValue={suggested} aria-label="Standard item">
          {Object.entries(ITEMS).map(([code, label]) => (
            <option key={code} value={code}>{label}</option>
          ))}
        </select>
      </div>
      <div className="row">
        <input
          type="text"
          name="reviewer"
          placeholder="Your name"
          value={reviewer}
          onChange={(e) => changeReviewer(e.target.value)}
          aria-label="Reviewer"
        />
        <input type="text" name="note" placeholder="Note (optional)" aria-label="Note" />
        <button type="submit" disabled={pending}>{pending ? "Saving" : "Save"}</button>
      </div>
      {Object.values(state.errors).map((e) => (
        <span key={e} className="error">{e}</span>
      ))}
      {state.ok && state.message && <span className="ok">{state.message}</span>}
    </form>
  );
}
