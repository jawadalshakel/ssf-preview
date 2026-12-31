/**
 * One 3D model for each product beyond the scaffold systems.
 *
 * Every part carries the direction it moves in the exploded view. "marks" name
 * the parts to label: where each one is, and how far it moves. Sizes are in
 * metres and typical of the product type. They are not SSF dimensions.
 */
import * as T from './vendor/three.module.min.js';
import { plan, R } from './kit.js';

/** How far a part moves when the model is taken apart. */
const to = (x = 0, y = 0, z = 0) => ({ exp: new T.Vector3(x, y, z) });
const range = (n) => Array.from({ length: n }, (_, i) => i);
const both = [-1, 1];

/* ---------- shared pieces ---------- */

/** I-beam. */
function ibeam(k, a, b, w, h, mat, o) {
  const lift = (p, y) => [p[0], p[1] + y, p[2]];
  k.beam(lift(a, h / 2 - 0.012), lift(b, h / 2 - 0.012), w, 0.024, mat, o);
  k.beam(lift(a, -h / 2 + 0.012), lift(b, -h / 2 + 0.012), w, 0.024, mat, o);
  k.beam(a, b, w * 0.28, h - 0.03, mat, o);
}

/** Screw jack with a plate: foot (s = 1) or U-shaped head (s = -1). */
function foot(k, x, y, z, h, o) {
  k.box([x, y + 0.006, z], [0.16, 0.012, 0.16], 'forged', o);
  k.tube([x, y, z], [x, y + h, z], 0.018, 'forged', o);
  k.rod([x, y + h * 0.62, z], [x, y + h * 0.62 + 0.03, z], 0.045, 'forged', o);
}
function fork(k, x, y, z, w, o) {
  k.tube([x, y - 0.3, z], [x, y, z], 0.018, 'forged', o);
  k.box([x, y - 0.006, z], [0.16, 0.012, w + 0.03], 'forged', o);
  for (const s of both) k.box([x, y + 0.05, z + (s * (w + 0.02)) / 2], [0.12, 0.11, 0.01], 'forged', o);
}

/** Push-pull prop: outer tube, threaded inner tube, base plate. */
function pushpull(k, a, b, o) {
  const at = (f) => a.map((v, i) => v + (b[i] - v) * f);
  k.rod(at(0.02), at(0.68), 0.034, 'coat', o);
  k.rod(at(0.62), at(0.98), 0.024, 'steel', o);
  k.rod(at(0.66), at(0.7), 0.046, 'forged', o);
  k.box([b[0], b[1] + 0.012, b[2]], [0.3, 0.024, 0.2], 'coat', o);
  k.box([b[0], b[1] + 0.05, b[2]], [0.08, 0.09, 0.09], 'coat', o);
}

/** Steel-framed panel with a black plywood face. (x, z) is the middle of the face, n the way its back looks. */
function panel(k, x, y, z, w, h, ry, o, mat = 'coat') {
  const keep = k.space.clone();
  k.space.multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  const back = o && { exp: o.exp.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -ry) };
  k.box([0, h / 2, 0.01], [w - 0.012, h - 0.012, 0.018], 'form', back);
  for (const s of both) {
    k.box([(s * (w - 0.045)) / 2, h / 2, 0.06], [0.043, h - 0.004, 0.11], mat, back);
    k.box([0, h / 2 + (s * (h - 0.045)) / 2, 0.06], [w - 0.08, 0.045, 0.11], mat, back);
  }
  const n = Math.round(h / 0.46);
  for (let i = 1; i < n; i++) k.box([0, (h * i) / n, 0.055], [w - 0.08, 0.036, 0.09], mat, back);
  k.space.copy(keep);
}

/** Suspended work cradle with a hoist at each end. */
function cradle(k, x, y, z, w, o, oh = o) {
  const d = 0.7;
  k.box([x, y, z], [w, 0.06, d], 'alu', o);
  for (const s of both) {
    const f = z + (s * d) / 2;
    for (const h of [0.5, 1.05]) k.tube([x - w / 2, y + h, f], [x + w / 2, y + h, f], 0.022, 'alu', o);
    for (const i of range(5)) k.tube([x - w / 2 + (i * w) / 4, y, f], [x - w / 2 + (i * w) / 4, y + 1.05, f], 0.02, 'alu', o);
    const e = x + (s * w) / 2;
    for (const h of [0.5, 1.05]) k.tube([e, y + h, z - d / 2], [e, y + h, z + d / 2], 0.022, 'alu', o);
    k.tube([e, y + 0.03, z], [e, y + 1.5, z], 0.028, 'alu', oh);
    k.box([e - s * 0.16, y + 0.82, z], [0.24, 0.42, 0.26], 'white', oh);
    k.rod([e - s * 0.16, y + 0.8, z + 0.13], [e - s * 0.16, y + 0.8, z + 0.17], 0.08, 'dark', oh);
  }
  k.box([x, y + 0.26, z + d / 2 + 0.014], [w - 0.02, 0.44, 0.012], 'white', o);
}

/** The top of a building: a pale block with a glazed front. Front face at z, top at y. */
function tower(k, w, y, d, z, low = 0) {
  const h = y - low;
  k.box([0, low + h / 2, z - d / 2], [w, h, d], 'pale');
  const n = Math.round(w / 1.25);
  const p = w / n;
  for (const i of range(n)) k.box([-w / 2 + (i + 0.5) * p, low + (h - 0.45) / 2, z + 0.012], [p - 0.1, h - 0.6, 0.02], 'glaze');
  k.box([0, y + 0.2, z - 0.1], [w, 0.4, 0.2], 'pale');
}

/** Points along an arc in the y-z plane, from the front round over the top to the back. */
const arc = (n, r, a0 = 0, a1 = Math.PI) => range(n + 1).map((i) => [Math.sin(a0 + ((a1 - a0) * i) / n) * r, Math.cos(a0 + ((a1 - a0) * i) / n) * r]);

/* ---------- the models ---------- */

