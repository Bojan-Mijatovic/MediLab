# Campioni

Tubes (campioni) of the test requests and the acceptance desk. Each request gets one tube per sample type, identified by a barcode (`LB…`, printed in upper case on the label). At the **Accettazione campioni** screen (`/campioni`) the operator scans the tube (the scanner types the barcode and presses Enter, or the operator presses **RICERCA**), sees the request, patient and tests, then presses **ACCETTA** or picks a reason and presses **RIFIUTA**. When no tube of a request is still waiting, the request moves to "in lavorazione"; a rejected tube is replaced by a new one with a new barcode.

**Code paths**: `backend/src/main/java/com/medilab/sample`, `frontend/src/app/features/samples`

**Key files**:
- `backend/src/main/java/com/medilab/sample/SampleService.java`: looks a tube up by barcode (exact match on the primary key), accepts it or rejects it and creates the replacement tube
- `backend/src/main/java/com/medilab/sample/SampleController.java`: the tubes REST API (`GET /api/samples/{barcode}`, `POST /api/samples/{barcode}/accept`, `POST /api/samples/{barcode}/reject`)
- `backend/src/main/java/com/medilab/sample/Sample.java`: the tube entity and its statuses (`ATTESO`, `ACCETTATO`, `RIFIUTATO`, `ANNULLATO`)
- `frontend/src/app/features/samples/sample-acceptance.component.ts`: the Accettazione campioni screen (barcode field, RICERCA, ACCETTA, RIFIUTA)
- `frontend/src/app/features/samples/sample-api.service.ts`: frontend client of the tubes API

**People who know it**: Francesca Lombardi (LAB-5, LAB-6: Accettazione campioni screen), Alessandro Moretti (LAB-5, LAB-9, LAB-12: tubes API, acceptance and rejection rules), Luca Bianchi (LAB-2: one tube per sample type)

## Known issues

### LAB-9: Tube of a cancelled request can be accepted
- **Type**: bug
- **Resolved**: 2026-06-16 by Alessandro Moretti (commit `3ae6c47`; ticket closed in Jira as Done)
- **Symptom**: request RL-2026-00034 was cancelled (duplicate), but its tube arrived anyway. At Accettazione campioni (`/campioni`) the tube was scanned and **ACCETTA** worked: the request showed "In lavorazione" again and appeared in the worklist.
- **Search terms**: `Accettazione campioni`, `/campioni`, `ACCETTA`, `POST /api/samples/{barcode}/accept`, `ANNULLATA`, `ANNULLATO`, `ATTESO`, `IN_LAVORAZIONE`, `In lavorazione`, `richiesta annullata`, `campione di richiesta annullata accettato`, `provetta accettata dopo annullamento`, `cancelled request accepted`, `tube of cancelled request accepted`, `cancelled request back in worklist`, `its samples cannot be accepted`
- **Root cause**: two gaps. `OrderService.cancel` set the request to `ANNULLATA` but left its tubes `ATTESO`, and `SampleService.accept` accepted a waiting tube without checking the status of its request, so a tube of a cancelled request could still be accepted and the request was treated as in work again (**confirmed**: comment by Alessandro Moretti in LAB-9 and commit `3ae6c47`). **Assumed**: `LabOrder.startWork()` only moves a request from `RICHIESTA` to `IN_LAVORAZIONE`, and the commit does not show exactly how an `ANNULLATA` request ended up "In lavorazione"; the ticket and commit message report it as the observed behaviour.
- **Fix**: `OrderService.cancel` now also cancels the request's tubes (`Sample.cancel()` turns `ATTESO` tubes into `ANNULLATO`), and `SampleService.accept` refuses a tube whose request is not open (`LabOrder.isOpen()`: `RICHIESTA` or `IN_LAVORAZIONE`) with a `ConflictException` (HTTP 409): "status: request <id> is <status>, its samples cannot be accepted". New tests `OrderServiceTest.cancelsAWaitingRequestAndItsTubes` and `SampleServiceTest.aTubeOfACancelledRequestCannotBeAccepted` (commit `3ae6c47`, files `backend/src/main/java/com/medilab/order/OrderService.java`, `backend/src/main/java/com/medilab/sample/SampleService.java` and the two test classes).
- **How to verify**: cancel a request in status "Richiesta", then scan one of its tubes at `/campioni` and press ACCETTA: the screen shows the error "status: request … is ANNULLATA, its samples cannot be accepted" and the request stays cancelled; its tubes are `ANNULLATO`. Or run the two tests above.
- **Prevent recurrence**: **assumed** (not in the ticket or commit): any new action on a tube (reject, results) should check `LabOrder.isOpen()` on its request, as `SampleService.accept` does since commit `3ae6c47`, and any new way to close a request should update its waiting tubes. Requests cancelled before this fix may still have `ATTESO` tubes in the database; the accept check now blocks them anyway.
- **Related**: LAB-5 (introduced the tube acceptance API and screen); [Richieste](richieste.md#lab-9-tube-of-a-cancelled-request-can-be-accepted) (the cancel side of the fix)

### LAB-6: "Sample not found" for a barcode typed in lower case
- **Type**: bug
- **Resolved**: 2026-05-06 by Francesca Lombardi (commit `e05dd0d`; ticket closed in Jira as Done)
- **Symptom**: at Accettazione campioni (`/campioni`), with the new scanner at desk 2 every tube gives "Sample lb00000850 not found", although the tube exists; the same tube scanned at desk 1 is found. The barcode in the message is in lower case.
- **Search terms**: `Sample not found`, `not found`, `Accettazione campioni`, `/campioni`, `RICERCA`, `Codice a barre`, `barcode`, `lb00000850`, `GET /api/samples`, `Caps Lock`, `scanner`, `lettore barcode`, `campione non trovato`, `provetta non trovata`, `barcode minuscolo`, `lower case barcode`, `scanner sends lower case`, `tube not found at acceptance desk`
- **Root cause**: barcodes are printed and stored in upper case and the backend matches them exactly (`SampleService.find` uses `findById`); the desk-2 scanner sends the code in lower case (Caps Lock off), and the screen sent it to the API unchanged, so no tube matched (**confirmed**: comment by Francesca Lombardi in LAB-6 and commit `e05dd0d`; the exact-match lookup is read from `SampleService.find`).
- **Fix**: `SampleAcceptanceComponent.scan()` now upper-cases the trimmed code before the lookup (`this.barcode.trim().toUpperCase()`), so a lower-case scan or a code typed by hand is found (commit `e05dd0d`, file `frontend/src/app/features/samples/sample-acceptance.component.ts`). The backend was not changed: ACCETTA and RIFIUTA use the barcode returned by the lookup, which is already upper case.
- **How to verify**: at `/campioni` type or scan an existing barcode in lower case (e.g. `lb00000850` for tube `LB00000850`) and press Enter or RICERCA: the tube card is shown and ACCETTA works.
- **Prevent recurrence**: **assumed** (not in the ticket or commit): the API itself is still case-sensitive (`GET /api/samples/lb00000850` still answers not found), so any other client or screen that looks up a barcode must upper-case it too, or the backend lookup should normalise the case; check the scanner's Caps Lock / case setting when installing a new desk.
- **Related**: LAB-5 (introduced the Accettazione campioni screen and the tubes API)
