<#
.SYNOPSIS
  Sample working set + CPU for AkoeNet / Discord desktop processes.
.DESCRIPTION
  Lightweight Windows stub for docs/perf/BENCHMARK-VS-DISCORD.md.
  Does not attach debuggers or inject into targets — read-only process counters.
  Run with Windows PowerShell 5.1+ or pwsh. Matches akoenet-desktop and Discord.
#>
param(
  [int]$DurationSec = 10,
  [int]$IntervalMs = 1000,
  [string]$OutDir = ""
)

$ErrorActionPreference = 'Stop'
if (-not $OutDir) {
  $OutDir = Join-Path $PSScriptRoot '..\..\docs\perf\results'
}
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$patterns = @(
  @{ Label = 'AkoeNet'; Match = 'akoenet|AkoeNet' },
  @{ Label = 'Discord'; Match = '^Discord$' }
)

function Get-TargetProcesses([string]$Match) {
  Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.ProcessName -match $Match
  }
}

$deadline = [datetime]::UtcNow.AddSeconds([math]::Max(1, $DurationSec))
$samples = @{}
foreach ($p in $patterns) { $samples[$p.Label] = [System.Collections.Generic.List[object]]::new() }

while ([datetime]::UtcNow -lt $deadline) {
  foreach ($p in $patterns) {
    $procs = @(Get-TargetProcesses $p.Match)
    if ($procs.Count -eq 0) { continue }
    $ws = ($procs | Measure-Object -Property WorkingSet64 -Sum).Sum
    $cpu = ($procs | Measure-Object -Property CPU -Sum).Sum
    $samples[$p.Label].Add([pscustomobject]@{
      Ts = [datetime]::UtcNow.ToString('o')
      WorkingSetBytes = [int64]$ws
      CpuSeconds = [double]$cpu
      ProcessCount = $procs.Count
    })
  }
  Start-Sleep -Milliseconds $IntervalMs
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$rows = @()
foreach ($p in $patterns) {
  $list = $samples[$p.Label]
  if ($list.Count -eq 0) {
    Write-Host "$($p.Label): no matching process"
    continue
  }
  $avgWs = ($list | Measure-Object -Property WorkingSetBytes -Average).Average
  $firstCpu = $list[0].CpuSeconds
  $lastCpu = $list[$list.Count - 1].CpuSeconds
  $elapsed = [math]::Max(0.001, ([datetime]$list[$list.Count - 1].Ts - [datetime]$list[0].Ts).TotalSeconds)
  $cpuPct = if ($list.Count -gt 1) { (($lastCpu - $firstCpu) / $elapsed) * 100.0 } else { 0 }
  $row = [pscustomobject]@{
    Timestamp = $stamp
    App = $p.Label
    Samples = $list.Count
    WorkingSetMB = [math]::Round($avgWs / 1MB, 1)
    CpuAvgPctApprox = [math]::Round($cpuPct, 2)
    ProcessCount = $list[$list.Count - 1].ProcessCount
  }
  $rows += $row
  Write-Host ("{0}: WorkingSetMB={1} CpuAvgPctApprox={2} samples={3}" -f $row.App, $row.WorkingSetMB, $row.CpuAvgPctApprox, $row.Samples)
}

if ($rows.Count -eq 0) {
  Write-Host 'No target processes found. Start AkoeNet and/or Discord, then re-run.'
  exit 1
}

$csv = Join-Path $OutDir "sample-$stamp.csv"
$rows | Export-Csv -NoTypeInformation -Path $csv
Write-Host "Wrote $csv"
