/* ==========================================================================
   LOCAL AUDIT
   Accessibility and page-health checks against a running build:

     npm run build && npm run preview      (in one terminal)
     npm run audit                         (in another)

   Optional: npm run audit -- http://localhost:4173 /work/ares/

   For each page it runs axe-core (WCAG 2.x A/AA + best practices) at desktop
   and 360px widths, with and without prefers-reduced-motion and WebGL, and
   checks heading order, landmarks, image sizing/alt text, layout shift and
   console errors. Exits non-zero if anything fails.
   ========================================================================== */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:\/\//.test(a)) || 'http://localhost:4173').replace(/\/$/, '');
const extra = args.filter((a) => a.startsWith('/'));
const pages = extra.length ? extra : ['/', '/work/ares/', '/work/mangamatch/', '/work/datrack/'];

const variants = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile-360', viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true },
  { name: 'reduced-motion', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  { name: 'no-webgl', viewport: { width: 1280, height: 800 }, noWebGL: true },
];

let failures = 0;
const fail = (where, msg) => {
  failures += 1;
  console.log(`  FAIL ${where}: ${msg}`);
};

async function scrollThrough(page) {
  // Walk the page so lazy content, scroll reveals and late layout all happen
  await page.evaluate(async () => {
    const step = Math.max(200, Math.round(window.innerHeight * 0.6));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 300));
  });
}

