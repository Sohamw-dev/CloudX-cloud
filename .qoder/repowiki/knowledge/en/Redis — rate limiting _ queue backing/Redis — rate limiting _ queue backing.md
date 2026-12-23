---
kind: external_dependency
name: Redis — rate limiting / queue backing
slug: redis
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
Redis, connected via `ioredis` (`backend/package.json`).

### Role in this repo
Configuration lives in `backend/src/config/redis.ts`; queues live in `backend/src/queues/`. Used alongside MongoDB for non-persistent runtime state such as rate-limit counters and job queues.

### Integration point
- `REDIS_URL` env var drives the client.
- Like Mongo, it is optional in dev — without it the app continues in standalone mode.

### Durable usage model
- Optional dependency: the server starts even when Redis is unavailable; only queue/rate-limit backed features degrade. Confirm exact behavior against `backend/src/config/redis.ts`.