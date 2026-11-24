import { getDb } from "@/lib/db";
import { ITEMS } from "@/lib/items";
import { getQueue } from "@/lib/review";
import { ReviewForm } from "./ReviewForm";

export const dynamic = "force-dynamic";

function label(code: string | null) {
  return code ? ITEMS[code] ?? code : "–";
}

export default async function ReviewPage() {
  const items = await getQueue(await getDb());
  const open = items.filter((i) => i.status === "open").length;
  return (
    <>
      <h1>Mapping review</h1>
      <p className="lead">
        {open} of {items.length} mappings are waiting. These are the tags where the LLM disagreed with a rule, gave a
        confidence below 0.6, or suggested a mapping the rules do not have. Confirm the suggestion or pick the right
        item; every decision goes into the audit log.
      </p>
      <table>
        <thead>
          <tr>
            <th>Tag and dimensions</th>
            <th className="num">Figures</th>
            <th>LLM said</th>
            <th>Rule says</th>
            <th>Decision</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.item_id}>
              <td>
                <strong>{item.tag}</strong>
                {item.dimensions && (
                  <div><code>{item.dimensions}</code></div>
                )}
                <div>
                  {item.status === "open" ? (
                    <span className="badge open">open</span>
                  ) : (
                    <span className="badge">reviewed: {label(item.final_label)}</span>
                  )}
                </div>
              </td>
              <td className="num">{item.facts.toLocaleString("en-GB")}</td>
              <td>
                {label(item.llm_label)}
                <div className="muted">confidence {item.confidence.toFixed(2)}</div>
              </td>
              <td>{label(item.rule_label)}</td>
              <td>
                <ReviewForm itemId={item.item_id} suggested={item.final_label ?? item.rule_label ?? item.llm_label} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
