---
kind: external_dependency
name: Microsoft OneDrive — cloud storage provider adapter
slug: microsoft-onedrive
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
Microsoft OneDrive, second supported cloud storage backend.

### Role in this repo
`OneDriveProvider` under `backend/src/providers/oneDrive/`, following the shared `BaseCloudProvider` contract and registered in `ProviderRegistry`.

### Integration point
- Same OAuth 2.0 + PKCE authorize/callback endpoints as other providers.
- Client id/secret from `ONEDRIVE_*` env vars; refresh-token rotation handled centrally.

### Durable usage model
- Adheres to the unified provider interface (list/search/upload/download/rename/delete); see `BaseCloudProvider` for the contract shape.