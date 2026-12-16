/* ==========================================================================
   SEBASTIAN BUENO PORTFOLIO
   1. Render content from content.js
   2. Smooth scroll (Lenis) + GSAP ScrollTrigger motion
   3. Nav, menus, overlays, contact form
   Every scroll effect is skipped under prefers-reduced-motion.
   ========================================================================== */

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createIcons,
  ArrowDownRight,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  Copy,
  Download,
  FileText,
  House,
  Layers,
  List,
  Search,
  Send,
  Terminal,
  User,
  Waypoints,
  Wrench,
  X,
} from 'lucide';
import { links, projects, skillGroups, certifications } from './content.js';
import { buildGraph, describeNode } from './graph.js';
import { createDitherReveal } from './ditherReveal.js';

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
// three.js is the largest download on the site (~130 kB gzipped) and only draws
// the background and the system map. Without WebGL it can't run, so don't fetch it.
const hasWebGL = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
})();
const saveData = Boolean(navigator.connection?.saveData);
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let lenis = null;
let dither = null;

/* --------------------------------------------------------------------------
   HELPERS
   -------------------------------------------------------------------------- */
const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function renderIcons() {
  createIcons({
    icons: {
      ArrowDownRight, ArrowRight, ArrowUp, ArrowUpRight, Award, Copy, Download, FileText,
      House, Layers, List, Search, Send, Terminal, User, Waypoints, Wrench, X,
    },
  });
}

function navOffset() {
  const styles = getComputedStyle(document.documentElement);
  return parseFloat(styles.getPropertyValue('--nav-h')) + parseFloat(styles.getPropertyValue('--nav-top')) + 16;
}

function scrollToTarget(selector, { immediate = false } = {}) {
  const target = selector === '#hero' ? 0 : document.querySelector(selector);
  if (target === null) return;
  const behavior = reduceMotion || immediate ? 'auto' : 'smooth';
  if (lenis) {
    // Lenis already subtracts the page's scroll-padding-top (the nav's height), like scrollIntoView
    lenis.scrollTo(target, { duration: 1.4, immediate });
  } else if (target === 0) {
    window.scrollTo({ top: 0, behavior });
  } else {
    target.scrollIntoView({ behavior });
  }
}

// In-page links scroll with Lenis, so the browser never moves focus for them. Move it by hand,
// or the skip link and nav links leave keyboard users back at the top of the tab order.
function focusTarget(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  if (!el.matches('a[href], button, input, textarea, select, [tabindex]')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

let toastTimer;
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(links.email);
    showToast('Email address copied');
  } catch {
    showToast(`Couldn't copy. The address is ${links.email}`);
  }
}

/* --------------------------------------------------------------------------
   1. RENDER CONTENT
   -------------------------------------------------------------------------- */
function projectLink(project) {
  return project.links.live || project.links.source || null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDate(date) {
  const [year, month] = String(date).split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

function renderWork() {
  const stack = $('#workStack');
  const featured = projects.filter((p) => p.featured);

  stack.innerHTML = featured
    .map((p, index) => {
      const images = p.images
        .map(
          (img, i) =>
            `<img src="${img.src}" alt="${escapeHtml(img.alt)}" class="${i === 0 ? 'is-active' : ''}"
              width="1600" height="1000" ${index === 0 && i === 0 ? '' : 'loading="lazy"'} decoding="async">`
        )
        .join('');

      const thumbs =
        p.images.length > 1
          ? `<div class="work-thumbs" role="group" aria-label="${escapeHtml(p.title)} screenshots">
              ${p.images
                .map(
                  (img, i) => `<button type="button" class="work-thumb ${i === 0 ? 'is-active' : ''}" data-index="${i}"
                    aria-label="Show screenshot ${i + 1}: ${escapeHtml(img.alt)}" aria-pressed="${i === 0}">
                    <img src="${img.src}" alt="" loading="lazy" decoding="async" width="160" height="100">
                  </button>`
                )
                .join('')}
            </div>`
          : '';

      // The case study, when there is one, is the primary action; outbound links step back to ghost
      const buttons = [];
      let primary = !p.caseStudy;
      if (p.caseStudy) {
        buttons.push(`<a href="${p.caseStudy}" class="btn btn-solid magnetic">
          Case study<span class="sr-only">: ${escapeHtml(p.title)}</span> <i data-lucide="arrow-right"></i></a>`);
      }
      if (p.links.live) {
        buttons.push(`<a href="${p.links.live}" target="_blank" rel="noopener" class="btn ${primary ? 'btn-solid' : 'btn-ghost'} magnetic">
          Live site <i data-lucide="arrow-up-right"></i></a>`);
        primary = false;
      }
      if (p.links.source) {
        buttons.push(`<a href="${p.links.source}" target="_blank" rel="noopener" class="btn ${primary ? 'btn-solid' : 'btn-ghost'} magnetic">
          Source code <i data-lucide="arrow-up-right"></i></a>`);
      }
      if (!buttons.length && p.note) {
        buttons.push(`<p class="work-note">${escapeHtml(p.note)}</p>`);
      }

      return `
        <article class="work-card" data-project="${p.id}" style="z-index:${index + 1}">
          <div class="work-card-inner">
            <div class="work-media">
              <div class="work-shot"><div class="work-shot-inner">${images}</div></div>
              ${thumbs}
            </div>
            <div class="work-info">
              <p class="work-meta"><span>${formatDate(p.date)}</span><span>${escapeHtml(p.type)}</span><span>${escapeHtml(p.role)}</span></p>
              <h3 class="work-title">${escapeHtml(p.title)}</h3>
              <p class="work-tagline">${escapeHtml(p.tagline)}</p>
              ${p.description ? `<p class="work-desc">${escapeHtml(p.description)}</p>` : ''}
              <ul class="work-stack-list" aria-label="Built with">
                ${p.stack.map((t) => `<li class="chip chip-quiet">${escapeHtml(t)}</li>`).join('')}
              </ul>
              <div class="work-links">${buttons.join('')}</div>
            </div>
          </div>
        </article>`;
    })
    .join('');

  // Screenshot switching; each shot resolves out of the dither on first view and on every switch
  $$('.work-card', stack).forEach((card) => {
    const shots = $$('.work-shot img', card);
    const thumbs = $$('.work-thumb', card);
    let current = 0;
    let reveal = null;
    if (!reduceMotion && shots.length) {
      reveal = createDitherReveal($('.work-shot-inner', card));
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          reveal.play(shots[current], 'enter');
        },
        { threshold: 0.35 }
      );
      io.observe($('.work-shot', card));
    }
    const show = (i) => {
      if (i === current) return;
      current = i;
      reveal?.play(shots[i], 'switch');
      shots.forEach((s, n) => s.classList.toggle('is-active', n === i));
      thumbs.forEach((t, n) => {
        t.classList.toggle('is-active', n === i);
        t.setAttribute('aria-pressed', String(n === i));
      });
    };
    thumbs.forEach((thumb) => {
      const i = Number(thumb.dataset.index);
      thumb.addEventListener('click', () => show(i));
      if (finePointer) thumb.addEventListener('mouseenter', () => show(i));
    });
  });
}

