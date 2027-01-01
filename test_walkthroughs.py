import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory


class Walkthroughs(unittest.TestCase):
    def run_example(self, script):
        with TemporaryDirectory() as cwd:
            result = subprocess.run(
                [sys.executable, Path(__file__).with_name(script)], cwd=cwd,
                capture_output=True, check=True, text=True, timeout=30,
            )
            return result.stdout.strip()

    def test_restore(self):
        self.assertEqual(self.run_example("restore_demo.py"), """Expected 18, restored 12
MISMATCH: investigate backup
Expected 18, restored 18
MATCH: content and size""")

    def test_spooler(self):
        self.assertEqual(self.run_example("spooler_demo.py"), """before: Review (Stopped)
missing: Unknown (Not observed)
after: OK (Running)""")
