const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** £12,345 or -£12,345; a dash for missing values. */
export function money(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  return gbp.format(value);
}

export function pct(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}
