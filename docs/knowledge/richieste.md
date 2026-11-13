# Richieste

Test requests (richieste) for MediAgenda patients. The backend creates a request for a patient taken from the MediAgenda registry, checks the chosen test codes against the active catalog, stores one `order_items` row per test and creates one tube (sample) per sample type; it also lists, filters and cancels requests. The frontend has the **Richieste** list (`/richieste`) and the **Nuova richiesta** form (`/richieste/nuova`), where the operator picks the patient, ticks tests by hand or adds a profile ("Profilo renale", "Profilo glicemico", "Profilo epatico") and confirms with **CONFERMA**.

**Code paths**: `backend/src/main/java/com/medilab/order`, `frontend/src/app/features/orders`

**Key files**:
- `backend/src/main/java/com/medilab/order/OrderService.java`: creates (`create`), lists, reads and cancels requests; normalises and validates the test codes
- `backend/src/main/java/com/medilab/order/OrderController.java`: the requests REST API
- `backend/src/main/java/com/medilab/order/LabOrder.java`: the request entity, with its tests (`order_items`)
- `backend/src/main/resources/db/migration/V2__orders.sql`: `lab_orders` and `order_items` tables (primary key `(order_id, exam_code)`)
- `frontend/src/app/features/orders/order-form.component.ts`: the Nuova richiesta form, with the profiles and the CONFERMA button
- `frontend/src/app/features/orders/order-list.component.ts`: the Richieste list
- `backend/src/test/java/com/medilab/order/OrderServiceTest.java`: unit tests of request creation

**People who know it**: Luca Bianchi (LAB-2, LAB-3: backend requests), Francesca Lombardi (LAB-2, LAB-4, LAB-10: Richieste and Nuova richiesta screens), Alessandro Moretti (LAB-9, LAB-16), Giorgio Esposito (LAB-14)

## Known issues

