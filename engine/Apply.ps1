[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9-]{1,30}$')][string]$Id,
    [ValidateRange(0,100)][int]$Intensity=82,
    [ValidateRange(0,100)][int]$Transparency=22,
    [ValidateRange(0,100)][int]$LeftPanel=18,
    [ValidateRange(0,100)][int]$RightPanel=16,
    [ValidateRange(0,100)][int]$Reading=12,
    [ValidateRange(0,100)][int]$InputPanel=10,
    [ValidateRange(0,100)][int]$Effects=68,
    [ValidateRange(0,14)][int]$Blur=5,
    [ValidateSet('still','motion')][string]$Mode='motion',
    [ValidateSet('adaptive','native')][string]$Palette='adaptive',
    [switch]$Scheduled, [switch]$DryRun, [switch]$TestStore
)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$restore=$false
. (Join-Path $PSScriptRoot 'Store.ps1')
Invoke-LumiereOperation
