# Security findings

Reviewer: not yet assigned. Status date: 2026-11-07. OWASP ASVS was used as a checklist, not as a certification. No control below is claimed to meet ASVS.

| ID | Severity | Evidence | Impact | Fix | Test to close | Status |
| --- | --- | --- | --- | --- | --- | --- |
| SEC-001 | Critical | Books, accounts, and password hashes are JSON in `localStorage` (`hybridErpStore.ts` autosave). No server checks the write | Anyone with the browser profile, an extension, or a copied profile can read and change the ledger | Move books and identity to a server and database. Do not do that inside a UI patch | A second browser profile cannot read or alter the first company's books | Open |
| SEC-002 | Critical | Session is `JSON.stringify` of the user, including `role`, with no signature (`LoginView.tsx`, `App.tsx`) | Editing `hybrid_auth_session` to `role: developer` grants Level 5 and every module. The app trusts that value | Server session, httpOnly cookie, server-side role lookup | Tampered client role is rejected | Open |
| SEC-003 | High | `recoveryKeyFor` in `src/auth/password.ts` is an FNV-style hash of the username | The reset key is not a secret. Knowing the username recomputes `HY-…` | Single-use random token, stored as a hash, with an expiry. Needs a server to be meaningful | Key cannot be recomputed from the username; second use fails | Open |
| SEC-004 | High | `hashPassword` is salted SHA-256. `passwordMatches` still accepts plaintext and unsalted `sha256:` | SHA-256 is too fast for passwords. A copied `localStorage` file can be guessed offline. Seed accounts start as the username | A password KDF (Argon2id or bcrypt) on the server. Stop accepting plaintext after migration | Plaintext stored password no longer matches; hash is not raw SHA-256 | Open |
| SEC-005 | High | `DEFAULT_ACCOUNTS` passwords equal the usernames (`staff`, `admin`, `superadmin`, `developer`) | A fresh browser is an open ledger | Require a password change before the first real company data is entered. Do not print the passwords in the UI | New install cannot post a journal until the seed password is replaced | Open |
| SEC-006 | Medium | `pushAudit` returns immediately when `role` is `superadmin` or `developer` (`hybridErpStore.ts`) | The accounts that can change access and settings leave no audit row. The log itself is in the same editable JSON | Audit privileged actions. Store the log where the actor cannot delete it | A settings change by superadmin creates an append-only event | Open |
| SEC-007 | Medium | No login throttle, MFA, session expiry, or CSRF defense | Unlimited local guesses. MFA and CSRF do not exist because there is no server session | Add them with the server in SEC-001. Do not fake a lockout that only hides a button | Repeated failures lock or delay the account on the server | Open |
| SEC-008 | Low | `express` and `@google/genai` are dependencies. The running app does not mount them. `.env.example` has no live secret | Unused packages widen the install. A future edit could call Gemini with books in the prompt | Remove unused packages in a reviewed change, or document a real server use | `npm run dev` still builds after removal | Open |

No RLS policies exist. No security headers are set by an application server. Forex calls are browser fetches to public rate hosts; they are not a server-side SSRF sink because there is no server.

Passwords, recovery keys, and session JSON must not be pasted into tickets or screenshots.
