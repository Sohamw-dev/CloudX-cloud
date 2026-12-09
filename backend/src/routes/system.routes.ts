import { Router } from 'express';
import { createSystemController, type SystemControllerDeps } from '../controllers/system.controller.js';

export function createSystemRoutes(deps: SystemControllerDeps = {}) {
  const router = Router();
  const controller = createSystemController(deps);

  /**
   * @openapi
   * /health:
   *   get:
   *     tags:
   *       - System
   *     summary: Process liveness check
   *     description: Confirms the Express HTTP process is responsive.
   *     responses:
   *       200:
   *         description: Process is alive
   */
  router.get('/health', controller.getHealth);

  /**
   * @openapi
   * /health/ready:
   *   get:
   *     tags:
   *       - System
   *     summary: Dependency readiness check
   *     description: Reports live MongoDB and Redis connectivity state. Returns 503 when a configured dependency is down.
   *     responses:
   *       200:
   *         description: Service is ready
   *       503:
   *         description: Configured dependency unavailable
   */
  router.get('/health/ready', controller.getReadiness);

  /**
   * @openapi
   * /system/info:
   *   get:
   *     tags:
   *       - System
   *     summary: Platform architecture & provider configuration status
   *     description: Returns non-sensitive CloudX platform metadata, security config status, and cloud provider adapter readiness.
   *     responses:
   *       200:
   *         description: Metadata retrieved
   */
  router.get('/system/info', controller.getSystemInfo);

  return router;
}
