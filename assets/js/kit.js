/**
 * Kit: draws thousands of scaffold parts as a handful of instanced meshes.
 * Every part knows where it flies in from (dir), where it drifts to when the
 * structure is taken apart (exp) and when it arrives (ord, 0 to 1).
 */
import * as T from './vendor/three.module.min.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0);

export const R = 0.02415; // 48.3 mm scaffold tube

/* ---------- textures drawn in code ---------- */

function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}

function noise(g, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}

export function makeMaterials() {
  const deck = canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#c9ced0';
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 900, 0.08);
    g.fillStyle = 'rgba(30,36,44,.75)';
    for (let x = 12; x < w; x += 20)
      for (let y = 18; y < h; y += 23) {
        g.beginPath();
        g.ellipse(x + ((y / 23) % 2) * 0, y, 3.4, 5, 0, 0, 7);
        g.fill();
      }
    g.fillStyle = 'rgba(20,26,34,.35)';
    g.fillRect(0, 0, w, 4);
    g.fillRect(0, h - 4, w, 4);
  });
  const concrete = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#c8c4bb';
    g.fillRect(0, 0, w, h);
    noise(g, w, h, 5000, 0.07);
    g.strokeStyle = 'rgba(70,66,60,.16)';
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
    g.fillStyle = 'rgba(60,56,50,.22)';
    for (const [x, y] of [[50, 50], [206, 50], [50, 206], [206, 206]]) {
      g.beginPath();
      g.arc(x, y, 4, 0, 7);
      g.fill();
    }
  });
  const block = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#b9ad9a';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++)
      for (let c = -1; c < 4; c++) {
        const s = 168 + Math.random() * 26;
        g.fillStyle = `rgb(${s + 12},${s},${s - 18})`;
        g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
      }
    noise(g, w, h, 2500, 0.06);
  });
  const ply = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#c99a5e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(110,66,24,${0.05 + Math.random() * 0.12})`;
      g.beginPath();
      const y = Math.random() * h;
      g.moveTo(0, y);
      g.bezierCurveTo(80, y + Math.random() * 14 - 7, 170, y + Math.random() * 14 - 7, w, y);
      g.stroke();
    }
  });
  const glassTile = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#5f8094';
    g.fillRect(0, 0, w, h);
    const l = g.createLinearGradient(0, 0, w, h);
    l.addColorStop(0, 'rgba(255,255,255,.22)');
    l.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#41525f';
    g.fillRect(0, h - 58, w, 58);
    g.fillStyle = '#dfe5e8';
    g.fillRect(0, 0, 5, h);
    g.fillRect(0, h - 62, w, 5);
    g.fillRect(0, 0, w, 4);
  });

  const std = (o) => new T.MeshStandardMaterial(o);
  return {
    steel: std({ color: 0xbcc4ca, metalness: 0.88, roughness: 0.34 }),
    forged: std({ color: 0x8f989f, metalness: 0.82, roughness: 0.42 }),
    zinc: std({ color: 0xd3dadf, metalness: 0.95, roughness: 0.27 }),
    deck: std({ map: deck, metalness: 0.45, roughness: 0.55 }),
    concrete: std({ map: concrete, roughness: 0.92 }),
    block: std({ map: block, roughness: 0.95 }),
    ply: std({ map: ply, roughness: 0.7 }),
    glass: std({ map: glassTile, metalness: 0.72, roughness: 0.12 }),
    pane: std({ color: 0x7fa3b8, metalness: 0.8, roughness: 0.1 }),
    brand: std({ color: 0x1c76bc, metalness: 0.1, roughness: 0.45 }), // SSF blue,
    white: std({ color: 0xf1f3f2, metalness: 0.05, roughness: 0.6 }),
    board: std({ color: 0xe9e6df, roughness: 0.95 }),
    alu: std({ color: 0xe4e8ea, metalness: 0.7, roughness: 0.42 }),
    timber: std({ color: 0xc8a26a, roughness: 0.8 }),
    rebar: std({ color: 0x7a4a34, metalness: 0.4, roughness: 0.75 }),
    dark: std({ color: 0x2a3138, metalness: 0.3, roughness: 0.6 }),
    red: std({ color: 0xc83a2c, roughness: 0.55 }),
    coat: std({ color: 0xe0a21a, metalness: 0.2, roughness: 0.48 }), // the yellow of SSF's formwork
    form: std({ color: 0x2b2c30, metalness: 0.1, roughness: 0.5 }), // film-faced plywood
    girder: std({ color: 0xdb9b35, roughness: 0.7 }),
    pale: std({ color: 0xc3cad0, roughness: 0.95 }), // buildings and concrete behind a product
    glaze: std({ color: 0x86b4d2, metalness: 0.55, roughness: 0.16 }),
    lift: std({ color: 0xc02a1c, metalness: 0.2, roughness: 0.5 }),
    navy: std({ color: 0x1f3a63, metalness: 0.2, roughness: 0.5 }),
    alloy: std({ color: 0xaeb7be, metalness: 0.78, roughness: 0.4 }), // aluminium, a shade darker so it stands out on the page
    gyp: std({ color: 0xe2d6bd, roughness: 0.95 }),
    tile: std({ color: 0xcbbf9d, roughness: 0.95 }),
    plaster: std({ color: 0xe9e6de, roughness: 1 }),
    wool: std({ color: 0xd9c05f, roughness: 1 }),
    sand: std({ color: 0xc9a77c, roughness: 1 }),
  };
}

