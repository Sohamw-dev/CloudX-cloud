---
kind: business_term
name: Business Glossary
category: business_term
scope:
    - '**'
---

### CloudX
- Definition：The product name for this repository: a unified multi-cloud storage management platform that lets users connect Google Drive, OneDrive, Dropbox, and iCloud accounts and browse/manage files across them from a single workspace.

### Unified File Explorer
- Definition：The cross-provider file browsing feature under `/files` that lists, searches, filters, sorts, paginates, previews, renames, and deletes files aggregated from all connected cloud providers into one view.

### Storage Analytics
- Definition：The analytics dashboard under `/analytics` showing per-provider quotas, type breakdown, largest files, safe cross-provider duplicate groups (manual review only), and recent activity timeline.

### Connected Cloud Accounts
- Definition：Persisted records of each user's linked cloud provider account plus their encrypted OAuth tokens, exposed via the `/api/v1/clouds/*` endpoints for connect/disconnect/refresh/quotas.

### Cross-Provider Duplicate Audit
- Definition：A read-only safety report that identifies files duplicated across different cloud providers so a human can review before any action; it does not auto-delete anything.
- Aliases：duplicate audit、duplicate check

### Standalone Mode
- Definition：The development run state where `MONGO_URI` and `REDIS_URL` are unset, so the app uses in-memory stores and database-backed features (login, OAuth persistence) do not survive a restart.

### Phases 1–4
- Definition：The completed release milestones of CloudX: Phase 1 foundation/auth, Phase 2 provider architecture & OAuth 2.0+PKCE, Phase 3 unified file management, Phase 4 storage analytics. Phases 5–7 remain planned.
