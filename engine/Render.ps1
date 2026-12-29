# Run locally against one specific stock file. Never ship engine source.
param([string]$Original)
$ErrorActionPreference='Stop'
$renderer = @{Text=[IO.File]::ReadAllText($Original)}
$Gallery = Split-Path $PSScriptRoot
function Add-LumiereBlock([string]$Target,[string]$Block){
  $n=$renderer.Text.IndexOf($Target,[StringComparison]::Ordinal)
  if($n -lt 0 -or $n -ne $renderer.Text.LastIndexOf($Target,[StringComparison]::Ordinal)){throw "Ambiguous adapter anchor $Target"}
  $renderer.Text=$renderer.Text.Insert($n,$Block+[Environment]::NewLine)
}
$pieces=@('web\scene.js','engine\adapter.js')|ForEach-Object {[IO.File]::ReadAllText((Join-Path $Gallery $_))}
$styles=@('web\scene.css','engine\shell.css')|ForEach-Object {[IO.File]::ReadAllText((Join-Path $Gallery $_))}
$preface=($pieces -join [Environment]::NewLine)+[Environment]::NewLine+@'
  const lumiereV2 = THEME.id === "codex-lumiere-beta" && UI_MODE === "full"
    ? attachLumiere(THEME, UI_MODE) : null;
  if (lumiereV2) {
    // Resolve upstream channel references against the animated palette too.
    const tokens = {bg:'base',panel:'base','panel-2':'rail',accent:'link',text:'ink',muted:'ink'};
    cssText = cssText.replace(/rgb\(var\(--ds-(bg|panel-2|panel|accent|text|muted)-rgb\)/g,
      (_,key) => 'rgb(from var(--ds-lm-'+tokens[key]+') r g b');
    cssText += "\n" + __LUMIERE_STYLES__;
  }
  function lm2Sync(node,layout) {
    if(!lumiereV2)return;
    try {
      lumiereV2.sync(node, covered || battery && performanceMode === "saver", videoConfig.wallpaperReveal, layout);
      lumiereV2.blend(outgoing);
    }
    catch { lumiereV2.clean(); }
  }
'@
$preface=$preface.Replace('__LUMIERE_STYLES__',(($styles -join [Environment]::NewLine)|ConvertTo-Json -Compress))
# Share the host's structural predicate cache.
$predicates=($renderer.Text -split [char]10 | Where-Object { $_.StartsWith('  const CSS_PREDICATES = ') })
$known=($predicates.Substring($predicates.IndexOf('[')) | ConvertFrom-Json).selector
foreach($match in [regex]::Matches(($styles -join [Environment]::NewLine),':has\([^()]+\)')){
  if($match.Value -cnotin $known){throw "Uncached CSS predicate $($match.Value)"}
}
Add-LumiereBlock '  const CSS_PREDICATES = ' $preface
Add-LumiereBlock '  let inheritedSheet = previous?.styleRevision === STYLE_REVISION' '  if (lumiereV2?.reduced()) removeOutgoing();'
Add-LumiereBlock '    if (state?.installToken === installToken) state.scope = scope;' '    if(lumiereV2) scope.lumiere = lumiereV2.health;'
Add-LumiereBlock '    const animation = layer.animate([{opacity:layer.style.opacity}' '    lumiereV2?.blend(layer);'
Add-LumiereBlock '    layer.fadeAnimation = animation;' '    lumiereV2?.fadeTone(layer,animation);'
Add-LumiereBlock '    if (scopePass) refreshScope();' '    lm2Sync(root, partPass || scopePass || rootPass);'
Add-LumiereBlock '    return numeric;' '    lm2Sync(root, false);'
$newline=if($renderer.Text.Contains("    sourceBlob = null;"+[char]13+[char]10)){[Environment]::NewLine}else{[string][char]10}
Add-LumiereBlock (@('    sourceBlob = null;','    mediaTransfer = null;','    removeOutgoing();') -join $newline) '    lumiereV2?.clean();'
return $renderer.Text
