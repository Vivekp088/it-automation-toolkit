<div align="center">

# IT Automation & Service Desk Lab

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/repository-banner-dark.svg"><img src="docs/assets/repository-banner-light.svg" alt="IT Automation &amp; Service Desk Lab — Endpoint diagnostics • Automation • Handoffs" width="760"></picture>

[Try the ticket queue](https://vivekp088.github.io/work/tools/queue.html) · [Guided demo](docs/demo.md) · [Illustrated case study](docs/case-study/README.md)

[![Checks](https://github.com/Vivekp088/it-automation-toolkit/actions/workflows/checks.yml/badge.svg)](https://github.com/Vivekp088/it-automation-toolkit/actions/workflows/checks.yml)

</div>

Start with a printer ticket or a restored file. Use the same checks the toolkit runs to see which details are worth putting in a handoff.

## Try a troubleshooting exercise

Download the [source ZIP](https://github.com/Vivekp088/it-automation-toolkit/archive/refs/heads/main.zip), extract it and open a terminal in the project folder. Both examples run offline with Python 3.12. Use `python3` if needed. No extra packages or admin access required.

- [The file size matches. Why is the order wrong?](docs/troubleshooting/restore.md) Run `python restore_demo.py` to catch a one-digit change in a restored CSV.
- [The print alert disappeared. Can I close the ticket?](docs/troubleshooting/spooler.md) Run `python spooler_demo.py` to see what happens when a service check loses its data.

[Run in Docker](packaging/README.md) · [Architecture](docs/architecture.md) · [Contributing](CONTRIBUTING.md) · [Browser guide](https://vivekp088.github.io/work/tools/guide.html)

### Run locally

The browser app ships in `site/` with its own data, styles and scripts. From the repository root, run `python -m http.server 8080 --bind 127.0.0.1 --directory site` and open [localhost:8080](http://127.0.0.1:8080/). Use `python3` if needed. No account, cloud service or build is required. Stop the server with Ctrl+C. Work stays in the tab, so export before refreshing.

Choose **Technician handoff · TXT** to download a dated plain-text snapshot of the current view. Verify unknown checks separately. The report includes current technician notes. Check the file for sensitive details before sharing.

## Abstract

IT Automation Toolkit is a read-only endpoint diagnostics and administration laboratory that transforms system observations into structured technician assessments. I built this project to investigate common support issues, distinguish missing information from verified findings, and compare diagnostic states across repeated observations. The toolkit combines PowerShell, Windows CIM, Linux system metadata, Python, SQLite and portable reporting to explore system health, security posture, troubleshooting and evidence-based handoffs without automatically modifying endpoints.

## Browser workflow

Launch the browser workspace locally with `python -m http.server 8080 --bind 127.0.0.1 --directory site` and open http://127.0.0.1:8080. Start with a reported symptom, import collector JSON, inspect relevant checks, compare an earlier snapshot after confirming same endpoint and volume, and export a technician handoff. The separate [field guide](site/guide.html) contains setup and engineering notes. History reports refuse ambiguous platform aliases unless `--platform` is selected. All browser processing is local; the website cannot inspect a device directly. Synthetic examples are supplied. Browser timestamps use an ISO subset and millisecond comparison precision; numeric counters must be safe JavaScript integers. Python remains the canonical full history implementation. CI compares policy states across engines and exercises browser workflows.

## Components and design

| Component | Function |
| --- | --- |
| [Endpoint collector](collectors/Collect-Endpoint.ps1) | Windows/Linux local observations, optional DNS |
| [History and policy engine](enterprise.py) | Validation, idempotent ingestion, SQLite and offline dashboard |
| [Backup verification](verify_backup.py) | SHA-256 comparison of independent files |
| [SQL history](sql/history.sql) | Joins, grouped counts and state-change window queries |
| [Jupyter analytics](notebooks/endpoint_analytics.ipynb) | Synthetic observation history and visualization |
| [Administration labs](docs/enterprise-labs.md) | Troubleshooting, AD/Graph learning and backup exercises |
| [Architecture](docs/engineering-v2.md) | Metric contract, privacy, engineering decisions and failure journal |

```sh
python enterprise.py ingest fixtures/enterprise-before.json
python enterprise.py ingest fixtures/enterprise-after.json
python enterprise.py report
```

Open endpoint-report.html. Expected synthetic review counts: five before, zero after. Run the authorized native collector separately using PowerShell; the guide explains real observation scope and privacy. Python 3.10+ is required for v2 analytics. The original technician handoff below remains available. No actual tenant or managed fleet integration is claimed.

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

[Support case study](https://github.com/Vivekp088/Vivekp088/blob/main/work/support.md)

## Practice data and fleet history

Open [site/datasets.html](site/datasets.html) on the local server. Six fictional tickets provide matching before/after JSON files and a one-click practice flow. The 1,000-observation JSONL supports the local `python import_fleet.py fleet.jsonl --database fleet.sqlite` importer. It validates every snapshot using the existing engine and creates a new database only after all records pass. Use the local collector for authorized native data. See the library for step-by-step exercises.

## Start learning

The public entry page now opens three short interactive beginner lessons using the project's actual teaching fixtures and assessment engine. Each lesson gives a task, optional hint, retry feedback and an explanation. The complete investigation or technician workspace is available separately at `site/workspace.html`; dataset links with existing query parameters still open the full tool. No account, installation, or persistent learning record is required.

## Work a shift

Open the ticket queue, run automatic triage twice and confirm that the second batch leaves assignments intact. Start one case, compare snapshots and document the recovery. Close it after caller confirmation and export the queue. The records are synthetic and stored in the current tab session. The exercise uses an independent ticket lifecycle with no ServiceNow connection.

Move the exported queue.json to the repository root and run the command in PowerShell 7.2 or later. The plan includes ID, priority, team and state. It excludes closed work and free-text notes. Use a fresh output path.

```powershell
./Export-AssignmentPlan.ps1 -Queue ./queue.json -OutputFile ./assignments.csv
```
