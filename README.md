# IT automation toolkit
**Vivek Patel · PowerShell 7.2+ · Local help desk triage**

A small, read-only toolkit for a service desk technician handling low storage and printing tickets. It inspects the local volume and, on Windows, checks EventLog and Spooler. Nothing is restarted, deleted or transmitted. No elevation is requested.

## Start with the synthetic example

```powershell
pwsh -NoProfile -File ./Example.ps1
pwsh -NoProfile -File ./Test-Support.ps1
```

[Example output](example.txt) · [Nine checks](tests.txt) · [Source](Support.psm1)

## Local use

In PowerShell 7.2 or later, from the project folder:

```powershell
Import-Module ./Support.psm1 -Force
$rows = @(Get-SupportSnapshot -WarningPercent 15)
$rows | Format-Table
Format-TicketSummary -Rows $rows
$rows | ConvertTo-Json
```

The volume is selected from the process working directory. For another volume, pass its capacity and available bytes directly to Get-VolumeAssessment. Use Get-ServiceAssessment with your own list of required services and a hashtable of observed statuses to apply a different policy.

## Failure analysis

A calculation that rounds first turns 14.999% into 15.00%. Testing the rounded value against a 15% threshold misses the warning. The regression suite reproduces that case and checks the full-precision comparison. The display now shows three decimals. Invalid readings return Unknown. Exactly 15% is acceptable under the default rule.

## Support handoff

| Result | Follow-up |
| --- | --- |
| OK | Record the observation and continue troubleshooting the symptom. |
| Review | Confirm policy and business impact. A stopped print spooler can be intentional. |
| Unknown | Check permissions and collection availability before drawing a conclusion. |
| Skipped | Record the unsupported platform and obtain a Windows observation if needed. |

For a printing issue, confirm affected users and printers, inspect the queue through approved tools, then compare the service observation with policy. After authorized remediation, repeat the snapshot and verify an actual print with the user. A healthy service alone does not close the ticket.

## Validation boundary

I ran the examples, tests and local storage check under PowerShell 7.6.9 on Linux. The [Windows and Linux CI runs](https://github.com/Vivekp088/Vivekp088/actions/runs/49355788264) also passed. On Windows Server 2025 the workflow checked native volume collection and service enumeration, including a known EventLog state. The deterministic service examples use synthetic responses. A server runner does not cover every desktop policy. Review output before placing it in a support ticket. No automatic file export or remote collection is enabled.

[Illustrative Outlook ticket](https://github.com/Vivekp088/Vivekp088/blob/main/work/support.md) · [Portfolio](https://github.com/Vivekp088)
