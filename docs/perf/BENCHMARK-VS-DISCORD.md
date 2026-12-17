# AkoeNet vs Discord — resource benchmark

**Status:** partial idle baseline captured (2026-12-17). Light-chat / voice not measured yet.

## Goal

Compare **idle** and **light-chat** resource use of AkoeNet Desktop vs Discord Desktop on the same machine, so efficiency claims are measurable.

## Scope (v0)

| Metric | How |
| --- | --- |
| Working set (MB) | Process private working set (sum of matching processes) |
| CPU % (1 min avg) | Sampled process CPU delta over the window |
| Optional: GPU engine | OS counters if available later |

Out of scope for this stub: network payload size, battery drain on mobile, voice/video call matrices.

## Protocol (manual)

1. Cold start each app; wait 60s for idle settle.
2. Run `scripts/perf/sample-desktop-resources.ps1` once for idle.
3. Open one text channel / DM; send 5 short messages; sample again after 60s.
4. Record OS, CPU, RAM, app versions in the results table below.

## Script

```powershell
# Windows PowerShell 5.1+ (pwsh also fine if installed)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/perf/sample-desktop-resources.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/perf/sample-desktop-resources.ps1 -DurationSec 60
```

Writes CSV rows under `docs/perf/results/` (gitignored except `.gitkeep`).  
Matcher notes: AkoeNet desktop process is `akoenet-desktop`; Discord aggregates all `Discord` processes.

## Results log

| Date | Machine | Scenario | App | Version | WorkingSetMB | CpuAvgPct | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-17 | Win11 Pro 10.0.26300 · Ryzen AI 7 350 · 31 GB | idle (~60s sample after settle) | AkoeNet | 1.5.38 desktop | 32.8 | ~0 | 1 process (`akoenet-desktop`); CSV `sample-20261217-223612` |
| 2026-12-17 | same | idle (~60s sample after settle) | Discord | 1.0.9274 | 999.4 | 1.8 | 6 processes; same CSV |

**Takeaway (idle only):** on this machine AkoeNet’s working set was ~30× smaller than Discord’s aggregate. Not a full product comparison (feature surface differs; Discord may have more background work). Re-run after light-chat before drawing product claims.

## Next steps

- Capture light-chat samples (5 messages in one channel/DM).
- Add a macOS sampler (`ps` / Activity Monitor export) if needed.
- Extend to voice room join once idle + chat baselines are stable.
