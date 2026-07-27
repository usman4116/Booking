# Final Product Requirements Document
## Backend-First Multi-Tenant Booking Platform

**Version:** 2.2 Final
**Status:** Approved implementation specification
**Initial vertical:** Salons, barbershops, nail studios, and non-medical beauty businesses
**Future verticals:** Mechanics, plumbers, electricians, consultants, and other appointment/service businesses
**Primary implementation agent:** OpenAI Codex
**UI/UX implementation tool:** Antigravity, after the backend contract is stable
**Canonical GitHub repository:** `https://github.com/junnaid-4/Multi-Tenant-Booking-Platform`
**Last updated:** 27 July 2026

---

# 0. Instructions for Codex

This document is the source of truth for backend implementation. Codex must read the entire document before creating the implementation plan or changing code.

The keywords **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** are requirements:

- **MUST/MUST NOT:** mandatory.
- **SHOULD/SHOULD NOT:** expected unless a documented technical blocker exists.
- **MAY:** optional.

If implementation details appear to conflict, use this priority:

1. Security and tenant isolation
2. Prevention of double bookings and data corruption
3. Explicit acceptance criteria
4. MVP scope
5. Future extensibility
6. UI preferences

Codex must not silently invent product behavior. If a decision is not explicitly covered and materially changes user behavior, data ownership, payments, privacy, or scope, Codex must record it as an unresolved decision instead of guessing.

## 0.1 Backend-first execution rule

The project will be executed in this order:

1. Database schema and migrations
2. Authentication and tenant isolation
3. Domain services and scheduling engine
4. Versioned REST API
5. Automated tests
6. API documentation and seed data
7. Backend deployment and verification
8. Antigravity UI/UX implementation against the stable API

Codex must not spend time building polished application UI during the backend phase. Minimal API documentation, test pages, or diagnostic views are allowed only when necessary to verify the backend.

## 0.2 Required backend deliverables

The completed backend must include:

- database migrations;
- seed data for at least two isolated demo businesses;
- Row-Level Security policies;
- versioned REST endpoints under `/api/v1`;
- OpenAPI 3.1 specification;
- environment-variable template with descriptions and no secrets;
- unit, integration, permission, concurrency, and scheduling tests;
- structured logging;
- error monitoring integration points;
- background-job/outbox processing;
- webhook idempotency;
- local development instructions;
- deployment instructions;
- architecture decision records for deviations from this PRD;
- a backend-to-frontend handoff document for Antigravity.

## 0.3 Mandatory repository bootstrap before implementation

The GitHub repository already selected for this product is:

```text
https://github.com/junnaid-4/Multi-Tenant-Booking-Platform
```

Repository identity:

- owner: `junnaid-4`;
- repository: `Multi-Tenant-Booking-Platform`;
- canonical local directory: `Multi-Tenant-Booking-Platform`;
- default branch: `main`;
- this repository is the only source repository for the MVP.

Codex MUST complete the following repository bootstrap before writing backend implementation code:

1. Verify that GitHub authentication has read/write access to the canonical repository.
2. Clone the canonical repository using HTTPS or its equivalent authenticated SSH remote.
3. Confirm that `origin` resolves to `junnaid-4/Multi-Tenant-Booking-Platform`.
4. Inspect the remote branches, commits, tracked files, and local worktree before changing anything.
5. If the repository is empty, create the initial `main` branch locally and perform the bootstrap described below.
6. If the repository already contains files or commits, preserve them, identify conflicts with this PRD, and report the conflicts before overwriting or deleting anything.
7. Store this complete PRD at `docs/product/booking-platform-prd.md`.
8. Add the repository-foundation files defined in Section 26 and Milestone 1.
9. Validate that no secrets, credentials, generated dependency directories, local environment files, or unrelated files are staged.
10. Create the initial commit using:

```text
chore(repo): bootstrap booking platform
```

11. Push the initial `main` branch to `origin` only when the remote is empty. If `main` already exists, use a `chore/repository-bootstrap` branch and a pull request instead of pushing directly to `main`.
12. After the bootstrap exists on `main`, apply the protection and pull-request rules in Section 26.6 before backend feature work.
13. Confirm the remote URL, branch, commit SHA, clean worktree, and protection status in the bootstrap completion report.

Codex MUST NOT:

- create a second GitHub repository;
- rename the repository without owner approval;
- replace `origin` with another repository;
- initialize application code before inspecting the remote;
- force-push;
- delete pre-existing files or history;
- commit directly to `main` after the one-time empty-repository bootstrap;
- begin Milestone 2 or later until Milestone 1 exit criteria pass.

If authentication, repository permissions, or branch-protection permissions are unavailable, Codex must stop at the blocked operation, report the exact blocker and the command or setting the owner must complete, and preserve all validated local work without attempting a workaround that weakens repository safety.

---

# 1. Product Summary

The product is a multi-tenant, web-based booking-management platform for service businesses.

The first sellable product will be optimized for UK salons and similar beauty businesses. The underlying booking engine and data model will use generic concepts—businesses, locations, services, staff profiles, resources, availability, customers, and bookings—so later vertical modules can support mechanics, plumbers, electricians, consultants, and other service providers.

The MVP is **not** a generic product for every industry. It is a salon-focused experience powered by a reusable core.

The initial product contains:

- a public customer booking interface;
- one private business dashboard for the salon owner, manager, or receptionist;
- staff profiles that can receive bookings but do not log in;
- a private platform-admin portal for the product operator;
- subscription and entitlement foundations;
- email confirmations and transactional notifications;
- a scheduling engine that prevents conflicting bookings.

Website templates are intentionally deferred until the booking backend and booking interfaces are operational. Later, businesses without websites will receive hosted website templates connected to the same booking API.

---

# 2. Final Product Decisions

These decisions are closed and must not be reopened during MVP implementation.

| Area | Final decision |
|---|---|
| Development order | Backend first; UI/UX after the API is stable |
| Initial vertical | Salons, barbers, nail studios, and non-medical beauty businesses |
| Future expansion | Add vertical modules without contaminating the salon MVP |
| Business dashboard | One unified business dashboard |
| Staff accounts | Not included in MVP |
| Staff representation | Staff are schedulable profiles managed by the business |
| Additional business users | Optional owner/manager/receptionist operator accounts are supported by the model, but one owner account is sufficient for the first pilot |
| Customer accounts | Not required in MVP |
| Customer booking management | Secure expiring/rotatable management link |
| Availability horizon | Configurable; default 60 days |
| Current-week-only booking | Prohibited |
| Generated weekly slot rows | Prohibited |
| Availability computation | Calculated from rules, exceptions, bookings, holds, buffers, staff, and resources |
| Database | Supabase-managed PostgreSQL |
| Tenant isolation | Shared schema with internal `business_id` and PostgreSQL RLS |
| Authentication | Clerk for authenticated platform and business users |
| Public booking auth | No login; public slug plus server validation |
| API authority | Backend API; frontend must not perform privileged direct database writes |
| Booking confirmation | Only after a successful database transaction |
| Confirmation PDF | Not included |
| Calendar attachment | `.ics` attachment/link included |
| Email | Included in MVP |
| SMS/WhatsApp | Future metered add-on |
| Customer deposits | Designed in schema; implementation in commercial-readiness release |
| SaaS subscriptions | Stripe Billing |
| Customer-to-business payments | Stripe Connect when deposits/payments are enabled |
| Website templates | Future phase after booking product |
| Native mobile app | Not planned; responsive web/PWA-compatible experience |
| Custom domains | Future website-template phase |
| Public API | Internal REST API first; external API later |

---

# 3. Goals, Non-Goals, and Success Definition

## 3.1 Primary goals

1. Allow a service business to configure its services, staff profiles, working hours, exceptions, and booking policies.
2. Allow customers to discover valid appointment times and book without creating an account.
3. Give the business one clear dashboard for online, telephone, and walk-in bookings.
4. Prevent double bookings even under concurrent requests.
5. Provide strong tenant isolation and auditable platform administration.
6. Create a reusable core that can later support additional service verticals.

## 3.2 Business goals

- Obtain paid pilot salons.
- Convert pilot salons to recurring subscriptions.
- Reduce manual appointment handling for participating businesses.
- Produce enough measurable value that one recovered appointment or avoided no-show can justify the subscription.
- Learn which later features improve activation, retention, and willingness to pay.

## 3.3 MVP non-goals

The following are outside the first backend release:

- website-template builder;
- free-form drag-and-drop website editor;
- native mobile applications;
- employee/stylist login accounts;
- customer login accounts;
- POS;
- stock or inventory management;
- payroll, commissions, or timesheets;
- loyalty, gift cards, memberships, and packages;
- SMS or WhatsApp campaigns;
- email marketing;
- AI receptionist;
- voice booking;
- public developer API;
- multi-location UI;
- advanced accounting;
- medical records;
- clinical intake;
- mechanic job cards;
- field-service dispatch;
- routing or travel-time optimization;
- quotations or invoices;
- complex analytics;
- unlimited usage promises.

## 3.4 Success metrics

The system must measure:

- business signup-to-configuration completion;
- configuration-to-first-published-booking-page activation;
- time to first customer booking;
- completed bookings per active business;
- booking-flow completion rate;
- cancellation and no-show rate when status data exists;
- double-booking/conflict count;
- notification failure rate;
- API error rate;
- active paid businesses;
- 30-, 60-, and 90-day business retention;
- monthly churn;
- support time per business;
- percentage of businesses using manual booking creation;
- percentage of customers using cancel/reschedule links.

Raw signups alone are not a success metric.

---

# 4. Product Phases

## 4.1 Phase A — Backend foundation

Build:

- project structure;
- PostgreSQL schema;
- migrations;
- RLS;
- Clerk integration;
- internal business identity mapping;
- audit events;
- idempotency framework;
- outbox/background jobs;
- API error contract;
- test infrastructure.

## 4.2 Phase B — Salon booking MVP

Build:

