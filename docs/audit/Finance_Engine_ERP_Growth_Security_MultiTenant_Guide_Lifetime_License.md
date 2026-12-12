# FINANCE ENGINE ERP

## Growth Engineering, Security, Multi-Tenant Readiness & VPS Deployment Guide

**Purpose:** Master engineering brief for improving the existing Finance
Engine ERP, preparing deployment, auditing business logic and security,
and preparing a reusable multi-company architecture template.

**Initial customer:** PT Mypass\
**Development model:** Growth product, developed iteratively with Cursor
AI, Claude Code, Google AI Studio, and future AI-assisted tools.\
**Important status:** This document is a target architecture and
implementation framework. It is not proof that the current application
is secure, production-ready, or multi-tenant capable.

------------------------------------------------------------------------

# 0. Executive direction

Develop the existing Finance Engine ERP into a reliable, secure,
maintainable product that can initially serve PT Mypass and later
support other companies without rebuilding the application.

The immediate objective is **not** to launch a public SaaS service or
onboard multiple companies now. The immediate objective is to:

1.  Audit the actual repository, architecture, security, data model, and
    business logic.
2.  Fix critical defects and complete the workflows required by PT
    Mypass.
3.  Prepare a repeatable VPS deployment and operational process.
4.  Establish a multi-tenant-ready design and onboarding template for
    future companies.
5.  Maintain a clean, testable codebase that can grow through
    AI-assisted development without accumulating AI-generated technical
    debt.

## Non-negotiable principles

-   Correctness before appearance.
-   Security and authorization must be enforced server-side and, where
    supported, at database level.
-   No fake data, fake success messages, placeholder controls presented
    as functional, or mock persistence in production paths.
-   Do not rewrite working modules without evidence and an approved
    migration plan.
-   A feature is complete only when its acceptance criteria and tests
    pass.
-   Prefer small, reviewable changes over broad rewrites.
-   Database migrations and deployment changes require backup and
    rollback plans.
-   Prepare multi-tenancy now, but do not activate multi-company
    production use until isolation has been tested.
-   Enforce the contracted license term: the current product baseline is
    perpetual/non-expiring, and recurring service dates must not expire
    the base software license.
-   Never expose secrets in source control or browser bundles.
-   Documentation must reflect the real implementation.

------------------------------------------------------------------------

# 1. Scope and project context

## 1.1 Initial operating scope

PT Mypass is the initial customer. The system must be stable and secure
for its agreed operational use before a second company is onboarded.

### Commercial licensing baseline: perpetual non-exclusive license

The intended software licensing model for this product is a **perpetual
(non-expiring), non-exclusive license** for the customer legal entity/
tenant and the modules or capabilities stated in its agreement.

For this guide, `PERPETUAL` means:

-   The licensed right to use the contracted software does not have a
    fixed calendar expiry date.
-   The customer does not need to renew the base software license merely
    because time has passed.
-   The base software license must not be implemented as a five-year
    license or silently converted into a time-limited subscription.
-   The license remains subject to its agreed scope and to any
    expressly written suspension or termination grounds in the signed
    agreement. Perpetual does not mean irrevocable in every circumstance.
-   Use the contractual term `perpetual` or define `lifetime` explicitly
    as non-expiring. Do not leave `lifetime` open to interpretation as
    the lifetime of the vendor, customer, product, or hosting service.

The baseline is **non-exclusive**: the vendor retains the right to develop,
market, license, and support the same or substantially similar product
for other customers. Each customer must have its own tenant, access
controls, configuration, and properly isolated data. A customer license
does not grant ownership of the product or an exclusive market right.

The default license scope is the named contracting legal entity/tenant
and the modules/features expressly included in its agreement. Affiliates,
subsidiaries, additional legal entities, resale, sublicensing, or transfer
to another organization are not automatically included; the agreement
must say whether any of them are permitted. User, branch, site, and
volume limits apply only when explicitly stated in the agreement.

A perpetual software license is separate from the following services
and rights:

-   **Source code and intellectual property:** remain with the vendor
    unless a separate written assignment or source-code license says
    otherwise. A right to use the software does not by itself provide
    source code or ownership.
-   **Customer data:** customer/tenant business data remains under the
    customer's ownership or control as defined by the agreement. Data
    access, export, retention, and deletion must be documented.
-   **Hosting and infrastructure:** VPS, cloud resources, domain, DNS,
    storage, backups, monitoring, and managed operations are separate
    charges/responsibilities unless expressly included. Ending a hosting
    service may affect hosted access, but must not silently convert the
    perpetual software license into an expired license. The agreement
    must define the deployment/continuity option and data-export process
    if vendor-managed hosting ends.
-   **Maintenance, support, and updates:** the perpetual license alone
    does not promise unlimited support, a service-level commitment, or
    every future release/update. Coverage, response times, security
    patches, upgrades, and their fees or included period must be defined
    separately.
-   **Custom development and integrations:** are separately scoped,
    approved, tested, and priced unless included in a written statement
    of work.

The agreement must explicitly define:

-   Contracting legal entity, tenant, licensed modules/features, and any
    user/branch/site limits.
-   Perpetual license grant, effective date, permitted use, and any
    restrictions on transfer or sublicensing.
-   License fee, payment terms, taxes, and consequences of non-payment.
-   Source-code ownership, delivery/access rights, and any deployment
    rights needed if vendor-managed hosting ends.
-   Ownership/control, portability, export format, retention, and
    deletion process for customer data.
-   Hosting and infrastructure responsibility, availability, backups,
    recovery, and migration/exit assistance.
