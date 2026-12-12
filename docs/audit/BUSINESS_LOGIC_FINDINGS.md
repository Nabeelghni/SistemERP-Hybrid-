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

Still open: no screen to close a fiscal period (`setPeriodStatus` exists but is not wired), no purchase bill or goods receipt entry (AP has seed data only), sales order to invoice link, laba rugi is cumulative rather than per period, partner balances are not updated by invoices or payments. FX revaluation covers USD only.