async function auditPage(browser, path, variant) {
  const where = `${path} [${variant.name}]`;
  const context = await browser.newContext({
    viewport: variant.viewport,
    isMobile: variant.isMobile,
    hasTouch: variant.hasTouch,
    reducedMotion: variant.reducedMotion || 'no-preference',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // The résumé button probes for public/assets/resume.pdf; a 404 there is expected until it exists
    if (m.type() !== 'error' || m.location().url?.endsWith('/assets/resume.pdf')) return;
    errors.push(m.text());
  });
  page.on('requestfailed', (r) => {
    // Fonts are third-party; a missing résumé is expected until it is added
    const url = r.url();
    if (!url.startsWith(base) || url.endsWith('/assets/resume.pdf')) return;
    errors.push(`request failed: ${url}`);
  });

  await page.addInitScript((noWebGL) => {
    window.__cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    if (noWebGL) {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/i.test(type) ? null : get.call(this, type, ...rest);
      };
    }
  }, Boolean(variant.noWebGL));

  const res = await page.goto(base + path, { waitUntil: 'load' });
  if (!res || !res.ok()) {
    fail(where, `HTTP ${res?.status()}`);
    await context.close();
    return;
  }
  // vite preview falls back to the home page for unknown paths, so a page
  // missing from the build input would otherwise "pass" as the home page
  if (path !== '/' && (await page.$('#heroStage'))) {
    fail(where, 'served the home page instead (is it in the Vite build input?)');
    await context.close();
    return;
  }
  await page.waitForTimeout(1200);
  const cls = await page.evaluate(() => window.__cls);
  // CLS is measured before scrolling: scroll-driven motion is not layout shift
  if (cls > 0.1) fail(where, `layout shift ${cls.toFixed(3)} before any input (budget 0.1)`);

  await scrollThrough(page);

  const structure = await page.evaluate(() => {
    const out = [];
    // Closed dialogs are [hidden]; they are checked as their own context when open
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(
      (h) => !h.closest('[hidden], [aria-hidden="true"]')
    );
    const h1s = headings.filter((h) => h.tagName === 'H1');
    if (h1s.length !== 1) out.push(`expected one h1, found ${h1s.length}`);
    let prev = 0;
    headings.forEach((h) => {
      const level = Number(h.tagName[1]);
      if (prev && level > prev + 1) out.push(`heading jumps h${prev} -> h${level}: "${h.textContent.trim().slice(0, 40)}"`);
      prev = level;
    });
    if (!document.querySelector('main')) out.push('no <main> landmark');
    if (!document.documentElement.lang) out.push('no lang on <html>');
    if (document.documentElement.scrollWidth > window.innerWidth + 1)
      out.push(`horizontal overflow: ${document.documentElement.scrollWidth}px wide at ${window.innerWidth}px`);
    document.querySelectorAll('img').forEach((img) => {
      const src = img.currentSrc || img.getAttribute('src') || '(no src)';
      if (!img.hasAttribute('alt')) out.push(`img without alt: ${src}`);
      if (img.getAttribute('src') && !(img.getAttribute('width') && img.getAttribute('height')))
        out.push(`img without width/height: ${src}`);
      if (img.complete && img.getAttribute('src') && img.naturalWidth === 0) out.push(`broken img: ${src}`);
    });
    return out;
  });
  structure.forEach((msg) => fail(where, msg));

  await page.addScriptTag({ content: axeSource });
  const axe = await page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    });
    return r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ')),
      count: v.nodes.length,
    }));
  });
  // Dialogs only exist in the DOM tree once opened, so audit each one open
  if (path === '/' && variant.name === 'desktop') {
    const dialogs = [
      ['#cmdPalette', async () => page.keyboard.press('Control+k')],
      ['#cvModal', async () => page.click('.hero-ctas [data-open-cv]')],
      ['#certModal', async () => page.click('.cert-actions [data-cert]')],
    ];
    for (const [sel, open] of dialogs) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await open();
      await page.waitForSelector(`${sel}.is-open`, { timeout: 3000 }).catch(() => fail(where, `${sel} did not open`));
      await page.waitForTimeout(400);
      const inside = await page.evaluate((s) => document.querySelector(s).contains(document.activeElement), sel);
      if (!inside) fail(where, `${sel} opened without moving focus into it`);
      const found = await page.evaluate(async (s) => {
        const r = await window.axe.run(document.querySelector(s), {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
        });
        return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
      }, sel);
      found.forEach((msg) => fail(`${where} ${sel}`, `axe ${msg}`));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  // The palette's combobox must not point at a hidden option once terminal mode is on
  if (path === '/' && variant.name === 'desktop') {
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#cmdPalette.is-open');
    await page.keyboard.type('term');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const [expanded, active] = await page.evaluate(() => {
      const input = document.querySelector('#cmdInput');
      return [input.getAttribute('aria-expanded'), input.getAttribute('aria-activedescendant')];
    });
    if (expanded !== 'false' || active) fail(where, `terminal mode left aria-expanded=${expanded}, aria-activedescendant=${active}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }

  // Arriving with a hash (case-study "All work" / "Contact" links, or typed in) must land on the
  // section, below the nav, with focus on it, after the page's load-time ScrollTrigger refreshes
  if (path === '/') {
    for (const id of ['projects', 'contact']) {
      const landing = await context.newPage();
      await landing.goto(`${base}/#${id}`, { waitUntil: 'load' });
      await landing.waitForTimeout(3000);
      const [top, focused] = await landing.evaluate(
        (i) => [Math.round(document.getElementById(i).getBoundingClientRect().top), document.activeElement.id],
        id
      );
      if (top < 0 || top > 120) fail(where, `/#${id} landed with the section ${top}px from the top (want 0-120)`);
      if (focused !== id) fail(where, `/#${id} left focus on "${focused || "(body)"}" instead of the section`);
      await landing.close();
    }
  }

  // DATRACK's runway dial: keyboard-driven sliders must update the result and announce it once settled
  if (path === '/work/datrack/' && variant.name === 'desktop') {
    await page.focus('#runwayDaily');
    await page.keyboard.press('End');
    await page.waitForTimeout(900);
    const [head, valuetext, status] = await page.evaluate(() => [
      document.querySelector('#runwayHead').textContent,
      document.querySelector('#runwayDaily').getAttribute('aria-valuetext'),
      document.querySelector('#runway [role="status"]')?.textContent || '',
    ]);
    if (head !== 'Runs out first') fail(where, `runway dial at 3000 MB a day reads "${head}"`);
    if (valuetext !== '2.9 GB a day') fail(where, `runway slider aria-valuetext is "${valuetext}"`);
    if (!status.startsWith('Runs out first')) fail(where, `runway dial announced "${status}"`);

    // A viewport too short to ever show half the dial block must still fill it on scroll
    const short = await browser.newPage({ viewport: { width: 360, height: 240 }, isMobile: true });
    await short.goto(base + path, { waitUntil: 'load' });
    await scrollThrough(short);
    await short.locator('#runway').scrollIntoViewIfNeeded();
    await short.waitForTimeout(1800);
    const [blockH, shown] = await short.evaluate(() => [
      Math.round(document.querySelector('#runway').getBoundingClientRect().height),
      document.querySelector('#runwayValue').textContent,
    ]);
    if (shown !== '4.8 GB') fail(where, `runway dial in a 360x240 viewport (block ${blockH}px) stopped at "${shown}"`);
    await short.close();
  }

  axe.forEach((v) => fail(where, `axe ${v.id} (${v.impact}, ${v.count}x): ${v.help}\n         ${v.nodes.join('\n         ')}`));

  errors.forEach((e) => fail(where, `console: ${e}`));
  console.log(`  ok   ${where}: CLS ${cls.toFixed(3)}, ${axe.length} axe violation(s)`);
  await context.close();
}

const browser = await chromium.launch();
for (const path of pages) {
  console.log(path);
  for (const variant of variants) await auditPage(browser, path, variant);
}
await browser.close();

console.log(failures ? `\n${failures} problem(s) found.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
