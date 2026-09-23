/* ==========================================================================
   SEBASTIAN MIGUEL BUENO - PORTFOLIO APPLICATION JAVASCRIPT
   Features: Hero Section, Lenis Smooth Scroll, GSAP Motion System,
   Interactive Monolith Project Cards, Filterable Project Archive,
   Spatial Radar Arsenal, Certifications Preview, Web Audio Synthesizer
   ========================================================================== */

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createIcons, icons } from 'lucide';
import { initDither } from './dither.js';

// Register GSAP Plugin
gsap.registerPlugin(ScrollTrigger);

// ==========================================
// 1. INITIALIZE LUCIDE ICONS
// ==========================================
function initIcons() {
  createIcons({ icons });
}

// ==========================================
// 2. LENIS SMOOTH SCROLLING
// ==========================================
let lenis;

function initLenis() {
  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.5,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);
}

// ==========================================
// 3. MINIMALIST MONOLITH PROJECTS (EXPANDING & 3-PICTURE FLASH SLIDESHOW)
// ==========================================
function initMonolithProjectCards() {
  const cards = document.querySelectorAll('.monolith-card');

  cards.forEach(card => {
    const slideImgs = card.querySelectorAll('.slider-img');
    const slideDots = card.querySelectorAll('.slide-dot');
    const counterBadge = card.querySelector('.curr-slide-num');

    let currentSlide = 0;
    let slideTimer = null;

    function goToSlide(idx) {
      currentSlide = idx;
      slideImgs.forEach((img, i) => {
        img.classList.toggle('active', i === idx);
      });
      slideDots.forEach((dot, i) => {
        dot.classList.toggle('active', i === idx);
      });
      if (counterBadge) {
        counterBadge.textContent = String(idx + 1).padStart(2, '0');
      }
    }

    // Direct dot click navigation
    slideDots.forEach((dot, idx) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        goToSlide(idx);
        soundFx.playClick();
      });
    });

    // 3D Parallax Tilt on Mouse Move with Dynamic Inner Shadow Tracking
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const xPct = (e.clientX - rect.left) / rect.width - 0.5;
      const yPct = (e.clientY - rect.top) / rect.height - 0.5;

      gsap.to(card, {
        rotateY: xPct * 10,
        rotateX: -yPct * 10,
        duration: 0.35,
        ease: 'power2.out',
        transformPerspective: 1000
      });

      const innerCard = card.querySelector('.monolith-inner');
      if (innerCard) {
        gsap.to(innerCard, {
          boxShadow: `${-xPct * 24}px ${-yPct * 24}px 32px rgba(0, 0, 0, 0.55), inset ${xPct * 12}px ${yPct * 12}px 18px rgba(255, 255, 255, 0.08)`,
          duration: 0.35,
          ease: 'power2.out'
        });
      }
    });

    // Hover Enter: Play audio, start slideshow, and trigger tech tag micro-stagger wave
    card.addEventListener('mouseenter', () => {
      soundFx.playBeep(920, 0.04);

      // Micro-stagger wave animation on tech tags
      const tags = card.querySelectorAll('.monolith-tags .tech-tag');
      if (tags.length) {
        gsap.fromTo(tags,
          { y: 0 },
          {
            y: -4,
            duration: 0.18,
            stagger: 0.035,
            ease: 'power2.out',
            yoyo: true,
            repeat: 1
          }
        );
      }

      // Instantly cycle through the 3 preview pictures every 1.3s
      clearInterval(slideTimer);
      slideTimer = setInterval(() => {
        const next = (currentSlide + 1) % slideImgs.length;
        goToSlide(next);
      }, 1300);
    });

    // Hover Leave: Reset tilt, shadow & pause slideshow
    card.addEventListener('mouseleave', () => {
      clearInterval(slideTimer);
      gsap.to(card, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.7,
        ease: 'power3.out'
      });

      const innerCard = card.querySelector('.monolith-inner');
      if (innerCard) {
        gsap.to(innerCard, {
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.37), inset 0 0 0 rgba(255, 255, 255, 0)',
          duration: 0.7,
          ease: 'power3.out'
        });
      }
    });
  });
}

