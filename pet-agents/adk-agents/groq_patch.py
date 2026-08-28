"""
Strip Groq-unsupported fields from LiteLLM outbound messages.
Fixes multi-turn failures when reasoning models (e.g. qwen3.6) echo
reasoning_content back in conversation history.
Import before any litellm/google.adk usage.
"""
import copy

GROQ_STRIP_KEYS = frozenset({
    "reasoning_content",
    "reasoning",
    "provider_specific_fields",
    "thinking_blocks",
    "thinking",
    "thought_signature",
})


def _sanitize_message(msg) -> dict:
    if isinstance(msg, dict):
        m = dict(msg)
    elif hasattr(msg, "model_dump"):
        m = msg.model_dump()
    else:
        m = dict(msg)

    if m.get("role") != "assistant":
        return m

    for key in GROQ_STRIP_KEYS:
        m.pop(key, None)

    tool_calls = m.get("tool_calls")
    if tool_calls:
        cleaned_calls = []
        for call in tool_calls:
            if isinstance(call, dict):
                c = copy.deepcopy(call)
                c.pop("provider_specific_fields", None)
                fn = c.get("function")
                if isinstance(fn, dict):
                    fn.pop("provider_specific_fields", None)
                cleaned_calls.append(c)
            else:
                cleaned_calls.append(call)
        m["tool_calls"] = cleaned_calls

    return m


def _patch_groq_transform() -> None:
    try:
        from litellm.llms.groq.chat.transformation import GroqChatConfig
    except ImportError:
        return

    if getattr(GroqChatConfig, "_pet_agents_patched", False):
        return

    original = GroqChatConfig._transform_messages

    def patched(self, messages, model, is_async=False):
        sanitized = [_sanitize_message(m) for m in messages]
        return original(self, sanitized, model, is_async=is_async)

    GroqChatConfig._transform_messages = patched
    GroqChatConfig._pet_agents_patched = True


_patch_groq_transform()
