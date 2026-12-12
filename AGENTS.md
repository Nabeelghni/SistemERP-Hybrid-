# Engineering agent instructions

You are working on Finance Engine ERP, an existing growth-stage financial ERP. The running product is a browser application. Make controlled, evidence-based improvements. Do not treat `Finance_Engine_ERP_Growth_Security_MultiTenant_Guide.md` as permission to implement every milestone in one session.

## What is actually running

- Entry: `index.html` → `src/main.tsx` → `src/App.tsx`.
- UI: React 19, Vite 8, Tailwind 4, TypeScript. Dev server: `http://127.0.0.1:3000`.
- Persistence: `localStorage` key `hybrid_erp_single_pt_v1` through `src/store/hybridErpStore.ts`.
- Session: unsigned JSON in `hybrid_auth_session` (`localStorage` or `sessionStorage`).
- There is no API server, database server, ORM, RLS, queue, or object storage on the path that `npm run dev` starts.
- `express` and `@google/genai` are installed. The running app does not start Express and does not require a Gemini key.
- `idurar/` and `laravel/` are references. `src/services/*` and `src/store/idurarErpStore.ts` are not the store mounted by `App.tsx`.
- Book of record is IDR. Display currency converts figures; it does not post a second ledger.
- Posted journals stay. Do not wipe `localStorage` or rewrite historical journals.

## Mandatory behavior

1. Inspect before editing.
2. Follow the current browser architecture unless a documented finding justifies a change.
3. Read the relevant store, component, and test before modifying them.
4. Never invent endpoints, tables, or environment variables.
5. Never replace the browser books with mock success in a path the user treats as the ledger.
6. Never claim tests passed unless they were executed. `npm test` currently passes rules in `src/services` and `src/store/idurarErpStore.ts`; those passes do not prove `hybridErpStore.ts`.
7. Never suppress errors to make the interface look successful.
8. Never weaken the journal balance check or the closed-period rejection to make a feature work.
9. Never trust a role, permission, or tenant id typed only in the browser.
10. Never edit or delete a posted journal except through an explicit reversal.
11. Never add a server, database, or tenant column in a drive-by edit. That is a migration and needs a backup and a reviewed plan.
12. Never add a dependency without saying why.
13. Keep diffs focused.
14. Update the audit note when a finding changes status.
15. Report files changed, commands run, results, limitations, and remaining risk.

## Stop and ask first

- Accounting treatment is ambiguous.
- A change would destroy or reinterpret books already stored in the browser.
- A security control would have to be bypassed.
- The change needs production secrets.
- The change conflicts with the signed customer scope.
- The change needs a server or a second company. Milestone 1 audit must be reviewed before that work.

## Current milestone

Milestone 1 is the audit in `docs/audit/`. Do not start Milestone 2 until a person reviews that audit. Multi-company production use stays off.
