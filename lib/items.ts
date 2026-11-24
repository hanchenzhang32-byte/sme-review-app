/** The 13 standard balance sheet items from the UK SME Financial Health project, plus "none". */
export const ITEMS: Record<string, string> = {
  cash: "Cash at bank and in hand",
  debtors: "Debtors",
  current_assets: "Current assets",
  fixed_assets: "Fixed assets",
  creditors_within_1y: "Creditors due within one year",
  creditors_after_1y: "Creditors due after one year",
  net_current_assets: "Net current assets",
  total_assets_less_cl: "Total assets less current liabilities",
  net_assets: "Net assets (equity)",
  prepayments_outside_ca: "Prepayments outside current assets",
  accruals_outside_cl: "Accruals outside current liabilities",
  provisions: "Provisions",
  employees: "Average number of employees",
  none: "Not a standard item (leave unmapped)",
};

export function isItem(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(ITEMS, code);
}
