"""
Desktop Pet Agent WebSocket Server
Each message = one task. Runs the agent (Google ADK or AWS Bedrock) and streams updates back.
"""
import asyncio
import json
import os
from dotenv import load_dotenv
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), '..', '.env'))

import websockets
from agent_runner import run_agent

HOST = "localhost"
PORT = 8765


async def handler(websocket):
    print("[ws] client connected")
    async for raw in websocket:
        msg = json.loads(raw)

        # Pet-to-pet chat message (no LLM needed, handled by Electron side)
        # But if backend needs to generate a chat line:
        if msg.get("type") == "chat_request":
            await handle_chat(websocket, msg)
            continue

        task_id = msg["task_id"]
        pet_id  = msg["pet_id"]
        pet_name = msg.get("pet_name", pet_id)
        task    = msg["task"]
        print(f"[task] {pet_name} → {task}")

        async def send_update(text: str):
            await websocket.send(json.dumps({
                "type": "update",
                "task_id": task_id,
                "message": text
            }))

        try:
            result = await run_agent(task, pet_name, send_update)
            await websocket.send(json.dumps({
                "type": "result",
                "task_id": task_id,
                "result": str(result)
            }))
        except Exception as e:
            import traceback
            traceback.print_exc()
            await websocket.send(json.dumps({
                "type": "error",
                "task_id": task_id,
                "message": str(e)
            }))


async def handle_chat(websocket, msg):
    """Generate a short in-character greeting between two pets."""
    from agent_runner import generate_chat_line
    line = await generate_chat_line(msg["from_pet"], msg["to_pet"])
    await websocket.send(json.dumps({
        "type": "chat_reply",
        "request_id": msg["request_id"],
        "line": line
    }))


async def main():
    print(f"[server] ws://{HOST}:{PORT}")
    async with websockets.serve(handler, HOST, PORT, ping_interval=None):
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