// ==========================================
// 4. SPATIAL SKILLS INTERACTION & DYNAMIC GEOMETRY LOCK
// ==========================================
function initOrbitalRadar() {
  const stage = document.getElementById('orbitalRadarStage');
  const core = document.querySelector('.central-core-node');
  const svg = document.getElementById('radarSvg');
  const nodes = document.querySelectorAll('.spatial-node');
  const popover = document.getElementById('skillPopoverCard');
  const popoverNotch = document.getElementById('popoverNotch');
  const popoverTitle = document.getElementById('popoverTitle');
  const popoverRoleBadge = document.getElementById('popoverRoleBadge');
  const popoverProficiencyFill = document.getElementById('popoverProficiencyFill');
  const popoverProficiencyPct = document.getElementById('popoverProficiencyPct');
  const popoverDetail = document.getElementById('popoverDetail');
  const popoverIconWrap = document.getElementById('popoverIconWrap');
  const popoverChipList = document.getElementById('popoverChipList');
  const popoverArchiveBtn = document.getElementById('popoverArchiveBtn');
  const filterTabs = document.querySelectorAll('#arsenalFilters .matrix-tab');
  const laserBeams = document.querySelectorAll('.laser-beam');
  const rings = document.querySelectorAll('.orbit-ring');

  let hasAnimatedIn = false;

  // Dynamic geometry synchronization that locks SVG laser lines to pill centers
  function syncRadarGeometry() {
    if (!stage || !core || !svg) return;
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width === 0 || stageRect.height === 0) return;

    const coreRect = core.getBoundingClientRect();
    const cx = coreRect.left + coreRect.width / 2 - stageRect.left;
    const cy = coreRect.top + coreRect.height / 2 - stageRect.top;

    svg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);

    // Polar Grid Lines
    const gridH = document.getElementById('radarGridH');
    const gridV = document.getElementById('radarGridV');
    const gridD1 = document.getElementById('radarGridD1');
    const gridD2 = document.getElementById('radarGridD2');

    if (gridH) {
      gridH.setAttribute('x1', '0');
      gridH.setAttribute('y1', cy);
      gridH.setAttribute('x2', stageRect.width);
      gridH.setAttribute('y2', cy);
    }
    if (gridV) {
      gridV.setAttribute('x1', cx);
      gridV.setAttribute('y1', '0');
      gridV.setAttribute('x2', cx);
      gridV.setAttribute('y2', stageRect.height);
    }
    if (gridD1) {
      const diagSpan = Math.min(stageRect.width, stageRect.height) * 0.45;
      gridD1.setAttribute('x1', cx - diagSpan);
      gridD1.setAttribute('y1', cy - diagSpan * 0.55);
      gridD1.setAttribute('x2', cx + diagSpan);
      gridD1.setAttribute('y2', cy + diagSpan * 0.55);
    }
    if (gridD2) {
      const diagSpan = Math.min(stageRect.width, stageRect.height) * 0.45;
      gridD2.setAttribute('x1', cx - diagSpan);
      gridD2.setAttribute('y1', cy + diagSpan * 0.55);
      gridD2.setAttribute('x2', cx + diagSpan);
      gridD2.setAttribute('y2', cy - diagSpan * 0.55);
    }

    // Dynamic Concentric Rings centered at (cx, cy)
    const baseRadius = Math.min(stageRect.width, stageRect.height) * 0.14;
    const ringList = [
      { id: 'radarRing1', r: baseRadius * 1.0 },
      { id: 'radarRing2', r: baseRadius * 1.55 },
      { id: 'radarRing3', r: baseRadius * 2.2 },
      { id: 'radarRing4', r: baseRadius * 2.9 },
      { id: 'radarRing5', r: baseRadius * 3.6 }
    ];
    ringList.forEach(({ id, r }) => {
      const ringEl = document.getElementById(id);
      if (ringEl) {
        ringEl.setAttribute('cx', cx);
        ringEl.setAttribute('cy', cy);
        ringEl.setAttribute('r', r);
        ringEl.style.transformOrigin = `${cx}px ${cy}px`;
      }
    });

    // Sweep line
    const sweepBeam = document.getElementById('radarSweepBeam');
    const sweepGroup = document.getElementById('radarSweepGroup');
    if (sweepBeam) {
      sweepBeam.setAttribute('x1', cx);
      sweepBeam.setAttribute('y1', cy);
      sweepBeam.setAttribute('x2', cx);
      sweepBeam.setAttribute('y2', Math.max(0, cy - baseRadius * 3.6));
    }
    if (sweepGroup) {
      sweepGroup.style.transformOrigin = `${cx}px ${cy}px`;
    }

    // Laser Beams connected directly to each pill badge center
    laserBeams.forEach(beam => {
      const targetClass = beam.getAttribute('data-target');
      const node = document.querySelector(`.${targetClass}`);
      if (node) {
        const badge = node.querySelector('.node-badge') || node;
        const bRect = badge.getBoundingClientRect();
        const nx = bRect.left + bRect.width / 2 - stageRect.left;
        const ny = bRect.top + bRect.height / 2 - stageRect.top;

        beam.setAttribute('x1', cx);
        beam.setAttribute('y1', cy);
        beam.setAttribute('x2', nx);
        beam.setAttribute('y2', ny);
      }
    });
  }

  // Calculate distance of each node to center and sort ascending (closest to center first)
  function getSortedNodesByDistance(nodeList = nodes) {
    if (!stage || !core) return Array.from(nodeList);
    const stageRect = stage.getBoundingClientRect();
    const coreRect = core.getBoundingClientRect();
    const cx = coreRect.left + coreRect.width / 2 - stageRect.left;
    const cy = coreRect.top + coreRect.height / 2 - stageRect.top;

    const sorted = Array.from(nodeList).map(node => {
      const badge = node.querySelector('.node-badge') || node;
      const bRect = badge.getBoundingClientRect();
      const nx = bRect.left + bRect.width / 2 - stageRect.left;
      const ny = bRect.top + bRect.height / 2 - stageRect.top;
      const dist = Math.hypot(nx - cx, ny - cy);
      return { node, dist };
    });

    sorted.sort((a, b) => a.dist - b.dist);
    return sorted.map(item => item.node);
  }

  // Outward Radial Pop-in Sequence Starting from Systems Core
  function playRadialBloomSequence(filterCategory = 'all', isInitial = false) {
    if (!stage || !core) return;
    syncRadarGeometry();

    const visibleNodes = Array.from(nodes).filter(node => {
      const cat = node.getAttribute('data-category');
      return filterCategory === 'all' || cat === filterCategory;
    });

    const hiddenNodes = Array.from(nodes).filter(node => !visibleNodes.includes(node));
    const sortedNodes = getSortedNodesByDistance(visibleNodes);

    const tl = gsap.timeline({
      onUpdate: syncRadarGeometry
    });

    // 1. Systems Core Ignition
    tl.to(core, {
      scale: 1,
      opacity: 1,
      duration: 0.55,
      ease: 'back.out(2)',
      onStart: () => {
        soundFx.playBeep(520, 0.05);
      }
    }, 0);

    // Expanding Radar Orbit Rings
    if (rings.length) {
      tl.fromTo(rings, {
        scale: 0.2,
        opacity: 0
      }, {
        scale: 1,
        opacity: 1,
        duration: 0.6,
        stagger: 0.06,
        ease: 'power2.out'
      }, 0.05);
    }

    // 2. Dim hidden nodes if filtering
    if (hiddenNodes.length > 0) {
      tl.to(hiddenNodes, {
        opacity: 0.12,
        scale: 0.8,
        duration: 0.35,
        pointerEvents: 'none',
        ease: 'power2.out'
      }, 0);

      laserBeams.forEach(beam => {
        const targetClass = beam.getAttribute('data-target');
        const isHidden = hiddenNodes.some(n => n.classList.contains(targetClass));
        if (isHidden) {
          beam.classList.add('dimmed');
        }
      });
    }

    // 3. Radial Pop-In Wave from Center Outward: Closest to Center First -> Outer Orbit Last
    sortedNodes.forEach((node, index) => {
      const targetClass = Array.from(node.classList).find(c => c.startsWith('node-'));
      const matchingBeam = targetClass ? document.querySelector(`.laser-beam[data-target="${targetClass}"]`) : null;

      // Progressive stagger delay proportional to distance rank
      const nodeDelay = 0.18 + index * 0.08;

      tl.fromTo(node, {
        scale: 0,
        opacity: 0
      }, {
        scale: 1,
        opacity: 1,
        pointerEvents: 'auto',
        duration: 0.5,
        ease: 'back.out(1.8)',
        onStart: () => {
          // Acoustic frequency scaling with radial distance (600Hz -> 1180Hz)
          const freq = 600 + index * 48;
          soundFx.playBeep(freq, 0.025);

          const aura = node.querySelector('.node-aura');
          if (aura) {
            aura.classList.add('pulse-bloom');
            setTimeout(() => aura.classList.remove('pulse-bloom'), 1200);
          }

          if (matchingBeam) {
            matchingBeam.classList.remove('dimmed');
            gsap.fromTo(matchingBeam, { opacity: 0 }, { opacity: 1, duration: 0.3 });
          }
        }
      }, nodeDelay);
    });
  }

  let activeNode = null;
  let popoverCloseTimer = null;

  function showPopoverForNode(node) {
    if (!node || !popover || !stage) return;
    clearTimeout(popoverCloseTimer);
    activeNode = node;

    const skill = node.getAttribute('data-skill') || '';
    const pct = node.getAttribute('data-pct') || '';
    const role = node.getAttribute('data-role') || node.getAttribute('data-cat') || '';
    const detail = node.getAttribute('data-detail') || '';
    const chips = (node.getAttribute('data-chips') || '').split(',').filter(Boolean);

    // Active state toggling across nodes
    nodes.forEach(n => n.classList.remove('active'));
    node.classList.add('active');

    if (popoverTitle) popoverTitle.textContent = skill;
    if (popoverRoleBadge) popoverRoleBadge.textContent = role.toUpperCase();
    if (popoverProficiencyFill) {
      gsap.to(popoverProficiencyFill, {
        width: pct,
        duration: 0.35,
        ease: 'power2.out'
      });
    }
    if (popoverProficiencyPct) popoverProficiencyPct.textContent = pct;
    if (popoverDetail) popoverDetail.textContent = detail;

    // Clone SVG icon into popover
    const svgWrap = node.querySelector('.node-svg-wrap');
    if (popoverIconWrap && svgWrap) {
      popoverIconWrap.innerHTML = svgWrap.innerHTML;
    }

    // Render dynamic capability tags
    if (popoverChipList) {
      popoverChipList.innerHTML = chips.map(c => `<span class="tech-chip">${c.trim()}</span>`).join('');
    }

    // Update query for repo filter
    if (popoverArchiveBtn) {
      popoverArchiveBtn.setAttribute('data-skill-query', skill.toLowerCase());
    }

    // Highlight matching laser beam
    laserBeams.forEach(b => {
      const isTarget = node.classList.contains(b.getAttribute('data-target'));
      b.classList.toggle('active-beam', isTarget);
      b.classList.toggle('highlighted', isTarget);
    });

    // Calculate position relative to stage
    const stageRect = stage.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    const nodeCenterX = nodeRect.left + nodeRect.width / 2 - stageRect.left;
    const nodeCenterY = nodeRect.top + nodeRect.height / 2 - stageRect.top;

    // If node is in upper 26% of stage (< 175px from top), place popover below node
    const isTopEdge = (nodeRect.top - stageRect.top) < 175;
    popover.classList.toggle('position-bottom', isTopEdge);

    // Clamp horizontal position so popover never clips past stage edges
    const popoverWidth = Math.min(320, stageRect.width - 24);
    const halfWidth = popoverWidth / 2;
    const minX = halfWidth + 8;
    const maxX = stageRect.width - halfWidth - 8;
    const clampedX = Math.max(minX, Math.min(maxX, nodeCenterX));

    // Shift notch dynamically to point to nodeCenterX
    const notchOffset = nodeCenterX - clampedX;
    if (popoverNotch) {
      popoverNotch.style.left = `calc(50% + ${notchOffset}px)`;
    }

    popover.style.left = `${clampedX}px`;
    if (isTopEdge) {
      popover.style.top = `${nodeCenterY + nodeRect.height / 2 + 12}px`;
    } else {
      popover.style.top = `${nodeCenterY - nodeRect.height / 2 - 12}px`;
    }

    popover.classList.add('visible');
    popover.setAttribute('aria-hidden', 'false');
    syncRadarGeometry();
  }

  function hidePopover() {
    clearTimeout(popoverCloseTimer);
    popoverCloseTimer = setTimeout(() => {
      if (popover) {
        popover.classList.remove('visible');
        popover.setAttribute('aria-hidden', 'true');
      }
      nodes.forEach(n => n.classList.remove('active'));
      laserBeams.forEach(b => {
        b.classList.remove('active-beam');
        b.classList.remove('highlighted');
      });
      activeNode = null;
      syncRadarGeometry();
    }, 180);
  }

  // Allow interacting with the popover (e.g. clicking FILTER REPOS) without closing
  popover?.addEventListener('mouseenter', () => {
    clearTimeout(popoverCloseTimer);
  });
  popover?.addEventListener('mouseleave', () => {
    hidePopover();
  });

  // Hover & Click Inspector Telemetry Updates
  nodes.forEach(node => {
    node.addEventListener('mouseenter', () => {
      showPopoverForNode(node);
      soundFx.playBeep(860, 0.025);
    });

    node.addEventListener('mouseleave', () => {
      hidePopover();
    });

    node.addEventListener('click', (e) => {
      e.stopPropagation();
      showPopoverForNode(node);
      soundFx.playClick();
    });
  });

  // Click outside or Escape key closes popover
  document.addEventListener('click', (e) => {
    if (popover && popover.classList.contains('visible') && !popover.contains(e.target) && !Array.from(nodes).some(n => n.contains(e.target))) {
      popover.classList.remove('visible');
      popover.setAttribute('aria-hidden', 'true');
      nodes.forEach(n => n.classList.remove('active'));
      laserBeams.forEach(b => {
        b.classList.remove('active-beam');
        b.classList.remove('highlighted');
      });
      activeNode = null;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && popover && popover.classList.contains('visible')) {
      popover.classList.remove('visible');
      popover.setAttribute('aria-hidden', 'true');
      nodes.forEach(n => n.classList.remove('active'));
      laserBeams.forEach(b => {
        b.classList.remove('active-beam');
        b.classList.remove('highlighted');
      });
      activeNode = null;
    }
  });

  // Filter Repos Button Action (Connects to Project Archive!)
  popoverArchiveBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const query = popoverArchiveBtn.getAttribute('data-skill-query') || '';
    const projectsSec = document.getElementById('projects');
    const searchInput = document.getElementById('archiveSearchInput');

    if (projectsSec) {
      projectsSec.setAttribute('data-projects-mode', 'archive');
      const modeBtns = document.querySelectorAll('.mode-switch-btn');
      modeBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-mode') === 'archive'));
      const modeGlider = document.getElementById('modeGlider');
      const activeBtn = document.querySelector('.mode-switch-btn[data-mode="archive"]');
      const switcher = document.getElementById('projectsModeSwitcher');
      if (modeGlider && switcher && activeBtn) {
        const sRect = switcher.getBoundingClientRect();
        const bRect = activeBtn.getBoundingClientRect();
        modeGlider.style.width = `${bRect.width}px`;
        modeGlider.style.transform = `translateX(${bRect.left - sRect.left - 4}px)`;
      }

      if (searchInput) {
        searchInput.value = query;
        searchInput.dispatchEvent(new Event('input'));
      }

      lenis?.scrollTo(projectsSec, { offset: -40 });
      soundFx.playTransmission();
      showToast(`FILTERING ARCHIVE FOR "${query.toUpperCase()}"`);
    }
  });

  // Category Filter Tabs (All, Frontend, Backend, Frameworks)
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      soundFx.playClick();

      // Close open popover when changing category filter
      if (popover && popover.classList.contains('visible')) {
        popover.classList.remove('visible');
        popover.setAttribute('aria-hidden', 'true');
        activeNode = null;
      }

      const targetCategory = tab.getAttribute('data-category') || 'all';
      playRadialBloomSequence(targetCategory);
    });
  });

  // ScrollTrigger to trigger radial bloom when section comes into view
  if (stage) {
    // Initial hidden state for scroll trigger
    gsap.set(core, { scale: 0, opacity: 0 });
    gsap.set(nodes, { scale: 0, opacity: 0, pointerEvents: 'none' });
    laserBeams.forEach(b => b.style.opacity = '0');

    ScrollTrigger.create({
      trigger: stage,
      start: 'top 78%',
      once: true,
      onEnter: () => {
        hasAnimatedIn = true;
        playRadialBloomSequence('all', true);
      }
    });

    // Fallback: If stage is already in viewport on load
    setTimeout(() => {
      if (!hasAnimatedIn) {
        const rect = stage.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          hasAnimatedIn = true;
          playRadialBloomSequence('all', true);
        }
      }
    }, 400);
  }

  // Window Resize & Dynamic Frame Locking
  window.addEventListener('resize', syncRadarGeometry);
  requestAnimationFrame(syncRadarGeometry);
  setTimeout(syncRadarGeometry, 100);
  setTimeout(syncRadarGeometry, 500);
}

