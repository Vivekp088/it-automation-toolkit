# Guided demo: from support ticket to follow-up

## Scenario

A fictional user reports printing difficulties and low storage. The supplied fixture represents 14.999% free space, a stopped Spooler and running EventLog. The second fixture represents updated observations after hypothetical authorized intervention.

```powershell
./Invoke-SupportDesk.ps1 -Mode Fixture -FixturePath ./fixtures/before.json -Ticket PRINT-01 -OutputDirectory ./reports
```

Expect two review items. Open the generated HTML in a browser. Save the printed JSON path.

```powershell
./Invoke-SupportDesk.ps1 -Mode Fixture -FixturePath ./fixtures/after.json -Ticket PRINT-01 -CompareTo '<paste first JSON path>' -OutputDirectory ./reports
```

Expect three OK checks and two changed states. The comparison does not prove a printer works; confirm the actual symptom with the user.

Run the missing-data fixture and verify that two checks are Unknown. Use Local mode only when ready to inspect your own machine. No remediation is performed.

## Verification

```powershell
./Test-Support.ps1
./Test-SupportDesk.ps1
```

The CI workflow runs both suites on Linux and Windows and uploads a synthetic example report artifact. Browser rendering is a separate manual check.