- business onboarding;
- single location per business;
- multiple staff profiles;
- multiple services;
- service-to-staff assignment;
- recurring availability;
- breaks, closures, and leave;
- 60-day customer availability;
- guest booking;
- manual telephone/walk-in booking;
- cancel and reschedule;
- appointment statuses;
- one business dashboard API;
- public booking API;
- platform-admin tenant directory;
- email confirmation and `.ics`;
- customer management links.

## 4.3 Phase C — Commercial readiness

Build:

- Stripe Billing subscription;
- plan entitlements;
- Stripe Connect onboarding;
- optional deposits/prepayment;
- temporary payment holds;
- refund/cancellation handling;
- dunning states;
- basic operational analytics;
- Google Calendar integration;
- import/migration tooling;
- stronger admin diagnostics.

## 4.4 Phase D — Website templates

Build:

- controlled website templates;
- custom-domain provisioning;
- business content and branding fields;
- Home, Services, Team, Gallery, Reviews, Contact, Policies, and Book pages;
- template selection;
- limited content editing;
- automatic connection to the existing booking API.

Website templates must reuse the same business, service, staff, availability, and booking records. They must not introduce a second booking data model.

## 4.5 Phase E — New vertical modules

Add new fields and workflows behind explicit vertical capabilities:

- mechanic/workshop module;
- plumber/electrician field-service module;
- consultant/virtual-service module;
- optional staff-user module;
- optional customer-account module;
- multi-location module.

The salon MVP must not include unfinished UI or database columns for every speculative feature. Extension tables and capability flags will be added when a vertical is scheduled for development.

---

# 5. Actors and Permissions

## 5.1 Platform Admin

A manually provisioned internal user who manages the SaaS platform.

Platform Admin can:

- list and search businesses;
- view business status and subscription metadata;
- view aggregate booking counts;
- view system health and failed jobs;
- suspend/reactivate a business;
- apply audited, expiring entitlement overrides;
- inspect audit events;
- add internal support notes;
- resend onboarding or system emails;
- view payment/subscription status;
- manage platform-admin accounts when authorized.

Platform Admin must not:

- impersonate a business silently;
- view customer information without a support reason;
- alter bookings without an audit trail;
- change a Stripe subscription merely by editing a local plan field;
- have public self-signup.

MFA is mandatory for Platform Admin.

## 5.2 Business Owner/Admin

The authenticated person operating the business account. For the first pilot this will normally be the salon owner. A manager or receptionist may be added later as another business operator.

Business Owner/Admin can:

- manage the business profile;
- manage branding and timezone;
- manage its location;
- manage staff profiles;
- manage services and service assignments;
- manage availability and exceptions;
- create, view, reschedule, cancel, and update bookings;
- view customer records belonging to the business;
- configure booking policies;
- view operational analytics;
- manage subscription and billing;
- publish/unpublish the booking page.

Business Owner/Admin can only access records belonging to their own business.

## 5.3 Staff Profile

A staff profile is a schedulable business resource, not an authenticated user.

A staff profile contains:

- display name;
- optional photo;
- optional biography;
- services performed;
- working hours;
- breaks;
- leave/closures;
- location assignment;
- public visibility;
- active/inactive state;
- display order.

Staff profiles do not:

- log in;
- own passwords;
- access the dashboard;
- access customer data;
- manage subscriptions.

The model must permit a future `user_id` link, but it must remain nullable and unused in MVP.

## 5.4 Customer

A guest who books a service.

Customer can:

- browse public business information;
- browse active services and public staff profiles;
- request availability;
- create a booking;
- receive confirmation;
- access a secure booking-management link;
- cancel or reschedule within the business policy;
- add the booking to a calendar.

Customer cannot:

- access the business dashboard;
- enumerate other customers;
- view internal staff notes;
- bypass cancellation or booking policies;
- create overlapping or invalid appointments.

## 5.5 Permission matrix

| Capability | Platform Admin | Business Owner/Admin | Staff Profile | Customer |
|---|---:|---:|---:|---:|
| Manage platform tenants | Yes | No | No account | No |
| Manage own business | Support-only/audited | Yes | No account | No |
| Manage services | Support-only/audited | Yes | No account | No |
| Manage staff profiles | Support-only/audited | Yes | No account | No |
| Manage availability | Support-only/audited | Yes | No account | No |
| View all business bookings | Support-only/audited | Yes | No account | No |
| Create manual booking | Support-only/audited | Yes | No account | No |
| Create public booking | No | Optional preview | No account | Yes |
| Manage one booking | Support-only/audited | Yes | No account | Signed link only |
| View customer details | Support-only/audited | Own business only | No account | Own booking only |
| Manage subscription | Support metadata only | Yes | No account | No |

---

# 6. Domain Terminology

| Term | Meaning |
|---|---|
| Platform | The entire SaaS product |
| Business | A tenant organization using the product |
| Business user | Authenticated owner, manager, or receptionist linked to a business |
| Location | A physical or virtual place where services occur |
| Staff profile | A bookable person managed by the business |
| Resource | A bookable non-user asset such as room, chair, bay, or lift |
| Service | An activity a customer can book |
| Availability rule | A recurring interval in which a staff profile/resource can work |
| Availability exception | A dated opening, closure, break, leave, or block |
| Candidate start | A computed appointment start time offered to a customer |
| Hold | A temporary reservation used while a booking/payment is being finalized |
| Booking | A persisted appointment record |
| Customer | The individual receiving a service |
| Entitlement | A feature or limit granted by a subscription or override |
| Vertical | Industry-specific module built on the booking core |

---

# 7. Core Use Cases

## UC-001 — Business signup and onboarding

**Actor:** Business Owner/Admin
**Release:** MVP

### Preconditions

- User has a valid Clerk account.
- User is not currently linked to an active business unless multi-business access is later enabled.

### Main flow

1. User creates or signs into an account.
2. Backend creates a Clerk Organization or associates the user with the configured organization.
3. Backend creates an internal `businesses.id` UUID.
4. Clerk organization ID is stored as `external_auth_org_id`; it is not used as the database primary key.
5. User provides:
   - business name;
   - public slug;
   - business type;
   - IANA timezone;
   - currency;
   - email;
   - phone;
   - initial location details.
6. Backend creates a default booking policy.
7. Backend records onboarding progress.
8. Business remains `draft` until minimum setup is complete.

### Minimum publish requirements

- business name;
- unique public slug;
- timezone;
- active location;
- at least one active staff profile;
- at least one active service assigned to a staff profile;
- at least one availability rule;
- customer-contact email;
- accepted terms.

### Acceptance criteria

- Repeating the onboarding request with the same idempotency key does not create duplicate businesses.
- Another tenant cannot read the created business.
- Invalid or duplicate slugs return a stable validation error.
- A draft business cannot accept public bookings.

## UC-002 — Manage business settings

**Actor:** Business Owner/Admin
**Release:** MVP

Business settings:

- name;
- public slug;
- business type;
- email;
- phone;
- timezone;
- currency;
- locale;
- logo URL;
- primary/accent colors;
- booking-page status;
- default booking horizon;
- minimum notice;
- cancellation deadline;
- default slot increment;
- customer notes label;
- privacy-policy URL;
- terms/cancellation-policy text.

Rules:

- timezone MUST be an IANA zone such as `Europe/London`.
- currency MUST use ISO 4217 such as `GBP`.
- changing timezone must not alter existing booking instants.
- slug changes must preserve a redirect record in the future; MVP may require Platform Admin support.

## UC-003 — Manage location

**Actor:** Business Owner/Admin
**Release:** MVP supports one active location; schema supports many.

Location fields:

- name;
- address lines;
- city;
- region;
- postal code;
- country code;
- timezone override, nullable;
- phone;
- latitude/longitude, nullable;
- active state;
- public instructions;
- virtual-service flag.

MVP rules:

- each business must have exactly one primary location;
- API responses use arrays to avoid breaking the future multi-location UI;
- no customer may book an inactive location.

## UC-004 — Manage staff profiles

**Actor:** Business Owner/Admin
**Release:** MVP

Main actions:

- create;
- update;
- reorder;
- activate/deactivate;
- assign services;
- set availability;
- add leave;
- hide/show publicly.

Rules:

- deactivation does not delete booking history;
- a staff profile with future bookings cannot be hard-deleted;
- public booking only returns public, active staff profiles;
- internal notes are never returned by public endpoints;
- staff profiles have no credentials in MVP.

## UC-005 — Manage services

**Actor:** Business Owner/Admin
**Release:** MVP

Service fields:

- name;
- category;
- description;
- duration in minutes;
- preparation buffer in minutes;
- cleanup buffer in minutes;
- price in minor currency units;
- optional deposit configuration;
- location assignment;
- active/public state;
- display order;
- eligible staff profiles;
- required resources;
- booking horizon override, nullable;
- minimum notice override, nullable.

Rules:

- duration must be between 5 and 720 minutes;
- buffers must be between 0 and 240 minutes;
- price is stored as an integer in minor units, never floating point;
- inactive services remain attached to historical bookings;
- a service cannot be publicly bookable without at least one active eligible staff profile.

## UC-006 — Configure recurring availability

**Actor:** Business Owner/Admin
**Release:** MVP

Availability rule:

- applies to business, location, staff profile, or resource;
- day of week;
- local start time;
- local end time;
- effective date;
- optional expiry date;
- active flag.

Examples:

- Sarah works Monday 09:00–17:00.
- Emma works Tuesday 10:00–18:00.
- Business operates Saturday 09:00–15:00.

Rules:

- recurring times are interpreted in the location/business timezone;
- overlapping rules for the same subject are normalized or rejected;
- end time must be after start time;
- overnight availability is not supported in the salon MVP;
- multiple intervals in one day are allowed.

## UC-007 — Configure availability exceptions

**Actor:** Business Owner/Admin
**Release:** MVP

Exception types:

- `closed`;
- `open_override`;
- `break`;
- `leave`;
- `manual_block`;
- `external_busy` later.

Examples:

- business closed for bank holiday;
- stylist on leave;
- lunch break;
- one-off extended opening;
- training block.

Rules:

- exceptions use timezone-aware instants;
- closed/busy exceptions subtract availability;
- open overrides add availability only where business policy allows;
- exceptions must be auditable;
- changing an exception does not silently cancel existing bookings;
- conflicts with existing bookings return warnings and require an explicit resolution action.