// ==========================================
// 5. SCALABLE CERTIFICATIONS CONTROLLER
// ==========================================
function initCertifications() {
  const certTabs = document.querySelectorAll('#certFilters .cert-tab');
  const certCards = document.querySelectorAll('#certificationsGrid .cert-card');
  const verifyBtns = document.querySelectorAll('.cert-verify-btn');
  const certModal = document.getElementById('certModal');
  const certModalClose = document.getElementById('certModalClose');
  const certModalTitle = document.getElementById('certModalTitle');
  const certModalIssuerText = document.getElementById('certModalIssuerText');
  const certModalId = document.getElementById('certModalId');
  const certModalHash = document.getElementById('certModalHash');
  const certModalImg = document.getElementById('certModalImg');
  const certModalDownload = document.getElementById('certModalDownload');

  // Category Filtering for Certifications
  certTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      certTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      soundFx.playClick();

      const filter = tab.getAttribute('data-cert-cat');

      certCards.forEach(card => {
        const cat = card.getAttribute('data-cert-cat');
        if (filter === 'all' || cat === filter) {
          card.style.display = 'flex';
          gsap.fromTo(card, { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.4 });
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  function closeCertModal() {
    if (certModal) {
      certModal.classList.remove('active');
      lenis?.start();
    }
  }

  // Credential Verification & Full View Action Trigger
  verifyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-cert-id') || 'CERT-VERIFIED';
      const hash = btn.getAttribute('data-hash') || '0x0000';
      const title = btn.getAttribute('data-cert-title') || 'Certificate Credential';
      const issuer = btn.getAttribute('data-issuer') || 'Accreditation Issuer';
      const img = btn.getAttribute('data-cert-img') || '/assets/cert-asean-sap-2026.png';
      const pdf = btn.getAttribute('data-cert-pdf') || '/assets/cert-asean-sap-2026.pdf';

      if (certModalTitle) certModalTitle.textContent = title;
      if (certModalIssuerText) certModalIssuerText.textContent = issuer;
      if (certModalId) certModalId.textContent = `ID: ${id}`;
      if (certModalHash) certModalHash.textContent = `HASH: ${hash}`;
      if (certModalImg) certModalImg.src = img;
      if (certModalDownload) {
        certModalDownload.href = pdf;
        certModalDownload.setAttribute('download', `${title.replace(/[^a-zA-Z0-9]/g, '_')}_Certificate.pdf`);
      }

      if (certModal) {
        certModal.classList.add('active');
        lenis?.stop();
      }

      soundFx.playTransmission();
      showToast(`OPENED CREDENTIAL: ${id}`);
    });
  });

  certModalClose?.addEventListener('click', () => {
    closeCertModal();
    soundFx.playClick();
  });

  certModal?.addEventListener('click', (e) => {
    if (e.target === certModal) {
      closeCertModal();
      soundFx.playClick();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && certModal?.classList.contains('active')) {
      closeCertModal();
    }
  });
}

// ==========================================
// 6. WEB AUDIO API SOUND FX SYNTHESIZER
// ==========================================
class SoundFX {
  constructor() {
    this.audioCtx = null;
    this.muted = false;
  }

