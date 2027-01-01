"""Exercise the installed commands from outside the source tree."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as tmp:
    def run(*args, code=0):
        result = subprocess.run(args, cwd=tmp, text=True, capture_output=True, timeout=30)
        if result.returncode != code:
            raise RuntimeError(result)
        return result.stdout.strip()

    a = Path(tmp, "a file")
    b = Path(tmp, "b")
    a.write_bytes(b"42,12")
    b.write_bytes(b"42,18")
    assert run("desk-verify", a, b, code=1).startswith("MISMATCH:")
    b.write_bytes(a.read_bytes())
    assert run("desk-verify", a, b).startswith("MATCH:")
    run("desk-verify", a, a, code=2)
    snapshot = root / "fixtures/enterprise-before.json"
    assert json.loads(run("desk-policy", snapshot))["findings"]["storage"]["status"] == "Review"
    policy = Path(tmp, "limits.json")
    policy.write_text('{"storage_free_percent":10}')
    assert json.loads(run("desk-policy", snapshot, "--policy", policy))["findings"]["storage"]["status"] == "OK"
    run("desk-policy", snapshot, "--policy", snapshot, code=2)
    print("Six installed command checks passed")
