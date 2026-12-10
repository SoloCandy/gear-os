# GEAR.OS — Inputs and Outputs

Every input, what it feeds, and what the output panel shows. The math behind them is in
[METHOD.md](METHOD.md).

## Inputs

| Input | Notes |
|---|---|
| Max RPM (Redline) | |
| Peak HP RPM | AUTO defaults to 90% of Max RPM if you don't know the exact figure |
| Peak Torque RPM | AUTO defaults to 65% of Max RPM if you don't know the exact figure |
| Gear Count | 2–10 |
| Desired Top Speed | mph or km/h (IMP/MET toggle), at Max RPM in top gear |
| Tire Radius | A **TIRE SIZE / RADIUS (mm)** toggle switches which of the two is shown. TIRE SIZE (default): e.g. `255/40R19`, computes radius via the same geometric formula SUSP.OS uses. RADIUS (mm): type the rolling radius directly (not diameter, not rim size). Whichever mode is active drives the actual calculation; switching modes doesn't lose either value. See [Tire radius](#tire-radius) |
| Top Gear Ratio | Optional. Manually overrides just the last gear's ratio — Final Drive and every other gear stay exactly as solved. Leave blank to use the solved value |
| 1st Gear Target | Optional. A **SPEED / % POWERBAND** toggle picks the mode: a 1st gear speed (mph or km/h), or a % of the Peak Torque RPM → Max RPM band for the 1st→2nd shift. Leave blank for default behavior. See [METHOD.md](METHOD.md#target-1st-gear-speed) |
| Spacing Curve Bias | -100 to +100, default 0 (linear). See [METHOD.md](METHOD.md#spacing-curve-bias) |

Each sidebar group (Engine, Gearbox & Chassis) has its own two-step **RESET**: click once
to arm, again within a couple of seconds to confirm.

## Units

An **IMP / MET** toggle in the top-right of the header switches Desired Top Speed and every
displayed speed between mph and km/h. Tire Radius always stays in mm regardless of the
toggle, matching Forza's own tuning menu (and [SUSP.OS](https://github.com/solocandy/susp-os),
which also works in tire *radius*, not diameter).

## Tire radius

TIRE SIZE mode computes radius using SUSP.OS's own geometric formula (rim + 2×sidewall from
width/aspect ratio), so the two apps at least start from the same number. That number is a
starting point, not a guarantee: in testing across two cars, Forza's actual in-game Top Speed
stat matched this geometric radius anywhere from ~1% off to ~10% off, in either direction —
almost certainly because Forza's Top Speed stat is a real power/drag-limited simulation
result, not a pure redline × gearing calculation the way GEAR.OS's math assumes. There's no
known formula to correct for this ahead of time. After solving a tune, verify Desired Top
Speed against Forza's own Top Speed stat, then close the gap with either lever: switch to
RADIUS mode and nudge the mm value (only moves Final Drive — every gear's speed shifts by the
same proportion, same effect as Forza's Final Drive slider), or set Top Gear Ratio (touches
only the last gear's own ratio and speed, same as dragging just its slider in Forza — use this
when the lower gears are already dialed in and only the top-speed gear needs a nudge).

## Dyno graph

Forza's own dyno screen — the only place it shows you Redline, Peak HP, and Peak Torque —
is just a power/torque curve on a grid with no numeric readout for any of those three RPMs.
Instead of eyeballing a number off that curve, GEAR.OS gives you the same grid: drag the
Peak TQ, Peak HP, and Redline lines to where you see those peaks on your own dyno screen,
and it reads the RPM off the line's position.

- **Graph Scale** sets what the rightmost gridline represents (×1000 RPM) — the grid itself
  never changes shape, only what RPM each column stands for.
- The three lines can be dragged in any order; there's no snapping or blocking between them.
  If the result is physically invalid (e.g. Peak Torque above Peak HP), the usual validation
  error explains why.
- Dragging Peak HP or Peak Torque turns off that field's AUTO checkbox, same as typing a
  value directly would. This is a second way to set the same three Engine values — nothing
  here changes if you never touch it, and the numeric fields below stay fully usable.

## Outputs

- **Gear Ladder**, at the top — the classic RPM-vs-speed sawtooth: each gear climbs from its
  landing RPM to redline as speed rises, then drops straight back down at that same speed
  the instant you shift. Dashed lines mark Redline, Peak HP RPM, and Peak Torque RPM.
- **Gearing** — one full-width row per gear (plus a Final Drive row on top), left to right:
  gear number, shift-in RPM and % power band used (Gear 1 has none — there's no shift into
  it), speed at redline, and the ratio itself.