function renderArchive() {
  const list = $('#archiveList');
  const sorted = [...projects].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $('#archiveCount').textContent = `${sorted.length} projects`;

  const VISIBLE = 6;
  list.innerHTML = sorted
    .map((p, i) => {
      const extra = i >= VISIBLE ? ' is-extra' : '';
      const href = projectLink(p);
      const inner = `
        <span class="archive-year">${formatDate(p.date)}</span>
        <span class="archive-name"><strong>${escapeHtml(p.title)}</strong><span>${escapeHtml(p.tagline)}</span></span>
        <span class="archive-type">${escapeHtml(p.type)}<small>${escapeHtml(p.role)}</small></span>
        <span class="archive-tech">${p.stack.map(escapeHtml).join(', ')}</span>
        <span class="archive-arrow" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>`;
      const img = p.images[0]?.src || '';
      return href
        ? `<li class="archive-row${extra}"><a class="archive-link" href="${href}" target="_blank" rel="noopener" data-img="${img}">${inner}</a></li>`
        : `<li class="archive-row${extra}"><div class="archive-link is-static" data-img="${img}">${inner}</div></li>`;
    })
    .join('');

  // Show the newest few; the rest sit behind a toggle so the list stays scannable
  if (sorted.length > VISIBLE) {
    const archive = $('#archive');
    archive.classList.add('is-collapsed');
    const wrap = document.createElement('div');
    wrap.className = 'archive-more';
    wrap.innerHTML = `<button type="button" class="btn btn-ghost" aria-expanded="false" aria-controls="archiveList">
      Show all ${sorted.length} projects</button>`;
    list.after(wrap);
    const btn = $('button', wrap);
    btn.addEventListener('click', () => {
      const open = archive.classList.toggle('is-collapsed') === false;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Show fewer' : `Show all ${sorted.length} projects`;
      if (!open) scrollToTarget('#archive');
      ScrollTrigger.refresh();
    });
  }
}

const levelLabel = { daily: 'daily', working: 'working', exploring: 'exploring' };

function renderSkills() {
  const grid = $('#skillsGrid');
  const hint = finePointer ? 'Hover a tool to see where I have used it.' : 'Tap a tool to see where I have used it.';

  grid.innerHTML = skillGroups
    .map(
      (group) => `
      <article class="skill-cell" data-group="${group.id}">
        <header class="skill-cell-head">
          <h3>${escapeHtml(group.title)}</h3>
          <span class="skill-count" aria-hidden="true">${group.skills.length}</span>
        </header>
        <ul class="skill-chips">
          ${group.skills
            .map(
              (s) => `<li><button type="button" class="chip chip-${s.level}" data-note="${escapeHtml(s.note)}">
                ${escapeHtml(s.name)}<span class="sr-only">, ${levelLabel[s.level]}</span></button></li>`
            )
            .join('')}
        </ul>
        <p class="skill-note" aria-live="polite" data-default="${hint}">${hint}</p>
      </article>`
    )
    .join('');

  $$('.skill-cell', grid).forEach((cell) => {
    const note = $('.skill-note', cell);
    const reset = () => {
      note.textContent = note.dataset.default;
      note.classList.remove('is-live');
    };
    $$('.chip', cell).forEach((chip) => {
      const show = () => {
        const name = chip.childNodes[0].textContent.trim();
        note.textContent = `${name}: ${chip.dataset.note}`;
        note.classList.add('is-live');
      };
      chip.addEventListener('mouseenter', show);
      chip.addEventListener('focus', show);
      chip.addEventListener('click', show);
      chip.addEventListener('mouseleave', reset);
      chip.addEventListener('blur', reset);
    });
  });
}

