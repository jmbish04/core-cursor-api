import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

export const TestDefSchema = z.object({
    id: z.string().openapi({ example: 'test_123' }),
    name: z.string().openapi({ example: 'API Liveness' }),
    description: z.string().openapi({ example: 'Checks if the API is responsive.' }),
    category: z.string().optional().openapi({ example: 'core' }),
    severity: z.string().optional().openapi({ example: 'critical' }),
    is_active: z.number().int().default(1),
    error_map: z.string().optional().openapi({ example: '{"timeout": "E_TIMEOUT"}' }),
    created_at: z.string().datetime(),
});

export const TestResultSchema = z.object({
    id: z.string(),
    session_uuid: z.string(),
    test_fk: z.string(),
    started_at: z.string().datetime(),
    finished_at: z.string().datetime().optional(),
    duration_ms: z.number().int().optional(),
    status: z.enum(['pass', 'fail']),
    error_code: z.string().optional(),
    raw: z.string().optional(),
    ai_human_readable_error_description: z.string().optional(),
    ai_prompt_to_fix_error: z.string().optional(),
    created_at: z.string().datetime(),
});

export type TestDefs = z.infer<typeof TestDefSchema>;
export type TestResults = z.infer<typeof TestResultSchema>;
