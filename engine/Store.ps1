# The gallery owns four fixed files while enabled. Every other file, including
# the original wallpaper, stays in place. No client connections or startup.
$utf8=[Text.UTF8Encoding]::new($false,$true)
[Console]::OutputEncoding=$utf8
$localRoot=if($TestStore){Join-Path $PSScriptRoot 'test-store'}else{$env:LOCALAPPDATA}
$project=Split-Path $PSScriptRoot
$skin=Join-Path $localRoot 'CodexDreamSkin'
$runtimes=Join-Path $skin 'manager-runtime'
$payload=Join-Path $runtimes '1.13.0\payload'
$directory=Join-Path $localRoot 'LumiereGalleryBeta\engine'
$active=Join-Path $skin 'active-theme'
$statePath=Join-Path $directory 'state.json'
$journalPath=Join-Path $directory 'pending.json'
$themeId='codex-lumiere-beta'
$mediaLeaf='lumiere-beta.jpg'
$stockHash='A5CE1D0AEC7AC6A4FE0F4F3DE9509C1048EF9FFE8C235144955863817CA7B4D7'
$files=[ordered]@{
    rendererHash=Join-Path $payload 'assets\renderer-inject.js'
    preferencesHash=Join-Path $skin 'theme-preferences.json'
    mediaHash=Join-Path $active $mediaLeaf
    themeHash=Join-Path $active 'theme.json'
}

function Assert-PlainPath([string]$Path) {
    $full=[IO.Path]::GetFullPath($Path)
    if($full -notmatch '^[A-Za-z]:\\'){throw 'Use a local Windows directory.'}
    while($full){
        try {
            if([IO.File]::GetAttributes($full) -band [IO.FileAttributes]::ReparsePoint){
                throw 'A symlink or junction was detected. No linked locations are supported.'
            }
        } catch [IO.FileNotFoundException] {} catch [IO.DirectoryNotFoundException] {}
        $full=[IO.Path]::GetDirectoryName($full)
    }
}
function Get-ByteHash([byte[]]$Bytes) {
    $sha=[Security.Cryptography.SHA256]::Create()
    try {return [BitConverter]::ToString($sha.ComputeHash($Bytes)).Replace('-','')}
    finally {$sha.Dispose()}
}
function Get-FileDigest([string]$Path) {
    Assert-PlainPath $Path
    if([IO.Directory]::Exists($Path)){throw 'Expected a file, found a directory.'}
    if(![IO.File]::Exists($Path)){return 'absent'}
    return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash
}
function Read-SmallJson([string]$Path) {
    Assert-PlainPath $Path
    if([IO.FileInfo]::new($Path).Length -gt 262144){throw 'Unexpectedly large configuration file.'}
    return ([IO.File]::ReadAllText($Path,$utf8) | ConvertFrom-Json)
}
function ConvertTo-GalleryBytes($Value) {
    return ,$utf8.GetBytes(($Value | ConvertTo-Json -Depth 32 -Compress))
}
function Assert-FileDigest([string]$Path,[string]$Expected) {
    if((Get-FileDigest $Path) -cne $Expected){
        throw "Unexpected version or concurrent change to $([IO.Path]::GetFileName($Path)). Kept external changes."
    }
}

