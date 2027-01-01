@{
    RootModule = 'DeskChecks.psm1'
    ModuleVersion = '2.2.0'
    GUID = '28dbe2fb-0f24-4ae1-ad53-8b2658c7d425'
    Author = 'Vivek Patel'
    Description = 'Read-only storage and service checks with plain text ticket summaries.'
    PowerShellVersion = '7.2'
    CompatiblePSEditions = @('Core')
    FunctionsToExport = @('Get-VolumeAssessment','Get-ServiceAssessment','Get-SupportSnapshot','Format-TicketSummary')
    CmdletsToExport = @()
    AliasesToExport = @()
    VariablesToExport = @()
    PrivateData = @{PSData = @{
        Tags = @('Support','Diagnostics','Storage')
        ProjectUri = 'https://github.com/Vivekp088/it-automation-toolkit'
    }}
}