  init() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioContext();
    }
  }

  playBeep(freq = 800, dur = 0.03) {
    if (this.muted) return;
    this.init();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.audioCtx.currentTime + dur);

    gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + dur);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + dur);
  }

  playClick() {
    if (this.muted) return;
    this.init();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.audioCtx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.12, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.05);
  }

  playTransmission() {
    if (this.muted) return;
    this.init();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, this.audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(1200, this.audioCtx.currentTime + 0.2);

    gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.2);
  }
}

const soundFx = new SoundFX();

function initSoundToggle() {
  const soundToggleBtn = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const drawerSoundToggle = document.getElementById('drawerSoundToggle');
  const drawerSoundIcon = document.getElementById('drawerSoundIcon');

  function updateSoundUI() {
    if (soundIcon) {
      soundIcon.setAttribute('data-lucide', soundFx.muted ? 'volume-x' : 'volume-2');
    }
    if (drawerSoundIcon) {
      drawerSoundIcon.setAttribute('data-lucide', soundFx.muted ? 'volume-x' : 'volume-2');
    }
    if (drawerSoundToggle) {
      const textSpan = drawerSoundToggle.querySelector('span');
      if (textSpan) textSpan.textContent = soundFx.muted ? 'AUDIO FX: OFF' : 'AUDIO FX: ON';
    }
    initIcons();
  }

  function toggleSound() {
    soundFx.muted = !soundFx.muted;
    if (!soundFx.muted) {
      soundFx.playTransmission();
    }
    showToast(soundFx.muted ? 'UI AUDIO MUTED' : 'UI AUDIO ACTIVATED');
    updateSoundUI();
  }

  soundToggleBtn?.addEventListener('click', toggleSound);
  drawerSoundToggle?.addEventListener('click', toggleSound);
}

// ==========================================
// 7. CUSTOM CYBER CURSOR
// ==========================================
function initCursor() {
  const cursorDot = document.getElementById('cursorDot');
  const cursorRing = document.getElementById('cursorRing');

  if (!cursorDot || !cursorRing) return;

  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    cursorDot.style.left = `${mouseX}px`;
    cursorDot.style.top = `${mouseY}px`;
  });

  function renderCursor() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;

    cursorRing.style.left = `${ringX}px`;
    cursorRing.style.top = `${ringY}px`;

    requestAnimationFrame(renderCursor);
  }

  renderCursor();

  // Hover states for interactive elements
  const hoverElements = document.querySelectorAll('a, button, input, textarea, .archive-row, .compact-card, .spatial-node, .cert-card');
  hoverElements.forEach((el) => {
    el.addEventListener('mouseenter', () => {
      document.body.classList.add('hovering-link');
      soundFx.playClick();
    });
    el.addEventListener('mouseleave', () => {
      document.body.classList.remove('hovering-link');
    });
  });
}

// ==========================================
// 8. GSAP SCROLLTRIGGER & KINETIC REVEALS
// ==========================================
function initAnimations() {
  // Sticky Navbar Blur Change on Scroll
  const navbar = document.getElementById('navbar');
  ScrollTrigger.create({
    start: 'top -50',
    onUpdate: (self) => {
      if (self.direction === 1) {
        navbar?.classList.add('scrolled');
      } else if (self.scroll() < 50) {
        navbar?.classList.remove('scrolled');
      }
    }
  });

  // DRAMATIC CINEMATIC HERO ENTRANCE TIMELINE
  const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  // 1. Floating Navbar Glides from Top
  heroTl.fromTo('#navbar',
    { y: -60, opacity: 0, scale: 0.95 },
    { y: 0, opacity: 1, scale: 1, duration: 1.0, ease: 'power3.out' }
  );

  // 2. Portrait Dramatic 3D Zoom & Unveil with Ambient Glow
  heroTl.fromTo('#heroPortrait',
    { scale: 1.25, x: -50, rotateY: 20, opacity: 0, filter: 'grayscale(100%) contrast(122%) brightness(92%) blur(16px)' },
    { scale: 1, x: 0, rotateY: 0, opacity: 1, filter: 'grayscale(100%) contrast(122%) brightness(92%) blur(0px)', duration: 1.4, ease: 'expo.out' },
    '-=0.7'
  );

  heroTl.fromTo('#portraitGlow',
    { scale: 0.3, opacity: 0 },
    { scale: 1, opacity: 1, duration: 1.6, ease: 'power2.out' },
    '-=1.2'
  );

  // 3. 3D Masked Typography Roll-Up with Blur & Perspective Rotation
  heroTl.fromTo('.hero-line',
    {
      y: '120%',
      rotateX: -80,
      rotateY: 10,
      opacity: 0,
      filter: 'blur(12px)'
    },
    {
      y: '0%',
      rotateX: 0,
      rotateY: 0,
      opacity: 1,
      filter: 'blur(0px)',
      stagger: 0.16,
      duration: 1.25,
      ease: 'expo.out',
      clearProps: 'transform,opacity,filter'
    },
    '-=1.2'
  );

  // 4. Subtitle Smooth Reveal with Soft Blur Wipe
  heroTl.fromTo('.hero-tagline-text',
    { y: 30, opacity: 0, filter: 'blur(8px)' },
    { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out', clearProps: 'filter' },
    '-=0.8'
  );

  // 5. Action CTAs High-Energy Elastic Pop
  heroTl.fromTo('.hero-action-deck .btn',
    { y: 30, scale: 0.88, opacity: 0 },
    { y: 0, scale: 1, opacity: 1, stagger: 0.12, duration: 0.75, ease: 'back.out(1.8)' },
    '-=0.6'
  );

  // 6. Social Channels Magnetic Spring Drop
  heroTl.fromTo('.social-handle-btn',
    { scale: 0, y: 25, opacity: 0 },
    { scale: 1, y: 0, opacity: 1, stagger: 0.05, duration: 0.6, ease: 'back.out(2.2)', clearProps: 'transform,opacity' },
    '-=0.5'
  );

  // Reveal Items Fade & Slide Up for Scroll Sections (Monolith cards handled separately)
  const revealItems = document.querySelectorAll('.reveal-item:not(.monolith-card)');
  revealItems.forEach((item) => {
    gsap.fromTo(item,
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: item,
          start: 'top 85%',
          toggleActions: 'play none none none'
        }
      }
    );
  });

  // Interactive 3D Parallax Tilt Effect on Emerging Text & Portrait Card
  const heroSection = document.getElementById('hero');
  const portraitCard = document.getElementById('portraitCard');
  const portraitGlow = document.getElementById('portraitGlow');
  const textWrapper = document.querySelector('.text-emerging-wrapper');

  if (heroSection) {
    heroSection.addEventListener('mousemove', (e) => {
      const rect = heroSection.getBoundingClientRect();
      const xPct = (e.clientX - rect.left) / rect.width - 0.5;
      const yPct = (e.clientY - rect.top) / rect.height - 0.5;

      if (textWrapper) {
        gsap.to(textWrapper, {
          rotateY: xPct * 12,
          rotateX: -yPct * 12,
          x: xPct * 10,
          y: yPct * 10,
          duration: 0.6,
          ease: 'power2.out'
        });
      }

      if (portraitCard) {
        gsap.to(portraitCard, {
          rotateY: xPct * 18,
          rotateX: -yPct * 18,
          x: xPct * 20,
          y: yPct * 20,
          duration: 0.6,
          ease: 'power2.out'
        });
      }

      if (portraitGlow) {
        gsap.to(portraitGlow, {
          x: xPct * 40,
          y: yPct * 40,
          duration: 0.6,
          ease: 'power2.out'
        });
      }
    });

    heroSection.addEventListener('mouseleave', () => {
      if (textWrapper) {
        gsap.to(textWrapper, {
          rotateY: 0,
          rotateX: 0,
          x: 0,
          y: 0,
          duration: 0.9,
          ease: 'power3.out'
        });
      }
      if (portraitCard) {
        gsap.to(portraitCard, {
          rotateY: 0,
          rotateX: 0,
          x: 0,
          y: 0,
          duration: 0.9,
          ease: 'power3.out'
        });
      }
      if (portraitGlow) {
        gsap.to(portraitGlow, {
          x: 0,
          y: 0,
          duration: 0.9,
          ease: 'power3.out'
        });
      }
    });
  }

  // Magnetic Button Effect
  const magneticTargets = document.querySelectorAll('.magnetic-target');
  magneticTargets.forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      gsap.to(btn, {
        x: x * 0.25,
        y: y * 0.25,
        duration: 0.3,
        ease: 'power2.out'
      });
    });

    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, {
        x: 0,
        y: 0,
        duration: 0.5,
        ease: 'elastic.out(1, 0.4)'
      });
    });
  });
}