# File.Replace retains the actual displaced file until its digest is checked.
# If an unrelated writer won the race, put its version back and stop.
function Set-CheckedFile([string]$Path,[string]$Before,[byte[]]$Bytes) {
    Assert-FileDigest $Path $Before
    $after=if($null -eq $Bytes){'absent'}else{Get-ByteHash $Bytes}
    if($Before -ceq $after){return}
    $temp=Join-Path ([IO.Path]::GetDirectoryName($Path)) ([Guid]::NewGuid().ToString('N').Substring(0,16)+'.new')
    $old=$temp+'.old'
    if($null -ne $Bytes){
        $stream=[IO.File]::Open($temp,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
        try {$stream.Write($Bytes,0,$Bytes.Length); $stream.Flush($true)} finally {$stream.Dispose()}
        Assert-FileDigest $temp $after
    }
    Assert-FileDigest $Path $Before
    if($Before -ceq 'absent'){[IO.File]::Move($temp,$Path)}
    else {
        if($after -ceq 'absent'){[IO.File]::Move($Path,$old)}
        else {[IO.File]::Replace($temp,$Path,$old)}
        if((Get-FileDigest $old) -cne $Before){
            Assert-FileDigest $Path $after
            if($after -ceq 'absent'){[IO.File]::Move($old,$Path)}
            else {[IO.File]::Replace($old,$Path,[NullString]::Value)}
            throw 'Concurrent change detected during commit.'
        }
        [IO.File]::Delete($old)
    }
    Assert-FileDigest $Path $after
}
function Get-Snapshot {
    $snapshot=[ordered]@{}
    foreach($key in $files.Keys){$snapshot[$key]=Get-FileDigest $files[$key]}
    return [PSCustomObject]$snapshot
}
function Assert-Snapshot($Expected) {
    foreach($key in $files.Keys){Assert-FileDigest $files[$key] $Expected.$key}
}
function Assert-Engine {
    foreach($legacy in @('CodexLumiere','Programs\CodexLumiere')){
        $folder=Join-Path $localRoot $legacy
        Assert-PlainPath $folder
        if(Test-Path -LiteralPath $folder){throw 'Private gallery detected. This beta will not modify it.'}
    }
    Assert-PlainPath $directory
    Assert-PlainPath $payload
    Assert-PlainPath $active
    if(![IO.Directory]::Exists($active) -or ![IO.Directory]::Exists($payload)){
        throw 'Codex Dynamic Skin 1.13.0 with an active theme is required.'
    }
    foreach($other in [IO.Directory]::GetDirectories($runtimes)){
        if([IO.Path]::GetFileName($other) -cne '1.13.0'){throw 'Multiple engine versions detected. No changes made.'}
    }
    $pins=@{
        'injector.mjs'='DF22135796F423199094AA190812C8DB507B2660F8F81892B362F70C8D592AEC'
        'common-windows.ps1'='81856B23E093A509000EC2E9CB2CC5EA46D3919A89374D38F2933A31B4117228'
        'theme-windows.ps1'='0A97120E2F449593B9B83E8DD5E1F9937CA96024381EF4E1AC725EA413A9DCC0'
    }
    foreach($pin in $pins.Keys){Assert-FileDigest (Join-Path $payload "scripts\$pin") $pins[$pin]}
}
function Get-BackupDirectory([string]$BackupId) {
    if($BackupId -cnotmatch '^[a-f0-9]{32}$'){throw 'Invalid backup identifier.'}
    $path=Join-Path $directory "backups\$BackupId"
    Assert-PlainPath $path
    return $path
}
function Get-OriginalMedia($Theme) {
    if($Theme.id -like 'codex-lumiere*' -or $Theme.statusText -like 'LUMIERE/*'){
        throw 'Found another gallery without a matching beta backup.'
    }
    if($Theme.image -cnotmatch '^[a-zA-Z0-9_-][a-zA-Z0-9_. -]{0,150}\.(jpg|jpeg|webp|png|gif|mp4|webm)$' -or
       $Theme.image -ieq $mediaLeaf -or $Theme.media.source -or $Theme.media.type -eq 'scene'){
        throw 'Choose a standard local wallpaper in Dynamic Skin before enabling the beta.'
    }
    $imagePath=Join-Path $active $Theme.image
    Assert-PlainPath $imagePath
    if(![IO.File]::Exists($imagePath)){throw 'Original theme media is missing.'}
    return $imagePath
}
function Save-Baseline([string]$Backup,$Snapshot,[string]$OriginalMedia) {
    if(Test-Path -LiteralPath $Backup){throw 'Backup already exists.'}
    $null=[IO.Directory]::CreateDirectory($Backup)
    Assert-PlainPath $Backup
    foreach($key in $files.Keys){
        if($Snapshot.$key -ceq 'absent'){continue}
        $copy=Join-Path $Backup "$key.original"
        [IO.File]::Copy($files[$key],$copy)
        Assert-FileDigest $copy $Snapshot.$key
    }
    $copy=Join-Path $Backup 'wallpaper.original'
    [IO.File]::Copy($OriginalMedia,$copy)
    $imageHash=Get-FileDigest $copy
    Assert-FileDigest $OriginalMedia $imageHash
    $base=[ordered]@{schemaVersion=1; original=$Snapshot; wallpaperHash=$imageHash}
    $bytes=ConvertTo-GalleryBytes $base
    Set-CheckedFile (Join-Path $Backup 'baseline.json') 'absent' $bytes
    return Get-ByteHash $bytes
}
function Read-Baseline($Record) {
    $backup=Get-BackupDirectory $Record.backupId
    $path=Join-Path $backup 'baseline.json'
    Assert-FileDigest $path $Record.baselineHash
    $base=Read-SmallJson $path
    if($base.schemaVersion -ne 1 -or $base.original.rendererHash -cne $stockHash -or
       $base.original.mediaHash -cne 'absent'){throw 'Invalid baseline.'}
    foreach($key in $files.Keys){
        Assert-FileDigest (Join-Path $backup "$key.original") $base.original.$key
    }
    $image=Get-OriginalMedia (Read-SmallJson (Join-Path $backup 'themeHash.original'))
    Assert-FileDigest (Join-Path $backup 'wallpaper.original') $base.wallpaperHash
    Assert-FileDigest $image $base.wallpaperHash
    return $base.original
}

function New-PreferenceBytes($Snapshot) {
    if($Snapshot.preferencesHash -ceq 'absent'){
        $prefs=[PSCustomObject]@{schemaVersion=1;themes=[PSCustomObject]@{}}
    } else {
        $prefs=Read-SmallJson $files.preferencesHash
        if($prefs.schemaVersion -ne 1 -or $prefs.themes -isnot [PSCustomObject]){
            throw 'Unsupported theme preferences.'
        }
        if($prefs.themes.PSObject.Properties['codex-lumiere']){
            throw 'Private gallery preferences detected.'
        }
    }
    $prefs.themes | Add-Member -NotePropertyName $themeId -NotePropertyValue ([PSCustomObject]@{transparency=$Transparency}) -Force
    $bytes=ConvertTo-GalleryBytes $prefs
    if($bytes.Length -gt 262144){throw 'Theme preferences are too large.'}
    return ,$bytes
}
function Get-Artwork {
    $catalog=Read-SmallJson (Join-Path $project 'web\catalog.json')
    $rows=@($catalog | Where-Object {$_.id -ceq $Id})
    if($rows.Count -ne 1 -or $Id -cnotmatch '^[a-z0-9-]{1,30}$'){throw 'Unknown painting.'}
    $row=$rows[0]
    if($row.file -cne "$Id.jpg"){throw 'Invalid artwork filename.'}
    $path=Join-Path $project "web\art\$Id.jpg"
    Assert-PlainPath $path
    $length=[IO.FileInfo]::new($path).Length
    if($length -lt 4 -or $length -gt 33554432){throw 'Invalid artwork size.'}
    $jpeg=[IO.File]::ReadAllBytes($path)
    if($jpeg[0] -ne 255 -or $jpeg[1] -ne 216 -or $jpeg[-2] -ne 255 -or $jpeg[-1] -ne 217){
        throw 'Only JPEG artwork is supported.'
    }
    $name=$row.artist+' '+[char]0x00B7+' '+$row.title
    $layout=if($Palette -eq 'adaptive'){'full'}else{'wallpaper-only'}
    $motion=[int]($Mode -eq 'motion' -and $Effects -gt 0 -and $layout -eq 'full')
    $status="LUMIERE/2/$Id/$LeftPanel/$RightPanel/$Reading/$InputPanel/$Effects/$Blur/$motion"
    $frame=@{mode='cover';x=0.5;y=0.5;zoom=1.0}
    if($Id -eq 'starry-night'){$frame.y=0.28}
    if($Id.StartsWith('mucha-') -or $Id -in @('cafe-terrace','sunflowers')){$frame.mode='contain'}
    $theme=[ordered]@{
        id=$themeId;schemaVersion=1;name=$name;ui=$layout;appearance='none';image=$mediaLeaf
        statusText=$status;brandSubtitle='LUMIERE GALLERY';tagline=$row.original+'  /  '+$row.year;quote=$name
        art=@{focusX=0.5;focusY=0.5;safeArea='auto';taskMode='ambient'}
        media=@{type='image';opacity=$Intensity/100.0;playbackRate=1}
        wallpaperFraming=$frame
    }
    return @{theme=$theme;image=$jpeg}
}
function Write-Operation([string]$StateDigest,$Record,$Before,$After,$Content,[string]$PendingDigest) {
    Assert-Engine
    Assert-Snapshot $Before
    Assert-FileDigest $statePath $StateDigest
    Assert-FileDigest $journalPath $PendingDigest
    if($PendingDigest -ceq 'absent'){
        $journal=ConvertTo-GalleryBytes ([ordered]@{
            schemaVersion=1;backupId=$Record.backupId;baselineHash=$Record.baselineHash
            before=$Before;after=$After
        })
        Set-CheckedFile $journalPath 'absent' $journal
        $PendingDigest=Get-ByteHash $journal
    }
    $keys=if($restore){@('themeHash','rendererHash','preferencesHash','mediaHash')}else{$files.Keys}
    foreach($key in $keys){
        Set-CheckedFile $files[$key] $Before.$key $Content[$key]
    }
    Assert-Snapshot $After
    $marker=$null
    if(!$restore){$marker=ConvertTo-GalleryBytes $Record}
    Set-CheckedFile $statePath $StateDigest $marker
    Set-CheckedFile $journalPath $PendingDigest $null
}
function Invoke-GalleryRestore([string]$StateDigest,[string]$PendingDigest,$Snapshot,$Record) {
    $pending=$null
    if($PendingDigest -cne 'absent'){
        $pending=Read-SmallJson $journalPath
        if($pending.schemaVersion -ne 1 -or ($Record -and $Record.backupId -cne $pending.backupId)){
            throw 'Ambiguous pending operation. No changes made.'
        }
        $Record=$pending
    } elseif(!$Record){throw 'No gallery backup is currently active.'}
    $original=Read-Baseline $Record
    $backup=Get-BackupDirectory $Record.backupId
    $content=@{}
    foreach($key in $files.Keys){
        # The upstream manager may already have restored an original file.
        # Accept only verified baseline or known in-transaction versions.
        $allowed=@($original.$key)
        if($pending){$allowed+=@($pending.before.$key,$pending.after.$key)}
        else {$allowed+=$Record.$key}
        if($Snapshot.$key -cnotin $allowed){
            throw "Unexpected version or concurrent change to $([IO.Path]::GetFileName($files[$key])). Backup retained."
        }
        if($original.$key -cne 'absent'){
            $content[$key]=[IO.File]::ReadAllBytes((Join-Path $backup "$key.original"))
            if((Get-ByteHash $content[$key]) -cne $original.$key){throw 'Backup changed.'}
        }
    }
    if(!$DryRun){Write-Operation $StateDigest $Record $Snapshot $original $content $PendingDigest}
    return [ordered]@{ok=$true;dryRun=[bool]$DryRun;restored=(!$DryRun);backupId=$Record.backupId}
}
function Invoke-GalleryApply([string]$StateDigest,$Snapshot,$Record) {
    if($Record){
        Assert-Snapshot $Record
        $null=Read-Baseline $Record
        $backupId=$Record.backupId
        $baselineHash=$Record.baselineHash
        $source=Join-Path (Get-BackupDirectory $backupId) 'rendererHash.original'
        if((Read-SmallJson $files.themeHash).id -cne $themeId){throw 'EXTERNAL_THEME'}
    } else {
        if($Scheduled){throw 'EXTERNAL_THEME'}
        if($Snapshot.rendererHash -cne $stockHash -or $Snapshot.mediaHash -cne 'absent'){
            throw 'Unknown renderer or conflicting gallery files. No changes made.'
        }
        $originalMedia=Get-OriginalMedia (Read-SmallJson $files.themeHash)
        $backupId=[Guid]::NewGuid().ToString('N')
        $source=$files.rendererHash
    }
    $art=Get-Artwork
    $stock=[IO.File]::ReadAllBytes($source)
    if((Get-ByteHash $stock) -cne $stockHash){throw 'Expected the original Dynamic Skin 1.13.0 renderer.'}
    $content=@{
        rendererHash=$stock;preferencesHash=New-PreferenceBytes $Snapshot
        mediaHash=$art.image;themeHash=ConvertTo-GalleryBytes $art.theme
    }
    if($Palette -eq 'adaptive'){
        foreach($file in @('web\scene.js','web\scene.css','engine\adapter.js','engine\shell.css','engine\Render.ps1')){
            Assert-PlainPath (Join-Path $project $file)
        }
        $content.rendererHash=$utf8.GetBytes((& (Join-Path $PSScriptRoot 'Render.ps1') -Original $source))
    }
    $next=[ordered]@{schemaVersion=1;themeId=$themeId;backupId=$backupId;mediaFile=$mediaLeaf}
    foreach($key in $files.Keys){$next[$key]=Get-ByteHash $content[$key]}
    Assert-Snapshot $Snapshot
    if(!$DryRun){
        if(!$Record){$baselineHash=Save-Baseline (Get-BackupDirectory $backupId) $Snapshot $originalMedia}
        $next.baselineHash=$baselineHash
        Write-Operation $StateDigest $next $Snapshot $next $content 'absent'
    }
    return [ordered]@{
        ok=$true;dryRun=[bool]$DryRun;name=$art.theme.name;file=$mediaLeaf;mode='image'
        intensity=$Intensity;transparency=$Transparency;display=$art.theme.statusText
        rendererHash=$next.rendererHash;themeHash=$next.themeHash
    }
}
function Invoke-LumiereOperation {
    # Participate in the existing manager's single-writer protocol. Test
    # fixtures deliberately do not acquire the installed manager's mutex.
    $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    $name=if($TestStore){"Local\LumiereBeta.Test.$sid"}else{"Local\CodexDreamSkin.$sid.Operation"}
    $mutex=[Threading.Mutex]::new($false,$name)
    $held=$false
    try {
        try {$held=$mutex.WaitOne(0)} catch [Threading.AbandonedMutexException] {$held=$true}
        if(!$held){throw 'Codex Dynamic Skin is busy. Retry after it finishes.'}
        Assert-Engine
        $stateDigest=Get-FileDigest $statePath
        $pendingDigest=Get-FileDigest $journalPath
        $record=$null
        if($stateDigest -cne 'absent'){
            $record=Read-SmallJson $statePath
            if($record.schemaVersion -ne 1 -or $record.themeId -cne $themeId -or $record.mediaFile -cne $mediaLeaf){
                throw 'Unrecognized gallery state.'
            }
        }
        $snapshot=Get-Snapshot
        if($restore){$result=Invoke-GalleryRestore $stateDigest $pendingDigest $snapshot $record}
        else {
            if($pendingDigest -cne 'absent'){throw 'Incomplete previous operation. Run Restore first.'}
            if((Get-FileDigest (Join-Path $active 'theme.css')) -cne 'absent'){
                throw 'Choose a theme without custom CSS before enabling the gallery.'
            }
            $result=Invoke-GalleryApply $stateDigest $snapshot $record
        }
        $result | ConvertTo-Json -Depth 4 -Compress
    } finally {
        if($held){$mutex.ReleaseMutex()}
        $mutex.Dispose()
    }
}
