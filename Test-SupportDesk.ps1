#Requires -Version 7.2
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot/SupportDesk.psm1" -Force
function Assert($condition,$name) { if (!$condition) { throw "FAIL $name" }; "PASS $name" }
function Reject([scriptblock]$action,$name) {
    $caught = $false
    try { & $action | Out-Null } catch { $caught = $true }
    Assert $caught $name
}
$dir = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N'))
try {
    $demo = New-DeskReport
    Assert ($demo.Summary.FollowUp -eq 2) 'demo follow-up'
    $before = New-DeskReport -Mode Fixture -FixturePath "$PSScriptRoot/fixtures/before.json" -Ticket T1
    Assert ($before.Summary.Review -eq 2) 'before fixture'
    $paths = @(Export-DeskReport -Report $before -Directory $dir)
    Assert ($paths.Count -eq 2 -and (Test-Path -LiteralPath $paths[0]) -and (Test-Path -LiteralPath $paths[1])) 'export pair'
    $again = @(Export-DeskReport -Report $before -Directory $dir)
    Assert ($paths[0] -ne $again[0]) 'no overwrite'
    $after = New-DeskReport -Mode Fixture -FixturePath "$PSScriptRoot/fixtures/after.json" -Ticket T1 -CompareTo $paths[0]
    Assert ($after.Summary.OK -eq 3) 'after fixture'
    Assert (@($after.Comparison | Where-Object Changed).Count -eq 2) 'two changed states'
    $missing = New-DeskReport -Mode Fixture -FixturePath "$PSScriptRoot/fixtures/missing.json"
    Assert ($missing.Summary.Unknown -eq 2) 'missing evidence stays unknown'
    Reject { New-DeskReport -Mode Fixture } 'missing fixture'
    Reject { New-DeskReport -Mode Demo -FixturePath x } 'fixture not silently ignored'
    Reject { New-DeskReport -Mode Fixture -FixturePath "$PSScriptRoot/fixtures/after.json" -Ticket T2 -CompareTo $paths[0] } 'different ticket rejected'
    Reject { New-DeskReport -Mode Fixture -FixturePath "$PSScriptRoot/fixtures/after.json" -Ticket T1 -WarningPercent 20 -CompareTo $paths[0] } 'different policy rejected'
    $invalid = Join-Path $dir invalid.json
    '{"totalBytes":"100","freeBytes":20,"services":{}}' | Set-Content -LiteralPath $invalid
    Reject { New-DeskReport -Mode Fixture -FixturePath $invalid } 'numeric string rejected'
    $demo.Checks[0].Detail = '<script>alert(1)</script>'
    $html = ConvertTo-DeskHtml $demo
    Assert ($html.Contains('&lt;script&gt;') -and !$html.Contains('<script>')) 'HTML evidence encoded'
    $local = New-DeskReport -Mode Local
    Assert ($local.Checks[0].Check -eq 'Storage') 'native collection contract'
} finally {
    if (Test-Path -LiteralPath $dir) { Remove-Item -LiteralPath $dir -Recurse -Force }
}
