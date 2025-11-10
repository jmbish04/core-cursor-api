import { DurableObject } from "@cloudflare/workers-types";

export interface Env {
    ASSETS: { fetch: (req: Request) => Response };
    DB: D1Database;
    AI: any;
    ROOM_DO: DurableObjectNamespace<DurableObject>;
    CURSOR_ROOM_DO: DurableObjectNamespace<DurableObject>;
    [key: string]: any;
}
