# Data model review

Status date: 2026-11-07.

## System of record

The system of record is one JSON document in the browser. The SQL in `generateHybridSqlDump` is an export script, not a migrated schema. There are no migration files, no RLS policies, and no database roles.

`CURRENT_COMPANY.id` is the string `PT-01`. That is a label, not a tenant key enforced on read and write.

## Entities present in the mounted store

Company profile, chart of accounts, fiscal periods, partners, sales invoices, quotes, sales orders, purchase requisitions, purchase orders, work orders, vendor bills, journals and lines, cash and bank transactions, fixed assets, FX open items, products, stock adjustments, accounts, password-reset requests, audit events, branding, module switches, business preferences, workflow text.

Journal lines carry an optional division. Trial balance can filter by that division. The filter is a screen filter, not a database grant.

## Integrity that exists in the browser function

- A new journal must balance within 0.01.
- The journal date must fall in a defined period that is open.
- Revaluation does not post a second time when the rate is unchanged.
- Product stock for materials is receipts minus issues plus adjustments. Services have no stock.

## Integrity that does not exist

- No unique constraint on document numbers beyond what the UI happens to generate.
- No transaction around multi-record posts. A crash mid-update can leave the JSON half-written; the last successful `setItem` is the only copy.
- No tenant column. Adding `tenant_id` to the SQL dump would not isolate anything.
- No append-only audit store. The same JSON holds the log and can be replaced.
- Foreign keys are not enforced. A line can name an account code the chart does not contain if the JSON is edited.
- The sample tax id must not be treated as PT Mypass's NPWP.

## Multi-tenant readiness

Not ready. Gate E in the guide is not met. A second company must not be loaded into this browser store. Isolation tests cannot pass until there is a server-side tenant context and a database policy. Shared-database RLS is a future design, not the current engine.
