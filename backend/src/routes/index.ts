import { Router } from 'express';
import type { SystemControllerDeps } from '../controllers/system.controller.js';
import type { AuthServiceDeps } from '../services/auth.service.js';
import { createAuthRoutes } from './auth.routes.js';
import { createSystemRoutes } from './system.routes.js';

export interface ApiRouterDeps {
  systemDeps?: SystemControllerDeps;
  authDeps?: AuthServiceDeps;
}

export function createApiRouter({ systemDeps = {}, authDeps = {} }: ApiRouterDeps = {}) {
  const router = Router();

  router.use('/', createSystemRoutes(systemDeps));
  router.use('/auth', createAuthRoutes(authDeps));

  return router;
}