function renderCerts() {
  $('#certList').innerHTML = certifications
    .map(
      (c) => `
      <article class="cert">
        <div class="cert-info">
          <p class="cert-issuer">${escapeHtml(c.issuer)}, ${c.year}</p>
          <h3 class="cert-title">${escapeHtml(c.title)}</h3>
          <p class="cert-desc">${escapeHtml(c.description)}</p>
          <ul class="cert-tags">${c.tags.map((t) => `<li class="chip chip-quiet">${escapeHtml(t)}</li>`).join('')}</ul>
          <div class="cert-actions">
            <button type="button" class="btn btn-solid" data-cert="${c.id}">View certificate <i data-lucide="award"></i></button>
            <a href="${c.pdf}" class="btn btn-ghost" download>Download PDF <i data-lucide="download"></i></a>
          </div>
        </div>
        <div class="cert-stage">
          <div class="cert-tilt">
            <button type="button" class="cert-frame" data-cert="${c.id}" aria-label="View ${escapeHtml(c.title)} certificate full size">
              <img src="${c.image}" alt="" width="2160" height="1215" loading="lazy" decoding="async">
            </button>
          </div>
        </div>
      </article>`
    )
    .join('');
}

function renderCv() {
  $('#cvProjects').innerHTML = projects
    .filter((p) => p.id !== 'portfolio')
    .map((p) => `<li><strong>${escapeHtml(p.title)}</strong> (${escapeHtml(p.role)}): ${escapeHtml(p.tagline)} <span class="cv-stack">${p.stack.slice(0, 4).map(escapeHtml).join(', ')}</span></li>`)
    .join('');
  $('#cvCerts').innerHTML = certifications
    .map((c) => `<li><strong>${escapeHtml(c.title)}</strong>, ${escapeHtml(c.issuer)} (${c.year})</li>`)
    .join('');

  // The PDF button stays visible; it only becomes a download once public/assets/resume.pdf exists
  fetch(links.resume, { method: 'HEAD' })
    .then((res) => {
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !type.includes('pdf')) return;
      const btn = $('#cvDownload');
      btn.removeAttribute('aria-disabled');
      btn.classList.remove('is-disabled');
      btn.href = links.resume;
      btn.setAttribute('download', 'Sebastian-Bueno-Resume.pdf');
      btn.querySelector('span').textContent = 'Download PDF';
    })
    .catch(() => {});
}

/* --------------------------------------------------------------------------
   2. SMOOTH SCROLL + BACKGROUND
   -------------------------------------------------------------------------- */
function initLenis() {
  if (reduceMotion) return;
  lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function initBackground() {
  // The dither is decoration: it waits for the load event so three.js doesn't compete with the
  // portrait and fonts, and it is skipped without WebGL or when the visitor asked to save data
  const start = () =>
    import('./dither.js')
      .then(({ initDither }) => {
        dither = initDither({
          canvasId: 'globalDitherCanvas',
          waveColor: [0.85, 0.85, 0.92],
          disableAnimation: reduceMotion,
          enableMouseInteraction: finePointer,
          mouseRadius: 0.3,
          colorNum: 9.6,
          waveAmplitude: 0.05,
          waveFrequency: 3.0,
          waveSpeed: 0.05,
          pixelSize: 2.0,
        });
        if (window.scrollY > window.innerHeight) dither?.setPaused(true);
      })
      .catch(() => {});
  if (hasWebGL && !saveData) {
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  }

  // The dither recedes once the hero is gone, and stops rendering while hidden
  gsap.to('#bgScrim', {
    opacity: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom 20%',
      scrub: true,
      onLeave: () => dither?.setPaused(true),
      onEnterBack: () => dither?.setPaused(false),
    },
  });
}

/* --------------------------------------------------------------------------
   3. HERO
   -------------------------------------------------------------------------- */
function initHero() {
  const lines = $$('.hero-line > span');
  const barItems = $$('.hero-bar > *');

  if (reduceMotion) {
    document.documentElement.classList.add('intro-done');
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'expo.out' },
    onComplete: () => document.documentElement.classList.add('intro-done'),
  });

  tl.fromTo('#nav', { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, clearProps: 'transform' })
    .fromTo(
      '#heroPortrait',
      { opacity: 0, y: 60, scale: 1.06, filter: 'blur(14px)' },
      { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1.6, clearProps: 'filter' },
      0.1
    )
    .fromTo(
      lines,
      { yPercent: 110, rotateX: -70, opacity: 0, transformPerspective: 800, transformOrigin: '50% 100%' },
      { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.3, stagger: 0.12 },
      0.35
    )
    .fromTo(barItems, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08 }, 0.9);

  // Scroll-out: the name splits apart in depth while the portrait sinks
  const mm = gsap.matchMedia();
  mm.add('(min-width: 701px)', () => {
    const out = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
    });
    out
      .to('.hero-line-1', { xPercent: -28, opacity: 0.15 }, 0)
      .to('.hero-line-2', { xPercent: 30, opacity: 0.15 }, 0)
      .to('.hero-line-3', { xPercent: -24, opacity: 0.15 }, 0)
      .to('#heroPortraitWrap', { yPercent: 18, scale: 0.9, opacity: 0.35 }, 0)
      .to('#heroGlow', { opacity: 0 }, 0)
      .to('.hero-bar', { y: -60, opacity: 0 }, 0);
  });
  mm.add('(max-width: 700px)', () => {
    gsap.to('#heroPortraitWrap', {
      yPercent: 12,
      opacity: 0.4,
      ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
    });
  });

  // Subtle pointer parallax on the portrait (desktop only)
  if (finePointer) {
    const stage = $('#heroStage');
    const img = $('#heroPortrait');
    const rx = gsap.quickTo(img, 'rotationY', { duration: 0.8, ease: 'power3' });
    const ry = gsap.quickTo(img, 'rotationX', { duration: 0.8, ease: 'power3' });
    const tx = gsap.quickTo(img, 'x', { duration: 0.8, ease: 'power3' });
    gsap.set(img, { transformPerspective: 900 });
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      rx(px * 8);
      ry(-py * 6);
      tx(px * 14);
    });
    stage.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
      tx(0);
    });
  }
}

