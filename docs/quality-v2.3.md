# Endpoint diagnostic policy — v2.3 increment

I separated configurable capacity and CPU review thresholds from the existing stored findings so a technician can evaluate a validated schema-2 snapshot without rewriting its history.

Run from the repository root:

    python diagnostic_policy.py fixtures/enterprise-before.json
    python -m unittest -v test_diagnostic_policy

For a custom policy, save a JSON object such as {"storage_free_percent": 20, "cpu_review_percent": 85} and pass --policy path/to/policy.json. Omitted thresholds retain defaults. Missing or inconsistent capacity is Unknown, not healthy. CPU is an instantaneous sample. The CLI reads existing observations and prints JSON; it does not collect data, contact a network or remediate anything.

## Engineering journal

- Baseline: daebaab79f91ae3ef4b7ea4660dcd8e26105fc1f; prior main CI passed.
- Added standalone policy evaluation and boundary, missing-data and validation regression cases. Existing snapshot schema and worksheet unchanged.
- Acceptance: push and PR workflows pending at authoring time. No native runtime or new browser evidence claimed.
- Next: collector uptime, volume alias and explicit collection failure states, followed by schema and worksheet integration.
