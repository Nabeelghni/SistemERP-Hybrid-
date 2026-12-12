# Business logic findings

Status date: 2026-11-07. Rules below were read from code. They were not re-posted through the UI in this audit, except where a previous session already observed a screen.

| ID | Severity | Evidence | Impact | Fix | Test to close | Status |
| --- | --- | --- | --- | --- | --- | --- |
| BL-001 | High | `ModernDashboard.tsx` `buildSeries` adds a sine wave of about Rp 320 million per day, Rp 1.6 billion per week, or Rp 5.2 billion per month, then adds real journals only on the first sub-slot | Dashboard penerimaan and the chart are not the ledger. A reader can treat simulated billions as PT Mypass's result | Chart either uses posted journals only, or the simulated series is labeled and excluded from every total, export, and HyCopilot answer | A fixture with one Rp 100 journal shows Rp 100, not hundreds of millions | Fixed: chart uses posted journals only; covered by `tests/hybrid.test.ts` |
| BL-002 | Medium | `createJournalEntry` rejects an imbalance above 0.01 and a date in a closed or missing period | The rule exists only in the browser function. A user can still edit the stored JSON and save an unbalanced book | Same rule on the future server, plus a test that loads `hybridErpStore` rather than `src/services/journalService.ts` | Closed period and unbalanced lines fail in the mounted store | Open, rule present |
| BL-003 | Medium | Stock changes from invoices and `StockAdjustment`. Adjustment does not create a journal. HyCopilot states this | Quantity and inventory value can diverge. There is no moving-average posting on the mounted store | Perpetual system (PSAK 14): sales invoice posts Dr HPP 5-1000 / Cr Persediaan 1-1400 at product cost; adjustment posts Persediaan against 5-1900 Selisih Persediaan | `costOfSale` test | Partly fixed: unit cost is the product purchase price, not moving average; purchase receipts are not posted yet. Accountant should confirm |
| BL-004 | Medium | `calculateAging` uses `new Date('2026-11-03')`, not the selected business date | Aging buckets drift from the dashboard date and from today's date | Age from the selected reporting date | Same invoices bucket differently when the reporting date moves across a due date | Fixed: ages from the selected period end, capped at today; covered by `tests/hybrid.test.ts` |
| BL-005 | Medium | `tests/engine.test.ts` and `tests/idurar.test.ts` pass against `src/services/*` and `src/store/idurarErpStore.ts` | `npm test` can stay green while the screen uses another store | Point new regression tests at `hybridErpStore.ts` | A failing closed-period post in the mounted store fails `npm test` | Fixed: `tests/hybrid.test.ts` drives `validateJournalPost` and `calculateAging` exported from `hybridErpStore.ts` |
| BL-006 | Low | Display conversion divides IDR for the screen. Inputs for payment and price stay labeled IDR | A user can still misread a converted total as the booked amount | Keep the book currency visible next to a converted total | Switching USD changes labels and does not change the stored journal amount | Partially guarded |

These are implemented in the browser store and were not re-verified by a new end-to-end click in this audit: balanced journal post, period close, debit note, credit note, USD revaluation once, depreciation, bank reconcile flag, recurring run. Treat them as `IMPLEMENTED_NOT_VERIFIED` until a test drives `hybridErpStore`.

Do not change stock by overwriting a quantity field. The catalog already computes stock from receipts, issues, and adjustments.

## Audit 2026-12-12 (second pass, mounted store)