// ==========================================
// 9. CV PREVIEW MODAL CONTROLLER
// ==========================================
function initModals() {
  const cvModal = document.getElementById('cvModal');
  const cvModalClose = document.getElementById('cvModalClose');
  const openCvBtns = document.querySelectorAll('#openCvBtn, .open-cv-trigger');

  // Open & Close CV Modal
  openCvBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      cvModal?.classList.add('active');
      lenis.stop();
      soundFx.playClick();
    });
  });

  cvModalClose?.addEventListener('click', () => {
    cvModal?.classList.remove('active');
    lenis.start();
  });

  cvModal?.addEventListener('click', (e) => {
    if (e.target === cvModal) {
      cvModal.classList.remove('active');
      lenis.start();
    }
  });

  document.getElementById('downloadCvAction')?.addEventListener('click', () => {
    showToast('RESUME PDF DOWNLOADED');
    soundFx.playTransmission();
  });
}

// ==========================================
// 10. UNIFIED PROJECTS VIEW SWITCHER & ARCHIVE LEDGER
// ==========================================
function initProjectsViewSwitcher() {
  const projectsSection = document.getElementById('projects');
  const modeBtns = document.querySelectorAll('.mode-switch-btn');
  const modeGlider = document.getElementById('modeGlider');
  const switcher = document.getElementById('projectsModeSwitcher');
  const expandBridgeBtn = document.getElementById('expandArchiveLedgerBtn');
  const subtitle = document.getElementById('projectsHeaderSubtitle');
  const navArchiveLink = document.getElementById('navArchiveLink');
  const drawerArchiveLink = document.getElementById('drawerArchiveLink');

  function updateModeGlider(btn) {
    if (!modeGlider || !switcher || !btn) return;
    const sRect = switcher.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    const left = bRect.left - sRect.left - 4;
    modeGlider.style.width = `${bRect.width}px`;
    modeGlider.style.transform = `translateX(${left}px)`;
  }

  function setProjectsMode(mode) {
    if (!projectsSection) return;
    projectsSection.setAttribute('data-projects-mode', mode);

    modeBtns.forEach(btn => {
      const isCurrent = btn.getAttribute('data-mode') === mode;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
      if (isCurrent) updateModeGlider(btn);
    });

    if (subtitle) {
      subtitle.textContent = mode === 'archive'
        ? 'COMPREHENSIVE LEDGER OF PRODUCTION DEPLOYMENTS & DISTRIBUTED SYSTEMS'
        : 'FLAGSHIP DEPLOYMENTS WITH LIVE 3D INTERACTIVE VIEWPORTS';
    }

    // Smooth unveil transition
    if (mode === 'archive') {
      gsap.fromTo('#projectsArchivePane',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
      );
    } else {
      gsap.fromTo('#projectsFeaturedPane',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
      );
    }
  }

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      setProjectsMode(mode);
      soundFx.playClick();
    });
  });

  expandBridgeBtn?.addEventListener('click', () => {
    setProjectsMode('archive');
    soundFx.playClick();
    const archivePane = document.getElementById('projectsArchivePane');
    if (archivePane) {
      lenis?.scrollTo(archivePane, { offset: -90 });
    }
  });

  [navArchiveLink, drawerArchiveLink].forEach(link => {
    link?.addEventListener('click', (e) => {
      e.preventDefault();
      setProjectsMode('archive');
      const targetSec = document.getElementById('projects');
      if (targetSec) {
        lenis?.scrollTo(targetSec, { offset: -40 });
      }
      soundFx.playClick();
    });
  });

  // Initialize glider position
  const activeModeBtn = document.querySelector('.mode-switch-btn.active');
  if (activeModeBtn) {
    setTimeout(() => updateModeGlider(activeModeBtn), 120);
  }
  window.addEventListener('resize', () => {
    const currentActive = document.querySelector('.mode-switch-btn.active');
    if (currentActive) updateModeGlider(currentActive);
  });
}

function initArchiveFilter() {
  const filterBtns = document.querySelectorAll('#archiveFilters .filter-btn');
  const searchInput = document.getElementById('archiveSearchInput');
  const clearBtn = document.getElementById('searchClearBtn');
  const resetBtn = document.getElementById('resetSearchBtn');
  const showingCount = document.getElementById('archiveShowingCount');
  const emptyState = document.getElementById('archiveEmptyState');
  const rows = document.querySelectorAll('#archiveTableBody .archive-row');

  let currentFilter = 'all';
  let searchQuery = '';

  function applyFilters() {
    let visibleCount = 0;
    const totalCount = rows.length;

    rows.forEach(row => {
      const category = row.getAttribute('data-category');
      const tech = (row.getAttribute('data-tech') || '').toLowerCase();
      const text = row.textContent.toLowerCase();

      const matchesFilter = currentFilter === 'all' || category === currentFilter;
      const matchesSearch = !searchQuery || text.includes(searchQuery) || tech.includes(searchQuery);

      if (matchesFilter && matchesSearch) {
        row.style.display = '';
        visibleCount++;
      } else {
        row.style.display = 'none';
      }
    });

    if (showingCount) {
      showingCount.textContent = `${visibleCount} OF ${totalCount} RECORDS`;
    }

    if (emptyState) {
      emptyState.style.display = visibleCount === 0 ? 'flex' : 'none';
    }

    if (clearBtn) {
      clearBtn.style.display = searchQuery.length > 0 ? 'flex' : 'none';
    }
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter') || 'all';
      soundFx.playClick();
      applyFilters();
    });
  });

  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    applyFilters();
  });

  clearBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    searchQuery = '';
    soundFx.playClick();
    applyFilters();
    searchInput?.focus();
  });

  resetBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    searchQuery = '';
    currentFilter = 'all';
    filterBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-filter') === 'all'));
    soundFx.playClick();
    applyFilters();
  });

  applyFilters();
}

// ==========================================
// 11. CONTACT FORM CONTROLLER
// ==========================================
function initContactForm() {
  const contactForm = document.getElementById('contactForm');
  const terminalOutput = document.getElementById('terminalOutput');
  const copyEmailBtn = document.getElementById('copyEmailBtn');

  // Copy Email Address
  copyEmailBtn?.addEventListener('click', () => {
    navigator.clipboard.writeText('bstybueno24@gmail.com');
    showToast('COPIED BSTYBUENO24@GMAIL.COM TO CLIPBOARD');
    soundFx.playClick();
  });

  // Form Submission
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    soundFx.playTransmission();

    const name = document.getElementById('inputName').value;
    const email = document.getElementById('inputEmail').value;

    if (!terminalOutput) return;

    terminalOutput.innerHTML = '';
    const logs = [
      `> Processing message from ${name} (${email})...`,
      `> Encrypting message contents...`,
      `> Transmitting message to BSTYBUENO24@GMAIL.COM...`,
      `> Message delivered successfully!`
    ];

    logs.forEach((log, index) => {
      setTimeout(() => {
        const line = document.createElement('div');
        line.className = index === 3 ? 't-line t-white' : 't-line t-silver';
        line.textContent = log;
        terminalOutput.appendChild(line);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
      }, index * 350);
    });

    setTimeout(() => {
      contactForm.reset();
      showToast('MESSAGE SENT SUCCESSFULLY');
    }, 1600);
  });
}

