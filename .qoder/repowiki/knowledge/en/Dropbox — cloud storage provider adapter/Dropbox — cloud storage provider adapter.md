---
kind: external_dependency
name: Dropbox — cloud storage provider adapter
slug: dropbox
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
Dropbox, third supported cloud storage backend.

### Role in this repo
`DropboxProvider` under `backend/src/providers/dropbox/`, registered via `ProviderRegistry` and implementing the shared `BaseCloudProvider` contract.

### Integration point
- OAuth 2.0 + PKCE authorize/callback at `/api/v1/clouds/:provider/oauth/url` and `/callback`.
- Credentials from `DROPBOX_*` env vars; tokens persisted encrypted.

### Durable usage model
- Follows the same provider interface as Google Drive / OneDrive / iCloud; add new capabilities by extending the base class.