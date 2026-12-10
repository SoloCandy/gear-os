# Known Issues & Rejected Designs

Only what is still true.

## Limitations

- **Too many gears for the engine: top gear misses, by design.** When the gear spread
  needs more than Forza's limits allow (e.g. 10 gears with a wide torque→HP band at 180 mph),
  1st gear stays at 6.00 and the top gear is clamped at 0.48. Top gear comes out too tall
  (≈211 mph instead of 180) and the last shift barely drops the revs. We chose this over the
  alternative, keeping top speed and squashing the low gears into near-duplicate 1st/2nd gears,
  because either way one gear is wasted. The warning names the most gears that fit
  (`maxFittingGears`) and offers a USE N GEARS button.
- **Tire radius from a tire size is approximate.** Forza's effective rolling radius
  has been seen ~1% to ~10% off the static geometry, in either direction. Use the Top Gear
  override or nudge the radius to match the in-game Top Speed stat; see
  [INPUTS.md](INPUTS.md#tire-radius).
- **No power/drag curve.** Only peak HP/torque and their RPMs are used — GEAR.OS can't
  tell you whether the car actually has enough power to *reach* redline in top gear
  before drag caps it out at a lower speed. Treat "Desired Top Speed" as a target to
  gear for, not a guaranteed outcome. The **ⓘ** tooltip on that field suggests the fix:
  rather than guessing a number, pick a gear tall enough that the car runs out of pull
  before redline in-game, hold full throttle, and use the speed where the speedometer
  actually plateaus — that's the car's real top speed, not a spec-sheet figure.
- **Shift-at-redline assumption.** All shifts are assumed to happen exactly at Max RPM.

## Rejected designs

- **`display:none` for the closed mobile drawer.** It looks like a tidy simplification, but a
  transform can't animate out of `display:none`, so the slide stops working. The drawer
  stays mounted and hides with a delayed `visibility:hidden` instead.
- **Letting a swipe start on a control.** The swipe-to-close ignores touches that start on
  `input`, `select`, `textarea` or the dyno `svg`. Without that, dragging a slider or a
  dyno marker left would close the drawer mid-drag.

- **% Powerband as a Spacing Curve Bias AUTO mode** (0aaa553, reverted in 3a6ffd2).
  % Powerband stays a mode of 1st Gear Target (SPEED / % POWERBAND). No reason was
  recorded at the time; these were reconstructed from the diffs in Sep 2026:
  1. **Different job.** Spacing Curve Bias reshapes the RPM drops *between* the fixed
     1st→2nd and last shift points and never moves either one. % Powerband *moves* the
     1st→2nd shift, so it is a 1st-gear target, not a curve shape.
  2. **Hidden input still applied.** In AUTO the bias slider was hidden, but
     `tightnessBias` was still passed to `computeGearing`, so a value you could not see
     or reset kept shaping the result.
  3. **Two controls for one decision.** Target 1st Gear Speed and AUTO % Powerband lived
     in different sections but both set where 1st gear ends, with one silently overriding
     the other. That needed special cases in the infeasibility banner and summary line,
     plus 0592502. One toggle in one section makes them mutually exclusive by construction.
- **Equal time in each gear as a spacing target** (prototyped Sep 2026, never shipped).
  Solving gears 2..N-1 for equal time, with the first and last shifts still at the peaks,
  bunches the middle gears together. On the default 6-speed, 1st gear then tops out at
  67 mph instead of 41, and the middle shifts land above peak HP (7134, 7461 vs 7000),
  past the power peak. Time in a gear grows roughly with speed squared even without drag,
  so similar times are not a sign of good gearing.
- **Minimum-time spacing as a replacement solver** (prototyped Sep 2026, not shipped).
  Choosing the middle gears for the fastest run from 1st gear at peak torque to 95% of
  top speed was only 0.8–1.2% quicker than the current spacing across 5 to 8 speeds.
  That is inside the model's error: the power curve is built from just the two peak
  RPMs, drag is taken as using all power at the entered top speed, and the result
  depends on the 95% end point. The fastest spacing keeps the same rising landings; it
  only lands the middle shifts a little higher and the last below peak HP. Rerun the
  comparison with `node tools/spacing-check.js`.