const GEO = {
  tube: () => new T.CylinderGeometry(1, 1, 1, 12, 1),
  rod: () => new T.CylinderGeometry(1, 1, 1, 36, 1),
  box: () => new T.BoxGeometry(1, 1, 1),
  ring: () => new T.CylinderGeometry(0.061, 0.061, 0.01, 16),
  cup: () => new T.CylinderGeometry(0.04, 0.052, 0.07, 14),
  vee: () => new T.BoxGeometry(0.1, 0.055, 0.1),
  collar: () => new T.CylinderGeometry(0.034, 0.034, 0.075, 18),
  clamp: () => new T.BoxGeometry(0.075, 0.07, 0.085),
  wheel: () => new T.CylinderGeometry(0.1, 0.1, 0.06, 18).rotateZ(Math.PI / 2),
};

const HEAD = `
attribute vec3 aDir; attribute vec3 aExp; attribute float aOrd;
uniform float uBuild; uniform float uExp;
`;
const BODY = `
{
  float k = clamp(uBuild * 1.45 - aOrd * 1.0, 0.0, 0.45) / 0.45;
  float e = 1.0 - pow(1.0 - k, 3.0);
  vec3 off = aDir * (1.0 - e) + aExp * uExp;
  mat3 im = mat3(instanceMatrix);
  vec3 s2 = vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
  transformed *= smoothstep(0.0, 0.12, k);
  transformed += (off * im) / s2;
}
`;

function patch(mat, u, tag) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBuild = u.uBuild;
    s.uniforms.uExp = u.uExp;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>' + HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + BODY);
  };
  mat.customProgramCacheKey = () => 'kit-' + tag;
  return mat;
}

const M = new T.Matrix4();
const Q = new T.Quaternion();
const ZERO = V(0, 0, 0);

export class Kit {
  constructor(mats) {
    this.mats = mats;
    this.u = { uBuild: { value: 1 }, uExp: { value: 0 } };
    this.bins = new Map();
    this.space = new T.Matrix4(); // local frame used by the helpers below
    this.group = new T.Group();
  }

  put(geo, mat, matrix, o = {}) {
    const key = geo + '|' + mat;
    if (!this.bins.has(key)) this.bins.set(key, { m: [], d: [], e: [], o: [] });
    const b = this.bins.get(key);
    M.multiplyMatrices(this.space, matrix);
    b.m.push(...M.elements);
    const rot = (v) => v.clone().transformDirection(this.space).multiplyScalar(v.length());
    const d = o.dir ? rot(o.dir) : ZERO;
    const e = o.exp ? rot(o.exp) : ZERO;
    b.d.push(d.x, d.y, d.z);
    b.e.push(e.x, e.y, e.z);
    b.o.push(o.ord ?? 0);
    return this;
  }

  /** Round tube between two points. */
  tube(a, b, r = R, mat = 'steel', o, geo = 'tube') {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    Q.setFromUnitVectors(UP, d.divideScalar(len));
    const m = new T.Matrix4().compose(
      V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      Q,
      V(r, len, r)
    );
    return this.put(geo, mat, m, o);
  }