-   Maintenance, support, update/upgrade scope, service levels, and fees.
-   Custom development, integrations, acceptance, and intellectual
    property treatment for commissioned work.
-   Permitted vendor licensing to other companies and customer
    confidentiality/data-isolation protections.
-   Suspension/termination grounds, notice and cure process where
    applicable, consequences, and customer data export arrangements.

Do not infer a price, hosting commitment, source-code transfer,
unlimited support, unlimited future updates, exclusivity, or a right to
use the software for additional legal entities from the word `lifetime`.
This engineering guide records the intended product behavior; the signed
customer agreement controls the actual commercial grant. Have the final
agreement reviewed by qualified Indonesian legal counsel before signing.

## 1.2 Included work

-   Repository and architecture audit.
-   Functional and business-logic audit.
-   Database integrity and access-control review.
-   Authentication, authorization, roles, and permissions.
-   Financial accounting correctness checks.
-   Repair of incomplete pages, broken controls, forms, routes,
    overlays, and layouts.
-   Production deployment preparation.
-   VPS deployment template and runbooks.
-   Backup, restore, monitoring, and incident response preparation.
-   Future multi-tenant architecture template.
-   Tenant onboarding and System Owner Console design.
-   CI/CD and AI-assisted development workflow.
-   Tests, documentation, and release acceptance criteria.

## 1.3 Not automatically included

Do not build these unless an approved requirement or repository audit
justifies them:

-   Public self-service registration.
-   Automatic payment collection/billing platform.
-   Dedicated infrastructure for every customer.
-   Arbitrary user-written scripts or code execution.
-   Unrestricted workflow scripting.
-   AI-generated accounting entries without deterministic validation and
    approval.
-   Unrequested microservices or Kubernetes.
-   A full rewrite of the ERP.
-   Unrequested modules unrelated to the current business requirements.

------------------------------------------------------------------------

# 2. First action: repository discovery and baseline audit

Before modifying code, inspect the actual repository. Do not infer the
stack from screenshots or prior descriptions.

## 2.1 Discover and document

Identify:

-   Frontend framework and version.
-   Backend framework and runtime.
-   Database engine and version.
-   ORM/query layer.
-   Authentication provider and session model.
-   API routes and endpoint inventory.
-   File/object storage provider.
-   External integrations and AI APIs.
-   Build tooling and package manager.
-   Current deployment method.
-   Environment variables and secret references.
-   Database migrations and schema.
-   Row Level Security policies, if applicable.
-   Existing automated tests.
-   Logging and monitoring.
-   Background jobs, scheduled tasks, and queues.
-   Domain, DNS, and hosting assumptions, if present.

Inspect dependency manifests and lockfiles. Do not upgrade dependencies
indiscriminately. Identify vulnerable, abandoned, incompatible, or
unnecessary packages and propose controlled upgrades.

## 2.2 Inventory all modules and controls

Create an inventory of every route, page, module, interactive control,
API endpoint, database table, and background process.

For each UI control, record: - Page and component. - Intended action. -
Required permission. - API/server action called. - Database entities
affected. - Loading, success, error, and empty states. - Test
coverage. - Actual status.

Use these statuses:

-   `IMPLEMENTED_AND_VERIFIED`
-   `IMPLEMENTED_NOT_VERIFIED`
-   `PARTIALLY_IMPLEMENTED`
-   `NOT_IMPLEMENTED`
-   `BROKEN`
-   `NOT_APPLICABLE`

An event handler does not prove that a button works.

## 2.3 Required audit documents

Create or update:

-   `docs/audit/ARCHITECTURE_BASELINE.md`
-   `docs/audit/FEATURE_STATUS_MATRIX.md`
-   `docs/audit/SECURITY_FINDINGS.md`
-   `docs/audit/BUSINESS_LOGIC_FINDINGS.md`
-   `docs/audit/DATA_MODEL_REVIEW.md`
-   `docs/audit/TECHNICAL_DEBT.md`
-   `docs/audit/REMEDIATION_PLAN.md`

Every finding must include: - Unique ID. - Severity. - Affected
module/file/table/endpoint. - Reproduction steps or evidence. -
Impact. - Recommended fix. - Test required to close the finding. -
Status and reviewer.

Severity:

  -----------------------------------------------------------------------
  Level                   Meaning                 Release response
  ----------------------- ----------------------- -----------------------
  Critical                Data breach,            Stop release; remediate
                          cross-company exposure, immediately
                          authentication bypass,  
                          destructive financial   
                          corruption, remote code 
                          execution               

  High                    Privilege escalation,   Must fix before
                          major accounting error, production
                          unauthorized financial  
                          operation,              
                          sensitive-data exposure 

  Medium                  Material workflow       Fix before relevant
                          defect, incomplete      module release or
                          validation,             document approved
                          insufficient            exception
                          auditability,           
                          recoverable data issue  

  Low                     Minor usability,        Prioritize in backlog
                          maintainability, or     
                          presentation issue      
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 3. Security engineering requirements

The application handles commercially sensitive and financial data.
Security must be designed and tested, not assumed.

Use OWASP ASVS as a verification framework and OWASP Top 10 as a
risk-awareness reference. Select applicable controls based on the real
architecture and risk profile. Do not claim certification or compliance
without a documented assessment.

## 3.1 Authentication

Verify and implement as appropriate:

-   Secure password storage through a trusted authentication
    provider/library and modern password hashing.
