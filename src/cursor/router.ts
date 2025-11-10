import { Hono } from 'hono';
import {
    startCursorSession,
    heartbeatCursorSession,
    recordCursorEvent,
    acknowledgeIntervention,
    getCursorSessions,
    getCursorSession
} from './controllers';
import { corsMiddleware } from '../utils/security';

const cursorApi = new Hono();

cursorApi.use('/api/cursor/*', corsMiddleware);

cursorApi.post('/api/cursor/session/start', startCursorSession);
cursorApi.post('/api/cursor/session/heartbeat', heartbeatCursorSession);
cursorApi.post('/api/cursor/event', recordCursorEvent);
cursorApi.post('/api/cursor/intervention/ack', acknowledgeIntervention);
cursorApi.get('/api/cursor/sessions', getCursorSessions);
cursorApi.get('/api/cursor/session/:id', getCursorSession);

export default cursorApi;