// ==========================================
// 12. COMMAND PALETTE MODAL (CTRL+K)
// ==========================================
function initCommandPalette() {
  const cmdPalette = document.getElementById('cmdPalette');
  const cmdTrigger = document.getElementById('cmdTrigger');
  const cmdInput = document.getElementById('cmdInput');
  const cmdItems = document.querySelectorAll('.cmd-item');

  function openPalette() {
    cmdPalette?.classList.add('active');
    cmdInput?.focus();
    lenis.stop();
    soundFx.playClick();
  }

  function closePalette() {
    cmdPalette?.classList.remove('active');
    lenis.start();
  }

  cmdTrigger?.addEventListener('click', openPalette);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      cmdPalette?.classList.contains('active') ? closePalette() : openPalette();
    }
    if (e.key === 'Escape' && cmdPalette?.classList.contains('active')) {
      closePalette();
    }
  });

  cmdPalette?.addEventListener('click', (e) => {
    if (e.target === cmdPalette) closePalette();
  });

  cmdInput?.addEventListener('input', () => {
    const val = cmdInput.value.toLowerCase();
    cmdItems.forEach(item => {
      const text = item.textContent.toLowerCase();
      item.style.display = text.includes(val) ? 'flex' : 'none';
    });
  });

  cmdItems.forEach(item => {
    item.addEventListener('click', () => {
      const action = item.getAttribute('data-action');
      const target = item.getAttribute('data-target');

      closePalette();

      if (action === 'nav' && target) {
        const mode = item.getAttribute('data-mode');
        if (mode) {
          const projectsSection = document.getElementById('projects');
          if (projectsSection) {
            projectsSection.setAttribute('data-projects-mode', mode);
            const modeBtns = document.querySelectorAll('.mode-switch-btn');
            modeBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-mode') === mode));
          }
        }
        const targetEl = document.querySelector(target);
        if (targetEl) lenis.scrollTo(targetEl, { offset: mode === 'archive' ? -40 : 0 });
      } else if (action === 'audio') {
        soundFx.muted = !soundFx.muted;
        showToast(soundFx.muted ? 'UI AUDIO MUTED' : 'UI AUDIO ACTIVATED');
      } else if (action === 'cv') {
        document.getElementById('cvModal')?.classList.add('active');
        lenis.stop();
      }
    });
  });
}

