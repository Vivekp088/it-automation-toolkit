"""Read-only endpoint analytics with local, versioned SQLite history."""
import argparse
from collections import Counter
from contextlib import closing
from datetime import datetime, timezone
import hashlib
import html
import json
import math
from pathlib import Path
import re
import sqlite3

ROOT=Path(__file__).resolve().parent
FIELDS=set(["storage_total","storage_free","memory_total","memory_free","cpu_percent","eventlog","spooler","firewall_enabled","defender_enabled","reboot_indicator","system_errors_sample","machine_apps_count","dns_resolved"])
COUNTS={"storage_total","storage_free","memory_total","memory_free","system_errors_sample","machine_apps_count"}
BOOLEANS={"firewall_enabled","defender_enabled","reboot_indicator","dns_resolved"}
SERVICES={"eventlog","spooler"}
STATES={"Running","Stopped","Paused","StartPending","StopPending","ContinuePending","PausePending"}
WINDOWS=SERVICES|{"firewall_enabled","defender_enabled","reboot_indicator","system_errors_sample","machine_apps_count"}
SCHEMA="""
CREATE TABLE IF NOT EXISTS snapshot(id TEXT PRIMARY KEY,device TEXT NOT NULL,utc TEXT NOT NULL,
 platform TEXT NOT NULL,provenance TEXT NOT NULL,digest TEXT NOT NULL,raw TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS finding(snapshot_id TEXT REFERENCES snapshot(id),check_name TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('OK','Review','Unknown','Skipped','Info')),detail TEXT NOT NULL,
 PRIMARY KEY(snapshot_id,check_name));
CREATE INDEX IF NOT EXISTS ix_snapshot_device_time ON snapshot(device,utc);
"""
def load(path):
    with Path(path).open("rb") as f: raw=f.read(65537)
    if len(raw)>65536: raise ValueError("Snapshot exceeds 64 KiB")
    r=json.loads(raw.decode("utf-8-sig"))
    if not isinstance(r,dict) or set(r)!={"schema","snapshot_id","device","captured_at","platform","provenance","metrics"} or type(r["schema"]) is not int or r["schema"]!=2:
        raise ValueError("Unsupported snapshot schema")
    for name,pattern in (("snapshot_id",r"[A-Za-z0-9_-]{1,64}"),("device",r"LAB-[0-9]{1,6}")):
        if not isinstance(r[name],str) or not re.fullmatch(pattern,r[name]): raise ValueError("Invalid identifier")
    if r["platform"] not in ("windows","linux","other") or r["provenance"] not in ("synthetic","native"):
        raise ValueError("Invalid platform or provenance")
    if not isinstance(r["captured_at"],str): raise ValueError("Timestamp required")
    time=datetime.fromisoformat(r["captured_at"].replace("Z","+00:00"))
    if time.tzinfo is None: raise ValueError("Timezone required")
    r["captured_at"]=time.astimezone(timezone.utc).isoformat(timespec="microseconds")
    m=r["metrics"]
    if not isinstance(m,dict) or set(m)!=FIELDS: raise ValueError("Invalid metric fields")
    for k,v in m.items():
        if v is None: continue
        if k in COUNTS and (type(v) is not int or not 0<=v<=2**63-1): raise ValueError("Invalid count")
        if k in BOOLEANS and type(v) is not bool: raise ValueError("Invalid boolean")
        if k in SERVICES and (not isinstance(v,str) or v not in STATES): raise ValueError("Invalid service status")
        if k=="cpu_percent" and (type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<=100): raise ValueError("Invalid CPU sample")
    if m["system_errors_sample"] is not None and m["system_errors_sample"]>200: raise ValueError("Event sample exceeds bound")
    if r["platform"]!="windows" and any(m[k] is not None for k in WINDOWS): raise ValueError("Windows-only metric on unsupported platform")
    canonical=json.dumps(r,sort_keys=True,separators=(",",":"),allow_nan=False)
    return r,hashlib.sha256(canonical.encode()).hexdigest(),canonical

