BeforeAll {
    Import-Module "$PSScriptRoot/../Support.psm1" -Force
}
Describe 'Storage and service policy' {
    It 'Uses full precision at the boundary' {
        (Get-VolumeAssessment 100000 14999).Status | Should -Be 'Review'
    }
    It 'Includes the exact threshold' {
        (Get-VolumeAssessment 100 15).Status | Should -Be 'OK'
    }
    It 'Keeps impossible readings unknown' {
        (Get-VolumeAssessment 100 101).Status | Should -Be 'Unknown'
    }
    It 'Does not infer a service is running from missing data' {
        (Get-ServiceAssessment @('Print') @{}).Status | Should -Be 'Unknown'
    }
}
