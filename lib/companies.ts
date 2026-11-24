import type { PGlite } from "@electric-sql/pglite";

export type CompanyListRow = {
  filing_id: number;
  company_number: string;
  name: string;
  sector: string;
  period_end: string;
  net_assets: number | null;
  risk_percentile: number;
};

export type Company = CompanyListRow & {
  incorporation_date: string | null;
  account_category: string | null;
  prior_period_end: string;
  cash: number | null;
  current_assets: number | null;
  fixed_assets: number | null;
  creditors_within_1y: number | null;
  creditors_after_1y: number | null;
  net_current_assets: number | null;
  net_assets_as_filed: number | null;
  prior_cash: number | null;
  prior_current_assets: number | null;
  prior_fixed_assets: number | null;
  prior_creditors_within_1y: number | null;
  prior_creditors_after_1y: number | null;
  prior_net_current_assets: number | null;
  prior_net_assets: number | null;
  risk_score: number;
};

export type Issue = { check_name: string; detail: string | null };

/** Escape % and _ so a search for "100%" means the text, not a wildcard. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export async function searchCompanies(
  db: PGlite,
  q: string,
  highRiskOnly: boolean,
  limit = 50,
): Promise<CompanyListRow[]> {
  const term = q.trim();
  const { rows } = await db.query<CompanyListRow>(
    `SELECT filing_id, company_number, name, sector, period_end::text AS period_end,
            net_assets, risk_percentile
     FROM companies
     WHERE ($1 = '' OR name ILIKE $2 OR company_number = upper($1))
       AND (NOT $3::boolean OR risk_percentile >= 90)
     ORDER BY risk_percentile DESC, name
     LIMIT $4`,
    [term, likePattern(term), highRiskOnly, limit],
  );
  return rows;
}

/** Latest filing for a company number, or null. */
export async function getCompany(db: PGlite, companyNumber: string): Promise<Company | null> {
  const { rows } = await db.query<Company>(
    `SELECT filing_id, company_number, name, sector, account_category, risk_score, risk_percentile,
            incorporation_date::text AS incorporation_date, period_end::text AS period_end,
            prior_period_end::text AS prior_period_end,
            cash, current_assets, fixed_assets, creditors_within_1y, creditors_after_1y,
            net_current_assets, net_assets_as_filed, net_assets,
            prior_cash, prior_current_assets, prior_fixed_assets, prior_creditors_within_1y,
            prior_creditors_after_1y, prior_net_current_assets, prior_net_assets
     FROM companies WHERE company_number = $1
     ORDER BY period_end DESC LIMIT 1`,
    [companyNumber.toUpperCase()],
  );
  return rows[0] ?? null;
}

export async function getIssues(db: PGlite, filingId: number): Promise<Issue[]> {
  const { rows } = await db.query<Issue>(
    `SELECT check_name, detail FROM data_issues WHERE filing_id = $1 ORDER BY check_name`,
    [filingId],
  );
  return rows;
}

export async function getSummary(db: PGlite) {
  const { rows } = await db.query<{
    companies: number;
    high_risk: number;
    negative_now: number;
    open_items: number;
    reviewed_items: number;
  }>(
    `SELECT (SELECT count(*)::int FROM companies) AS companies,
            (SELECT count(*)::int FROM companies WHERE risk_percentile >= 90) AS high_risk,
            (SELECT count(*)::int FROM companies WHERE net_assets < 0) AS negative_now,
            (SELECT count(*)::int FROM review_items WHERE status = 'open') AS open_items,
            (SELECT count(*)::int FROM review_items WHERE status = 'reviewed') AS reviewed_items`,
  );
  return rows[0];
}