## UC-008 — Request public availability

**Actor:** Customer
**Release:** MVP

### Input

- business slug;
- location ID;
- service ID;
- optional staff profile ID;
- start date;
- end date;
- customer timezone, optional.

### Output

- available dates;
- candidate start/end instants;
- display timezone;
- assigned staff when a specific staff profile is chosen;
- assignment omitted or labeled `any_available` until booking when customer chooses any staff;
- service price/duration;
- expiration/cache metadata.

### Rules

- default search range is 14 days from requested start;
- public UI may navigate through the configured horizon;
- default horizon is 60 days;
- maximum platform horizon is 180 days;
- availability must respect minimum notice;
- candidates use the business slot increment, default 15 minutes;
- the engine must not reveal internal reason codes for unavailable periods;
- availability output is advisory until the booking transaction commits.

## UC-009 — Create customer booking

**Actor:** Customer
**Release:** MVP

### Input

- business slug/ID;
- location ID;
- service ID;
- requested staff profile ID or `any_available`;
- requested start instant;
- customer name;
- customer email;
- customer phone;
- optional customer note;
- accepted policy version;
- customer timezone;
- idempotency key.

### Main flow

1. Validate business is published and active.
2. Validate service, location, staff/resource eligibility, and policy.
3. Normalize customer email/phone.
4. Recalculate availability at transaction time.
5. If `any_available`, select an eligible available staff profile deterministically.
6. Prevent overlapping active bookings/holds.
7. Create or match the customer within the tenant.
8. Create the booking.
9. Record initial status event.
10. Create management token.
11. Write confirmation and business-notification events to the outbox.
12. Commit.
13. Return confirmed booking summary.

### Deterministic `any_available` assignment

Use this order:

1. eligible and available staff only;
2. lowest number of assigned minutes for the requested day;
3. staff display order;
4. stable staff UUID as final tie-breaker.

This rule prevents random assignment and allows repeatable tests. A different balancing strategy may be added later.

### Acceptance criteria

- two concurrent requests cannot confirm overlapping bookings for the same required staff/resource;
- notification failure does not roll back a valid booking;
- retrying with the same idempotency key returns the same booking;
- customer sees confirmation only after commit;
- another business cannot access the booking;
- internal customer notes are not exposed publicly.

## UC-010 — Create manual telephone or walk-in booking

**Actor:** Business Owner/Admin
**Release:** MVP

Business can create:

- telephone booking;
- walk-in booking;
- internal hold/block;
- booking for an existing or new customer.

Additional fields:

- source: `phone`, `walk_in`, `admin`, or `import`;
- optional override reason;
- notification preference.

Rules:

- conflict prevention still applies;
- business may bypass minimum notice but not overlap constraints;
- policy override requires a reason and audit event;
- notifications can be suppressed explicitly;
- walk-in booking may use placeholder contact data only when permitted by the configured validation rule.

## UC-011 — View and manage business calendar

**Actor:** Business Owner/Admin
**Release:** MVP API; UI later

Required API views:

- day;
- week;
- staff grouped;
- status filtered;
- source filtered;
- service filtered.

Calendar data includes:

- booking ID/reference;
- start/end;
- service snapshot;
- staff assignment;
- customer display name;
- customer contact fields for authorized business user;
- status;
- source;
- deposit/payment status;
- notes indicator;
- conflict indicator if legacy/imported data is inconsistent.

## UC-012 — Change booking status

**Actor:** Business Owner/Admin
**Release:** MVP

Statuses:

- `confirmed`;
- `checked_in`;
- `completed`;
- `cancelled_by_customer`;
- `cancelled_by_business`;
- `no_show`;
- `rescheduled`;
- `expired` for holds only;
- `pending_payment` later.

Allowed transitions are defined in Section 9.

Every status change must record:

- actor type;
- actor ID when authenticated;
- previous status;
- new status;
- reason;
- timestamp;
- request/correlation ID.

## UC-013 — Customer views booking

**Actor:** Customer with management token
**Release:** MVP

The secure management endpoint returns:

- public booking reference;
- business display information;
- location;
- service snapshot;
- staff public display information;
- start/end;
- display timezone;
- status;
- cancellation/reschedule eligibility;
- payment/deposit status;
- calendar link.

It must not return:

- internal IDs where avoidable;
- internal notes;
- audit events;
- other bookings;
- private staff information;
- subscription information.

## UC-014 — Customer cancels booking

**Actor:** Customer with management token
**Release:** MVP

Rules:

- booking must be in a cancellable status;
- cancellation deadline is evaluated in the booking/business timezone;
- late cancellation returns a policy error and business contact instruction;
- successful cancellation releases staff/resources immediately;
- confirmation is sent asynchronously;
- deposit/refund logic is added in Phase C;
- repeated cancellation is idempotent.

## UC-015 — Customer reschedules booking

**Actor:** Customer with management token
**Release:** MVP

Flow:

1. Request new availability using the booking’s service and eligible staff.
2. Submit target time.
3. Backend validates policy.
4. Backend locks/protects the old and new allocation.
5. Backend creates a new booking allocation or updates the booking in one transaction.
6. Backend records a status/history event.
7. Old time is released only when new time is secured.
8. Confirmation notifications are queued.

Rules:

- rescheduling must never create a moment where both appointments are permanently booked;
- if the new slot fails, the old booking remains confirmed;
- business may configure maximum reschedules later; MVP default is unlimited within policy.

## UC-016 — Business cancels or reschedules

**Actor:** Business Owner/Admin
**Release:** MVP

Business can override customer cancellation window but must provide a reason. Customer notification is on by default. Deposit/refund behavior is handled in Phase C.

## UC-017 — Customer record management

**Actor:** Business Owner/Admin
**Release:** MVP

Business can:

- search customers by name, normalized email, or normalized phone;
- view booking history;
- view cancellation/no-show counts;
- add internal notes;
- correct contact details;
- request export/deletion.

Rules:

- customer identity is tenant-scoped;
- the same email may belong to separate customer records in separate businesses;
- merge is not included in MVP;
- sensitive medical data must not be entered;
- internal notes must be access-controlled and excluded from notifications.

## UC-018 — Email notifications

**Actors:** System
**Release:** MVP

Events:

- booking confirmed to customer;
- new booking to business;
- booking cancelled;
- booking rescheduled;
- business cancellation;
- reminder later in MVP if background scheduling is stable.

Rules:

- email sending occurs after transaction commit;
- failures retry with exponential backoff;
- final failures are visible to Platform Admin and business;
- messages include plain text and accessible HTML;
- `.ics` is attached or linked for confirmed/rescheduled appointments;
- messages contain no promotional content unless a future marketing-consent system explicitly permits it.

## UC-019 — Platform Admin manages businesses

**Actor:** Platform Admin
**Release:** MVP

Admin can:

- search by business name, owner email, public slug, or subscription status;
- view onboarding/publish status;
- view plan/entitlements;
- suspend/reactivate;
- see counts, health, and recent failures;
- apply an entitlement override with reason and expiry;
- add support notes;
- view audit trail.

Suspension behavior:

- dashboard sign-in may remain available in read-only support mode or be blocked based on suspension reason;
- public booking must return a friendly unavailable response;
- existing booking data is retained;
- suspension does not cancel appointments automatically.

## UC-020 — Subscription management

**Actor:** Business Owner/Admin
**Release:** Phase C

Business can:

- start subscription;
- open Stripe customer portal;
- update payment method;
- cancel at period end;
- reactivate before period end;
- view current plan and limits.

Webhook events are authoritative for billing state. Local records mirror Stripe and must not be manually edited as a substitute for Stripe operations.

## UC-021 — Customer deposit/payment

**Actors:** Customer, Business Owner/Admin
**Release:** Phase C

Use Stripe Connect so the service business can receive customer funds under the selected merchant model.

Flow:

1. Backend creates a short booking hold.
2. Backend creates payment intent/checkout session for connected account.
3. Customer pays.
4. Webhook is verified and processed idempotently.
5. Successful payment confirms booking.
6. Failed/expired payment releases hold.
7. Refund behavior follows cancellation policy.

No card data is stored by the platform.

---

# 8. Scheduling and Availability Engine

## 8.1 Core principle

The system must not pre-generate disposable weekly slot rows.

Availability is computed:

```text
Recurring open intervals
+ one-off open overrides
− business closures
− staff leave and breaks
− manual blocks
− confirmed bookings
− active booking/payment holds
− external calendar busy intervals (future)
− preparation and cleanup buffers
− unavailable required resources
= candidate appointment starts
```

## 8.2 Scheduling inputs

The engine receives:

- business;
- location;
- service;
- eligible staff profiles;
- required resources;
- date range;
- business/location timezone;
- customer timezone for display only;
- minimum notice;
- maximum booking horizon;
- slot increment;
- recurring availability;
- availability exceptions;
- active bookings;
- active holds;
- service duration and buffers.

## 8.3 Time representation

- Persist appointment instants using PostgreSQL `timestamptz`.
- Persist recurring local start/end as `time` plus day of week and IANA timezone context.
- Use half-open intervals `[start, end)`.
- A booking ending at 11:00 may be followed by another starting at 11:00 when buffers allow.
- Never persist a timezone as a fixed UTC offset.
- Existing bookings keep their absolute instants when the business timezone changes.
- DST nonexistent and repeated local times require explicit automated tests.

## 8.4 Duration

`occupied_start = booking_start - preparation_buffer`

`occupied_end = booking_start + service_duration + cleanup_buffer`

Conflict protection uses the occupied range, not only the visible service time.

## 8.5 Slot increment

- Default: 15 minutes.
- Allowed: 5, 10, 15, 20, 30, or 60 minutes.
- Increment controls candidate start generation, not service duration.
- A 45-minute service can start on a 15-minute boundary.

## 8.6 Booking horizon and notice

- Default booking horizon: 60 days.
- Minimum: 1 day horizon.
- Platform maximum: 180 days.
- Default minimum notice: 60 minutes.
- Business and service overrides are supported.
- More restrictive service policy wins unless an explicit business override is recorded.

