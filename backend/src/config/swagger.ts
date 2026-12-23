import path from 'node:path';
import { fileURLToPath } from 'node:url';
import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'CloudX – Multi-Cloud Platform REST API',
      version: '1.0.0',
      description:
        'Unified Intelligent Multi-Cloud Storage Platform API. Phase 1 provides system health, readiness, provider integration status, MongoDB schemas, and JWT authentication foundation.',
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
        description: 'Service liveness, dependency readiness, and provider configuration metadata',
      },
      {
        name: 'Auth',
        description: 'JWT authentication, registration, refresh cookies, and user session profile',
      },
      {
        name: 'Clouds',
        description: 'OAuth 2.0 PKCE provider connections, folder browsing, and folder creation',
      },
      {
        name: 'Files',
        description: 'Unified file explorer, duplicate checks, and authorized uploads/downloads',
      },
      {
        name: 'Analytics',
        description: 'Per-provider storage quotas, file-type breakdowns, and duplicate reports',
      },
      {
        name: 'Assistant',
        description: 'Metadata-grounded CloudX Intelligence answers and capability discovery',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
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
  apis: [path.resolve(__dirname, '../routes/*.ts'), path.resolve(__dirname, '../routes/*.js')],
};

export const swaggerSpec = swaggerJsdoc(options);
