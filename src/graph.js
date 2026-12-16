/* ==========================================================================
   PROJECT GRAPH
   Turns content.js into a project <-> tool graph and lays it out in 3D.
   Pure data, no three.js, so main.js can use it for the list and readout
   without pulling WebGL into the first bundle.
   ========================================================================== */

export function buildGraph(projects) {
  const nodes = [];
  const edges = [];
  const byId = new Map();

  const add = (node) => {
    node.index = nodes.length;
    node.neighbors = new Set();
    nodes.push(node);
    byId.set(node.id, node);
    return node;
  };

  projects.forEach((p) => add({ id: `p:${p.id}`, kind: 'project', label: p.title, ref: p.id }));
  projects.forEach((p) => {
    const pn = byId.get(`p:${p.id}`);
    p.stack.forEach((tool) => {
      const tn = byId.get(`t:${tool}`) || add({ id: `t:${tool}`, kind: 'tech', label: tool });
      if (pn.neighbors.has(tn.index)) return;
      edges.push([pn.index, tn.index]);
      pn.neighbors.add(tn.index);
      tn.neighbors.add(pn.index);
    });
  });

  return {
    nodes,
    edges,
    byId,
    counts: {
      projects: projects.length,
      tools: nodes.length - projects.length,
      links: edges.length,
    },
  };
}

// Small seeded PRNG so the layout is identical on every visit
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInSphere(rand, radius) {
  const u = rand() * 2 - 1;
  const phi = rand() * Math.PI * 2;
  const r = radius * Math.cbrt(rand());
  const s = Math.sqrt(1 - u * u);
  return [r * s * Math.cos(phi), r * u, r * s * Math.sin(phi)];
}

/**
 * Force-directed layout in 3D. Returns { final, scatter, stagger } where
 * final/scatter are Float32Array(n * 3) and stagger is Float32Array(n).
 */
export function layoutGraph(graph, seed = 11) {
  const rand = mulberry32(seed);
  const { nodes, edges } = graph;
  const n = nodes.length;
  const pos = new Float32Array(n * 3);
  const vel = new Float32Array(n * 3);
  const force = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const [x, y, z] = randomInSphere(rand, 1);
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
  }

  const ITER = 480;
  for (let it = 0; it < ITER; it++) {
    force.fill(0);
    const cool = 1 - it / ITER;

    // Every node pushes every other node away
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i * 3] - pos[j * 3];
        const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
        const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
        const d2 = dx * dx + dy * dy + dz * dz + 0.0025;
        const f = 0.0065 / (d2 * Math.sqrt(d2));
        force[i * 3] += dx * f;
        force[i * 3 + 1] += dy * f;
        force[i * 3 + 2] += dz * f;
        force[j * 3] -= dx * f;
        force[j * 3 + 1] -= dy * f;
        force[j * 3 + 2] -= dz * f;
      }
    }

    // Links act as springs
    for (const [a, b] of edges) {
      const dx = pos[b * 3] - pos[a * 3];
      const dy = pos[b * 3 + 1] - pos[a * 3 + 1];
      const dz = pos[b * 3 + 2] - pos[a * 3 + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6;
      const f = ((d - 0.42) * 0.05) / d;
      force[a * 3] += dx * f;
      force[a * 3 + 1] += dy * f;
      force[a * 3 + 2] += dz * f;
      force[b * 3] -= dx * f;
      force[b * 3 + 1] -= dy * f;
      force[b * 3 + 2] -= dz * f;
    }

    for (let i = 0; i < n * 3; i++) {
      force[i] -= pos[i] * 0.012; // gentle pull to the centre
      vel[i] = (vel[i] + force[i]) * 0.82;
      pos[i] += vel[i] * (0.25 + 0.75 * cool);
    }
  }

  // Centre, flatten depth a little (reads better on a page) and fit in a unit sphere
  const c = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += pos[i * 3 + k] / n;
  let max = 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] -= c[k];
    pos[i * 3 + 2] *= 0.7;
    max = Math.max(max, Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
  }
  for (let i = 0; i < n * 3; i++) pos[i] /= max || 1;

  const scatter = new Float32Array(n * 3);
  const stagger = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = randomInSphere(rand, 1);
    const k = 2.4 + rand() * 1.6;
    scatter[i * 3] = pos[i * 3] * 0.4 + x * k;
    scatter[i * 3 + 1] = pos[i * 3 + 1] * 0.4 + y * k;
    scatter[i * 3 + 2] = pos[i * 3 + 2] * 0.4 + z * k;
    stagger[i] = rand() * 0.35;
  }

  return { final: pos, scatter, stagger };
}

/** Plain-language sentence for the readout next to the map. */
export function describeNode(graph, node) {
  const names = [...node.neighbors].map((i) => graph.nodes[i].label);
  const list =
    names.length <= 1
      ? names.join('')
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  if (node.kind === 'project') return { title: node.label, body: `Runs on ${list}.` };
  const count = names.length === 1 ? 'one project' : `${names.length} projects`;
  return { title: node.label, body: `Shows up in ${count}: ${list}.` };
}