## 8.7 Staff selection

Customer may choose:

- a specific eligible staff profile;
- `any_available`.

For `any_available`, the API may show times available across all eligible staff. Final assignment occurs inside the booking transaction using the deterministic rule in UC-009.

## 8.8 Resource constraints

MVP schema supports resources even if early salons do not configure them.

Examples:

- salon chair;
- treatment room;
- mechanic bay;
- vehicle lift.

A service may require:

- a specific resource;
- any resource of a resource type;
- no physical resource.

MVP UI may hide resource configuration behind a feature flag. Backend constraints and tables must be correct.

## 8.9 Conflict prevention

PostgreSQL must be the final authority.

Use one of these database-enforced strategies:

- exclusion constraint using `tstzrange` and equality on allocated staff/resource; or
- serializable transaction/advisory lock plus verified conflict query and unique allocation constraints.

The chosen approach must protect:

- staff allocation;
- physical resource allocation;
- active holds;
- confirmed/checked-in bookings.

Cancelled, completed, no-show, and expired records must not block future availability after their occupied time is no longer relevant.

The implementation must include a concurrency test in which multiple requests attempt the same allocation and exactly one succeeds.

## 8.10 Availability caching

Availability may be cached briefly, but:

- cache is advisory;
- booking transaction always recalculates;
- cache key includes business, location, service, staff selection, date range, and relevant version;
- booking/hold/availability changes invalidate or version-bust affected cache entries;
- stale cache must never allow a conflicting commit.

---

# 9. Booking State Machine

## 9.1 Booking statuses

```text
draft/internal hold
pending_payment
confirmed
checked_in
completed
cancelled_by_customer
cancelled_by_business
no_show
rescheduled
expired
```

MVP without deposits creates bookings directly as `confirmed`.

## 9.2 Allowed transitions

| From | Allowed to |
|---|---|
| `pending_payment` | `confirmed`, `expired`, `cancelled_by_customer`, `cancelled_by_business` |
| `confirmed` | `checked_in`, `completed`, `cancelled_by_customer`, `cancelled_by_business`, `no_show`, `rescheduled` |
| `checked_in` | `completed`, `cancelled_by_business` |
| `rescheduled` | terminal historical marker; active booking remains/creates `confirmed` |
| `completed` | terminal |
| `cancelled_by_customer` | terminal |
| `cancelled_by_business` | terminal |
| `no_show` | terminal |
| `expired` | terminal |

An admin correction mechanism may be added later, but it must create a compensating audit event rather than deleting history.

## 9.3 Booking snapshots

Each booking stores snapshots needed to preserve historical truth:

- service name;
- displayed duration;
- price;
- currency;
- staff display name;
- location display name/address;
- cancellation-policy version.

Changing the current service/staff/location must not rewrite historical booking details.

---

# 10. Data Model

All primary keys use UUIDs unless an external provider requires another identifier. All tenant-owned tables include `business_id`. All mutable tables include `created_at` and `updated_at`.

## 10.1 `businesses`

| Column | Type | Requirements |
|---|---|---|
| `id` | uuid PK | Internal tenant ID |
| `external_auth_org_id` | text unique | Clerk Organization ID |
| `name` | text | Required |
| `slug` | citext unique | Public identifier |
| `business_type` | text | `salon` initially |
| `status` | enum | `draft`, `active`, `suspended`, `cancelled` |
| `timezone` | text | IANA timezone |
| `currency` | char(3) | ISO 4217 |
| `locale` | text | Default `en-GB` |
| `email` | citext | Required |
| `phone_e164` | text | Required for pilot |
| `logo_url` | text nullable | Public asset |
| `primary_color` | text nullable | Validated hex |
| `accent_color` | text nullable | Validated hex |
| `booking_page_published` | boolean | Default false |
| `booking_horizon_days` | integer | Default 60 |
| `minimum_notice_minutes` | integer | Default 60 |
| `cancellation_notice_minutes` | integer | Default 1440 |
| `slot_increment_minutes` | integer | Default 15 |

## 10.2 `business_users`

| Column | Type | Requirements |
|---|---|---|
| `id` | uuid PK | |
| `business_id` | uuid FK | Tenant |
| `external_auth_user_id` | text | Clerk user |
| `role` | enum | `owner`, `manager`, `receptionist` |
| `status` | enum | `active`, `invited`, `disabled` |
| `email` | citext | |
| unique | | `(business_id, external_auth_user_id)` |

Only `owner` is required for first pilot. Other roles are modelled for future business operators, not stylist accounts.

## 10.3 `locations`

Fields:

- `id`;
- `business_id`;
- `name`;
- address fields;
- `country_code`;
- `timezone_override`;
- `phone_e164`;
- latitude/longitude;
- `is_primary`;
- `is_active`;
- `is_virtual`;
- `public_instructions`;
- display order.

Constraint: one primary location per business.

## 10.4 `staff_profiles`

Fields:

- `id`;
- `business_id`;
- `location_id`;
- nullable future `business_user_id`;
- `display_name`;
- `bio`;
- `photo_url`;
- `is_active`;
- `is_public`;
- `display_order`;
- `internal_notes`;
- `color`;
- timestamps.

The nullable `business_user_id` must not be populated in MVP.

## 10.5 `service_categories`

Fields:

- `id`;
- `business_id`;
- `name`;
- `description`;
- `display_order`;
- `is_active`.

## 10.6 `services`

Fields:

- `id`;
- `business_id`;
- `location_id`;
- `category_id`;
- `name`;
- `description`;
- `duration_minutes`;
- `prep_buffer_minutes`;
- `cleanup_buffer_minutes`;
- `price_minor`;
- `currency`;
- `minimum_notice_minutes_override`;
- `booking_horizon_days_override`;
- `is_active`;
- `is_public`;
- `display_order`;
- future deposit fields.

## 10.7 `staff_services`

Fields:

- `business_id`;
- `staff_profile_id`;
- `service_id`;
- optional duration override;
- optional price override;
- active flag.

Primary/unique key: `(staff_profile_id, service_id)`.

## 10.8 `resources`

Fields:

- `id`;
- `business_id`;
- `location_id`;
- `resource_type`;
- `name`;
- `capacity`, default 1;
- `is_active`;
- `metadata jsonb`.

## 10.9 `service_resource_requirements`

Fields:

- `id`;
- `business_id`;
- `service_id`;
- optional specific `resource_id`;
- optional `resource_type`;
- `quantity`;
- `required`.

## 10.10 `availability_rules`

Fields:

- `id`;
- `business_id`;
- `location_id`;
- nullable `staff_profile_id`;
- nullable `resource_id`;
- `day_of_week` 0–6;
- `local_start_time`;
- `local_end_time`;
- `effective_from`;
- `effective_until`;
- `is_active`.

Exactly one primary subject type must be selected according to the implementation constraint.

## 10.11 `availability_exceptions`

Fields:

- `id`;
- `business_id`;
- `location_id`;
- nullable `staff_profile_id`;
- nullable `resource_id`;
- `exception_type`;
- `starts_at`;
- `ends_at`;
- `reason`;
- `created_by_business_user_id`;
- timestamps.

## 10.12 `customers`

Fields:

- `id`;
- `business_id`;
- `display_name`;
- `email`;
- `email_normalized`;
- `phone_e164`;
- `internal_notes`;
- `marketing_email_consent`, default false;
- `marketing_sms_consent`, default false;
- `deleted_at`;
- timestamps.

Indexes:

- `(business_id, email_normalized)`;
- `(business_id, phone_e164)`;
- trigram/name search where supported.

## 10.13 `bookings`

Fields:

- `id`;
- `business_id`;
- `public_reference` unique;
- `location_id`;
- `customer_id`;
- `service_id`;
- `staff_profile_id`;
- `status`;
- `source`;
- `starts_at`;
- `ends_at`;
- `occupied_range tstzrange`;
- `customer_timezone`;
- `customer_note`;
- `internal_note`;
- service/location/staff snapshots;
- `price_minor_snapshot`;
- `currency_snapshot`;
- `policy_version`;
- `cancelled_at`;
- `cancellation_reason`;
- `rescheduled_from_booking_id`, nullable;
- `created_by_business_user_id`, nullable;
- timestamps.

## 10.14 `booking_resources`

Fields:

- `business_id`;
- `booking_id`;
- `resource_id`;
- `occupied_range`;
- active allocation flag/status.

## 10.15 `booking_status_events`

Fields:

- `id`;
- `business_id`;
- `booking_id`;
- `from_status`;
- `to_status`;
- `actor_type`;
- `actor_id`;
- `reason`;
- `correlation_id`;
- `created_at`.

Events are append-only.

## 10.16 `booking_holds`

Fields:

- `id`;
- `business_id`;
- service/location/staff/resource allocations;
- `occupied_range`;
- `customer_payload_encrypted_or_minimized`;
- `status`;
- `expires_at`;
- `idempotency_key`;
- optional payment-provider IDs;
- timestamps.

Expired holds are released by query semantics immediately and cleaned asynchronously.

## 10.17 `booking_management_tokens`

Store only a hash of the token.

Fields:

- `id`;
- `business_id`;
- `booking_id`;
- `token_hash`;
- `expires_at`;
- `revoked_at`;
- `last_used_at`;
- timestamps.

Tokens must be random, high entropy, rotatable, rate-limited, and excluded from logs.

## 10.18 `subscriptions`

Fields:

- `id`;
- `business_id`;
- Stripe customer/subscription IDs;
- plan key;
- billing status;
- current period dates;
- cancel-at-period-end;
- timestamps.

## 10.19 `entitlements`

Fields:

- `id`;
- `business_id`;
- feature key;
- numeric/string/boolean value;
- source: `plan`, `override`, `pilot`;
- valid from/until;
- reason;
- actor;
- timestamps.

Effective entitlement resolution must be deterministic and tested.

## 10.20 `payments`

Phase C fields:

- `id`;
- `business_id`;
- `booking_id`;
- provider;
- provider payment intent/charge/refund IDs;
- amount and currency;
- status;
- refundable amount;
- timestamps.

## 10.21 `outbox_events`

