import { Hono } from 'hono';
import { securityHeaders } from './utils/security';
import { generateOpenAPISpec } from './utils/openapi';
import { handleRpc } from './rpc';
import apiRouter from './router';
import mcpRouter from './mcp';
import cursorApp from './cursor.index';
import { Env } from './types';
import { RoomDO as RoomDOClass } from './do/RoomDO';
import { CursorRoomDO as CursorRoomDOClass } from './do/CursorRoomDO';
import { runHealthTests } from './tests/runner';

const app = new Hono<{ Bindings: Env }>();

app.use('*', securityHeaders);

// OpenAPI Spec
app.get('/openapi.json', (c) => c.json(generateOpenAPISpec()));
app.get('/openapi.yaml', (c) => {
    return new Response(JSON.stringify(generateOpenAPISpec(), null, 2), {
        headers: { 'Content-Type': 'application/yaml' }
    });
});

// Routers
app.route('/', apiRouter);
app.route('/', mcpRouter);
app.route('/', cursorApp);

// RPC
app.post('/rpc', async (c) => {
    return handleRpc(c.req.raw, c.env);
});

// WebSocket
app.get('/ws', async (c) => {
    const room = c.env.ROOM_DO.get(c.env.ROOM_DO.newUniqueId());
    return room.fetch(c.req.raw);
});

// Static Assets
app.get('*', (c) => {
    return c.env.ASSETS.fetch(c.req.raw);
});

export default {
    fetch: app.fetch,
    async scheduled(event, env, ctx) {
        console.log('Cron job running...');
        // We need a request object to run the health tests, so we'll create a fake one
        const request = new Request('https://your-worker-url.com');
        ctx.waitUntil(runHealthTests(env, new URL(request.url)));
    },
};

export const RoomDO = RoomDOClass;
export const CursorRoomDO = CursorRoomDOClass;
