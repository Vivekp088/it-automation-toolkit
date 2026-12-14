$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot/Support.psm1" -Force
$rows = @(Get-SupportSnapshot -Example)
Format-TicketSummary -Rows $rows