-   Secure login and logout.
-   Session expiration and revocation.
-   Password reset using single-use, time-limited tokens.
-   Protection against brute force and credential stuffing.
-   MFA for system owners and privileged company administrators.
-   Secure cookie settings when cookie-based sessions are used.
-   No sensitive authentication data in logs.
-   Account invitation, activation, suspension, deactivation, and
    recovery.

Do not build custom cryptography. Prefer a maintained identity provider
or established framework.

## 3.2 Authorization and RBAC

Authorization must be enforced on the server/API and database where
possible.

Use permission-based checks. Example permission keys:

-   `dashboard.read`
-   `products.read`
-   `products.create`
-   `products.update`
-   `products.archive`
-   `inventory.adjust`
-   `transactions.create`
-   `transactions.approve`
-   `transactions.post`
-   `journals.read`
-   `journals.reverse`
-   `reports.export`
-   `users.manage`
-   `settings.manage`
-   `audit_logs.read`

Requirements:

-   Deny by default.
-   Check authorization on every protected operation.
-   Validate ownership of the specific object, not merely access to the
    page.
-   Enforce separation of duties for sensitive approvals where required.
-   Prevent users from granting themselves elevated permissions.
-   Never trust role, company, tenant, or permission values supplied by
    the browser.
-   Audit privileged permission changes.

Suggested roles, to be mapped to PT Mypass's real responsibilities:

-   System Owner: manages the product platform; does not automatically
    receive access to customer financial records.
-   Company Administrator: manages users and settings within one
    company.
-   Finance Manager: approves permitted finance operations and views
    authorized reports.
-   Finance Staff: creates permitted financial records.
-   Inventory Staff: manages permitted inventory operations.
-   Sales/Operations Staff: manages permitted sales or service
    operations.
-   Auditor: read-only access to explicitly authorized records and logs.

## 3.3 API and application security

Inspect and test:

-   Broken access control and IDOR.
-   SQL injection and unsafe query construction.
-   XSS.
-   CSRF where relevant to the authentication model.
-   SSRF in URL-fetching/document-processing features.
-   Unsafe file upload and download.
-   Path traversal.
-   Mass assignment.
-   Excessive data exposure.
-   Rate limiting and abuse controls.
-   CORS configuration.
-   Security headers.
-   Input validation and output encoding.
-   Error messages leaking internals.
-   Dependency vulnerabilities.
-   Exposed development/debug endpoints.
-   Insecure defaults and public storage buckets.

Do not expose stack traces, SQL errors, secrets, or environment
configuration to ordinary users.

## 3.4 Secrets and environment configuration

-   Store secrets in server-side environment variables or a secrets
    manager.
-   Never commit real `.env` files.
-   Provide `.env.example` with placeholders only.
-   Separate development, staging, and production credentials.
-   Rotate credentials if committed, exposed in logs, screenshots, or
    frontend bundles.
-   Never put service-role database keys or privileged API keys in
    browser code.
-   Restrict production secret access.
-   Document key rotation.

## 3.5 Encryption and transport

-   Enforce HTTPS/TLS in production.
-   Use maintained TLS configuration through a reverse proxy or hosting
    platform.
-   Encrypt backups and sensitive object storage.
-   Use database TLS when connections cross untrusted networks.
-   Use provider-supported encryption at rest.
-   Do not invent custom encryption schemes.
-   Document encryption scope and key access.

## 3.6 Audit logging

Capture security-relevant and business-critical actions:

-   Authentication events where appropriate.
-   User invitation, activation, suspension, and removal.
-   Role and permission changes.
-   Company setting changes.
-   Product and inventory adjustments.
-   Transaction creation, approval, posting, reversal, and cancellation.
-   Financial configuration changes.
-   Sensitive exports/access where justified.
-   Tenant configuration and license changes.
-   System-owner support access.

Each event should include, as applicable: - Event ID. - UTC timestamp. -
Actor/user ID. - Company/tenant ID. - Action. - Resource type and ID. -
Outcome. - Request/correlation ID. - Necessary source metadata. -
Before/after values for appropriate changes, with sensitive fields
redacted.

Audit logs must be append-only for ordinary application users,
permission-restricted, protected against unauthorized
modification/deletion, retained according to policy, and included in
backup planning. Never log passwords, tokens, API keys, or unnecessary
personal data.

## 3.7 File and document security

-   Validate file type, extension, size, and content where practical.
-   Generate storage names server-side.
-   Store private documents in private buckets/object storage.
-   Use short-lived signed URLs where appropriate.
-   Enforce tenant and user authorization on every file operation.
-   Prevent public listing of customer documents.
-   Include tenant ownership in file metadata and access checks.
-   Scan uploads where justified by the threat model and infrastructure.

------------------------------------------------------------------------

# 4. Business logic and ERP correctness audit

A financial ERP is not ready merely because screens load. Each important
workflow must be traceable from user action to validated business
operation, persistence, accounting impact, and reporting.

## 4.1 General workflow rules

For every workflow:

1.  Identify actor and required permission.
2.  Validate input on the server.
3.  Validate entity ownership under the active company/tenant.
4.  Check business preconditions and current state.
5.  Execute related writes atomically where required.
6.  Prevent duplicate submissions and replay.
7.  Record the audit event.
8.  Return clear success/failure results.
9.  Update affected reports/read models consistently.
10. Test normal, invalid, unauthorized, concurrent, and failure
    scenarios.

Use database transactions for operations that must succeed or fail
together. Use idempotency keys or equivalent controls for retried
operations.

## 4.2 Financial accounting

Verify, where features exist:

