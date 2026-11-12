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

### LAB-3: Error 500 when a test is in a profile and ticked by hand
- **Type**: bug
- **Resolved**: 2026-04-08 by Luca Bianchi (commit `149ee62`; ticket closed in Jira on 2026-11-07)
- **Symptom**: in Nuova richiesta, the operator adds "Profilo renale" and also ticks Creatinina (CREA) by hand (the doctor wrote it twice). Pressing CONFERMA shows "Errore 500" and the request is not created. Any test chosen twice (profile + manual tick, or two profiles sharing a test) triggers it.
- **Search terms**: `Errore 500`, `error 500`, `Nuova richiesta`, `/richieste/nuova`, `CONFERMA`, `Profilo renale`, `Creatinina`, `CREA`, `order_items`, `duplicate key`, `chiave duplicata`, `test chosen twice`, `esame selezionato due volte`, `richiesta non creata`, `request not created`, `profile and manual test`
- **Root cause**: the form sends the same test code twice in `examCodes` (`addProfile` appends the profile's codes without removing those already selected), and `OrderService.create` stored one `order_items` row per code; `order_items` has the primary key `(order_id, exam_code)`, so the duplicate key failed the insert and the API answered 500 (**confirmed**: comment by Luca Bianchi in LAB-3 and commit `149ee62`).
- **Fix**: `OrderService.create` de-duplicates the normalised (trimmed, upper-cased) codes with `.distinct()`, so a test chosen twice is done and charged once; new test `OrderServiceTest.aTestChosenTwiceIsDoneOnce` (commit `149ee62`, files `backend/src/main/java/com/medilab/order/OrderService.java`, `backend/src/test/java/com/medilab/order/OrderServiceTest.java`). The frontend was not changed: it can still send duplicates, and the backend absorbs them.
- **How to verify**: in Nuova richiesta pick a patient, add "Profilo renale", tick Creatinina again and press CONFERMA: the request is created and lists CREA once. Or run `OrderServiceTest.aTestChosenTwiceIsDoneOnce` (sends `GLU`, `glu`, `TSH`, expects `GLU`, `TSH`).
- **Prevent recurrence**: any new path that writes `order_items` must also de-duplicate the codes. **Assumed** (not in the ticket or commit): de-duplicating in the form too (`addProfile` in `order-form.component.ts`) would keep the selected list clean for the operator.
- **Related**: LAB-2 (introduced the requests and the Nuova richiesta form)