/* --------------------------------------------------------------------------
   4. SECTION MOTION
   -------------------------------------------------------------------------- */

// Wraps each word of a heading in a mask so it can rise into view
function splitWords(el) {
  const nodes = [...el.childNodes];
  el.textContent = '';
  let last = null;
  const addWord = (content) => {
    const outer = document.createElement('span');
    outer.className = 'split-word';
    const inner = document.createElement('span');
    inner.append(content);
    outer.append(inner);
    el.append(outer);
    last = inner;
  };
  nodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          el.append(' ');
          last = null;
        } else {
          addWord(part);
        }
      });
    } else if (node.nodeName === 'BR') {
      el.append(node);
      last = null;
    } else if (last) {
      last.append(node);
    } else {
      addWord(node);
    }
  });
  return $$('.split-word > span', el);
}

function initHeadings() {
  $$('[data-split]').forEach((el) => {
    const words = splitWords(el);
    if (reduceMotion) return;
    gsap.fromTo(
      words,
      { yPercent: 115, rotate: 4 },
      {
        yPercent: 0,
        rotate: 0,
        duration: 1.1,
        stagger: 0.07,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%' },
      }
    );
  });
}

function initAbout() {
  const statement = $('[data-scrub-words]');
  if (statement) {
    const text = statement.textContent.trim().replace(/\s+/g, ' ');
    statement.innerHTML = text
      .split(' ')
      .map((w) => `<span class="w">${escapeHtml(w)}</span>`)
      .join(' ');

    if (!reduceMotion) {
      gsap.to($$('.w', statement), {
        opacity: 1,
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 45%', scrub: true },
      });
    }
  }

  if (reduceMotion) return;
  gsap.from('.about-card', {
    y: 30,
    opacity: 0,
    duration: 1,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.about-card', start: 'top 90%' },
  });
  $$('.fact').forEach((fact) => {
    gsap.from(fact.children, {
      y: 36,
      opacity: 0,
      duration: 1,
      stagger: 0.08,
      ease: 'expo.out',
      scrollTrigger: { trigger: fact, start: 'top 88%' },
    });
  });
}

function initWork() {
  if (reduceMotion) return;
  const cards = $$('.work-card');
  const mm = gsap.matchMedia();

  // Desktop: cards pin in a stack; each one tilts back and dims as the next slides over it
  mm.add('(min-width: 901px)', () => {
    const top = navOffset() + 8;
    const last = cards[cards.length - 1];

    cards.forEach((card, i) => {
      const inner = $('.work-card-inner', card);

      gsap.from(inner, {
        y: 120,
        rotateX: 14,
        transformPerspective: 1600,
        transformOrigin: '50% 0%',
        opacity: 0,
        ease: 'expo.out',
        duration: 1.4,
        scrollTrigger: { trigger: card, start: 'top 85%' },
      });

      if (i === cards.length - 1) return;

      ScrollTrigger.create({
        trigger: card,
        start: `top ${top}px`,
        endTrigger: last,
        end: `top ${top}px`,
        pin: true,
        pinSpacing: false,
      });

      gsap.to(card, {
        scale: 0.9,
        rotateX: -7,
        y: -18,
        transformPerspective: 1600,
        transformOrigin: '50% 0%',
        ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: `top ${top}px`, scrub: true },
      });

      gsap.to(inner, {
        '--veil': 0.6,
        ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top 70%', end: `top ${top}px`, scrub: true },
      });
    });
  });

  // Smaller screens: simple rise-in plus a light image parallax
  mm.add('(max-width: 900px)', () => {
    cards.forEach((card) => {
      gsap.from(card, {
        y: 60,
        opacity: 0,
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: card, start: 'top 90%' },
      });
      gsap.fromTo(
        $('.work-shot-inner', card),
        { yPercent: -4 },
        {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true },
        }
      );
    });
  });
}

function initArchive() {
  const rows = $$('.archive-row');
  if (!reduceMotion) {
    gsap.from(rows, {
      y: 30,
      opacity: 0,
      duration: 0.9,
      stagger: 0.06,
      ease: 'expo.out',
      scrollTrigger: { trigger: '#archiveList', start: 'top 88%' },
    });
  }

  // Floating screenshot that follows the cursor over each row
  if (!finePointer) return;
  const preview = $('#archivePreview');
  const img = $('img', preview);
  const moveX = gsap.quickTo(preview, 'x', { duration: 0.5, ease: 'power3' });
  const moveY = gsap.quickTo(preview, 'y', { duration: 0.5, ease: 'power3' });

  $$('.archive-link').forEach((row) => {
    row.addEventListener('mouseenter', () => {
      if (!row.dataset.img) return;
      img.src = row.dataset.img;
      preview.classList.add('is-visible');
    });
    row.addEventListener('mouseleave', () => preview.classList.remove('is-visible'));
  });

  $('#archiveList').addEventListener('mousemove', (e) => {
    moveX(e.clientX + 24);
    moveY(e.clientY - 90);
  });
}

