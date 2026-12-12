# Business logic findings

Status date: 2026-11-07. Rules below were read from code. They were not re-posted through the UI in this audit, except where a previous session already observed a screen.

| ID | Severity | Evidence | Impact | Fix | Test to close | Status |
| --- | --- | --- | --- | --- | --- | --- |
| BL-001 | High | `ModernDashboard.tsx` `buildSeries` adds a sine wave of about Rp 320 million per day, Rp 1.6 billion per week, or Rp 5.2 billion per month, then adds real journals only on the first sub-slot | Dashboard penerimaan and the chart are not the ledger. A reader can treat simulated billions as PT Mypass's result | Chart either uses posted journals only, or the simulated series is labeled and excluded from every total, export, and HyCopilot answer | A fixture with one Rp 100 journal shows Rp 100, not hundreds of millions | Open |
| BL-002 | Medium | `createJournalEntry` rejects an imbalance above 0.01 and a date in a closed or missing period | The rule exists only in the browser function. A user can still edit the stored JSON and save an unbalanced book | Same rule on the future server, plus a test that loads `hybridErpStore` rather than `src/services/journalService.ts` | Closed period and unbalanced lines fail in the mounted store | Open, rule present |
| BL-003 | Medium | Stock changes from invoices and `StockAdjustment`. Adjustment does not create a journal. HyCopilot states this | Quantity and inventory value can diverge. There is no moving-average posting on the mounted store | Do not invent the journal. Confirm the treatment with the accountant, then post only that treatment | Agreed receipt, issue, and adjustment each reconcile quantity and value | Open, waiting for the accounting rule |
| BL-004 | Medium | `calculateAging` uses `new Date('2026-11-03')`, not the selected business date | Aging buckets drift from the dashboard date and from today's date | Age from the selected reporting date | Same invoices bucket differently when the reporting date moves across a due date | Open |
| BL-005 | Medium | `tests/engine.test.ts` and `tests/idurar.test.ts` pass against `src/services/*` and `src/store/idurarErpStore.ts` | `npm test` can stay green while the screen uses another store | Point new regression tests at `hybridErpStore.ts` | A failing closed-period post in the mounted store fails `npm test` | Open |
| BL-006 | Low | Display conversion divides IDR for the screen. Inputs for payment and price stay labeled IDR | A user can still misread a converted total as the booked amount | Keep the book currency visible next to a converted total | Switching USD changes labels and does not change the stored journal amount | Partially guarded |

These are implemented in the browser store and were not re-verified by a new end-to-end click in this audit: balanced journal post, period close, debit note, credit note, USD revaluation once, depreciation, bank reconcile flag, recurring run. Treat them as `IMPLEMENTED_NOT_VERIFIED` until a test drives `hybridErpStore`.

Do not change stock by overwriting a quantity field. The catalog already computes stock from receipts, issues, and adjustments.
