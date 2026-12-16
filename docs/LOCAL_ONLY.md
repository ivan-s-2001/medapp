# Local-only policy

No remote account, sync provider, analytics or hosted crash reporting. Expo OTA updates are disabled. Original fitness providers, health permissions, native watch targets and workout database migrations are removed. UI preferences use a distinct non-sensitive MMKV store; no medical database is opened yet.

Do not store real medical information until encrypted storage, key lifecycle, export/restore and native backup exclusions are validated. Android automatic backup is disabled in config; iOS data protection and backup exclusion still require implementation and device tests. An explicit local QR transfer is allowed after authenticated pairing. Debug tooling and development builds may use network access. Verify a production build by inspecting manifests, linked modules and network traffic. Legacy third-party package declarations remain temporarily locked; regenerate and audit the lockfile in a dedicated dependency-pruning step.