-   Double-entry journal balance: total debits equal total credits.
-   Correct account mapping for each posting source.
-   Journal creation is atomic with the originating transaction.
-   Posted journals cannot be silently edited or deleted.
-   Corrections use traceable reversal/adjustment entries.
-   Period close/reopen requires controlled permission and audit.
-   Currency precision and rounding are consistent.
-   Tax calculations follow approved rules and configuration.
-   Revenue, expenses, assets, liabilities, and equity are classified
    correctly.
-   Cash/bank balances reconcile with underlying movements.
-   Reports reconcile to ledger data.
-   Accounting periods and timezone boundaries are consistent.
-   Cancelled, voided, returned, and reversed transactions have correct
    accounting effects.
-   Duplicate invoice/payment posting is prevented.
-   Negative values and edge cases follow approved policy.

Do not invent accounting treatment. Flag ambiguous rules for
confirmation by the responsible finance/accounting professional.

## 4.3 Product and inventory

Verify:

-   SKU uniqueness rules.
-   Units of measure and conversions.
-   Opening stock.
-   Stock receipts and issues.
-   Sales and purchase movements.
-   Stock adjustments with reason and approval where required.
-   Returns.
-   Reservation if supported.
-   Negative-stock policy.
-   Inventory valuation method.
-   Cost of goods sold integration.
-   Historical product references.
-   Archived products remain available in historical transactions.
-   Concurrent stock movements do not cause lost updates.

Never change stock by directly overwriting quantity without a
corresponding movement or controlled adjustment record.

## 4.4 Sales, purchasing, and service operations

Document actual lifecycle and allowed state transitions for every
existing workflow.

Examples, only where applicable:

-   Quotation → approval → sales order → delivery/service completion →
    invoice → payment.
-   Purchase request → purchase order → receipt → supplier invoice →
    payment.
-   Service request → quotation → work order → technician assignment →
    completion evidence → customer approval → invoice.
-   Returns, cancellations, partial fulfillment, and credit notes.

Do not impose workflows that conflict with PT Mypass's actual business
process.

## 4.5 Reports and dashboard

-   Use real persisted data.
-   Reconcile totals with source records and ledger.
-   Define consistent date-filter boundaries.
-   Enforce company/business-unit filters server-side.
-   Apply the same authorization and filters to exports.
-   Distinguish empty, loading, and error states.
-   Document cache/aggregation consistency.
-   Do not show hardcoded demo numbers in production.

## 4.6 Business logic test matrix

Test: - Valid and invalid transactions. - Unauthorized operations. -
Cross-tenant attempts. - Duplicate submission. - Concurrent updates. -
Partial failure in multi-table writes. - Reversal/cancellation. -
Closed-period operations. - Date/timezone boundaries. - Rounding and
currency precision. - Report reconciliation. - Data export. -
Archived/deleted related entities. - Permission changes during active
sessions.

------------------------------------------------------------------------

# 5. Future multi-company architecture template

## 5.1 Current decision

PT Mypass is the only planned production customer for now. The
application does not need to onboard other companies immediately.

Prepare the codebase so a future second customer can be onboarded
through controlled configuration and provisioning, not a source-code
fork.

Recommended target:

-   One maintained application codebase.
-   Tenant-aware domain model.
-   Tenant-aware authorization.
-   Tenant-specific configuration.
-   Repeatable tenant provisioning.
-   Shared database with strong database-level isolation as the initial
    standard option, if compatible with the current provider.
-   Option to move selected enterprise customers to separate databases.
-   Dedicated application/database only when commercially and
    technically justified.

Do not enable multi-tenant production operation until isolation tests
pass.

## 5.2 Conceptual tenant model

Use a stable internal tenant ID. Do not use company name as a security
key.

Possible entities:

### `tenants`

-   `id`
-   `legal_name`
-   `display_name`
-   `status`
-   `created_at`
-   `updated_at`

### `tenant_memberships`

-   `id`
-   `tenant_id`
-   `user_id`
-   `status`
-   `created_at`

### `roles`

-   `id`
-   `tenant_id` if roles are tenant-specific, or global definitions if
    safely supported
-   `name`

### `permissions`

-   `id`
-   `key`
-   `description`

### `role_permissions`

-   `role_id`
-   `permission_id`

### `tenant_settings`

-   `tenant_id`
-   `setting_key`
-   typed/structured setting value
-   `version`
-   `updated_at`

### `tenant_modules`

-   `tenant_id`
-   `module_key`
-   `enabled`
-   `entitlement_source`
-   `updated_at`

### `licenses`

-   `id`
-   `tenant_id`
-   `license_type` — `PERPETUAL` for the product's current baseline
-   `status` — for example `PENDING`, `ACTIVE`, `SUSPENDED`, or
    `TERMINATED`
-   `effective_at`
-   `expires_at` — nullable; it **must be NULL for a perpetual license**
    and must not be used to time-expire that license
-   `contract_reference`
-   `user_limit` only if contractually relevant
-   `created_at`
-   `updated_at`

Model recurring services such as hosting, managed operations, or a
maintenance/support plan separately if they are sold on a recurring
basis. Their billing or end dates must not automatically expire or
terminate the tenant's perpetual base software license. Keep module
entitlements connected to the license/contract scope through the
appropriate tenant-module records.

These are conceptual templates, not instructions to blindly duplicate
existing schema. Reconcile them with the current data model before
migration.

## 5.3 Tenant ownership rules

Every tenant-owned business record must have an explicit tenant
relationship, directly or through a rigorously enforced parent
relationship.

