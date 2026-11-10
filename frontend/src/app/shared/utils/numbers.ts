// Numbers as the laboratory reads them: Italian format (decimal comma), with the decimals of the test.

/** 1.35 → "1,35" (with exactly `decimals` decimals); '' when there is no value. */
export function formatDecimal(value: number | null | undefined, decimals: number): string {
  if (value === null || value === undefined) return '';
  return Number(value).toLocaleString('it-IT', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false });
}

/** "0,95" or "0.95" → 0.95 (the inverse of formatDecimal); NaN when the text is not a plain decimal number. */
export function parseDecimal(text: string | null | undefined): number {
  const t = String(text ?? '').trim();
  if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
}

/** Reference range as printed on the report: "0,70 – 1,20", "≤ 200", "≥ 3,5"; '' without bounds. */
export function rangeLabel(min: number | null, max: number | null, decimals: number): string {
  if (min !== null && max !== null) return `${formatDecimal(min, decimals)} – ${formatDecimal(max, decimals)}`;
  if (max !== null) return `≤ ${formatDecimal(max, decimals)}`;
  if (min !== null) return `≥ ${formatDecimal(min, decimals)}`;
  return '';
}