  /** Box by centre and size, optional rotation around Y. */
  box(c, s, mat = 'concrete', o, ry = 0) {
    const m = new T.Matrix4().compose(V(...c), new T.Quaternion().setFromAxisAngle(UP, ry), V(...s));
    return this.put('box', mat, m, o);
  }

  /** Square bar between two points, for lattices and beams. */
  bar(a, b, w, mat, o) {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    Q.setFromUnitVectors(UP, d.divideScalar(len));
    const m = new T.Matrix4().compose(
      V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      Q,
      V(w, len, w)
    );
    return this.put('box', mat, m, o);
  }

  /** Smooth round bar, for parts seen close up and for wheels. */
  rod(a, b, r, mat = 'steel', o) {
    return this.tube(a, b, r, mat, o, 'rod');
  }

  /** Rectangular bar between two points: w across, h along the up direction. */
  beam(a, b, w, h, mat, o, up = [0, 1, 0]) {
    const y = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = y.length();
    y.divideScalar(len);
    const x = y.clone().cross(V(...up)).normalize();
    const z = x.clone().cross(y);
    const m = new T.Matrix4().makeBasis(x, y, z).scale(V(w, len, h));
    m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.put('box', mat, m, o);
  }

  /** Corners of every part as [x, y, z, move x, move y, move z]. Read before build(). */
  outline() {
    const out = [];
    const v = V(0, 0, 0);
    const m = new T.Matrix4();
    for (const [key, b] of this.bins) {
      const r = { tube: 1, rod: 1, box: 0.5 }[key.split('|')[0]] ?? 0.08;
      const h = r === 0.08 ? 0.08 : 0.5;
      for (let i = 0; i < b.o.length; i++) {
        m.fromArray(b.m, i * 16);
        for (let c = 0; c < 8; c++) {
          v.set(c & 1 ? r : -r, c & 2 ? h : -h, c & 4 ? r : -r).applyMatrix4(m);
          out.push(v.x, v.y, v.z, b.e[i * 3], b.e[i * 3 + 1], b.e[i * 3 + 2]);
        }
      }
    }
    return out;
  }

  node(type, p, mat = 'forged', o) {
    return this.put(type, mat, new T.Matrix4().makeTranslation(...p), o);
  }

  build(shadows = true) {
    this.clear();
    for (const [key, b] of this.bins) {
      const [geo, mat] = key.split('|');
      const g = GEO[geo]();
      const n = b.o.length;
      g.setAttribute('aDir', new T.InstancedBufferAttribute(new Float32Array(b.d), 3));
      g.setAttribute('aExp', new T.InstancedBufferAttribute(new Float32Array(b.e), 3));
      g.setAttribute('aOrd', new T.InstancedBufferAttribute(new Float32Array(b.o), 1));
      const mesh = new T.InstancedMesh(g, patch(this.mats[mat].clone(), this.u, 'm'), n);
      mesh.instanceMatrix.array.set(b.m);
      mesh.castShadow = mesh.receiveShadow = shadows;
      mesh.customDepthMaterial = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), this.u, 'd');
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.bins.clear();
    return this.group;
  }

  clear() {
    for (const m of [...this.group.children]) {
      this.group.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      m.customDepthMaterial.dispose();
      m.dispose();
    }
  }
}

/**
 * Erect a system scaffold into a kit and return the parts count.
 * Local frame: x along the length, y up, z out from the building.
 */
