import { describe, expect, it } from "vitest";
import { computeAlerts, type Snapshot } from "../lib/alerts";

const healthy: Snapshot = {
  cash: 50_000,
  current_assets: 120_000,
  creditors_within_1y: 60_000,
  net_assets: 200_000,
  net_assets_as_filed: 200_000,
  prior_net_assets: 180_000,
  risk_percentile: 40,
};

const codes = (s: Snapshot) => computeAlerts(s).map((a) => a.code);

describe("computeAlerts", () => {
  it("gives no alerts for a healthy company", () => {
    expect(computeAlerts(healthy)).toEqual([]);
  });

  it("flags net assets that turned negative and explains it with both years", () => {
    const alerts = computeAlerts({ ...healthy, net_assets: -5_000, net_assets_as_filed: -5_000 });
    expect(alerts[0].code).toBe("net_assets_turned_negative");
    expect(alerts[0].level).toBe("high");
    expect(alerts[0].reason).toContain("£180,000");
    expect(alerts[0].reason).toContain("-£5,000");
  });

  it("says negative, not turned negative, when last year was already negative", () => {
    const s = { ...healthy, net_assets: -5_000, net_assets_as_filed: -5_000, prior_net_assets: -1_000 };
    expect(codes(s)).toContain("negative_net_assets");
    expect(codes(s)).not.toContain("net_assets_turned_negative");
  });

  it("flags net assets that more than halved, but not a smaller fall", () => {
    expect(codes({ ...healthy, net_assets: 80_000, net_assets_as_filed: 80_000 })).toContain("net_assets_halved");
    expect(codes({ ...healthy, net_assets: 100_000, net_assets_as_filed: 100_000 })).not.toContain("net_assets_halved");
  });

  it("flags short-term debts above current assets with the gap in the reason", () => {
    const alerts = computeAlerts({ ...healthy, creditors_within_1y: 150_000 });
    const a = alerts.find((x) => x.code === "net_current_liabilities");
    expect(a?.reason).toContain("£30,000");
  });

  it("flags low cash cover below 10% only", () => {
    expect(codes({ ...healthy, cash: 5_000 })).toContain("low_cash");
    expect(codes({ ...healthy, cash: 6_000 })).not.toContain("low_cash");
  });

  it("does not guess when figures are missing", () => {
    const s = { ...healthy, cash: null, current_assets: null, prior_net_assets: null };
    expect(computeAlerts(s)).toEqual([]);
  });

  it("flags the riskiest 10% by the model", () => {
    expect(codes({ ...healthy, risk_percentile: 90 })).toContain("high_model_risk");
    expect(codes({ ...healthy, risk_percentile: 89.9 })).not.toContain("high_model_risk");
  });

  it("explains a sign correction", () => {
    const alerts = computeAlerts({ ...healthy, net_assets: -7_000, net_assets_as_filed: 7_000, prior_net_assets: -2_000 });
    expect(alerts.map((a) => a.code)).toEqual(["negative_net_assets", "sign_fixed"]);
    expect(alerts[1].reason).toContain("without a minus sign");
  });

  it("puts high alerts before medium, low and info", () => {
    const levels = computeAlerts({
      cash: 100,
      current_assets: 10_000,
      creditors_within_1y: 50_000,
      net_assets: -30_000,
      net_assets_as_filed: 30_000,
      prior_net_assets: 20_000,
      risk_percentile: 99,
    }).map((a) => a.level);
    expect(levels).toEqual(["high", "medium", "medium", "low", "info"]);
  });
});
