import Link from "next/link";
import { notFound } from "next/navigation";
import { computeAlerts } from "@/lib/alerts";
import { getCompany, getIssues } from "@/lib/companies";
import { getDb } from "@/lib/db";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ number: string }> };

const ROWS: [string, string, string][] = [
  ["Cash", "prior_cash", "cash"],
  ["Current assets", "prior_current_assets", "current_assets"],
  ["Fixed assets", "prior_fixed_assets", "fixed_assets"],
  ["Creditors due within one year", "prior_creditors_within_1y", "creditors_within_1y"],
  ["Creditors due after one year", "prior_creditors_after_1y", "creditors_after_1y"],
  // Worked out from the two lines above, because many filings tag net current liabilities without a minus sign
  ["Working capital (current assets minus creditors due within one year)", "prior_working_capital", "working_capital"],
  ["Net assets (sign checked)", "prior_net_assets", "net_assets"],
];

export default async function CompanyPage({ params }: Props) {
  const { number } = await params;
  const db = await getDb();
  const c = await getCompany(db, decodeURIComponent(number));
  if (!c) notFound();
  const issues = await getIssues(db, c.filing_id);
  const alerts = computeAlerts(c);
  const diff = (a: number | null, b: number | null) => (a === null || b === null ? null : a - b);
  const values: Record<string, number | null> = {
    ...(c as unknown as Record<string, number | null>),
    working_capital: diff(c.current_assets, c.creditors_within_1y),
    prior_working_capital: diff(c.prior_current_assets, c.prior_creditors_within_1y),
  };

  return (
    <>
      <p><Link href="/companies">← Companies</Link></p>
      <h1>{c.name}</h1>
      <p className="lead">
        {c.company_number} · {c.sector}
        {c.incorporation_date && <> · incorporated {c.incorporation_date}</>}
        {c.account_category && <> · {c.account_category.toLowerCase()} accounts</>}
      </p>

      <div className="cards">
        <div className="card">
          <div className="num">{c.risk_percentile.toFixed(1)}</div>
          <div className="label">risk percentile (model score {c.risk_score.toFixed(3)})</div>
        </div>
        <div className="card">
          <div className="num">{money(c.net_assets)}</div>
          <div className="label">net assets at {c.period_end}</div>
        </div>
      </div>

      <h2>Alerts</h2>
      {alerts.length === 0 ? (
        <p className="muted">No alerts.</p>
      ) : (
        <ul className="alerts">
          {alerts.map((a) => (
            <li key={a.code} className={`alert ${a.level}`}>
              <span className={`badge ${a.level}`}>{a.level}</span> <strong>{a.title}</strong>
              {a.reason}
            </li>
          ))}
        </ul>
      )}

      <h2>Balance sheet</h2>
      <table>
        <thead>
          <tr>
            <th></th>
            <th className="num">{c.prior_period_end}</th>
            <th className="num">{c.period_end}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([name, prior, current]) => (
            <tr key={name}>
              <td>{name}</td>
              <td className="num">{money(values[prior])}</td>
              <td className="num">{money(values[current])}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Data quality checks</h2>
      {issues.length === 0 ? (
        <p className="muted">No issues found by the checks for this filing.</p>
      ) : (
        <ul>
          {issues.map((i) => (
            <li key={i.check_name}>
              <code>{i.check_name}</code> {i.detail}
            </li>
          ))}
        </ul>
      )}
      <p className="muted">
        The risk score was made from last year&apos;s figures only. This year&apos;s figures are shown so you can see
        what happened.
      </p>
    </>
  );
}
