import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import type { Request, Response } from 'express';

export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Collaborators — Backend API Documentation',
    version: '1.0.0',
    description: `
Welcome to the Collaborators API. Here you can explore and test all backend endpoints interactively.

### 📌 Quick Guide
1. **Explore Endpoints**: Click on any API below (e.g. \`/api/v1/health\`, \`/api/v1/auth/login\`).
2. **Test Directly**: Click **"Try it out"** ➔ Fill parameters ➔ Click **"Execute"** to get live responses from the database.
3. **Authentication**: Use the **"Authorize"** button on the right to paste your login token for protected routes.
    `,
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Provide an active session token or Supabase JWT',
      },
    },
    schemas: {
      ApiSuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { type: 'object' },
        },
      },
      ApiErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'UNAUTHORIZED' },
              message: { type: 'string', example: 'Invalid email or password' },
            },
          },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@collaborators.org' },
          password: { type: 'string', format: 'password', example: 'Admin@123456' },
          rememberMe: { type: 'boolean', example: true },
        },
      },
      HealthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ok' },
              service: { type: 'string', example: 'collaborators-api' },
              timestamp: { type: 'string', format: 'date-time' },
              database: { type: 'string', example: 'connected' },
              cache: { type: 'string', example: 'ready' },
              uptimeSeconds: { type: 'number', example: 120 },
            },
          },
        },
      },
    },
  },
  paths: {
    '/': {
      get: {
        summary: 'Root Service Status',
        description: 'Returns top-level service identity banner.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'API is running',
          },
        },
      },
    },
    '/api/v1/health': {
      get: {
        summary: 'System & Database Health Diagnostic',
        description: 'Pings live Supabase PostgreSQL database and verifies cache readiness.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'Database connected and services operational',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthResponse' },
              },
            },
          },
          '503': {
            description: 'Database or critical service degraded',
          },
        },
      },
    },
    '/api/v1/health/live': {
      get: {
        summary: 'Liveness Probe',
        description: 'Kubernetes/Container liveness probe check.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'Service process is alive',
          },
        },
      },
    },
    '/api/v1/health/ready': {
      get: {
        summary: 'Readiness Probe',
        description: 'Verifies database query execution readiness before receiving traffic.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'Database queries execute successfully',
          },
          '503': {
            description: 'Database query execution failed',
          },
        },
      },
    },
    '/api/v1/projects': {
      get: {
        summary: 'List Projects',
        description: 'Returns paginated list of all engineering projects.',
        tags: ['Projects'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Paginated projects list' },
        },
      },
      post: {
        summary: 'Create Project',
        description: 'Creates a project and automatically triggers DB generation of all 7 SDLC phases (PLANNING to MAINTENANCE).',
        tags: ['Projects'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'slug'],
                properties: {
                  name: { type: 'string', example: 'NextGen Portal' },
                  slug: { type: 'string', example: 'nextgen-portal' },
                  description: { type: 'string', example: 'Enterprise customer portal' },
                  githubRepositoryUrl: { type: 'string', example: 'https://github.com/collaborators/portal' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Project created with 7 SDLC phases' },
        },
      },
    },
    '/api/v1/tasks/{id}': {
      get: {
        summary: 'Get Task Details',
        description: 'Returns task details including its phase, assigned developer, and submissions.',
        tags: ['Tasks'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': { description: 'Task details' },
        },
      },
    },
    '/api/v1/tasks': {
      post: {
        summary: 'Create Project Task',
        description: 'Creates a task in a specific project phase (ADMIN and MENTOR only).',
        tags: ['Tasks'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['projectId', 'phaseId', 'title'],
                properties: {
                  projectId: { type: 'string', format: 'uuid' },
                  phaseId: { type: 'string', format: 'uuid' },
                  title: { type: 'string', example: 'Build Database Migration Service' },
                  priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Task created' },
        },
      },
    },
    '/api/v1/teams': {
      get: {
        summary: 'List Teams',
        description: 'Returns paginated list of teams scoped by user role.',
        tags: ['Teams'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Paginated teams list' },
        },
      },
      post: {
        summary: 'Create Team',
        description: 'Creates a new team squad (ADMIN and MENTOR only).',
        tags: ['Teams'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'slug'],
                properties: {
                  name: { type: 'string', example: 'Platform Engineering' },
                  slug: { type: 'string', example: 'platform-eng' },
                  description: { type: 'string', example: 'Core platform engineering squad' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Team created successfully' },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        summary: 'Sign In to Workspace',
        description: 'Authenticates platform user, sets HttpOnly session cookie, and returns Bearer token with authenticated user profile.',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Authentication successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ApiSuccessResponse' },
              },
            },
          },
          '401': {
            description: 'Invalid credentials or inactive account',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ApiErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/api/v1/auth/me': {
      get: {
        summary: 'Get Current Authenticated User',
        description: 'Returns profile and RBAC permissions of the current session.',
        tags: ['Authentication'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'User profile retrieved',
          },
          '401': {
            description: 'Unauthorized or missing token',
          },
        },
      },
    },
    '/api/v1/auth/logout': {
      post: {
        summary: 'Sign Out & Revoke Session',
        description: 'Revokes the active session token and clears cookies.',
        tags: ['Authentication'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Session revoked successfully',
          },
        },
      },
    },
    '/api/v1/projects/{id}/documents': {
      post: {
        summary: 'Upload & Version Project Document (R2/S3 Ready)',
        description: 'Uploads PRD, BRD, SRS, ERD or Architecture docs with auto-incremented versions.',
        tags: ['Projects & Documents'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['category', 'title', 'filename', 'contentBase64'],
                properties: {
                  category: { type: 'string', enum: ['PRD', 'BRD', 'SRS', 'ERD', 'DATABASE_DESIGN', 'API_DOCUMENTATION', 'DEPLOYMENT_GUIDE'], example: 'PRD' },
                  title: { type: 'string', example: 'Product Requirements Document' },
                  filename: { type: 'string', example: 'prd-v1.pdf' },
                  contentBase64: { type: 'string', format: 'byte', example: 'JVBERi0xLjQK...' },
                  contentType: { type: 'string', example: 'application/pdf' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Document uploaded and version tracked' } },
      },
      get: {
        summary: 'List Project Documents',
        description: 'Retrieves all document categories and historical versions for a project.',
        tags: ['Projects & Documents'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Project documents returned' } },
      },
    },
    '/api/v1/recruitment/drives': {
      get: {
        summary: 'List Recruitment Drives',
        description: 'Returns available recruitment drives with total application counts.',
        tags: ['Recruitment & Hiring'],
        responses: { '200': { description: 'List of recruitment drives' } },
      },
      post: {
        summary: 'Create Recruitment Drive (Admin/Mentor)',
        description: 'Initializes a hiring drive for developer applicants.',
        tags: ['Recruitment & Hiring'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Winter 2026 Core Contributors Drive' },
                  description: { type: 'string', example: 'Open recruitment for fullstack backend roles' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Drive created' } },
      },
    },
    '/api/v1/recruitment/drives/{driveId}/apply': {
      post: {
        summary: 'Candidate Application Submission',
        description: 'Candidates register email, full name, skill proficiencies, and apply to an open drive.',
        tags: ['Recruitment & Hiring'],
        parameters: [{ name: 'driveId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'fullName'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'applicant@example.com' },
                  fullName: { type: 'string', example: 'John Doe' },
                  phone: { type: 'string', example: '+1-555-0100' },
                  coverLetter: { type: 'string', example: 'Passionate about distributed backend architecture.' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Application submitted successfully' } },
      },
    },
    '/api/v1/invigilation/attempts/{attemptId}/session': {
      put: {
        summary: 'Update Proctoring WebRTC Session Heartbeat',
        description: 'Reports WebRTC camera and connection states from proctored assessment client.',
        tags: ['Invigilation & Proctoring'],
        parameters: [{ name: 'attemptId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  cameraStatus: { type: 'string', enum: ['UNKNOWN', 'GRANTED', 'DENIED', 'DISCONNECTED'], example: 'GRANTED' },
                  connectionStatus: { type: 'string', enum: ['NEW', 'CONNECTING', 'CONNECTED', 'DISCONNECTED', 'FAILED', 'CLOSED'], example: 'CONNECTED' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Heartbeat recorded' } },
      },
    },
    '/api/v1/invigilation/attempts/{attemptId}/violations': {
      post: {
        summary: 'Log Anti-Cheating Violation Event',
        description: 'Ingests fullscreen exits, multi-face detections, or forbidden keyboard shortcuts.',
        tags: ['Invigilation & Proctoring'],
        parameters: [{ name: 'attemptId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['idempotencyKey', 'eventType', 'classification', 'severity'],
                properties: {
                  idempotencyKey: { type: 'string', example: 'evt-tab-switch-1' },
                  eventType: { type: 'string', example: 'FULLSCREEN_EXIT' },
                  classification: { type: 'string', enum: ['QUALIFYING', 'TECHNICAL', 'INFORMATIONAL'], example: 'QUALIFYING' },
                  severity: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], example: 'HIGH' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Violation logged' } },
      },
    },
    '/api/v1/provisioning/selections': {
      post: {
        summary: 'Propose Candidate Selection (Admin/Mentor)',
        description: 'Shortlists candidate for developer provisioning with merit rank.',
        tags: ['Provisioning & Onboarding'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['applicationId'],
                properties: {
                  applicationId: { type: 'string', format: 'uuid' },
                  meritRank: { type: 'integer', example: 1 },
                  notes: { type: 'string', example: 'Exemplary coding and architecture test results.' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Selection proposed' } },
      },
    },
    '/api/v1/provisioning/records': {
      post: {
        summary: 'Initiate Official Developer Account Provisioning',
        description: 'Creates official developer code and triggers internal identity link.',
        tags: ['Provisioning & Onboarding'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['selectionId', 'officialEmail', 'developerCode', 'idempotencyKey'],
                properties: {
                  selectionId: { type: 'string', format: 'uuid' },
                  officialEmail: { type: 'string', format: 'email', example: 'dev.alex@collaborators.org' },
                  developerCode: { type: 'string', example: 'DEV-2026-088' },
                  idempotencyKey: { type: 'string', example: 'prov-init-088' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Provisioning initiated' } },
      },
    },
  },
};

export function createDocsRouter(): Router {
  const router = Router();

  // Serve OpenAPI JSON schema
  router.get(['/doc.json', '/api-docs.json'], (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).send(swaggerSpec);
  });

  // Serve Interactive Swagger UI on both /doc and /api-docs with custom clean styling
  const customCss = `
    .swagger-ui .topbar { display: none; }
    body { background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .swagger-ui .info { margin: 30px 0; }
    .swagger-ui .info .title { font-size: 32px; color: #0f172a; font-weight: 800; }
    .swagger-ui .scheme-container { background: #ffffff; box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1); border-radius: 12px; margin-bottom: 20px; padding: 20px; }
    .swagger-ui .opblock { border-radius: 10px; box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05); border: 1px solid #e2e8f0; margin-bottom: 12px; }
    .swagger-ui .opblock .opblock-summary { padding: 12px 16px; }
    .swagger-ui .opblock.opblock-get { background: rgba(240, 253, 250, 0.7); border-color: #99f6e4; }
    .swagger-ui .opblock.opblock-post { background: rgba(238, 242, 255, 0.7); border-color: #c7d2fe; }
    .swagger-ui .opblock.opblock-put { background: rgba(254, 252, 232, 0.7); border-color: #fef08a; }
    .swagger-ui .opblock.opblock-delete { background: rgba(255, 241, 242, 0.7); border-color: #fecdd3; }
    .swagger-ui .btn.authorize { color: #0d9488; border-color: #0d9488; border-radius: 8px; font-weight: 600; }
    .swagger-ui .btn.authorize svg { fill: #0d9488; }
  `;

  const swaggerUiOptions = {
    customCss,
    customSiteTitle: 'Collaborators API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'list',
      filter: true,
    },
  };

  router.use('/doc', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));
  router.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

  return router;
}
