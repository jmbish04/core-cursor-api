import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

export const CursorSessionSchema = z.object({
    id: z.string().uuid(),
    user: z.string().optional(),
    project: z.string().optional(),
    started_at: z.string().datetime(),
    last_seen_at: z.string().datetime(),
    status: z.enum(['active', 'idle', 'ended', 'error']).default('active'),
    agent_profile: z.string().optional(), // JSON string
    meta: z.string().optional(), // JSON string
});

export const CursorEventSchema = z.object({
    id: z.string().uuid(),
    session_fk: z.string().uuid(),
    ts: z.string().datetime(),
    type: z.string(),
    level: z.enum(['info', 'warn', 'error', 'debug']).optional(),
    payload: z.string(), // JSON string
    tags: z.string().optional(), // JSON string or CSV
});

export const CursorInterventionSchema = z.object({
    id: z.string().uuid(),
    session_fk: z.string().uuid(),
    rule_id: z.string(),
    fired_at: z.string().datetime(),
    decision: z.enum(['advise', 'warn', 'block', 'auto-fix']),
    ai_reasoning: z.string().optional(),
    instruction: z.string().optional(),
    delivered: z.number().int().default(0),
    result: z.string().optional(), // JSON string
});

export const CursorPolicySchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    is_active: z.number().int().default(1),
    condition: z.string(),
    action: z.enum(['advise', 'warn', 'block', 'auto-fix']),
    ai_prompt: z.string().optional(),
    created_at: z.string().datetime(),
});


export type CursorSessions = z.infer<typeof CursorSessionSchema>;
export type CursorEvents = z.infer<typeof CursorEventSchema>;
export type CursorInterventions = z.infer<typeof CursorInterventionSchema>;
export type CursorPolicies = z.infer<typeof CursorPolicySchema>;
