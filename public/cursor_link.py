import os
import websocket
import json
import time

try:
    import thread
except ImportError:
    import _thread as thread

def on_message(ws, message):
    print(f"Received message: {message}")
    # Here you would add logic to interact with the local Cursor IDE
    # based on the message from the server.

def on_error(ws, error):
    print(f"Error: {error}")

def on_close(ws):
    print("### closed ###")

def on_open(ws):
    def run(*args):
        while True:
            time.sleep(1)
            # Send a heartbeat or other telemetry data
            ws.send(json.dumps({"type": "heartbeat", "payload": "alive"}))
    thread.start_new_thread(run, ())

if __name__ == "__main__":
    websocket.enableTrace(True)
    worker_url = os.environ.get("WORKER_URL", "wss://your-worker-url.com")
    api_key = os.environ.get("WORKER_API_KEY", "your-api-key")
    session_id = "some-session-id" # This should be dynamically generated

    ws = websocket.WebSocketApp(f"{worker_url}/cursor/ws?sessionId={session_id}",
                              header={"Authorization": f"Bearer {api_key}"},
                              on_message = on_message,
                              on_error = on_error,
                              on_close = on_close)
    ws.on_open = on_open
    ws.run_forever()
