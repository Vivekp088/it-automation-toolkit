Set-StrictMode -Version Latest

function Get-VolumeAssessment {
    [CmdletBinding()]
    param([Parameter(Mandatory)][double]$TotalBytes,
          [Parameter(Mandatory)][double]$FreeBytes,
          [ValidateRange(1,99)][int]$WarningPercent = 15)
    if ($TotalBytes -le 0 -or $FreeBytes -lt 0 -or $FreeBytes -gt $TotalBytes -or
        ![double]::IsFinite($TotalBytes) -or ![double]::IsFinite($FreeBytes)) {
        return [pscustomobject]@{Check='Storage';Status='Unknown';Detail='Invalid capacity reading'}
    }
    $percent = 100 * $FreeBytes / $TotalBytes
    $state = if ($percent -lt $WarningPercent) {'Review'} else {'OK'}
    [pscustomobject]@{Check='Storage';Status=$state;Detail=('{0:N3}% free, threshold {1}%' -f $percent,$WarningPercent)}
}

function Get-ServiceAssessment {
    [CmdletBinding()]
    param([Parameter(Mandatory)][string[]]$Required,[Parameter(Mandatory)][hashtable]$Observed)
    foreach ($item in ($Required | Sort-Object -Unique)) {
        $value = [string]$Observed[$item]
        $state = switch ($value) {
            'Running' {'OK'}
            'Stopped' {'Review'}
            'Paused' {'Review'}
            default {'Unknown'}
        }
        [pscustomobject]@{Check="Service $item";Status=$state;Detail=$(if ($state -eq 'Unknown') {'Confirm availability or permissions'} else {$value})}
    }
}

function Get-SupportSnapshot {
    [CmdletBinding()]
    param([switch]$Example,[ValidateRange(1,99)][int]$WarningPercent = 15)
    $services = @('EventLog','Spooler')
    if ($Example) {
        Get-VolumeAssessment -TotalBytes 1000 -FreeBytes 120 -WarningPercent $WarningPercent
        Get-ServiceAssessment -Required $services -Observed @{Spooler='Stopped';EventLog='Running'}
        return
    }
    try {
        $volume = [System.IO.DriveInfo]::new([System.IO.Path]::GetPathRoot([Environment]::CurrentDirectory))
        Get-VolumeAssessment -TotalBytes $volume.TotalSize -FreeBytes $volume.AvailableFreeSpace -WarningPercent $WarningPercent
    } catch {
        [pscustomobject]@{Check='Storage';Status='Unknown';Detail='Unable to read volume'}
    }
    if ($IsWindows) {
        $observed = @{}
        foreach ($item in $services) {
            try { $observed[$item] = (Get-Service -Name $item -ErrorAction Stop).Status.ToString() }
            catch { $observed[$item] = 'Unavailable' }
        }
        Get-ServiceAssessment -Required $services -Observed $observed
    } else {
        [pscustomobject]@{Check='Windows services';Status='Skipped';Detail='Requires Windows'}
    }
}

function Format-TicketSummary {
    [CmdletBinding()]
    param([Parameter(Mandatory)][object[]]$Rows)
    foreach ($row in $Rows) { '[{0}] {1} | {2}' -f $row.Status,$row.Check,$row.Detail }
    $issues = @($Rows | Where-Object Status -in @('Review','Unknown','Skipped'))
    "Follow-up items: $($issues.Count) of $($Rows.Count)"
}
Export-ModuleMember -Function Get-VolumeAssessment,Get-ServiceAssessment,Get-SupportSnapshot,Format-TicketSummary
