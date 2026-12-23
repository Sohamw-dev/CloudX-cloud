---
kind: external_dependency
name: MongoDB — persistent user & file metadata store
slug: mongodb
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
MongoDB, accessed through Mongoose (`backend/package.json`).

### Role in this repo
Primary persistence layer for `Users`, `ConnectedCloudAccounts`, `FileMetadata`, `ActivityLogs`, `AIProcessingJobs`, and `UserPreferences` models under `backend/src/models/`. Connection string comes from `MONGO_URI` in `backend/.env`.

### Integration point
- `backend/src/config/database.ts` opens the connection; `backend/src/models/index.ts` aggregates schemas.
- When `MONGO_URI` is unset the app falls back to in-memory `Map`s (see conversation notes on standalone mode), so features like login/OAuth do not persist across restarts until a real Mongo instance is wired up.

### Durable usage model
- Schema-first Mongoose documents; no raw driver calls elsewhere.
- Dev-only fallback path means tests and local runs must either set `MONGO_URI` or accept ephemeral state.