# MedApp: implementation rules

The product is a local-only personal medical record and treatment organizer derived from Skulpt. Preserve its GPL-3.0 notices and shared UI conventions. It is not a fitness tracker, clinical information system, diagnostic or treatment recommendation engine.

The agreed navigation is Today / Calendar / Medical record / Treatment. Settings and creation actions are secondary routes. Do not copy the workout domain into medical records. One shared data model and one schedule engine must power all views.

Medical originals (PDF, photo, handwritten scan) are first-class records. OCR and manually structured diagnosis are optional. Never guess a prescription. Keep source documents and structured interpretations distinct.

Prescription instructions, planned actions, and actual execution are different entities. Versions of instructions are immutable once used; new versions must not change historical facts. Individual slots own their quantities and conditions. Courses, annual recurrence, phases, breaks and exceptions are independent of dose. As-needed instructions generate no missed obligatory actions.

No remote server, account, telemetry, fitness-device integration or silent network transmission in MedApp. This development branch is not yet safe for medical records. Do not store real medical data until encrypted storage and backup/restore have been verified. QR is for local pairing, not for packing medical records into the QR payload. Use a single portable encrypted archive for file backup and direct transfer. Never implement custom cryptography.

Development gates: follow P0–P8 in docs/PRODUCT_SPEC.md, including the early security and backup gate in P1. A pure scheduling core and isolated UI shell may be developed earlier without integrating them into unfinished storage. Do not claim a phase is completed without tests and evidence. Prefer isolated commits, preserve main until checks pass. No patient data, real prescriptions, secrets or private attachments in git, logs or fixtures.

Use bun run lint, bun run typecheck and bun run test:ci. Native storage, alarms, permission handling, PDF and local transfer additionally require real-device testing. Do not disable tests to pass CI.

Read docs/PRODUCT_SPEC.md (v1.1) before implementing any feature. Its requirements and stage IDs are authoritative. See docs/DESIGN_SYSTEM.md for component reuse, docs/STORAGE.md for the P1 security gate, and docs/MEDAPP_IMPLEMENTATION.md for the current technical status. Preserve existing components rather than introducing a second design system.
