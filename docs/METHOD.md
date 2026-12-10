# GEAR.OS — The Solver Method

How GEAR.OS turns an RPM range, a gear count and a top speed into ratios. The code is
`computeGearing` in `index.html`, between the `// ---- Forza ratio limits ----` marker and
the info-icon component; `tests.js` runs it directly. What each input means is in
[INPUTS.md](INPUTS.md).

## The idea: Variable Power Band

As speed increases, aerodynamic drag eats more of the engine's acceleration budget.
Gearing should respond to that:

- **Low gears (1st, 2nd):** drag is negligible, so it's fine to let RPM drop further
  after a shift — closer to **peak torque** — to use a wider slice of the power curve.
- **High gears (5th, 6th…):** drag dominates, so RPM should stay high after a shift —
  closer to **peak horsepower** — to keep average power near its maximum.

GEAR.OS linearly interpolates a **target landing RPM** for every shift, moving from the
torque peak (first shift) to the HP peak (last shift), then back-solves gear ratios from
the top gear down to hit those landing points. It only needs the peak HP/torque figures
and their RPMs — the numbers Forza actually shows you — not a full dyno curve, which the
game doesn't expose.

## Method

1. **Boundaries:** `Start_RPM = Peak Torque RPM` (1st→2nd shift), `End_RPM = Peak HP RPM`
   (2nd-to-last→last shift).
2. **Interpolate:** linearly compute a target landing RPM for every shift in between.
3. **Back-solve ratios:** starting from the top gear (temporarily set to 1.00), walk
   backwards — `Previous_Gear = Current_Gear × (Max_RPM / Target_Landing_RPM)` — down to
   1st. This step is scale-invariant: only the ratio *between* adjacent gears matters, so
   the absolute scale can be fixed independently.
4. **Solve Final Drive** from the top-speed target: with the top gear ratio fixed, Final
   Drive is whatever makes the car hit your desired top speed at Max RPM.
5. **Normalize:** if any gear or the Final Drive would fall outside Forza's valid range,
   uniformly rescale every gear ratio (and inversely rescale Final Drive) until they fit.
   This preserves every shift point and the top speed exactly, since only the
   `ratio × Final Drive` product — not the individual numbers — determines RPM/speed
   behavior.

## Ratio ranges

Confirmed in-game (Race transmission, sliders dragged to their stops):

| Range | Min | Max |
|---|---|---|
| Per-gear ratio | 0.48 | 6.00 |
| Final Drive | 2.20 | 6.10 |

In code: `GEAR_RATIO_MIN/MAX` and `FINAL_DRIVE_MIN/MAX`. If a solve can't fit both the
requested top speed and every ratio inside these ranges, GEAR.OS clamps to what's achievable
and reports the actual top speed you'll get instead. When the gear count itself is the
problem, see [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

## Shift analysis

For each shift, GEAR.OS reports the RPM you land at and how much of the "power band"
(the RPM range from peak torque to redline) is still ahead of that landing point — i.e.
how much of it the next gear actually gets to use:

```
% Power Band Used = (Max RPM − Landing RPM) / (Max RPM − Peak Torque RPM)
```

Early shifts land at the torque peak, so the next gear gets the full band (100%). Later
shifts land closer to redline, leaving less band ahead — this percentage shrinks from low
gears to high gears by design, even though those later gears are the ones staying closer
to peak power.

The value isn't clamped. Over 100% means the shift lands below Peak Torque RPM (possible
when a Target 1st Gear Speed solve moves the first shift), and under 0% means it lands
above Max RPM (an overridden top gear taller than the gear before it). Both show in amber.

## Target 1st Gear Speed

Left blank, GEAR.OS behaves exactly as described above: the 1st→2nd shift lands at Peak
Torque RPM, Final Drive solves from Desired Top Speed.

1st gear's speed and top gear's speed can't both be *freely* chosen — once Max RPM, Peak
HP/Torque RPM, and Gear Count are set, their ratio (`Ratio_1st / Ratio_Top`) is fixed by
the RPM interpolation. But that interpolation has a free parameter: where the 1st→2nd
shift lands, normally pinned to Peak Torque RPM. Set a Target 1st Gear Speed and GEAR.OS
instead **solves for that landing RPM** (via bisection) so the resulting ratio spread
satisfies `Desired Top Speed / Target 1st Gear Speed` exactly — hitting *both* targets at
once, with Final Drive still solved from Desired Top Speed as always. The solved landing
RPM can differ from Peak Torque RPM; the Shift Analysis "% Power Band Used" still measures
against the real Peak Torque RPM, since that's the engine's actual property.

Useful when wheelspin off the line or a corner-exit speed matters more than the exact
shape of the default interpolation. If Forza's ratio/Final Drive ranges can't fit both
targets, GEAR.OS reports which one (or both) came up short instead of silently picking one.

**% POWERBAND mode** skips the solve and pins the 1st→2nd shift directly:
`Landing RPM = Max RPM − (% / 100) × (Max RPM − Peak Torque RPM)`. 100% is the default
(lands at Peak Torque RPM); lower values move the shift toward redline, making 1st gear
taller. Final Drive is still solved from Desired Top Speed.

## Spacing Curve Bias

Controls how the RPM drop between shifts changes as you climb through the gearbox,
independent of Target 1st Gear Speed. Shift progress (0 at the 1st→2nd shift, 1 at the
last shift) is warped by a power curve before interpolating between the landing-RPM
boundaries:

```
powerFactor = 2 ^ (bias / 50)
progress    = (shiftIndex / (numShifts - 1)) ^ powerFactor
```

- **0 (default):** linear — `powerFactor = 1`, same as the base Method above.
- **Positive (e.g. +50 → powerFactor = 2):** progress stays low through most of the
  gearbox, so wide RPM drops persist longer and only compress sharply in the last shift(s)
  — high gears end up tighter, low-to-mid gears stay spread out longer.
- **Negative (e.g. -50 → powerFactor = 0.5):** progress rises quickly early on, so drops
  shrink sooner — low gears tighten up fast, and the remaining gears stay close together
  through the rest of the box.

The first shift always lands at the start RPM (Peak Torque RPM, or the solved landing RPM
if Target 1st Gear Speed is set) and the last shift always lands at Peak HP RPM — the bias
only reshapes the curve *between* those two fixed endpoints.
