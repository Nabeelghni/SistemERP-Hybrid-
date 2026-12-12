# Feature status matrix

Status date: 2026-11-07. This is a module inventory of the mounted SPA, not a line-by-line proof that every button works. An event handler is not verification.

Permission today is a client role check. The API column is `none` because the browser writes `localStorage` directly.

| Module | Intended action | Permission in the browser | Persistence | Status |
| --- | --- | --- | --- | --- |
| Login / logout | Local password check, session JSON | Any seeded or saved account | `hybrid_auth_session` | IMPLEMENTED_NOT_VERIFIED |
| Forgot password | Username plus derived recovery key, superadmin sets password back to the username | Superadmin for the reset | accounts in the books JSON | IMPLEMENTED_NOT_VERIFIED |
| Dashboard | Date window, ruler, export | Any signed-in role | Reads journals and invoices, plus a simulated wave | PARTIALLY_IMPLEMENTED |
| Journal | Create a balanced journal in an open period | Role menu | journals | IMPLEMENTED_NOT_VERIFIED |
| Recurring journal | Post the next scheduled journal | Role menu | journals | IMPLEMENTED_NOT_VERIFIED |
| Journal template | Save a pattern and post it | Role menu | templates in the store | IMPLEMENTED_NOT_VERIFIED |
| Fixed assets | Register, depreciate, write off | Role menu | fixed assets and journals | IMPLEMENTED_NOT_VERIFIED |
| Trial balance / statements / chart | Read account balances, division filter, reporting-currency column | Role menu | chart and journals | IMPLEMENTED_NOT_VERIFIED |
| Sales invoice / receipt | Raise invoice, receive payment | Role menu | invoices, journals, cash | IMPLEMENTED_NOT_VERIFIED |
| Vendor bill / payment | Raise bill, pay | Role menu | bills, journals, cash | IMPLEMENTED_NOT_VERIFIED |
| Credit note / debit note | Reduce AR or AP and post | Role menu | notes and journals | IMPLEMENTED_NOT_VERIFIED |
| Aging | Bucket open items | Role menu | computed, anchored at 2026-11-03 | PARTIALLY_IMPLEMENTED |
| FX revaluation | Post USD difference once | Role menu | journals, fx items | IMPLEMENTED_NOT_VERIFIED |
| Cash and bank / reconcile | Record movement, mark lines | Role menu | cash transactions | IMPLEMENTED_NOT_VERIFIED |
| Products / stock | Catalog, stock from documents, adjustment without a journal | Role menu | products, adjustments | PARTIALLY_IMPLEMENTED |
| Sales orders / procurement | Orders and requisitions | Role menu | those documents | IMPLEMENTED_NOT_VERIFIED |
| Settings | Branding, modules, business rules, Helios/Nocturne, glass | Admin and above; logo superadmin; level 5 developer | settings in the JSON | IMPLEMENTED_NOT_VERIFIED |
| Access | Create and disable accounts | Superadmin, not over developer | accounts | IMPLEMENTED_NOT_VERIFIED |
| Audit log | Show events except superadmin and developer | Admin menu | same JSON | PARTIALLY_IMPLEMENTED |
| HyCopilot | Answer from the current books or say it does not understand | Any signed-in user | reads the store in memory | IMPLEMENTED_NOT_VERIFIED |
| Guide | SOP, ERD, BPMN text | Any signed-in user | static | IMPLEMENTED_NOT_VERIFIED |
| SQL / JSON backup | Download or replace the JSON | Whoever can open the screen | browser file | IMPLEMENTED_NOT_VERIFIED |
| Server API, RLS, MFA, tenant admin | Required by the guide before a second company | Not built | Not built | NOT_IMPLEMENTED |

Loading and empty states are inconsistent. Many screens still use hardcoded white, zinc, and `#FF5B22` classes that CSS tries to restyle. That is a presentation defect, not a substitute for BL-001 or SEC-001.
