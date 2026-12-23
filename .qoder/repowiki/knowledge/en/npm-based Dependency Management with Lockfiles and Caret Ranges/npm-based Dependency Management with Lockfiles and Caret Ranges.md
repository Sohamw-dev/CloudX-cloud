---
kind: dependency_management
name: npm-based Dependency Management with Lockfiles and Caret Ranges
category: dependency_management
scope:
    - '**'
source_files:
    - backend/package.json
    - backend/package-lock.json
    - frontend/package.json
    - frontend/package-lock.json
---

## System / Approach

CloudX is a Node.js monorepo composed of two independent npm packages — `backend` (Express + TypeScript REST API) and `frontend` (React + TypeScript SPA). Each subdirectory owns its own dependency graph declared in a `package.json`, and each ships a `package-lock.json` lockfile. There is no top-level `package.json`, no `workspaces` field, and no shared dependency resolution across the two packages; they are managed as separate npm projects.

The package manager is **npm** (lockfile version 3), used to install from the public npm registry (`https://registry.npmjs.org/`). No private registries, `npmrc` files, or vendored dependencies are present in the repository.

## Key Files

- `backend/package.json` — declares runtime `dependencies` (express, mongoose, ioredis, pino, zod, helmet, cors, compression, cookie-parser, dotenv, express-rate-limit, swagger-jsdoc, swagger-ui-express, bcryptjs, jsonwebtoken) and `devDependencies` (typescript, vitest, eslint, tsx, supertest, @types/*, typescript-eslint).
- `backend/package-lock.json` — npm v3 lockfile pinning exact resolved versions and integrity hashes for every transitive dependency.
- `frontend/package.json` — declares runtime `dependencies` (react, react-dom, react-router-dom, axios, @reduxjs/toolkit, react-redux, recharts, lucide-react) and `devDependencies` (vite, tailwindcss, @tailwindcss/vite, vitest, eslint, typescript, @testing-library/*, jsdom).
- `frontend/package-lock.json` — npm v3 lockfile for the frontend graph.
- `.gitignore` — ignores `node_modules/` at both `backend/` and `frontend/` levels.

## Architecture and Conventions

- **Per-package manifests**: Both `backend/package.json` and `frontend/package.json` declare their own `name`, `version`, `description`, `type: "module"`, and `engines.node >=20.0.0`. The backend additionally sets `main: "dist/server.js"`; the frontend sets `private: true`.
- **Caret version ranges**: All third-party versions use the `^` prefix (e.g. `"express": "^4.21.2"`, `"react": "^19.0.0"`, `"mongoose": "^8.10.0"`), allowing minor/patch updates within the major version.
- **Lockfiles committed**: Both `package-lock.json` files are checked in, so installs are deterministic and reproducible across environments.
- **No workspace sharing**: A grep for `workspaces` across `package.json` files returns zero matches, confirming there is no npm workspaces configuration and no shared dependency hoisting between `backend` and `frontend`.
- **Dev vs production split**: Runtime libraries live under `dependencies`; build/test tooling (typescript, vitest, eslint, tsx, supertest, @types/*, testing-library) lives under `devDependencies` in both packages.
- **TypeScript type packages co-located**: Type definitions are installed as separate `@types/*` packages alongside their runtime counterparts (e.g. `@types/express`, `@types/jsonwebtoken`, `@types/react`, `@types/react-dom`).
- **Build scripts reference local tools**: Scripts such as `build`, `typecheck`, `test`, `lint`, and `dev` invoke locally installed binaries (`tsc`, `vitest`, `eslint`, `tsx`, `vite`) rather than global commands.

## Conventions and Constraints

- Versions are pinned via caret ranges in `package.json` and locked via `package-lock.json` (lockfileVersion 3); the lockfile records exact `resolved` URLs against `https://registry.npmjs.org/` and `integrity` sha512 hashes.
- Node engine requirement is declared as `>=20.0.0` in `backend/package.json`'s `engines` field.
- No private registry, `GOPRIVATE`, `.npmrc`, or vendored `vendor/` directories exist — all packages come from the public npm registry.
- Because there is no `workspaces` configuration, each package's `node_modules` tree is independent; updating one does not affect the other's dependency graph.