### LAB-19: Request made for the previously picked patient
Editing the Paziente text after a pick now clears the patient in Nuova richiesta (`PatientPickerComponent.onInput()` emits `null`), commit `a7f4540`. The full entry is in [Integrazione MediAgenda](integrazione-mediagenda.md#lab-19-request-made-for-the-previously-picked-patient).

### LAB-10: URGENTE checkbox of Nuova richiesta not saved
- **Type**: bug
- **Resolved**: 2026-06-23 by Francesca Lombardi (commit `ca8707e`; ticket closed in Jira as Done)
- **Symptom**: requests from the emergency ward are marked **Urgente** in the Nuova richiesta form (`/richieste/nuova`), but after CONFERMA they show no URGENTE chip in Richieste (`/richieste`) and are processed with the normal ones. Found in testing (label `COLLAUDO`).
- **Search terms**: `Urgente`, `URGENTE`, `urgent`, `Nuova richiesta`, `/richieste/nuova`, `Richieste`, `/richieste`, `CONFERMA`, `POST /api/orders`, `urgent: false`, `richiesta urgente non salvata`, `priorità urgente persa`, `chip URGENTE mancante`, `pronto soccorso`, `urgent flag not saved`, `urgent request processed as normal`, `urgent priority lost`
- **Root cause**: `OrderFormComponent.submit()` built the create payload with a hard-coded `urgent: false` instead of the form's `urgent` value, so every request was sent and stored as non-urgent whatever the checkbox said; the backend stores the flag it receives (`LabOrder` copies `request.urgent()`) (**confirmed**: comment by Francesca Lombardi in LAB-10 and commit `ca8707e`).
- **Fix**: `submit()` now sends `urgent: v.urgent` from the form value (commit `ca8707e`, file `frontend/src/app/features/orders/order-form.component.ts`). The backend was not changed. Requests created before the fix keep `urgent = false` in `lab_orders`; **assumed** (not in the ticket or commit): urgent requests created while the bug was present would need correcting by hand.
- **How to verify**: in Nuova richiesta pick a patient and a test, tick **Urgente** and press CONFERMA: the new request shows the red URGENTE chip in Richieste and in Accettazione campioni. The browser test `e2e/tests/orders.smoke.spec.ts` ("nuova richiesta: a MediAgenda patient, a profile and an urgent priority") checks that the create call sends `urgent: true`.
- **Test**: none: the fix added or changed no test
- **Prevent recurrence**: **assumed** (not in the ticket or commit): build the create payload from the form value rather than literals, and keep the e2e assertion on the payload fields.
- **Related**: LAB-2 (introduced the Nuova richiesta form and its Urgente checkbox)

### LAB-9: Tube of a cancelled request can be accepted
Cancelling a request (`OrderService.cancel`) now also cancels its waiting tubes (`ATTESO` → `ANNULLATO`), commit `3ae6c47`. The full entry is in [Campioni](campioni.md#lab-9-tube-of-a-cancelled-request-can-be-accepted).

### LAB-4: Richieste list empty until a status is chosen
- **Type**: bug
- **Resolved**: 2026-04-14 by Francesca Lombardi (commit `8928789`; ticket closed in Jira as Done)
- **Symptom**: opening Richieste (`/richieste`) the table shows "Nessuna richiesta." even though requests exist. Choosing a status such as "In lavorazione" shows the matching requests; switching back to "Tutte" empties the list again. Found in testing (label `COLLAUDO`).
- **Search terms**: `Nessuna richiesta`, `Richieste`, `/richieste`, `Tutte`, `TUTTE`, `status=TUTTE`, `status-filter`, `In lavorazione`, `GET /api/orders`, `lista richieste vuota`, `richieste non visualizzate`, `requests list empty`, `no requests shown`, `status filter All shows nothing`, `filtro stato`
- **Root cause**: the "Tutte" option of the status filter had the value `TUTTE` (also the component's initial `status`), so `OrderApiService.list` sent `GET /api/orders?status=TUTTE`; `OrderService.list` keeps only requests whose status equals the filter (ignoring case), and no request has status `TUTTE`, so the list came back empty (**confirmed**: comment by Francesca Lombardi in LAB-4 and commit `8928789`; the backend filter behaviour is read from `OrderService.list`).
- **Fix**: the "Tutte" option now has an empty value and the initial `status` is `''`; `OrderApiService.list` already leaves an empty status out of the query, so the backend returns every request (commit `8928789`, file `frontend/src/app/features/orders/order-list.component.ts`). The backend was not changed.
- **How to verify**: open Richieste with requests in different statuses: all are listed with "Tutte" selected; pick "In lavorazione" then "Tutte" again and every request comes back. The browser test `e2e/tests/orders.smoke.spec.ts` ("richieste: the list shows every request, newest first, and filters by status") checks that the first list call sends an empty status.
- **Test**: none: the fix added or changed no test
- **Prevent recurrence**: **assumed** (not in the ticket or commit): an "all" option of any filter should use an empty value rather than a sentinel string, because the backend treats any non-blank `status` as a real filter.
- **Related**: LAB-2 (introduced the Richieste list and its status filter)

### LAB-3: Error 500 when a test is in a profile and ticked by hand
- **Type**: bug
- **Resolved**: 2026-04-08 by Luca Bianchi (commit `149ee62`; ticket closed in Jira on 2026-11-07)
- **Symptom**: in Nuova richiesta, the operator adds "Profilo renale" and also ticks Creatinina (CREA) by hand (the doctor wrote it twice). Pressing CONFERMA shows "Errore 500" and the request is not created. Any test chosen twice (profile + manual tick, or two profiles sharing a test) triggers it.
- **Search terms**: `Errore 500`, `error 500`, `Nuova richiesta`, `/richieste/nuova`, `CONFERMA`, `Profilo renale`, `Creatinina`, `CREA`, `order_items`, `duplicate key`, `chiave duplicata`, `test chosen twice`, `esame selezionato due volte`, `richiesta non creata`, `request not created`, `profile and manual test`
- **Root cause**: the form sends the same test code twice in `examCodes` (`addProfile` appends the profile's codes without removing those already selected), and `OrderService.create` stored one `order_items` row per code; `order_items` has the primary key `(order_id, exam_code)`, so the duplicate key failed the insert and the API answered 500 (**confirmed**: comment by Luca Bianchi in LAB-3 and commit `149ee62`).
- **Fix**: `OrderService.create` de-duplicates the normalised (trimmed, upper-cased) codes with `.distinct()`, so a test chosen twice is done and charged once; new test `OrderServiceTest.aTestChosenTwiceIsDoneOnce` (commit `149ee62`, files `backend/src/main/java/com/medilab/order/OrderService.java`, `backend/src/test/java/com/medilab/order/OrderServiceTest.java`). The frontend was not changed: it can still send duplicates, and the backend absorbs them.
- **How to verify**: in Nuova richiesta pick a patient, add "Profilo renale", tick Creatinina again and press CONFERMA: the request is created and lists CREA once. Or run `OrderServiceTest.aTestChosenTwiceIsDoneOnce` (sends `GLU`, `glu`, `TSH`, expects `GLU`, `TSH`).
- **Test**: `backend/src/test/java/com/medilab/order/OrderServiceTest.java` (`aTestChosenTwiceIsDoneOnce`)
- **Prevent recurrence**: any new path that writes `order_items` must also de-duplicate the codes. **Assumed** (not in the ticket or commit): de-duplicating in the form too (`addProfile` in `order-form.component.ts`) would keep the selected list clean for the operator.
- **Related**: LAB-2 (introduced the requests and the Nuova richiesta form)
