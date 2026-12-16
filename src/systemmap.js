/* ==========================================================================
   SYSTEM MAP
   Every project wired to the tools it runs on, drawn with three.js and
   pushed through the same 8x8 Bayer dither as the hero background.

   - Scroll assembles the graph (setProgress), the pointer tilts it and
     picks the nearest node, packets travel along the links.
   - Renders only while the canvas is on screen and the tab is visible.
   - Reduced motion: no idle spin, no packets, no assembly; frames are
     drawn on demand when the focus changes.
   ========================================================================== */

import * as THREE from 'three';
import { layoutGraph } from './graph.js';

const BAYER = `
const float bayer[64] = float[64](
  0.0/64.0, 48.0/64.0, 12.0/64.0, 60.0/64.0,  3.0/64.0, 51.0/64.0, 15.0/64.0, 63.0/64.0,
  32.0/64.0,16.0/64.0, 44.0/64.0, 28.0/64.0, 35.0/64.0,19.0/64.0, 47.0/64.0, 31.0/64.0,
  8.0/64.0, 56.0/64.0,  4.0/64.0, 52.0/64.0, 11.0/64.0,59.0/64.0,  7.0/64.0, 55.0/64.0,
  40.0/64.0,24.0/64.0, 36.0/64.0, 20.0/64.0, 43.0/64.0,27.0/64.0, 39.0/64.0, 23.0/64.0,
  2.0/64.0, 50.0/64.0, 14.0/64.0, 62.0/64.0,  1.0/64.0,49.0/64.0, 13.0/64.0, 61.0/64.0,
  34.0/64.0,18.0/64.0, 46.0/64.0, 30.0/64.0, 33.0/64.0,17.0/64.0, 45.0/64.0, 29.0/64.0,
  10.0/64.0,58.0/64.0,  6.0/64.0, 54.0/64.0,  9.0/64.0,57.0/64.0,  5.0/64.0, 53.0/64.0,
  42.0/64.0,26.0/64.0, 38.0/64.0, 22.0/64.0, 41.0/64.0,25.0/64.0, 37.0/64.0, 21.0/64.0
);`;

const nodeVert = `
attribute float aSize;
attribute float aKind;
attribute float aHi;
attribute float aAlpha;
uniform float uScale;
varying float vKind;
varying float vHi;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * (1.0 + 0.35 * aHi) * uScale / -mv.z;
  vKind = aKind;
  vHi = aHi;
  vAlpha = aAlpha;
}`;

const nodeFrag = `
varying float vKind;
varying float vHi;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  float a;
  if (vKind > 0.5) {
    float ring = smoothstep(1.0, 0.84, r) * smoothstep(0.56, 0.72, r);
    float core = smoothstep(0.38, 0.26, r) * mix(0.55, 1.0, vHi);
    a = max(ring, core);
  } else {
    a = smoothstep(1.0, 0.55, r);
  }
  gl_FragColor = vec4(vec3(a * vAlpha), 1.0);
}`;

const edgeVert = `
attribute float aHi;
uniform float uDim;
uniform float uFade;
varying float vA;
void main() {
  vA = mix(0.34 * (1.0 - 0.75 * uDim), 1.0, aHi) * uFade;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const edgeFrag = `
varying float vA;
void main() { gl_FragColor = vec4(vec3(vA), 1.0); }`;

const packetVert = `
attribute vec3 aEnd;
attribute float aT;
attribute float aHi;
uniform float uScale;
uniform float uDim;
uniform float uFade;
varying float vA;
void main() {
  vec3 p = mix(position, aEnd, aT);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = mix(2.0, 3.2, aHi) * uScale / -mv.z;
  vA = mix(0.55 * (1.0 - 0.8 * uDim), 1.0, aHi) * uFade * sin(aT * 3.14159);
}`;

const packetFrag = `
varying float vA;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  if (dot(c, c) > 1.0) discard;
  gl_FragColor = vec4(vec3(vA), 1.0);
}`;

const quadVert = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 1.0); }`;

