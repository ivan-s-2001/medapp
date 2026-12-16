# MedApp / Медкарта

An offline-first personal medical record and treatment organizer. Derived from [Skulpt](https://github.com/skulptapp/skulpt) under GPL-3.0; the original visual primitives, typography, theme, editor components and interaction patterns are preserved. No workout or fitness functionality.

## Development status

This is a development branch. Four medical tabs and local appearance settings exist; document storage, medical record editing, notifications and QR transfer are not yet implemented. Do not enter real medical information.

## Run locally

```sh
bun install --frozen-lockfile
bun run verify
bun run android
```

A native development build is required. No account or hosted service is required for application functionality.

See [product specification v1.1](docs/PRODUCT_SPEC.md), [implementation status](docs/MEDAPP_IMPLEMENTATION.md) and [design system](docs/DESIGN_SYSTEM.md). Original project license: [GPL-3.0](LICENSE).
