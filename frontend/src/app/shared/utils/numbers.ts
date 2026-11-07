// Numbers as the laboratory reads them: Italian format (decimal comma), with the decimals of the test.

/** 1.35 → "1,35" (with exactly `decimals` decimals); '' when there is no value. */
export function formatDecimal(value: number | null | undefined, decimals: number): string {
  if (value === null || value === undefined) return '';
  return Number(value).toLocaleString('it-IT', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false });
}

/**
 * "1,35" or "1.35" → 1.35; NaN when the text is not just a number (LAB-21: parseFloat would cut "1,35" to 1
 * and "1,35abc" to 1.35 without any error).
 */
export function parseDecimal(text: string | null | undefined): number {
  const normalized = String(text ?? '').trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
}

/** Reference range as printed on the report: "0,70 – 1,20", "≤ 200", "≥ 3,5"; '' without bounds. */
export function rangeLabel(min: number | null, max: number | null, decimals: number): string {
  if (min !== null && max !== null) return `${formatDecimal(min, decimals)} – ${formatDecimal(max, decimals)}`;
  if (max !== null) return `≤ ${formatDecimal(max, decimals)}`;
  if (min !== null) return `≥ ${formatDecimal(min, decimals)}`;
  return '';
}