Fields:

- `id`;
- `business_id`, nullable for platform events;
- event type;
- aggregate type/ID;
- payload;
- status;
- attempt count;
- next attempt;
- last error code;
- timestamps.

## 10.22 `webhook_events`

Fields:

- provider;
- provider event ID;
- event type;
- payload hash;
- processing status;
- processed timestamp;
- failure metadata.

Unique key: `(provider, provider_event_id)`.

## 10.23 `idempotency_records`

Fields:

- actor/business scope;
- idempotency key;
- request hash;
- response status;
- response body/reference;
- expiry;
- timestamps.

Same key with a different request hash returns an idempotency conflict.

## 10.24 `audit_events`

Append-only fields:

- ID;
- business ID, nullable;
- actor type/ID;
- action;
- target type/ID;
- reason;
- safe before/after metadata;
- IP hash or security metadata where appropriate;
- correlation ID;
- timestamp.

Secrets, tokens, full payment payloads, and unnecessary customer PII must not be stored in audit metadata.

## 10.25 `platform_admins`

This table is not tenant-owned.

Fields:

- `id`;
- `external_auth_user_id` unique;
- `email`;
- `role`: `platform_owner`, `platform_admin`, or `platform_support`;
- `status`: `active` or `disabled`;
- `mfa_verified_at`;
- `created_by_platform_admin_id`;
- timestamps.

Rules:

- no public creation endpoint;
- only `platform_owner` can provision or disable another Platform Admin;
- a user must exist in this table and pass the Clerk/MFA check;
- platform-support access to customer PII requires a recorded support reason.

## 10.26 `booking_policies`

Fields:

- `id`;
- `business_id`;
- `version` integer;
- `minimum_notice_minutes`;
- `booking_horizon_days`;
- `cancellation_notice_minutes`;
- `rescheduling_notice_minutes`;
- `cancellation_policy_text`;
- `terms_text`;
- `is_active`;
- `effective_from`;
- `created_by_business_user_id`;
- timestamps.

Rules:

- exactly one active policy version per business;
- publishing a policy change creates a new version;
- existing bookings retain their accepted policy version/snapshot;
- draft edits do not affect active customer flows.

## 10.27 `business_support_notes`

Fields:

- `id`;
- `business_id`;
- `platform_admin_id`;
- `note`;
- `visibility`: `internal_only`;
- timestamps.

Support notes are never visible to business users or customers and must not contain unnecessary customer PII.

## 10.28 `notification_deliveries`

Fields:

- `id`;
- `business_id`;
- `booking_id`, nullable;
- `outbox_event_id`;
- `channel`: `email`, with future `sms` and `whatsapp`;
- `recipient_hash`;
- provider message ID;
- template key/version;
- status: `queued`, `sent`, `delivered`, `bounced`, `failed`, or `suppressed`;
- attempt count;
- last error code;
- timestamps.

Notification bodies must not be retained longer than the policy in Section 16.4.

---

# 11. Tenant Isolation and Authentication

## 11.1 Internal tenant identity

Use internal `businesses.id` UUID as the tenant key. Clerk Organization ID is stored as an external identity mapping.

Reasons:

- avoids database primary keys being controlled by an authentication vendor;
- supports future auth-provider migration;
- supports stable foreign keys;
- keeps public slugs separate from private tenant IDs.

## 11.2 Row-Level Security

RLS is mandatory for every tenant-owned table.

Policies must:

- deny access when tenant context is absent;
- permit authenticated business users only for their linked business;
- prevent inserting a different `business_id`;
- prevent cross-tenant joins/updates;
- separate public booking reads from authenticated dashboard access;
- never expose internal notes through public policies.

## 11.3 Server/service credentials

- Supabase service-role key is server-only.
- Frontend bundles must never contain privileged keys.
- If the API uses a privileged database connection, every repository query must receive verified tenant context and automated cross-tenant tests become mandatory.
- Prefer database roles/session context that preserve RLS defence in depth.

## 11.4 Clerk synchronization

Use verified webhooks and/or server-side provisioning to synchronize:

- user created/updated/deleted;
- organization created/updated;
- membership created/updated/deleted.

Webhook handling must be idempotent.

## 11.5 Platform-admin authentication

- no public signup;
- manually allowlisted account IDs;
- MFA mandatory;
- role checked server-side on every request;
- separate subdomain is optional and not treated as the security boundary;
- all sensitive actions audited.

---

# 12. API Contract

## 12.1 API style

- REST JSON
- Base path: `/api/v1`
- OpenAPI 3.1 generated/maintained with implementation
- ISO 8601 timestamps with offsets/UTC
- UUIDs for internal authenticated APIs
- public references/slugs for customer-facing APIs
- cursor pagination for lists
- stable machine-readable error codes

## 12.2 Success response

```json
{
  "data": {},
  "meta": {
    "request_id": "uuid"
  }
}
```

## 12.3 Error response

```json
{
  "error": {
    "code": "BOOKING_TIME_UNAVAILABLE",
    "message": "That appointment time is no longer available.",
    "field_errors": [],
    "request_id": "uuid"
  }
}
```

Public messages must be safe and understandable. Internal stack traces must never be returned.

## 12.4 Required error codes

- `AUTH_REQUIRED`
- `FORBIDDEN`
- `BUSINESS_NOT_FOUND`
- `BUSINESS_NOT_BOOKABLE`
- `VALIDATION_FAILED`
- `SERVICE_NOT_FOUND`
- `STAFF_NOT_ELIGIBLE`
- `BOOKING_TIME_UNAVAILABLE`
- `BOOKING_POLICY_VIOLATION`
- `BOOKING_NOT_CANCELLABLE`
- `BOOKING_NOT_RESCHEDULABLE`
- `MANAGEMENT_TOKEN_INVALID`
- `MANAGEMENT_TOKEN_EXPIRED`
- `IDEMPOTENCY_CONFLICT`
- `ENTITLEMENT_LIMIT_REACHED`
- `RATE_LIMITED`
- `PAYMENT_REQUIRED`
- `PAYMENT_FAILED`
- `INTERNAL_ERROR`

## 12.5 Public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/public/businesses/{slug}` | Public business and booking policy |
| GET | `/public/businesses/{slug}/locations` | Public locations |
| GET | `/public/businesses/{slug}/services` | Public active services |
| GET | `/public/businesses/{slug}/staff` | Public active staff profiles |
| GET | `/public/businesses/{slug}/availability` | Candidate availability |
| POST | `/public/businesses/{slug}/bookings` | Create booking/hold |
| GET | `/public/manage/{token}` | View one booking |
| POST | `/public/manage/{token}/cancel` | Cancel one booking |
| GET | `/public/manage/{token}/availability` | Reschedule candidates |
| POST | `/public/manage/{token}/reschedule` | Reschedule booking |
| GET | `/public/manage/{token}/calendar.ics` | Calendar event |

Public booking writes require rate limiting, abuse detection, validation, and idempotency.

## 12.6 Authenticated business endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/business/onboarding` | Create internal business |
| GET/PATCH | `/business` | Business settings |
| GET/POST/PATCH | `/business/locations` | Location management |
| GET/POST/PATCH/DELETE | `/business/staff` | Staff-profile management |
| GET/POST/PATCH/DELETE | `/business/service-categories` | Categories |
| GET/POST/PATCH/DELETE | `/business/services` | Services |
| GET/POST/PATCH/DELETE | `/business/availability-rules` | Recurring availability |
| GET/POST/PATCH/DELETE | `/business/availability-exceptions` | Leave, breaks, blocks |
| GET | `/business/calendar` | Calendar query |
| GET/POST | `/business/bookings` | List/create manual booking |
| GET/PATCH | `/business/bookings/{id}` | Booking details/update |
| POST | `/business/bookings/{id}/status` | Valid status transition |
| POST | `/business/bookings/{id}/reschedule` | Business reschedule |
| POST | `/business/bookings/{id}/cancel` | Business cancellation |
| GET | `/business/customers` | Search customers |
| GET/PATCH | `/business/customers/{id}` | Customer details |
| GET | `/business/analytics/summary` | Basic operational summary |
| GET | `/business/subscription` | Plan/entitlements |
| POST | `/business/subscription/portal` | Stripe portal session |

DELETE endpoints for staff/services generally perform deactivation, not destructive deletion, when history exists.

## 12.7 Platform-admin endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/businesses` | Search/list tenants |
| GET | `/admin/businesses/{id}` | Tenant support view |
| POST | `/admin/businesses/{id}/suspend` | Suspend |
| POST | `/admin/businesses/{id}/reactivate` | Reactivate |
| POST | `/admin/businesses/{id}/entitlement-overrides` | Audited override |
| GET | `/admin/businesses/{id}/audit-events` | Audit history |
| GET | `/admin/system/jobs` | Failed/retrying jobs |
| POST | `/admin/system/jobs/{id}/retry` | Audited retry |
| GET | `/admin/metrics/summary` | Platform summary |

## 12.8 Webhooks

| Method | Endpoint | Provider |
|---|---|---|
| POST | `/webhooks/clerk` | Auth/org sync |
| POST | `/webhooks/stripe` | Subscriptions and Connect payments |
| POST | `/webhooks/email` | Delivery/bounce events if provider supports |

Every webhook must:

- verify signature;
- reject stale/invalid signatures;
- record provider event ID;
- process idempotently;
- return quickly;
- move non-trivial work to background processing;
- never trust client-supplied tenant IDs.

---

# 13. Subscription and Entitlement Model

## 13.1 Founding plan

Initial commercial hypothesis:

- setup fee handled commercially: approximately £299–£499;
- recurring subscription: approximately £59/month;
- one location;
- up to five staff profiles;
- up to fifteen active services;
- up to 1,000 bookings/month;
- email notifications included;
- SMS not included;
- website templates not included until Phase D.

Pricing is a commercial hypothesis and may change without changing core booking behavior.

## 13.2 Limits

Limits are entitlements, not hard-coded UI conditions.

Example keys:

