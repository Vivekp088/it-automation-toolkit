# Enterprise endpoint administration lab

## Abstract and learning objectives

I designed this workflow around the support technician's need to collect bounded observations, distinguish missing evidence from observed conditions, and compare repeatable assessments without performing automatic remediation.

## Lab 1 — Repeatable diagnosis

```sh
python enterprise.py ingest fixtures/enterprise-before.json
python enterprise.py ingest fixtures/enterprise-after.json
python enterprise.py report
```

Open endpoint-report.html. Expected synthetic state: before = five review items; after = zero review items. DNS remains unknown because no test was requested. System error counts and machine uninstall entries are informational, not pass/fail. The second snapshot represents a hypothetical recovery, not a repair performed by the toolkit. Delete neither existing report nor database automatically; use new filenames to rerun.

## Lab 2 — Actual authorized observation

From PowerShell 7.2+ on your own or an authorized Windows/Linux lab machine:

```powershell
./collectors/Collect-Endpoint.ps1 -Output private-observation.json -DeviceAlias LAB-1
python enterprise.py ingest private-observation.json
python enterprise.py report --provenance native --output private-report.html
```

Optional DNS observation: supply an explicitly approved hostname via -DnsName. The collector sends only a normal DNS resolution request; it does not retain the hostname or returned addresses. Timeout and access errors are unknown. All other checks are local. No elevation, service restart, firewall change, software install or automatic repair. Review output before sharing, especially timestamps and inferred device context. Use a stable pseudonymous alias for the same machine and same working-directory volume; synthetic and native histories never mix.

## Lab 3 — Failure experiments

| Experiment | Expected result |
| --- | --- |
| 14.999% storage free | Review, even if rounded display would look like 15% |
| Exactly 15% | OK |
| Missing account privileges or unsupported probe | Unknown or Skipped, not healthy |
| Reimport identical snapshot | No duplicate history |
| Reuse ID with different data | Reject transaction |
| DNS name not found | Review; confirm expected name before concluding outage |
| Instantaneous CPU spike | Review; collect sustained observations before recommending action |
| Stopped print spooler | Review; policy may intentionally disable it |
| Same-sized modified backup | Digest mismatch |

Run python -m unittest -v, Test-Support.ps1, Test-SupportDesk.ps1 and Invoke-Pester ./tests. The optional Pester suite covers the original boundary tests in standard PowerShell testing syntax.

## Lab 4 — Backup verification

Create two independent small test files, then run:

```sh
python verify_backup.py source.txt restored.txt
```

Change the restored file and run again; expect exit code 1. SHA-256 equality confirms matching observed bytes, not successful application recovery, provenance or durability. Do not use a live changing file.

## Lab 5 — Active Directory and Microsoft 365 (guided, optional)

Use a disposable Windows Server AD DS environment or a tenant where you have explicitly authorized read access. No tenant or domain is supplied. Do not run these on an employer environment without approval.

- Active Directory: install the RSAT ActiveDirectory module in the lab and use Get-ADUser -Filter * -Properties Enabled with a small authorized test OU and -SearchBase. Inspect enabled/disabled states and group membership with Get-ADGroupMember for a specific test group. Use a read-only account; avoid publishing names, UPNs or SIDs.
- Microsoft Graph: follow the official PowerShell SDK authentication guide and use delegated read-only permissions appropriate for the lab. Inspect a single test user with Get-MgUser -UserId. Do not request broad tenant access solely for this project. Record consent boundaries, access-denied behavior and sanitized counts.
- Task Scheduler: configure a manual test task to run the collector with a unique output filename under your lab account. Confirm exit status and retention policy. Do not deploy recurring tasks automatically.

These optional labs describe tool usage, not implemented production AD/Graph integration. No actual tenant operation has been executed.

## Resources

- [PowerShell documentation](https://learn.microsoft.com/powershell/)
- [Pester](https://pester.dev/docs/quick-start)
- [PSScriptAnalyzer](https://learn.microsoft.com/powershell/utility-modules/psscriptanalyzer/overview)
- [CIM cmdlets](https://learn.microsoft.com/powershell/module/cimcmdlets/)
- [Microsoft Graph PowerShell](https://learn.microsoft.com/powershell/microsoftgraph/overview)
- [ActiveDirectory module](https://learn.microsoft.com/powershell/module/activedirectory/)
- [SQLite](https://sqlite.org/docs.html)
