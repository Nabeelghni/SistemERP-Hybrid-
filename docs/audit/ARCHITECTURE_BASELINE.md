# Architecture baseline

Status date: 2026-11-07. This describes the repository as inspected. It is not a production certification.

## Confirmed stack

| Item | What is in the repository |
| --- | --- |
| Frontend | React 19.0.1, Vite 8.3.0, Tailwind CSS 4.3.3, TypeScript 7 |
| Package manager | npm. Manifest name is still `react-example` |
| Backend runtime | None on `npm run dev`. Vite serves the SPA at `127.0.0.1:3000` |
| Database | None. `src/db/hybridDatabase.ts` builds a SQL text dump. It does not connect to PostgreSQL, MySQL, or SQLite |
| ORM | None |
| Auth | `src/auth/password.ts` and `src/auth/access.ts`, checked in the browser |
| Session | Unsigned JSON, key `hybrid_auth_session` |
| Books | `localStorage` key `hybrid_erp_single_pt_v1`, store `src/store/hybridErpStore.ts` |
| File storage | Browser only. Logo is a data URL in branding settings |
| External calls | Optional forex fetch to `open.er-api.com` and `api.exchangerate-api.com` from `src/utils/currencyUtils.ts` |
| AI API | `@google/genai` is installed. `.env.example` says the running app does not use `GEMINI_API_KEY` |
| Jobs / queues | None. Recurring journals run when a user presses the control |
| Tests | `npm test` via `tsx`: `tests/engine.test.ts`, `tests/hybrid.test.ts`, `tests/idurar.test.ts` |
| Deployment | No Dockerfile, Compose file, reverse proxy, health endpoint, or CI workflow in the project root |
| Secrets | `.env.example` contains commented placeholders only |

`express` is a dependency and is used by `idurar/backend`, which is not started by `npm run dev`.

## Runtime shape

```mermaid
flowchart LR
  browser[Browser SPA]
  vite[Vite static server]
  ls[(localStorage hybrid_erp_single_pt_v1)]
  fx[Public forex HTTP API]
  browser --> vite
  browser --> ls
  browser --> fx
```

There is no trusted server between the user and the books. Anyone who can open the browser profile can read and rewrite the JSON.

## Two code lines that must not be confused

| Path | Used by the screen the user opens |
| --- | --- |
| `src/store/hybridErpStore.ts` | Yes. `App.tsx` calls `useIdurarErp` from this file |
| `src/store/idurarErpStore.ts` | No. Referenced by `tests/idurar.test.ts` |
| `src/services/journalService.ts` and `inventoryService.ts` | No. Referenced by `tests/engine.test.ts` |
| `laravel/` and `idurar/` | No. Reference trees |

## Company identity

The guide names the first customer as PT Mypass. The code constant `CURRENT_COMPANY` in `src/db/hybridDatabase.ts` is PT HYBRID ENTERPRISE NUSANTARA, tax id `01.234.567.8-012.000`, currency IDR, fiscal year 2026. Settings can change the displayed company name. The constant and the tax id were not changed in this audit.

## Modules mounted from `GlassSidebar`

Dashboard, Journal, Recurring Journal, Fixed Assets, Journal Templates, Financial Statements, Trial Balance, Chart of Accounts, Sales Invoice, Vendor Bill, Receivables, Payables, AR/AP Aging, Credit Note, Debit Note, AR/AP Revaluation, Cash Movement, Bank Reconciliation, Products, Procurement, Sales Orders, Settings, Guide, Access, Profile, Audit.

Navigation is React state (`activeModule`, `activeSubmenu`), not a URL router.