/* --------------------------------------------------------------------------
   SYSTEM MAP
   The list and readout are plain HTML and work on their own. The WebGL map
   (three.js, shared chunk with the hero dither) loads when the section is close.
   -------------------------------------------------------------------------- */
function initSystemMap() {
  const stage = $('#systemStage');
  if (!stage) return;
  const graph = buildGraph(projects);
  const list = $('#systemList');
  const title = $('.system-readout-title');
  const body = $('#systemReadoutBody');
  const { counts } = graph;
  const idle = {
    title: 'All systems',
    body: `${counts.projects} projects, ${counts.tools} tools and ${counts.links} links between them. Hover or tap a node to trace it.`,
  };
  $('#systemStats').textContent = `${counts.projects} projects / ${counts.tools} tools / ${counts.links} links`;

  list.innerHTML = graph.nodes
    .filter((node) => node.kind === 'project')
    .map(
      (node) => `<li><button type="button" class="system-item" data-node="${escapeHtml(node.id)}" aria-pressed="false">
        <span>${escapeHtml(node.label)}</span><small>${node.neighbors.size}</small></button></li>`
    )
    .join('');
  const items = $$('.system-item', list);

  let map = null;
  let pinned = null;

  const show = (node, isPinned = false) => {
    const text = node ? describeNode(graph, node) : idle;
    title.textContent = text.title;
    body.textContent = text.body;
    title.classList.toggle('is-pinned', Boolean(node && isPinned));
  };
  const syncPressed = () => {
    items.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.node === pinned)));
  };
  show(null);

  // The list drives the map (and still works if WebGL never loads)
  items.forEach((btn) => {
    const id = btn.dataset.node;
    const node = graph.byId.get(id);
    const enter = () => {
      if (map) map.hover(id);
      else show(node);
    };
    const leave = () => {
      if (map) map.hover(null);
      else show(pinned ? graph.byId.get(pinned) : null, true);
    };
    btn.addEventListener('mouseenter', enter);
    btn.addEventListener('focus', enter);
    btn.addEventListener('mouseleave', leave);
    btn.addEventListener('blur', leave);
    btn.addEventListener('click', () => {
      if (map) {
        map.pin(id);
        pinned = map.pinned?.id ?? null;
      } else {
        pinned = pinned === id ? null : id;
        show(pinned ? node : null, true);
      }
      syncPressed();
    });
  });

  const load = () =>
    import('./systemmap.js')
      .then(({ initSystemMap: start }) => {
        map = start({
          canvas: $('#systemCanvas'),
          labelsEl: $('#systemLabels'),
          graph,
          reduceMotion,
          onFocus: (node, isPinned) => {
            show(node, isPinned);
            pinned = map ? (map.pinned?.id ?? null) : pinned;
            syncPressed();
          },
        });
        if (pinned) map.pin(pinned);
        stage.classList.add('is-live');
        if (!reduceMotion) {
          ScrollTrigger.create({
            trigger: stage,
            start: 'top 95%',
            end: 'top 25%',
            scrub: true,
            onUpdate: (self) => map.setProgress(self.progress),
            onRefresh: (self) => map.setProgress(self.progress),
          });
        }
      })
      .catch(() => stage.classList.add('is-fallback'));

  if (hasWebGL) {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        load();
      },
      { rootMargin: '600px 0px' }
    );
    io.observe(stage);
  } else {
    stage.classList.add('is-fallback');
  }

  if (!reduceMotion) {
    gsap.from(['.system-readout', '.system-list li'], {
      y: 24,
      opacity: 0,
      duration: 0.9,
      stagger: 0.04,
      ease: 'expo.out',
      scrollTrigger: { trigger: '.system-panel', start: 'top 85%' },
    });
  }
}

function initSkills() {
  if (reduceMotion) return;
  gsap.from('.skill-cell', {
    y: 90,
    rotateX: 24,
    opacity: 0,
    transformPerspective: 1400,
    transformOrigin: '50% 100%',
    duration: 1.3,
    stagger: { each: 0.1, from: 'start' },
    ease: 'expo.out',
    scrollTrigger: { trigger: '#skillsGrid', start: 'top 85%' },
  });
  gsap.from('.skills-legend li', {
    opacity: 0,
    y: 12,
    duration: 0.8,
    stagger: 0.06,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.skills-legend', start: 'top 90%' },
  });
}

