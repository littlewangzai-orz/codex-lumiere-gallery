# Run only against a ZIP you just built from the working tree.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=Split-Path -Parent $PSScriptRoot
$zip=Join-Path $root 'dist\LumiereGallery-0.2.0-beta.1-windows-x64.zip'
$hash=(Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
if([IO.File]::ReadAllText("$zip.sha256").Trim() -cne ($hash+'  '+[IO.Path]::GetFileName($zip))){
    throw 'Checksum mismatch'
}
$docs=@('docs/ARTWORKS.md','docs/ENGINE.md','docs/gallery.png','README.md','LICENSE','THIRD_PARTY_NOTICES.md')
$resources=@('catalog.json','index.html','gallery.js','gallery.css','scene.js','scene.css','zones.css',
    'canvas.html','canvas.js','dynamic-skin.js','glass.css','glass.js') | ForEach-Object { 'web/'+$_ }
$vendor=@('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll',
    'WebView2-LICENSE.txt','WebView2-NOTICE.txt')
$expected=$docs+$resources+$vendor+'LumiereGallery.exe'
$credits=[IO.File]::ReadAllLines((Join-Path $root 'docs/ARTWORKS.md'))
$images=@{}
foreach($line in $credits){
    if($line -cmatch '^([0-9a-f]{64})  (web/art/[a-z0-9-]+\.jpg)$'){
        $images.Add($Matches[2],$Matches[1])
        $expected+=$Matches[2]
    }
}
if($images.Count -ne 16){throw 'Artwork count mismatch'}
$dir=Join-Path $root ('.build\unpack-'+[guid]::NewGuid().ToString('N').Substring(0,8)+'\app')
if(Test-Path -LiteralPath $dir){throw 'Test folder exists'}
$archive=[IO.Compression.ZipFile]::OpenRead($zip)
try {
    $names=@($archive.Entries|ForEach-Object {$_.FullName})
    $delta=Compare-Object -CaseSensitive -ReferenceObject $expected -DifferenceObject $names
    if($delta -or $names.Length -ne $expected.Length){throw 'Unexpected ZIP contents'}
} finally {$archive.Dispose()}
[IO.Compression.ZipFile]::ExtractToDirectory($zip,$dir)
foreach($relative in $expected){
    $file=Join-Path $dir $relative
    $sum=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
    if($images.ContainsKey($relative) -and $sum -ne $images[$relative]){throw "Artwork changed: $relative"}
    if(($vendor -notcontains $relative) -and $relative -ne 'LumiereGallery.exe'){
        if($sum -ne (Get-FileHash -LiteralPath (Join-Path $root $relative) -Algorithm SHA256).Hash){
            throw "Source mismatch: $relative"
        }
    }
    if($relative -match '\.(html|css|js|json|md|exe|png|jpg)$'){
        $bytes=[IO.File]::ReadAllBytes($file)
        $pattern='(?i)(?:[a-z]:[\\/]+Users[\\/]|codex-clipboard-|-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_[0-9a-z_]{24,}|gh[pousr]_[a-z0-9]{32,}|sk-[0-9a-z_-]{32,})'
        if([Text.Encoding]::UTF8.GetString($bytes) -match $pattern -or [Text.Encoding]::Unicode.GetString($bytes) -match $pattern){
            throw "Potentially private string in $relative"
        }
    }
}
$notice=[IO.File]::ReadAllText((Join-Path $dir 'THIRD_PARTY_NOTICES.md'))
if(!$notice.Contains('Copyright (c) 2026 Codex Dream Skin Studio contributors') -or
    !$notice.Contains('THE SOFTWARE IS PROVIDED "AS IS"') -or
    ![IO.File]::ReadAllText((Join-Path $dir 'WebView2-LICENSE.txt')).Contains('Copyright (C) Microsoft Corporation')){
    throw 'Third-party notice missing'
}
function Test-LumiereBundle([string]$Directory,[int]$ExpectedExit){
    $app=Join-Path $Directory 'LumiereGallery.exe'
    $p=Start-Process -FilePath $app -WorkingDirectory $Directory -ArgumentList '--test' -WindowStyle Hidden -PassThru
    if(!$p.WaitForExit(30000) -or $p.ExitCode -ne $ExpectedExit){throw 'Bundle integrity check failed'}
}
Test-LumiereBundle $dir 0
$broken=Join-Path (Split-Path -Parent $dir) 'broken'
[IO.Compression.ZipFile]::ExtractToDirectory($zip,$broken)
[IO.File]::AppendAllText((Join-Path $broken 'web\glass.css'),'/* change */')
Test-LumiereBundle $broken 1
Write-Output "PASS $($expected.Count) files, 16 image hashes, notices, local strings, integrity and corrupt copy"
Write-Output "Verified app: $dir"
Write-Output "SHA256: $hash"
