# Integrazione MediAgenda

MediLab has no patient registry of its own: patients come from MediAgenda, another application of the suite, through its REST API. `HttpMediAgendaClient` calls MediAgenda at `medisuite.mediagenda.url` with a connect and read timeout of `medisuite.mediagenda.timeout-ms` (3000 ms by default), to search patients by last name or fiscal code and to read one patient by id. `PatientLookupController` exposes the search to the browser as `GET /api/mediagenda/patients?q=…` (at least 2 characters), used by the **Paziente** field of **Nuova richiesta** (`/richieste/nuova`); `OrderService.create` reads the patient by id when a request is confirmed.

**Code paths**: `backend/src/main/java/com/medilab/integration`

**Key files**:
- `backend/src/main/java/com/medilab/integration/HttpMediAgendaClient.java`: the HTTP client of MediAgenda (`patient(id)`, `search(q)`); turns "MediAgenda does not answer" into `PeerUnavailableException`
- `backend/src/main/java/com/medilab/integration/MediAgendaClient.java`: the client interface
- `backend/src/main/java/com/medilab/integration/PatientLookupController.java`: `GET /api/mediagenda/patients`, the patient picker's search
- `backend/src/main/java/com/medilab/integration/PatientInfo.java`: the patient data MediLab takes from MediAgenda
- `backend/src/main/resources/application.yml`: `medisuite.mediagenda.url` and `timeout-ms`
- `backend/src/test/java/com/medilab/integration/FakeMediAgendaClient.java`: MediAgenda for the tests (no HTTP); `down = true` simulates MediAgenda not answering
- `backend/src/test/java/com/medilab/integration/PatientLookupTest.java`: tests of the search, and of MediAgenda being down
- Frontend side (in [Shared](shared-forms-values-layout.md)): `frontend/src/app/shared/components/patient-picker/patient-picker.component.ts` (the Paziente field), `frontend/src/app/shared/services/mediagenda-api.service.ts`

**People who know it**: Luca Bianchi (LAB-2, LAB-13: backend client and lookup API), Francesca Lombardi (LAB-2, LAB-19: patient picker in Nuova richiesta)

## Known issues

### LAB-13: Patient search shows "Errore 500" when MediAgenda is down
- **Type**: bug
- **Resolved**: 2026-08-04 by Luca Bianchi (commit `5d231f7`; ticket closed in Jira as Done)
- **Symptom**: during a MediAgenda maintenance, typing in the **Paziente** field of Nuova richiesta (`/richieste/nuova`) only showed "Errore 500" under the field; users could not tell whether the problem was in MediLab or in MediAgenda. The backend answered `GET /api/mediagenda/patients` with HTTP 500 and a stack trace. Found in testing (label `COLLAUDO`).
- **Search terms**: `Errore 500`, `500`, `502`, `Bad Gateway`, `PEER_UNAVAILABLE`, `MediAgenda is not reachable`, `ResourceAccessException`, `Connection refused`, `timeout`, `GET /api/mediagenda/patients`, `Nuova richiesta`, `/richieste/nuova`, `Paziente`, `Cognome o codice fiscale`, `ricerca paziente non funziona`, `ricerca paziente errore 500`, `MediAgenda non raggiungibile`, `MediAgenda in manutenzione`, `MediAgenda down`, `patient search fails`, `patient search error 500`, `MediAgenda not answering`
- **Root cause**: `HttpMediAgendaClient.search` (and `patient`) did not handle the `ResourceAccessException` that Spring's `RestClient` throws when MediAgenda refuses the connection or times out, and `GlobalExceptionHandler` had no handler for it, so the error escaped as a generic HTTP 500 without a readable message (**confirmed**: commit `5d231f7` and the comment by Luca Bianchi in LAB-13). Why the field showed exactly "Errore 500" is read from the code: without `details` in the error body, `apiErrors` (`frontend/src/app/core/http/api-errors.ts`) falls back to `Errore <status>: …`.
- **Fix**: `HttpMediAgendaClient.patient` and `search` now catch `ResourceAccessException` (connection error or timeout) and throw the new `PeerUnavailableException("MediAgenda", …)`; `GlobalExceptionHandler` maps it to HTTP **502** with error `PEER_UNAVAILABLE` and the message "MediAgenda is not reachable: <cause>", which the patient picker shows under the Paziente field (commit `5d231f7`; files `backend/src/main/java/com/medilab/integration/HttpMediAgendaClient.java`, `backend/src/main/java/com/medilab/common/PeerUnavailableException.java`, `backend/src/main/java/com/medilab/common/GlobalExceptionHandler.java`; tests in `FakeMediAgendaClient.java` and the new `PatientLookupTest.java`). The frontend was not changed. Since `patient(id)` is also used by `OrderService.create`, **assumed** (read from the code, not stated in the ticket): pressing CONFERMA while MediAgenda is down now also returns the 502 message instead of a 500.
- **How to verify**: run `PatientLookupTest` (`mediAgendaNotAnsweringIsA502WithAMessage` expects 502 and "MediAgenda is not reachable"; `theHttpClientReportsAMediAgendaThatDoesNotAnswer` points the real client at a closed port). By hand: set `medisuite.mediagenda.url` to an address where nothing listens (or stop MediAgenda), open Nuova richiesta and type at least 2 letters in Paziente: the field shows "MediAgenda is not reachable: …" and the network call is a 502.
- **Prevent recurrence**: **assumed** (not in the ticket or commit): every new call to another application of the suite should wrap connection errors in `PeerUnavailableException`, so it is reported as 502 with the application's name rather than a 500.
- **Related**: LAB-2 (introduced the MediAgenda client and the patient picker), LAB-19 (patient picker, frontend)
