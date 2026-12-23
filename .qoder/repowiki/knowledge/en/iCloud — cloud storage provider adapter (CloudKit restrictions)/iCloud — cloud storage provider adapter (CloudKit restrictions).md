---
kind: external_dependency
name: iCloud — cloud storage provider adapter (CloudKit restrictions)
slug: icloud-cloudkit
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
Apple iCloud, reached through CloudKit and an authorized macOS Finder sync folder.

### Role in this repo
`ICloudProvider` under `backend/src/providers/icloud/`. Notably reports honest restriction information rather than pretending full API parity.

### Integration point
- Registered through the same `BaseCloudProvider` + `ProviderRegistry` mechanism.
- Requires macOS-side authorization; not a plain web OAuth flow like the others.

### Durable usage model
- Provider contract is honored but capability surface is intentionally limited — callers must handle restricted operations gracefully. See `ICloudProvider.ts` for the exact limitation reporting.