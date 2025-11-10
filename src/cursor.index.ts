import { Hono } from 'hono';
import cursorApi from './cursor/router';
import { Env } from './types';

const cursorApp = new Hono<{ Bindings: Env }>();

cursorApp.route('/', cursorApi);

cursorApp.get('/cursor/ws', async (c) => {
    const { sessionId } = c.req.query();
    if (!sessionId) {
        return new Response('Missing sessionId', { status: 400 });
    }
    const room = c.env.CURSOR_ROOM_DO.get(c.env.CURSOR_ROOM_DO.idFromString(sessionId));
    return room.fetch(c.req.raw);
});

export default cursorApp;
