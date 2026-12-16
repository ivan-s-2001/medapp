# MedApp — foundation (design specification v1.1)

Status: initial implementation slice, not a medical-data-ready application.

## Fixed scope
Four tabs: Сегодня, Календарь, Медкарта, Лечение. Document-first archive (import original PDF/photo and optionally attach metadata, visit, doctor, facility, notes and orders). Group one archive by date, doctor, visit, specialty, organization or collection. Treatment editor uses compact parameter rows and focused editors, not a large form. No fitness functionality, server, mandatory account or network telemetry. Local encrypted backups and QR pairing for direct encrypted transfer. No ongoing synchronization or automatic merge in first release.

## Current inherited state
The main branch contains Skulpt routes, workout schemas and providers. The local-only mode disables provider sync but does not establish a network-silent product. Existing root layout initializes Sentry, analytics, health importer, workout and sync providers. Existing database module opens skulpt.db and disables foreign keys. These are blockers to storing real medical records. No app UI or inherited database changed in this slice.

## Implemented code
src/medical/schedule contains a dependency-free schedule expansion core. Uses explicit civil date, local wall-clock slot, per-slot decimal quantity, course duration in days/months, annual periods, day intervals, selected weekdays, explicit dates, cycles, phases and version validity. Planned occurrences have stable IDs within an immutable version. The engine is deliberately independent of Expo, database, UI and notifications. It returns no required occurrences for as-needed or unscheduled instructions. It rejects course overlap in the expanded window; application-level validation must additionally preview the complete relevant horizon before activation.

Technical choices requiring UX verification: end dates exclusive internally; monthly durations clamp to destination month-end; annual February 29 starts skip non-leap years; phase gaps mean breaks; day interval resets at phase/course start. No time zone conversion, hourly interval engine, exceptions, actual execution, reminder delivery, or persistence yet. Do not silently substitute this subset for the full v1.1 scheduling requirement.

## Dependencies and acceptance gates
- P0: commit full agreed specification v1.1, audit inherited components, routes, dependencies, licenses, privacy and native build configuration.
- P1/P2: remove product-specific workout/network providers, preserve theme and components; separate app ID and database; validate encrypted storage, foreign keys, migrations and device keys. No real medical input before security gate.
- P3/P4: four tabs; document import with staging, original preservation, metadata, visit card, canonical links and search/grouping; test offline.
- P5/P6: order editor with independent slots, periods, phases and preview; integrate schedule engine after extending validation, exceptions, hourly/event-relative rules and revision/fact model. Explicitly confirm unclear or unsupported schedules instead of inventing defaults.
- P7: Today and Calendar use same planned occurrences and execution facts. Notification adapter handles permissions, reconciliation, time zone and reboot; physical-device checks.
- P8: versioned authenticated encrypted archive, staged atomic restore, rollback, QR ephemeral authenticated local pairing and transport; test interrupted transfer, corrupted file, wrong key and incompatible version.
- P9/P10: profile, reports and export; accessibility, visual parity, Android/iOS builds, offline/privacy/security and migration QA.

This document is a technical status summary, not a replacement for the complete product specification v1.1. Tests included in this slice are synthetic scheduling cases, not medical advice.
