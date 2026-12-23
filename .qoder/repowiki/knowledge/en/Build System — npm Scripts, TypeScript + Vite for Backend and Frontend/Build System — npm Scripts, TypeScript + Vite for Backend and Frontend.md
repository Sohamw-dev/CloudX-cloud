---
kind: build_system
name: Build System — npm Scripts, TypeScript + Vite for Backend and Frontend
category: build_system
scope:
    - '**'
source_files:
    - backend/package.json
    - backend/tsconfig.json
    - backend/vitest.config.ts
    - frontend/package.json
    - frontend/tsconfig.json
    - frontend/vite.config.ts
    - .editorconfig
    - .prettierrc
---

## What system/approach is used

CloudX is a monorepo with two independent Node.js/TypeScript packages: `backend/` (Express REST API) and `frontend/` (React SPA). There is no top-level build orchestration; each package owns its own compilation, linting, and testing via `package.json` scripts. The backend compiles to plain JavaScript with `tsc`; the frontend is built by Vite. No Dockerfiles, Makefiles, or CI pipelines exist in the repository tree; references to Docker Compose and GitHub Actions appear only in `docs/architecture/SYSTEM_ARCHITECTURE.md` as design documentation, not as checked-in artifacts.

## Key files and packages

- `backend/package.json` — defines `dev`, `build`, `typecheck`, `start`, `lint`, `test`, `test:watch`, `test:coverage` scripts; declares `engines.node >=20.0.0`.
- `backend/tsconfig.json` — `target: ES2023`, `module: NodeNext`, `rootDir: src`, `outDir: dist`, `strict: true`, `sourceMap: true`, excludes `tests` from compilation.
- `backend/vitest.config.ts` — Vitest config with `environment: 'node'`, `globals: false`, `include: ['tests/**/*.test.ts']`, `clearMocks: true`.
- `frontend/package.json` — defines `dev`, `build`, `typecheck`, `preview`, `lint`, `test`, `test:watch` scripts; marks the package `private: true`.
- `frontend/tsconfig.json` — `noEmit: true` (Vite handles emission), `jsx: react-jsx`, `moduleResolution: bundler`, strict flags including `noUnusedLocals` and `noUnusedParameters`.
- `frontend/vite.config.ts` — registers `@vitejs/plugin-react` and `@tailwindcss/vite`; dev server on port `5173` with `/api` proxied to `http://localhost:5001`; test environment `jsdom` with `setupFiles: './src/tests/setup.ts'`.
- `.editorconfig` and `.prettierrc` at repo root provide shared formatting/editor rules across both packages.

## Architecture and conventions

**Two-package split.** Each subdirectory is an independent npm workspace with its own `package.json`, `tsconfig.json`, and `vitest.config`. There is no `lerna`, `nx`, `turbo`, or `pnpm` workspaces configuration at the root — dependencies are installed per-package.

**Backend build pipeline.**
- Development: `npm run dev` -> `tsx watch src/server.ts` (hot-reload of TS source).
- Production build: `npm run build` -> `tsc -p tsconfig.json` emitting to `dist/`; entry point is `dist/server.js` (`main: "dist/server.js"`).
- Type checking: `npm run typecheck` -> `tsc --noEmit`.
- Linting: `npm run lint` / `lint:fix` runs ESLint over `src` and `tests`.
- Testing: `npm run test` runs Vitest; coverage via `--coverage`.

**Frontend build pipeline.**
- Development: `npm run dev` -> `vite` (dev server on 5173, proxies `/api` to backend on 5001).
- Production build: `npm run build` -> `tsc --noEmit && vite build` (type-check first, then bundle).
- Preview: `npm run preview` serves the built output locally.
- Testing: `npm run test` runs Vitest in `jsdom` against `src/tests/**/*.test.{ts,tsx}`.

**Shared toolchain conventions.**
- Both packages use TypeScript 5.7.x, ESLint 9.x with `typescript-eslint`, and Vitest 3.x.
- Both set `"type": "module"` and use ESM syntax.
- Both enable `strict: true` in their `tsconfig.json`.
- Tests live under `tests/` (backend) and `src/tests/` (frontend) and are discovered by glob patterns in their respective Vitest configs.

**Environment and runtime constraints.**
- Backend requires Node `>=20.0.0` (declared in `engines`).
- Backend production entry is `node dist/server.js`.
- Frontend dev server proxies API calls to `http://localhost:5001`.

## Conventions and constraints

- **No top-level build script.** There is no `Makefile`, `Dockerfile`, `docker-compose.yml`, or `.github/workflows/` directory in the repository. Build/test commands are invoked per-package via `npm run <script>`.
- **Backend emits to `dist/`.** `tsconfig.json` sets `outDir: "dist"` and `rootDir: "src"`; `package.json` `main` points to `dist/server.js`. The `dist/` directory is listed in `.gitignore` (via the root `.gitignore`) and excluded from compilation.
- **Frontend does not emit TS.** `frontend/tsconfig.json` sets `noEmit: true`; Vite performs the actual build.
- **Tests are separate from source.** Backend tests are excluded from `tsconfig.json` include/exclude lists and discovered by `tests/**/*.test.ts`; frontend tests are discovered by `src/tests/**/*.test.{ts,tsx}` and require a jsdom setup file.
- **Lint targets are explicit.** Backend lints `src` and `tests`; frontend lints only `src`.
- **Node version pinning.** Backend enforces `engines.node >=20.0.0`; this is the only hard runtime constraint surfaced in build metadata.
- **Documentation-only containerization.** `docs/architecture/SYSTEM_ARCHITECTURE.md` describes intended Docker Compose stacks (dev with bind mounts, prod with multi-stage hardened images, isolated networks, healthchecks) but these files are not present in the repository — they represent planned rather than implemented build infrastructure.