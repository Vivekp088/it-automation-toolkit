"""Cross-check the browser's state policy against Python on representative snapshots."""
import json,shutil,subprocess,tempfile,unittest
from pathlib import Path
from enterprise import ROOT,load,assess
@unittest.skipUnless(shutil.which("node"),"Node required")
class WebParity(unittest.TestCase):
    def test_policy(self):
        fixtures=[json.loads((ROOT/"fixtures"/f"enterprise-{x}.json").read_text()) for x in ("before","after","missing")]
        cases=fixtures.copy()
        for key,value in [("storage_free",14999),("storage_free",15000),("storage_total",0),("memory_free",16001),("cpu_percent",90),("spooler","StartPending"),("firewall_enabled",False),("dns_resolved",False)]:
            r=json.loads(json.dumps(fixtures[0]));r["metrics"][key]=value;cases.append(r)
        r=json.loads(json.dumps(fixtures[2]));r["platform"]="linux";cases.append(r)
        script="const e=require('./site/engine.js'); const fs=require('node:fs'); const x=JSON.parse(fs.readFileSync(0,'utf8')); console.log(JSON.stringify({samples:['before','after','missing'].map(e.sample),states:x.map(r=>e.assess(r).map(x=>[x.name,x.status]))}))"
        result=json.loads(subprocess.check_output(["node","-e",script],cwd=ROOT,input=json.dumps(cases),text=True))
        self.assertEqual(result["samples"],fixtures)
        for i,(r,actual) in enumerate(zip(cases,result["states"])):
            with self.subTest(case=i):
                with tempfile.TemporaryDirectory() as d:
                    p=Path(d)/"s.json";p.write_text(json.dumps(r),encoding="utf-8")
                    snapshot,_,_=load(p)
                    self.assertEqual(actual,[[n,s] for n,s,_ in assess(snapshot)])
        self.assertEqual(len(result["states"]),len(cases))
