import { Hono } from 'hono';
import { corsMiddleware } from './utils/security';
import { runHealthTests } from './tests/runner';
import { getDb } from './utils/db';

const apiRouter = new Hono();

apiRouter.use('/api/*', corsMiddleware);

apiRouter.get('/api/health', (c) => c.json({ status: 'ok' }));
apiRouter.post('/api/tests/run', async (c) => {
    const requestUrl = new URL(c.req.url);
    const results = await runHealthTests(c.env, requestUrl);
    return c.json(results);
});
apiRouter.get('/api/tests/session/:id', async (c) => {
    const db = getDb(c.env);
    const { id } = c.req.param();
    const results = await db.selectFrom('test_results').selectAll().where('session_uuid', '=', id).execute();
    return c.json(results);
});
apiRouter.get('/api/tests/defs', async (c) => {
    const db = getDb(c.env);
    const defs = await db.selectFrom('test_defs').selectAll().execute();
    return c.json(defs);
});

export default apiRouter;
