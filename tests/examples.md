# API and WebSocket Usage Examples

## REST API

### Run Health Tests
```bash
curl -X POST https://your-worker-url.com/api/tests/run
```

### Get Session Details
```bash
curl https://your-worker-url.com/api/cursor/session/some-session-id
```

## WebSocket

### General Purpose WebSocket Client
```javascript
const ws = new WebSocket('wss://your-worker-url.com/ws?room=my-room');

ws.onopen = () => {
    ws.send('Hello, world!');
};

ws.onmessage = (event) => {
    console.log('Received:', event.data);
};
```

### Cursor Client (Node.js)
```javascript
import WebSocket from "ws";
const WS_URL = process.env.WS_URL; // wss://your-worker-url.com/cursor/ws?sessionId=...
const ws = new WebSocket(WS_URL);
ws.on("open", () => ws.send(JSON.stringify({ type:"hello", meta:{ version:"1.0.0" } })));
ws.on("message", (d) => {
    const msg = JSON.parse(String(d));
    if (msg.type === "intervention") {
        console.log("INTERVENTION:", msg.instruction);
        // TODO: Apply instruction to Cursor via local API/extension
    }
});
```