export function erect(kit, o) {
  const {
    bays, deep = 1, L = 2.4, W = 1.1, lifts, H = 2, system = 'ringlock',
    decks = 'all', guard = 'outer', castors = false, ladders = true, nodes = true, fly = 9, braceEvery = 4,
  } = o;
  const n = { standards: 0, jacks: 0, ledgers: 0, braces: 0, planks: 0, rails: 0, toes: 0, ladders: 0, metres: 0 };
  const y0 = 0.28;
  const top = lifts * H + 1.05;
  const nodeGeo = { ringlock: 'ring', cuplock: 'cup', kwikstage: 'vee', coupler: 'clamp', unilock: 'collar' }[system];
  const ord = (y, k) => Math.min(1, (y / (lifts * H + 1)) * 0.86 + k * 0.03);
  const X = (i) => i * L;
  const Z = (k) => k * W;
  const mid = (bays * L) / 2;
  const side = system === 'coupler' ? R * 2 + 0.011 : 0; // a coupled ledger runs beside the upright, not into it
  const T0 = (a, b, r, mat, opt) => {
    n.metres += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    kit.tube(a, b, r, mat, opt);
  };
  const spread = (x) => (x - mid) * 0.12;

  for (let i = 0; i <= bays; i++)
    for (let k = 0; k <= deep; k++) {
      const x = X(i);
      const z = Z(k);
      if (castors) kit.node('wheel', [x, 0.1, z], 'dark', { ord: 0 });
      else kit.box([x, 0.005, z], [0.15, 0.01, 0.15], 'forged', { ord: 0 });
      kit.tube([x, castors ? 0.18 : 0.01, z], [x, y0 + 0.02, z], 0.018, 'forged', { ord: 0 });
      n.jacks++;
      for (let y = 0; y < top - 0.01; y += 2) {
        const h = Math.min(2, top - y);
        const opt = { dir: V(0, 5 + y * 0.2, fly * 0.4), exp: V(spread(x), 0.25 + y * 0.12, k * 0.9), ord: ord(y, 0) };
        T0([x, y0 + y, z], [x, y0 + y + h, z], R, 'steel', opt);
        n.standards++;
        if (nodes) for (let s = 0; s < h - 0.01; s += system === 'coupler' ? 1 : 0.5) kit.node(nodeGeo, [x, y0 + y + s, z], 'forged', opt);
      }
    }

  const levels = [];
  for (let j = 0; j <= lifts; j++) levels.push(j);
  for (const j of levels) {
    const y = y0 + (j ? j * H : 0.12);
    const lv = j * H;
    for (let i = 0; i < bays; i++)
      for (let k = 0; k <= deep; k++) {
        T0([X(i), y, Z(k) + side], [X(i + 1), y, Z(k) + side], R, 'steel', {
          dir: V(0, 1.5, fly), exp: V(spread(X(i)), 0.5 + lv * 0.12, 0.7 + k * 0.9), ord: ord(lv, 1),
        });
        n.ledgers++;
      }
    for (let i = 0; i <= bays; i++)
      for (let k = 0; k < deep; k++) {
        T0([X(i), y, Z(k)], [X(i), y, Z(k + 1)], R, 'steel', {
          dir: V(0, 1.5, fly * 0.8), exp: V(spread(X(i)), 0.4 + lv * 0.12, 0.45 + k * 0.9), ord: ord(lv, 2),
        });
        n.ledgers++;
      }
    if (!j) continue;
    const decked = decks === 'all' || (decks === 'top' && j === lifts);
    if (!decked) continue;
    const per = Math.floor((W - 0.06) / 0.32);
    for (let i = 0; i < bays; i++)
      for (let k = 0; k < deep; k++)
        for (let p = 0; p < per; p++) {
          const z = Z(k) + W / 2 + (p - (per - 1) / 2) * ((W - 0.08) / per);
          kit.box([X(i) + L / 2, y + 0.052, z], [L - 0.04, 0.05, (W - 0.08) / per - 0.012], 'deck', {
            dir: V(fly * 0.5, 4, fly * 0.6), exp: V(spread(X(i)), 1.05 + lv * 0.12, 0.45 + k * 0.9), ord: ord(lv, 3),
          });
          n.planks++;
        }
    const rail = (a, b, out) => {
      for (const h of [0.5, 1.0]) {
        T0([a[0], y + h, a[1]], [b[0], y + h, b[1]], R, 'steel', {
          dir: V(0, 2, fly * 1.2), exp: V(spread(a[0]) + out[0] * 1.6, 0.8 + lv * 0.12, out[1] * 2.2), ord: ord(lv, 4),
        });
        n.rails++;
      }
      const cx = (a[0] + b[0]) / 2;
      const cz = (a[1] + b[1]) / 2;
      const along = a[1] === b[1];
      kit.box([cx - out[0] * 0.03, y + 0.155, cz - out[1] * 0.03], along ? [L - 0.06, 0.15, 0.022] : [0.022, 0.15, W - 0.06], 'timber', {
        dir: V(0, 2, fly), exp: V(spread(a[0]) + out[0] * 1.2, 0.8 + lv * 0.12, out[1] * 1.7), ord: ord(lv, 4),
      });
      n.toes++;
    };
    for (let i = 0; i < bays; i++) {
      rail([X(i), Z(deep)], [X(i + 1), Z(deep)], [0, 1]);
      if (guard === 'all') rail([X(i), 0], [X(i + 1), 0], [0, -1]);
    }
    for (let k = 0; k < deep; k++) {
      rail([0, Z(k)], [0, Z(k + 1)], [-1, 0]);
      rail([X(bays), Z(k)], [X(bays), Z(k + 1)], [1, 0]);
    }
  }

  const brace = (a, b, lv, out) => {
    T0(a, b, 0.021, 'steel', { dir: V(0, 3, fly * 1.4), exp: V(out[0] * 2.4, 0.7 + lv * 0.12, out[1] * 3), ord: ord(lv, 5) });
    n.braces++;
  };
  for (let j = 0; j < lifts; j++) {
    const a = y0 + (j ? j * H : 0.12);
    const b = y0 + (j + 1) * H;
    const flip = j % 2;
    for (let i = 0; i < bays; i += braceEvery) {
      const z = Z(deep) + 0.045 + side;
      brace([X(i + (flip ? 1 : 0)), a, z], [X(i + (flip ? 0 : 1)), b, z], j * H, [0, 1]);
      if (guard === 'all') brace([X(i + (flip ? 0 : 1)), a, -0.045], [X(i + (flip ? 1 : 0)), b, -0.045], j * H, [0, -1]);
    }
    for (const [x, s] of [[0, -1], [X(bays), 1]]) {
      const k = j % deep;
      brace([x + s * 0.045, a, Z(k + (flip ? 1 : 0))], [x + s * 0.045, b, Z(k + (flip ? 0 : 1))], j * H, [s, 0]);
    }
    if (ladders) {
      const i = Math.min(bays - 1, 1);
      const x0 = X(i) + (flip ? L - 0.45 : 0.45);
      const x1 = X(i) + (flip ? 0.75 : L - 0.75);
      const z = Z(deep) - 0.3;
      const opt = { dir: V(0, 4, fly), exp: V(0, 1.4 + j * H * 0.12, 1.2), ord: ord(j * H, 5) };
      for (const s of [-0.18, 0.18]) kit.tube([x0, a - 0.05, z + s], [x1, b + 0.05, z + s], 0.016, 'alu', opt);
      for (let r = 1; r < 8; r++) {
        const f = r / 8;
        const x = x0 + (x1 - x0) * f;
        const y = a + (b - a) * f;
        kit.tube([x, y, z - 0.18], [x, y, z + 0.18], 0.012, 'alu', opt);
      }
      n.ladders++;
    }
  }
  n.metres = Math.round(n.metres);
  return n;
}

/** Turn the builder's choices into bays, lifts and widths, then erect and count. */
export function plan(kit, o, opts = {}) {
  const L = 2.4;
  const tower = o.type === 'tower';
  const cage = o.type === 'birdcage';
  const deep = cage ? Math.max(1, Math.round(o.width / L)) : 1;
  const W = cage ? L : tower ? 1.35 : 1.1;
  const bays = tower ? 1 : Math.max(1, Math.round(o.length / L));
  const lifts = Math.max(1, Math.round(o.height / 2));
  const size = { w: bays * L, h: lifts * 2 + 1.2, d: deep * W };
  kit?.space.makeTranslation(-size.w / 2, 0, -size.d / 2);
  const parts = erect(kit || { tube() {}, box() {}, node() {} }, {
    bays, deep, lifts, L, W, system: o.system,
    decks: o.type === 'facade' ? 'all' : 'top', guard: o.type === 'facade' ? 'outer' : 'all',
    castors: tower, fly: 5, braceEvery: tower ? 1 : 4, nodes: bays * deep * lifts < 420, ...opts,
  });
  return { ...parts, size, base: Math.min(size.w, size.d), top: lifts * 2 };
}
