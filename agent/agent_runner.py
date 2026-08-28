"""
Agent runner using REAL Google ADK (google-adk package).
Falls back to AWS Bedrock (Claude) if backend=aws.

Google ADK: from google.adk.agents.llm_agent import Agent
  - tools are plain Python functions with docstrings
  - agent.run_async() drives the ReAct loop automatically
"""
import os
import asyncio
from dotenv import load_dotenv
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), '..', '.env'))

BACKEND = os.getenv("PET_AGENT_BACKEND", "google")


# ─── Google ADK ───────────────────────────────────────────────────────────────

async def run_agent(task: str, pet_name: str, on_update=None) -> str:
    if BACKEND == "aws":
        return await _run_aws_agent(task, pet_name, on_update)
    return await _run_google_adk_agent(task, pet_name, on_update)


async def _run_google_adk_agent(task: str, pet_name: str, on_update=None) -> str:
    """Use real Google ADK Agent with tool use."""
    from google.adk.agents.llm_agent import Agent
    from google.adk.runners import Runner
    from google.adk.sessions import InMemorySessionService
    from google.genai import types as genai_types
    import tools as t

    # Build agent with all desktop tools as plain functions
    agent = Agent(
        model=os.getenv("GOOGLE_MODEL_ID", "gemini-2.0-flash-exp"),
        name=f"pet_{pet_name}",
        description=f"Desktop pet agent named {pet_name}. Has full access to the user's computer.",
        instruction=(
            f"You are {pet_name}, a helpful desktop pet agent. "
            "You have full access to the user's computer: files, shell, browser, screen. "
            "Use tools to complete tasks fully and autonomously. "
            "After each tool call, briefly describe what you did (1 sentence)."
        ),
        tools=[
            t.run_shell,
            t.read_file,
            t.write_file,
            t.list_directory,
            t.open_url,
            t.browse_web,
            t.take_screenshot,
            t.click_at,
            t.type_text,
            t.press_key,
            t.search_files,
            t.get_clipboard,
            t.set_clipboard,
            t.get_running_processes,
            t.kill_process,
            t.move_file,
            t.delete_file,
            t.create_directory,
            t.get_screen_size,
            t.notify_user,
            t.spawn_sub_agents,
        ]
    )

    session_service = InMemorySessionService()
    runner = Runner(agent=agent, app_name="desktop_pets", session_service=session_service)

    session = await session_service.create_session(
        app_name="desktop_pets",
        user_id=pet_name,
        session_id=f"{pet_name}_session"
    )

    user_msg = genai_types.Content(
        role="user",
        parts=[genai_types.Part(text=task)]
    )

    final_text = ""
    async for event in runner.run_async(
        user_id=pet_name,
        session_id=session.id,
        new_message=user_msg
    ):
        # Stream tool calls and responses as updates
        if event.get_function_calls():
            for fc in event.get_function_calls():
                if on_update:
                    args_preview = str(dict(fc.args))[:100]
                    await on_update(f"🔧 {fc.name}({args_preview})")

        if event.is_final_response() and event.content:
            for part in event.content.parts:
                if hasattr(part, 'text') and part.text:
                    final_text += part.text

    return final_text.strip() or "Task complete."


async def generate_chat_line(from_pet: str, to_pet: str) -> str:
    """Generate a short playful greeting between two pets crossing paths."""
    from google.adk.agents.llm_agent import Agent
    from google.adk.runners import Runner
    from google.adk.sessions import InMemorySessionService
    from google.genai import types as genai_types

    agent = Agent(
        model=os.getenv("GOOGLE_MODEL_ID", "gemini-2.0-flash-exp"),
        name="chat_agent",
        description="Generates one-line pet greetings",
        instruction="You generate very short (max 8 words) playful greetings between emoji desktop pets.",
        tools=[]
    )

    session_service = InMemorySessionService()
    runner = Runner(agent=agent, app_name="desktop_pets", session_service=session_service)
    session = await session_service.create_session(
        app_name="desktop_pets", user_id="chat", session_id=f"chat_{from_pet}_{to_pet}"
    )

    msg = genai_types.Content(
        role="user",
        parts=[genai_types.Part(text=(
            f"Pet '{from_pet}' just bumped into pet '{to_pet}' on the desktop. "
            f"Give ONE short playful thing {from_pet} says (max 8 words, no quotes)."
        ))]
    )

    reply = ""
    async for event in runner.run_async(
        user_id="chat", session_id=session.id, new_message=msg
    ):
        if event.is_final_response() and event.content:
            for part in event.content.parts:
                if hasattr(part, 'text') and part.text:
                    reply += part.text
    return reply.strip() or "Hey! Busy saving the day!"


# ─── AWS Bedrock fallback ─────────────────────────────────────────────────────

async def _run_aws_agent(task: str, pet_name: str, on_update=None) -> str:
    import boto3
    import json
    import tools as t
    from tools import BEDROCK_TOOL_SPECS, execute_tool

    client = boto3.client("bedrock-runtime", region_name=os.getenv("AWS_REGION", "us-east-1"))
    model_id = os.getenv("AWS_MODEL_ID", "anthropic.claude-3-5-sonnet-20241022-v2:0")

    messages = [{"role": "user", "content": [{"text": task}]}]
    system = [{"text": f"You are {pet_name}, a desktop pet agent with full access to the user's computer. Complete tasks thoroughly."}]

    for _ in range(25):
        resp = await asyncio.get_event_loop().run_in_executor(None, lambda: client.converse(
            modelId=model_id,
            system=system,
            messages=messages,
            toolConfig={"tools": BEDROCK_TOOL_SPECS}
        ))
        output_msg = resp["output"]["message"]
        messages.append(output_msg)

        if resp["stopReason"] == "end_turn":
            for block in output_msg["content"]:
                if "text" in block:
                    return block["text"]
            return "Done."

        if resp["stopReason"] == "tool_use":
            tool_results = []
            for block in output_msg["content"]:
                if "toolUse" not in block:
                    continue
                name = block["toolUse"]["name"]
                args = block["toolUse"]["input"]
                use_id = block["toolUse"]["toolUseId"]
                if on_update:
                    await on_update(f"🔧 {name}({str(args)[:80]})")
                result = await execute_tool(name, args)
                tool_results.append({"toolResult": {
                    "toolUseId": use_id,
                    "content": [{"text": str(result)}]
                }})
            messages.append({"role": "user", "content": tool_results})

    return "Max steps reached."
