import { OpenApiGeneratorV31, OpenAPIRegistry, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { TestDefSchema, TestResultSchema } from '../schemas/apiSchemas';
import { CursorSessionSchema, CursorEventSchema, CursorInterventionSchema, CursorPolicySchema } from '../schemas/cursorSchemas';

extendZodWithOpenApi(z);

export function generateOpenAPISpec() {
    const registry = new OpenAPIRegistry();

    // Register all schemas
    registry.register('TestDef', TestDefSchema);
    registry.register('TestResult', TestResultSchema);
    registry.register('CursorSession', CursorSessionSchema);
    registry.register('CursorEvent', CursorEventSchema);
    registry.register('CursorIntervention', CursorInterventionSchema);
    registry.register('CursorPolicy', CursorPolicySchema);

    // Health and Test Routes
    registry.registerPath({
        method: 'get',
        path: '/api/health',
        summary: 'Get API health status',
        operationId: 'getHealth',
        tags: ['Health'],
        responses: {
            200: {
                description: 'API is healthy',
                content: {
                    'application/json': {
                        schema: z.object({ status: z.string() }),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'post',
        path: '/api/tests/run',
        summary: 'Run health tests',
        operationId: 'runTests',
        tags: ['Tests'],
        responses: {
            200: {
                description: 'Test session results',
                content: {
                    'application/json': {
                        schema: z.object({
                            sessionUuid: z.string(),
                            results: z.array(TestResultSchema),
                        }),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'get',
        path: '/api/tests/session/{id}',
        summary: 'Get test session by ID',
        operationId: 'getTestSession',
        tags: ['Tests'],
        request: {
            params: z.object({ id: z.string() }),
        },
        responses: {
            200: {
                description: 'Test results for the session',
                content: {
                    'application/json': {
                        schema: z.array(TestResultSchema),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'get',
        path: '/api/tests/defs',
        summary: 'Get all test definitions',
        operationId: 'getTestDefs',
        tags: ['Tests'],
        responses: {
            200: {
                description: 'A list of test definitions',
                content: {
                    'application/json': {
                        schema: z.array(TestDefSchema),
                    },
                },
            },
        },
    });

    // Cursor Routes
    registry.registerPath({
        method: 'post',
        path: '/api/cursor/session/start',
        summary: 'Start a new Cursor session',
        operationId: 'startCursorSession',
        tags: ['Cursor'],
        request: {
            body: {
                content: {
                    'application/json': {
                        schema: z.object({
                            sessionId: z.string(),
                            project: z.string(),
                            agentProfile: z.object({}).passthrough(),
                        }),
                    },
                },
            },
        },
        responses: {
            200: {
                description: 'The new session ID',
                content: {
                    'application/json': {
                        schema: z.object({ sessionId: z.string() }),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'post',
        path: '/api/cursor/session/heartbeat',
        summary: 'Send a heartbeat for a Cursor session',
        operationId: 'heartbeatCursorSession',
        tags: ['Cursor'],
        request: {
            body: {
                content: {
                    'application/json': {
                        schema: z.object({
                            sessionId: z.string(),
                            meta: z.object({}).passthrough().optional(),
                        }),
                    },
                },
            },
        },
        responses: {
            200: {
                description: 'Heartbeat acknowledged',
                content: {
                    'application/json': {
                        schema: z.object({ status: z.string() }),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'post',
        path: '/api/cursor/event',
        summary: 'Record a new event for a Cursor session',
        operationId: 'recordCursorEvent',
        tags: ['Cursor'],
        request: {
            body: {
                content: {
                    'application/json': {
                        schema: z.object({
                            sessionId: z.string(),
                            type: z.string(),
                            level: z.string().optional(),
                            payload: z.object({}).passthrough(),
                        }),
                    },
                },
            },
        },
        responses: {
            200: {
                description: 'Event recorded',
                content: {
                    'application/json': {
                        schema: z.object({ eventId: z.string() }),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'post',
        path: '/api/cursor/intervention/ack',
        summary: 'Acknowledge an intervention',
        operationId: 'acknowledgeIntervention',
        tags: ['Cursor'],
        request: {
            body: {
                content: {
                    'application/json': {
                        schema: z.object({
                            interventionId: z.string(),
                            status: z.string(),
                            result: z.object({}).passthrough().optional(),
                        }),
                    },
                },
            },
        },
        responses: {
            200: {
                description: 'Acknowledgement received',
                content: {
                    'application/json': {
                        schema: z.object({ status: z.string() }),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'get',
        path: '/api/cursor/sessions',
        summary: 'Get all Cursor sessions',
        operationId: 'getCursorSessions',
        tags: ['Cursor'],
        responses: {
            200: {
                description: 'A list of Cursor sessions',
                content: {
                    'application/json': {
                        schema: z.array(CursorSessionSchema),
                    },
                },
            },
        },
    });

    registry.registerPath({
        method: 'get',
        path: '/api/cursor/session/{id}',
        summary: 'Get a Cursor session by ID',
        operationId: 'getCursorSession',
        tags: ['Cursor'],
        request: {
            params: z.object({ id: z.string() }),
        },
        responses: {
            200: {
                description: 'The Cursor session',
                content: {
                    'application/json': {
                        schema: CursorSessionSchema.extend({
                            events: z.array(CursorEventSchema),
                        }),
                    },
                },
            },
        },
    });


    const generator = new OpenApiGeneratorV31(registry.definitions);
    return generator.generateDocument({
        openapi: '3.1.0',
        info: {
            title: 'Core Cursor API',
            version: '1.0.0',
            description: 'A multi-protocol Cloudflare Worker for real-time agent coordination and Cursor IDE supervision.',
        },
        jsonSchemaDialect: "http://json-schema.org/draft-07/schema#"
    });
}
