#Requires -Version 7.2
[CmdletBinding()]
param(
    [ValidateSet('Demo','Local','Fixture')][string]$Mode = 'Demo',
    [ValidateRange(1,99)][int]$WarningPercent = 15,
    [string]$FixturePath,
    [ValidatePattern('^[A-Za-z0-9_-]{1,40}$')][string]$Ticket = 'DEMO-001',
    [string]$OutputDirectory,
    [string]$CompareTo
)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot/SupportDesk.psm1" -Force
$report = New-DeskReport -Mode $Mode -WarningPercent $WarningPercent -Ticket $Ticket -FixturePath $FixturePath -CompareTo $CompareTo
$report.Checks | Format-Table Check,Status,Detail -AutoSize
"Follow-up items: $($report.Summary.FollowUp) of $($report.Summary.Total)"
if ($null -ne $report.Comparison) {
    $report.Comparison | Format-Table Check,Before,After -AutoSize
}
if ($OutputDirectory) {
    $paths = Export-DeskReport -Report $report -Directory $OutputDirectory
    $paths | ForEach-Object { "Created: $_" }
}
