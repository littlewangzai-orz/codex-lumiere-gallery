# Offline integration test. Supply a pristine upstream payload and a private,
# local scratch directory outside the repository. The scratch tree is retained.
param(
    [Parameter(Mandatory=$true)][string]$Payload,
    [Parameter(Mandatory=$true)][string]$Scratch
)
$ErrorActionPreference='Stop'
$Payload=(Resolve-Path -LiteralPath $Payload).Path
$Scratch=(Resolve-Path -LiteralPath $Scratch).Path
$root=Join-Path $Scratch ('lm-'+[Guid]::NewGuid().ToString('N').Substring(0,10))
if($root.Length -gt 114){throw 'Choose a shorter scratch directory for Windows PowerShell.'}
if(Test-Path -LiteralPath $root){throw 'Unexpected scratch directory collision.'}
$engine=Join-Path $root 'engine'
$store=Join-Path $engine 'test-store'
$skin=Join-Path $store 'CodexDreamSkin'
$copy=Join-Path $skin 'manager-runtime\1.13.0\payload'
$active=Join-Path $skin 'active-theme'
$state=Join-Path $store 'LumiereGalleryBeta\engine'
$web=Join-Path (Split-Path $PSScriptRoot) 'web'
$null=New-Item -ItemType Directory -Path "$copy\scripts","$copy\assets","$root\web\art",$active
foreach($file in @('Store.ps1','Apply.ps1','Restore.ps1','Render.ps1','adapter.js','shell.css')){
    Copy-Item -LiteralPath "$PSScriptRoot\$file" -Destination $engine
}
foreach($file in @('scene.css','scene.js','catalog.json')){
    Copy-Item -LiteralPath "$web\$file" -Destination "$root\web"
}
foreach($file in @('injector.mjs','common-windows.ps1','theme-windows.ps1')){
    Copy-Item -LiteralPath "$Payload\scripts\$file" -Destination "$copy\scripts"
}
$renderer="$copy\assets\renderer-inject.js"
Copy-Item -LiteralPath "$Payload\assets\renderer-inject.js" -Destination $renderer
$catalog=Get-Content -LiteralPath "$web\catalog.json" -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($art in $catalog){
    if($art.file -cnotmatch '^[a-z0-9-]+\.jpg$'){throw 'Invalid filename.'}
    Copy-Item -LiteralPath "$web\art\$($art.file)" -Destination "$root\web\art"
}
$theme="$active\theme.json"
$prefs="$skin\theme-preferences.json"
Copy-Item -LiteralPath "$web\art\almond.jpg" -Destination "$active\user.jpg"
[IO.File]::WriteAllText($theme,'{"schemaVersion":1,"id":"previous","image":"user.jpg"}')
[IO.File]::WriteAllText($prefs,'{"schemaVersion":1,"themes":{"previous":{"transparency":51}}}')
function Get-OriginalDigests {
    return (Get-FileHash -LiteralPath $theme,$renderer,$prefs,"$active\user.jpg").Hash -join ';'
}
function Assert-Rejected([scriptblock]$Operation,[string]$Reason) {
    try { $null=& $Operation }
    catch {
        if($_.Exception.Message -notlike "*$Reason*"){throw}
        return
    }
    throw "Expected refusal for $Reason."
}
$before=Get-OriginalDigests
$apply="$engine\Apply.ps1"
$undo="$engine\Restore.ps1"
foreach($art in $catalog){
    $null=& $apply -TestStore -DryRun -Id $art.id
}
Assert-Rejected {& $apply -TestStore -Scheduled -Id almond} 'EXTERNAL_THEME'
if((Test-Path -LiteralPath $state) -or (Get-OriginalDigests) -cne $before){throw 'Dry run wrote files.'}
$null=& $apply -TestStore -Id almond -LeftPanel 37 -Reading 8
$switched=& $apply -TestStore -Scheduled -Id starry-night | ConvertFrom-Json
if($switched.display -notlike 'LUMIERE/2/starry-night/*/1'){throw 'Motion disabled.'}
$null=& $apply -TestStore -Id almond -Palette native
if((Get-FileHash $renderer).Hash -cne (Get-FileHash "$Payload\assets\renderer-inject.js").Hash){throw 'Native renderer mismatch.'}
$null=& $undo -TestStore -DryRun
$null=& $undo -TestStore
if((Get-OriginalDigests) -cne $before -or (Test-Path "$active\lumiere-beta.jpg")){throw 'Restore failed.'}

# Simulate a locked file part-way through a first apply, then a fresh process
# restoring the pre-gallery state. Nothing in the installed runtime is touched.
$lock=[IO.File]::Open($theme,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::Read)
try {
    $aborted=$false
    try {$null=& $apply -TestStore -Id almond} catch {$aborted=$true}
    if(!$aborted -or !(Test-Path "$state\pending.json")){throw 'Transaction did not stop at locked theme.'}
} finally {$lock.Dispose()}
Assert-Rejected {& $apply -TestStore -Id almond} 'Incomplete previous operation'
$null=& $undo -TestStore
if((Get-OriginalDigests) -cne $before){throw 'Interrupted restore failed.'}

# The manager can restore just its stock renderer. A read lock verifies
# that rollback skips this exact file while recovering the other entries.
$null=& $apply -TestStore -Id starry-night
[IO.File]::AppendAllText($renderer,' ')
Assert-Rejected {& $undo -TestStore -DryRun} 'renderer-inject.js'
Assert-Rejected {& $undo -TestStore} 'renderer-inject.js'
Copy-Item -LiteralPath "$Payload\assets\renderer-inject.js" -Destination $renderer -Force
Assert-Rejected {& $apply -TestStore -Scheduled -Id almond} 'concurrent change'
$lock=[IO.File]::Open($renderer,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::Read)
try {
    $null=& $undo -TestStore -DryRun
    $null=& $undo -TestStore
} finally {$lock.Dispose()}
if((Get-OriginalDigests) -cne $before -or (Test-Path "$state\state.json") -or (Test-Path "$active\lumiere-beta.jpg")){
    throw 'Partial manager restore was not completed.'
}

$null=& $apply -TestStore -Id almond
[IO.File]::AppendAllText($prefs,' ')
$changed=Get-OriginalDigests
Assert-Rejected {& $undo -TestStore} 'concurrent change'
Assert-Rejected {& $apply -TestStore -Scheduled -Id almond} 'concurrent change'
if((Get-OriginalDigests) -cne $changed){throw 'External edit was overwritten.'}
[IO.File]::AppendAllText("$copy\scripts\injector.mjs",' ')
Assert-Rejected {& $apply -TestStore -Id almond} 'injector.mjs'
$null=New-Item -ItemType Directory -Path "$store\CodexLumiere"
Assert-Rejected {& $apply -TestStore -Id almond} 'Private gallery'
[PSCustomObject]@{passed=$true;artworks=$catalog.Count;fixture=$root}