function initCerts() {
  $$('[data-cert]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cert = certifications.find((c) => c.id === btn.dataset.cert);
      if (!cert) return;
      $('#certModalTitle').textContent = cert.title;
      $('#certModalMeta').textContent = `${cert.issuer}, ${cert.year}`;
      $('#certModalImg').src = cert.image;
      $('#certModalImg').alt = `${cert.title} certificate`;
      $('#certModalDownload').href = cert.pdf;
      openOverlay($('#certModal'));
    });
  });

  if (reduceMotion) return;

  $$('.cert').forEach((cert) => {
    const frame = $('.cert-frame', cert);
    const tilt = $('.cert-tilt', cert);

    // The certificate unfolds from a tilted plane as it scrolls into view
    gsap.fromTo(
      frame,
      { rotateX: 38, rotateY: -16, rotateZ: 3, y: 80, scale: 0.88, transformPerspective: 1400 },
      {
        rotateX: 0,
        rotateY: 0,
        rotateZ: 0,
        y: 0,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: cert, start: 'top 95%', end: 'center 55%', scrub: 0.6 },
      }
    );
    gsap.from($$('.cert-info > *', cert), {
      y: 30,
      opacity: 0,
      duration: 1,
      stagger: 0.07,
      ease: 'expo.out',
      scrollTrigger: { trigger: cert, start: 'top 80%' },
    });

    if (!finePointer) return;
    gsap.set(tilt, { transformPerspective: 1200 });
    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.6, ease: 'power3' });
    tilt.addEventListener('pointermove', (e) => {
      const r = tilt.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
    });
    tilt.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
    });
  });
}

function initContactMotion() {
  if (reduceMotion) return;
  gsap.from(['.contact-info > *', '.contact-form'], {
    y: 40,
    opacity: 0,
    duration: 1.1,
    stagger: 0.08,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.contact-grid', start: 'top 85%' },
  });
  gsap.fromTo(
    '#footerWordmark',
    { yPercent: 70 },
    {
      yPercent: 0,
      ease: 'none',
      scrollTrigger: { trigger: '#footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
    }
  );
}

function initMagnetic() {
  if (reduceMotion || !finePointer) return;
  $$('.magnetic').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.22);
      y((e.clientY - r.top - r.height / 2) * 0.32);
    });
    el.addEventListener('pointerleave', () => {
      x(0);
      y(0);
    });
  });
}

/* --------------------------------------------------------------------------
   5. NAVIGATION
   -------------------------------------------------------------------------- */
function initNav() {
  const nav = $('#nav');
  const glider = $('#navGlider');
  const navLinks = $$('.nav-link');
  const menuLinks = $$('.mobile-menu-links a');

  const moveGlider = (link) => {
    if (!link) {
      glider.style.opacity = '0';
      return;
    }
    glider.style.opacity = '1';
    glider.style.width = `${link.offsetWidth}px`;
    glider.style.transform = `translateX(${link.offsetLeft}px)`;
  };

  const setActive = (id) => {
    let activeLink = null;
    navLinks.forEach((l) => {
      const on = l.dataset.section === id;
      l.classList.toggle('is-active', on);
      if (on) {
        activeLink = l;
        l.setAttribute('aria-current', 'true');
      } else {
        l.removeAttribute('aria-current');
      }
    });
    menuLinks.forEach((l) => l.classList.toggle('is-active', l.dataset.section === id));
    moveGlider(activeLink);
  };

  ['about', 'projects', 'arsenal', 'credentials', 'contact'].forEach((id) => {
    ScrollTrigger.create({
      trigger: `#${id}`,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => self.isActive && setActive(id),
    });
  });
  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom 45%',
    onToggle: (self) => self.isActive && setActive('hero'),
  });
  // The system map is part of the work, so "Work" stays lit across it
  ScrollTrigger.create({
    trigger: '#system',
    start: 'top 45%',
    end: 'bottom 45%',
    onToggle: (self) => self.isActive && setActive('projects'),
  });
  window.addEventListener('resize', () => moveGlider($('.nav-link.is-active')));

  // Scroll progress line
  gsap.to('#navProgress', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
  });

  // Hide on scroll down, show on scroll up
  ScrollTrigger.create({
    start: 'top -240',
    end: 'max',
    onUpdate: (self) => {
      if (document.documentElement.classList.contains('menu-open')) return;
      nav.classList.toggle('is-hidden', self.direction === 1);
    },
    onLeaveBack: () => nav.classList.remove('is-hidden'),
  });

  // In-page anchors
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) return;
    if (!document.querySelector(hash)) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(hash);
    focusTarget(hash);
  });

  // Mobile menu
  const menuBtn = $('#menuBtn');
  const menu = $('#mobileMenu');
  menuBtn.addEventListener('click', () => {
    if (document.documentElement.classList.contains('menu-open')) closeMenu();
    else {
      document.documentElement.classList.add('menu-open');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', 'Close menu');
      menu.setAttribute('aria-hidden', 'false');
      nav.classList.remove('is-hidden');
      lenis?.stop();
    }
  });
}

function closeMenu() {
  if (!document.documentElement.classList.contains('menu-open')) return;
  document.documentElement.classList.remove('menu-open');
  $('#menuBtn').setAttribute('aria-expanded', 'false');
  $('#menuBtn').setAttribute('aria-label', 'Open menu');
  $('#mobileMenu').setAttribute('aria-hidden', 'true');
  lenis?.start();
}

/* --------------------------------------------------------------------------
   6. OVERLAYS (résumé, certificate, quick nav)
   -------------------------------------------------------------------------- */
let openEl = null;
let lastFocus = null;

function focusables(root) {
  return $$('a[href], button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])', root).filter(
    (el) => !el.hidden && el.offsetParent !== null
  );
}

function openOverlay(el) {
  if (openEl) closeOverlay(true);
  lastFocus = document.activeElement;
  openEl = el;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('is-open'));
  lenis?.stop();
  document.body.style.overflow = 'hidden';
  const first = el.querySelector('input') || focusables(el)[0];
  first?.focus();
}

