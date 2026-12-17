# AkoeNet vs Discord — resource benchmark stub

**Status:** scaffold only (P0 audit follow-up). Not a full study yet.

## Goal

Compare **idle** and **light-chat** resource use of AkoeNet Desktop vs Discord Desktop on the same machine, so efficiency claims are measurable.

## Scope (v0)

| Metric | How |
| --- | --- |
| Working set (MB) | Process private working set |
| CPU % (1 min avg) | Sampled process CPU |
| Optional: GPU engine | OS counters if available later |

Out of scope for this stub: network payload size, battery drain on mobile, voice/video call matrices.

## Protocol (manual)

1. Cold start each app; wait 60s for idle settle.
2. Run `scripts/perf/sample-desktop-resources.ps1` once for idle.
3. Open one text channel / DM; send 5 short messages; sample again after 60s.
4. Record OS, CPU, RAM, app versions in the results table below.

## Script

```powershell
pwsh -File scripts/perf/sample-desktop-resources.ps1
pwsh -File scripts/perf/sample-desktop-resources.ps1 -DurationSec 60
```

Writes CSV rows under `docs/perf/results/` (gitignored except `.gitkeep`).

## Results log

| Date | Machine | Scenario | App | Version | WorkingSetMB | CpuAvgPct | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| — | — | idle | AkoeNet | — | — | — | stub |
| — | — | idle | Discord | — | — | — | stub |

## Next steps

- Capture first real idle samples on a Windows reference laptop.
- Add a macOS sampler (`ps` / Activity Monitor export) if needed.
- Extend to voice room join once idle baseline is stable.
