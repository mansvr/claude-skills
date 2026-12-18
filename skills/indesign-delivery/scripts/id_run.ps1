<#
  id_run.ps1 - InDesign bridge (COM + ExtendScript)
  Usage:
    powershell -File id_run.ps1 -Script path\to\file.jsx [-ArgsJson '{"k":"v"}']
    powershell -File id_run.ps1 -Code 'app.documents.length'
  The JSX's last expression value is returned. Scripts that want structured
  output should end with `JSON_stringify(obj)` (see lib.jsxinc).
  Output: one JSON line {ok, result, error, ms}
#>
param(
  [string]$Script,
  [string]$Code,
  [string]$ArgsJson = "{}",
  [string]$ArgsFile,   # alternative to -ArgsJson: path to a .json file (avoids shell quoting issues)
  [string]$ProgId = "InDesign.Application.2026"
)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$lib  = Join-Path $here "lib.jsxinc"
$sw = [Diagnostics.Stopwatch]::StartNew()

function Out-Result($ok, $result, $err) {
  $o = [ordered]@{ ok = $ok; result = $result; error = $err; ms = $sw.ElapsedMilliseconds }
  $o | ConvertTo-Json -Depth 4 -Compress
}

try {
  if ($Script) { $body = Get-Content -Raw -Encoding UTF8 $Script }
  elseif ($Code) { $body = $Code }
  else { throw "Pass -Script or -Code" }

  if ($ArgsFile) { $ArgsJson = (Get-Content -Raw -Encoding UTF8 $ArgsFile).Trim() }
  $ArgsJson = $ArgsJson -replace "`r?`n", " "
  $libSrc = Get-Content -Raw -Encoding UTF8 $lib
  # Wrap: lib + args + user code inside try so JSX errors come back as text
  $argsEsc = $ArgsJson.Replace('\','\\').Replace("'","\'")
  $wrapped = @"
$libSrc
var ARGS = JSON_parse('$argsEsc');
(function(){
  var __prev = app.scriptPreferences.userInteractionLevel;
  app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
  try {
    var __r = (function(){
$body
    })();
    return 'OK:' + (__r === undefined ? '' : String(__r));
  } catch (e) {
    return 'ERR:' + e.toString() + (e.line ? ' (line ' + (e.line) + ')' : '');
  } finally {
    app.scriptPreferences.userInteractionLevel = __prev;
  }
})();
"@
  $tmp = Join-Path $env:TEMP ("id_bridge_" + [guid]::NewGuid().ToString("N") + ".jsx")
  [IO.File]::WriteAllText($tmp, $wrapped, (New-Object Text.UTF8Encoding $true))

  $id = New-Object -ComObject $ProgId
  $raw = $id.DoScript($tmp, 1246973031)   # ScriptLanguage.JAVASCRIPT
  Remove-Item $tmp -ErrorAction SilentlyContinue
  $raw = [string]$raw
  if ($raw.StartsWith("ERR:")) { Out-Result $false $null $raw.Substring(4) }
  elseif ($raw.StartsWith("OK:")) { Out-Result $true $raw.Substring(3) $null }
  else { Out-Result $true $raw $null }
}
catch {
  Out-Result $false $null $_.Exception.Message
}