function closeOverlay(immediate = false) {
  if (!openEl) return;
  const el = openEl;
  openEl = null;
  el.classList.remove('is-open');
  const hide = () => {
    el.hidden = true;
  };
  if (immediate) hide();
  else setTimeout(hide, 260);
  lenis?.start();
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}

function initOverlays() {
  $$('.overlay').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-close]')) closeOverlay();
    });
  });

  $$('[data-open-cv]').forEach((btn) => btn.addEventListener('click', () => openOverlay($('#cvModal'))));
  $('#copyEmailBtn').addEventListener('click', copyEmail);

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (openEl?.id === 'cmdPalette') closeOverlay();
      else openPalette();
      return;
    }
    if (!openEl) {
      if (e.key === 'Escape') closeMenu();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlay();
    } else if (e.key === 'Tab') {
      const items = focusables(openEl);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  initPalette();
}

let paletteIndex = 0;
function visibleOptions() {
  return $$('#cmdList li').filter((li) => !li.hidden);
}

// The input is a combobox over the destination list; with nothing matching it has nothing to point at
function syncCombobox() {
  const input = $('#cmdInput');
  const open = !term.on && visibleOptions().length > 0;
  input.setAttribute('aria-expanded', String(open));
  if (!open) input.removeAttribute('aria-activedescendant');
}

function highlight(i) {
  syncCombobox();
  // In terminal mode the list is hidden, so there is no option for the input to point at
  if (term.on || $('#cmdList').hidden) {
    $('#cmdInput').removeAttribute('aria-activedescendant');
    return;
  }
  const options = visibleOptions();
  if (!options.length) return;
  paletteIndex = (i + options.length) % options.length;
  $$('#cmdList li').forEach((o) => {
    const on = o === options[paletteIndex];
    o.classList.toggle('is-active', on);
    o.setAttribute('aria-selected', String(on));
  });
  // Focus stays in the input; the active option is announced through it
  $('#cmdInput').setAttribute('aria-activedescendant', options[paletteIndex].id);
  options[paletteIndex].scrollIntoView({ block: 'nearest' });
}

function openPalette(mode = 'nav') {
  const input = $('#cmdInput');
  input.value = mode === 'terminal' ? '> ' : '';
  $$('#cmdList li').forEach((li) => (li.hidden = false));
  setTerminal(mode === 'terminal');
  openOverlay($('#cmdPalette'));
  highlight(0);
}

function runOption(li) {
  if (!li) return;
  closeOverlay(true);
  if (li.dataset.target) {
    scrollToTarget(li.dataset.target);
    focusTarget(li.dataset.target);
  }
  else if (li.dataset.action === 'cv') openOverlay($('#cvModal'));
  else if (li.dataset.action === 'email') copyEmail();
  else if (li.dataset.action === 'terminal') openPalette('terminal');
}

/* --------------------------------------------------------------------------
   TERMINAL MODE (type ">" in the palette)
   A tiny shell over content.js: ls, stack, open, whoami, contact, map.
   -------------------------------------------------------------------------- */
const term = { on: false, history: [], cursor: 0, booted: false };

function setTerminal(on) {
  term.on = on;
  $('#cmdPalette').classList.toggle('is-term', on);
  $('#cmdList').hidden = on;
  $('#cmdTerm').hidden = !on;
  syncCombobox();
  if (on && !term.booted) {
    term.booted = true;
    print([`bueno.sh: ${projects.length} projects loaded. Type help.`], 'is-muted');
  }
}

function print(lines, cls = '') {
  const out = $('#cmdTerm');
  lines.forEach((line) => {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = line;
    out.append(p);
  });
  while (out.childElementCount > 80) out.firstElementChild.remove();
  out.scrollTop = out.scrollHeight;
}

function findProject(query) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return (
    projects.find((p) => p.id === q) ||
    projects.find((p) => p.title.toLowerCase() === q) ||
    projects.find((p) => p.id.startsWith(q) || p.title.toLowerCase().startsWith(q)) ||
    projects.find((p) => p.title.toLowerCase().includes(q))
  );
}

const COMMANDS = {
  help: () => [
    'ls                 list every project',
    'stack <project>    what a project runs on',
    'open <project>     open its live site or source',
    'whoami             the short version',
    'contact            copy my email address',
    'map                jump to the system map',
    'clear              clear the screen',
    'exit               back to quick navigation',
  ],
  ls: () =>
    [...projects]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((p) => `${p.date}  ${p.id.padEnd(15)}${p.title}`),
  stack: (arg) => {
    const p = findProject(arg);
    if (!p) return [arg ? `stack: no project matches "${arg}". Try ls.` : 'usage: stack <project>'];
    return [`${p.title}: ${p.stack.join(', ')}`];
  },
  open: (arg) => {
    const p = findProject(arg);
    if (!p) return [arg ? `open: no project matches "${arg}". Try ls.` : 'usage: open <project>'];
    const url = projectLink(p);
    if (!url) return [`${p.title} has no public link. ${p.note || ''}`.trim()];
    window.open(url, '_blank', 'noopener');
    return [`opening ${url}`];
  },
  whoami: () => [
    'Sebastian Miguel Bueno',
    'Computer Science student at Batangas State University, from Calamba, Laguna.',
    'Builds web apps, games and Android tools. Open to internships.',
  ],
  contact: () => {
    copyEmail();
    return [`${links.email} (copied)`];
  },
  map: () => {
    closeOverlay(true);
    scrollToTarget('#system');
    return [];
  },
  clear: () => {
    $('#cmdTerm').textContent = '';
    return [];
  },
  exit: () => {
    $('#cmdInput').value = '';
    setTerminal(false);
    highlight(0);
    return [];
  },
  sudo: () => ['Permission denied. Asking nicely works better: contact'],
};