// ==========================================
// 13. TOAST NOTIFICATION SYSTEM
// ==========================================
function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i data-lucide="shield-check" class="text-accent"></i> <span>${message}</span>`;

  container.appendChild(toast);
  initIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// ==========================================
// 14. MINIMALIST SYSTEMS ARCHITECT NAVIGATION
// ==========================================
function initNavigation() {
  const navbar = document.getElementById('navbar');
  const navScrollLaser = document.getElementById('navScrollLaser');
  const navGlider = document.getElementById('navGlider');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileCloseBtn = document.getElementById('mobileCloseBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileDrawerBackdrop = document.getElementById('mobileDrawerBackdrop');
  const drawerLinks = document.querySelectorAll('.drawer-nav-item');
  const drawerCmdToggle = document.getElementById('drawerCmdToggle');

  // 1. Dynamic Gliding Indicator
  function updateGliderToElement(el) {
    if (!navGlider || !navMenu || !el) {
      if (navGlider) navGlider.style.opacity = '0';
      return;
    }
    const menuRect = navMenu.getBoundingClientRect();
    const itemRect = el.getBoundingClientRect();

    const left = itemRect.left - menuRect.left;
    const width = itemRect.width;

    navGlider.style.width = `${width}px`;
    navGlider.style.transform = `translateX(${left}px)`;
    navGlider.style.opacity = '1';
  }

  function updateActiveGlider() {
    const activeLink = document.querySelector('.nav-link.active');
    if (activeLink) {
      updateGliderToElement(activeLink);
    } else {
      if (navGlider) navGlider.style.opacity = '0';
    }
  }

  // Glider Hover Dynamics
  navLinks.forEach(link => {
    link.addEventListener('mouseenter', () => {
      updateGliderToElement(link);
      soundFx.playClick();
    });
  });

  navMenu?.addEventListener('mouseleave', () => {
    updateActiveGlider();
  });

  // 2. Real-time Scroll Spy & Section Highlighting
  function setActiveSection(targetId) {
    navLinks.forEach(link => link.classList.remove('active'));
    drawerLinks.forEach(link => link.classList.remove('active'));

    const activeDeskLink = document.querySelector(`.nav-link[data-section="${targetId}"]`);
    const activeDrawLink = document.querySelector(`.drawer-nav-item[data-section="${targetId}"]`);

    if (activeDeskLink) activeDeskLink.classList.add('active');
    if (activeDrawLink) activeDrawLink.classList.add('active');

    updateActiveGlider();
  }

  // Real-time Scroll Laser Bar & Floating Sticky Pill Morphing
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollHeight > 0 ? Math.min(1, Math.max(0, scrollTop / scrollHeight)) : 0;

    if (navScrollLaser) {
      navScrollLaser.style.transform = `scaleX(${progress})`;
    }

    if (scrollTop > 30) {
      navbar?.classList.add('scrolled');
    } else {
      navbar?.classList.remove('scrolled');
    }
  }, { passive: true });

  // IntersectionObserver for Section Detection
  const sectionElements = document.querySelectorAll('section[id]');
  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -55% 0px',
    threshold: 0
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        if (id) {
          const mappedId = id === 'about' ? 'hero' : id;
          setActiveSection(mappedId);
        }
      }
    });
  }, observerOptions);

  sectionElements.forEach(sec => observer.observe(sec));

  // Initialize Glider on Load and Window Resize
  setTimeout(updateActiveGlider, 150);
  window.addEventListener('resize', updateActiveGlider);

  // 3. Mobile Drawer Controller
  function openMobileDrawer() {
    mobileDrawer?.classList.add('open');
    mobileMenuBtn?.classList.add('active');
    mobileDrawer?.setAttribute('aria-hidden', 'false');
    lenis?.stop();
    soundFx.playClick();
  }

  function closeMobileDrawer() {
    mobileDrawer?.classList.remove('open');
    mobileMenuBtn?.classList.remove('active');
    mobileDrawer?.setAttribute('aria-hidden', 'true');
    lenis?.start();
  }

  mobileMenuBtn?.addEventListener('click', () => {
    if (mobileDrawer?.classList.contains('open')) {
      closeMobileDrawer();
    } else {
      openMobileDrawer();
    }
  });

  mobileCloseBtn?.addEventListener('click', closeMobileDrawer);
  mobileDrawerBackdrop?.addEventListener('click', closeMobileDrawer);

  drawerLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        closeMobileDrawer();
        const target = document.querySelector(href);
        if (target) lenis.scrollTo(target);
        soundFx.playClick();
      }
    });
  });

  drawerCmdToggle?.addEventListener('click', () => {
    closeMobileDrawer();
    const cmdPalette = document.getElementById('cmdPalette');
    const cmdInput = document.getElementById('cmdInput');
    cmdPalette?.classList.add('active');
    cmdInput?.focus();
    lenis?.stop();
    soundFx.playClick();
  });

  // Smooth Scroll for Desktop Nav Links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          lenis.scrollTo(target);
          soundFx.playClick();
        }
      }
    });
  });
}

// ==========================================
// 15. REACT BITS DITHER WAVE HERO BACKGROUND
// ==========================================
function initHeroCanvasAnimation() {
  initDither({
    canvasId: 'globalDitherCanvas',
    waveColor: [0.85, 0.85, 0.92],
    disableAnimation: false,
    enableMouseInteraction: true,
    mouseRadius: 0.3,
    colorNum: 9.6,
    waveAmplitude: 0.05,
    waveFrequency: 3.0,
    waveSpeed: 0.05,
    pixelSize: 2.0
  });
}

// ==========================================
// 16. ABOUT STEPPED CIRCUIT CONDUIT SEQUENTIAL TRANSITION-IN
// ==========================================
function initCircuitTimeline() {
  const conduitStage = document.getElementById('circuitConduitStage') || document.querySelector('.circuit-conduit-stage');
  const card1 = document.querySelector('.conduit-step-row.align-left .conduit-node-card');
  const trace1 = document.getElementById('conduitTrace1');
  const trace1Lines = trace1 ? trace1.querySelectorAll('.pcb-line-glow, .pcb-line-core') : [];
  const card2 = document.querySelector('.conduit-step-row.align-right .conduit-node-card');
  const trace2 = document.getElementById('conduitTrace2');
  const trace2Lines = trace2 ? trace2.querySelectorAll('.pcb-line-glow, .pcb-line-core') : [];
  const card3 = document.querySelector('.conduit-step-row.align-center .conduit-node-card');

  if (conduitStage && card1 && card2 && card3) {
    // Initial hidden state before transition in (blur to sharp + zero scale marks)
    gsap.set([card1, card2, card3], {
      opacity: 0,
      y: 40,
      scale: 0.94,
      filter: 'blur(6px)'
    });

    const allMarks = conduitStage.querySelectorAll('.node-corner-mark');
    if (allMarks.length) {
      gsap.set(allMarks, { scale: 0, opacity: 0 });
    }

    if (trace1Lines.length) {
      gsap.set(trace1Lines, {
        strokeDasharray: 100,
        strokeDashoffset: 100,
        opacity: 0
      });
    }

    if (trace2Lines.length) {
      gsap.set(trace2Lines, {
        strokeDasharray: 100,
        strokeDashoffset: 100,
        opacity: 0
      });
    }

    // Sequential Transition-In Timeline (Box 1 -> Line 1-2 -> Box 2 -> Line 2-3 -> Box 3)
    const circuitInTl = gsap.timeline({
      scrollTrigger: {
        trigger: conduitStage,
        start: 'top 78%',
        toggleActions: 'play none none none'
      }
    });

    circuitInTl
      // 1. Box 01 Transition In
      .to(card1, {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'filter',
        onStart: () => {
          soundFx.playBeep(750, 0.04);
          card1.classList.add('active-circuit-node');
          const marks = card1.querySelectorAll('.node-corner-mark');
          if (marks.length) {
            gsap.to(marks, { scale: 1, opacity: 1, duration: 0.45, stagger: 0.08, ease: 'back.out(2.2)' });
          }
        }
      })
      // 2. Line 1 -> 2 Traces across the conduit to Box 02
      .to(trace1Lines, {
        opacity: 1,
        strokeDashoffset: 0,
        duration: 0.8,
        ease: 'power2.inOut',
        onStart: () => soundFx.playBeep(820, 0.03)
      }, '+=0.05')
      // 3. Box 02 Transition In
      .to(card2, {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'filter',
        onStart: () => {
          soundFx.playBeep(880, 0.04);
          card2.classList.add('active-circuit-node');
          const marks = card2.querySelectorAll('.node-corner-mark');
          if (marks.length) {
            gsap.to(marks, { scale: 1, opacity: 1, duration: 0.45, stagger: 0.08, ease: 'back.out(2.2)' });
          }
        }
      }, '-=0.15')
      // 4. Line 2 -> 3 Traces across the conduit to Box 03
      .to(trace2Lines, {
        opacity: 1,
        strokeDashoffset: 0,
        duration: 0.8,
        ease: 'power2.inOut',
        onStart: () => soundFx.playBeep(940, 0.03)
      }, '+=0.05')
      // 5. Box 03 Transition In
      .to(card3, {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'filter',
        onStart: () => {
          soundFx.playBeep(1020, 0.05);
          card3.classList.add('active-circuit-node');
          const marks = card3.querySelectorAll('.node-corner-mark');
          if (marks.length) {
            gsap.to(marks, { scale: 1, opacity: 1, duration: 0.45, stagger: 0.08, ease: 'back.out(2.2)' });
          }
        }
      }, '-=0.15');
  }

  // Interactive Hover & Audio Feedback
  const nodes = document.querySelectorAll('.conduit-node-card');
  nodes.forEach((node, index) => {
    node.addEventListener('mouseenter', () => {
      nodes.forEach(n => n.classList.remove('active-circuit-node'));
      node.classList.add('active-circuit-node');
      soundFx.playBeep(780 + index * 60, 0.03);
    });

    node.addEventListener('click', () => {
      nodes.forEach(n => n.classList.remove('active-circuit-node'));
      node.classList.add('active-circuit-node');
      soundFx.playBeep(880 + index * 60, 0.04);
    });
  });
}

// ==========================================
// 17. SCROLL-DRIVEN PARALLAX & WATERMARK DRIFT
// ==========================================
function initScrollParallax() {
  ScrollTrigger.matchMedia({
    // Desktop only (>= 769px) for 60fps & no mobile distortion
    '(min-width: 769px)': function () {
      // 1. Hero Depth Parallax
      const heroSection = document.getElementById('hero');
      if (heroSection) {
        gsap.to('#heroPortraitWrapper', {
          yPercent: -12,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5
          }
        });

        gsap.to('.text-emerging-wrapper', {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5
          }
        });

        gsap.to('.hero-social-handles', {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5
          }
        });

        gsap.to('#portraitGlow', {
          scale: 0.85,
          opacity: 0.6,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5
          }
        });
      }

      // 2. Section Backdrop Watermark Subtle Parallax Drift
      const watermarks = document.querySelectorAll('.backdrop-watermark-text');
      watermarks.forEach(wm => {
        const section = wm.closest('section') || wm.parentElement;
        const isCentered = section && (
          section.classList.contains('about-section') ||
          section.classList.contains('skills-section') ||
          section.classList.contains('arsenal-section') ||
          section.id === 'about' ||
          section.id === 'arsenal'
        );
        if (section) {
          gsap.fromTo(wm,
            {
              yPercent: isCentered ? -53 : 0,
              y: isCentered ? 0 : -25,
              x: -15
            },
            {
              yPercent: isCentered ? -47 : 0,
              y: isCentered ? 0 : 25,
              x: 15,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.0
              }
            }
          );
        }
      });

      // 3. Partial-Bleed Sidebar Tracks Vertical Differential Parallax (Centered around -50%)
      const leftBleeds = document.querySelectorAll('.partial-bleed-sidebar.left-bleed');
      leftBleeds.forEach(el => {
        const section = el.closest('section') || el.parentElement;
        if (section) {
          gsap.fromTo(el,
            { yPercent: -56 },
            {
              yPercent: -44,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8
              }
            }
          );
        }
      });

      const rightBleeds = document.querySelectorAll('.partial-bleed-sidebar.right-bleed');
      rightBleeds.forEach(el => {
        const section = el.closest('section') || el.parentElement;
        if (section) {
          gsap.fromTo(el,
            { yPercent: -44 },
            {
              yPercent: -56,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8
              }
            }
          );
        }
      });

      // 4. Backdrop Grid Crosshairs Corner Drift
      const crosshairs = document.querySelectorAll('.backdrop-grid-crosshair');
      crosshairs.forEach(ch => {
        const section = ch.closest('section') || ch.parentElement;
        const isTL = ch.classList.contains('tl') || ch.classList.contains('br');
        if (section) {
          gsap.fromTo(ch,
            { scale: 0.9 },
            {
              scale: 1.25,
              rotate: isTL ? 90 : -90,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.0
              }
            }
          );
        }
      });
    }
  });
}

// ==========================================
// 18. MONOLITH CARDS CINEMATIC STAGGER & CLIP-PATH REVEAL
// ==========================================
function initMonolithCinematicReveals() {
  const cards = document.querySelectorAll('.monolith-projects-grid .monolith-card');

  cards.forEach((card, index) => {
    const xOffset = index % 2 === 0 ? -36 : 36;
    const rotY = index % 2 === 0 ? -4 : 4;
    const mediaFrame = card.querySelector('.monolith-media-frame');

    // Staggered card entrance
    gsap.fromTo(card,
      {
        opacity: 0,
        x: xOffset,
        scale: 0.94,
        rotateY: rotY,
        filter: 'blur(8px)'
      },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        rotateY: 0,
        filter: 'blur(0px)',
        duration: 0.9,
        ease: 'power3.out',
        clearProps: 'transform,filter',
        scrollTrigger: {
          trigger: card,
          start: 'top 85%',
          toggleActions: 'play none none none'
        }
      }
    );

    // Media Frame Clip-path wipe reveal
    if (mediaFrame) {
      gsap.fromTo(mediaFrame,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.8,
          ease: 'power3.out',
          delay: 0.15,
          clearProps: 'clipPath',
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            toggleActions: 'play none none none'
          }
        }
      );
    }
  });
}

// ==========================================
// 19. CERTIFICATIONS CRYPTOGRAPHIC LEDGER DECODE EFFECT
// ==========================================
function initCertDecodes() {
  const credsSection = document.getElementById('credentials');
  if (!credsSection) return;

  const certTitles = credsSection.querySelectorAll('.cert-title');
  const certTags = credsSection.querySelectorAll('.cert-tags .tech-tag');
  const auditSeal = credsSection.querySelector('.cert-audit-seal span');

  const chars = '01ABCDEFXYZ#$!*';

  function scrambleText(element, originalText, duration = 650) {
    let start = null;
    const len = originalText.length;

    function step(timestamp) {
      if (!start) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / duration);
      const revealedCount = Math.floor(progress * len);

      let scrambled = '';
      for (let i = 0; i < len; i++) {
        if (i < revealedCount) {
          scrambled += originalText[i];
        } else if (originalText[i] === ' ') {
          scrambled += ' ';
        } else {
          scrambled += chars[Math.floor(Math.random() * chars.length)];
        }
      }

      element.textContent = scrambled;

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        element.textContent = originalText;
      }
    }

    requestAnimationFrame(step);
  }

  ScrollTrigger.create({
    trigger: credsSection,
    start: 'top 80%',
    once: true,
    onEnter: () => {
      // Decode title text
      certTitles.forEach(titleEl => {
        const text = titleEl.textContent;
        scrambleText(titleEl, text, 800);
      });

      // Staggered tag spring pop
      if (certTags.length) {
        gsap.fromTo(certTags,
          { scale: 0.85, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            stagger: 0.08,
            duration: 0.45,
            ease: 'back.out(2)'
          }
        );
      }

      // Typing effect for SHA-256 seal
      if (auditSeal) {
        const fullSealText = auditSeal.textContent;
        auditSeal.textContent = '';
        let charIndex = 0;
        const sealTimer = setInterval(() => {
          if (charIndex < fullSealText.length) {
            auditSeal.textContent += fullSealText[charIndex];
            charIndex++;
          } else {
            clearInterval(sealTimer);
          }
        }, 40);
      }
    }
  });
}

// ==========================================
// 20. CONTACT TERMINAL BOOT & TYPEWRITER REVEAL
// ==========================================
function initTerminalBootSequence() {
  const contactSec = document.getElementById('contact');
  if (!contactSec) return;

  const headline = document.getElementById('contactHeadline') || contactSec.querySelector('.hero-title');
  const formFields = contactSec.querySelectorAll('.terminal-form .form-group');
  const terminalOutput = document.getElementById('terminalOutput');

  let hasBooted = false;

  function runTypewriterHeadline() {
    if (!headline) return;
    headline.innerHTML = '<span class="terminal-cursor"></span>';
    const fullText = "LET'S CONNECT.";
    
    let charIdx = 0;
    const typeTimer = setInterval(() => {
      if (charIdx < fullText.length) {
        const typed = fullText.slice(0, charIdx + 1);
        if (charIdx < 5) {
          headline.innerHTML = `${typed}<span class="terminal-cursor"></span>`;
        } else {
          const rest = typed.slice(6);
          headline.innerHTML = `LET'S <br><span class="text-orange gradient-text">${rest}</span><span class="terminal-cursor"></span>`;
        }
        soundFx.playBeep(920 + charIdx * 30, 0.015);
        charIdx++;
      } else {
        clearInterval(typeTimer);
        headline.innerHTML = `LET'S <br><span class="text-orange gradient-text">CONNECT</span><span class="dot-orange">.</span><span class="terminal-cursor"></span>`;
      }
    }, 65);
  }

  ScrollTrigger.create({
    trigger: contactSec,
    start: 'top 80%',
    once: true,
    onEnter: () => {
      if (hasBooted) return;
      hasBooted = true;

      runTypewriterHeadline();

      // Stagger form fields with subtle glow flash
      if (formFields.length) {
        gsap.fromTo(formFields,
          { y: 25, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.12,
            duration: 0.6,
            ease: 'power3.out',
            onStart: function () {
              const input = this.targets()[0].querySelector('input, textarea');
              if (input) {
                input.classList.add('field-glow-flash');
                setTimeout(() => input.classList.remove('field-glow-flash'), 600);
              }
            }
          }
        );
      }

      // Pre-boot terminal log entries
      if (terminalOutput) {
        terminalOutput.innerHTML = '';
        const bootLogs = [
          '> Initializing secure TLS 1.3 handshake...',
          '> Routing uplink: PH // CALAMBA CITY [LAT 14.21°N, LNG 121.16°E]',
          '> Uplink established. Awaiting transmission payload...'
        ];

        bootLogs.forEach((log, idx) => {
          setTimeout(() => {
            const line = document.createElement('div');
            line.className = idx === 2 ? 't-line t-white' : 't-line t-muted';
            line.textContent = log;
            terminalOutput.appendChild(line);
            terminalOutput.scrollTop = terminalOutput.scrollHeight;
          }, idx * 280);
        });
      }
    }
  });
}

