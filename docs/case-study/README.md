# Ticket queue

[Open the demo](https://vivekp088.github.io/work/tools/queue.html) · [Source revision](https://github.com/Vivekp088/it-automation-toolkit/tree/697a048e0fe8653c05996d8e9b1c2d34c08ac16b) · [Verification file](https://github.com/Vivekp088/it-automation-toolkit/blob/697a048e0fe8653c05996d8e9b1c2d34c08ac16b/test_diagnostic_policy.py)

## How should a technician decide whether a low disk reading warrants escalation?

Read-only checks separate observations from policy. A technician can update a threshold without changing how the device reports free space.

![Ticket queue application, captured on 28 December 2026](screen.jpg)

## How it works

```mermaid
flowchart LR
  N0["Endpoint snapshot"] --> N1["Validate measurements"] --> N2["Apply threshold"] --> N3["Record triage decision"]
```

## Reproduce the observation

Use the printer ticket to follow assignment and verification. Then compare a synthetic 15% free-space reading with 15% and 20% thresholds in the policy tests.

At the boundary the expected result is OK. Raising the threshold changes it to Review. Missing measurements require separate handling.

## Scope and limitations

A decision on synthetic disk data does not establish the cause of a real performance issue.

The screenshot records the public demo on 28 December 2026. The linked checks cover the source revision. The hosted demo may change independently.

## Build evidence

- [CodeQL](https://github.com/Vivekp088/it-automation-toolkit/actions/runs/51237160397) · success
- [Project checks](https://github.com/Vivekp088/it-automation-toolkit/actions/runs/51237160456) · success
