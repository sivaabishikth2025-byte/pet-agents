"""
Patches tiktoken before litellm loads it.
Required on machines where _tiktoken.pyd is blocked by App Control policy.
Import this FIRST before any litellm/google.adk imports.
"""
import sys
import types


class _FakeEncoding:
    def encode(self, text, *a, **k):
        return list(range(len(str(text))))

    def decode(self, tokens, *a, **k):
        return "x" * len(tokens)


def _patch():
    if "tiktoken" in sys.modules:
        return  # already loaded (real or patched)

    core_mod = types.ModuleType("tiktoken.core")
    core_mod.Encoding = _FakeEncoding

    tok_mod = types.ModuleType("tiktoken")
    tok_mod.Encoding = _FakeEncoding
    tok_mod.get_encoding = lambda x: _FakeEncoding()
    tok_mod.encoding_for_model = lambda x: _FakeEncoding()

    for name in [
        "tiktoken", "tiktoken.core", "tiktoken._tiktoken",
        "tiktoken.model", "tiktoken.registry", "tiktoken.load",
    ]:
        if name not in sys.modules:
            sys.modules[name] = types.ModuleType(name)

    sys.modules["tiktoken"] = tok_mod
    sys.modules["tiktoken.core"] = core_mod
    sys.modules["tiktoken.core"].Encoding = _FakeEncoding


_patch()