- `locations.max`;
- `staff_profiles.max`;
- `services.max`;
- `bookings.monthly_max`;
- `email_notifications.enabled`;
- `deposits.enabled`;
- `calendar_sync.enabled`;
- `website_templates.enabled`;
- `sms_credits.monthly`.

## 13.3 Limit enforcement

- Backend is authoritative.
- UI may preview limits but cannot enforce them alone.
- Reaching a limit returns `ENTITLEMENT_LIMIT_REACHED`.
- Existing historical records are not deleted after downgrade.
- Business must deactivate excess active records before creating more.
- Platform override includes reason, actor, and expiration.

---

# 14. Future Vertical Use Cases

The following use cases guide extensibility. They are not MVP acceptance criteria.

## 14.1 Salon/beauty module

Current module uses:

- staff profiles;
- services;
- rooms/chairs as optional resources;
- fixed appointment duration;
- preparation/cleanup buffers;
- customer booking;
- deposits/no-show protection;
- manual phone/walk-in bookings.

Future salon features:

- processing time that permits another booking during a service;
- patch-test requirements;
- packages/memberships;
- loyalty;
- staff commission;
- product inventory/POS;
- consultation forms with non-medical scope.

## 14.2 Mechanic/workshop module

Additional entities:

- customer vehicle;
- registration/VIN;
- make/model/year;
- workshop bay;
- lift/equipment;
- job type;
- estimated duration;
- drop-off and collection windows;
- work order;
- quote/approval;
- job status.

Use cases:

- customer books vehicle inspection;
- service requires mechanic plus bay/lift;
- workshop records vehicle against customer;
- owner converts booking to work order;
- customer approves quote;
- completion time differs from initial appointment.

This module must not overload salon customer notes with vehicle data.

## 14.3 Plumber/electrician field-service module

Additional entities:

- service address/property;
- service area/postcode;
- technician;
- travel buffer;
- vehicle/equipment;
- arrival window;
- emergency priority;
- dispatch assignment;
- quote/work order;
- job status.

Use cases:

- customer enters property address;
- backend validates service area;
- customer selects an arrival window, not an exact stylist-style slot;
- dispatcher assigns technician;
- travel buffers prevent impossible routes;
- urgent request may require manual triage;
- appointment becomes a job/work order.

This is a field-service module, not a simple relabeling of salons.

## 14.4 Consultant/virtual-service module

Additional capabilities:

- virtual location;
- meeting provider;
- meeting link;
- customer timezone emphasis;
- questionnaire;
- calendar synchronization;
- group capacity.

Use cases:

- customer books video consultation;
- system creates meeting;
- reminders include join link;
- consultant availability checks external calendar.

## 14.5 Healthcare/medical module

Explicitly excluded until a dedicated compliance project exists.

Potential requirements:

- health-data classification;
- stronger access control;
- data residency;
- business associate/data-processing agreements;
- audit and retention controls;
- compliant vendors;
- consent and clinical workflows.

Do not market the general MVP as a medical booking system.

## 14.6 Optional staff-user module

Future staff login use cases:

- staff views own schedule on phone;
- staff blocks personal time;
- staff changes appointment status;
- staff cannot access billing or full customer exports.

This module will link `staff_profiles.business_user_id`. It remains disabled for MVP.

## 14.7 Optional customer-account module

Future customer account use cases:

- view upcoming/past bookings across one business;
- rebook;
- manage preferences;
- store multiple vehicles/properties;
- manage packages/memberships.

Guest booking must remain available unless a vertical has a justified requirement.

## 14.8 Website-template module

Future use cases:

- business chooses controlled template;
- business supplies content/branding;
- system publishes custom domain;
- website reads services/staff/location from booking API;
- Book page uses the public booking flow;
- content changes do not alter booking logic.

---

# 15. Notifications and Background Jobs

## 15.1 Outbox pattern

Booking/state transactions write domain changes and outbox event in the same database transaction. A worker processes events afterward.

## 15.2 Required jobs

- customer booking confirmation;
- business new-booking notification;
- cancellation notification;
- reschedule notification;
- reminder scheduling/sending;
- expired hold cleanup;
- email retry;
- webhook processing;
- subscription synchronization;
- stale draft cleanup;
- token cleanup;
- future calendar synchronization.

## 15.3 Retry behavior

- exponential backoff with jitter;
- maximum attempts configured by job type;
- permanent failures move to dead-letter/failed state;
- Platform Admin can inspect/retry;
- retry must be idempotent;
- booking remains valid even if email fails.

---

# 16. Security, Privacy, and Abuse Prevention

## 16.1 Mandatory controls

- RLS on tenant tables;
- server-side authorization on every authenticated endpoint;
- tenant context derived from verified auth, never request body;
- MFA for Platform Admin;
- secure session cookies;
- CSRF protection where relevant;
- webhook signature verification;
- rate limiting;
- request-size limits;
- strict validation;
- parameterized queries/ORM safety;
- secrets stored outside source control;
- no privileged keys in frontend;
- audit logging;
- encrypted transport;
- provider-managed encryption at rest;
- dependency and secret scanning;
- backups and restore testing.

## 16.2 Public booking abuse

Protect against:

- spam bookings;
- email/SMS amplification;
- customer enumeration;
- scraping;
- brute-force management tokens;
- high-volume availability queries;
- duplicated submissions.

Controls:

- IP/device/business scoped rate limits;
- idempotency keys;
- optional risk-based CAPTCHA;
- normalized email/phone;
- generic token errors;
- high-entropy tokens;
- monitoring and tenant-level suspension.

## 16.3 PII logging

Do not log:

- management tokens;
- authentication tokens;
- payment credentials;
- complete webhook payloads containing PII;
- customer internal notes;
- raw card data;
- secrets.

Mask email/phone where logs require correlation.

## 16.4 Data retention

Initial policy:

- active tenant booking/customer history retained while account is active unless deletion is requested;
- cancelled tenant enters 30-day recovery period;
- primary tenant data deleted or anonymized within 60 days after cancellation unless legally required;
- notification payload bodies retained no longer than 30 days after terminal delivery state;
- security/audit events retained 24 months;
- backups retained according to provider policy with target maximum 35 days;
- payment/accounting references retained as legally required, with unnecessary PII removed.

Retention must be configurable before regulated verticals are added.

## 16.5 Customer rights operations

Backend must support:

- export of tenant’s customer/booking data;
- correction;
- deletion/anonymization where lawful;
- recording completion of request;
- preventing deleted PII from remaining in operational indexes.

---

# 17. Non-Functional Requirements

## 17.1 Performance

Targets under normal beta load:

- p95 public business/service response: under 300 ms server time;
- p95 availability query for 14 days: under 750 ms;
- p95 booking transaction excluding third-party payment/email: under 1 second;
- p95 authenticated list query: under 500 ms;
- pagination required for large lists.

These are targets, not permission to weaken correctness.

## 17.2 Reliability

- zero accepted double bookings caused by race conditions;
- transactional integrity for booking/reschedule;
- idempotent writes and webhooks;
- background retries;
- health endpoints;
- database backup verification;
- graceful provider failure handling.

## 17.3 Scalability

Initial design target:

- 1,000 businesses;
- 10 staff profiles per typical business;
- 10,000 bookings per day platform-wide;
- horizontal API scaling;
- indexed tenant/date queries;
- no requirement for schema-per-tenant.

Performance tests must use realistic data distributions, not empty tables.

## 17.4 Accessibility

Antigravity UI must target WCAG 2.2 AA:

- keyboard operation;
- visible focus;
- form labels;
- error association;
- sufficient contrast;
- screen-reader announcements;
- touch target sizes;
- zoom/reflow;
- non-color status indicators.

Backend supports accessibility by returning structured field errors and stable labels, not HTML-only error strings.

## 17.5 Browser/device

UI later supports current major mobile and desktop browsers. Business dashboard must work on phone, tablet, and desktop because salons may not provide each worker a PC.

## 17.6 Observability

Required:

- structured logs;
- request/correlation IDs;
- API latency/error metrics;
- booking-conflict metrics;
- job queue metrics;
- webhook failure metrics;
- email delivery metrics;
- database health;
- alerting for elevated errors and failed critical jobs.

---

# 18. Technology Stack

## 18.1 Approved stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| Web/API framework | Next.js App Router route handlers, organized with domain/service/repository separation |
| Database | Supabase PostgreSQL |
| Schema/migrations | Drizzle ORM and SQL migrations, or equivalent chosen once and documented |
| Validation | Zod |
| Authentication | Clerk |
| SaaS billing | Stripe Billing |
| Customer payments | Stripe Connect in Phase C |
| Email | Resend or Postmark behind an adapter |
| Background jobs | Durable managed job system such as Inngest or Trigger.dev |
| Rate limiting/cache | Managed Redis-compatible store where needed |
| Hosting | Vercel for API/application MVP |
| Monitoring | Sentry plus structured logs |
| Unit/integration tests | Vitest |
| API/E2E tests | Playwright/API client or equivalent |
| API specification | OpenAPI 3.1 |

## 18.2 Architecture boundaries

Organize code by domain, not by HTTP route alone:

```text
src/
  app/api/v1/
  domains/
    businesses/
    services/
    staff/
    availability/
    bookings/
    customers/
    subscriptions/
    admin/
  infrastructure/
    db/
    auth/
    email/
    jobs/
    payments/
    observability/
  shared/
    errors/
    validation/
    idempotency/
    time/
```

HTTP handlers must not contain the scheduling engine or raw business logic.

## 18.3 Dependency rules

- Domain services do not import UI components.
- Scheduling logic does not call email/payment providers directly.
- Provider integrations use adapters.
- Database transactions are controlled by application services.
- Public API schemas are versioned and tested.
- No direct Supabase privileged write from Antigravity UI.

---

# 19. Testing Requirements

## 19.1 Unit tests

Cover:

- slot/candidate generation;
- buffers;
- minimum notice;
- horizon;
- specific staff;
- any-available assignment;
- availability exceptions;
- cancellation eligibility;
- status transitions;
- entitlement resolution;
- money/time normalization.

## 19.2 Timezone/DST tests

Include at least:

- Europe/London spring-forward nonexistent time;
- Europe/London autumn repeated hour;
- booking created before DST and viewed after;
- business timezone change not altering existing instants;
- customer viewing in another timezone.

