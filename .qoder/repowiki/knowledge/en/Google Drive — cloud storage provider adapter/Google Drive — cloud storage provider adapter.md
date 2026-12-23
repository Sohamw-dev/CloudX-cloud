---
kind: external_dependency
name: Google Drive — cloud storage provider adapter
slug: google-drive
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
Google Drive, one of four supported cloud storage backends.

### Role in this repo
Implemented as `GoogleDriveProvider` under `backend/src/providers/googleDrive/`, registered through `BaseCloudProvider` + `ProviderRegistry`. Exposes standard operations: profile, quota, paginated list, search, folder create, upload, download, rename, delete.

### Integration point
- OAuth 2.0 + PKCE authorize/callback flow at `/api/v1/clouds/:provider/oauth/url` and `/callback`.
- Credentials come from `GOOGLE_*` env vars; tokens are stored encrypted (AES-256-GCM) in `ConnectedCloudAccounts`.

### Durable usage model
- Provider contract is uniform across all adapters — adding a new cloud means implementing the same interface. Exact scopes/methods are defined in `GoogleDriveProvider.ts`.