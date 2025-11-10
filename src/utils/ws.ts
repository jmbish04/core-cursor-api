export function broadcast(room: any, message: any, exclude: WebSocket[] = []) {
    for (const ws of room.getWebSockets()) {
        if (!exclude.includes(ws)) {
            ws.send(JSON.stringify(message));
        }
    }
}

export function frameMessage(type: string, payload: any, metadata: any = {}) {
    return JSON.stringify({
        type,
        payload,
        metadata,
        timestamp: new Date().toISOString()
    });
}
