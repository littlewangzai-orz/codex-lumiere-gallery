[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$AppDir)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$app=(Resolve-Path -LiteralPath $AppDir).Path
if(!$app.StartsWith((Join-Path $root '.build\'),[StringComparison]::OrdinalIgnoreCase)){
    throw 'Use the app directory printed by build.ps1'
}
$compiler=Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$flags=@(
    '/nologo','/target:exe','/platform:x64','/codepage:65001','/main:CanvasTests',
    "/out:$app\CanvasTests.exe",'/r:Microsoft.CSharp.dll','/r:System.Drawing.dll',
    '/r:System.Windows.Forms.dll','/r:System.Web.Extensions.dll',
    "/r:$app\Microsoft.Web.WebView2.Core.dll","/r:$app\Microsoft.Web.WebView2.WinForms.dll",
    "$root\src\Gallery.cs","$root\src\Target.cs","$root\src\Composition.cs","$root\src\Canvas.cs","$root\src\Bundle.cs",
    "$PSScriptRoot\CanvasTests.cs"
)
& $compiler @flags
if ($LASTEXITCODE -ne 0) { throw 'Test compile failed' }
& (Join-Path $app 'CanvasTests.exe')
if ($LASTEXITCODE -ne 0) { throw 'Canvas verification failed' }
