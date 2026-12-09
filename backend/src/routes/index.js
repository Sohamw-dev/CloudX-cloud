import { Router } from 'express';
import { createSystemRoutes } from './system.routes.js';

export function createApiRouter(deps = {}) {
  const router = Router();

  router.use('/', createSystemRoutes(deps));

  return router;
}
