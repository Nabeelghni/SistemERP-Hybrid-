# Remediation plan

Status date: 2026-11-07. Milestone 1 exit is this audit. Do not start the rows below until a person reviews the findings.

## Release gates today

| Gate | Result |
| --- | --- |
| A Functional | Not passed. Critical screens open, but BL-001 means the main dashboard total is not the ledger |
| B Security | Not passed. SEC-001 and SEC-002 are open |
| C Financial / data | Not passed. Browser balance checks exist; backup restore of a server database does not |
| D Deployment | Not passed. No VPS artifact, TLS, firewall, or restore rehearsal |
| E Multi-tenant | Not started, and must stay off |

RPO and RTO are not invented here. They need a decision from PT Mypass.

## Order

| Order | Finding | Work | Not included |
| --- | --- | --- | --- |
| 1 | BL-001 | Make the dashboard total and export use posted journals and open items only. If a demo wave remains, label it and keep it out of totals and HyCopilot | A new chart library |
| 2 | BL-005 | Add tests that call `hybridErpStore` for balance, closed period, and receipt | Rewriting `src/services` |
| 3 | BL-004 | Age from the selected reporting date | Changing historical due dates |
| 4 | SEC-005 | Force a password change on first use of a seed account, after the user agrees the wording | Printing the new password |
| 5 | SEC-001, SEC-002, SEC-003, SEC-004 | Design the server, database, session, and password KDF. This is a new system boundary and stops for review before coding | Kubernetes, public signup, a second real company |
| 6 | SEC-006 | After a server exists, write privileged audit events to an append-only store | Pretending `localStorage` is append-only |
| 7 | Milestone 4 | Dockerfile, Compose, Caddy or Nginx, health check, backup and rollback docs derived from the server that step 5 actually builds | Inventing ports before that server exists |
| 8 | Milestone 5 and 6 | Tenant id, membership, RLS, two synthetic tenants, owner console | Onboarding a real second customer |

## First small implementation task

After this audit is reviewed, the first code change is BL-001 only: dashboard figures and their export follow the posted journals and open invoices, and the simulated wave cannot be read as revenue.

That task does not make the system secure. SEC-001 remains critical until the books leave the browser profile.

## Deployment readiness

There is nothing to deploy as a VPS service yet. `npm run build` emits a static `dist/` folder. Hosting that folder on a VPS would still leave the ledger in each visitor's browser, so it would not satisfy the guide. Write `docs/deployment/*` when the server from step 5 exists, using the ports and variables that server actually has.