Review: - Products. - Categories. - Customers. - Suppliers. -
Transactions. - Invoices. - Payments. - Expenses. - Journal entries and
lines. - Inventory and stock movements. - Purchase orders. - Service
orders. - Attachments/documents. - Custom fields. - Workflows. -
Dashboard preferences. - Exports and generated reports.

Isolation must apply to reads, inserts, updates, deletes, search,
exports, files, background jobs, notifications, analytics, caches, and
AI context.

Adding `tenant_id` to a few tables does not complete multi-tenancy.

## 5.4 Tenant isolation enforcement

For every request:

1.  Authenticate the user.
2.  Resolve tenant from a trusted membership/session context.
3.  Verify active membership.
4.  Verify action permission.
5.  Scope the operation to the validated tenant.
6.  Enforce database policies where supported.
7.  Validate tenant ownership of all referenced records.
8.  Record relevant audit events.

Never trust a tenant ID supplied only by URL, browser state, hidden
field, local storage, or an unvalidated request body.

If using PostgreSQL: - Evaluate RLS on all tenant-exposed tables. -
Apply least-privilege grants. - Cover SELECT, INSERT, UPDATE, and DELETE
as applicable. - Use `WITH CHECK` for inserted/updated rows. - Ensure
privileged database roles and service credentials are never exposed to
the browser. - Review views, functions, triggers, RPCs, and storage
policies for tenant leaks. - Test using actual application roles, not
only database-owner credentials. - Prevent cross-tenant foreign-key
references with suitable composite constraints where appropriate.

If using another provider, implement equivalent server-side and
database-level controls supported by that provider.

## 5.5 Tenant isolation acceptance tests

Create two synthetic test tenants: - Tenant A: PT Mypass test tenant. -
Tenant B: separate test company.

Create users in each tenant and attempt: - Read Tenant B record as
Tenant A. - Update Tenant B record as Tenant A. - Delete Tenant B record
as Tenant A. - Insert Tenant A transaction referencing Tenant B
customer/product. - Export Tenant B data as Tenant A. - Read Tenant B
attachment as Tenant A. - Search Tenant B records as Tenant A. - Access
Tenant B through guessed IDs. - Invoke background/report/API operations
with incorrect tenant context.

Expected result: all unauthorized attempts are denied without leaking
data in responses, logs, exports, or error messages. Also test
legitimate access to ensure normal workflows still work.

## 5.6 Future tenant onboarding template

When a second company is approved:

1.  Create tenant record.
2.  Verify customer identity and contract.
3.  Select deployment tier: shared or dedicated database.
4.  Provision tenant configuration.
5.  Enable contracted modules only.
6.  Invite initial Company Administrator.
7.  Configure company profile, timezone, currency, fiscal settings, and
    numbering.
8.  Apply tenant permissions and workflow defaults.
9.  Run automated isolation tests.
10. Import master/opening data through a validated import process if
    required.
11. Perform customer acceptance testing.
12. Activate tenant.
13. Record provisioning and activation events.

This is a future template. It is not permission to activate public
registration or automatic tenant creation now.

## 5.7 System Owner Console template

Design a privileged product-owner console with: - Tenant/company
directory. - Tenant status. - License type/term and status (including
whether it is perpetual). - Contracted module entitlements. - Separate
hosting, maintenance, and support service status. - Provisioning status.
- Deployment tier. - Application version. - Backup status. - Usage/health
indicators. - Support-access request and approval. - Tenant
suspension/reactivation. - Audit history.

Boundaries: - Company administrators cannot access this console. -
System Owner access does not automatically grant access to customer
financial data. - Support access must be time-limited, approved, scoped,
logged, and visible to the customer where appropriate. - Suspension must
not delete data. - A perpetual license must never be marked expired only
because a date passed or a maintenance/hosting agreement ended. - Any
suspension or termination must follow the signed agreement, be audited,
and preserve customer data and the agreed export/exit process. - Ending a
recurring service may stop that specific managed service or hosted access
according to the agreement, but must not silently rewrite the base
software license status.

## 5.8 Perpetual license entitlement and enforcement

The application must distinguish the base software license from
recurring operational services.

Required behavior:

1. Resolve the tenant's license and entitlements on the server from
   trusted tenant/contract records.
2. An `ACTIVE` `PERPETUAL` license remains active without a time-based
   expiry check. A null `expires_at` on a perpetual license means
   non-expiring; it must not be treated as expired or invalid.
3. Do not run scheduled jobs that expire perpetual licenses based on
   elapsed time, anniversary dates, renewal dates, or maintenance
   contract dates.
4. Check module access against the contracted tenant-module entitlements
   and license status, not a hardcoded global plan or browser-supplied
   value.
5. Track hosting, maintenance, support, and other recurring service
   entitlements separately. Ending one of those services changes only
   the relevant service entitlement, subject to the contract; it does
   not automatically terminate the perpetual software license.
6. Apply suspension or termination only through an authorized,
   audited workflow based on an explicit contractual ground. Preserve
   tenant data and make the agreed export/exit process available.
7. Do not interpret a perpetual license as a promise of perpetual
   hosting, perpetual support, source-code delivery, or unlimited
   upgrades.

Minimum acceptance tests:

- An active perpetual license remains usable after simulated passage of
  years and has no automatically generated expiry date.
- `expires_at = NULL` for a perpetual license is interpreted as
  non-expiring, not expired.
- Ending/expiring a maintenance or support service does not disable the
  base perpetual license.
- Ending a hosting service affects only hosted-service access as
  contractually configured and does not delete or corrupt tenant data.
- A properly authorized suspension/termination changes the license
  status, records an audit event, and preserves data/export procedures.
- Tenant A cannot change, read, or use Tenant B's license or entitlements.

