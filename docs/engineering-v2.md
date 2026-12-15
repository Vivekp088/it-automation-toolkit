# Architecture and engineering decisions

```mermaid
flowchart LR
 A[Native PowerShell observations] --> C[Strict JSON contract]
 B[Synthetic test fixtures] --> C
 C --> D[Policy evaluation]
 D --> E[SQLite snapshot and finding history]
 E --> F[Read-only HTML dashboard]
 E --> G[SQL and notebook analytics]
 H[Independent backup files] --> I[SHA-256 comparison]
```

The original Support.psm1 and SupportDesk.psm1 remain independent, working technician handoff modules. v2 is a broader endpoint observation pipeline. The collector has no automatic repair path. It captures counts and states rather than raw event messages, credentials, application names, hostnames or usernames.

## Metric contract

schema 2, snapshot_id, device (LAB-number), captured_at with timezone, platform, provenance and a fixed metrics object. Null denotes unavailable or unrequested information. Storage is the process working-directory volume. Memory is physical available memory as reported by Windows CIM or Linux MemAvailable. CPU is a one-time Windows processor sample, not a time series. Firewall status covers reported Windows profiles; Defender status is not proof of comprehensive protection. Reboot detection covers two selected registry keys only. System errors are a capped sample (200) from the last 24 hours. Uninstall registry entry count is not a complete or unique inventory.

The Python policy uses illustrative thresholds of 15% available capacity and 90% CPU load. No aggregate security score is computed. Info, Unknown and Skipped remain separate. The history key is a pseudonymous device alias and provenance; comparisons require the operator to use the same machine and volume. The canonical normalized snapshot hash supports idempotency, not authenticity. Unique IDs with different contents reject. SQL parameters bind values; HTML escapes dynamic text.

## Real vs simulated

The fixtures represent invented before/after observations and missing telemetry. CI executes native collectors on hosted runners; those are real observations of the runners, not customer devices or a representative Windows fleet. The CI report is a sanitized evidence artifact. Windows Server runner capabilities vary from Windows desktops. AD/Graph are guided optional labs, not integrated live services.

## Failure journal

The original threshold defect is reproducible: rounding 14.999 to two decimal places produces 15.00 and hides a warning. The existing v1 test and new Python/Pester tests protect the full-precision comparison. This is a known reproduced baseline defect, not a fabricated production incident. Original v1 successful CI: [49457645057](https://github.com/Vivekp088/it-automation-toolkit/actions/runs/49457645057). Record new observed CI failures and fixes only after reading actual logs.

## Skills demonstrated

PowerShell modules and CIM, Windows services and security posture, Linux memory, defensive data contracts, endpoint troubleshooting, Python, SQLite, SQL window functions, HTML reports, backup integrity, test design, GitHub Actions and administrative documentation.

### v2.1 mobile layout regression

The first real Chromium workflow [49463012358](https://github.com/Vivekp088/it-automation-toolkit/actions/runs/49463012358) reached the 320px layout assertion after executing the diagnostic interactions, but failed because document scrollWidth exceeded innerWidth. I adjusted narrow-screen grid tracks to allow shrinking and added overflow diagnostics and screenshot capture before the assertion. The next CI run must confirm the correction; no successful rerun is assumed here.
