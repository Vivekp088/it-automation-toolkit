#Requires -Version 7.2
Set-StrictMode -Version Latest
Import-Module "$PSScriptRoot/Support.psm1" -Force

function Read-DeskJson {
    param([Parameter(Mandatory)][string]$Path)
    $file = Get-Item -LiteralPath $Path -ErrorAction Stop
    if ($file.PSIsContainer -or $file.Length -gt 262144) { throw 'Expected a JSON file under 256 KiB' }
    $data = Get-Content -LiteralPath $file.FullName -Raw | ConvertFrom-Json -AsHashtable -Depth 12
    if ($data -isnot [System.Collections.IDictionary]) { throw 'Expected a JSON object' }
    $data
}
function Get-FixtureChecks {
    param([Parameter(Mandatory)][string]$Path,[int]$WarningPercent)
    $f = Read-DeskJson $Path
    foreach ($key in $f.Keys) {
        if ($key -notin @('totalBytes','freeBytes','services')) { throw "Unsupported fixture field: $key" }
    }
    foreach ($key in @('totalBytes','freeBytes')) {
        if (!$f.Contains($key) -or $null -eq $f[$key] -or $f[$key] -is [bool] -or
            $f[$key] -is [string] -or $f[$key] -isnot [ValueType]) { throw "Invalid numeric field: $key" }
    }
    if (!$f.Contains('services') -or $f.services -isnot [System.Collections.IDictionary]) { throw 'Expected services object' }
    $observed = @{}
    foreach ($key in $f.services.Keys) {
        if ($key -notin @('EventLog','Spooler')) { throw 'Unsupported service name' }
        if ($null -ne $f.services[$key] -and $f.services[$key] -isnot [string]) { throw 'Invalid service status' }
        $observed[$key] = $f.services[$key]
    }
    Get-VolumeAssessment -TotalBytes $f.totalBytes -FreeBytes $f.freeBytes -WarningPercent $WarningPercent
    Get-ServiceAssessment -Required @('EventLog','Spooler') -Observed $observed
}
function Get-DeskComparison {
    param([object[]]$Checks,[string]$Path,[string]$Ticket,[string]$Mode,[int]$WarningPercent)
    $prior = Read-DeskJson $Path
    if (!$prior.Contains('Schema') -or $prior.Schema -ne 1 -or
        !$prior.Contains('Ticket') -or $prior.Ticket -cne $Ticket -or
        !$prior.Contains('Mode') -or $prior.Mode -ne $Mode -or
        !$prior.Contains('WarningPercent') -or $prior.WarningPercent -ne $WarningPercent -or
        !$prior.Contains('Checks') -or $prior.Checks -isnot [array]) { throw 'Baseline must use the same ticket, mode, policy and schema' }
    $old = @{}
    foreach ($row in $prior.Checks) {
        if ($row -isnot [System.Collections.IDictionary] -or !$row.Contains('Check') -or
            $row.Check -notin @('Storage','Service EventLog','Service Spooler','Windows services') -or
            !$row.Contains('Status') -or $row.Status -notin @('OK','Review','Unknown','Skipped') -or
            $old.ContainsKey($row.Check)) { throw 'Invalid or duplicate baseline check' }
        $old[$row.Check] = $row.Status
    }
    $current = @{}
    foreach ($row in $Checks) { $current[$row.Check] = $row.Status }
    foreach ($key in (@($old.Keys) + @($current.Keys) | Sort-Object -Unique)) {
        $before = if ($old.ContainsKey($key)) { $old[$key] } else { 'Not observed' }
        $after = if ($current.ContainsKey($key)) { $current[$key] } else { 'Not observed' }
        [pscustomobject]@{Check=$key;Before=$before;After=$after;Changed=($before -ne $after)}
    }
}
function New-DeskReport {
    [CmdletBinding()]
    param([ValidateSet('Demo','Local','Fixture')][string]$Mode='Demo',
          [ValidateRange(1,99)][int]$WarningPercent=15,
          [ValidatePattern('^[A-Za-z0-9_-]{1,40}$')][string]$Ticket='DEMO-001',
          [string]$FixturePath,[string]$CompareTo)
    if ($Mode -eq 'Fixture' -and !$FixturePath) { throw 'Fixture mode requires FixturePath' }
    if ($Mode -ne 'Fixture' -and $FixturePath) { throw 'FixturePath is only accepted in Fixture mode' }
    $checks = @(switch ($Mode) {
        'Demo' { Get-SupportSnapshot -Example -WarningPercent $WarningPercent }
        'Local' { Get-SupportSnapshot -WarningPercent $WarningPercent }
        'Fixture' { Get-FixtureChecks -Path $FixturePath -WarningPercent $WarningPercent }
    })
    $guidance = @{
        'OK'='Continue symptom investigation; this check alone does not close a ticket.'
        'Review'='Confirm impact and policy before any authorized remediation.'
        'Unknown'='Verify collection, permissions and missing evidence.'
        'Skipped'='Obtain a supported-platform observation if relevant.'
    }
    foreach ($check in $checks) { $check | Add-Member -NotePropertyName NextStep -NotePropertyValue $guidance[$check.Status] }
    $summary = [ordered]@{Total=$checks.Count;OK=0;Review=0;Unknown=0;Skipped=0;FollowUp=0}
    foreach ($check in $checks) { $summary[$check.Status]++ }
    $summary.FollowUp = $summary.Total - $summary.OK
    $comparison = $null
    if ($CompareTo) { $comparison = @(Get-DeskComparison -Checks $checks -Path $CompareTo -Ticket $Ticket -Mode $Mode -WarningPercent $WarningPercent) }
    [pscustomobject]@{Schema=1;Ticket=$Ticket;Mode=$Mode;CapturedAt=[datetime]::UtcNow.ToString('o');
        WarningPercent=$WarningPercent;Summary=$summary;Checks=$checks;Comparison=$comparison;
        Scope='Read-only observations; no hostnames, usernames, credentials or remediation. Local mode observes the process working-directory volume.'}
}
function ConvertTo-DeskHtml {
    param([Parameter(Mandatory)]$Report)
    function E($Value) { [System.Net.WebUtility]::HtmlEncode([string]$Value) }
    $rows = foreach ($r in $Report.Checks) {
        "<tr><th scope='row'>$(E $r.Check)</th><td class='$(E $r.Status)'>$(E $r.Status)</td><td>$(E $r.Detail)</td><td>$(E $r.NextStep)</td></tr>"
    }
    $comparison = if ($null -ne $Report.Comparison) {
        $items = foreach ($r in $Report.Comparison) { "<tr><th scope='row'>$(E $r.Check)</th><td>$(E $r.Before)</td><td>$(E $r.After)</td></tr>" }
        "<section><h2>Before / after</h2><p>State changes are observations, not proof of remediation.</p><div class='scroll'><table><thead><tr><th>Check</th><th>Before</th><th>After</th></tr></thead><tbody>$($items -join '')</tbody></table></div></section>"
    } else { '' }
    @"
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>Support Desk / $(E $Report.Ticket)</title><style>
:root{color-scheme:light;--ink:#172b40;--blue:#174e83}*{box-sizing:border-box}body{margin:0;background:#f0f4f8;color:var(--ink);font:16px/1.55 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:24px}header{background:#112b45;color:white;padding:32px;border-radius:16px}header p{color:#c6d9eb}h1{margin:8px 0;font-size:clamp(1.8rem,5vw,3rem);letter-spacing:-.04em}h2{font-size:1.2rem}small{letter-spacing:.12em;text-transform:uppercase}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:16px 0}article,section{background:white;border:1px solid #d7e1eb;border-radius:12px;padding:18px;margin-bottom:14px}article strong{display:block;font-size:2rem;color:var(--blue)}table{border-collapse:collapse;width:100%;text-align:left}td,th{border-bottom:1px solid #d7e1eb;padding:12px;vertical-align:top}thead{background:#e9eff6}.Review{color:#8b4800;font-weight:bold}.OK{color:#176344;font-weight:bold}.Unknown,.Skipped{color:#345674;font-weight:bold}.scroll{overflow:auto}footer{font-size:.85rem;color:#4f647a}@media(max-width:620px){.grid{grid-template-columns:repeat(2,1fr)}main{padding:12px}header{padding:18px}td,th{padding:8px}}@media print{body{background:white}header{color:black;background:white;border:1px solid #999}header p{color:black}article,section{break-inside:avoid}}
</style></head><body><main><header><small>Vivek Patel / IT Automation Toolkit</small><h1>Technician handoff</h1><p>Ticket $(E $Report.Ticket) · $(E $Report.Mode) · $(E $Report.CapturedAt)</p></header><div class="grid">
<article><small>Checks</small><strong>$(E $Report.Summary.Total)</strong></article><article><small>OK</small><strong>$(E $Report.Summary.OK)</strong></article><article><small>Review</small><strong>$(E $Report.Summary.Review)</strong></article><article><small>Follow-up</small><strong>$(E $Report.Summary.FollowUp)</strong></article></div>
<section><h2>Observations</h2><p>Storage warning threshold: $(E $Report.WarningPercent)%.</p><div class="scroll"><table><thead><tr><th>Check</th><th>Status</th><th>Evidence</th><th>Next step</th></tr></thead><tbody>$($rows -join '')</tbody></table></div></section>
$comparison<section><h2>Scope and handoff</h2><p>$(E $Report.Scope)</p><p>Confirm the affected user and symptom separately. Review the report before sharing. No system settings were changed.</p></section><footer>Read-only report · Independent educational project · Generated offline</footer></main></body></html>
"@
}
function Export-DeskReport {
    [CmdletBinding()]
    param([Parameter(Mandatory)]$Report,[Parameter(Mandatory)][string]$Directory)
    $dir = [IO.Path]::GetFullPath($Directory)
    [IO.Directory]::CreateDirectory($dir) | Out-Null
    $base = "$($Report.Ticket)-$([guid]::NewGuid().ToString('N'))"
    $json = Join-Path $dir "$base.json"
    $html = Join-Path $dir "$base.html"
    $payloads = @(@{Path=$json;Content=($Report | ConvertTo-Json -Depth 10)},@{Path=$html;Content=(ConvertTo-DeskHtml $Report)})
    $created = [System.Collections.Generic.List[string]]::new()
    try {
        foreach ($payload in $payloads) {
            $stream = [IO.File]::Open($payload.Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
            $created.Add($payload.Path)
            try { $bytes = [Text.Encoding]::UTF8.GetBytes($payload.Content); $stream.Write($bytes,0,$bytes.Length) }
            finally { $stream.Dispose() }
        }
    } catch {
        foreach ($path in $created) { [IO.File]::Delete($path) }
        throw
    }
    $created.ToArray()
}
Export-ModuleMember -Function New-DeskReport,ConvertTo-DeskHtml,Export-DeskReport
