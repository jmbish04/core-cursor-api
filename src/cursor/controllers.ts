import { getDb } from "../utils/db";
import { Env } from "../types";
import { checkPolicies } from "./policies";

export async function startCursorSession(c) {
    const db = getDb(c.env.DB);
    const { sessionId, project, agentProfile } = await c.req.json();
    const newSession = {
        id: sessionId,
        project,
        agent_profile: JSON.stringify(agentProfile),
        started_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString(),
        status: 'active',
    };
    await db.insertInto('cursor_sessions').values(newSession).execute();
    return c.json({ sessionId: newSession.id });
}

export async function heartbeatCursorSession(c) {
    const db = getDb(c.env.DB);
    const { sessionId, meta } = await c.req.json();
    await db.updateTable('cursor_sessions')
        .set({ last_seen_at: new Date().toISOString(), meta: JSON.stringify(meta) })
        .where('id', '=', sessionId)
        .execute();
    return c.json({ status: 'ok' });
}

export async function recordCursorEvent(c) {
    const db = getDb(c.env.DB);
    const { sessionId, type, level, payload } = await c.req.json();
    const newEvent = {
        id: crypto.randomUUID(),
        session_fk: sessionId,
        ts: new Date().toISOString(),
        type,
        level,
        payload: JSON.stringify(payload)
    };
    await db.insertInto('cursor_events').values(newEvent).execute();

    // Check policies and trigger interventions if necessary
    const interventions = await checkPolicies(newEvent, c.env);
    if (interventions.length > 0) {
        // In a real implementation, we would send these interventions to the client
        // via WebSocket. For now, we'll just log them.
        console.log(`Triggered ${interventions.length} interventions for session ${sessionId}`);
    }

    return c.json({ eventId: newEvent.id });
}

export async function acknowledgeIntervention(c) {
    const db = getDb(c.env.DB);
    const { interventionId, status, result } = await c.req.json();
    await db.updateTable('cursor_interventions')
        .set({ delivered: 1, result: JSON.stringify(result) })
        .where('id', '=', interventionId)
        .execute();
    return c.json({ status: 'ok' });
}

export async function getCursorSessions(c) {
    const db = getDb(c.env.DB);
    const sessions = await db.selectFrom('cursor_sessions').selectAll().execute();
    return c.json(sessions);
}

export async function getCursorSession(c) {
    const db = getDb(c.env.DB);
    const { id } = c.req.param();
    const session = await db.selectFrom('cursor_sessions').selectAll().where('id', '=', id).executeTakeFirst();
    if (!session) {
        return c.json({ error: 'Session not found' }, 404);
    }
    // Also fetch recent events for the session
    const events = await db.selectFrom('cursor_events')
        .selectAll()
        .where('session_fk', '=', id)
        .orderBy('ts', 'desc')
        .limit(50)
        .execute();

    return c.json({ ...session, events });
}
