# Technical debt

Status date: 2026-11-07.

| ID | Item | Why it matters |
| --- | --- | --- |
| TD-001 | Three accounting implementations: `hybridErpStore.ts` (mounted), `idurarErpStore.ts` (tested), `src/services/*` (tested) | Fixes and tests land on the wrong file and the screen stays wrong |
| TD-002 | Resolved 2026-12-12: renamed to `hybrid-erp`, removed unused `express`, `@google/genai`, `dotenv`. Was: name `react-example` with unused server deps | Deploy scripts and security scans describe a server that is not running |
| TD-003 | `laravel/` and `idurar/` sit beside the SPA | An agent can edit the reference tree and think production changed |
| TD-004 | Navigation is component state, not routes | A control cannot be linked, refreshed, or tested as a URL |
| TD-005 | Dashboard simulation, live AR/AP cards, and HyCopilot read different rules | The same word "penerimaan" means a sine wave on the chart and an invoice balance in the assistant |
| TD-006 | Password hash, recovery key, and role checks are duplicated with the data they protect | There is no trust boundary to hang a real control on |
| TD-007 | Resolved 2026-12-12: `.github/workflows/ci.yml` runs lint, test, build on every push and PR. Was: no CI workflow | `npm test` and `tsc --noEmit` run only when someone remembers |

Do not delete `src/services` or the reference folders until a person confirms nothing outside this SPA imports them. Do not add a second dashboard component to "fix" TD-005.
