"""Build both distributions from the toolkit sources into an empty directory."""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def build(out):
    out = out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        raise SystemExit("Select an empty output directory")
    with tempfile.TemporaryDirectory() as directory:
        stage = Path(directory)
        package = stage / "desk_checks"
        package.mkdir()
        for filename in ("README.md", "pyproject.toml"):
            shutil.copyfile(HERE / filename, stage / filename)
        (package / "__init__.py").write_text("", encoding="utf-8")
        for name in ("enterprise.py", "verify_backup.py", "diagnostic_policy.py"):
            source = (ROOT / name).read_text(encoding="utf-8")
            if name == "diagnostic_policy.py":
                source = source.replace("from enterprise import load", "from .enterprise import load")
            (package / name).write_text(source, encoding="utf-8")
        subprocess.run([sys.executable, "-m", "pip", "wheel", "--no-deps",
                        "--no-build-isolation", "-w", str(out), "."], cwd=stage, check=True)
    with zipfile.ZipFile(out / "DeskChecks-2.2.0.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(ROOT / "Support.psm1", "DeskChecks/DeskChecks.psm1")
        archive.write(HERE / "DeskChecks.psd1", "DeskChecks/DeskChecks.psd1")
        archive.write(HERE / "README.md", "DeskChecks/README.md")
    sums = [f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}" for p in sorted(out.iterdir())]
    (out / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="ascii")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    build(parser.parse_args().output)
