import { Env } from "../types";
import { checkPolicies } from "../cursor/policies";
import { getDb } from "../utils/db";

export class CursorRoomDO implements DurableObject {
    constructor(private readonly state: DurableObjectState, private readonly env: Env) {}

    async fetch(request: Request) {
        const upgradeHeader = request.headers.get('Upgrade');
        if (upgradeHeader !== 'websocket') {
            return new Response('Expected WebSocket upgrade', { status: 426 });
        }

        const [client, server] = Object.values(new WebSocketPair());
        await this.handleSession(server);

        return new Response(null, {
            status: 101,
            webSocket: client,
        });
    }

    async handleSession(server: WebSocket) {
        this.state.acceptWebSocket(server);
    }

    async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
        try {
            const event = JSON.parse(message.toString());
            const db = getDb(this.env.DB);

            // 1. Log the event to D1
            const newEvent = {
                id: crypto.randomUUID(),
                session_fk: this.state.id.toString(),
                ts: new Date().toISOString(),
                ...event
            };
            await db.insertInto('cursor_events').values(newEvent).execute();

            // 2. Check policies
            const interventions = await checkPolicies(newEvent, this.env);

            // 3. If any policies are triggered, save and broadcast the interventions
            if (interventions.length > 0) {
                const interventionsToSave = interventions.map(intervention => ({
                    id: crypto.randomUUID(),
                    session_fk: this.state.id.toString(),
                    rule_id: intervention.rule_id,
                    fired_at: new Date().toISOString(),
                    decision: intervention.decision,
                    instruction: intervention.instruction,
                }));
                await db.insertInto('cursor_interventions').values(interventionsToSave).execute();

                this.broadcast({ type: 'interventions', payload: interventionsToSave });
            }

            // 4. Handle commands from the session.html terminal
            if (event.type === 'command') {
                // In a real implementation, you would have a command dispatcher
                // For now, we'll just echo the command back with a confirmation
                this.broadcast({ type: 'log', payload: `Command received: ${event.payload}` });
            }

        } catch (error) {
            console.error('Error processing WebSocket message:', error);
            ws.send(JSON.stringify({ type: 'error', payload: 'Error processing message' }));
        }
    }

    webSocketClose(ws: WebSocket, code: number, reason: string, wasClean: boolean): void | Promise<void> {
        console.log(`WebSocket closed: code=${code}, reason=${reason}, wasClean=${wasClean}`);
    }

    webSocketError(ws: WebSocket, error: any): void | Promise<void> {
        console.error('WebSocket error:', error);
    }

    async alarm() {
        console.log('Alarm triggered in CursorRoomDO');
    }

    broadcast(message: any) {
        for (const ws of this.state.getWebSockets()) {
            ws.send(JSON.stringify(message));
        }
    }
}
