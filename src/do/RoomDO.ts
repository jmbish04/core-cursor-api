import { Env } from "../types";

export class RoomDO implements DurableObject {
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

    webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
        // Broadcast message to all clients
        const clients = this.state.getWebSockets();
        for (const client of clients) {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        }
    }

    webSocketClose(ws: WebSocket, code: number, reason: string, wasClean: boolean): void | Promise<void> {
        console.log(`WebSocket closed: code=${code}, reason=${reason}, wasClean=${wasClean}`);
    }

    webSocketError(ws: WebSocket, error: any): void | Promise<void> {
        console.error('WebSocket error:', error);
    }
}
