import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from enterprise import ROOT,load,assess,ingest,history,render
from verify_backup import fingerprint

class EnterpriseTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.dir=Path(self.tmp.name);self.db=self.dir/"endpoint.sqlite"
        self.before=ROOT/"fixtures/enterprise-before.json"
        self.after=ROOT/"fixtures/enterprise-after.json"
    def edit(self,change):
        r=json.loads(self.before.read_text());change(r)
        p=self.dir/"edited.json";p.write_text(json.dumps(r));return p
    def test_before_after(self):
        ingest(self.before,self.db);ingest(self.after,self.db)
        rows=history(self.db,"LAB-1","synthetic")
        self.assertEqual(len(rows),2)
        self.assertGreater(rows[0]["counts"]["Review"],rows[1]["counts"].get("Review",0))
        self.assertEqual(rows[0]["counts"]["Review"],5)
        self.assertEqual(rows[1]["counts"].get("Review",0),0)
        self.assertEqual(history(self.db,"LAB-1","native"),[])
        self.assertIn("Endpoint operations",render(rows,"LAB-1","synthetic"))
    def test_missing(self):
        r,_,_=load(ROOT/"fixtures/enterprise-missing.json")
        self.assertTrue(all(x[1]=="Unknown" for x in assess(r)))
    def test_threshold(self):
        r,_,_=load(self.edit(lambda x:x["metrics"].update(storage_free=14999)))
        self.assertEqual(assess(r)[0][1],"Review")
        r,_,_=load(self.edit(lambda x:x["metrics"].update(storage_free=15000)))
        self.assertEqual(assess(r)[0][1],"OK")
    def test_invalid(self):
        for update in (lambda x:x["metrics"].update(cpu_percent=101),lambda x:x["metrics"].update(storage_total=True),lambda x:x.update(device="real-name"),lambda x:x.update(captured_at="2026-01-01T00:00:00"),lambda x:x.update(platform="linux")):
            with self.assertRaises(ValueError):load(self.edit(update))
    def test_idempotent_and_conflict(self):
        ingest(self.before,self.db)
        self.assertEqual(ingest(self.before,self.db)["result"],"already present")
        with self.assertRaisesRegex(ValueError,"Conflicting"):ingest(self.edit(lambda x:x["metrics"].update(storage_free=10)),self.db)
        self.assertEqual(len(history(self.db,"LAB-1","synthetic")),1)
    def test_sql(self):
        ingest(self.before,self.db);ingest(self.after,self.db)
        with closing(sqlite3.connect(self.db)) as db:
            for s in (ROOT/"sql/history.sql").read_text().split(";"):
                if s.strip():db.execute(s).fetchall()
    def test_html_escaping(self):
        ingest(self.before,self.db);r=history(self.db,"LAB-1","synthetic")
        r[0]["findings"][0]["detail"]="<script>bad</script>"
        self.assertIn("&lt;script&gt;",render(r,"LAB-1","synthetic"))
        self.assertNotIn("<script>",render(r,"LAB-1","synthetic"))
    def test_backup(self):
        a=self.dir/"source";b=self.dir/"restored"
        a.write_bytes(b"test evidence");b.write_bytes(a.read_bytes())
        self.assertEqual(fingerprint(a),fingerprint(b))
        b.write_bytes(b"test failure!")
        self.assertNotEqual(fingerprint(a),fingerprint(b))
