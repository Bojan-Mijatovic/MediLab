# Shared (forms, values, layout)

Code shared by every screen and API. On the backend, `com.medilab.common` holds the API error body (`ApiError`), the exceptions the services throw (bad request, not found, conflict, peer unavailable) and `GlobalExceptionHandler`, which turns them into HTTP answers with readable `details`. On the frontend, `core` holds the API base, `apiErrors` (the messages shown for a failed call), the labels and the layout (header, side menu); `shared` holds the models, the form validators, number helpers and the MediAgenda patient picker.

**Code paths**: `backend/src/main/java/com/medilab/common`, `frontend/src/app/core`, `frontend/src/app/shared`

**Key files**:
- `backend/src/main/java/com/medilab/common/GlobalExceptionHandler.java`: maps exceptions to 400 / 404 / 409 / 502 with an `ApiError` body
- `backend/src/main/java/com/medilab/common/PeerUnavailableException.java`: another application of the suite (e.g. MediAgenda) did not answer
- `backend/src/main/java/com/medilab/common/ApiError.java`: the error body (`timestamp`, `status`, `error`, `details`)
- `frontend/src/app/core/http/api-errors.ts`: the messages to show for a failed API call (`details`, or `Errore <status>: …`)
- `frontend/src/app/shared/components/patient-picker/patient-picker.component.ts`: the Paziente field of Nuova richiesta
- `frontend/src/app/shared/validators/form-validators.ts`: form validators

**People who know it**: Giorgio Esposito (LAB-1: backend skeleton), Luca Bianchi (LAB-2, LAB-13: backend errors), Francesca Lombardi (frontend skeleton, LAB-2, LAB-19: layout and patient picker), Bojan-Mijatovic (LAB-23: `parseDecimal` in `shared/utils/numbers.ts`)

## Known issues

### LAB-23: Values typed with a decimal comma saved without decimals
`frontend/src/app/shared/utils/numbers.ts` now has `parseDecimal()` (comma or dot, `NaN` otherwise), the inverse of `formatDecimal`, used by Inserimento risultati instead of `parseFloat`, commit `a427822`. The full entry is in [Risultati e referti](risultati-e-referti.md#lab-23-values-typed-with-a-decimal-comma-saved-without-decimals).

### LAB-19: Request made for the previously picked patient
The patient picker (`patient-picker.component.ts`) now emits `picked(null)` when its text is edited after a pick, commit `a7f4540`. The full entry is in [Integrazione MediAgenda](integrazione-mediagenda.md#lab-19-request-made-for-the-previously-picked-patient).

### LAB-13: Patient search shows "Errore 500" when MediAgenda is down
`GlobalExceptionHandler` now maps the new `PeerUnavailableException` to HTTP 502 `PEER_UNAVAILABLE` ("MediAgenda is not reachable: …"), commit `5d231f7`. The full entry is in [Integrazione MediAgenda](integrazione-mediagenda.md#lab-13-patient-search-shows-errore-500-when-mediagenda-is-down).
