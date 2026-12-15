"""Import bounded schema-2 JSONL into a new SQLite history; never overwrite."""
import argparse,json,shutil,tempfile
from pathlib import Path
from enterprise import ingest

def import_fleet(source,database):
    source,database=Path(source),Path(database)
    with source.open("rb") as f: raw=f.read(2*1024*1024+1)
    if len(raw)>2*1024*1024: raise ValueError("Fleet input exceeds 2 MiB")
    lines=[line for line in raw.splitlines() if line.strip()]
    if not 1<=len(lines)<=1000: raise ValueError("Expected 1–1000 snapshots")
    if database.exists(): raise FileExistsError(database)
    with tempfile.TemporaryDirectory() as folder:
        folder=Path(folder);temp=folder/"history.sqlite";single=folder/"snapshot.json"
        for line in lines:
            single.write_bytes(line)
            result=ingest(single,temp)
            if result["result"]!="inserted": raise ValueError("Duplicate snapshot ID")
        # Copy only a successfully validated complete history.
        with database.open("xb") as target:
            try:
                with temp.open("rb") as src: shutil.copyfileobj(src,target)
            except BaseException:
                target.close();database.unlink();raise
    return len(lines)

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source");p.add_argument("--database",required=True);a=p.parse_args();print(f"Imported {import_fleet(a.source,a.database)} observations")
if __name__=="__main__":main()
