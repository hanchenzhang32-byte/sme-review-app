import { getDb } from "@/lib/db";
import { isDemo } from "@/lib/demo";
import { ITEMS } from "@/lib/items";
import { getLog } from "@/lib/review";

export const dynamic = "force-dynamic";

export default async function LogPage() {
  const log = await getLog(await getDb());
  return (
    <>
      <h1>Audit log</h1>
      <p className="lead">
        Every review decision, newest first. The app only ever adds rows here, never edits them
        {isDemo() ? "; on this public demo the whole log is cleared once a day." : "."}
      </p>
      {log.length === 0 ? (
        <p className="muted">No decisions yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Reviewer</th>
              <th>Tag</th>
              <th>Decision</th>
              <th>From</th>
              <th>To</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {log.map((r) => (
              <tr key={r.review_id}>
                <td>{r.created_at}</td>
                <td>{r.reviewer}</td>
                <td>
                  {r.tag}
                  {r.dimensions && <div><code>{r.dimensions}</code></div>}
                </td>
                <td>{r.decision}</td>
                <td>{ITEMS[r.old_label] ?? r.old_label}</td>
                <td>{ITEMS[r.new_label] ?? r.new_label}</td>
                <td>{r.note ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
