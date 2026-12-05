// Parity with SUSP.OS: GEAR.OS's parseTyre must read a tyre size exactly as SUSP.OS does, since
// both compute rolling radius from the same sidewall geometry and the README promises it.
// Run with: node tests-parity.js   (needs a SUSP.OS checkout at ../susp-os)
//
// Both are sliced out of the shipped index.html files and compared by behaviour on a fixed set of
// inputs. SUSP.OS's callers go through its parseTyre, a memo wrapper over parseTyreRaw: both are
// compared, so a change in either one shows up.
// A deliberate divergence belongs in KNOWN_ISSUES.md, with this list of cases updated to match.

const fs = require('fs');
const vm = require('vm');
const path = require('path');

const SUSPOS = process.env.SUSPOS_INDEX || path.join(__dirname, '..', 'susp-os', 'index.html');
if (!fs.existsSync(SUSPOS)) {
  // Locally, a missing sibling is a skip; CI checks susp-os out, so there it is a failure.
  console.log(`parity: no SUSP.OS at ${SUSPOS}`);
  process.exit(process.env.CI ? 1 : 0);
}

// Runs the source from `const <from>` to the end of `const <to>=str=>{ ... };` (its first line
// that is exactly `};`) and returns the named functions.
function sliceFns(file, from, to, names) {
  const src = fs.readFileSync(file, 'utf8');
  const where = path.basename(path.dirname(file));
  const start = src.indexOf(`const ${from}`);
  const last = src.indexOf(`const ${to}=str=>{`, start);
  if (start < 0 || last < 0) throw new Error(`${where}: const ${from} … const ${to}=str=>{ not found (renamed or reordered?)`);
  const end = src.indexOf('\n};', last);
  if (end < 0) throw new Error(`${where}: no closing \\n}; after ${to}`);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src.slice(start, end + 3) + `\nthis.fns={${names.join(',')}};`, ctx);
  return ctx.fns;
}

const gear = sliceFns(path.join(__dirname, 'index.html'), 'parseTyre=', 'parseTyre', ['parseTyre']).parseTyre;
const S = sliceFns(SUSPOS, 'PARSE_TYRE_MEMO=', 'parseTyreRaw', ['parseTyre', 'parseTyreRaw']);

const CASES = [
  '255/40R19', '265/35R18', '265x35r18', '265-35-18', '265 35 18', '205/55 R16', '315/30ZR20',
  '245/45R17.5', '255', '255/40', '', '   ', null, undefined, 'abc', '40/40R19', '600/40R19',
  '255/5R19', '255/120R19', '255/40R5', '255/40R40', '255/40R19 extra 99', 'P225/60R16',
  // Each bound, on and just past it, so a changed limit can't slip between cases.
  '49/40R19', '50/40R19', '500/40R19', '501/40R19', '255/9R19', '255/10R19', '255/100R19',
  '255/101R19', '255/40R7', '255/40R8', '255/40R30', '255/40R31', '255/40R30.5',
];

let pass = 0, fail = 0;
for (const c of CASES) {
  for (const name of ['parseTyre', 'parseTyreRaw']) {
    const a = JSON.stringify(gear(c)), b = JSON.stringify(S[name](c));
    if (a === b) pass++;
    else { fail++; console.log(`  ✗  ${JSON.stringify(c)}\n       gear-os parseTyre: ${a}\n       susp-os ${name}: ${b}`); }
  }
}
console.log(`parseTyre parity with SUSP.OS: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
