import { Kysely } from 'kysely';
import { D1Dialect } from 'kysely-d1';
import { drizzle } from 'drizzle-orm/d1';
import { TestDefs, TestResults } from '../schemas/apiSchemas';
import { CursorSessions, CursorEvents, CursorInterventions, CursorPolicies } from '../schemas/cursorSchemas';

// D1 Database Schema - as understood by Kysely
export interface Database {
    test_defs: TestDefs;
    test_results: TestResults;
    cursor_sessions: CursorSessions;
    cursor_events: CursorEvents;
    cursor_interventions: CursorInterventions;
    cursor_policies: CursorPolicies;
}

export const getDb = (d1: D1Database) => {
    return new Kysely<Database>({
        dialect: new D1Dialect({ database: d1 }),
    });
};

export const getDrizzleDb = (d1: D1Database) => {
    return drizzle(d1);
};