def assess(r):
    m=r["metrics"]; rows=[]
    def add(name,status,detail): rows.append((name,status,detail))
    def capacity(label,total,free,threshold):
        a,b=m[total],m[free]
        if a is None or b is None or a<=0 or b>a:
            add(label,"Unknown","Capacity unavailable or inconsistent");return
        pct=100*b/a
        add(label,"Review" if pct<threshold else "OK",f"{pct:.3f}% available; illustrative threshold {threshold}%")
    capacity("Storage","storage_total","storage_free",15)
    capacity("Memory","memory_total","memory_free",15)
    v=m["cpu_percent"]
    add("CPU sample","Skipped" if r["platform"]!="windows" else "Unknown","No supported sample") if v is None else add("CPU sample","Review" if v>=90 else "OK",f"{v:.1f}% instantaneous; repeat before concluding sustained load")
    for k,label in (("eventlog","EventLog"),("spooler","Spooler")):
        v=m[k]
        add(label,("Skipped" if r["platform"]!="windows" else "Unknown") if v is None else "OK" if v=="Running" else "Review" if v in ("Stopped","Paused") else "Unknown",v or "Not observed")
    for k,label in (("firewall_enabled","Windows firewall profiles"),("defender_enabled","Defender antivirus")):
        v=m[k]
        add(label,("Skipped" if r["platform"]!="windows" else "Unknown") if v is None else "OK" if v else "Review","Reported enabled" if v is True else "Reported not enabled; confirm local policy" if v is False else "Not observed")
    v=m["reboot_indicator"]
    add("Reboot indicators",("Skipped" if r["platform"]!="windows" else "Unknown") if v is None else "Review" if v else "OK","Two selected registry indicators only; not complete update status")
    v=m["system_errors_sample"]
    add("System error sample",("Skipped" if r["platform"]!="windows" else "Unknown") if v is None else "Info","Not observed" if v is None else f"{v} sampled errors in last 24 hours (cap 200); inspect context")
    v=m["machine_apps_count"]
    add("Machine uninstall entries",("Skipped" if r["platform"]!="windows" else "Unknown") if v is None else "Info","Not observed" if v is None else f"{v} registry entries; not unique installed applications")
    v=m["dns_resolved"]
    add("DNS observation","Unknown" if v is None else "OK" if v else "Review","Not requested or unavailable" if v is None else "Operator-selected name resolved" if v else "Name not found; verify intended record")
    return rows

def ingest(source,database):
    r,digest,raw=load(source); rows=assess(r)
    with closing(sqlite3.connect(database)) as db:
        db.execute("PRAGMA foreign_keys=ON")
        db.executescript(SCHEMA)
        with db:
            old=db.execute("SELECT digest FROM snapshot WHERE id=?",(r["snapshot_id"],)).fetchone()
            if old:
                if old[0]!=digest: raise ValueError("Conflicting snapshot ID")
                return {"result":"already present","id":r["snapshot_id"]}
            db.execute("INSERT INTO snapshot VALUES (?,?,?,?,?,?,?)",(r["snapshot_id"],r["device"],r["captured_at"],r["platform"],r["provenance"],digest,raw))
            db.executemany("INSERT INTO finding VALUES (?,?,?,?)",[(r["snapshot_id"],*row) for row in rows])
    return {"result":"inserted","id":r["snapshot_id"],"findings":dict(Counter(x[1] for x in rows))}

def history(database,device,provenance,platform=None):
    if not re.fullmatch(r"LAB-[0-9]{1,6}",device) or provenance not in ("synthetic","native"): raise ValueError("Invalid report scope")
    if platform is not None and platform not in ("windows","linux","other"): raise ValueError("Invalid platform")
    with closing(sqlite3.connect(Path(database).resolve().as_uri()+"?mode=ro",uri=True)) as db:
        db.row_factory=sqlite3.Row
        if db.execute("PRAGMA integrity_check").fetchone()[0]!="ok" or db.execute("PRAGMA foreign_key_check").fetchall(): raise ValueError("History integrity failure")
        records=[]
        platforms=[x[0] for x in db.execute("SELECT DISTINCT platform FROM snapshot WHERE device=? AND provenance=?",(device,provenance))]
        if platform is None and len(platforms)>1: raise ValueError("Alias spans multiple platforms; select --platform explicitly")
        platform=platform or (platforms[0] if platforms else None)
        for row in db.execute("SELECT id,utc,platform FROM snapshot WHERE device=? AND provenance=? AND platform=? ORDER BY utc,id",(device,provenance,platform)):
            r=dict(row);r["findings"]=[dict(x) for x in db.execute("SELECT check_name,status,detail FROM finding WHERE snapshot_id=? ORDER BY check_name",(r["id"],))]
            r["counts"]=dict(Counter(x["status"] for x in r["findings"]))
            records.append(r)
        return records

