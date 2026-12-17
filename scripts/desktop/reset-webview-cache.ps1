<#
.SYNOPSIS
  Clears AkoeNet WebView2 GPU/shader caches that can leave a blank white window on Windows.
.DESCRIPTION
  Symptom: title bar "AkoeNet" but white content; WebView2 browser process huge (~GBs)
  and no --type=renderer child. Common on AMD iGPU after GPU process crashes.
#>
$ErrorActionPreference = 'Stop'

Get-Process akoenet-desktop -ErrorAction SilentlyContinue | Stop-Process -Force
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'com\.dakinis\.akoenet' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1

$base = Join-Path $env:LOCALAPPDATA 'com.dakinis.akoenet\EBWebView'
$dirs = @(
  'GPUCache',
  'GPUPersistentCache',
  'GrShaderCache',
  'ShaderCache',
  'DawnGraphiteCache',
  'DawnWebGPUCache'
)

if (-not (Test-Path $base)) {
  Write-Host "No WebView profile at $base"
  exit 0
}

foreach ($name in $dirs) {
  $p = Join-Path $base $name
  if (Test-Path $p) {
    Remove-Item -LiteralPath $p -Recurse -Force
    Write-Host "cleared $name"
  }
}

Write-Host @"

Done. Reopen AkoeNet from the Start menu.
If it is still white, launch once with software GPU:

  `$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--disable-gpu'
  Start-Process 'C:\Program Files\AkoeNet\akoenet-desktop.exe'

"@
