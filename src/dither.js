/* ==========================================================================
   REACT BITS - DITHER COMPONENT (EXACT REPRODUCTION IN THREE.JS)
   - 2-Pass Pipeline: Wave FBO RenderTarget + Retro Bayer 8x8 Postprocessing
   - waveColor: [0.9764705882352941, 0.45098039215686275, 0.08627450980392157]
   - disableAnimation: false
   - enableMouseInteraction: true
   - mouseRadius: 0.3
   - colorNum: 9.6
   - waveAmplitude: 0.05
   - waveFrequency: 3.0
   - waveSpeed: 0.05
   - pixelSize: 2.0
   ========================================================================== */

import * as THREE from 'three';
import gsap from 'gsap';

const waveVertexShader = `
precision highp float;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

const waveFragmentShader = `
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform float waveSpeed;
uniform float waveFrequency;
uniform float waveAmplitude;
uniform vec3 waveColor;
uniform vec2 mousePos;
uniform int enableMouseInteraction;
uniform float mouseRadius;

varying vec2 vUv;

vec4 mod289(vec4 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec2 fade(vec2 t) { return t*t*t*(t*(t*6.0-15.0)+10.0); }

float cnoise(vec2 P) {
  vec4 Pi = floor(P.xyxy) + vec4(0.0,0.0,1.0,1.0);
  vec4 Pf = fract(P.xyxy) - vec4(0.0,0.0,1.0,1.0);
  Pi = mod289(Pi);
  vec4 ix = Pi.xzxz;
  vec4 iy = Pi.yyww;
  vec4 fx = Pf.xzxz;
  vec4 fy = Pf.yyww;
  vec4 i = permute(permute(ix) + iy);
  vec4 gx = fract(i * (1.0/41.0)) * 2.0 - 1.0;
  vec4 gy = abs(gx) - 0.5;
  vec4 tx = floor(gx + 0.5);
  gx = gx - tx;
  vec2 g00 = vec2(gx.x, gy.x);
  vec2 g10 = vec2(gx.y, gy.y);
  vec2 g01 = vec2(gx.z, gy.z);
  vec2 g11 = vec2(gx.w, gy.w);
  vec4 norm = taylorInvSqrt(vec4(dot(g00,g00), dot(g01,g01), dot(g10,g10), dot(g11,g11)));
  g00 *= norm.x; g01 *= norm.y; g10 *= norm.z; g11 *= norm.w;
  float n00 = dot(g00, vec2(fx.x, fy.x));
  float n10 = dot(g10, vec2(fx.y, fy.y));
  float n01 = dot(g01, vec2(fx.z, fy.z));
  float n11 = dot(g11, vec2(fx.w, fy.w));
  vec2 fade_xy = fade(Pf.xy);
  vec2 n_x = mix(vec2(n00, n01), vec2(n10, n11), fade_xy.x);
  return 2.3 * mix(n_x.x, n_x.y, fade_xy.y);
}

const int OCTAVES = 4;
float fbm(vec2 p) {
  float value = 0.0;
  float amp = 1.0;
  float freq = waveFrequency;
  for (int i = 0; i < OCTAVES; i++) {
    value += amp * abs(cnoise(p));
    p *= freq;
    amp *= waveAmplitude;
  }
  return value;
}

float pattern(vec2 p) {
  vec2 p2 = p - time * waveSpeed;
  return fbm(p + fbm(p2)); 
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  uv -= 0.5;
  uv.x *= resolution.x / resolution.y;
  float f = pattern(uv);
  if (enableMouseInteraction == 1 && mousePos.x >= 0.0) {
    vec2 mouseNDC = (mousePos / resolution - 0.5) * vec2(1.0, -1.0);
    mouseNDC.x *= resolution.x / resolution.y;
    float dist = length(uv - mouseNDC);
    float effect = 1.0 - smoothstep(0.0, mouseRadius, dist);
    f -= 0.5 * effect;
  }
  vec3 col = mix(vec3(0.0), waveColor, f);
  gl_FragColor = vec4(col, 1.0);
}
`;

const ditherFragmentShader = `
precision highp float;
uniform sampler2D inputBuffer;
uniform vec2 resolution;
uniform float colorNum;
uniform float pixelSize;

varying vec2 vUv;

const float bayerMatrix8x8[64] = float[64](
  0.0/64.0, 48.0/64.0, 12.0/64.0, 60.0/64.0,  3.0/64.0, 51.0/64.0, 15.0/64.0, 63.0/64.0,
  32.0/64.0,16.0/64.0, 44.0/64.0, 28.0/64.0, 35.0/64.0,19.0/64.0, 47.0/64.0, 31.0/64.0,
  8.0/64.0, 56.0/64.0,  4.0/64.0, 52.0/64.0, 11.0/64.0,59.0/64.0,  7.0/64.0, 55.0/64.0,
  40.0/64.0,24.0/64.0, 36.0/64.0, 20.0/64.0, 43.0/64.0,27.0/64.0, 39.0/64.0, 23.0/64.0,
  2.0/64.0, 50.0/64.0, 14.0/64.0, 62.0/64.0,  1.0/64.0,49.0/64.0, 13.0/64.0, 61.0/64.0,
  34.0/64.0,18.0/64.0, 46.0/64.0, 30.0/64.0, 33.0/64.0,17.0/64.0, 45.0/64.0, 29.0/64.0,
  10.0/64.0,58.0/64.0,  6.0/64.0, 54.0/64.0,  9.0/64.0,57.0/64.0,  5.0/64.0, 53.0/64.0,
  42.0/64.0,26.0/64.0, 38.0/64.0, 22.0/64.0, 41.0/64.0,25.0/64.0, 37.0/64.0, 21.0/64.0
);

vec3 dither(vec2 uv, vec3 color) {
  vec2 scaledCoord = floor(uv * resolution / pixelSize);
  int x = int(mod(scaledCoord.x, 8.0));
  int y = int(mod(scaledCoord.y, 8.0));
  float threshold = bayerMatrix8x8[y * 8 + x] - 0.25;
  float step = 1.0 / (colorNum - 1.0);
  color += threshold * step;
  float bias = 0.2;
  color = clamp(color - bias, 0.0, 1.0);
  return floor(color * (colorNum - 1.0) + 0.5) / (colorNum - 1.0);
}

void main() {
  vec2 normalizedPixelSize = pixelSize / resolution;
  vec2 uvPixel = normalizedPixelSize * floor(vUv / normalizedPixelSize);
  vec4 color = texture2D(inputBuffer, uvPixel);
  color.rgb = dither(vUv, color.rgb);
  gl_FragColor = color;
}
`;

export function initDither({
  canvasId = 'globalDitherCanvas',
  containerId = null,
  waveSpeed = 0.05,
  waveFrequency = 3,
  waveAmplitude = 0.05,
  waveColor = [0.85, 0.85, 0.92],
  colorNum = 9.6,
  pixelSize = 2,
  disableAnimation = false,
  enableMouseInteraction = true,
  mouseRadius = 0.3
} = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const container = containerId ? document.getElementById(containerId) : document.body;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance'
  });

  // Keep DPR 1 for sharp pixelated dithering like React Bits
  renderer.setPixelRatio(1);

  const quadGeom = new THREE.PlaneGeometry(2, 2);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // --- PASS 1: WAVE GENERATOR ---
  const waveUniforms = {
    resolution: { value: new THREE.Vector2() },
    time: { value: 0 },
    waveSpeed: { value: waveSpeed },
    waveFrequency: { value: waveFrequency },
    waveAmplitude: { value: waveAmplitude },
    waveColor: { value: new THREE.Color(...waveColor) },
    mousePos: { value: new THREE.Vector2(-9999, -9999) },
    enableMouseInteraction: { value: enableMouseInteraction ? 1 : 0 },
    mouseRadius: { value: mouseRadius }
  };

  const waveMaterial = new THREE.ShaderMaterial({
    vertexShader: waveVertexShader,
    fragmentShader: waveFragmentShader,
    uniforms: waveUniforms,
    depthTest: false,
    depthWrite: false
  });

  const waveScene = new THREE.Scene();
  waveScene.add(new THREE.Mesh(quadGeom, waveMaterial));

  let renderTarget = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat
  });

  // --- PASS 2: RETRO DITHER POSTPROCESSING ---
  const ditherUniforms = {
    inputBuffer: { value: renderTarget.texture },
    resolution: { value: new THREE.Vector2() },
    colorNum: { value: colorNum },
    pixelSize: { value: pixelSize }
  };

  const ditherMaterial = new THREE.ShaderMaterial({
    vertexShader: waveVertexShader,
    fragmentShader: ditherFragmentShader,
    uniforms: ditherUniforms,
    depthTest: false,
    depthWrite: false
  });

  const ditherScene = new THREE.Scene();
  ditherScene.add(new THREE.Mesh(quadGeom, ditherMaterial));

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    renderer.setSize(width, height, false);
    renderTarget.setSize(width, height);

    waveUniforms.resolution.value.set(width, height);
    ditherUniforms.resolution.value.set(width, height);
    ditherUniforms.inputBuffer.value = renderTarget.texture;
  }

  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('mousemove', (e) => {
    if (!enableMouseInteraction) return;
    const rect = canvas.getBoundingClientRect();
    waveUniforms.mousePos.value.set(
      e.clientX - rect.left,
      e.clientY - rect.top
    );
  });

  document.addEventListener('mouseleave', () => {
    waveUniforms.mousePos.value.set(-9999, -9999);
  });

  // Opening electric wave surge transition
  gsap.fromTo(
    waveUniforms.waveAmplitude,
    { value: 0.14 },
    { value: waveAmplitude, duration: 2.4, ease: 'power3.out' }
  );
  gsap.fromTo(
    waveUniforms.waveSpeed,
    { value: 0.18 },
    { value: waveSpeed, duration: 2.4, ease: 'power3.out' }
  );

  const clock = new THREE.Clock();
  let animId = null;
  let paused = false;

  function render() {
    // 1. Render smooth wave to offscreen target
    renderer.setRenderTarget(renderTarget);
    renderer.render(waveScene, camera);

    // 2. Render pixelated dither pass to screen canvas
    renderer.setRenderTarget(null);
    renderer.render(ditherScene, camera);
  }

  function animate() {
    waveUniforms.time.value = clock.getElapsedTime();
    render();
    animId = requestAnimationFrame(animate);
  }

  function start() {
    if (animId !== null || paused || disableAnimation) return;
    animId = requestAnimationFrame(animate);
  }

  function stop() {
    if (animId === null) return;
    cancelAnimationFrame(animId);
    animId = null;
  }

  // Static mode (reduced motion) draws once and again on resize
  if (disableAnimation) {
    render();
    window.addEventListener('resize', render);
  } else {
    start();
  }

  return {
    // Pause the render loop while the canvas is hidden behind the scrim
    setPaused(value) {
      paused = value;
      if (paused) stop();
      else start();
    },
    destroy: () => {
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', render);
      renderer.dispose();
      renderTarget.dispose();
      waveMaterial.dispose();
      ditherMaterial.dispose();
      quadGeom.dispose();
    }
  };
}