const ditherFrag = `
precision highp float;
uniform sampler2D tMap;
uniform vec2 uRes;
uniform float uLevels;
varying vec2 vUv;
${BAYER}
void main() {
  vec3 c = texture2D(tMap, vUv).rgb;
  vec2 px = floor(vUv * uRes);
  int x = int(mod(px.x, 8.0));
  int y = int(mod(px.y, 8.0));
  float l = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
  l = clamp(l + (bayer[y * 8 + x] - 0.5) / (uLevels - 1.0), 0.0, 1.0);
  float q = floor(l * (uLevels - 1.0) + 0.5) / (uLevels - 1.0);
  gl_FragColor = vec4(vec3(q) * vec3(0.95, 0.95, 0.97), q);
}`;

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function initSystemMap({ canvas, labelsEl, graph, reduceMotion = false, onFocus = () => {} }) {
  const stage = canvas.parentElement;
  const { nodes, edges } = graph;
  const n = nodes.length;
  const { final, scatter, stagger } = layoutGraph(graph);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const PIXEL = 2; // CSS px per dither cell, same as the hero
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
  });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
  camera.position.set(0, 0, 3.6);
  const group = new THREE.Group();
  scene.add(group);

  // ---- nodes
  const pos = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const kind = new Float32Array(n);
  const hi = new Float32Array(n);
  const alpha = new Float32Array(n);
  nodes.forEach((node, i) => {
    const deg = node.neighbors.size;
    kind[i] = node.kind === 'project' ? 1 : 0;
    size[i] = node.kind === 'project' ? 13 : 4 + Math.min(deg, 6);
    alpha[i] = node.kind === 'project' ? 0.95 : 0.8;
  });
  const nodeGeom = new THREE.BufferGeometry();
  nodeGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  nodeGeom.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  nodeGeom.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  nodeGeom.setAttribute('aHi', new THREE.BufferAttribute(hi, 1));
  nodeGeom.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

  const shared = {
    uScale: { value: camera.position.z },
    uDim: { value: 0 },
    uFade: { value: 0 },
  };
  const additive = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending };
  const nodeMat = new THREE.ShaderMaterial({ vertexShader: nodeVert, fragmentShader: nodeFrag, uniforms: { uScale: shared.uScale }, ...additive });
  group.add(new THREE.Points(nodeGeom, nodeMat));

  // ---- links
  const m = edges.length;
  const edgePos = new Float32Array(m * 6);
  const edgeHi = new Float32Array(m * 2);
  const edgeGeom = new THREE.BufferGeometry();
  edgeGeom.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  edgeGeom.setAttribute('aHi', new THREE.BufferAttribute(edgeHi, 1));
  const edgeMat = new THREE.ShaderMaterial({
    vertexShader: edgeVert,
    fragmentShader: edgeFrag,
    uniforms: { uDim: shared.uDim, uFade: shared.uFade },
    ...additive,
  });
  group.add(new THREE.LineSegments(edgeGeom, edgeMat));

  // ---- packets: one per link, travelling from the project to the tool
  const pStart = new Float32Array(m * 3);
  const pEnd = new Float32Array(m * 3);
  const pT = new Float32Array(m);
  const pHi = new Float32Array(m);
  for (let e = 0; e < m; e++) pT[e] = (e * 0.6180339) % 1;
  const packetGeom = new THREE.BufferGeometry();
  packetGeom.setAttribute('position', new THREE.BufferAttribute(pStart, 3));
  packetGeom.setAttribute('aEnd', new THREE.BufferAttribute(pEnd, 3));
  packetGeom.setAttribute('aT', new THREE.BufferAttribute(pT, 1));
  packetGeom.setAttribute('aHi', new THREE.BufferAttribute(pHi, 1));
  const packetMat = new THREE.ShaderMaterial({
    vertexShader: packetVert,
    fragmentShader: packetFrag,
    uniforms: { uScale: shared.uScale, uDim: shared.uDim, uFade: shared.uFade },
    ...additive,
  });
  const packets = new THREE.Points(packetGeom, packetMat);
  packets.visible = !reduceMotion;
  group.add(packets);

  // ---- dither pass
  const quad = new THREE.PlaneGeometry(2, 2);
  const ditherMat = new THREE.ShaderMaterial({
    vertexShader: quadVert,
    fragmentShader: ditherFrag,
    uniforms: { tMap: { value: target.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uLevels: { value: 5 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const postScene = new THREE.Scene();
  postScene.add(new THREE.Mesh(quad, ditherMat));
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- labels (decorative; the list beside the map is the accessible version)
  const labels = nodes.map((node) => {
    const el = document.createElement('span');
    el.className = `sys-label ${node.kind === 'project' ? 'is-project' : 'is-tech'}`;
    el.textContent = node.label;
    labelsEl.append(el);
    return el;
  });
  const screen = new Float32Array(n * 2);
  const depth = new Float32Array(n);
  const labelW = new Float32Array(n);
  const labelShown = new Uint8Array(n);
  const order = nodes.map((_, i) => i);
  const measureLabels = () => labels.forEach((el, i) => (labelW[i] = el.offsetWidth || el.textContent.length * 7));

  // Brackets that lock onto the node in focus
  const reticle = document.createElement('span');
  reticle.className = 'sys-reticle';
  labelsEl.append(reticle);

  // ---- state
  let width = 1;
  let height = 1;
  let progress = reduceMotion ? 1 : 0;
  let shownProgress = progress;
  let hoverIndex = -1; // from the pointer or a list item
  let pinIndex = -1;
  let focusIndex = -1;
  let dimTarget = 0;
  const hiTarget = new Float32Array(n);
  const pointer = { x: 0, y: 0, inside: false, sx: -1, sy: -1 };
  let spin = 0;
  let tiltX = 0;
  let tiltY = 0;
  let raf = null;
  let onScreen = false;
  let lastTime = 0;
  let dirty = true;
  let compact = false;

  function resize() {
    const r = stage.getBoundingClientRect();
    width = Math.max(1, Math.round(r.width));
    height = Math.max(1, Math.round(r.height));
    renderer.setSize(width, height, false);
    const tw = Math.ceil(width / PIXEL);
    const th = Math.ceil(height / PIXEL);
    target.setSize(tw, th);
    ditherMat.uniforms.uRes.value.set(tw, th);
    camera.aspect = width / height;
    // Keep the whole graph in frame on narrow screens
    const aspect = width / height;
    camera.position.z = aspect < 1.1 ? (2.8 * 1.1) / Math.max(0.6, aspect) : 2.8;
    compact = width < 560;
    measureLabels();
    shared.uScale.value = camera.position.z / PIXEL;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(); // label projection runs before the first render
    invalidate();
  }

  function setFocus(index) {
    if (index === focusIndex) return;
    focusIndex = index;
    hiTarget.fill(0);
    if (index >= 0) {
      hiTarget[index] = 1;
      nodes[index].neighbors.forEach((j) => (hiTarget[j] = 0.8));
    }
    dimTarget = index >= 0 ? 1 : 0;
    labels.forEach((el, i) => el.classList.toggle('is-on', hiTarget[i] > 0));
    stage.classList.toggle('has-focus', index >= 0);
    reticle.classList.toggle('is-on', index >= 0);
    reticle.classList.toggle('is-project', index >= 0 && kind[index] === 1);
    onFocus(index >= 0 ? nodes[index] : null, index === pinIndex);
    invalidate();
  }

  function refreshFocus() {
    setFocus(hoverIndex >= 0 ? hoverIndex : pinIndex);
  }

  function pickNearest() {
    if (!pointer.inside) return -1;
    let best = -1;
    let bestD = 26 * 26;
    for (let i = 0; i < n; i++) {
      const dx = screen[i * 2] - pointer.sx;
      const dy = screen[i * 2 + 1] - pointer.sy;
      // Projects are easier to hit than tool dots
      const d = (dx * dx + dy * dy) * (kind[i] ? 0.6 : 1);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  const v = new THREE.Vector3();
  function update(dt) {
    // Scroll assembly
    shownProgress += (progress - shownProgress) * (reduceMotion ? 1 : Math.min(1, dt * 6));
    const p = shownProgress;
    shared.uFade.value = clamp01((p - 0.15) / 0.6);
    for (let i = 0; i < n; i++) {
      const t = smooth(clamp01((p - stagger[i]) / 0.65));
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = scatter[i * 3 + k] + (final[i * 3 + k] - scatter[i * 3 + k]) * t;
    }

    // Highlight tween
    const ease = reduceMotion ? 1 : Math.min(1, dt * 9);
    for (let i = 0; i < n; i++) hi[i] += (hiTarget[i] - hi[i]) * ease;
    shared.uDim.value += (dimTarget - shared.uDim.value) * ease;
    for (let e = 0; e < m; e++) {
      const [a, b] = edges[e];
      const on = focusIndex >= 0 && (a === focusIndex || b === focusIndex) ? 1 : 0;
      const h = edgeHi[e * 2] + (on - edgeHi[e * 2]) * ease;
      edgeHi[e * 2] = h;
      edgeHi[e * 2 + 1] = h;
      pHi[e] = h;
      for (let k = 0; k < 3; k++) {
        edgePos[e * 6 + k] = pos[a * 3 + k];
        edgePos[e * 6 + 3 + k] = pos[b * 3 + k];
        pStart[e * 3 + k] = pos[a * 3 + k];
        pEnd[e * 3 + k] = pos[b * 3 + k];
      }
      if (!reduceMotion) pT[e] = (pT[e] + dt * (0.16 + 0.5 * h)) % 1;
    }

    // Motion: idle spin slows while something is in focus, pointer tilts the whole graph
    if (!reduceMotion) {
      spin += dt * (focusIndex >= 0 ? 0.012 : 0.07);
      const tx = pointer.inside ? pointer.y * 0.28 : 0;
      const ty = pointer.inside ? pointer.x * 0.45 : 0;
      tiltX += (tx - tiltX) * Math.min(1, dt * 3);
      tiltY += (ty - tiltY) * Math.min(1, dt * 3);
    }
    group.rotation.set(0.18 + tiltX, spin + tiltY + (1 - p) * 1.2, 0);
    group.updateMatrixWorld();

    nodeGeom.attributes.position.needsUpdate = true;
    nodeGeom.attributes.aHi.needsUpdate = true;
    edgeGeom.attributes.position.needsUpdate = true;
    edgeGeom.attributes.aHi.needsUpdate = true;
    packetGeom.attributes.position.needsUpdate = true;
    packetGeom.attributes.aEnd.needsUpdate = true;
    packetGeom.attributes.aT.needsUpdate = true;
    packetGeom.attributes.aHi.needsUpdate = true;

    // Project to screen for labels and picking
    for (let i = 0; i < n; i++) {
      v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(group.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      screen[i * 2] = x;
      screen[i * 2 + 1] = y;
      depth[i] = v.z;
      labels[i].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
    if (focusIndex >= 0) {
      reticle.style.transform = `translate3d(${screen[focusIndex * 2].toFixed(1)}px, ${screen[focusIndex * 2 + 1].toFixed(1)}px, 0)`;
    }
    declutter(p);

    if (pointer.inside) {
      const near = pickNearest();
      stage.style.cursor = near >= 0 ? 'pointer' : '';
      if (near !== hoverIndex && pointer.fromCanvas) {
        hoverIndex = near;
        refreshFocus();
      }
    }
  }

  // Show the most important labels that fit; drop the ones that would overlap
  const placed = [];
  function priority(i) {
    if (focusIndex >= 0) {
      if (i === focusIndex) return 4;
      if (hiTarget[i] > 0) return 3;
      return kind[i] && !compact ? 1 : 0;
    }
    return kind[i] ? 2 : 0;
  }
  function declutter(p) {
    placed.length = 0;
    order.sort((a, b) => priority(b) - priority(a) || depth[a] - depth[b]);
    for (const i of order) {
      let show = 0;
      if (p > 0.85 && priority(i) > 0) {
        const pad = kind[i] ? 14 : 12;
        const x0 = screen[i * 2] + pad - 3;
        const y0 = screen[i * 2 + 1] - 9;
        const x1 = x0 + labelW[i] + 6;
        const y1 = y0 + 18;
        show = x1 < width - 8 ? 1 : 0;
        for (let k = 0; show && k < placed.length; k += 4) {
          if (x0 < placed[k + 2] && x1 > placed[k] && y0 < placed[k + 3] && y1 > placed[k + 1]) show = 0;
        }
        if (show) placed.push(x0, y0, x1, y1);
      }
      if (show !== labelShown[i]) {
        labelShown[i] = show;
        labels[i].classList.toggle('is-shown', show === 1);
      }
    }
  }

  function render() {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(postScene, postCamera);
  }

  function tick(now) {
    raf = null;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    update(dt);
    render();
    dirty = false;
    if (shouldLoop()) raf = requestAnimationFrame(tick);
  }

  function shouldLoop() {
    if (!onScreen || document.hidden) return false;
    if (!reduceMotion) return true;
    return dirty;
  }

  function invalidate() {
    dirty = true;
    if (raf === null && onScreen && !document.hidden) {
      lastTime = 0;
      raf = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
  }

  // ---- events
  const onPointerMove = (e) => {
    const r = stage.getBoundingClientRect();
    pointer.sx = e.clientX - r.left;
    pointer.sy = e.clientY - r.top;
    pointer.x = pointer.sx / r.width - 0.5;
    pointer.y = pointer.sy / r.height - 0.5;
    pointer.inside = true;
    pointer.fromCanvas = true;
    if (reduceMotion) invalidate();
  };
  const onPointerLeave = () => {
    pointer.inside = false;
    stage.style.cursor = '';
    if (pointer.fromCanvas) {
      pointer.fromCanvas = false;
      hoverIndex = -1;
      refreshFocus();
    }
  };
  const onClick = (e) => {
    onPointerMove(e);
    update(0);
    const near = pickNearest();
    pinIndex = near === pinIndex ? -1 : near;
    hoverIndex = e.pointerType === 'mouse' ? near : -1;
    focusIndex = -2; // force a refresh so the pinned state is reported
    refreshFocus();
  };
  stage.addEventListener('pointermove', onPointerMove);
  stage.addEventListener('pointerleave', onPointerLeave);
  stage.addEventListener('click', onClick);

  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) invalidate();
    else stop();
  });
  io.observe(stage);

  const onVisibility = () => (document.hidden ? stop() : invalidate());
  document.addEventListener('visibilitychange', onVisibility);

  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();
  document.fonts?.ready.then(() => {
    measureLabels();
    invalidate();
  });

  return {
    setProgress(value) {
      if (reduceMotion) return;
      progress = clamp01(value);
      invalidate();
    },
    /** Highlight a node from outside (list hover/focus). Pass null to clear. */
    hover(id) {
      pointer.fromCanvas = false;
      hoverIndex = id ? (graph.byId.get(id)?.index ?? -1) : -1;
      refreshFocus();
    },
    /** Toggle the pinned node. */
    pin(id) {
      const index = id ? (graph.byId.get(id)?.index ?? -1) : -1;
      pinIndex = index === pinIndex ? -1 : index;
      focusIndex = -2;
      refreshFocus();
      return pinIndex >= 0;
    },
    get pinned() {
      return pinIndex >= 0 ? nodes[pinIndex] : null;
    },
    destroy() {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      stage.removeEventListener('click', onClick);
      [nodeGeom, edgeGeom, packetGeom, quad].forEach((g) => g.dispose());
      [nodeMat, edgeMat, packetMat, ditherMat].forEach((mat) => mat.dispose());
      target.dispose();
      renderer.dispose();
      labels.forEach((el) => el.remove());
      reticle.remove();
    },
  };
}
