import { Router } from 'express';
import type { SystemControllerDeps } from '../controllers/system.controller.js';
import type { AuthServiceDeps } from '../services/auth.service.js';
import { createAnalyticsRoutes, type AnalyticsRoutesDeps } from './analytics.routes.js';
import { createAssistantRoutes, type AssistantRoutesDeps } from './assistant.routes.js';
import { createAuthRoutes } from './auth.routes.js';
import { createCloudRoutes, type CloudRoutesDeps } from './clouds.routes.js';
import { createFileRoutes, type FileRoutesDeps } from './files.routes.js';
import { createSystemRoutes } from './system.routes.js';

export interface ApiRouterDeps {
  systemDeps?: SystemControllerDeps;
  authDeps?: AuthServiceDeps;
  cloudDeps?: CloudRoutesDeps;
  fileDeps?: FileRoutesDeps;
  analyticsDeps?: AnalyticsRoutesDeps;
  assistantDeps?: AssistantRoutesDeps;
}

export function createApiRouter({
  systemDeps = {},
  authDeps = {},
  cloudDeps = {},
  fileDeps = {},
  analyticsDeps = {},
  assistantDeps = {},
}: ApiRouterDeps = {}) {
  const router = Router();

  router.use('/', createSystemRoutes(systemDeps));
  router.use('/auth', createAuthRoutes(authDeps));
  router.use('/clouds', createCloudRoutes({ config: systemDeps.config, ...cloudDeps }));
  router.use('/files', createFileRoutes({ config: systemDeps.config, ...fileDeps }));
  router.use('/analytics', createAnalyticsRoutes({ config: systemDeps.config, ...analyticsDeps }));
  router.use('/assistant', createAssistantRoutes({ config: systemDeps.config, ...assistantDeps }));

  return router;
}