## 19.3 Concurrency tests

- 20+ simultaneous attempts for same staff/time: exactly one confirms.
- simultaneous reschedule and new booking: no overlap.
- hold expiry and payment webhook race: one final state.
- duplicate webhook: one effect.
- duplicate idempotent booking request: one booking.

## 19.4 Tenant isolation tests

For every tenant-owned domain:

- Business A cannot read Business B.
- Business A cannot update/delete Business B.
- Business A cannot create a record with Business B ID.
- public endpoint exposes only approved public fields.
- Platform Admin access requires admin role and audit where sensitive.

## 19.5 API contract tests

- OpenAPI matches handlers.
- validation errors use standard envelope.
- pagination stable.
- error codes stable.
- unauthorized/forbidden distinction correct.
- deprecated fields handled intentionally.

## 19.6 Integration tests

- Clerk webhook provisioning;
- outbox processing;
- email adapter;
- Stripe webhook verification in Phase C;
- RLS in real PostgreSQL/Supabase-compatible environment;
- migrations up/down or forward-only recovery strategy.

---

# 20. Backend Implementation Sequence for Codex

Codex must implement in the following dependency order.

## Milestone 1 — Repository and quality foundation

- verify, clone, and bootstrap `https://github.com/junnaid-4/Multi-Tenant-Booking-Platform` exactly as specified in Section 0.3;
- place the approved PRD at `docs/product/booking-platform-prd.md`;
- create the repository structure and governance files specified in Section 26;
- create and push the one-time bootstrap commit, or use a bootstrap pull request when remote `main` already exists;
- configure `main` protection after the initial bootstrap;
- project/application bootstrap only after repository bootstrap is complete;
- lint/format/typecheck/test scripts;
- environment schema;
- structured logging;
- error framework;
- CI pipeline;
- ADR folder;
- health endpoint.

Exit criteria:

- `origin` points to `junnaid-4/Multi-Tenant-Booking-Platform`;
- canonical PRD is committed at the required repository path;
- repository governance files are committed;
- `main` protection is configured, or an exact owner-action blocker is documented;
- working tree is clean after the bootstrap push or merge;
- clean install;
- tests run;
- typecheck and lint pass;
- no secrets committed.

## Milestone 2 — Database and tenant isolation

- core migrations;
- enums;
- indexes;
- RLS;
- internal business/auth mapping;
- seed businesses;
- isolation tests.

Exit criteria:

- migrations apply to empty database;
- two seeded businesses cannot cross-read/write;
- constraints documented.

## Milestone 3 — Auth and onboarding

- Clerk verification;
- Clerk webhook;
- business provisioning;
- owner membership;
- onboarding state;
- publish requirements.

Exit criteria:

- idempotent signup/onboarding;
- draft/publish behavior tested.

## Milestone 4 — Business configuration

- locations;
- staff profiles;
- service categories;
- services;
- staff-service assignments;
- availability rules/exceptions;
- entitlements.

Exit criteria:

- CRUD API;
- permission tests;
- deactivation/history behavior.

## Milestone 5 — Scheduling engine

- interval utilities;
- candidate generation;
- policy application;
- resource allocation;
- `any_available`;
- cache versioning if needed;
- DST tests.

Exit criteria:

- unit tests cover required scenarios;
- no slot-generation cron/table.

## Milestone 6 — Booking lifecycle

- customers;
- bookings;
- conflict protection;
- manual booking;
- public booking;
- status events;
- management tokens;
- cancel/reschedule;
- calendar `.ics`;
- idempotency.

Exit criteria:

- concurrency tests pass;
- booking confirmation only after commit;
- token security tests pass.

## Milestone 7 — Notifications/jobs

- outbox;
- worker;
- email templates/payloads;
- retries;
- failed-job visibility.

Exit criteria:

- email failure does not corrupt booking;
- retries are idempotent.

## Milestone 8 — Admin and commercial foundation

- tenant directory;
- suspension;
- entitlement override;
- audit view;
- subscription model;
- Stripe Billing integration if enabled for pilot.

Exit criteria:

- platform-admin security;
- every mutation audited;
- subscription webhook authoritative.

## Milestone 9 — Documentation and Antigravity handoff

- complete OpenAPI;
- sample requests/responses;
- seeded demo credentials/instructions;
- endpoint-to-screen mapping;
- error-state catalogue;
- frontend environment requirements;
- deployment verification.

---

# 21. Antigravity UI/UX Handoff Contract

Antigravity begins only after Milestone 9.

## 21.1 Customer booking surfaces

Required screens:

1. Business/service landing
2. Service selection
3. Staff selection or “any available”
4. Date/time selection
5. Customer details and policy acceptance
6. Payment/deposit later
7. Confirmation
8. Manage booking
9. Cancel confirmation
10. Reschedule
11. Error/unavailable/expired link states

Customer flow is mobile-first and does not require login.

## 21.2 Business dashboard surfaces

Required screens:

1. Sign in
2. Onboarding checklist
3. Today overview
4. Day/week calendar
5. Booking details
6. Manual booking
7. Services/categories
8. Staff profiles
9. Availability and exceptions
10. Customers
11. Business/booking policies
12. Subscription
13. Notification/system failure indicators

One dashboard manages all staff profiles. Staff profiles do not receive separate dashboards.

## 21.3 Platform-admin surfaces

Required screens:

1. Admin sign in/MFA
2. Business directory
3. Business support view
4. Subscription/entitlement status
5. Suspension/reactivation
6. Failed jobs
7. Audit history
8. Platform summary

## 21.4 Design direction

- premium, minimal, clean;
- forest green primary with restrained mint/lime accent;
- warm off-white and near-black neutrals;
- generous spacing;
- clear calendar hierarchy;
- mobile/tablet-ready business dashboard;
- avoid cluttered generic SaaS card grids;
- status conveyed with text/icon in addition to color;
- accessible contrast and focus.

The API contract, not mocked UI state, is authoritative.

---

# 22. Acceptance Criteria for MVP Release

The MVP is ready for pilot only when all statements are true:

## Tenant/security

- [ ] Business onboarding creates one internal tenant.
- [ ] RLS prevents cross-tenant access.
- [ ] Platform Admin requires manual provisioning and MFA.
- [ ] Privileged keys are server-only.
- [ ] Sensitive admin actions are audited.

## Business configuration

- [ ] Business can configure one location.
- [ ] Business can create multiple staff profiles without staff accounts.
- [ ] Business can create services and assign eligible staff.
- [ ] Business can configure recurring hours, breaks, leave, and blocks.
- [ ] Business cannot publish until minimum configuration is complete.

## Availability

- [ ] Customers can view up to 60 days by default.
- [ ] Current-week-only limitation does not exist.
- [ ] No generated weekly slot rows/reset job exists.
- [ ] Availability respects duration, buffers, notice, horizon, bookings, and exceptions.
- [ ] Specific staff and any-available modes work.
- [ ] DST tests pass.

## Booking

- [ ] Customer can book without account.
- [ ] Business can create phone/walk-in bookings.
- [ ] Database prevents overlaps under concurrency.
- [ ] Idempotent retries do not duplicate bookings.
- [ ] Confirmation appears only after commit.
- [ ] Business can update status.
- [ ] Customer can cancel/reschedule through secure link.
- [ ] Failed reschedule preserves original booking.
- [ ] `.ics` output is valid.

## Notifications

- [ ] Confirmation/cancellation/reschedule emails are queued post-commit.
- [ ] Email failures retry.
- [ ] Permanent failure is visible operationally.
- [ ] Email failure does not invalidate booking.

## Documentation/quality

- [ ] OpenAPI 3.1 is complete.
- [ ] Environment template is complete and secret-free.
- [ ] Seed data demonstrates tenant isolation.
- [ ] Unit/integration/concurrency tests pass.
- [ ] CI passes lint, typecheck, and tests.
- [ ] Local and deployment instructions are verified.
- [ ] Antigravity handoff maps each screen to endpoints and error states.

---

# 23. Risks and Required Mitigations

| Risk | Mitigation |
|---|---|
| Double booking | Database-enforced interval conflicts plus concurrency tests |
| Cross-tenant data leak | Internal tenant ID, RLS, server authorization, isolation tests |
| Overengineering future industries | Salon-specific MVP; explicit future modules |
| Staff-account complexity | Staff profiles only; optional business operators |
| Customer login friction | Guest booking plus management token |
| Payment race | Holds, verified idempotent webhooks, transactional confirmation |
| Email/SMS failure | Outbox and retries; booking independent of notification |
| DST errors | IANA timezones, UTC instants, dedicated tests |
| Stale availability | Recalculate inside booking transaction |
| Admin abuse | MFA, least privilege, audit, support reasons |
| Support overload | Controlled scope, one plan, limited pilot businesses |
| Vendor lock-in | Internal IDs and adapters around providers |
| Generic-product dilution | Capability modules and release gates |

---

# 24. Deferred Decisions

These decisions do not block the core backend and must remain configurable or deferred:

- final brand/product name;
- final production domains;
- final setup fee;
- final subscription price after paid pilots;
- Resend versus Postmark;
- Inngest versus Trigger.dev;
- exact Redis provider;
- whether deposits enter the first paid pilot or Phase C immediately after;
- exact calendar-sync provider order after Google;
- website-template design variants;
- which second vertical follows salons.

Codex may choose development-safe local substitutes for provider adapters, but production provider selection must remain explicit.

---

# 25. Final Definition of Done

The backend is complete for UI implementation when:

1. All Milestones 1–9 are complete.
2. MVP acceptance checklist passes.
3. Public and authenticated APIs are deployed in a test environment.
4. OpenAPI and example data match deployed behavior.
5. Tenant-isolation and concurrency tests pass against PostgreSQL.
6. Antigravity can implement every MVP screen without direct database access or inventing missing backend behavior.
7. Known deferred features are documented and do not appear as broken UI paths.

The product is commercially validated only when real businesses agree to pay. Passing engineering tests does not prove market demand.

---

# 26. Git, Version Control, and Release Management

