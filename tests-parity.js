// Parity with SUSP.OS: GEAR.OS's parseTyre must read a tyre size exactly as SUSP.OS does, since
// both compute rolling radius from the same sidewall geometry and the README promises it.
// Run with: node tests-parity.js   (needs a SUSP.OS checkout at ../susp-os)
//
// Both functions are sliced out of the shipped index.html files and compared by behaviour on a
// fixed set of inputs, so SUSP.OS's memo wrapper (parseTyre → parseTyreRaw) doesn't matter.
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

// The source text of `const <name>=str=>{ ... };`, up to the first line that is exactly `};`.
function sliceFn(file, name) {
  const src = fs.readFileSync(file, 'utf8');
  const start = src.indexOf(`const ${name}=str=>{`);
  if (start < 0) throw new Error(`${path.basename(path.dirname(file))}: const ${name}=str=>{ not found (renamed?)`);
  const end = src.indexOf('\n};', start);
  if (end < 0) throw new Error(`${name}: no closing \\n}; after it`);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src.slice(start, end + 3) + `\nthis.fn=${name};`, ctx);
  return ctx.fn;
}

const gear = sliceFn(path.join(__dirname, 'index.html'), 'parseTyre');
const susp = sliceFn(SUSPOS, 'parseTyreRaw');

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
  const a = JSON.stringify(gear(c)), b = JSON.stringify(susp(c));
  if (a === b) pass++;
  else { fail++; console.log(`  ✗  ${JSON.stringify(c)}\n       gear-os: ${a}\n       susp-os: ${b}`); }
}
console.log(`parseTyre parity with SUSP.OS: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
