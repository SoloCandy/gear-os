# GEAR.OS — Forza Gear Ratio Calculator

[![Live Demo](https://img.shields.io/badge/live%20demo-solocandy.github.io%2Fgear--os-e2e8f0?style=flat-square)](https://solocandy.github.io/gear-os/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

A gear ratio calculator for **Forza Horizon** and **Forza Motorsport**. Enter your engine's RPM
range, gear count, target top speed and tire size; GEAR.OS gives you a Final Drive and every
gear's ratio, ready to enter in-game, with a shift analysis showing where each shift lands.
A companion to [SUSP.OS](https://github.com/solocandy/susp-os), whose tire-size geometry it shares.

## Quick start

**[Open the live app](https://solocandy.github.io/gear-os/)**, or download `index.html` and open
it in a browser. No install, no server, no build step. After the first load it works offline.

- **Auto-save:** every input is kept in this browser as you go ([PERSISTENCE.md](docs/PERSISTENCE.md)).
- **Share:** SHARE gives a code or a link (`…/#g=CODE`); loading one lets you take only the
  parts you tick ([CODEC.md](docs/CODEC.md)).
- **Garage:** save named setups, and BACKUP / RESTORE them to move between devices.

## How it works: Variable Power Band

Drag matters little in low gears and a lot in high ones, so GEAR.OS lets the revs drop to
**peak torque** after the first shift and keeps them near **peak horsepower** after the last,
moving evenly in between by default. It back-solves each gear's ratio to land there, then sets
the Final Drive from your top speed. It needs only the peak HP and torque RPMs Forza shows you,
not a dyno curve. Ratios stay inside Forza's limits (gears 0.48–6.00, Final Drive 2.20–6.10).

Optional inputs pin 1st gear's speed, override the top gear, or reshape the spacing. The math
is in [METHOD.md](docs/METHOD.md); every input is in [INPUTS.md](docs/INPUTS.md).

## Documentation

- [METHOD.md](docs/METHOD.md) — the solver: landing RPMs, back-solve, normalization, ratio limits, shift analysis, 1st gear target, spacing bias
- [INPUTS.md](docs/INPUTS.md) — every input and output, units, tire radius, the dyno graph
- [CODEC.md](docs/CODEC.md) — share codes and the field id table (never reuse an id)
- [PERSISTENCE.md](docs/PERSISTENCE.md) — localStorage keys, the garage and its backup format
- [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) — limitations and rejected designs
- [HISTORY.md](docs/HISTORY.md) — bugs fixed and behaviour deliberately changed

## Development

Edit `index.html`, reload the browser. Tests:

```bash
node tests.js
```

```bash
node tests-parity.js
```

`tests.js` checks the solver, codec and garage; `tests-parity.js` checks the tire parser still
matches SUSP.OS's (it needs `../susp-os` checked out beside this repo). CI runs both, plus a
browser smoke test, on every pull request. See [AGENTS.md](AGENTS.md) for the working rules.

## AI use

Most of the code, tests and docs were written by [Claude](https://www.anthropic.com/claude)
through Claude Code; direction, review and in-game testing are the maintainer's. The ratio
limits were confirmed in-game; the known gaps are in [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).
If a number looks wrong, please [open an issue](https://github.com/SoloCandy/gear-os/issues/new).

## License

MIT — see [LICENSE](LICENSE).
