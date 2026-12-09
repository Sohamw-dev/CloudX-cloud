import { Router } from 'express';
import { createSystemController } from '../controllers/system.controller.js';

export function createSystemRoutes(deps = {}) {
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
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiSuccessResponse'
   */
  router.get('/health', controller.getHealth);

  /**
   * @openapi
   * /health/ready:
   *   get:
   *     tags:
   *       - System
   *     summary: Dependency readiness check
   *     description: Reports exact connectivity state for MongoDB and Redis. Returns 503 if any configured dependency is offline.
   *     responses:
   *       200:
   *         description: Service is ready
   *       503:
   *         description: Configured dependency unavailable
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiErrorResponse'
   */
  router.get('/health/ready', controller.getReadiness);

  /**
   * @openapi
   * /system/info:
   *   get:
   *     tags:
   *       - System
   *     summary: Platform architecture & adapter status
   *     description: Returns non-sensitive CloudFusion AI platform metadata and cloud provider adapter status.
   *     responses:
   *       200:
   *         description: Metadata retrieved
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiSuccessResponse'
   */
  router.get('/system/info', controller.getSystemInfo);

  return router;
}
