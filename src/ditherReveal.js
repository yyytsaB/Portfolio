/* ==========================================================================
   DITHER REVEAL
   A screenshot resolves out of the site's 8x8 Bayer dither: coarse 1-bit
   blocks first, then finer cells and more tones, then colour, then the real
   image fades through. 2D canvas only, one short burst per reveal.
   ========================================================================== */

const BAYER = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31, 8, 56, 4, 52, 11, 59, 7, 55, 40, 24, 36, 20,
  43, 27, 39, 23, 2, 50, 14, 62, 1, 49, 13, 61, 34, 18, 46, 30, 33, 17, 45, 29, 10, 58, 6, 54, 9, 57, 5, 53,
  42, 26, 38, 22, 41, 25, 37, 21,
].map((v) => v / 64 - 0.5);

// [cell size in CSS px, tones per channel, greyscale?]
const ENTER = [
  [28, 2, true],
  [18, 2, true],
  [12, 3, true],
  [8, 4, false],
  [5, 6, false],
  [3, 10, false],
  [2, 16, false],
];
const SWITCH = [
  [10, 3, true],
  [6, 4, false],
  [3, 8, false],
];

const small = document.createElement('canvas');
const sctx = small.getContext('2d', { willReadFrequently: true });

function whenLoaded(img) {
  // A broken image is also "complete"; its error event has already fired
  if (img.complete) return img.naturalWidth ? Promise.resolve() : Promise.reject(new Error('img failed'));
  if (img.loading === 'lazy') img.loading = 'eager';
  return new Promise((resolve, reject) => {
    img.addEventListener('load', resolve, { once: true });
    img.addEventListener('error', reject, { once: true });
  });
}

function drawStep(ctx, img, cw, ch, dpr, [cell, levels, grey]) {
  const w = Math.max(1, Math.ceil(cw / cell));
  const h = Math.max(1, Math.ceil(ch / cell));
  small.width = w;
  small.height = h;

  // object-fit: cover, anchored top centre (matches the <img> styles)
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const cr = cw / ch;
  let sx = 0;
  let sw = iw;
  let sh = ih;
  if (iw / ih > cr) {
    sw = ih * cr;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / cr;
  }
  sctx.drawImage(img, sx, 0, sw, sh, 0, 0, w, h);

  const frame = sctx.getImageData(0, 0, w, h);
  const d = frame.data;
  const step = 255 / (levels - 1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const t = BAYER[(y & 7) * 8 + (x & 7)] * step;
      if (grey) {
        const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        const q = Math.round((l + t) / step) * step;
        d[i] = d[i + 1] = d[i + 2] = q;
      } else {
        d[i] = Math.round((d[i] + t) / step) * step;
        d[i + 1] = Math.round((d[i + 1] + t) / step) * step;
        d[i + 2] = Math.round((d[i + 2] + t) / step) * step;
      }
    }
  }
  sctx.putImageData(frame, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, w, h, 0, 0, w * cell * dpr, h * cell * dpr);
}

/**
 * Attach a reveal canvas to a screenshot container. Returns { play(img, kind) }.
 * The canvas starts opaque so the first reveal doesn't flash the real image.
 */
export function createDitherReveal(container) {
  const canvas = document.createElement('canvas');
  canvas.className = 'dither-reveal';
  canvas.setAttribute('aria-hidden', 'true');
  container.append(canvas);
  const ctx = canvas.getContext('2d');
  let token = 0;

  const fail = () => canvas.remove();

  return {
    play(img, kind = 'enter') {
      const id = ++token;
      const steps = kind === 'enter' ? ENTER : SWITCH;
      const interval = kind === 'enter' ? 85 : 55;
      whenLoaded(img)
        .then(() => {
          if (id !== token) return;
          const r = container.getBoundingClientRect();
          const cw = Math.max(1, r.width);
          const ch = Math.max(1, r.height);
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
          let n = 0;
          let last = 0;
          drawStep(ctx, img, cw, ch, dpr, steps[n]);
          canvas.classList.remove('is-done');
          const loop = (now) => {
            if (id !== token) return;
            if (!last) last = now;
            if (now - last >= interval) {
              last = now;
              n += 1;
              if (n >= steps.length) {
                canvas.classList.add('is-done');
                return;
              }
              drawStep(ctx, img, cw, ch, dpr, steps[n]);
            }
            requestAnimationFrame(loop);
          };
          requestAnimationFrame(loop);
        })
        .catch(fail);
    },
  };
}
