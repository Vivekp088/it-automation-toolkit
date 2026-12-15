"""Evaluate existing validated endpoint snapshots without modifying history."""
import argparse
import json
import math
from pathlib import Path

from enterprise import load

DEFAULTS = {"storage_free_percent": 15, "memory_free_percent": 15, "cpu_review_percent": 90}


def validate_policy(overrides):
    if not isinstance(overrides, dict) or set(overrides) - DEFAULTS.keys():
        raise ValueError("Unknown policy field")
    policy = DEFAULTS | overrides
    for value in policy.values():
        if type(value) not in (int, float) or not math.isfinite(value) or not 0 < value <= 100:
            raise ValueError("Threshold must be finite and in (0, 100]")
    return policy


def evaluate(snapshot, overrides):
    policy = validate_policy(overrides)
    metrics = snapshot["metrics"]
    findings = {}
    for name in ("storage", "memory"):
        total, free = metrics[name + "_total"], metrics[name + "_free"]
        threshold = policy[name + "_free_percent"]
        percent = None if total is None or free is None or total <= 0 or free > total else 100 * free / total
        findings[name] = {"percent": percent, "threshold": threshold,
                          "status": "Unknown" if percent is None else "Review" if percent < threshold else "OK"}
    cpu = metrics["cpu_percent"]
    threshold = policy["cpu_review_percent"]
    findings["cpu"] = {"percent": cpu, "threshold": threshold,
                       "status": ("Unknown" if snapshot["platform"] == "windows" else "Skipped") if cpu is None else "Review" if cpu >= threshold else "OK"}
    return {"snapshot_id": snapshot["snapshot_id"], "provenance": snapshot["provenance"],
            "policy": policy, "findings": findings}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot")
    parser.add_argument("--policy", type=Path, help="JSON object of threshold overrides")
    args = parser.parse_args()
    try:
        snapshot, _, _ = load(args.snapshot)
        overrides = json.loads(args.policy.read_text(encoding="utf-8")) if args.policy else {}
        print(json.dumps(evaluate(snapshot, overrides), indent=2, allow_nan=False))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
