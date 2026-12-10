import { Router } from 'express';
import type { SystemControllerDeps } from '../controllers/system.controller.js';
import type { AuthServiceDeps } from '../services/auth.service.js';
import { createAuthRoutes } from './auth.routes.js';
import { createCloudRoutes, type CloudRoutesDeps } from './clouds.routes.js';
import { createFileRoutes, type FileRoutesDeps } from './files.routes.js';
import { createSystemRoutes } from './system.routes.js';

export interface ApiRouterDeps {
  systemDeps?: SystemControllerDeps;
  authDeps?: AuthServiceDeps;
  cloudDeps?: CloudRoutesDeps;
  fileDeps?: FileRoutesDeps;
}

export function createApiRouter({
  systemDeps = {},
  authDeps = {},
  cloudDeps = {},
  fileDeps = {},
}: ApiRouterDeps = {}) {
  const router = Router();

  router.use('/', createSystemRoutes(systemDeps));
  router.use('/auth', createAuthRoutes(authDeps));
  router.use('/clouds', createCloudRoutes({ config: systemDeps.config, ...cloudDeps }));
  router.use('/files', createFileRoutes({ config: systemDeps.config, ...fileDeps }));

  return router;
}
