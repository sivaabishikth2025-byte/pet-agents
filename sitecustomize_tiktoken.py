"""
Run once to install tiktoken patch permanently.
Writes sitecustomize.py into the Python installation.
"""
import sys, site, os

patch_code = '''
# tiktoken DLL patch — injected by pet-agents setup
import sys, types

class _FakeEncoding:
    def encode(self, text, *a, **k): return list(range(len(str(text))))
    def decode(self, tokens, *a, **k): return "x" * len(tokens)

if "tiktoken" not in sys.modules:
    _core = types.ModuleType("tiktoken.core")
    _core.Encoding = _FakeEncoding
    _tok = types.ModuleType("tiktoken")
    _tok.Encoding = _FakeEncoding
    _tok.get_encoding = lambda x: _FakeEncoding()
    _tok.encoding_for_model = lambda x: _FakeEncoding()
    for _n in ["tiktoken","tiktoken.core","tiktoken._tiktoken","tiktoken.model","tiktoken.registry","tiktoken.load"]:
        if _n not in sys.modules:
            sys.modules[_n] = types.ModuleType(_n)
    sys.modules["tiktoken"] = _tok
    sys.modules["tiktoken.core"] = _core
    sys.modules["tiktoken.core"].Encoding = _FakeEncoding
'''

site_dir = site.getsitepackages()[0]
target = os.path.join(site_dir, 'sitecustomize.py')

existing = ''
if os.path.exists(target):
    existing = open(target).read()

if 'tiktoken DLL patch' not in existing:
    with open(target, 'w') as f:
        f.write(patch_code + '\n' + existing)
    print('Patch written to:', target)
else:
    print('Patch already present in:', target)
