"""Reproduce a stale restore without touching an existing backup."""
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory


def main():
    verifier = Path(__file__).with_name("verify_backup.py")
    with TemporaryDirectory() as directory:
        source = Path(directory) / "orders.csv"
        restored = Path(directory) / "restored.csv"
        source.write_bytes(b"id,qty\n42,18\n")
        for quantity in (12, 18):
            restored.write_bytes(f"id,qty\n42,{quantity}\n".encode())
            print(f"Expected 18, restored {quantity}", flush=True)
            result = subprocess.run([sys.executable, verifier, source, restored])
            if result.returncode != (1 if quantity == 12 else 0):
                raise SystemExit("Unexpected verification result")


if __name__ == "__main__":
    main()
