// Browser smoke test: loads index.html in headless Chromium and fails when the page doesn't
// render. tests.js proves the solver but never loads the page, so a JSX error or a component that
// throws on render passes it. This closes that gap for a few input setups on desktop and phone,
// with the SHARE and GARAGE panels opened. It does not check that anything renders *correctly*.
//
// Lives in tests/browser/ because it needs Playwright; tests.js needs nothing.
//
//   npm install --no-save playwright && npx playwright install chromium
//   node tests/browser/smoke.mjs
//
// Needs network: React, ReactDOM and Babel load from their CDNs, as on the live site.
// Same shape as SUSP.OS's tests/browser/smoke.mjs.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Resolve Playwright from the working directory, so a copy installed beside the repo (or in CI's
// checkout) is found without a package.json here.
let chromium;
try {
  ({ chromium } = createRequire(path.join(process.cwd(), 'noop.js'))('playwright'));
} catch {
  console.error('smoke: Playwright not found. Run: npm install --no-save playwright && npx playwright install chromium');
  process.exit(2);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE = pathToFileURL(path.join(ROOT, 'index.html')).href;

// A font that fails to download is a network blip, not a broken page. React, ReactDOM and Babel
// failing to load are not exempt: the page then never renders, which fails on its own.
const BENIGN_URL = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

// Stored inputs (gearos_inputs_v1); each key the app doesn't find falls back to its default.
// `expect` is text the setup must show, so a setup can't quietly stop exercising its path.
const SETUPS = {
  default: {},
  // Metric, tyre-size mode, the most gears, both 1st-gear and top-gear targets set.
  loaded: { metricUnits: true, tireInputMode: 'size', tireSize: '255/40R19', gearCount: 10,
    target1stMode: 'pct', target1stPct: 30, topGearOverride: 0.8, tightnessBias: 60 },
  // A top speed the clamped ratios can't reach: exercises the miss and gear-count paths.
  infeasible: { gearCount: 10, maxRpm: 3000, topSpeed: 400, target1stMode: 'mph', target1stSpeed: 120 },
};
const EXPECT = { infeasible: /Couldn't fit every ratio/ };
// Text only each panel shows, to prove the click opened it and the close closed it.
const PANELS = { SHARE: /COPY CODE/, GARAGE: /BACKUP/ };
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const cases = Object.keys(SETUPS).flatMap(setup =>
  [[DESKTOP, 'desktop'], [PHONE, 'phone']].map(([viewport, vp]) => ({ setup, viewport, name: `${setup} · ${vp}` })));

class NeverRendered extends Error {
  constructor(shown) { super(`page never rendered${shown ? `. Page shows: ${shown}` : ''}`); }
}

async function run(browser, { setup, viewport }) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    if (/^Failed to load resource/.test(m.text()) && BENIGN_URL.test(m.location().url || '')) return;
    errors.push(`console.error: ${m.text()}`);
  });
  await page.addInitScript(inputs => {
    localStorage.setItem('gearos_inputs_v1', JSON.stringify(inputs));
  }, SETUPS[setup]);

  const problems = [];
  const rendered = () => page.evaluate(() => !document.getElementById('pre-load')
    && /GEARING/.test(document.getElementById('root')?.innerText || ''));
  try {
    await page.goto(PAGE);
    // #pre-load is the placeholder the app replaces; the GEARING card is the solved output.
    await page.waitForFunction(() => !document.getElementById('pre-load')
      && /GEARING/.test(document.getElementById('root')?.innerText || ''), null, { timeout: 15000 })
      .catch(async () => {
        // The page's own load-failure screen names the cause (e.g. a Babel syntax error).
        const shown = await page.innerText('body').catch(() => '');
        throw new NeverRendered(shown.replace(/\s+/g, ' ').trim().slice(0, 300));
      });

    const bodyText = () => page.innerText('body');
    if (EXPECT[setup] && !EXPECT[setup].test(await bodyText()))
      problems.push(`setup "${setup}" doesn't show ${EXPECT[setup]}, so its path went untested`);

    // Open each panel and close it again; check it really opened and closed, and that the page
    // survives both.
    for (const [label, marker] of Object.entries(PANELS)) {
      for (const step of ['open', 'close']) {
        const btn = await page.$(`button >> text=/^${label}$/`);
        if (!btn) { problems.push(`no ${label} button`); break; }
        await btn.evaluate(e => e.click());
        await page.waitForTimeout(150);
        if (!(await rendered())) { problems.push(`page lost its output after ${label} ${step}`); break; }
        if (marker.test(await bodyText()) !== (step === 'open')) {
          problems.push(`${label} did not ${step} (${marker} ${step === 'open' ? 'missing' : 'still shown'})`);
          break;
        }
      }
    }
  } catch (e) {
    problems.push(e instanceof NeverRendered ? e.message : `threw: ${e.message.split('\n')[0]}`);
    if (e instanceof NeverRendered) problems.neverRendered = true;
  }
  await page.close();
  return Object.assign([...problems, ...errors.map(e => e.split('\n')[0])], { neverRendered: problems.neverRendered });
}

const browser = await chromium.launch();
let failed = 0, ran = 0;
for (const c of cases) {
  ran++;
  const problems = await run(browser, c);
  if (problems.length) {
    failed++;
    console.log(`  ✗  ${c.name}`);
    for (const p of problems) console.log(`       ${p}`);
    if (problems.neverRendered) {
      console.log('\nThe page never rendered, so the remaining cases would only repeat this. Stopping.');
      break;
    }
  } else console.log(`  ✓  ${c.name}`);
}
await browser.close();
console.log(`\n${ran} of ${cases.length} cases run: ${ran - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
