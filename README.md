<div align="center">

# IT Automation Toolkit

**Read-only endpoint diagnostics. Clear technician handoffs.**

Vivek Patel · IT operations · PowerShell automation

![PowerShell](https://img.shields.io/badge/PowerShell-7.2%2B-5391FE?logo=powershell)
[![Checks](https://github.com/Vivekp088/it-automation-toolkit/actions/workflows/checks.yml/badge.svg)](https://github.com/Vivekp088/it-automation-toolkit/actions/workflows/checks.yml)

[Guided demo](docs/demo.md) · [Architecture](docs/architecture.md) · [Portfolio](https://vivekp088.github.io/)

</div>

A personal engineering project developed with AI assistance to reproduce the workflow of a help desk technician investigating storage and printing problems. The toolkit turns bounded observations into a console summary, portable JSON evidence and a printable offline HTML handoff. It does not change endpoint settings.

## Quick start

Install PowerShell 7.2+ and clone the repository. From a PowerShell prompt:

```powershell
git clone https://github.com/Vivekp088/it-automation-toolkit.git
cd it-automation-toolkit
./Invoke-SupportDesk.ps1 -Mode Demo -OutputDirectory ./reports
```

Open the generated HTML file in a browser. Demo mode is the default and uses fictional observations. There are no external packages.

| Mode | Purpose |
| --- | --- |
| Demo | Reproducible synthetic snapshot |
| Fixture | Import normalized storage and service observations from JSON |
| Local | Read local working-directory volume and Windows service states |

```powershell
./Invoke-SupportDesk.ps1 -Mode Local -Ticket CASE-42
```

Export is optional. Use a trusted local directory and review output before sharing.

## Workflow

```mermaid
flowchart LR
  A[Ticket] --> B[Collect or import]
  B --> C[Assess evidence]
  C --> D[Review follow-up]
  D --> E[Export handoff]
  E --> F[Compare later snapshot]
```

## Reproducible engineering case study

At a 15% storage threshold, rounding 14.999% to two decimal places incorrectly hides a warning. The existing evaluator compares the unrounded value, displays three decimals, and preserves invalid readings as Unknown.

| Observation | Before fixture | After fixture |
| --- | --- | --- |
| Storage | Review | OK |
| EventLog | OK | OK |
| Spooler | Review | OK |

The new report workflow compares observations without claiming a successful repair. The [guided demo](docs/demo.md) shows how to reproduce both snapshots and the handoff report.

## Technology and skills

| Technology | Purpose |
| --- | --- |
| PowerShell 7 | Modules, CLI, typed parameters, platform-aware diagnostics |
| .NET | Filesystem capacity, safe file creation and HTML encoding |
| JSON | Versioned evidence and snapshot comparison |
| HTML/CSS | Portable responsive technician report |
| GitHub Actions | Windows and Linux regression checks and demo artifacts |

[System architecture](docs/architecture.md) documents the data contract, security boundaries and trade-offs.

## Validation

```powershell
./Test-Support.ps1
./Test-SupportDesk.ps1
```

The original regression suite and example remain available: [source](Support.psm1), [example](Example.ps1), [recorded output](example.txt), [original recorded tests](tests.txt). New checks cover report construction, fixture validation, missing evidence, comparison compatibility, unique export paths and HTML encoding.

## Limitations

Read-only educational toolkit, not an endpoint management platform. No remote access, automatic repair, elevated permissions or transmission. Non-Windows systems skip Windows service checks. Comparisons assume the operator confirms the same device and volume. Reports are not tamper-proof. Actual printing must be verified separately.

[Portfolio support case study](https://github.com/Vivekp088/Vivekp088/blob/main/work/support.md)
