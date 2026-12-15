"""Compare two operator-selected regular files without modifying either."""
import argparse
import hashlib
from pathlib import Path

def fingerprint(path):
    p=Path(path)
    if p.is_symlink() or not p.is_file(): raise ValueError("Select a regular non-symlink file")
    h=hashlib.sha256()
    with p.open("rb") as f:
        import os
        before=os.fstat(f.fileno())
        for block in iter(lambda:f.read(1024*1024),b""):h.update(block)
        after=os.fstat(f.fileno())
    if (before.st_size,before.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):raise ValueError("File changed during read")
    return before.st_size,h.hexdigest()

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("reference");p.add_argument("restored");a=p.parse_args()
    if Path(a.reference).samefile(a.restored):p.error("Select independent files")
    same=fingerprint(a.reference)==fingerprint(a.restored)
    print("MATCH: content and size" if same else "MISMATCH: investigate backup")
    raise SystemExit(0 if same else 1)
if __name__=="__main__":main()
