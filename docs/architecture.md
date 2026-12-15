# Architecture

```mermaid
flowchart LR
  A[Demo or fixture] --> C[Support.psm1]
  B[Local Windows or Linux] --> C
  C --> D[SupportDesk report model]
  E[Prior JSON report] --> F[Policy and ticket comparison]
  D --> F
  F --> G[Console summary]
  F --> H[Portable JSON]
  F --> I[Offline HTML]
```

## Components

- Support.psm1 remains the source of truth for storage and service assessment.
- SupportDesk.psm1 validates fixture records, constructs a versioned report, compares compatible snapshots and encodes HTML output.
- Invoke-SupportDesk.ps1 exposes an explicit mode and opt-in export, avoiding accidental live collection.
- Checks and technician guidance remain separate from any actual remediation.

## Data model

Schema 1 contains Ticket, Mode, CapturedAt (UTC), WarningPercent, Summary, Checks, optional Comparison and Scope. Each check has a label, four-state outcome, detail and next step. Comparison requires the same ticket, mode and storage threshold. The operator must also verify that observations refer to the same endpoint and volume; the toolkit deliberately collects no host identity.

## Security and privacy

No elevation, remote access, service restarts, file cleanup, registry edits or network transmission. Local mode reads the process working-directory volume and Windows service states. Exports are explicit, uniquely named, HTML-escaped and script-free. Reports are not signed or authenticated and can be altered; review before sharing. Export to a trusted local directory.

## Trade-offs

The standard-library PowerShell approach removes installation dependencies and runs cross-platform. It does not replace managed endpoint tools or verify printer connectivity. A stopped service can be intentional. Unknown and skipped checks remain visible rather than being counted as healthy.

## Skills demonstrated

PowerShell modules, defensive validation, reporting, platform-aware collection, evidence comparison, automated regression checks, HTML generation, privacy-by-design and technical support handoff.
