import json,shutil,subprocess,tempfile,unittest
from pathlib import Path
from enterprise import ROOT,history
from import_fleet import import_fleet
@unittest.skipUnless(shutil.which("node"),"Node required")
class FleetLibrary(unittest.TestCase):
    def test_fleet(self):
        script="const p=require('./site/samples.js'),e=require('./site/engine.js');for(const name of p.names){const [b,a]=p.pair(name);e.parse(p.get(name+'-before'));e.parse(p.get(name+'-after'));if(e.compare(a,b).length!==11)throw Error(name)};process.stdout.write(p.get('fleet'))"
        text=subprocess.check_output(["node","-e",script],cwd=ROOT,encoding="utf-8")
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"fleet.jsonl";p.write_text(text,encoding="utf-8");db=Path(d)/"history.sqlite"
            self.assertEqual(import_fleet(p,db),1000)
            self.assertEqual(len(history(db,"LAB-1001","synthetic","windows")),10)
            with self.assertRaises(FileExistsError):import_fleet(p,db)
            p.write_text(text.splitlines()[0]+"\n{}\n",encoding="utf-8")
            bad=Path(d)/"bad.sqlite"
            with self.assertRaises(ValueError):import_fleet(p,bad)
            self.assertFalse(bad.exists())
