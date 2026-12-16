/* ==========================================================================
   CASE STUDY PAGES
   The pages are static HTML and fully readable without this script. It adds
   icons, the cover's dither reveal (2D canvas, skipped under reduced
   motion) and highlights the current section in the contents list.
   No three.js, GSAP or Lenis here.
   ========================================================================== */

import { createIcons, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight } from 'lucide';
import { createDitherReveal } from './ditherReveal.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

createIcons({ icons: { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight } });

// Cover screenshot resolves out of the dither, as on the home page
const shot = document.querySelector('.case-cover .work-shot');
const img = shot?.querySelector('img');
if (shot && img && !reduceMotion) {
  const reveal = createDitherReveal(shot.querySelector('.work-shot-inner'));
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      reveal.play(img, 'enter');
    },
    { threshold: 0.35 }
  );
  io.observe(shot);
}

// Contents list: mark the section being read
const tocLinks = [...document.querySelectorAll('.case-toc a[href^="#"]')];
const sections = tocLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
if (sections.length) {
  const visible = new Set();
  const mark = () => {
    const current = sections.find((s) => visible.has(s));
    tocLinks.forEach((a) => {
      if (current && a.getAttribute('href') === `#${current.id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      mark();
    },
    { rootMargin: '-20% 0px -55% 0px' }
  );
  sections.forEach((s) => io.observe(s));
}