Do not implement these rules by assuming the existing schema already
supports them. Inspect current license, subscription, tenant-module,
access-control, and scheduled-job logic first; propose migrations and
tests based on the actual repository.

------------------------------------------------------------------------

# 6. Customization architecture

Support configuration without creating a separate codebase per customer.

Possible configuration areas: 1. Company profile and branding. 2. Module
entitlements. 3. Menu/navigation visibility. 4. Business units. 5.
Financial preferences. 6. Document numbering. 7. Typed custom fields
with validation. 8. Controlled approval workflows. 9. Document
templates. 10. Dashboard widget configuration. 11. Localization and
timezone. 12. Roles and permissions.

Safety boundaries: - No arbitrary SQL or JavaScript from
administrators. - No unrestricted script execution. - Custom fields use
defined types and validation. - Workflow transitions are validated
server-side. - Configuration is tenant-scoped, versioned, and audited. -
Core accounting invariants cannot be overridden. - Configuration changes
have validation and rollback.

------------------------------------------------------------------------

# 7. VPS and production deployment blueprint

Deployment must follow the stack discovered in the repository. Do not
assume a framework or provider.

## 7.1 Target deployment pattern

For the initial PT Mypass deployment, consider:

-   Domain and DNS.
-   HTTPS/TLS.
-   Reverse proxy such as Nginx or Caddy.
-   Frontend static build or application service, depending on
    framework.
-   Backend/API service.
-   Database service or managed database.
-   Private object storage for documents.
-   Centralized application/security logs.
-   Offsite backups.
-   Monitoring and alerting.

A single VPS may be acceptable for a small initial deployment if
capacity, availability, security, and backup limitations are understood.
A managed or separately hosted database may be preferable as risk and
workload grow.

Do not expose database ports publicly unless explicitly justified and
protected.

## 7.2 Example initial VPS sizing

Planning estimate only: - 4 vCPU. - 8 GB RAM. - 100--160 GB NVMe. -
Supported Ubuntu LTS. - Docker/Compose if compatible. - Reverse proxy
with TLS. - Firewall and restricted SSH. - External backup destination.

Final sizing must consider concurrent users, API load, database
size/growth, document storage, report generation, background jobs, AI
usage, peak periods, and recovery objectives.

## 7.3 Environments

### Development

-   Local development.
-   Synthetic/sanitized data.
-   No production credentials.
-   Automated tests.

### Staging

-   Production-like configuration.
-   Separate database and credentials.
-   Migration rehearsal.
-   UAT and security testing.
-   No real customer data unless explicitly approved and protected.

### Production

-   Approved release artifact.
-   Restricted access.
-   TLS and production secrets.
-   Backups and monitoring.
-   Tested migration/rollback plan.
-   Named operators.

## 7.4 VPS hardening

-   SSH key authentication.
-   Disable password SSH login where operationally safe.
-   Disable direct root SSH login.
-   Use named non-root operator/deployment accounts.
-   Apply security updates.
-   Configure minimum-required inbound firewall ports.
-   Restrict database access to private networks/approved hosts.
-   Use least-privilege service accounts.
-   Avoid running application processes as root.
-   Pin and review container images.
-   Do not mount Docker socket into app containers unless strictly
    required.
-   Protect Docker daemon access.
-   Configure log rotation and disk alerts.
-   Configure time synchronization.
-   Document recovery access.
-   Review exposed services and ports.

## 7.5 Deployment deliverables

Create or update as applicable: - `Dockerfile` - `compose.yaml` or
`docker-compose.yml` - `.dockerignore` - `.env.example` - Reverse proxy
configuration. - Health-check endpoint. - Database migration commands. -
Deployment script or CI/CD workflow. -
`docs/deployment/VPS_DEPLOYMENT.md` - `docs/deployment/ROLLBACK.md` -
`docs/deployment/ENVIRONMENT_VARIABLES.md` -
`docs/operations/BACKUP_AND_RESTORE.md` -
`docs/operations/INCIDENT_RESPONSE.md`

Do not invent ports, commands, build paths, or environment variable
names. Derive them from the repository.

------------------------------------------------------------------------

# 8. Backup, recovery, and continuity

A backup is not proven until restoration has been tested.

Define: - Database backup frequency. - Full/incremental strategy where
supported. - Point-in-time recovery if required and available. -
File/object storage backup. - Encryption. - Offsite location. -
Retention periods. - Access controls. - Backup monitoring. - Restore
testing schedule.

Agree Recovery Point Objective (RPO) and Recovery Time Objective (RTO)
with PT Mypass based on business impact. Do not invent these values.

Test: - Full environment restoration. - Database-only restoration. -
File/document restoration. - Recovery after failed migration. - Recovery
from accidental deletion. - Tenant-specific recovery if future
architecture requires it.

Record date, duration, result, consistency checks, and issues.

Document response for: - Suspected account compromise. - Exposed API
key/database credential. - Cross-tenant data exposure. -
Ransomware/server compromise. - Database corruption. - Failed
deployment. - Data loss. - Unusual privileged activity.

Include containment, credential rotation, evidence preservation,
customer notification responsibilities, recovery, and post-incident
review.

------------------------------------------------------------------------

# 9. AI-assisted growth engineering workflow

The project may use Cursor AI, Claude Code, Google AI Studio, and future
AI coding tools. All tools must follow one engineering process. The
repository is the source of truth.

## 9.1 Repository instructions

Maintain a root `AGENTS.md` or equivalent. Tool-specific instructions
may reference it but must not contradict it.

