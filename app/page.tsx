import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSummary } from "@/lib/companies";

export const dynamic = "force-dynamic";

export default async function Home() {
  const s = await getSummary(await getDb());
  return (
    <>
      <h1>SME Review</h1>
      <p className="lead">
        A small analyst tool on top of my UK SME Financial Health data: check the tag mappings an LLM was unsure
        about, and look at early warning alerts for each company with the reasons behind them.
      </p>
      <div className="cards">
        <div className="card"><div className="num">{s.open_items}</div><div className="label">mappings waiting for review</div></div>
        <div className="card"><div className="num">{s.reviewed_items}</div><div className="label">mappings reviewed</div></div>
        <div className="card"><div className="num">{s.companies.toLocaleString("en-GB")}</div><div className="label">companies (distress model test set)</div></div>
        <div className="card"><div className="num">{s.high_risk.toLocaleString("en-GB")}</div><div className="label">in the riskiest 10% by the model</div></div>
        <div className="card"><div className="num">{s.negative_now.toLocaleString("en-GB")}</div><div className="label">with negative net assets this year</div></div>
      </div>
      <h2>Start</h2>
      <ul>
        <li><Link href="/review">Review the open mappings</Link>, most used tags first.</li>
        <li><Link href="/companies?risk=high">See the highest risk companies</Link> and why they were flagged.</li>
      </ul>
      <p className="muted">
        Data: Companies House accounts registered 14 to 23 Nov 2026. Risk scores come from the gradient boosting model
        in the main project and were made without seeing this year&apos;s figures.
      </p>
    </>
  );
}