// ==========================================
// 21. AMBIENT DRIFTING MICRO-PARTICLES SYSTEM
// ==========================================
function initAmbientParticles() {
  const container = document.getElementById('ambientParticles');
  if (!container) return;

  // Respect reduced motion
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const canvas = document.createElement('canvas');
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0, height = 0;
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const particleCount = 35;
  const particles = [];

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.5 + 0.5,
      baseSpeedY: -(Math.random() * 0.35 + 0.15),
      speedX: (Math.random() - 0.5) * 0.25,
      alpha: Math.random() * 0.08 + 0.06,
      wander: Math.random() * Math.PI * 2
    });
  }

  function renderParticles() {
    ctx.clearRect(0, 0, width, height);

    // Subtle acceleration matching Lenis scroll velocity
    const scrollVel = lenis ? Math.abs(lenis.velocity || 0) * 0.04 : 0;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.wander += 0.02;
      p.x += p.speedX + Math.sin(p.wander) * 0.2;
      p.y += p.baseSpeedY - scrollVel;

      // Wrap around bounds
      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      } else if (p.y > height + 10) {
        p.y = -10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(renderParticles);
  }

  renderParticles();
}

// ==========================================
// 22. NAVBAR SCROLL MORPH & LASER BLOOM
// ==========================================
function initNavbarScrollMorph() {
  const laser = document.getElementById('navScrollLaser');
  const sections = document.querySelectorAll('section[id]');

  if (laser && sections.length) {
    ScrollTrigger.create({
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: () => {
        const scrollY = window.scrollY;
        sections.forEach(sec => {
          const offsetTop = sec.offsetTop;
          if (Math.abs(scrollY - offsetTop) < 50) {
            laser.style.filter = 'drop-shadow(0 0 8px rgba(255,255,255,0.8))';
            setTimeout(() => {
              laser.style.filter = 'none';
            }, 300);
          }
        });
      }
    });
  }
}

// ==========================================
// 23. FOOTER MINIMAL RISE
// ==========================================
function initFooterReveal() {
  const footer = document.querySelector('.footer');
  if (!footer) return;

  const left = footer.querySelector('.footer-left');
  const links = footer.querySelector('.footer-links');

  if (left && links) {
    gsap.fromTo([left, links],
      { y: 20, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: footer,
          start: 'top 95%',
          toggleActions: 'play none none none'
        }
      }
    );
  }
}

// ==========================================
// 24. SECTION SCROLL RECEDING TRANSITIONS
// ==========================================
function initSectionDepthTransitions() {
  ScrollTrigger.matchMedia({
    '(min-width: 769px)': function () {
      const mainContent = document.getElementById('mainContent');
      if (!mainContent) return;

      const sections = mainContent.querySelectorAll('section[id]');
      sections.forEach((sec, idx) => {
        if (idx < sections.length - 1) {
          gsap.to(sec, {
            scale: 0.98,
            opacity: 0.9,
            transformOrigin: 'center top',
            ease: 'power1.inOut',
            scrollTrigger: {
              trigger: sec,
              start: 'bottom 40%',
              end: 'bottom top',
              scrub: 0.6
            }
          });
        }
      });
    }
  });
}

// ==========================================
// INITIALIZE APPLICATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initIcons();
  initLenis();
  initCursor();
  initHeroCanvasAnimation();
  initAmbientParticles();
  initCircuitTimeline();
  initMonolithProjectCards();
  initMonolithCinematicReveals();
  initOrbitalRadar();
  initCertifications();
  initCertDecodes();
  initAnimations();
  initScrollParallax();
  initSectionDepthTransitions();
  initModals();
  initProjectsViewSwitcher();
  initArchiveFilter();
  initContactForm();
  initTerminalBootSequence();
  initCommandPalette();
  initSoundToggle();
  initNavigation();
  initNavbarScrollMorph();
  initFooterReveal();

  // Batch refresh ScrollTriggers once all elements are initialized
  setTimeout(() => {
    ScrollTrigger.refresh();
  }, 100);
});

