# P1 — medical storage foundation

Status: implementation slice; native security gate remains CLOSED. Do not use real records.

## Decisions and boundaries

- Separate medapp.db, independent application ID and forward-only schema version.
- Expo SQLite with native SQLCipher (useSQLCipher config). No Expo Go or plaintext fallback. Verify cipher_version before key pragma; force a read with the supplied 256-bit raw key before migrations. Foreign keys must be enabled and checked on the actual connection. Unknown database/version or bad key never triggers reset.
- The key provider is an explicit dependency; not implemented in this slice. Next P0/P1 native prototype: Expo SecureStore matched to the actual SDK lockfile, secure random generation, device-only key accessibility, missing-key recovery, authenticated lock/background lifecycle, close and cache cleanup. Do not put keys in MMKV, preferences, constants, logs or source. Provisioning must not generate a replacement key for an existing DB. JS references cannot guarantee zeroization.
- Only a fresh v0 empty database can migrate to v1. The schema contains profile, practitioner, organization, event, file blob, document, collection and typed relationship tables. Composite profile-scoped FKs prevent cross-profile relationships. Links are independent. Committed file metadata and original document reference are immutable; derivative blobs are separate. No cascading deletion of documents, events or blobs.
- Repositories use bound parameters; date precision is explicit, timestamps are separate. No fabricated time or date.
- The initial archive repository supports profile/event creation and reading, document linking/unlinking. It does not import files or enable UI. Future transactional commands must serialize writes and validate all entry points; do not share the raw connection with UI. Orders, revision/regimen, occurrences and execution facts will be added via migrations at P3/P4 according to PRODUCT_SPEC.md, not guessed in v1.
- The SQLCipher config only addresses SQLite. File originals, derivatives, thumbnails, staging, backup and restoration are separate mandatory work. A blob row may be inserted only after verified encrypted file commit, through a future two-phase use case; do not import files into this schema directly from UI.
- P1 backup contract must be portable and independent of the device key. The next prototype must verify an audited AEAD/KDF implementation, authenticated manifest, streaming, atomic restore and recovery journal. No homemade crypto.
- Native backup exclusion, screen lock and snapshot protection, key loss and wrong-key behavior must be verified on actual Android/iOS builds.

## Verification

- Jest tests exercise fail-closed opening against mock connections and date validation.
- bun run test:storage runs a synthetic in-memory SQLite integration script: profile isolation, many-to-many links, idempotent linking, non-destructive unlink, immutable originals, foreign-key integrity. This is not a test of SQLCipher or a real encrypted file.
- Full verification and native builds have not been confirmed. No medical database is opened in the current root layout.

## Reference

Expo SQLite: https://docs.expo.dev/versions/latest/sdk/sqlite/
Expo SecureStore: https://docs.expo.dev/versions/latest/sdk/securestore/

Confirm behavior against the actual installed SDK 57 before activating the storage layer.

## Key provisioning and session lifecycle slice

Added platform-independent KeyVault contract and MedicalKeyProvider with explicit initialization, recovery-required handling for missing keys on existing databases, coalescing of concurrent requests and read-back verification. A native adapter must implement protected create-only writes, reliable file presence checks including sidecars and CSPRNG; no fallback is permitted. Added MedicalSession to serialize database work and revoke access when locking, including queued jobs and pending unlock. A running transaction may finish before close; callers must discard cached data on lock. The session is not mounted in UI and does not yet implement platform authentication, app-state events or screen protection. Mock tests do not establish native security. No real data entry enabled.
