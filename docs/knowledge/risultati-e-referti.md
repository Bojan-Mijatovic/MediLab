# Risultati e referti

Results of the test requests and the report (referto). At **Inserimento risultati** (`/richieste/:id/risultati`) the operator types a value for each test of a request; the backend rounds it to the decimals of the catalog and flags it **L** (below the range), **H** (above) or **N** (inside, bounds included) against the test's reference range for the patient's sex. When every test has a value the request can be validated, and the **Referto** (`/referti/:id`) shows the values with their ranges and flags. The other apps of the suite read validated results through a per-patient results API.

**Code paths**: `backend/src/main/java/com/medilab/result`, `frontend/src/app/features/results`, `frontend/src/app/features/reports`

**Key files**:
- `backend/src/main/java/com/medilab/result/Flags.java`: picks the reference range by sex (`range`) and computes the L / H / N flag (`flag`)
- `backend/src/main/java/com/medilab/result/ResultService.java`: saves or corrects values (rounding and flag), validates a request, builds the result sheet and the report, and the per-patient results
- `backend/src/main/java/com/medilab/result/ResultController.java`: the results REST API (`GET`/`PUT /api/orders/{id}/results`, `POST /api/orders/{id}/validate`, `GET /api/orders/{id}/report`)
- `backend/src/main/java/com/medilab/result/PatientResultController.java`: results of a patient for the other apps (`GET /api/patients/{fiscalCode}/results`)
- `frontend/src/app/features/results/result-entry.component.ts`: the Inserimento risultati screen
- `frontend/src/app/features/results/result-api.service.ts`: frontend client of the results API
- `frontend/src/app/features/reports/report-view.component.ts`: the Referto screen (`/referti/:id`), prints values and ranges with the number helpers of `shared/utils/numbers.ts`

**People who know it**: Giorgio Esposito (LAB-7, LAB-8, LAB-11, LAB-14, LAB-15: results backend, reference ranges, validation, results API), Francesca Lombardi (LAB-7, LAB-17, LAB-20: Inserimento risultati and Referto screens), Bojan-Mijatovic (LAB-23: decimal comma in result values)

## Known issues

### LAB-17: Referto prints values with a dot and without decimals
- **Type**: bug
- **Resolved**: 2026-09-15 by Francesca Lombardi (commit `6b79cd7`; ticket closed in Jira as Done)
- **Symptom**: the Referto (`/referti/:id`) printed result values as raw numbers, with a decimal point and without the decimals of the test (e.g. Creatinina `2.5`, TSH `2.1`, a value of `1` printed as `1`), while the reference ranges on the same row were printed in Italian format with the decimals of the test (`0,70 – 1,20`, `0,27 – 4,20`). The ward asked for the same format for values and ranges.
- **Search terms**: `Referto`, `/referti/:id`, `ReportViewComponent`, `report-view.component.ts`, `formatDecimal`, `rangeLabel`, `virgola decimale`, `punto invece della virgola`, `valore stampato con il punto`, `decimali del referto`, `decimali mancanti`, `Creatinina 2.5`, `decimal comma`, `decimal point on report`, `report value format`, `values printed without decimals`, `value format differs from reference range`
- **Root cause**: `ReportViewComponent` printed `row.value` directly in the template (`{{ row.value }}`), so Angular rendered the raw JavaScript number (dot, no trailing zeros), while the range column already went through `rangeLabel`, which formats with `formatDecimal` in `it-IT` with `row.decimals` (**confirmed**: commit `6b79cd7` and the comment by Francesca Lombardi in LAB-17).
- **Fix**: the value column now calls a new `value(row)` method that returns `formatDecimal(row.value, row.decimals)` (from `frontend/src/app/shared/utils/numbers.ts`), so values print as `2,50`, `1,00` like the reference range (commit `6b79cd7`, file `frontend/src/app/features/reports/report-view.component.ts`).
- **How to verify**: open the Referto of a REFERTATA request with a Creatinina (2 decimals) of 2.5: the value column shows `2,50` and the range `0,70 – 1,20`; a row without a value shows an empty cell (`formatDecimal` returns `''` for null).
- **Prevent recurrence**: **assumed** (not in the ticket or commit): any other screen or export that shows a result value should go through `formatDecimal` with the test's decimals instead of printing the number directly.
- **Related**: LAB-7 (introduced the Referto), LAB-23 (the input side: parsing result values typed with a decimal comma at Inserimento risultati, commit `a427822`; **assumed** related by topic only, not by cause)

