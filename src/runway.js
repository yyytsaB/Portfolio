/* ==========================================================================
   DATRACK RUNWAY DIAL (work/datrack/)
   A small, honest sketch of DATRACK's Home forecast: given the data left,
   a steady daily use and the days until expiry, does the data last, and
   with how much to spare, or how early does it run out?

   The page ships a static, readable default state; this script only adds
   the sliders and the motion. SVG and CSS only, so it needs no WebGL.
   Under prefers-reduced-motion the dial updates without animating.
   ========================================================================== */

const root = document.getElementById('runway');

if (root) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LEFT_MB = 5.6 * 1024; // the promo in the sketch: 5.6 GB left (1 GB = 1024 MB, as in the app)
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const $ = (id) => document.getElementById(id);
  const arc = $('runwayArc');
  const tip = $('runwayTip');
  const ticks = $('runwayTicks');
  const value = $('runwayValue');
  const unit = $('runwayUnit');
  const head = $('runwayHead');
  const sub = $('runwaySub');
  const daily = $('runwayDaily');
  const days = $('runwayDays');
  const dailyOut = $('runwayDailyOut');
  const daysOut = $('runwayDaysOut');

  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const size = (mb) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`);

  function forecast(dailyMb, dayCount) {
    const runway = LEFT_MB / dailyMb; // days until empty at a steady pace
    if (runway >= dayCount) {
      const spare = LEFT_MB - dailyMb * dayCount;
      return {
        lasts: true,
        reach: 1,
        spare,
        value: size(spare),
        unit: 'spare at expiry',
        head: 'Lasts until expiry',
        sub: `About ${size(spare)} would be unused when the promo expires in ${plural(dayCount, 'day')}.`,
      };
    }
    const early = dayCount - runway;
    const hours = runway < 1;
    return {
      lasts: false,
      reach: runway / dayCount,
      value: hours ? String(Math.max(1, Math.round(runway * 24))) : runway.toFixed(1),
      unit: hours ? 'hours until empty' : 'days until empty',
      head: 'Runs out first',
      sub:
        early < 1
          ? 'Less than a day before the promo expires.'
          : `About ${plural(Math.round(early), 'day')} before the promo expires.`,
    };
  }

  // One tick per day around the ring; the top one is both now and expiry
  function drawTicks(dayCount) {
    ticks.replaceChildren();
    for (let i = 0; i < dayCount; i += 1) {
      const a = (i / dayCount) * Math.PI * 2;
      const line = document.createElementNS(SVG_NS, 'line');
      const at = (r) => [120 + r * Math.sin(a), 120 - r * Math.cos(a)].map((n) => n.toFixed(2));
      const [x1, y1] = at(106);
      const [x2, y2] = at(114);
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => line.setAttribute(k, v));
      if (i === 0) line.setAttribute('class', 'is-now');
      ticks.append(line);
    }
  }

  function setDial(reach) {
    arc.style.strokeDashoffset = String(100 * (1 - reach));
    tip.style.transform = `rotate(${reach * 360}deg)`;
  }

  // Count the readout up from zero, alongside the arc's first sweep
  let raf = 0;
  function countUp(result) {
    cancelAnimationFrame(raf);
    if (!result.lasts) {
      value.textContent = result.value;
      return;
    }
    const start = performance.now();
    const duration = 1400;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 4;
      value.textContent = size(result.spare * eased);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // Screen readers hear the result once the slider settles, not on every step
  const status = document.createElement('p');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  root.append(status);
  let announce = 0;

  let shownDays = 0;
  function render({ animate = false } = {}) {
    const d = Number(daily.value);
    const n = Number(days.value);
    const result = forecast(d, n);

    dailyOut.textContent = size(d);
    daysOut.textContent = plural(n, 'day');
    daily.setAttribute('aria-valuetext', `${size(d)} a day`);
    days.setAttribute('aria-valuetext', plural(n, 'day'));

    if (n !== shownDays) {
      drawTicks(n);
      shownDays = n;
    }
    root.classList.toggle('is-short', !result.lasts);
    setDial(result.reach);
    unit.textContent = result.unit;
    head.textContent = result.head;
    sub.textContent = result.sub;
    if (animate) countUp(result);
    else {
      cancelAnimationFrame(raf);
      value.textContent = result.value;
    }
    return result;
  }

  const onInput = () => {
    render();
    clearTimeout(announce);
    announce = setTimeout(() => {
      status.textContent = `${head.textContent}. ${value.textContent} ${unit.textContent}. ${sub.textContent}`;
    }, 600);
  };
  daily.addEventListener('input', onInput);
  days.addEventListener('input', onInput);

  $('runwayControls').hidden = false;
  render();

  // First view: the arc sweeps out from now to how far the data gets. It starts once any of the
  // block reaches the top 60% of the viewport, not at a share of the block, so a short viewport
  // (small phone, large zoom or text) that can never show half of it still gets a full dial.
  if (!reduceMotion) {
    root.classList.add('is-primed');
    setDial(0);
    value.textContent = size(0);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        root.classList.remove('is-primed');
        root.classList.add('is-sweeping');
        // Let the empty dial paint before the sweep starts
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            render({ animate: true });
            setTimeout(() => root.classList.remove('is-sweeping'), 1500);
          })
        );
      },
      { rootMargin: '0px 0px -40% 0px', threshold: 0 }
    );
    io.observe(root);
  }
}
