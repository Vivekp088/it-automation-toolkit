-- SQLite queries against endpoint.sqlite. Keep provenance and device scopes separate.
SELECT device,provenance,COUNT(*) AS snapshots FROM snapshot GROUP BY device,provenance;
SELECT s.device,s.provenance,s.utc,f.status,COUNT(*) AS observations
FROM snapshot s JOIN finding f ON s.id=f.snapshot_id GROUP BY s.device,s.provenance,s.utc,s.id,f.status;
WITH ordered AS (
 SELECT s.device,s.provenance,s.utc,f.check_name,f.status,
 LAG(f.status) OVER(PARTITION BY s.device,s.provenance,f.check_name ORDER BY s.utc,s.id) AS previous
 FROM snapshot s JOIN finding f ON s.id=f.snapshot_id
)
SELECT * FROM ordered WHERE previous IS NOT NULL AND status<>previous ORDER BY device,provenance,utc;
