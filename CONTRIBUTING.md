# Contributing to IT Automation & Service Desk Lab

Start with [README.md](README.md), the [architecture](docs/architecture.md) and the [lab guide](docs/web-workspace.md). Open a focused issue or pull request with the affected workflow, a reproducible example and the expected result.

## Review the workflow

Use the printer ticket to follow assignment and verification. Then compare a synthetic 15% free-space reading with 15% and 20% thresholds in the policy tests.

At the boundary the expected result is OK. Raising the threshold changes it to Review. Missing measurements require separate handling.

[Compare the capture and its source revision](docs/case-study/README.md).

## Validation before review

Use Python 3.12 and Node 22 where applicable; PowerShell 7 for PowerShell tests. Run the repository's existing checks from its root:

```sh
pwsh -File Test-Support.ps1
pwsh -File Test-SupportDesk.ps1
python -m unittest -v
```

Report the exact commands, platform and actual outcomes. Check the full [CI workflow](.github/workflows/checks.yml), which includes additional platform and browser coverage. Do not imply all checks passed if you ran a subset.

## Scope and data

Use fixtures or authorized read-only endpoint observations; never share identifying host data or credentials.

Keep public demo behavior intact, document changes to expected results, and state limitations. Do not change license terms or add third-party datasets without permission and provenance.