def render(records,device,provenance):
    def e(v):return html.escape(str(v))
    body=""
    if not records: body="<p>No observations for this device and source.</p>"
    else:
        latest=records[-1]
        cards="".join(f"<article><small>{e(s)}</small><strong>{latest['counts'].get(s,0)}</strong></article>" for s in ("OK","Review","Unknown","Skipped","Info"))
        trend="".join("<tr><td>"+e(r["utc"])+"</td>"+"".join(f"<td>{r['counts'].get(s,0)}</td>" for s in ("OK","Review","Unknown","Skipped","Info"))+"</tr>" for r in records)
        rows="".join(f"<tr><th scope='row'>{e(r['check_name'])}</th><td class='{e(r['status'])}'>{e(r['status'])}</td><td>{e(r['detail'])}</td></tr>" for r in latest["findings"])
        body=f"<div class='cards'>{cards}</div><section><h2>Latest observations</h2><p>{e(latest['utc'])} / {e(latest['platform'])}</p><div class='scroll'><table><thead><tr><th>Check</th><th>State</th><th>Evidence</th></tr></thead><tbody>{rows}</tbody></table></div></section><section><h2>Observation history</h2><div class='scroll'><table><thead><tr><th>UTC time</th><th>OK</th><th>Review</th><th>Unknown</th><th>Skipped</th><th>Info</th></tr></thead><tbody>{trend}</tbody></table></div></section>"
    return """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Endpoint Operations</title><style>body{margin:0;background:#edf3f7;color:#182f43;font:16px/1.55 system-ui}main{max-width:1100px;margin:auto;padding:22px}header{background:#15344d;color:white;padding:26px;border-radius:12px}h1{font-size:clamp(2rem,5vw,3rem);margin:8px 0}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:10px;margin:18px 0}article,section{background:white;border:1px solid #cfdae3;border-radius:10px;padding:16px;margin-bottom:14px}article strong{display:block;font-size:2rem}table{border-collapse:collapse;width:100%;text-align:left}td,th{border-bottom:1px solid #cfdae3;padding:10px;vertical-align:top}thead{background:#e5eef4}.Review{color:#994700;font-weight:bold}.OK{color:#176344;font-weight:bold}.Unknown,.Skipped,.Info{color:#435f78}.scroll{overflow:auto}footer{color:#52687b}small{letter-spacing:.08em;text-transform:uppercase}@media print{body{background:white}header{background:white;color:black;border:1px solid #999}}</style></head><body><main><header><small>Vivek Patel / IT automation</small><h1>Endpoint operations</h1><p>"""+e(device)+" · "+e(provenance)+"</p></header>"+body+"<footer>Illustrative policy; observations are not a security certification or proof of repair. Review the same endpoint and volume before comparison. No system settings were changed.</footer></main></body></html>"

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="action",required=True)
    i=sub.add_parser("ingest");i.add_argument("snapshot");i.add_argument("--database",default="endpoint.sqlite")
    r=sub.add_parser("report");r.add_argument("--database",default="endpoint.sqlite");r.add_argument("--device",default="LAB-1");r.add_argument("--platform",choices=["windows","linux","other"]);r.add_argument("--provenance",choices=["synthetic","native"],default="synthetic");r.add_argument("--output",default="endpoint-report.html")
    a=p.parse_args()
    if a.action=="ingest":print(json.dumps(ingest(a.snapshot,a.database),indent=2))
    else:
        records=history(a.database,a.device,a.provenance,a.platform)
        with Path(a.output).open("x",encoding="utf-8") as f:f.write(render(records,a.device,a.provenance))
        print(f"Created report with {len(records)} observations")
if __name__=="__main__":main()
