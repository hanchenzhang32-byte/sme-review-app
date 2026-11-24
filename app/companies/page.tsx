import Link from "next/link";
import { getDb } from "@/lib/db";
import { searchCompanies } from "@/lib/companies";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string; risk?: string }> };

export default async function CompaniesPage({ searchParams }: Props) {
  const { q = "", risk = "" } = await searchParams;
  const highOnly = risk === "high";
  const rows = await searchCompanies(await getDb(), q, highOnly);
  return (
    <>
      <h1>Companies</h1>
      <p className="lead">Search by name or company number. Sorted by model risk, highest first.</p>
      <form className="search" action="/companies">
        <input type="search" name="q" defaultValue={q} placeholder="Name or company number" aria-label="Search" />
        <label>
          <input type="checkbox" name="risk" value="high" defaultChecked={highOnly} /> Riskiest 10% only
        </label>
        <button type="submit">Search</button>
      </form>
      {rows.length === 0 ? (
        <p className="muted">No companies found.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Sector</th>
              <th>Year end</th>
              <th className="num">Net assets</th>
              <th className="num">Risk percentile</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.filing_id}>
                <td>
                  <Link href={`/companies/${r.company_number}`}>{r.name}</Link>
                  <div className="muted">{r.company_number}</div>
                </td>
                <td>{r.sector}</td>
                <td className="date">{r.period_end}</td>
                <td className="num">{money(r.net_assets)}</td>
                <td className="num">{r.risk_percentile.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length === 50 && <p className="muted">Showing the first 50. Search to narrow it down.</p>}
    </>
  );
}
