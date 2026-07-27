from pathlib import Path
import sys
import importlib

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "hospital_management"))
mod = importlib.import_module("app.main")
app = getattr(mod, "app")

print('Registered routes:')
for r in app.routes:
    rtype = type(r).__name__
    path = getattr(r, 'path', getattr(r, 'mount_path', str(r)))
    methods = ''
    if hasattr(r, 'methods') and r.methods:
        methods = ','.join(sorted(r.methods))
    print(f"{path}  [{methods}] ({rtype})")
