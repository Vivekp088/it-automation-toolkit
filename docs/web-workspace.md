# Technician workspace v2.1

The browser application offers a no-install assessment of bounded, schema-2 snapshots. Choose a training scenario or import the collector output. Source labels are self-reported and not independently authenticated. No upload or network request is made by the diagnostic engine. The site does not scan devices.

Comparison requires an earlier distinct snapshot, matching device alias, platform and provenance, plus explicit confirmation of the same physical endpoint and working-directory volume. The browser restricts timestamps to ISO dates with offsets, compares at millisecond precision and rejects integers outside JavaScript's safe range. The Python engine retains microsecond ordering. Exports are for analyst handoff, not signed evidence. CSV exports all findings, regardless of the selected display filter.

Use the local PowerShell collector for native observations; review outputs before sharing. The Python/SQLite history and Jupyter notebook are available for deeper analysis. The static browser model is tested against representative Python policy cases, including boundary and missing-state behavior. Browser acceptance tests exercise import, comparison, filtering, exports, rejection and narrow-screen layout. 
