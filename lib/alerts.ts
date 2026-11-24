import { money, pct } from "./format";

export type Snapshot = {
  cash: number | null;
  current_assets: number | null;
  creditors_within_1y: number | null;
  net_assets: number | null;
  net_assets_as_filed: number | null;
  prior_net_assets: number | null;
  risk_percentile: number;
};

export type Alert = {
  code: string;
  level: "high" | "medium" | "low" | "info";
  title: string;
  reason: string;
};

const ORDER = { high: 0, medium: 1, low: 2, info: 3 };

/**
 * Early warning alerts for one company. Every alert carries a reason in plain words with the
 * numbers behind it, so a credit analyst can check it against the accounts.
 */
export function computeAlerts(s: Snapshot): Alert[] {
  const alerts: Alert[] = [];
  const na = s.net_assets;
  const prior = s.prior_net_assets;

  if (na !== null && na < 0) {
    if (prior !== null && prior > 0) {
      alerts.push({
        code: "net_assets_turned_negative",
        level: "high",
        title: "Net assets turned negative",
        reason: `Net assets went from ${money(prior)} last year to ${money(na)} this year, so liabilities now exceed assets.`,
      });
    } else {
      alerts.push({
        code: "negative_net_assets",
        level: "high",
        title: "Negative net assets",
        reason: `Net assets are ${money(na)}: liabilities exceed assets.`,
      });
    }
  } else if (na !== null && prior !== null && prior > 0 && na < prior * 0.5) {
    alerts.push({
      code: "net_assets_halved",
      level: "medium",
      title: "Net assets more than halved",
      reason: `Net assets fell by ${pct((1 - na / prior) * 100)}, from ${money(prior)} to ${money(na)}.`,
    });
  }

  const ca = s.current_assets;
  const cl = s.creditors_within_1y;
  if (ca !== null && cl !== null && cl > ca) {
    alerts.push({
      code: "net_current_liabilities",
      level: "medium",
      title: "Short-term debts exceed current assets",
      reason: `Creditors due within one year (${money(cl)}) are ${money(cl - ca)} more than current assets (${money(ca)}).`,
    });
  }

  if (s.cash !== null && cl !== null && cl > 0 && s.cash / cl < 0.1) {
    alerts.push({
      code: "low_cash",
      level: "low",
      title: "Low cash cover",
      reason: `Cash (${money(s.cash)}) covers ${pct((s.cash / cl) * 100, 1)} of creditors due within one year.`,
    });
  }

  if (s.risk_percentile >= 90) {
    alerts.push({
      code: "high_model_risk",
      level: "medium",
      title: "High model risk",
      reason: `Using only last year's figures, the distress model puts this company in the riskiest 10% of the test set (percentile ${s.risk_percentile.toFixed(1)}).`,
    });
  }

  if (na !== null && s.net_assets_as_filed !== null && na !== s.net_assets_as_filed) {
    alerts.push({
      code: "sign_fixed",
      level: "info",
      title: "Sign corrected",
      reason: `The filing tagged net assets as ${money(s.net_assets_as_filed)} without a minus sign; the balance sheet adds up to ${money(na)}, so that figure is used.`,
    });
  }

  return alerts.sort((a, b) => ORDER[a.level] - ORDER[b.level]);
}