Recommended documentation: - `AGENTS.md` - `README.md` -
`docs/ARCHITECTURE.md` - `docs/DATABASE.md` - `docs/SECURITY.md` -
`docs/CONTRIBUTING.md` - `docs/DECISIONS/` - `docs/TESTING.md`

## 9.2 Mandatory AI change protocol

Before a non-trivial change, the AI must: 1. Read project instructions.
2. Inspect relevant implementation, schema, and tests. 3. Identify exact
files to change. 4. State assumptions and risks. 5. Propose a small
plan. 6. Avoid unrelated edits.

After implementation, report: - Exact files changed. - Summary. - Tests
executed and actual results. - Tests not executed and why. - Known
limitations. - Migration/deployment notes.

Do not accept "everything is fixed" without test evidence.

## 9.3 Anti-AI-slop rules

Prohibited: - Rewriting whole files when a focused patch is
sufficient. - Duplicate components, hooks, utilities, API clients, or
types. - Dependencies without a clear reason. - Abstractions used once
without a real need. - Generic "enterprise" features unrelated to
requirements. - Fake dashboards, hardcoded metrics, mock API success, or
fabricated production records. - Placeholder buttons presented as
functional. - Silent error swallowing. - Unsafe `any`/type suppression
without justification. - Broad lint/type suppression or skipped tests to
make checks pass. - Empty tests or tests that only check rendering. -
Duplicated business rules that can drift. - Overly generic configuration
engines before requirements exist. - Premature microservices, event
buses, or Kubernetes without measurable need. - CSS overrides that hide
rather than fix layout defects. - Arbitrary timeouts to conceal race
conditions. - Fake loading/success behavior. - Destructive migrations
without backup, review, and rollback.

## 9.4 Code quality

-   Follow existing conventions unless demonstrably unsafe or broken.
-   Keep functions/components focused.
-   Use explicit domain and API types.
-   Centralize critical business rules in the trusted server/domain
    layer.
-   Validate at trust boundaries.
-   Use consistent error handling.
-   Remove dead code only after verifying it is unused.
-   Keep dependencies minimal and maintained.
-   Test business rules and security boundaries.
-   Avoid premature optimization.
-   Document non-obvious decisions.
-   Keep diffs reviewable.

## 9.5 AI-generated code review

Review generated code for: - Security flaws. - Tenant isolation. -
Permission bypass. - Incorrect accounting logic. - Data loss. - Race
conditions. - Unhandled errors. - Dependency additions. -
Accessibility. - Performance regressions. - Unnecessary complexity.

AI must not approve its own high-risk security, accounting, or
data-migration changes. Require human review.

------------------------------------------------------------------------

# 10. Testing strategy and definition of done

## 10.1 Test layers

Use existing test tools where possible. Add tools only when justified.

-   Unit tests for deterministic business rules.
-   Integration tests for API/database behavior.
-   Authorization tests.
-   Tenant isolation tests.
-   Financial reconciliation tests.
-   End-to-end tests for critical workflows.
-   Migration tests.
-   Backup/restore tests.
-   Representative performance tests.
-   Security and dependency scanning.

## 10.2 Minimum critical workflows

Test end-to-end where implemented: 1. Login/logout. 2. User invitation
and permission assignment. 3. Product creation/editing. 4. Inventory
receipt and adjustment. 5. Sales/service transaction. 6. Approval and
posting. 7. Invoice/payment. 8. Journal generation and balance. 9.
Financial reports and reconciliation. 10. Export permissions. 11. Audit
log creation. 12. Settings persistence. 13. Search/navigation. 14. Error
and retry handling. 15. Backup and restore.

Mark absent workflows as planned, not passed.

## 10.3 Definition of done

A change is done only when: - Requirements and acceptance criteria are
clear. - Implementation follows the existing architecture. - Server-side
validation and authorization exist. - Tenant ownership is enforced where
relevant. - No fake data/success behavior is introduced. - Loading,
empty, success, and error states are handled. - Tests are added or
updated. - Relevant tests pass. - Critical workflows are not
regressed. - Documentation is updated. - Migrations are reviewed and
reversible where possible. - Human review is completed for
security/accounting/data changes.

------------------------------------------------------------------------

# 11. Release gates

Do not declare the system finished based on appearance.

## Gate A --- Functional readiness

-   Critical pages load.
-   Critical buttons and forms work.
-   Data persists correctly.
-   No unresolved critical/high workflow defects.
-   Errors are visible and actionable.
-   Reports reconcile with source records.

## Gate B --- Security readiness

-   No known unresolved critical/high security findings.
-   Authentication and authorization tested.
-   Privileged actions protected.
-   Secrets are not exposed.
-   File access is authorized.
-   Database policies reviewed.
-   Audit logging works.
-   Dependencies and exposed services reviewed.

## Gate C --- Financial/data readiness

-   Journal balancing tests pass.
-   Duplicate posting protection works.
-   Transaction lifecycle rules are tested.
-   Inventory movements reconcile.
-   Migrations are validated.
-   Backup restore is tested.
-   Period/timezone behavior is verified.

## Gate D --- Deployment readiness

-   Staging deployment works.
-   Production configuration is documented.
-   TLS is enabled.
-   Firewall/SSH are hardened.
-   Monitoring and alerts are configured.
-   Backup schedule is active.
-   Rollback is rehearsed.
-   Operators are identified.

## Gate E --- Future multi-tenant readiness