| ID | Severity | Evidence | Fix | Test | Status |
| --- | --- | --- | --- | --- | --- |
| BL-007 | High | Trial balance, laba rugi and neraca summed every account, headers included (4-0000 plus 4-1000 plus 4-2000), and added akumulasi penyusutan to assets | `buildFinancials` uses posting accounts only, contra accounts subtract, headers shown as roll-up; "Seimbang" badge now computed | Opening books balance; balanced journal keeps them balanced | Fixed |
| BL-008 | High | Opening seed did not balance (debit exceeded credit by Rp 33.198.185,53) | Laba ditahan 3-2000 set to the balancing amount | Same | Fixed |
| BL-009 | High | Every receipt, bill payment and cash/bank voucher wrote two cash-book rows (one from the flow, one from the journal auto-sync) | Auto-sync only for general, depreciation and reversal journals | Code review | Fixed |
| BL-010 | High | Payments: no limit (overpayment), journal posted inside a React state updater, default date fixed at 2026-11-06, and a later payment recomputed the balance from the original total so a credit/debit note was undone | Validate amount, cash account and date first; post journal before saving; reduce the outstanding balance | `checkSettlement` test | Fixed |
| BL-011 | Medium | Invoice and sales order ignored the tax rate and invoice prefix set in Pengaturan (fixed 11%), booked all revenue to 4-1000 with BU MATERIAL, and saved the invoice even when the journal was rejected | `priceLines` uses company tax rate, splits 4-1000 / 4-2000; journal posted first | `priceLines` test | Fixed |
| BL-012 | Medium | AR credit note reversed the full amount against revenue, leaving PPN keluaran overstated | Split proportionally between revenue and 2-1300 | Code review | Fixed |
| BL-013 | Medium | Journal, invoice, SO and voucher numbers were random (`Math.random`, as few as 900 values) and could repeat; journal ids could collide in one click | `nextDocNumber` sequential per prefix and month | Numbering test | Fixed |
| BL-014 | Medium | Journal accepted header accounts, negative amounts, a line with both debit and credit, and zero totals | `validateJournalPost` rejects them; account pickers list posting accounts only | Journal rules test | Fixed |
| BL-015 | Medium | Depreciation could be run many times in the same month | One run per asset per month, not before acquisition date | Code review | Fixed |
| BL-016 | Low | Cash and bank cards showed made-up balances (e.g. Rp 25.400.000) when the real balance was zero; form dates fixed in November 2026 | Show the real balance; forms default to today | Code review | Fixed |

## Audit 2026-12-12 (third pass, release readiness)

| ID | Severity | Evidence | Fix | Test | Status |
| --- | --- | --- | --- | --- | --- |
| BL-017 | High | No way to close a period or a fiscal year; laba rugi was cumulative | Period close screen with checks; closing December posts `TUTUP-BUKU-YYYY` into 3-2000; laba rugi per period from journals | F-05 tests | Fixed |
| BL-018 | High | Invoices and bills could not be cancelled; manual journals could not be reversed | Cancel posts a reversal journal and frees SO/PO quantities; ledger "Balik jurnal" for manual journals only | F-07 tests | Fixed |
| BL-019 | High | Credit and debit note buttons posted a fixed Rp 350.000 / Rp 750.000 against a preset document and showed sample note rows | Note dialog: user picks the open document, amount (up to the balance) and reason; list read from posted note journals; debit note credits the bill's own cost account and reverses PPN masukan in proportion | `debitNoteLines` test, browser check | Fixed |
| BL-020 | High | Recurring journals were two hard-coded schedules held in screen state: after a reload, or after "Aktifkan jadwal berikutnya", the same month could be posted again | Templates and schedules saved with the company; each due month posts once and the next date moves; day of month kept after short months | `addMonth`/`dueRecurringRuns` test, browser check | Fixed |
| BL-021 | High | Sales order and invoice entry saved every line under a fixed SKU (`SRV-COMM-01`, `SRV-TERM-01`) with a placeholder name, so stock and the catalog followed the wrong product | Lines pick a catalog product or a new item with its own SKU; name and SKU required | Browser check | Fixed |
| BL-022 | Medium | Purchase requests had no approval or link to purchase orders; anyone saw a sample tender and tracking screen | Approve/reject with reason; above `approvalLimit` only admin decides; approved request becomes a confirmed PO; sample screens removed | `prDecisionCheck` test, browser check | Fixed |
| BL-023 | Medium | Sales order showed "Ditagih" when invoiced but not delivered | Delivery status and invoice status shown apart (Odoo style); done only when both are complete | F-02 test | Fixed |
| BL-024 | Medium | Partner aging used a fixed date (2026-11-06); FX revaluation posted on 2026-11-30; cash in/out chart and cash runway were fixed numbers; dashboard showed a fixed last-login, target and +2.1% | Use the active period date; chart from posted journals; fixed labels removed | `monthlyCashFlow` test | Fixed |
| BL-025 | Low | Backup omitted fixed assets, FX items and templates; restore ignored periods, requests, work orders, budgets | Backup and restore cover them | Code review | Fixed |

Still open: business rules run in the browser only (BL-002, needs the server from SEC-001..007); cost of sale uses the product purchase price, not moving average (BL-003, needs an accountant); FX revaluation covers USD only; work orders have no completion or billing step; fiscal year is the calendar year.