### LAB-15: Results API returns results not validated yet
- **Type**: bug
- **Resolved**: 2026-08-11 by Giorgio Esposito (commit `5384b48`; ticket closed in Jira as Done)
- **Symptom**: MediFarma showed a renal warning for a creatinine (CREA) that the laboratory had entered by mistake and corrected before validating it. The per-patient results API for the other apps of the suite (`GET /api/patients/{fiscalCode}/results?exam=CREA`) returned values that were only entered at Inserimento risultati and not validated yet. Found in acceptance testing (label `COLLAUDO`).
- **Search terms**: `GET /api/patients/{fiscalCode}/results`, `results API`, `API risultati`, `PatientResultController`, `ResultService.ofPatient`, `MediFarma`, `creatinina`, `creatinine`, `CREA`, `renal check`, `controllo renale`, `avviso renale`, `risultato non validato`, `valore corretto prima della validazione`, `unvalidated result returned`, `results API returns results not validated`, `wrong renal warning in MediFarma`, `validated`
- **Root cause**: `ResultService.ofPatient` (introduced by LAB-14) loaded the patient's results with `ResultRepository.findByOrderIdIn`, which returns every saved result whether validated or not, although the API is meant to give only validated results (as the `PatientResultController` Javadoc states); so a value typed at Inserimento risultati was visible to MediFarma before the laboratory validated it, including values later corrected (**confirmed**: commit `5384b48` and the comment by Giorgio Esposito in LAB-15).
- **Fix**: the repository query was replaced by `findByOrderIdInAndValidatedTrue`, and `ResultService.ofPatient` uses it, so the API returns only results with `validated = true`; `ResultServiceTest.patientResultsAreValidatedAndCarryTheirUnit` now checks that a value saved but not validated is not returned (commit `5384b48`, files `backend/src/main/java/com/medilab/result/ResultRepository.java`, `backend/src/main/java/com/medilab/result/ResultService.java`, `backend/src/test/java/com/medilab/result/ResultServiceTest.java`).
- **How to verify**: run `ResultServiceTest.patientResultsAreValidatedAndCarryTheirUnit`; or save a CREA value for a request at Inserimento risultati without validating it, call `GET /api/patients/{fiscalCode}/results?exam=CREA` for that patient: the value is not listed; after VALIDA E REFERTA it appears.
- **Prevent recurrence**: **assumed** (not in the ticket or commit): any new query that exposes results outside the laboratory (other APIs, exports) should filter on `validated`; MediFarma may have cached or acted on unvalidated values read before the fix.
- **Related**: LAB-14 (introduced the results API for the other apps), FAR-14 (the MediFarma side: renal check warning for a creatinine the laboratory corrected), LAB-11 (validation rules of a request)

