# Knowledge base

Known issues of this application, one file per component: the symptom, the confirmed root cause and the fix of each resolved ticket, so the next person who hits the same problem finds it quickly. Search a file for the error text, the screen name or the route.

## Components

| Component | Description |
|---|---|
| [Campioni](campioni.md) | Tubes of the requests and the Accettazione campioni desk: scan the barcode, accept or reject, tubes API |
| [Integrazione MediAgenda](integrazione-mediagenda.md) | MediAgenda patient registry client: patient search for Nuova richiesta (`/api/mediagenda/patients`), MediAgenda down reported as 502, Paziente picker selection |
| [Richieste](richieste.md) | Test requests for MediAgenda patients: Richieste list and Nuova richiesta form, requests API |
| [Risultati e referti](risultati-e-referti.md) | Inserimento risultati, reference ranges and L/H/N flags by sex, validation, Referto and results API |
| [Shared (forms, values, layout)](shared-forms-values-layout.md) | API error handling (backend `common`, frontend `apiErrors`), layout, form validators, patient picker |

## Documented tickets

- LAB-24: Report pre-signed with a fixed doctor name ([Risultati e referti](risultati-e-referti.md#lab-24-report-pre-signed-with-a-fixed-doctor-name)), 2026-11-16
- LAB-23: Values typed with a decimal comma saved without decimals ([Risultati e referti](risultati-e-referti.md#lab-23-values-typed-with-a-decimal-comma-saved-without-decimals)), 2026-11-10
- LAB-19: Request made for the previously picked patient ([Integrazione MediAgenda](integrazione-mediagenda.md#lab-19-request-made-for-the-previously-picked-patient)), 2026-09-24
- LAB-17: Referto prints values with a dot and without decimals ([Risultati e referti](risultati-e-referti.md#lab-17-referto-prints-values-with-a-dot-and-without-decimals)), 2026-09-15
- LAB-15: Results API returns results not validated yet ([Risultati e referti](risultati-e-referti.md#lab-15-results-api-returns-results-not-validated-yet)), 2026-08-11
- LAB-13: Patient search shows "Errore 500" when MediAgenda is down ([Integrazione MediAgenda](integrazione-mediagenda.md#lab-13-patient-search-shows-errore-500-when-mediagenda-is-down)), 2026-08-04
- LAB-12: Request stuck in "Richiesta" after a tube is rejected ([Campioni](campioni.md#lab-12-request-stuck-in-richiesta-after-a-tube-is-rejected)), 2026-07-14
- LAB-11: Request with a missing value can be validated and reported ([Risultati e referti](risultati-e-referti.md#lab-11-request-with-a-missing-value-can-be-validated-and-reported)), 2026-07-07
- LAB-10: URGENTE checkbox of Nuova richiesta not saved ([Richieste](richieste.md#lab-10-urgente-checkbox-of-nuova-richiesta-not-saved)), 2026-06-23
- LAB-9: Tube of a cancelled request can be accepted ([Campioni](campioni.md#lab-9-tube-of-a-cancelled-request-can-be-accepted)), 2026-06-16
- LAB-8: Women's results flagged with the male reference range ([Risultati e referti](risultati-e-referti.md#lab-8-womens-results-flagged-with-the-male-reference-range)), 2026-06-09
- LAB-6: "Sample not found" for a barcode typed in lower case ([Campioni](campioni.md#lab-6-sample-not-found-for-a-barcode-typed-in-lower-case)), 2026-05-06
- LAB-4: Richieste list empty until a status is chosen ([Richieste](richieste.md#lab-4-richieste-list-empty-until-a-status-is-chosen)), 2026-04-14
- LAB-3: Error 500 when a test is in a profile and ticked by hand ([Richieste](richieste.md#lab-3-error-500-when-a-test-is-in-a-profile-and-ticked-by-hand)), 2026-04-08
