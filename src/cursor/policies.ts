import { CursorEventSchema } from "../schemas/cursorSchemas";
import { Env } from "../types";

export interface Policy {
    id: string;
    name: string;
    description: string;
    condition: (event: any) => boolean; // A function that returns true if the policy should be triggered
    action: (event: any, env: Env) => Promise<any>; // The action to take when the policy is triggered
}

export const policies: Policy[] = [
    {
        id: 'deprecated-workers-ai',
        name: 'Deprecated Workers AI Usage',
        description: 'Detects usage of deprecated workers-ai imports.',
        condition: (event) => {
            if (event.type === 'code_analysis' && event.payload.code) {
                return event.payload.code.includes('workers-ai') || event.payload.code.includes('workersai-provider');
            }
            return false;
        },
        action: async (event, env) => {
            // In a real implementation, this would generate a more detailed intervention
            // and might use Workers AI to craft a suggestion.
            return {
                decision: 'advise',
                instruction: 'Replace deprecated `workers-ai` import with `env.AI.run` and `wrangler types` for bindings.'
            };
        }
    },
    {
        id: 'openapi-3-0',
        name: 'OpenAPI 3.0.x Detected',
        description: 'Detects if an OpenAPI spec is version 3.0.x and recommends an upgrade.',
        condition: (event) => {
            if (event.type === 'openapi_spec' && event.payload.openapi) {
                return event.payload.openapi.startsWith('3.0.');
            }
            return false;
        },
        action: async (event, env) => {
            return {
                decision: 'warn',
                instruction: 'Upgrade OpenAPI spec to version 3.1.0 and add `operationId` to all paths for better tooling support.'
            };
        }
    },
    {
        id: 'legacy-durable-object-websockets',
        name: 'Legacy DO WebSocket Usage',
        description: 'Detects the use of the legacy `server.accept()` WebSocket API in Durable Objects.',
        condition: (event) => {
            if (event.type === 'code_analysis' && event.payload.code) {
                return event.payload.code.includes('server.accept()');
            }
            return false;
        },
        action: async (event, env) => {
            return {
                decision: 'block',
                instruction: 'Replace legacy `server.accept()` with the hibernatable `this.ctx.acceptWebSocket(server)` API for improved performance and reliability.'
            };
        }
    }
];

export async function checkPolicies(event: any, env: Env) {
    const triggeredPolicies = [];
    for (const policy of policies) {
        if (policy.condition(event)) {
            const intervention = await policy.action(event, env);
            triggeredPolicies.push({
                rule_id: policy.id,
                ...intervention
            });
        }
    }
    return triggeredPolicies;
}
