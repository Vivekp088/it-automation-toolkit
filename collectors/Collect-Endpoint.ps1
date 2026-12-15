#Requires -Version 7.2
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Output,
    [ValidatePattern('^LAB-[0-9]{1,6}$')][string]$DeviceAlias='LAB-1',
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]{0,252}$')][string]$DnsName
)
$ErrorActionPreference='Stop'
$platform=if($IsWindows){'windows'}elseif($IsLinux){'linux'}else{'other'}
$m=[ordered]@{storage_total=$null;storage_free=$null;memory_total=$null;memory_free=$null;
    cpu_percent=$null;eventlog=$null;spooler=$null;firewall_enabled=$null;defender_enabled=$null;
    reboot_indicator=$null;system_errors_sample=$null;machine_apps_count=$null;dns_resolved=$null}
try {
    $location=[IO.Path]::GetFullPath($ExecutionContext.SessionState.Path.CurrentFileSystemLocation.ProviderPath)
    if($IsLinux){
        $mounts=@([IO.DriveInfo]::GetDrives() | Where-Object {
            $root=$_.Name.TrimEnd('/')
            $location -eq $_.Name -or $location.StartsWith($root+'/',[StringComparison]::Ordinal)
        } | Sort-Object {$_.Name.Length} -Descending)
        if(!$mounts.Count){throw 'No matching mounted volume'}
        $drive=$mounts[0]
    } else {
        $drive=[IO.DriveInfo]::new([IO.Path]::GetPathRoot($location))
    }
    $m.storage_total=[long]$drive.TotalSize
    $m.storage_free=[long]$drive.AvailableFreeSpace
} catch { Write-Verbose 'Storage unavailable' }
if($IsWindows){
    try {
        $os=Get-CimInstance Win32_OperatingSystem
        if($null -ne $os.TotalVisibleMemorySize -and $null -ne $os.FreePhysicalMemory){
            $m.memory_total=[long]$os.TotalVisibleMemorySize*1024
            $m.memory_free=[long]$os.FreePhysicalMemory*1024
        }
    } catch { Write-Verbose 'Memory unavailable' }
    try {
        $loads=@(Get-CimInstance Win32_Processor | Where-Object {$null -ne $_.LoadPercentage} | ForEach-Object {[double]$_.LoadPercentage})
        if($loads.Count){$m.cpu_percent=[math]::Round(($loads | Measure-Object -Average).Average,2)}
    } catch { Write-Verbose 'CPU sample unavailable' }
    foreach($name in @('EventLog','Spooler')){
        try {$m[$name.ToLowerInvariant()]=(Get-Service -Name $name).Status.ToString()}
        catch { Write-Verbose "Service unavailable: $name" }
    }
    try {
        $profiles=@(Get-NetFirewallProfile -ErrorAction Stop)
        if($profiles.Count -eq 3 -and @($profiles | Where-Object {$_.Enabled.ToString() -notin @('True','False')}).Count -eq 0){
            $m.firewall_enabled=(@($profiles | Where-Object {$_.Enabled.ToString() -eq 'False'}).Count -eq 0)
        }
    } catch { Write-Verbose 'Firewall status unavailable' }
    try {
        $status=Get-MpComputerStatus -ErrorAction Stop
        if($null -ne $status.AntivirusEnabled){$m.defender_enabled=[bool]$status.AntivirusEnabled}
    } catch { Write-Verbose 'Defender status unavailable' }
    try {
        $cbs=Test-Path -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending' -ErrorAction Stop
        $wu=Test-Path -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired' -ErrorAction Stop
        $m.reboot_indicator=($cbs -or $wu)
    } catch { Write-Verbose 'Reboot indicators unavailable' }
    try {
        $events=@(Get-WinEvent -FilterHashtable @{LogName='System';Level=2;StartTime=(Get-Date).AddHours(-24)} -MaxEvents 200 -ErrorAction Stop)
        $m.system_errors_sample=$events.Count
    } catch {
        if($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*'){$m.system_errors_sample=0}
        else { Write-Verbose 'System event count unavailable' }
    }
    try {
        $keys=@('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall')
        $count=0
        foreach($path in $keys){
            if(Test-Path -LiteralPath $path){
                $count+=@(Get-ChildItem -LiteralPath $path -ErrorAction Stop).Count
            }
        }
        $m.machine_apps_count=$count
    } catch { Write-Verbose 'Machine inventory unavailable' }
} elseif($IsLinux){
    try {
        $mem=@{}
        foreach($line in Get-Content -LiteralPath '/proc/meminfo'){
            if($line -match '^(MemTotal|MemAvailable):\s+(\d+)\s+kB'){$mem[$Matches[1]]=[long]$Matches[2]*1024}
        }
        if($mem.ContainsKey('MemTotal') -and $mem.ContainsKey('MemAvailable')){
            $m.memory_total=$mem.MemTotal;$m.memory_free=$mem.MemAvailable
        }
    } catch { Write-Verbose 'Memory unavailable' }
}
# Network activity is opt-in, limited to resolving an operator-selected name.
if($DnsName){
    try {
        $task=[Net.Dns]::GetHostAddressesAsync($DnsName)
        if($task.Wait(5000)){$m.dns_resolved=($task.Result.Length -gt 0)}
    } catch {
        # Distinguish an explicit no-name response from timeout/collection failure.
        $inner=$_.Exception.GetBaseException()
        if($inner -is [Net.Sockets.SocketException] -and $inner.SocketErrorCode -in @([Net.Sockets.SocketError]::HostNotFound,[Net.Sockets.SocketError]::NoData)){$m.dns_resolved=$false}
    }
}
$report=[ordered]@{schema=2;snapshot_id=[guid]::NewGuid().ToString('N');device=$DeviceAlias;
    captured_at=[datetime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ss.ffffffZ');platform=$platform;provenance='native';metrics=$m}
$bytes=[Text.Encoding]::UTF8.GetBytes(($report | ConvertTo-Json -Depth 6))
$stream=[IO.File]::Open([IO.Path]::GetFullPath($Output),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
try {$stream.Write($bytes,0,$bytes.Length)} finally {$stream.Dispose()}
"Saved read-only endpoint observation: $Output"
