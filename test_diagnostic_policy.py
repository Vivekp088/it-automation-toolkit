import unittest
from diagnostic_policy import evaluate, validate_policy


class PolicyTests(unittest.TestCase):
    def snapshot(self):
        return {"snapshot_id": "test", "platform": "windows", "provenance": "synthetic",
                "metrics": {"storage_total": 100, "storage_free": 15,
                            "memory_total": 100, "memory_free": 20, "cpu_percent": 90}}

    def test_boundaries(self):
        result = evaluate(self.snapshot(), {})["findings"]
        self.assertEqual(result["storage"]["status"], "OK")
        self.assertEqual(result["cpu"]["status"], "Review")

    def test_override(self):
        result = evaluate(self.snapshot(), {"storage_free_percent": 20})["findings"]
        self.assertEqual(result["storage"]["status"], "Review")
        self.assertEqual(result["memory"]["status"], "OK")

    def test_missing_and_inconsistent(self):
        snapshot = self.snapshot()
        snapshot["metrics"].update(storage_total=0, memory_free=101, cpu_percent=None)
        result = evaluate(snapshot, {})["findings"]
        self.assertTrue(all(row["status"] == "Unknown" for row in result.values()))
        snapshot["platform"] = "linux"
        self.assertEqual(evaluate(snapshot, {})["findings"]["cpu"]["status"], "Skipped")

    def test_invalid_policy(self):
        for policy in ([], {"unknown": 1}, {"cpu_review_percent": True},
                       {"cpu_review_percent": float("nan")}, {"cpu_review_percent": 0},
                       {"cpu_review_percent": 101}):
            with self.subTest(policy=policy), self.assertRaises(ValueError):
                validate_policy(policy)