function runCommand(raw) {
  const line = raw.replace(/^>\s*/, '').trim();
  if (!line) return;
  term.history.push(line);
  term.cursor = term.history.length;
  print([`> ${line}`], 'is-cmd');
  const [name, ...rest] = line.split(/\s+/);
  const fn = Object.hasOwn(COMMANDS, name.toLowerCase()) ? COMMANDS[name.toLowerCase()] : null;
  const output = fn ? fn(rest.join(' ')) : [`${name}: command not found. Type help.`];
  if (output.length) print(output);
  if (term.on) $('#cmdInput').value = '> ';
}

function completeCommand(input) {
  const arg = /^>\s*(stack|open)\s+(\S*)$/i.exec(input.value);
  if (arg) {
    const p = findProject(arg[2]);
    if (p) input.value = `> ${arg[1].toLowerCase()} ${p.id}`;
    return;
  }
  const cmd = /^>\s*(\w+)$/.exec(input.value);
  if (cmd) {
    const hit = Object.keys(COMMANDS).find((k) => k.startsWith(cmd[1].toLowerCase()));
    if (hit) input.value = `> ${hit} `;
  }
}

function initPalette() {
  const input = $('#cmdInput');
  $('#cmdOpenBtn').addEventListener('click', () => openPalette());

  input.addEventListener('input', () => {
    if (input.value.startsWith('>') !== term.on) setTerminal(input.value.startsWith('>'));
    if (term.on) return;
    const q = input.value.trim().toLowerCase();
    $$('#cmdList li').forEach((li) => (li.hidden = q && !li.textContent.toLowerCase().includes(q)));
    highlight(0);
  });

  input.addEventListener('keydown', (e) => {
    if (term.on) {
      if (e.key === 'Enter') {
        e.preventDefault();
        runCommand(input.value);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!term.history.length) return;
        const delta = e.key === 'ArrowUp' ? -1 : 1;
        term.cursor = Math.max(0, Math.min(term.history.length, term.cursor + delta));
        input.value = `> ${term.history[term.cursor] ?? ''}`;
      } else if (e.key === 'Tab' && !e.shiftKey && input.value.trim().length > 1) {
        e.preventDefault();
        e.stopPropagation();
        completeCommand(input);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlight(paletteIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlight(paletteIndex - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runOption(visibleOptions()[paletteIndex]);
    }
  });

  $$('#cmdList li').forEach((li, i) => {
    li.id = `cmdOption${i}`;
    li.addEventListener('click', () => runOption(li));
    li.addEventListener('mousemove', () => highlight(visibleOptions().indexOf(li)));
  });
}

/* --------------------------------------------------------------------------
   7. CONTACT FORM
   Opens the visitor's email app with the message filled in.
   (No backend, so we never pretend a message was "sent".)
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = $('#contactForm');
  const fields = {
    name: { el: $('#inputName'), check: (v) => (v ? '' : 'Please add your name.') },
    email: {
      el: $('#inputEmail'),
      check: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please enter a valid email address.'),
    },
    message: {
      el: $('#inputMessage'),
      check: (v) => (v.length >= 10 ? '' : 'A few more words, please (at least 10 characters).'),
    },
  };

  const setError = (el, msg) => {
    const error = $(`#${el.id}Error`);
    error.textContent = msg;
    el.closest('.field').classList.toggle('has-error', Boolean(msg));
    el.setAttribute('aria-invalid', String(Boolean(msg)));
    if (msg) el.setAttribute('aria-describedby', error.id);
    else el.removeAttribute('aria-describedby');
  };

  Object.values(fields).forEach(({ el, check }) => {
    el.addEventListener('input', () => {
      if (el.closest('.field').classList.contains('has-error')) setError(el, check(el.value.trim()));
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstInvalid = null;
    Object.values(fields).forEach(({ el, check }) => {
      const msg = check(el.value.trim());
      setError(el, msg);
      if (msg && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const name = fields.name.el.value.trim();
    const email = fields.email.el.value.trim();
    const message = fields.message.el.value.trim();
    const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
    window.location.href = `mailto:${links.email}?subject=${subject}&body=${body}`;
    showToast('Opening your email app');
  });
}

/* --------------------------------------------------------------------------
   BOOT
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  renderWork();
  renderArchive();
  renderSkills();
  renderCerts();
  renderCv();
  renderIcons();

  initLenis();
  initBackground();
  initHero();
  initHeadings();
  initAbout();
  initWork();
  initArchive();
  initSystemMap();
  initSkills();
  initCerts();
  initContactMotion();
  initMagnetic();
  initNav();
  initOverlays();
  initContactForm();

  // Re-measure once fonts and images have settled
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());

  // Arriving with a hash (/#contact from a case study, or typed in): the browser's own jump is
  // undone by the refreshes above, so land on the target again once they have run
  const loaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', resolve, { once: true });
  });
  Promise.all([loaded, document.fonts?.ready]).then(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id || !document.getElementById(id)) return;
    const selector = `#${CSS.escape(id)}`;
    requestAnimationFrame(() => {
      scrollToTarget(selector, { immediate: true });
      focusTarget(selector);
    });
  });
});
