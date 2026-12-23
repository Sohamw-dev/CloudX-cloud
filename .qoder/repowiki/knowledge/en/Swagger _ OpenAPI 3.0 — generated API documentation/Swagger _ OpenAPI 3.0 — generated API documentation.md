---
kind: external_dependency
name: Swagger / OpenAPI 3.0 — generated API documentation
slug: swagger-openapi
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity
OpenAPI 3.0 spec served via `swagger-jsdoc` + `swagger-ui-express` (`backend/package.json`).

### Role in this repo
Auto-generated interactive API reference available at `GET /api/docs` and `GET /api/docs.json` (also `http://localhost:5001/api/docs` in dev).

### Integration point
- Spec assembled in `backend/src/config/swagger.ts` and mounted by the Express app.

### Durable usage model
- Endpoints are documented declaratively; consumers should treat `/api/docs.json` as the machine-readable contract and verify exact method/params against it.