export const MODELS = {
  /* ===== scaffolding ===== */
  'ladder-beam': {
    az: 34, el: 20,
    build(k) {
      const n = 6;
      const p = 0.62;
      const L = n * p;
      const [W, H] = [0.17, 0.42];
      const x = (i) => -L / 2 + i * p;
      for (const s of both) {
        const o = to(0, 0, s * 0.45);
        for (const y of [0.03, H]) k.box([0, y, s * W], [L, 0.046, 0.046], 'steel', o);
        for (const i of range(n + 1)) k.box([x(i), H / 2, s * W], [0.03, H - 0.05, 0.03], 'steel', o);
        for (const i of range(n)) k.bar([x(i + (i % 2)), 0.05, s * W], [x(i + 1 - (i % 2)), H - 0.02, s * W], 0.028, 'steel', o);
        const e = to(s * 0.42);
        k.box([(s * L) / 2 + s * 0.03, H / 2 + 0.015, 0], [0.014, H + 0.06, W * 2 + 0.06], 'forged', e);
        for (const y of [0.08, H - 0.05])
          for (const z of both) {
            k.rod([(s * L) / 2 + s * 0.02, y, z * 0.09], [(s * L) / 2 + s * 0.085, y, z * 0.09], 0.012, 'zinc', to(s * 0.62));
            k.rod([(s * L) / 2 + s * 0.04, y, z * 0.09], [(s * L) / 2 + s * 0.056, y, z * 0.09], 0.024, 'forged', to(s * 0.62));
          }
      }
      for (const i of range(n + 1)) for (const y of [0.03, H]) k.bar([x(i), y, -W], [x(i), y, W], 0.03, 'steel');
      for (const i of range(n)) k.bar([x(i), 0.03, i % 2 ? W : -W], [x(i + 1), 0.03, i % 2 ? -W : W], 0.024, 'steel');
    },
    marks: {
      topchord: [[0.3, 0.443, 0.18], [0, 0, 0.45]],
      web: [[-0.93, 0.22, 0.19], [0, 0, 0.45]],
      lowchord: [[0.95, 0.03, 0.19], [0, 0, 0.45]],
      member: [[-0.62, 0.443, -0.05], [0, 0, 0]],
      endplate: [[1.9, 0.27, 0.05], [0.42, 0, 0]],
      nut: [[1.945, 0.08, 0.09], [0.62, 0, 0]],
    },
  },

  'mobile-tower': {
    az: 32, el: 12, spread: 0.6, mats: (m) => ({ ...m, steel: m.alloy, forged: m.alloy, alu: m.alloy }),
    build(k) {
      plan(k, { type: 'tower', system: 'coupler', height: 4 }, { fly: 0, nodes: false });
    },
    marks: {
      rail: [[0.3, 5.28, 0.675], [-0.144, 1.28, 2.2]],
      platform: [[0.2, 4.36, -0.1], [-0.144, 1.53, 0.45]],
      ladder: [[0.15, 3.28, 0.375], [0, 1.64, 1.2]],
      frame: [[1.2, 3.5, 0.675], [0.144, 0.49, 0.9]],
      brace: [[-0.3, 1.1, 0.72], [0, 0.7, 3]],
      castor: [[1.2, 0.1, 0.71], [0, 0, 0]],
    },
  },

  'slab-support': {
    az: 30, el: 11,
    build(k) {
      const X = [-1.8, 0, 1.8];
      const Z = [-0.9, 0.9];
      for (const x of X)
        for (const z of Z) {
          foot(k, x, 0, z, 0.4);
          k.tube([x, 0.28, z], [x, 2.5, z], R, 'coat');
          for (let y = 0.5; y < 2.5; y += 0.5) k.node('cup', [x, y, z], 'coat');
          fork(k, x, 2.74, z, 0.1, to(0, 0.2));
        }
      for (const y of [0.5, 1.5, 2.4]) {
        for (const z of Z) for (const i of [0, 1]) k.tube([X[i], y, z], [X[i + 1], y, z], R, 'coat');
        for (const x of X) k.tube([x, y, Z[0]], [x, y, Z[1]], R, 'coat');
      }
      for (const z of both) {
        k.tube([-1.8, 0.55, z * 0.95], [0, 2.35, z * 0.95], 0.021, 'steel', to(0, 0, z * 0.45));
        k.tube([1.8, 0.55, z * 0.95], [0, 2.35, z * 0.95], 0.021, 'steel', to(0, 0, z * 0.45));
        k.tube([z * 1.85, 0.55, -0.9], [z * 1.85, 2.35, 0.9], 0.021, 'steel', to(z * 0.45));
        ibeam(k, [-2.35, 2.83, z * 0.9], [2.35, 2.83, z * 0.9], 0.09, 0.18, 'alloy', to(0, 0.55));
      }
      for (const i of range(11)) ibeam(k, [-2.2 + i * 0.44, 3.0, -1.4], [-2.2 + i * 0.44, 3.0, 1.4], 0.08, 0.16, 'alloy', to(0, 1));
      for (const i of range(4)) k.box([-1.77 + i * 1.18, 3.09, 0], [1.17, 0.02, 2.7], 'form', to(0, 1.4));
      k.box([-1.13, 3.2, 0], [2.42, 0.2, 2.6], 'pale', to(0, 1.95));
      for (const i of range(9)) k.rod([-0.3, 3.15, -1.2 + i * 0.3], [2.2, 3.15, -1.2 + i * 0.3], 0.01, 'rebar', to(0, 1.75));
      for (const i of range(7)) k.rod([0.35 + i * 0.3, 3.17, -1.25], [0.35 + i * 0.3, 3.17, 1.25], 0.01, 'rebar', to(0, 1.75));
    },
    marks: {
      concrete: [[-1.4, 3.22, 1.3], [0, 1.95, 0]],
      ply: [[1.7, 3.1, 1.25], [0, 1.4, 0]],
      secondary: [[0.88, 3.0, 1.41], [0, 1, 0]],
      primary: [[-2.34, 2.83, 0.93], [0, 0.55, 0]],
      uhead: [[1.8, 2.7, 0.95], [0, 0.2, 0]],
      upright: [[1.8, 1.9, 0.92], [0, 0, 0]],
      brace: [[-1.1, 1.25, 0.96], [0, 0, 0.45]],
      jack: [[0, 0.16, 0.92], [0, 0, 0]],
    },
  },

  /* ===== formwork ===== */
  'wall-form': {
    az: 34, el: 14,
    build(k) {
      k.box([0, 1.2, 0], [3.6, 2.4, 0.25], 'pale');
      for (const i of range(13)) k.rod([-1.65 + i * 0.275, 2.3, 0], [-1.65 + i * 0.275, 3.05, 0], 0.01, 'rebar');
      for (const i of range(3)) {
        panel(k, -1.2 + i * 1.2, 0, 0.125, 1.2, 2.7, 0, to(0, 0, 0.55));
        panel(k, -1.2 + i * 1.2, 0, -0.125, 1.2, 2.7, Math.PI, to(0, 0, -0.6));
      }
      for (const s of both) {
        for (const y of [0.7, 1.95]) for (const e of both) k.box([0, y + e * 0.055, s * 0.285], [3.5, 0.05, 0.1], 'steel', to(0, 0, s * 1.0));
        for (const x of both) for (const y of [0.45, 1.35, 2.25]) k.box([x * 0.6, y, s * 0.255], [0.18, 0.07, 0.05], 'forged', to(0, 0, s * 0.75));
      }
      for (const x of [-1.5, -0.5, 0.5, 1.5])
        for (const y of [0.7, 1.95]) {
          k.rod([x, y, -0.46], [x, y, 0.46], 0.01, 'forged', to(0, 0, 1.45));
          for (const s of both) {
            k.box([x, y, s * 0.342], [0.13, 0.13, 0.012], 'forged', to(0, 0, s * 1.35));
            k.box([x, y, s * 0.375], [0.11, 0.035, 0.05], 'zinc', to(0, 0, s * 1.45));
          }
        }
      for (const x of [-1.0, 1.0]) {
        pushpull(k, [x, 2.05, 0.34], [x, 0, 1.75], to(0, 0, 1.75));
        k.rod([x, 0.62, 0.34], [x, 0.1, 1.6], 0.022, 'steel', to(0, 0, 1.75));
      }
    },
    marks: {
      panel: [[-1.78, 2.2, 0.24], [0, 0, 0.55]],
      face: [[0.2, 1.62, 0.147], [0, 0, 0.55]],
      waler: [[0.2, 2.0, 0.34], [0, 0, 1.0]],
      tie: [[1.5, 0.7, 0.44], [0, 0, 1.45]],
      prop: [[-1.0, 1.15, 0.97], [0, 0, 1.75]],
      concrete: [[1.8, 1.4, 0.02], [0, 0, 0]],
    },
  },

  'column-form': {
    az: 36, el: 12,
    build(k) {
      k.box([0, 1.45, 0], [0.45, 2.9, 0.45], 'pale');
      for (const x of [-0.17, 0, 0.17]) for (const z of [-0.17, 0, 0.17]) if (x || z) k.rod([x, 2.8, z], [x, 3.75, z], 0.012, 'rebar');
      for (const y of [3.15, 3.45]) for (const s of both) {
        k.rod([-0.19, y, s * 0.185], [0.19, y, s * 0.185], 0.007, 'rebar');
        k.rod([s * 0.185, y, -0.19], [s * 0.185, y, 0.19], 0.007, 'rebar');
      }
      const dirs = [[0, 0, 1], [Math.PI / 2, 1, 0], [Math.PI, 0, -1], [-Math.PI / 2, -1, 0]];
      dirs.forEach(([a, x, z], i) => {
        panel(k, x * 0.226, 0, z * 0.226, i % 2 ? 0.45 : 0.69, 3, a, to(x * 0.55, 0, z * 0.55));
        const o = to(x * 0.95, 0, z * 0.95);
        for (const y of [0.42, 1.17, 1.92, 2.67]) {
          const h = y + (i % 2 ? 0.05 : -0.05);
          k.beam([x * 0.38 + z * 0.56, h, z * 0.38 + x * 0.56], [x * 0.38 - z * 0.56, h, z * 0.38 - x * 0.56], 0.05, 0.08, 'steel', o);
          for (const s of both) k.rod([x * 0.38 + z * 0.43 * s, h - 0.09, z * 0.38 + x * 0.43 * s], [x * 0.38 + z * 0.43 * s, h + 0.09, z * 0.38 + x * 0.43 * s], 0.013, 'forged', o);
        }
        pushpull(k, [x * 0.4 + z * 0.2, 1.95, z * 0.4 - x * 0.2], [x * 1.75 + z * 0.35, 0, z * 1.75 - x * 0.35], to(x * 1.1, 0, z * 1.1));
      });
    },
    marks: {
      rebar: [[0.17, 3.6, 0.18], [0, 0, 0]],
      panel: [[-0.31, 2.35, 0.34], [0, 0, 0.55]],
      face: [[-0.2, 0.72, 0.246], [0, 0, 0.55]],
      clamp: [[0.5, 1.12, 0.4], [0, 0, 0.95]],
      prop: [[0.93, 1.25, -0.25], [1.1, 0, 0]],
      baseplate: [[0.35, 0.03, 1.82], [0, 0, 1.1]],
    },
  },

  'table-form': {
    az: 32, el: 8,
    build(k) {
      const [A, D, H] = [1.15, 0.8, 2.7];
      for (const s of both) {
        const o = to(s * 0.45);
        for (const z of both) {
          foot(k, s * A, 0, z * D, 0.42, o);
          k.tube([s * A, 0.3, z * D], [s * A, H, z * D], 0.03, 'coat', o);
          fork(k, s * A, H + 0.22, z * D, 0.18, to(s * 0.45, 0.22));
        }
        for (const y of [0.75, 1.6, 2.5]) k.tube([s * A, y, -D], [s * A, y, D], 0.024, 'coat', o);
        k.tube([s * A, 0.78, -D], [s * A, 1.57, D], 0.02, 'coat', o);
        k.tube([s * A, 1.63, D], [s * A, 2.47, -D], 0.02, 'coat', o);
        const b = to(0, 0, s * 0.6);
        for (const [y0, y1] of [[0.75, 1.6], [1.6, 2.5]])
          for (const e of both) k.tube([-A * e, y0, s * (D + 0.04)], [A * e, y1, s * (D + 0.04)], 0.016, 'coat', b);
        for (const e of both) {
          const x = s * 0.78;
          const z = e * (D + 0.12);
          const c = to(s * 0.45, 0, e * 0.55);
          k.tube([x, 0.24, z], [x, 1.15, z], 0.026, 'coat', c);
          for (const y of [0.6, 0.98]) k.tube([x - s * 0.2, y, z - e * 0.05], [x + s * 0.5, y, z - e * 0.05], 0.022, 'steel', c);
          k.box([x, 0.21, z], [0.07, 0.06, 0.09], 'forged', c);
          k.rod([x - 0.03, 0.105, z], [x + 0.03, 0.105, z], 0.105, 'dark', c);
          k.rod([x - 0.034, 0.105, z], [x + 0.034, 0.105, z], 0.045, 'zinc', c);
        }
        for (const e of both) ibeam(k, [-1.75, H + 0.33, s * D + e * 0.05], [1.75, H + 0.33, s * D + e * 0.05], 0.08, 0.2, 'girder', to(0, 0.55));
      }
      for (const i of range(9)) {
        const x = -1.6 + i * 0.4;
        ibeam(k, [x, H + 0.54, -1.3], [x, H + 0.54, 1.3], 0.08, 0.2, 'girder', to(0, 1));
        for (const s of both) k.box([x, H + 0.54, s * 1.305], [0.084, 0.2, 0.012], 'lift', to(0, 1));
      }
      k.box([0, H + 0.655, 0], [3.5, 0.022, 2.66], 'form', to(0, 1.4));
    },
    marks: {
      ply: [[0.9, 3.36, 1.33], [0, 1.4, 0]],
      secondary: [[-1.2, 3.24, 1.31], [0, 1, 0]],
      primary: [[1.75, 3.03, 0.85], [0, 0.55, 0]],
      frame: [[-1.15, 2.1, 0.8], [-0.45, 0, 0]],
      xbrace: [[0.35, 1.3, 0.84], [0, 0, 0.6]],
      castor: [[0.78, 0.12, 0.95], [0.45, 0, 0.55]],
    },
  },

  'climbing-form': {
    az: 34, el: 15, floor: false,
    build(k) {
      k.box([0, 2.6, 0], [7, 5.2, 5], 'pale');
      for (const i of range(14)) for (const z of both) k.rod([-3.2 + i * 0.49, 5, z * 2.3], [-3.2 + i * 0.49, 9.2, z * 2.3], 0.016, 'rebar', to(0, 0.6));
      for (const [cx, cz, w, d] of [[0, 2.8, 7.4, 0.16], [0, -2.8, 7.4, 0.16], [-3.75, 0, 0.16, 5.6], [3.75, 0, 0.16, 5.6]]) {
        const lx = w > d;
        const g = lx ? Math.sign(cz) : Math.sign(cx);
        const out = (m, y = 0.6) => (lx ? to(0, y, g * m) : to(g * m, y));
        k.box([cx, 6.6, cz], [w, 3.6, d], 'form', out(1.3));
        for (const h of [5.3, 6.6, 7.9]) k.box([cx + (lx ? 0 : g * 0.3), h, cz + (lx ? g * 0.3 : 0)], [lx ? w : 0.14, 0.18, lx ? 0.14 : d], 'steel', out(2.0));
        const n = lx ? 9 : 7;
        for (const i of range(n + 1)) {
          const p = (-0.48 + (0.96 * i) / n) * (lx ? w : d);
          k.box([lx ? p : cx + g * 0.16, 6.6, lx ? cz + g * 0.16 : p], [0.1, 3.5, 0.1], 'coat', out(1.3));
        }
      }
      for (const h of [2.2, 4.6, 8.5])
        for (const [cx, cz, w, d] of [[0, 3.45, 9.4, 1], [0, -3.45, 9.4, 1], [-4.3, 0, 1, 6], [4.3, 0, 1, 6]]) {
          const lx = w > d;
          const g = lx ? Math.sign(cz) : Math.sign(cx);
          const m = h > 5 ? 2.7 : 1.1;
          const y = h > 5 ? 1.6 : h > 3 ? 0 : -0.5;
          const o = lx ? to(0, y, g * m) : to(g * m, y);
          k.box([cx, h, cz], [w, 0.07, d], 'deck', o);
          for (const r of [0.5, 1.05]) k.tube(lx ? [cx - w / 2, h + r, cz + g * 0.5] : [cx + g * 0.5, h + r, cz - d / 2], lx ? [cx + w / 2, h + r, cz + g * 0.5] : [cx + g * 0.5, h + r, cz + d / 2], 0.026, 'steel', o);
          const n = lx ? 6 : 4;
          for (const i of range(n + 1)) {
            const t = -0.5 + i / n;
            const px = lx ? cx + t * w * 0.99 : cx + g * 0.5;
            const pz = lx ? cz + g * 0.5 : cz + t * d * 0.99;
            k.tube([px, h, pz], [px, h + 1.1, pz], 0.026, 'steel', o);
            if (h < 5) k.tube([px, h, pz], [lx ? px : cx - g * 0.45, h - 1.1, lx ? cz - g * 0.45 : pz], 0.04, 'coat', o);
          }
        }
    },
    marks: {
      rail: [[1.2, 9.55, 3.95], [0, 1.6, 2.7]],
      panel: [[-1.6, 7.25, 2.89], [0, 0.6, 1.3]],
      waler: [[1.9, 6.6, 3.17], [0, 0.6, 2.0]],
      platform: [[-3.4, 4.63, 3.7], [0, 0, 1.1]],
      bracket2: [[1.57, 4.05, 3.45], [0, 0, 1.1]],
      concrete: [[2.4, 0.35, 2.5], [0, 0, 0]],
    },
  },

  'aluminium-form': {
    az: 38, el: 16,
    build(k) {
      const face = (x, y, z, w, h, ry, o, ribs = 7) => {
        const keep = k.space.clone();
        k.space.multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z));
        const e = { exp: o.exp.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -ry) };
        k.box([0, h / 2, 0.003], [w - 0.006, h - 0.006, 0.006], 'alloy', e);
        for (const s of both) {
          k.box([(s * (w - 0.012)) / 2, h / 2, 0.032], [0.009, h - 0.004, 0.06], 'alloy', e);
          k.box([0, h / 2 + (s * (h - 0.012)) / 2, 0.032], [w - 0.02, 0.009, 0.06], 'alloy', e);
        }
        for (let i = 1; i < ribs; i++) k.box([0, (h * i) / ribs, 0.026], [w - 0.02, 0.022, 0.046], 'alloy', e);
        k.space.copy(keep);
      };
      const H = 2.4;
      for (const i of range(6)) {
        face(-1.125 + i * 0.45, 0, -1.2, 0.45, H, 0, to(0, 0, -0.55));
        face(-1.125 + i * 0.45, 0, -1.37, 0.45, H + 0.28, Math.PI, to(0, 0, -1.25), 8);
      }
      k.box([0, 1.2, -1.285], [2.7, 2.4, 0.15], 'pale', to(0, 0, -0.9));
      for (const i of range(5)) face(-1.35, 0, -0.96 + i * 0.45, 0.45, H, Math.PI / 2, to(-0.65));
      k.box([-1.435, 1.2, -0.06], [0.15, 2.4, 2.25], 'pale', to(-1.0));
      /* slab panels, ribs down */
      for (const i of range(6)) {
        const x = -1.125 + i * 0.45;
        const o = to(0, 0.75);
        k.box([x, H + 0.123, -0.6], [0.444, 0.006, 1.0], 'alloy', o);
        for (const s of both) k.box([x + s * 0.219, H + 0.09, -0.6], [0.009, 0.06, 1.0], 'alloy', o);
        for (const j of range(5)) k.box([x, H + 0.09, -1.095 + j * 0.2475], [0.43, 0.06, 0.02], 'alloy', o);
      }
      const c = to(0, 0.4, -0.25);
      k.box([0, H + 0.06, -1.15], [2.7, 0.13, 0.012], 'alloy', c);
      k.box([0, H + 0.12, -1.12], [2.7, 0.012, 0.07], 'alloy', c);
      k.box([-1.32, H + 0.06, -0.55], [0.06, 0.13, 1.1], 'alloy', to(-0.35, 0.4));
      k.box([0, H + 0.08, 0.0], [2.7, 0.1, 0.2], 'alloy', to(0, 0.4, 0.35));
      for (const x of [-0.9, 0, 0.9]) {
        const o = to(0, 0, 0.35);
        k.box([x, 0.006, 0], [0.16, 0.012, 0.16], 'forged', o);
        k.rod([x, 0, 0], [x, 1.45, 0], 0.03, 'steel', o);
        k.rod([x, 1.4, 0], [x, H + 0.03, 0], 0.023, 'zinc', o);
        k.rod([x, 1.42, 0], [x, 1.5, 0], 0.042, 'forged', o);
        for (const s of both) k.rod([x + s * 0.045, 1.46, 0], [x + s * 0.13, 1.4, 0], 0.008, 'forged', o);
      }
    },
    marks: {
      slabpanel: [[0.2, 2.525, -0.5], [0, 0.75, 0]],
      outer: [[0.9, 2.66, -1.4], [0, 0, -1.25]],
      wallpanel: [[-0.68, 1.55, -1.17], [0, 0, -0.55]],
      corner: [[-1.31, 2.4, -0.2], [-0.35, 0.4, 0]],
      prophead: [[1.1, 2.48, 0.1], [0, 0.4, 0.35]],
      steelprop: [[0, 0.9, 0.03], [0, 0, 0.35]],
    },
  },

  /* ===== powered access ===== */
  'roof-car': {
    az: 38, el: 13,
    build(k) {
      const Y = 3.2;
      tower(k, 7.4, Y, 4.6, 1.2);
      for (const z of [-1.0, -2.4]) {
        k.box([0, Y + 0.13, z], [7, 0.12, 0.1], 'steel');
        k.box([0, Y + 0.2, z], [7, 0.02, 0.16], 'steel');
      }
      for (const i of range(8)) k.box([-3.3 + i * 0.943, Y + 0.035, -1.7], [0.16, 0.07, 2.0], 'forged');
      const y = Y + 0.21;
      const z0 = -1.7;
      for (const x of both) for (const z of [-1.0, -2.4]) k.rod([x * 0.85, y + 0.13, z - 0.05], [x * 0.85, y + 0.13, z + 0.05], 0.13, 'dark', to(0, 0.15));
      k.box([0, y + 0.3, z0], [2.3, 0.22, 1.7], 'dark', to(0, 0.15));
      k.box([-0.62, y + 0.66, z0], [0.95, 0.5, 1.4], 'white', to(0, 0.35));
      k.rod([0.3, y + 0.4, z0], [0.3, y + 0.52, z0], 0.46, 'forged', to(0, 0.6));
      k.box([0.3, y + 1.1, z0], [0.5, 1.2, 0.5], 'white', to(0, 0.8));
      const base = [0.3, y + 1.55, z0];
      const tip = [0.3, y + 2.75, 2.0];
      const at = (f) => base.map((v, i) => v + (tip[i] - v) * f);
      k.beam(at(-0.16), at(0.62), 0.34, 0.42, 'brand', to(0, 1.4, 0.35));
      k.beam(at(0.55), at(1), 0.24, 0.3, 'white', to(0, 1.4, 0.75));
      k.rod([0.3, y + 0.95, z0 + 0.35], at(0.34), 0.06, 'zinc', to(0, 1.05, 0.3));
      k.box([0.3, y + 1.35, z0 - 1.0], [0.9, 0.75, 0.7], 'dark', to(0, 0.9, -1.0));
      k.box([0.3, y + 1.35, z0 - 0.45], [0.3, 0.3, 0.5], 'brand', to(0, 0.9, -0.5));
      const o = to(0, 1.4, 1.15);
      k.box([0.3, tip[1] - 0.08, tip[2]], [2.5, 0.14, 0.16], 'white', o);
      const cy = 1.0;
      for (const s of both) {
        const x = 0.3 + s * 1.2;
        k.rod([x, tip[1] - 0.1, tip[2] - 0.06], [x, tip[1] - 0.1, tip[2] + 0.06], 0.13, 'forged', o);
        for (const d of [-0.03, 0.03]) k.tube([x + d, cy + 1.45, tip[2]], [x + d, tip[1] - 0.1, tip[2]], 0.009, 'dark', to(0, 0.7, 1.15));
      }
      cradle(k, 0.3, cy, tip[2], 2.4, to(0, -0.1, 1.15));
    },
    marks: {
      jib: [[0.47, 5.65, -0.2], [0, 1.4, 0.35]],
      weight: [[0.75, 4.9, -2.7], [0, 0.9, -1.0]],
      chassis: [[1.15, 3.72, -0.95], [0, 0.15, 0]],
      track: [[2.9, 3.42, -0.93], [0, 0, 0]],
      rope: [[1.5, 3.9, 2.0], [0, 0.7, 1.15]],
      cradle: [[-0.3, 1.3, 2.37], [0, -0.1, 1.15]],
    },
  },

  monorail: {
    az: 36, el: 12,
    build(k) {
      const Y = 3.9;
      const [fx, fz] = [2.3, 1.7];
      k.box([0, Y / 2, 0], [fx * 2, Y, fz * 2], 'pale');
      k.box([0, Y + 0.1, 0], [fx * 2 + 0.1, 0.2, fz * 2 + 0.1], 'pale');
      for (const y of [0.95, 2.65]) {
        for (const x of [-1.5, 0, 1.5]) k.box([x, y, fz + 0.005], [0.95, 1.05, 0.02], 'glaze');
        for (const z of [-0.8, 0.8]) k.box([fx + 0.005, y, z], [0.02, 1.05, 0.95], 'glaze');
      }
      const T1 = Y + 0.42;
      const out = 0.62;
      const o = to(0, 0.95, 0.35);
      const run = [[-2.6, T1, fz + out], [fx - 0.2, T1, fz + out]];
      for (const i of range(9)) {
        const a = (i / 8) * (Math.PI / 2);
        run.push([fx - 0.2 + Math.sin(a) * (out + 0.2), T1, fz - 0.2 + Math.cos(a) * (out + 0.2)]);
      }
      run.push([fx + out, T1, -1.9]);
      for (let i = 1; i < run.length; i++) if (Math.hypot(run[i][0] - run[i - 1][0], run[i][2] - run[i - 1][2]) > 0.01) ibeam(k, run[i - 1], run[i], 0.1, 0.16, 'alu', o);
      const arm = (x, z, dx, dz) => {
        const b = to(0, 0.45);
        k.box([x - dx * 0.25, Y + 0.21, z - dz * 0.25], [0.26, 0.02, 0.26], 'forged', b);
        k.beam([x - dx * 0.25, Y + 0.2, z - dz * 0.25], [x - dx * 0.25, T1 + 0.2, z - dz * 0.25], 0.08, 0.08, 'steel', b, [dz || 0.001, 0, dx || 0.001]);
        k.beam([x - dx * 0.3, T1 + 0.16, z - dz * 0.3], [x + dx * (out + 0.05), T1 + 0.16, z + dz * (out + 0.05)], 0.07, 0.1, 'steel', b);
      };
      for (const x of [-2.0, -0.7, 0.6, 1.9]) arm(x, fz, 0, 1);
      for (const z of [0.9, -0.4, -1.6]) arm(fx, z, 1, 0);
      const c = 1.35;
      const cx = -0.45;
      for (const s of both) {
        const x = cx + s * 1.15;
        const t = to(0, 0.6, 0.95);
        k.box([x, T1 - 0.02, fz + out], [0.3, 0.05, 0.2], 'brand', t);
        for (const e of both) {
          k.box([x, T1 - 0.02, fz + out + e * 0.085], [0.3, 0.2, 0.02], 'brand', t);
          for (const w of both) k.rod([x + w * 0.09, T1 + 0.03, fz + out + e * 0.03], [x + w * 0.09, T1 + 0.03, fz + out + e * 0.075], 0.035, 'dark', t);
        }
        k.box([x, T1 - 0.15, fz + out], [0.08, 0.09, 0.06], 'forged', t);
        for (const d of [-0.025, 0.025]) k.tube([x + d, c + 1.45, fz + out], [x + d, T1 - 0.18, fz + out], 0.008, 'dark', to(0, 0.25, 0.95));
      }
      cradle(k, cx, c, fz + out, 2.3, to(0, -0.2, 0.95));
    },
    marks: {
      track: [[1.4, 4.4, 2.37], [0, 0.95, 0.35]],
      bracket2: [[2.6, 4.52, 0.9], [0, 0.45, 0]],
      trolley: [[0.7, 4.3, 2.42], [0, 0.6, 0.95]],
      rope: [[-1.6, 3.6, 2.32], [0, 0.25, 0.95]],
      hoist: [[0.54, 2.2, 2.5], [0, -0.2, 0.95]],
      cradle: [[-0.6, 1.6, 2.69], [0, -0.2, 0.95]],
    },
  },

  davit: {
    az: 36, el: 13,
    build(k) {
      const Y = 2.9;
      const F = 1.0;
      tower(k, 5.2, Y, 3, F);
      const zc = F + 0.75;
      for (const s of both) {
        const x = s * 1.25;
        const z = F - 0.75;
        k.box([x, Y + 0.012, z], [0.46, 0.024, 0.46], 'forged');
        for (const a of both) for (const b of both) k.rod([x + a * 0.17, Y + 0.02, z + b * 0.17], [x + a * 0.17, Y + 0.06, z + b * 0.17], 0.018, 'zinc');
        k.rod([x, Y + 0.02, z], [x, Y + 0.42, z], 0.095, 'forged');
        for (const a of both) k.box([x + a * 0.13, Y + 0.14, z], [0.08, 0.24, 0.014], 'forged');
        const p = to(0, 0.75);
        k.rod([x, Y + 0.2, z], [x, Y + 1.85, z], 0.07, 'alu', p);
        const o = to(0, 1.35, 0.35);
        k.box([x, Y + 1.88, z + 0.55], [0.13, 0.2, 2.1], 'alu', o);
        k.beam([x, Y + 1.2, z + 0.06], [x, Y + 1.8, z + 0.85], 0.08, 0.1, 'alu', o);
        k.box([x, Y + 1.88, z - 0.52], [0.2, 0.28, 0.1], 'alu', o);
        k.box([x, Y + 1.74, zc], [0.05, 0.1, 0.14], 'forged', o);
        k.rod([x - 0.035, Y + 1.64, zc], [x + 0.035, Y + 1.64, zc], 0.07, 'forged', o);
        for (const d of [-0.03, 0.03]) k.tube([x, 1.2 + 1.4, zc + d], [x, Y + 1.62, zc + d], 0.008, 'dark', to(0, 0.6, 0.95));
      }
      cradle(k, 0, 1.05, zc, 2.5, to(0, -0.1, 0.95));
    },
    marks: {
      arm: [[1.3, 4.86, 0.9], [0, 1.35, 0.35]],
      post: [[-1.25, 4.1, 0.32], [0, 0.75, 0]],
      socket: [[1.25, 3.15, 0.35], [0, 0, 0]],
      rope: [[-1.25, 3.6, 1.75], [0, 0.6, 0.95]],
      hoist: [[1.09, 1.9, 1.9], [0, -0.1, 0.95]],
      cradle: [[-0.2, 1.3, 2.12], [0, -0.1, 0.95]],
    },
  },

  gantry: {
    az: 40, el: 20,
    build(k) {
      const [L, r, n] = [5.4, 1.9, 9];
      const b = 0.35;
      k.box([0, b / 2, 0], [L + 0.2, b, r * 2 + 0.2], 'pale');
      const shell = arc(n, r);
      const m = 6;
      for (const i of range(n)) {
        const [y0, z0] = shell[i];
        const [y1, z1] = shell[i + 1];
        const mid = [(y0 + y1) / 2, (z0 + z1) / 2];
        for (const j of range(m)) k.beam([-L / 2 + (j + 0.5) * (L / m), b + y0, z0], [-L / 2 + (j + 0.5) * (L / m), b + y1, z1], L / m - 0.05, 0.02, 'glaze', undefined, [0, mid[0], mid[1]]);
      }
      for (const j of range(m + 1)) for (const i of range(n)) k.beam([-L / 2 + j * (L / m), b + shell[i][0], shell[i][1]], [-L / 2 + j * (L / m), b + shell[i + 1][0], shell[i + 1][1]], 0.05, 0.07, 'white', undefined, [0, shell[i][0] + shell[i + 1][0], shell[i][1] + shell[i + 1][1]]);
      for (const p of shell) k.box([0, b + p[0], p[1]], [L, 0.05, 0.05], 'white');
      /* glazed ends */
      for (const s of both) {
        for (const i of range(16)) {
          const y = ((i + 0.5) * r) / 16;
          k.box([(s * L) / 2 - s * 0.03, b + y, 0], [0.02, r / 16 + 0.002, Math.sqrt(r * r - y * y) * 2 - 0.02], 'glaze');
        }
        for (const i of range(5)) {
          const a = (Math.PI * (i + 1)) / 6;
          k.bar([(s * L) / 2, b, 0], [(s * L) / 2, b + Math.sin(a) * r, Math.cos(a) * r], 0.04, 'white');
        }
      }
      /* rails and the arched ladder */
      const g = r + 0.45;
      for (const s of both) {
        const o = to(0, 0, s * 0.55);
        k.box([0, 0.1, s * g], [L + 0.5, 0.2, 0.34], 'pale', o);
        k.box([0, 0.25, s * g], [L + 0.3, 0.1, 0.09], 'steel', o);
      }
      const X = 0.75;
      const w = 0.3;
      const N = 26;
      const inn = arc(N, r + 0.28, 0.1, Math.PI - 0.1);
      const outr = arc(N, r + 0.48, 0.1, Math.PI - 0.1);
      const up = to(0, 1.0);
      const y0 = 0.32;
      for (const e of both) {
        const x = X + e * w;
        for (const i of range(N)) {
          k.tube([x, y0 + inn[i][0], inn[i][1]], [x, y0 + inn[i + 1][0], inn[i + 1][1]], 0.024, 'alloy', up);
          k.tube([x, y0 + outr[i][0], outr[i][1]], [x, y0 + outr[i + 1][0], outr[i + 1][1]], 0.024, 'alloy', up);
          const [a, c] = i % 2 ? [inn[i], outr[i + 1]] : [outr[i], inn[i + 1]];
          k.tube([x, y0 + a[0], a[1]], [x, y0 + c[0], c[1]], 0.014, 'alloy', up);
        }
        const hand = arc(16, r + 1.25, 0.75, Math.PI - 0.75);
        const h = to(0, 1.5);
        for (const i of range(16)) k.tube([x, y0 + hand[i][0], hand[i][1]], [x, y0 + hand[i + 1][0], hand[i + 1][1]], 0.022, 'zinc', h);
        for (const i of [0, 4, 8, 12, 16]) k.tube([x, y0 + (hand[i][0] * (r + 0.48)) / (r + 1.25), (hand[i][1] * (r + 0.48)) / (r + 1.25)], [x, y0 + hand[i][0], hand[i][1]], 0.02, 'zinc', h);
      }
      for (const i of range(N + 1)) k.box([X, y0 + outr[i][0], outr[i][1]], [w * 2, 0.03, 0.07], 'alloy', up);
      for (const s of both) {
        const o = to(0, 0.45);
        k.box([X, 0.56, s * g], [1.15, 0.2, 0.2], 'brand', o);
        for (const e of both) {
          k.rod([X + e * 0.42, 0.4, s * g - 0.05], [X + e * 0.42, 0.4, s * g + 0.05], 0.1, 'dark', o);
          k.box([X + e * w, 0.72, s * (g - 0.06)], [0.07, 0.3, 0.2], 'brand', o);
        }
      }
    },
    marks: {
      handrail: [[1.05, 3.32, 0.7], [0, 1.5, 0]],
      arch: [[1.05, 2.2, 1.55], [0, 1.0, 0]],
      step: [[0.7, 1.55, 2.05], [0, 1.0, 0]],
      bogie: [[1.28, 0.58, 2.45], [0, 0.45, 0]],
      runway: [[-1.6, 0.3, 2.4], [0, 0, 0.55]],
      glazing: [[-1.8, 1.9, 1.3], [0, 0, 0]],
    },
  },

  'modular-platform': {
    az: 32, el: 16,
    build(k) {
      const D = 0.36;
      for (const i of [-1, 0, 1]) {
        const x0 = i * 2;
        const dx = i * 0.7;
        k.box([x0, 0.3, 0], [1.96, 0.05, D * 2], 'deck', to(dx, -0.12));
        for (const s of both) k.box([x0, 0.25, s * (D - 0.03)], [1.98, 0.07, 0.05], 'alu', to(dx, -0.12));
        for (const s of both) {
          const o = to(dx, 0.1, s * 0.5);
          for (const y of [0.36, 0.85, 1.32]) k.tube([x0 - 0.98, y, s * D], [x0 + 0.98, y, s * D], 0.024, 'alu', o);
          for (const e of [-0.96, 0, 0.96]) k.tube([x0 + e, 0.33, s * D], [x0 + e, 1.32, s * D], 0.022, 'alu', o);
          k.tube([x0 - 0.94, 0.38, s * D], [x0 - 0.02, 0.83, s * D], 0.017, 'alu', o);
          k.tube([x0 + 0.94, 0.38, s * D], [x0 + 0.02, 0.83, s * D], 0.017, 'alu', o);
          k.tube([x0 - 0.94, 1.3, s * D], [x0 - 0.02, 0.87, s * D], 0.017, 'alu', o);
          k.tube([x0 + 0.94, 1.3, s * D], [x0 + 0.02, 0.87, s * D], 0.017, 'alu', o);
        }
      }
      for (const s of both) {
        const x = s * 3.03;
        const o = to(s * 1.35);
        for (const e of both) {
          k.beam([x, 0.24, e * D], [x, 1.35, e * D], 0.05, 0.07, 'alu', o, [0, 0, 1]);
          k.beam([x, 1.35, e * D], [x, 1.8, e * 0.09], 0.05, 0.07, 'alu', o, [0, 0, 1]);
        }
        for (const y of [0.27, 0.8, 1.33]) k.box([x, y, 0], [0.05, 0.06, D * 2], 'alu', o);
        const h = to(s * 1.35, 0.55);
        k.box([x, 1.98, 0], [0.24, 0.4, 0.26], 'white', h);
        k.rod([x, 1.98, 0.13], [x, 1.98, 0.19], 0.1, 'brand', h);
        k.box([x + s * 0.02, 2.24, 0], [0.09, 0.14, 0.09], 'forged', h);
        k.tube([x, 2.2, 0], [x, 3.1, 0], 0.009, 'dark', h);
        for (const e of both) {
          k.box([x - s * 0.12, 0.2, e * 0.26], [0.08, 0.05, 0.08], 'forged', to(s * 1.35, -0.25));
          k.rod([x - s * 0.12, 0.1, e * 0.26 - 0.025], [x - s * 0.12, 0.1, e * 0.26 + 0.025], 0.085, 'dark', to(s * 1.35, -0.25));
        }
      }
      k.box([0.45, 1.08, D + 0.07], [0.4, 0.42, 0.13], 'white', to(0, 0.1, 0.95));
      for (const i of range(3)) k.rod([0.33 + i * 0.12, 1.14, D + 0.13], [0.33 + i * 0.12, 1.14, D + 0.155], 0.026, ['lift', 'brand', 'dark'][i], to(0, 0.1, 0.95));
    },
    marks: {
      rope: [[3.03, 2.8, 0], [1.35, 0.55, 0]],
      hoist: [[3.08, 2.05, 0.13], [1.35, 0.55, 0]],
      stirrup: [[-3.03, 1.55, 0.26], [-1.35, 0, 0]],
      railframe: [[-1.6, 1.32, 0.37], [-0.7, 0.1, 0.5]],
      control: [[0.35, 1.0, 0.5], [0, 0.1, 0.95]],
      platform: [[1.3, 0.33, 0.1], [0.7, -0.12, 0]],
      castor: [[2.91, 0.1, 0.29], [1.35, -0.25, 0]],
    },
  },

  'scissor-lift': {
    az: 32, el: 12,
    build(k) {
      const [n, h, y0] = [4, 0.6, 0.72];
      k.box([0, 0.44, 0], [2.2, 0.3, 1.0], 'navy');
      k.box([0, 0.63, 0], [2.0, 0.08, 0.96], 'navy');
      for (const s of both) {
        for (const e of both) {
          k.rod([s * 0.72, 0.2, e * 0.42], [s * 0.72, 0.2, e * 0.56], 0.2, 'dark');
          k.rod([s * 0.72, 0.2, e * 0.55], [s * 0.72, 0.2, e * 0.565], 0.09, 'zinc');
          const o = to(s * 0.4, 0, e * 0.4);
          k.box([s * 1.2, 0.42, e * 0.62], [0.12, 0.14, 0.5], 'coat', o);
          k.rod([s * 1.2, 0.04, e * 0.85], [s * 1.2, 0.5, e * 0.85], 0.03, 'zinc', o);
          k.rod([s * 1.2, 0, e * 0.85], [s * 1.2, 0.03, e * 0.85], 0.1, 'dark', o);
        }
      }
      for (const i of range(n)) {
        const y = y0 + i * h;
        const o = to(0, 0.3 + i * 0.24);
        const c = i % 2 ? 0.045 : 0;
        for (const s of both) {
          const z = s * (0.36 + c);
          k.beam([-0.92, y, z], [0.92, y + h, z], 0.05, 0.12, 'lift', o, [0, 1, 0]);
          k.beam([0.92, y, z - s * 0.055], [-0.92, y + h, z - s * 0.055], 0.05, 0.12, 'lift', o, [0, 1, 0]);
          k.rod([0, y + h / 2, z - s * 0.09], [0, y + h / 2, z + s * 0.035], 0.045, 'forged', o);
        }
        for (const s of both) k.rod([s * 0.92, y, -0.42], [s * 0.92, y, 0.42], 0.03, 'forged', o);
      }
      const top = y0 + n * h;
      for (const s of both) k.rod([s * 0.92, top, -0.42], [s * 0.92, top, 0.42], 0.03, 'forged', to(0, 1.3));
      const ram = to(0, 0.45, 1.0);
      k.rod([-0.62, y0 + 0.08, 0], [0.1, y0 + 0.62, 0], 0.07, 'dark', ram);
      k.rod([0.1, y0 + 0.62, 0], [0.55, y0 + 0.95, 0], 0.042, 'zinc', ram);
      const d = to(0, 1.55);
      k.box([0, top + 0.1, 0], [2.3, 0.13, 1.1], 'coat', d);
      k.box([0, top + 0.17, 0], [2.24, 0.012, 1.04], 'deck', d);
      const r = to(0, 2.1);
      const Y = top + 0.17;
      for (const y of [0.55, 1.1]) {
        for (const s of both) {
          k.tube([-1.12, Y + y, s * 0.52], [1.12, Y + y, s * 0.52], 0.024, 'coat', r);
          k.tube([s * 1.12, Y + y, -0.52], [s * 1.12, Y + y, 0.52], 0.024, 'coat', r);
        }
      }
      for (const x of [-1.12, 0, 1.12]) for (const s of both) k.tube([x, Y, s * 0.52], [x, Y + 1.1, s * 0.52], 0.024, 'coat', r);
      k.box([0.75, Y + 0.95, 0.6], [0.3, 0.24, 0.14], 'dark', r);
    },
    marks: {
      rail: [[-0.5, 4.39, 0.54], [0, 2.1, 0]],
      control: [[0.8, 4.25, 0.67], [0, 2.1, 0]],
      platform: [[-0.9, 3.23, 0.55], [0, 1.55, 0]],
      scissor: [[0.5, 2.44, 0.38], [0, 0.78, 0]],
      ram: [[0.0, 1.27, 0.05], [0, 0.45, 1.0]],
      chassis: [[-0.1, 0.44, 0.5], [0, 0, 0]],
      outrigger: [[1.2, 0.4, 0.87], [0.4, 0, 0.4]],
    },
  },

  /* ===== rollform ===== */
  partition: {
    az: 32, el: 11,
    build(k) {
      const [L, H, D] = [3.0, 2.6, 0.075];
      k.box([0, -0.05, 0], [L + 0.4, 0.1, 1.0], 'pale');
      const track = (y, f, o) => {
        k.box([0, y, 0], [L, 0.004, D + 0.006], 'steel', o);
        for (const s of both) k.box([0, y + f * 0.02, s * (D / 2 + 0.003)], [L, 0.04, 0.003], 'steel', o);
      };
      track(0.004, 1, to(0, -0.02, 0));
      track(H, -1, to(0, 0.45));
      const stud = to();
      for (const i of range(6)) {
        const x = -1.48 + i * 0.592;
        k.box([x, H / 2, 0], [0.004, H - 0.02, D], 'steel', stud);
        for (const s of both) {
          k.box([x + 0.022, H / 2, s * (D / 2 - 0.002)], [0.044, H - 0.02, 0.004], 'steel', stud);
          k.box([x + 0.043, H / 2, s * (D / 2 - 0.009)], [0.004, H - 0.02, 0.014], 'steel', stud);
        }
      }
      for (const i of range(2)) k.box([-1.48 + (i + 0.5) * 0.592 + 0.02, H / 2, 0], [0.53, H - 0.06, D - 0.02], 'wool', to(0, 0.3, 0.42));
      k.rod([-0.28, 1.6, 0], [1.5, 1.6, 0], 0.014, 'brand', to(0, 0, 0.42));
      k.rod([0.62, 1.6, 0], [0.62, 0.35, 0], 0.014, 'brand', to(0, 0, 0.42));
      k.box([0.62, 0.32, 0.012], [0.09, 0.09, 0.05], 'white', to(0, 0, 0.42));
      for (const [x, w] of [[-0.9, 1.2], [0.3, 1.2], [1.2, 0.6]]) k.box([x, H / 2, -(D / 2 + 0.012)], [w - 0.006, H - 0.03, 0.0125], 'gyp', to(0, 0, -0.75));
      k.box([0.905, H / 2, D / 2 + 0.012], [1.19, H - 0.03, 0.0125], 'gyp', to(0.75, 0, 0.6));
      k.box([-0.3, 0.6, D / 2 + 0.012], [1.19, 1.17, 0.0125], 'gyp', to(0.05, 0.5, 0.95));
      for (const x of [0.33, 0.9, 1.47]) for (const i of range(8)) k.rod([x, 0.15 + i * 0.32, D / 2 + 0.017], [x, 0.15 + i * 0.32, D / 2 + 0.0205], 0.008, 'forged', to(0.75, 0, 0.6));
    },
    marks: {
      headtrack: [[-0.7, 2.59, 0.041], [0, 0.45, 0]],
      stud: [[-0.28, 1.9, 0.037], [0, 0, 0]],
      wool: [[-1.2, 1.5, 0.028], [0, 0.3, 0.42]],
      services: [[0.05, 1.6, 0.012], [0, 0, 0.42]],
      board: [[1.0, 1.7, 0.056], [0.75, 0, 0.6]],
      floortrack: [[-1.2, 0.02, 0.042], [0, -0.02, 0]],
    },
  },

  ceiling: {
    az: 34, el: 26, floor: false,
    build(k) {
      const [W, D] = [3.6, 2.4];
      const y = 1;
      const up = to(0, 0.32);
      for (const z of [-0.9, 0, 0.9]) {
        /* main channel: a U on its side */
        k.box([0, y + 0.07, z], [W + 0.2, 0.05, 0.003], 'steel', up);
        for (const e of both) k.box([0, y + 0.07 + e * 0.024, z + 0.01], [W + 0.2, 0.003, 0.02], 'steel', up);
        for (const x of [-1.2, 0, 1.2]) {
          const h = to(0, 0.72);
          k.rod([x, y + 0.12, z], [x, y + 0.95, z], 0.0045, 'forged', h);
          k.box([x, y + 0.075, z], [0.03, 0.085, 0.034], 'forged', to(0, 0.52));
          k.rod([x, y + 0.13, z], [x, y + 0.145, z], 0.011, 'zinc', to(0, 0.52));
          k.box([x, y + 0.955, z], [0.07, 0.01, 0.07], 'forged', h);
        }
      }
      for (const i of range(7)) {
        const x = -1.8 + i * 0.6;
        k.box([x, y + 0.012, 0], [0.045, 0.003, D], 'zinc');
        for (const e of both) {
          k.box([x + e * 0.022, y + 0.026, 0], [0.003, 0.028, D], 'zinc');
          k.box([x + e * 0.03, y + 0.04, 0], [0.016, 0.003, D], 'zinc');
        }
      }
      for (const s of both) {
        k.box([0, y + 0.02, s * (D / 2 + 0.01)], [W + 0.1, 0.045, 0.004], 'alloy', to(0, 0, s * 0.35));
        k.box([0, y - 0.002, s * (D / 2 - 0.008)], [W + 0.1, 0.004, 0.035], 'alloy', to(0, 0, s * 0.35));
        k.box([s * (W / 2 + 0.05), y + 0.02, 0], [0.004, 0.045, D], 'alloy', to(s * 0.35));
      }
      for (const i of range(6)) for (const j of range(4)) if (j < 2 || i < 3 - (j - 2)) k.box([-1.5 + i * 0.6, y - 0.008, -0.9 + j * 0.6], [0.585, 0.014, 0.585], 'tile', to(0, -0.45));
    },
    marks: {
      hanger: [[1.2, 1.7, 0.9], [0, 0.72, 0]],
      clip: [[0, 1.08, 0.92], [0, 0.52, 0]],
      main: [[1.7, 1.08, 0.9], [0, 0.32, 0]],
      cross: [[0.6, 1.04, 0.45], [0, 0, 0]],
      tile: [[-1.5, 1.0, 0.75], [0, -0.45, 0]],
      trim: [[-0.7, 1.03, 1.21], [0, 0, 0.35]],
    },
  },

  bead: {
    az: 40, el: 20,
    build(k) {
      const H = 0.62;
      const wall = (s) => {
        /* block wall along x (s = 0) or z (s = 1), meeting at the corner */
        for (const r of range(3))
          for (const c of range(2)) {
            const len = 0.39;
            const o0 = r % 2 ? 0.2 : 0;
            const a = 0.005 + c * (len + 0.01) - (s ? 0 : 0) + (c ? o0 - 0.2 * (r % 2) : 0);
            const p = -(a + len / 2);
            k.box(s ? [-0.075, 0.1 + r * 0.205, p - 0.15] : [p, 0.1 + r * 0.205, -0.075], s ? [0.15, 0.195, len] : [len, 0.195, 0.15], 'pale');
          }
      };
      wall(0);
      wall(1);
      /* mortar, set back a little */
      k.box([-0.41, 0.305, -0.075], [0.79, 0.6, 0.142], 'concrete');
      k.box([-0.075, 0.305, -0.49], [0.142, 0.6, 0.6], 'concrete');
      const out = 0.11;
      const o = to(out, 0.02, out);
      /* the bead: a rounded nose with an expanded metal wing on each wall */
      const t = 0.012;
      k.rod([t, 0, t], [t, H, t], 0.0055, 'zinc', o);
      k.box([t - 0.012, H / 2, t], [0.02, H, 0.0014], 'zinc', o);
      k.box([t, H / 2, t - 0.012], [0.0014, H, 0.02], 'zinc', o);
      const dx = 0.021;
      const dy = H / 26;
      for (const c of range(3))
        for (const i of range(26)) {
          const u0 = -0.01 - c * dx;
          const u1 = u0 - dx;
          const y0 = i * dy;
          const flip = (i + c) % 2;
          const [a, b] = [y0 + (flip ? dy : 0), y0 + (flip ? 0 : dy)];
          k.bar([u0, a, 0.004], [u1, b, 0.004], 0.0022, 'zinc', o);
          k.bar([0.004, a, u0], [0.004, b, u1], 0.0022, 'zinc', o);
        }
      /* plaster, cut back to show the wing */
      const p = to(0.04, 0, 0.3);
      const q = to(0.3, 0, 0.04);
      k.box([-0.33, H / 2, 0.0065], [0.36, H, 0.013], 'plaster', p);
      k.box([-0.075, 0.11, 0.0065], [0.15, 0.22, 0.013], 'plaster', p);
      k.box([0.0065, H / 2, -0.33], [0.013, H, 0.36], 'plaster', q);
      k.box([0.0065, 0.11, -0.075], [0.013, 0.22, 0.15], 'plaster', q);
      /* an edging bead where the plaster stops */
      const e = to(-0.12, 0, 0.3);
      k.box([-0.512, H / 2, 0.0075], [0.0016, H, 0.015], 'zinc', e);
      k.box([-0.507, H / 2, 0.0145], [0.012, H, 0.0014], 'zinc', e);
    },
    marks: {
      nose: [[0.015, 0.5, 0.015], [0.11, 0.02, 0.11]],
      wing: [[-0.045, 0.42, 0.005], [0.11, 0.02, 0.11]],
      plaster: [[-0.3, 0.32, 0.013], [0.04, 0, 0.3]],
      stopbead: [[-0.51, 0.45, 0.015], [-0.12, 0, 0.3]],
      block: [[0, 0.55, -0.4], [0, 0, 0]],
    },
  },
};
