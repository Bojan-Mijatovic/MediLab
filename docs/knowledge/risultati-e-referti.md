# Risultati e referti

Results of the test requests and the report (referto). At **Inserimento risultati** (`/richieste/:id/risultati`) the operator types a value for each test of a request; the backend rounds it to the decimals of the catalog and flags it **L** (below the range), **H** (above) or **N** (inside, bounds included) against the test's reference range for the patient's sex. When every test has a value the request can be validated, and the **Referto** (`/referti/:id`) shows the values with their ranges and flags. The other apps of the suite read validated results through a per-patient results API.

**Code paths**: `backend/src/main/java/com/medilab/result`, `frontend/src/app/features/results`

**Key files**:
- `backend/src/main/java/com/medilab/result/Flags.java`: picks the reference range by sex (`range`) and computes the L / H / N flag (`flag`)
- `backend/src/main/java/com/medilab/result/ResultService.java`: saves or corrects values (rounding and flag), validates a request, builds the result sheet and the report, and the per-patient results
- `backend/src/main/java/com/medilab/result/ResultController.java`: the results REST API (`GET`/`PUT /api/orders/{id}/results`, `POST /api/orders/{id}/validate`, `GET /api/orders/{id}/report`)
- `backend/src/main/java/com/medilab/result/PatientResultController.java`: results of a patient for the other apps (`GET /api/patients/{fiscalCode}/results`)
- `frontend/src/app/features/results/result-entry.component.ts`: the Inserimento risultati screen
- `frontend/src/app/features/results/result-api.service.ts`: frontend client of the results API

**People who know it**: Giorgio Esposito (LAB-7, LAB-8, LAB-11, LAB-14, LAB-15: results backend, reference ranges, validation, results API), Francesca Lombardi (LAB-7, LAB-17, LAB-20: Inserimento risultati and Referto screens), Bojan-Mijatovic (LAB-23: decimal comma in result values)

## Known issues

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