### LAB-11: Request with a missing value can be validated and reported
- **Type**: bug
- **Resolved**: 2026-07-07 by Giorgio Esposito (commit `39974c0`; ticket closed in Jira as Done)
- **Symptom**: at Inserimento risultati a request was validated (**VALIDA E REFERTA**) before every test had a value: RL-2026-00029 was validated before Potassio was entered, it became REFERTATA and the Referto was printed with an empty Potassio row.
- **Search terms**: `Inserimento risultati`, `/richieste/:id/risultati`, `Referto`, `/referti/:id`, `VALIDA E REFERTA`, `validate`, `POST /api/orders/{id}/validate`, `results: no value yet for`, `409`, `REFERTATA`, `Potassio`, `riga vuota nel referto`, `referto con valore mancante`, `validata senza tutti i risultati`, `empty row in report`, `report printed with a missing value`, `request validated before all results entered`
- **Root cause**: `ResultService.validate` validated every saved result and moved the request to REFERTATA without checking that each test of the request (`order.getExamCodes()`) had a result with a value, so a request with a missing value could be reported (**confirmed**: commit `39974c0` and the comment by Giorgio Esposito in LAB-11).
- **Fix**: `ResultService.validate` now collects the tests of the request that have no result or a result without a value and, if any, rejects the validation with a `ConflictException` (HTTP 409) `results: no value yet for <codes>` (codes sorted, comma separated); the Inserimento risultati screen shows the API error. Test `ResultServiceTest.validationNeedsAValueForEveryTest` added (commit `39974c0`, files `backend/src/main/java/com/medilab/result/ResultService.java`, `backend/src/test/java/com/medilab/result/ResultServiceTest.java`).
- **How to verify**: run `ResultServiceTest.validationNeedsAValueForEveryTest`; or, on a request IN_LAVORAZIONE, save a value for only some tests and press VALIDA E REFERTA: the request is not reported and the error `results: no value yet for …` lists the missing tests; after entering all values the validation succeeds and opens the Referto.
- **Prevent recurrence**: **assumed** (not in the ticket or commit): requests already REFERTATA with a missing value before the fix are not corrected by this change and would need to be checked by hand.
- **Related**: LAB-7 (introduced results entry, validation and the Referto)

### LAB-8: Women's results flagged with the male reference range
- **Type**: bug
- **Resolved**: 2026-06-09 by Giorgio Esposito (commit `c0c6046`; ticket closed in Jira as Done)
- **Symptom**: a woman's Emoglobina of 12,4 g/dL is flagged **L** although it is inside the female range (12,0 – 15,5); the Referto also shows the male range 13,5 – 17,5 as reference range. Every female patient got the male range and flags.
- **Search terms**: `Risultati`, `Referto`, `Inserimento risultati`, `/richieste/:id/risultati`, `/referti/:id`, `Emoglobina`, `flag L`, `flag H`, `valori di riferimento`, `range di riferimento`, `intervallo di riferimento sbagliato`, `risultato segnalato basso`, `donna range maschile`, `wrong reference range`, `female patient flagged with male range`, `result flagged low for a woman`, `sex F`, `FEMALE`, `Flags.range`
- **Root cause**: `Flags.range` chose the female range only when the sex was `"FEMALE"`, but MediAgenda registers the sex as `"M"` / `"F"` (its PatientRequest) and the order keeps that copy, so the comparison never matched and every patient got the male range (**confirmed**: comment by Giorgio Esposito in LAB-8 and commit `c0c6046`).
- **Fix**: `Flags.range` now compares the sex with `"F"` (`"F".equalsIgnoreCase(sex)`), so both the flag computed when values are saved and the range shown on the sheet and the Referto use the female bounds for women; a test for both sexes was added, `ResultServiceTest.flagsWithTheRangeOfThePatientsSex` (commit `c0c6046`, files `backend/src/main/java/com/medilab/result/Flags.java`, `backend/src/test/java/com/medilab/result/ResultServiceTest.java`).
- **How to verify**: run `ResultServiceTest.flagsWithTheRangeOfThePatientsSex`; or, for a request of a female patient, enter a value inside the female range but below the male one (e.g. Emoglobina 12,4 g/dL) at Inserimento risultati: it is flagged N and the Referto shows the female range (12,0 – 15,5).
- **Prevent recurrence**: **assumed** (not in the ticket or commit): the flag is stored when a value is saved, so results of women saved before the fix may still carry the male-range flag until the value is saved again; any other code that reads the patient's sex must use MediAgenda's `M` / `F` codes.
- **Related**: LAB-7 (introduced results with reference ranges by sex, validation and the report)
