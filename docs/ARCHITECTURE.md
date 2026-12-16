# Architecture

The four views share one medical model. Current code: medical routes, reusable UI components, a calendar selector, non-sensitive preferences, pure schedule core. Future layers: secure database and file store, medical event/document repositories, versioned orders and execution facts, shared schedule queries, local notification adapter, encrypted backup and direct transfer.

No workout model, sync queue, fitness sensors, cloud identity or remote telemetry. Do not couple domain entities to the navigation or UI. The medical schedule core is platform-independent. See MEDAPP_IMPLEMENTATION.md for stage gates.
