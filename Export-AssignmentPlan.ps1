#Requires -Version 7.2
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Queue,
    [Parameter(Mandatory)][string]$OutputFile
)
$ErrorActionPreference = 'Stop'
$items = Get-Content -LiteralPath $Queue -Raw | ConvertFrom-Json -AsHashtable -NoEnumerate
if ($items -isnot [array] -or $items.Count -eq 0) { throw 'Expected a nonempty queue array.' }
$seen = @{}
$plan = foreach ($item in $items) {
    if ($item.id -cnotmatch '^INC[0-9]+\z' -or $seen.ContainsKey($item.id) -or
        $item.group -cnotin @('Unassigned','Desktop','Network','Systems','Monitoring') -or
        $item.priority -cnotmatch '^P[1-4]\z' -or
        $item.state -cnotin @('New','Assigned','In progress','Pending','Resolved','Closed')) {
        throw 'Invalid ticket or duplicate identifier.'
    }
    $seen[$item.id] = $true
    if ($item.state -eq 'Closed') { continue }
    [pscustomobject]@{Ticket=$item.id; Priority=$item.priority; Team=$item.group; State=$item.state}
}
if (!$plan) { throw 'No remaining work. No file written.' }
$plan | Sort-Object Priority,Team,Ticket | Export-Csv -LiteralPath $OutputFile -NoTypeInformation -NoClobber