Before another company is onboarded: - Tenant model is implemented. -
Tenant-owned tables and files are mapped. - Tenant context is securely
resolved. - RLS/equivalent database enforcement is tested. -
Cross-tenant read/write/delete/export tests pass. - Background jobs and
caches are tenant-scoped. - Tenant onboarding is repeatable. - Tenant
backup/recovery is documented. - System Owner Console is protected. -
Contract and support boundaries are documented.

The system may be ready for PT Mypass while multi-tenant production
operation remains disabled. Report those statuses separately.

------------------------------------------------------------------------

# 12. Implementation roadmap

Do not attempt all work in one AI coding session.

## Milestone 1 --- Baseline and risk discovery

-   Inspect repository and stack.
-   Map modules, APIs, tables, workflows.
-   Create audit findings.
-   Identify critical/high risks.
-   Establish baseline tests.
-   Avoid broad refactoring.

**Exit:** reviewed architecture baseline and prioritized remediation
backlog.

## Milestone 2 --- Critical security and data integrity

-   Fix authentication/authorization weaknesses.
-   Protect secrets.
-   Review database policies.
-   Repair audit logging.
-   Fix critical financial/data-integrity defects.
-   Add regression tests.

**Exit:** no unresolved critical security/data-integrity findings for PT
Mypass scope.

## Milestone 3 --- Functional completion

-   Repair incomplete pages and empty modules.
-   Repair critical controls.
-   Verify real API/database integration.
-   Fix loading/error/empty states.
-   Verify product, inventory, transaction, finance, and reporting
    workflows.

**Exit:** critical PT Mypass workflows pass end-to-end tests.

## Milestone 4 --- Deployment and operations

-   Prepare staging and production.
-   Configure VPS or selected hosting.
-   Configure TLS, firewall, secrets, logs, monitoring.
-   Implement backups.
-   Rehearse restore and rollback.

**Exit:** repeatable deployment and tested recovery.

## Milestone 5 --- Tenant-ready foundation

-   Design/review tenant data model.
-   Add tenant context and membership model.
-   Map tenant ownership.
-   Implement database-level isolation.
-   Add cross-tenant tests.
-   Keep external tenant onboarding disabled.

**Exit:** isolation passes automated and reviewed tests in a
non-production environment.

## Milestone 6 --- Future customer onboarding template

-   Build System Owner Console.
-   Build tenant provisioning workflow.
-   Build the perpetual license/module entitlement model, with any
    recurring hosting or maintenance entitlements modeled separately.
-   Document onboarding.
-   Test with synthetic Tenant A and Tenant B.
-   Do not activate a real second customer until contractual,
    operational, and security readiness is approved.

**Exit:** repeatable, tested onboarding process.

------------------------------------------------------------------------

# 13. Persistent instructions for Cursor AI, Claude Code, and future agents

Place these rules in `AGENTS.md` or the repository's equivalent project
instruction file.

## Engineering agent instructions

You are working on Finance Engine ERP, an existing growth-stage
financial ERP product.

Your role is to make controlled, evidence-based improvements to the
existing codebase.

### Mandatory behavior

1.  Inspect before editing.
2.  Follow current architecture unless a documented issue justifies a
    change.
3.  Read relevant schema, API, component, and test files before
    modifying them.
4.  Never invent existing features, tables, endpoints, or environment
    variables.
5.  Never replace real persistence with mock data in production paths.
6.  Never claim tests passed unless they were executed.
7.  Never suppress errors to make the interface appear successful.
8.  Never weaken authentication, authorization, RLS, or validation to
    make a feature work.
9.  Never trust tenant IDs or permissions supplied by the client.
10. Never modify posted financial records outside approved correction
    workflows.
11. Never make destructive schema changes without migration plan and
    backup.
12. Never add dependencies or architectural layers without explaining
    necessity.
13. Keep diffs focused and reviewable.
14. Update tests and documentation.
15. Report files changed, test results, limitations, and remaining
    risks.

### Required response format

**Understanding** - What is requested or broken? - What is current
behavior?

**Inspection** - Which files, tables, APIs, and tests were inspected?

**Plan** - What will change? - What will not change? - What are the
risks?

**Implementation** - Focused changes only.

**Verification** - Commands/tests actually executed. - Actual pass/fail
results. - Manual tests still required.

**Final status** - Implemented and verified. - Implemented but not
verified. - Partially implemented. - Not implemented. - Remaining risks.

### Stop conditions

Stop and request human clarification before proceeding if: - Accounting
treatment is ambiguous. - A migration may destroy or reinterpret
production data. - Tenant ownership cannot be established safely. - A
security control must be bypassed. - Required production
secrets/credentials are missing. - A change conflicts with a signed
customer requirement. - Existing architecture cannot support the change
without significant redesign.

------------------------------------------------------------------------

# 14. First prompt to run in the coding agent

Treat this document as engineering direction and acceptance framework,
not permission to implement everything at once.

Start with repository discovery and baseline audit.

Return:

1.  Confirmed technology stack.
2.  Existing architecture diagram.
3.  Current module and workflow inventory.
4.  Database and authentication assessment.
5.  Critical/high security findings.
6.  Business-logic and accounting findings.
7.  Deployment readiness findings.
8.  Multi-tenant readiness assessment.
9.  Prioritized remediation plan.
10. The first small implementation task recommended.

Do not begin a broad rewrite before the audit is reviewed.

The immediate target is a reliable and secure ERP for PT Mypass. VPS
deployment and future multi-company capability must be prepared through
documented, testable templates. Additional companies are a future
possibility, not a current production requirement.

**Success means the system is correct, secure, maintainable,
recoverable, and demonstrably tested---not merely that it looks finished
or that an AI coding tool says it is finished.**
