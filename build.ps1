[CmdletBinding()]
param([string]$SdkArchive)
# Windows x64, .NET Framework 4.8, Windows PowerShell 5.1 or PowerShell 7.
$ErrorActionPreference = 'Stop'
$version = '0.2.0-beta.1'
$name = "LumiereGallery-$version-windows-x64"
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$work = Join-Path $PSScriptRoot ('.build\' + [guid]::NewGuid().ToString('N').Substring(0,8))
$stage = Join-Path $work 'app'
$dist = Join-Path $PSScriptRoot 'dist'
$package = Join-Path $dist "$name.zip"
$hash = 'A570CB0767DB31C525040C4F889AA32CEDBD71FF92D5FC2E0E98B85F9530D44B'
$nuget = 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4443.33/microsoft.web.webview2.1.0.4443.33.nupkg'
Add-Type -AssemblyName System.IO.Compression.FileSystem
foreach ($folder in @($work,$stage,$dist)) { [void][IO.Directory]::CreateDirectory($folder) }
if (!$SdkArchive) {
    $SdkArchive = Join-Path $work 'webview2.zip'
    Invoke-WebRequest -UseBasicParsing -Uri $nuget -OutFile $SdkArchive
}
$SdkArchive = (Resolve-Path -LiteralPath $SdkArchive).Path
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $SdkArchive).Hash -ne $hash) { throw 'Unexpected WebView2 SDK archive' }
$archive = [IO.Compression.ZipFile]::OpenRead($SdkArchive)
try {
    $sdkFiles = @{
        'lib/net462/Microsoft.Web.WebView2.Core.dll' = 'Microsoft.Web.WebView2.Core.dll'
        'lib/net462/Microsoft.Web.WebView2.WinForms.dll' = 'Microsoft.Web.WebView2.WinForms.dll'
        'runtimes/win-x64/native/WebView2Loader.dll' = 'WebView2Loader.dll'
        'LICENSE.txt' = 'WebView2-LICENSE.txt'
        'NOTICE.txt' = 'WebView2-NOTICE.txt'
    }
    foreach ($key in $sdkFiles.Keys) {
        [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry($key),(Join-Path $stage $sdkFiles[$key]))
    }
} finally { $archive.Dispose() }

$files = @(
    'web/index.html','web/gallery.js','web/gallery.css','web/zones.css',
    'web/scene.js','web/scene.css','web/catalog.json',
    'web/dynamic-skin.js','web/canvas.html','web/canvas.js','web/glass.js','web/glass.css',
    'LICENSE','THIRD_PARTY_NOTICES.md',
    'docs/ARTWORKS.md','docs/ENGINE.md','docs/gallery.png','README.md'
)
$art = Get-Content -Encoding UTF8 -Raw -LiteralPath (Join-Path $PSScriptRoot 'web/catalog.json') | ConvertFrom-Json
if ($art.Count -ne 16) { throw 'Expected 16 catalog entries' }
$credits = [IO.File]::ReadAllLines((Join-Path $PSScriptRoot 'docs/ARTWORKS.md'))
foreach ($entry in $art) {
    if ($entry.file -cnotmatch '^[a-z0-9-]+\.jpg$' -or $entry.file -cne ($entry.id+'.jpg')) { throw 'Invalid artwork path' }
    $rel = 'web/art/' + $entry.file
    $sum = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $PSScriptRoot $rel)).Hash.ToLowerInvariant()
    if ($credits -cnotcontains "$sum  $rel") { throw "Undocumented artwork content: $rel" }
    $files += $rel
}
foreach ($rel in $files) {
    $dest = Join-Path $stage $rel
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
    [IO.File]::Copy((Join-Path $PSScriptRoot $rel),$dest)
}
$manifest = Join-Path $work 'assets.sha256'
$entries = foreach ($rel in ($files + $sdkFiles.Values | Sort-Object)) {
    if ($rel -match '^web/' -or $rel -match '\.dll$'){
        (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $stage $rel)).Hash+' '+$rel
    }
}
[IO.File]::WriteAllLines($manifest,[string[]]$entries,[Text.Encoding]::ASCII)
$exe = Join-Path $stage 'LumiereGallery.exe'
$flags = @(
    '/nologo','/codepage:65001','/target:winexe','/platform:x64','/optimize+','/debug-',
    "/win32icon:$PSScriptRoot\assets\lumiere.ico","/out:$exe",
    '/r:Microsoft.CSharp.dll','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/r:System.Web.Extensions.dll',
    "/r:$stage\Microsoft.Web.WebView2.Core.dll","/r:$stage\Microsoft.Web.WebView2.WinForms.dll",
    "/resource:$manifest,Lumiere.Assets",
    "$PSScriptRoot\src\Gallery.cs","$PSScriptRoot\src\Target.cs","$PSScriptRoot\src\Canvas.cs",
    "$PSScriptRoot\src\Composition.cs","$PSScriptRoot\src\Bundle.cs"
)
& $compiler @flags
if ($LASTEXITCODE -ne 0) { throw 'C# compilation failed' }
$test = Start-Process -FilePath $exe -ArgumentList '--test' -Wait -WindowStyle Hidden -PassThru
if ($test.ExitCode -ne 0) { throw "Catalog or scheduling test failed ($($test.ExitCode))" }
$zip = [IO.Compression.ZipFile]::Open((Join-Path $work "$name.zip"),[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($rel in ($files + $sdkFiles.Values + 'LumiereGallery.exe' | Sort-Object)) {
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $stage $rel),$rel)
    }
} finally { $zip.Dispose() }
[IO.File]::Copy((Join-Path $work "$name.zip"),$package,$true)
$digest = (Get-FileHash -Algorithm SHA256 -LiteralPath $package).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$package.sha256","$digest  $name.zip" + [Environment]::NewLine,[Text.Encoding]::ASCII)
Write-Output "App: $stage"
Write-Output "Package: $package"
Write-Output "SHA256: $digest"
