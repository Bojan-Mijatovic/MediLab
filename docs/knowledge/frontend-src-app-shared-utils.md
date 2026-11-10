# frontend/src/app/shared/utils

Shared helpers of the Angular frontend. `numbers.ts` formats and parses numbers the way the laboratory reads them: Italian format with a decimal comma and the number of decimals of each test. It is used by the result entry page, the report view and the exam catalog.

**Key files**:
- `numbers.ts`: `formatDecimal()` (number to Italian text, e.g. `1.35` → `"1,35"`), `parseDecimal()` (text with comma or dot to number, `NaN` if not a plain decimal; added by LAB-23), `rangeLabel()` (reference range as printed on the report).

**People who know it**: Francesca Lombardi (678546d frontend skeleton), Bojan Mijatovic (merged LAB-23, a427822).

## Known issues

### LAB-23: Values typed with a decimal comma saved without decimals
- See [frontend-src-app-features-results.md](frontend-src-app-features-results.md#lab-23-values-typed-with-a-decimal-comma-saved-without-decimals). The fix added `parseDecimal()` here (commit 19a3c24, merged as a427822); parse typed numbers with it, never with `parseFloat`.
