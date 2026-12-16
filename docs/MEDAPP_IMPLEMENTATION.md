# MedApp — implementation status

Authoritative requirements: [PRODUCT_SPEC.md](PRODUCT_SPEC.md), v1.1. Use its P0–P8 numbering; this status report does not replace those requirements.

## Current development branch

Baseline: Skulpt-derived MedApp main at 538363e70d8cf5a9832eddf4e9d06a6e931446cb. The isolated schedule core was added at 9d4da7aa428f041a5fa7a894371de69158d7f645. The medical-only shell and source cleanup were added at 7a2a75b47f32e9a8c59a174fc0047cb61af31c13.

The branch now contains four medical tabs (Today, Calendar, Medical record, Treatment), a month/day selector, secondary settings with persistent light/dark choice, and empty states without fake medical data. Medical CRUD is intentionally unavailable until P1 security/storage is verified. Calendar is not yet connected to the engine. There is no workout or exercise route, fitness database, legacy migration, sync provider, analytics provider, hosted crash initialization, watch target or workout widget in the new source tree.

Retained generic Skulpt components: primitives, themes and tokens, fonts, buttons, form fields, sheets, separators, metric grid, menu shell and editor components. Date fields use OS time format; store-review hooks were removed from reusable fields. The generic editor is not yet wired to medical entities. See DESIGN_SYSTEM.md. The original source is credited in README.

Native configuration removes Skulpt IDs, health permissions, hosted service plugins and OTA update URL. A temporary package ID com.medapp.local and the MedApp name are development defaults, not approved branding. RU/EN resources are the initial localization scope. The native dependency list and bun.lock still include unused inherited packages pending verified regeneration; autolinking exclusions are configured as an intermediate safeguard, not proof of a clean native binary.

## P1 storage slice

Added independent archive schema v1, profile-scoped relationships, SQLCipher native configuration, fail-closed connection bootstrap, initial archive repository and synthetic storage checks. See [STORAGE.md](STORAGE.md). No root integration, key provisioning, encrypted file IO, backup/restore or device verification yet. The gate remains closed.

## Implemented scheduling subset

src/medical/schedule contains a dependency-free schedule expansion core: explicit civil dates, wall-clock slots, per-slot decimal quantity, course duration in days/months, annual periods, day intervals, selected weekdays, explicit dates, cycles, phases and version validity. Planned occurrences have stable IDs within an immutable version. It produces no obligatory occurrences for as-needed or unscheduled instructions. It rejects course overlap in the expanded window; application-level validation must additionally preview the complete relevant horizon before activation.

Open choices: month-end clamping, February 29 anniversaries skipped in non-leap years, phase gaps treated as breaks, interval reset at course/phase start. No time zone conversion, hourly intervals, event-relative conditions, exceptions, execution history, notifications or persistence yet.

## Stage gates (same IDs as PRODUCT_SPEC)

| Phase | Current state | Remaining gate |
| --- | --- | --- |
| P0 | In progress | Product spec committed; component API audit partial. Native prototypes for SQLCipher/key storage, PDF, reminders and local QR transfer, dependency/license audit and threat model outstanding. |
| P1 | In progress (UI shell and archive storage foundation) | Verified clean builds, native secure key provider and lock lifecycle, cipher tests, file staging, encrypted archive, basic restore, migration checks and native backup controls. |
| P2 | Not started | Archive events, documents, import/scan, viewing, doctor/facility relationships, search and grouping. |
| P3 | Pure domain subset only | Orders/revisions/regimens, compact editors and execution facts linked to shared Today/Treatment data. |
| P4 | Pure domain subset only | Full schedule grammar, validation, exceptions and calendar integration. |
| P5 | Not started | Local notifications and physical-device reliability. |
| P6 | Not started | Medical profile, reports, encrypted archive restore and QR transport using the P1 format. |
| P7 | Not started | Release QA, privacy, security, migration, accessibility, visual parity, licensing and device builds. |
| P8 | Deferred | Optional extensions only with approval. |

## Verification status

No native build, device test, or passing full CI has been confirmed in this session. Nine synthetic engine tests and source-boundary tests are included, but not proof of a passing run. Do not merge or publish as a usable medical record before the stage gates are met. Do not enter real medical data.
