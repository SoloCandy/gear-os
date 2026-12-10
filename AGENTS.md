# GEAR.OS — Agent Guidance

GEAR.OS is a gear ratio calculator for Forza Horizon and Forza Motorsport: engine RPM range,
gear count, target top speed and tyre in, Final Drive and per-gear ratios out. Single-file app:
everything lives in `index.html` (React + Babel from CDN, no build), live at
solocandy.github.io/gear-os. Companion to SUSP.OS (`../susp-os`), which is the reference for
conventions. This file is for any coding agent; `CLAUDE.md` imports it.

## How work lands

- One branch per change, merged to `main` by pull request. `main` requires the `test` and
  `smoke` checks (`.github/workflows/`), and merging to `main` publishes the site (GitHub
  Pages), so CI is the release gate. Merge commits only.
- Commit subjects are a plain sentence saying what changed: `Load a share code in parts:
  engine, desired top speed, gearbox`.
- Before committing or opening a PR, `git fetch origin main` and check you're not behind.

## After a major change, update the docs in the same commit

| Changed | Update |
|---|---|
| Solver method, limits, normalization, bias curve, 1st gear target | `docs/METHOD.md` |
| An input, its range or AUTO default, units, the dyno graph, the outputs | `docs/INPUTS.md` |
| Ratio limits (README repeats them), a new doc file | `README.md` — keep it brief; detail goes in `docs/` |
| Share-code fields, ids, enums, `DEFAULT_INPUTS` | `docs/CODEC.md`. Ids are permanent: retire them, never reuse |
| localStorage key, persisted shape, garage/backup format | `docs/PERSISTENCE.md` |
| A bug fixed, or a behaviour deliberately changed | `docs/HISTORY.md` |
| A limitation found, or a design deliberately rejected | `docs/KNOWN_ISSUES.md` — only what is still true |

Record *why* a design was rejected in KNOWN_ISSUES.md. The powerband/spacing
work has flip-flopped (0aaa553 → reverted in 3a6ffd2) because nothing said so.

## Verify before you finish

```bash
node tests.js                  # the solver, codec and garage (no install)
node tests-parity.js           # parseTyre still matches SUSP.OS's (needs ../susp-os)
node tests/browser/smoke.mjs   # the page renders, desktop and phone (needs Playwright)
```

The smoke test needs `npm install --no-save playwright && npx playwright install chromium` once.
It proves the page renders without errors with SHARE and GARAGE opened, not that it renders
correctly.

`tests.js` extracts the solver block from `index.html` — everything between
`// ---- Forza ratio limits ----` and `// Hover (mouse) or tap (touch) info icon`
— and runs it in a `vm` context. There is no mirrored copy to keep in sync, but:

- Keep those two marker comments intact, and keep the solver block free of
  React/DOM code, or the suite can't load it.
- Any change to `computeGearing`, `speedAtRpm`, `parseTyre`, the codec, the garage helpers or the ratio limits
  needs a test. Bug fix → add the regression case first.

`tests.js` covers the math only, not UI wiring (AUTO toggles, persistence, unit switching).
For those, open `index.html` in the browser and check them.

## Invariants the tests guard

- Every gear ratio in 0.48–6.00, Final Drive in 2.20–6.10 (Forza's limits).
- Normalization only rescales ratio×FD pairs, so speeds and shift points are unchanged.
- First shift lands at peak torque RPM, last at peak HP RPM (unless 1st-gear targets move it).
- When clamping makes a target unreachable, `feasible`/`*Missed` say so. Never hide a miss.
- Every input in `DEFAULT_INPUTS` has a codec field. A decoded code is always sanitized.
- The Top Gear override replaces only the last ratio. FD and the other gears stay put.

## Shared with SUSP.OS

`parseTyre` reads a tyre size with SUSP.OS's own sidewall geometry (SUSP.OS's `parseTyreRaw`).
`tests-parity.js` slices both out of the shipped pages and compares them on fixed cases,
including every bound, through SUSP.OS's `parseTyre` wrapper as well as `parseTyreRaw`. It runs
here on every PR (and daily, until GitHub pauses schedules on a quiet public repo), and SUSP.OS's
own CI runs it against this repo's `main` on every SUSP.OS PR, so a change on either side is
caught where it is made. Changing the tyre parsing in either app means changing both, or
recording the divergence in KNOWN_ISSUES.md and updating the cases. If `../susp-os` isn't checked out beside this repo, say so in the PR rather
than skipping the check silently.
