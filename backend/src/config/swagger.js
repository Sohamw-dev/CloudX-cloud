import path from 'node:path';
import { fileURLToPath } from 'node:url';
import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'CloudX (CloudFusion AI) REST API',
      version: '1.0.0',
      description:
        'Unified Intelligent Multi-Cloud Storage Platform API. Phase 1 provides system health, readiness, architecture metadata, and provider adapter contract discovery.',
    },
    servers: [
      {
        url: `/api/${env.API_VERSION}`,
        description: `API ${env.API_VERSION} base path`,
      },
    ],
    tags: [
      {
        name: 'System',
        description: 'Service liveness, dependency readiness, and architecture metadata',
      },
    ],
    components: {
      schemas: {
        ApiSuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'OK' },
            data: { type: 'object' },
            requestId: { type: 'string', format: 'uuid' },
          },
        },
        ApiErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'VALIDATION_ERROR' },
                message: { type: 'string', example: 'Request validation failed' },
                details: { type: 'array', items: { type: 'object' } },
              },
            },
            requestId: { type: 'string', format: 'uuid' },
          },
        },
      },
    },
  },
  apis: [path.resolve(__dirname, '../routes/*.js')],
};

export const swaggerSpec = swaggerJsdoc(options);
