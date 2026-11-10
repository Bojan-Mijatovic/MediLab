# frontend/src/app/features/results

The "Inserimento risultati" page of the Angular frontend (route `/richieste/<id>/risultati`). It loads the result sheet of a request, shows one text field per test with its unit and reference range, and lets the technician type the values from the keyboard (Enter moves to the next field; on the last field it saves). SALVA stores the values and gets the flags back from the backend; VALIDA E REFERTA signs the report and opens it in `/referti/<id>`.

**Key files**:
- `result-entry.component.ts`: the page; holds the typed text per test code (`values`), converts it to numbers in `save()` / `toNumber()`, and refills the fields with Italian-formatted values in `show()` after every load or save.
- `result-api.service.ts`: HTTP calls for the result sheet, saving values and validating the report.

**Related code**: `frontend/src/app/shared/utils/numbers.ts` (`formatDecimal`, `parseDecimal`, `rangeLabel`), see [frontend-src-app-shared-utils.md](frontend-src-app-shared-utils.md). Browser test: `e2e/tests/LAB-23.spec.ts`.

**People who know it**: Francesca Lombardi (LAB-7 914e1a6, LAB-20 b774faf; LAB-17 6b79cd7 added the comma display), Bojan Mijatovic (merged LAB-23, a427822). Giorgio Esposito knows the backend side of results (per the LAB-23 ticket).

## Known issues

### LAB-23: Values typed with a decimal comma saved without decimals
- **Resolved**: 2026-11-10 by Bojan Mijatovic (merged PR #2, https://github.com/Bojan-Mijatovic/MediLab/pull/2, commit a427822 on main). Fix written by the Ticket Intelligence Agent.
- **Symptom**: in Inserimento risultati, a value typed with the Italian decimal comma (e.g. `0,95` for creatinine CREA) was saved as `0`. Pressing SALVA a second time, without touching anything, also cut the decimals off values that had been saved correctly (e.g. `4,2` became `4`). Reproduced by `e2e/tests/LAB-23.spec.ts`: `Expected: 0.95, Received: 0`.
- **Root cause** (**confirmed**: commit 19a3c24 / a427822 and the AI analysis comment of 2026-11-10 on the ticket): `toNumber()` in `result-entry.component.ts` used `parseFloat`, which stops at the comma, so `parseFloat("0,95")` is `0`. `show()` refills every field with `formatDecimal()` (locale `it-IT`, comma), and `save()` re-sends every non-empty field, so a second SALVA truncated already-stored values too.
  - Why it started (from the ticket's analysis, not re-verified): LAB-20 (b774faf, 2026-10-27) changed the field from `type=number` to `type="text" inputmode="decimal"`, so the browser no longer converted the typed number; LAB-17 (6b79cd7) had introduced the comma display; LAB-18 (82e9c37) made creatinine 2 decimals, which made the effect bigger.
- **Fix**: new shared `parseDecimal()` in `frontend/src/app/shared/utils/numbers.ts` accepts a comma or a dot as decimal separator (the inverse of `formatDecimal`) and returns `NaN` for anything else, which triggers the existing "Valore non numerico." error; `toNumber()` now uses it (commit 19a3c24, merged as a427822). Regression test `e2e/tests/LAB-23.spec.ts` (commit 6ddd3da). `save()` still re-sends all filled fields; that is harmless now because formatted values parse back unchanged.
- **How to verify**: run the Playwright test `e2e/tests/LAB-23.spec.ts`; or by hand, type `0,95` for CREA and `4,2` for K, press SALVA twice, and check that the request body sends `0.95` / `4.2` both times and the fields still show `0,95` / `4,2`.
- **Prevent recurrence**:
  - Every number field must go through the shared helpers in `shared/utils/numbers.ts` (review rule proposed in the ticket).
  - Not done (per commit message): no frontend unit test for the `formatDecimal` / `parseDecimal` round trip, because the frontend has no unit-test files yet; the "send only changed fields" change in `save()` was not made.
  - **Assumed** (ticket hypothesis, not verified): results saved since 2026-10-27 may have truncated decimals, and wrong values may have reached MediFarma's renal check through LAB-14. A data check was suggested in the ticket.
- **Related**: LAB-20, LAB-17, LAB-18, LAB-14.
