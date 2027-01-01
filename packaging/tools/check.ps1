param([Parameter(Mandatory)][string]$Archive)
$ErrorActionPreference = 'Stop'
$dir = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid())
try {
    Expand-Archive -LiteralPath $Archive -DestinationPath $dir
    $manifest = Join-Path $dir 'DeskChecks/DeskChecks.psd1'
    $info = Test-ModuleManifest $manifest
    if ($info.Version.ToString() -ne '2.2.0') { throw 'Version mismatch' }
    Import-Module $manifest -Force
    $rows = @(Get-SupportSnapshot -Example)
    if ((Format-TicketSummary -Rows $rows)[-1] -ne 'Follow-up items: 2 of 3') { throw 'Summary mismatch' }
    if ((Get-VolumeAssessment 1000 150).Status -ne 'OK') { throw 'Threshold mismatch' }
    if ((Get-ServiceAssessment -Required Spooler -Observed @{}).Status -ne 'Unknown') { throw 'Missing service' }
    Write-Output 'Module checks passed'
} finally {
    Remove-Module DeskChecks -ErrorAction SilentlyContinue
    if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
}
