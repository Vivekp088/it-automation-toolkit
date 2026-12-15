import json,tempfile,unittest
from pathlib import Path
from enterprise import ROOT,ingest,history

class ScopedHistory(unittest.TestCase):
    def test_platform_collision(self):
        original=json.loads((ROOT/"fixtures/enterprise-before.json").read_text())
        other=json.loads((ROOT/"fixtures/enterprise-missing.json").read_text())
        other.update(device=original["device"],provenance=original["provenance"],platform="linux",snapshot_id="linux-test")
        for key in ("eventlog","spooler","firewall_enabled","defender_enabled","reboot_indicator","system_errors_sample","machine_apps_count"):
            other["metrics"][key]=None
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/"history.sqlite";path=Path(tmp)/"linux.json";path.write_text(json.dumps(other),encoding="utf-8")
            ingest(ROOT/"fixtures/enterprise-before.json",db);ingest(path,db)
            with self.assertRaisesRegex(ValueError,"multiple platforms"):history(db,original["device"],original["provenance"])
            self.assertEqual([r["platform"] for r in history(db,original["device"],original["provenance"],"windows")],["windows"])
            self.assertEqual([r["platform"] for r in history(db,original["device"],original["provenance"],"linux")],["linux"])
