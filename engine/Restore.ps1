[CmdletBinding()]
param([switch]$DryRun, [switch]$TestStore)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$restore=$true
. (Join-Path $PSScriptRoot 'Store.ps1')
Invoke-LumiereOperation
