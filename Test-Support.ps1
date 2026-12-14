$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot/Support.psm1" -Force
function Assert-Equal($Actual,$Expected,$Label) {
    if ($Actual -ne $Expected) { throw "$Label expected $Expected, received $Actual" }
    "PASS $Label"
}
Assert-Equal (Get-VolumeAssessment 100 15).Status 'OK' 'threshold included'
Assert-Equal (Get-VolumeAssessment 100000 14999).Status 'Review' 'no rounding before comparison'
Assert-Equal (Get-VolumeAssessment 0 0).Status 'Unknown' 'zero capacity'
Assert-Equal (Get-VolumeAssessment 100 110).Status 'Unknown' 'impossible free space'
Assert-Equal (Get-VolumeAssessment 100 20 -WarningPercent 25).Status 'Review' 'local policy'
Assert-Equal (Get-ServiceAssessment @('Print') @{}).Status 'Unknown' 'missing service'
Assert-Equal (Get-ServiceAssessment @('Print') @{Print='Running'}).Status 'OK' 'healthy service'
$rows = @(Get-SupportSnapshot -Example)
Assert-Equal (Format-TicketSummary $rows)[-1] 'Follow-up items: 2 of 3' 'example ticket'
Assert-Equal ([math]::Round(14.999,2) -lt 15) $false 'reproduce rounded baseline failure'