Version control is mandatory from the first backend commit. The repository, database schema, API contract, infrastructure configuration, documentation, and PRD must evolve together.

## 26.1 Repository

Use the existing canonical GitHub repository:

```text
https://github.com/junnaid-4/Multi-Tenant-Booking-Platform
```

Codex must not create a replacement or additional repository. The repository may be renamed later only with explicit owner approval after the final product brand is selected. Any approved rename must update `origin`, CI/deployment integrations, documentation links, and this PRD in the same controlled change.

Initial repository settings:

- visibility: private;
- default branch: `main`;
- do not initialize with generated application code;
- README, `CHANGELOG.md`, `.gitignore`, PR/issue templates, `CODEOWNERS`, CI foundation, and this PRD must be created or normalized by Codex during Milestone 1;
- issues and pull requests enabled;
- secret scanning enabled where available;
- dependency alerts enabled;
- force pushes and branch deletion disabled on `main`.

## 26.2 Repository structure

The initial project uses this single-repository structure:

```text
Multi-Tenant-Booking-Platform/
  .github/
    workflows/
    pull_request_template.md
    ISSUE_TEMPLATE/
    CODEOWNERS
  docs/
    adr/
    api/
    product/
  migrations/
  src/
  tests/
  .env.example
  CHANGELOG.md
  README.md
  package.json
```

The finalized PRD must be stored at:

```text
docs/product/booking-platform-prd.md
```

Do not split the backend, customer interface, business dashboard, and admin portal into separate repositories during the MVP. A monorepo keeps the API contract, shared types, migrations, and releases synchronized.

## 26.3 Branching strategy

Use lightweight trunk-based development.

Branches:

- `main` — protected, deployable source of truth;
- `feat/<short-name>` — new capability;
- `fix/<short-name>` — bug fix;
- `security/<short-name>` — security fix;
- `chore/<short-name>` — tooling/dependencies;
- `docs/<short-name>` — documentation-only change;
- `release/<version>` — optional stabilization branch only when a release genuinely requires it.

Do not maintain a permanent `develop` branch. It creates unnecessary merge divergence for a small team.

Every branch must:

- start from current `main`;
- contain one coherent change;
- be merged through a pull request;
- be deleted after merge;
- avoid unrelated formatting or refactoring.

## 26.4 Commit convention

Use Conventional Commits:

```text
feat(bookings): add atomic customer booking creation
fix(availability): handle London DST overlap
security(tenancy): enforce business context in customer queries
test(bookings): add concurrent booking race coverage
docs(api): document management-token errors
chore(deps): update validation dependencies
```

Allowed types:

- `feat`;
- `fix`;
- `security`;
- `perf`;
- `refactor`;
- `test`;
- `docs`;
- `build`;
- `ci`;
- `chore`;
- `revert`.

Commit requirements:

- imperative, specific subject;
- no secrets or customer data;
- tests included with behavior changes;
- generated files committed only when the project deliberately tracks them;
- migration commit explains schema impact;
- breaking change includes `BREAKING CHANGE:` footer.

## 26.5 Pull-request requirements

Direct pushes to `main` are prohibited after initial repository bootstrap.

Every pull request must include:

- problem being solved;
- implementation summary;
- affected use case/PRD section;
- database/API/security impact;
- test evidence;
- migration and rollback notes;
- screenshots only when UI exists;
- checklist confirming no secrets or unrelated changes.

Required automated checks:

- install/lockfile integrity;
- lint;
- formatting check;
- TypeScript typecheck;
- unit tests;
- integration tests;
- tenant-isolation tests when database access changes;
- migration validation when schema changes;
- OpenAPI contract validation when endpoints change;
- dependency/secret scan;
- production build.

At least one human approval is required when a second authorized maintainer is available. Until then, Codex must still create a review summary and the owner must approve before merge.

## 26.6 Protected `main`

Configure `main` to require:

- pull request before merge;
- required status checks;
- resolved review conversations;
- branch up to date before merge where practical;
- no force push;
- no deletion;
- linear history using squash merge by default.

Emergency bypass is restricted to the repository owner and must be followed by a documented incident/review.

## 26.7 Semantic versioning

Use Semantic Versioning:

```text
MAJOR.MINOR.PATCH
```

- **MAJOR:** incompatible production API/product change;
- **MINOR:** backward-compatible capability;
- **PATCH:** backward-compatible bug/security fix.

Before public production:

- start backend at `0.1.0`;
- breaking changes may increment `0.MINOR.0`;
- first stable production release becomes `1.0.0`.

Examples:

- `v0.1.0` — tenant/auth/database foundation;
- `v0.2.0` — business configuration API;
- `v0.3.0` — availability engine;
- `v0.4.0` — booking lifecycle;
- `v0.5.0` — notifications/admin foundation;
- `v1.0.0` — paid-pilot production release satisfying MVP acceptance criteria.

Every release must create:

- annotated Git tag such as `v0.3.0`;
- GitHub Release;
- changelog entry;
- immutable commit SHA;
- migration list;
- deployment record;
- rollback/forward-fix notes.

## 26.8 Changelog

Maintain `CHANGELOG.md` using these categories:

- Added;
- Changed;
- Deprecated;
- Removed;
- Fixed;
- Security;
- Database migrations;
- API compatibility.

Keep an `Unreleased` section on `main`. Move entries into a versioned release section when tagging.

## 26.9 API versioning

The REST base path starts at:

```text
/api/v1
```

Rules:

- backward-compatible optional fields may be added to v1;
- existing field meaning must not change silently;
- fields are deprecated before removal;
- breaking request/response or behavior changes require `/api/v2`;
- security fixes may tighten invalid behavior without a new major API version;
- OpenAPI specification is committed and versioned with implementation;
- contract tests prevent undocumented drift;
- UI must target an explicit API version.

API version and product release version are related but independent. Product `v1.4.0` may still expose `/api/v1`.

## 26.10 Database migration versioning

Database migrations are immutable after they have been applied to any shared environment.

Rules:

- every schema change is a new ordered migration;
- never edit or delete an applied migration to hide a mistake;
- migrations are committed with the code that uses them;
- migration filenames include ordered timestamp/sequence and descriptive name;
- CI applies all migrations to a clean database;
- CI tests upgrading from the previous release when material;
- destructive changes use expand-and-contract deployment;
- backfills are idempotent, observable, resumable, and separated from long-locking schema changes;
- production migrations are backed up and tested in staging;
- RLS policy changes receive explicit tenant-isolation tests.

Rollback policy:

- prefer forward fixes after production migration;
- provide rollback only when data loss cannot occur;
- never automatically reverse a destructive data migration;
- document database restoration procedure separately.

## 26.11 Product/PRD versioning

This document is version-controlled in Git.

PRD changes require:

- version number update;
- change-history entry;
- pull request;
- explanation of scope/API/data impact;
- updated acceptance criteria where behavior changes.

PRD versioning:

- patch: clarification without product behavior change;
- minor: new backward-compatible requirement or future phase;
- major: incompatible product direction or MVP scope change.

Implementation must reference the PRD version it targets.

## 26.12 Environment and deployment flow

Environments:

1. `local`
2. `preview` per pull request where available
3. `staging`
4. `production`

Flow:

```text
feature branch
→ pull request
→ CI and preview
→ merge to protected main
→ automatic staging deployment
→ smoke/integration verification
→ tagged release
→ manual production approval
→ production deployment
→ post-deployment checks
```

Production must not deploy untagged arbitrary local code.

Each deployment records:

- release version;
- Git commit SHA;
- migration version;
- deployer/automation identity;
- timestamp;
- environment;
- result;
- rollback/forward-fix decision.

## 26.13 Secrets and configuration

- `.env*` containing secrets must be ignored.
- `.env.example` lists required variables with safe placeholders.
- production secrets live in the deployment/provider secret store.
- secrets must not be copied into issues, PRs, logs, screenshots, or commits.
- exposed secrets are rotated immediately; deleting the commit is not sufficient.
- environment-specific configuration must not be hard-coded.

## 26.14 Dependency management

- commit one lockfile;
- automated dependency update pull requests enabled;
- security updates prioritized;
- major upgrades reviewed manually;
- dependencies must not update directly on production;
- every dependency update passes the full CI suite;
- unused dependencies are removed.

## 26.15 Release and rollback policy

Before production release:

- staging deployment healthy;
- migrations completed;
- smoke tests pass;
- critical alerts operational;
- changelog complete;
- known risks documented;
- rollback/forward-fix decision documented.

After production release:

- verify health endpoint;
- verify authentication;
- verify tenant isolation smoke tests;
- verify public availability;
- create a test booking in a designated test tenant;
- verify job processing;
- inspect error rate and latency.

Rollback application code only when compatible with the already-applied database schema. Otherwise deploy a forward fix.

## 26.16 GitHub issue and milestone model

Create GitHub milestones matching PRD milestones:

- M1 Repository and quality foundation;
- M2 Database and tenant isolation;
- M3 Auth and onboarding;
- M4 Business configuration;
- M5 Scheduling engine;
- M6 Booking lifecycle;
- M7 Notifications/jobs;
- M8 Admin and commercial foundation;
- M9 Documentation and Antigravity handoff.

Every issue includes:

- relevant PRD section/use case;
- scope;
- acceptance criteria;
- dependencies;
- security/data considerations;
- test requirements;
- explicit non-goals.

Codex must work from an approved issue or milestone task and must not bundle several milestones into one unreviewable change.

---

# 27. PRD Change History

| PRD version | Date | Change |
|---|---|---|
| 1.0 | 27 July 2026 | Original generic booking-system draft using MongoDB |
| 1.1 | 27 July 2026 | Database changed to Supabase/PostgreSQL |
| 2.0 | 27 July 2026 | Final backend-first, salon-focused, extensible product specification |
| 2.1 | 27 July 2026 | Added mandatory Git workflow, semantic versioning, API/database/PRD versioning, CI, releases, and deployment controls |
| 2.2 | 27 July 2026 | Bound implementation to `junnaid-4/Multi-Tenant-Booking-Platform` and added a deterministic Codex-owned repository bootstrap procedure before backend development |
