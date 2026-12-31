/**
 * The four connections, modelled at true size (48.3 mm tube) and animated by
 * one number: 0 = apart, 1 = locked.
 */
import * as T from './vendor/three.module.min.js';
import { R } from './kit.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};

function tube(len, mat, r = R) {
  const g = new T.LatheGeometry(
    [[r - 0.0032, 0], [r, 0], [r, len], [r - 0.0032, len], [r - 0.0032, 0]].map((p) => new T.Vector2(...p)),
    40
  );
  const m = new T.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function extrude(pts, depth, mat, bevel = 0.0016) {
  const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map((p) => new T.Vector2(...p)));
  const g = new T.ExtrudeGeometry(s, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 28,
  });
  g.translate(0, 0, -depth / 2);
  const m = new T.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function lathe(pts, mat) {
  const m = new T.Mesh(new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 48), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A named point that the product viewer can label. It moves with its parent. */
function mark(g, name, parent, x, y, z) {
  const o = new T.Object3D();
  o.position.set(x, y, z);
  parent.add(o);
  (g.userData.marks ??= {})[name] = o;
}

/** Horizontal tube starting at radius r0 along +x. */
function arm(r0, len, mat, r) {
  const t = tube(len, mat, r);
  t.rotation.z = -Math.PI / 2;
  t.position.x = r0;
  return t;
}

function standard(mats, len = 1.5) {
  const s = tube(len, mats.zinc);
  s.position.y = -len / 2;
  return s;
}

/* ---------- Ringlock ---------- */
function ringlock(mats) {
  const g = new T.Group();
  g.add(standard(mats));
  const disc = new T.Shape().absarc(0, 0, 0.0615, 0, Math.PI * 2);
  disc.holes.push(new T.Path().absarc(0, 0, R + 0.0002, 0, Math.PI * 2, true));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const w = i % 2 ? 0.3 : 0.19;
    const h = new T.Path();
    h.absarc(0, 0, 0.0525, a - w, a + w, false);
    h.absarc(0, 0, 0.0375, a + w * 0.9, a - w * 0.9, true);
    h.closePath();
    disc.holes.push(h);
  }
  const rosette = extrude(disc, 0.007, mats.forged, 0.001);
  rosette.rotation.x = -Math.PI / 2;
  g.add(rosette);
  const weld = lathe([[R, 0.009], [R + 0.004, 0.0045], [R + 0.004, -0.0045], [R, -0.009]], mats.forged);
  g.add(weld);

  const arms = [];
  const head = [
    [0.0262, 0.0075], [0.0262, 0.03], [0.05, 0.037], [0.094, 0.026], [0.094, -0.026], [0.05, -0.037],
    [0.0262, -0.03], [0.0262, -0.0075], [0.066, -0.0075], [0.066, 0.0075],
  ];
  const wedge = [[-0.0165, 0.066], [0.0165, 0.066], [0.0085, -0.062], [-0.0085, -0.062]];
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const pivot = new T.Group();
    pivot.rotation.y = a;
    const slide = new T.Group();
    slide.add(extrude(head, 0.03, mats.forged), arm(0.09, 0.62, mats.zinc));
    const w = extrude(wedge, 0.005, mats.steel, 0.0008);
    w.position.set(0.047, 0, 0);
    slide.add(w);
    pivot.add(slide);
    g.add(pivot);
    arms.push({ slide, w });
  }
  const dp = new T.Group();
  dp.rotation.y = Math.PI / 4;
  const ds = new T.Group();
  const dh = extrude(head.map(([x, y]) => [x, y * 0.92]), 0.024, mats.forged);
  const dt = tube(0.8, mats.zinc, 0.021);
  dt.position.set(0.086, 0.004, 0.022);
  dt.rotation.z = -Math.PI / 4;
  const dw = extrude(wedge, 0.005, mats.steel, 0.0008);
  dw.position.x = 0.047;
  ds.add(dh, dt, dw);
  dp.add(ds);
  g.add(dp);
  arms.push({ slide: ds, w: dw });
  mark(g, 'upright', g, 0.016, 0.2, 0.018);
  mark(g, 'rosette', g, 0.04, 0.004, 0.04);
  mark(g, 'head', arms[3].slide, 0.075, 0.03, 0);
  mark(g, 'wedge', arms[0].w, 0, 0.055, 0.003);
  g.userData.set = (t) => {
    arms.forEach(({ slide, w }, i) => {
      const d = i * 0.05;
      slide.position.x = 0.17 * (1 - seg(t, d, 0.5 + d));
      w.position.y = 0.012 + 0.075 * (1 - seg(t, 0.66 + d * 0.5, 0.82 + d * 0.5));
    });
  };
  return g;
}

/* ---------- Cuplock ---------- */
function cuplock(mats) {
  const g = new T.Group();
  g.add(standard(mats));
  g.add(
    lathe(
      [[R, -0.036], [0.038, -0.036], [0.05, -0.022], [0.0535, 0.006], [0.0485, 0.006], [0.0455, -0.015], [0.036, -0.026], [R, -0.026]],
      mats.forged
    )
  );
  const cup = new T.Group();
  cup.add(
    lathe(
      [[R + 0.0008, 0.05], [0.036, 0.05], [0.054, 0.026], [0.0575, 0.002], [0.0515, 0.002], [0.0485, 0.02], [0.034, 0.038], [R + 0.0008, 0.038]],
      mats.forged
    )
  );
  for (let i = 0; i < 4; i++) {
    const lug = extrude([[0.045, 0.012], [0.071, 0.014], [0.071, 0.032], [0.045, 0.036]], 0.012, mats.forged);
    const p = new T.Group();
    p.rotation.y = (i * Math.PI) / 2 + 0.6;
    p.add(lug);
    cup.add(p);
  }
  g.add(cup);
  const stop = extrude([[0.022, 0.062], [0.033, 0.064], [0.033, 0.09], [0.022, 0.092]], 0.009, mats.forged);
  g.add(stop);
  const arms = [];
  const blade = [[0.0262, -0.024], [0.036, -0.03], [0.045, -0.03], [0.047, -0.016], [0.072, -0.0225], [0.072, 0.0225], [0.047, 0.016], [0.045, 0.028], [0.036, 0.03], [0.0262, 0.022]];
  for (let i = 0; i < 4; i++) {
    const pivot = new T.Group();
    pivot.rotation.y = (i * Math.PI) / 2;
    const slide = new T.Group();
    slide.add(extrude(blade, 0.03, mats.steel), arm(0.066, 0.62, mats.zinc));
    pivot.add(slide);
    g.add(pivot);
    arms.push(slide);
  }
  mark(g, 'upright', g, 0.016, 0.24, 0.018);
  mark(g, 'topcup', cup, -0.034, 0.03, 0.03);
  mark(g, 'lowcup', g, -0.034, -0.012, 0.036);
  mark(g, 'blade', arms[0], 0.11, 0.01, 0.016);
  g.userData.set = (t) => {
    arms.forEach((s, i) => {
      const d = i * 0.05;
      const k = seg(t, d, 0.45 + d);
      s.position.x = 0.15 * (1 - k);
      s.position.y = 0.045 * (1 - seg(t, 0.25 + d, 0.5 + d));
    });
    cup.position.y = 0.17 * (1 - seg(t, 0.64, 0.82));
    cup.rotation.y = -0.9 * (1 - seg(t, 0.8, 1));
  };
  return g;
}

/* ---------- Kwikstage ---------- */
function kwikstage(mats) {
  const g = new T.Group();
  g.add(standard(mats));
  const vee = new T.Shape([[0.02, 0.031], [0.055, 0.0165], [0.055, -0.0165], [0.02, -0.031]].map((p) => new T.Vector2(...p)));
  vee.holes.push(new T.Path([[0.024, 0.0235], [0.0505, 0.0125], [0.0505, -0.0125], [0.024, -0.0235]].map((p) => new T.Vector2(...p))));
  const arms = [];
  for (const y of [0, -0.13])
    for (let i = 0; i < 4; i++) {
      const v = extrude(vee, 0.045, mats.forged, 0.0008);
      v.rotation.x = -Math.PI / 2;
      const p = new T.Group();
      p.rotation.y = (i * Math.PI) / 2;
      p.position.y = y;
      p.add(v);
      g.add(p);
    }
  const head = [[0.029, -0.05], [0.0405, -0.05], [0.0455, 0.028], [0.0585, 0.028], [0.0585, -0.034], [0.098, -0.026], [0.098, 0.03], [0.08, 0.046], [0.031, 0.046]];
  const wedge = [[-0.0125, 0.07], [0.0125, 0.07], [0.006, -0.066], [-0.006, -0.066]];
  for (const [a, y] of [[0, 0], [Math.PI, 0], [Math.PI / 2, -0.13], [-Math.PI / 2, -0.13]]) {
    const pivot = new T.Group();
    pivot.rotation.y = a;
    pivot.position.y = y;
    const slide = new T.Group();
    slide.add(extrude(head, 0.014, mats.steel, 0.001), arm(0.092, 0.62, mats.zinc));
    const w = extrude(wedge, 0.006, mats.forged, 0.0006);
    w.position.set(0.0525, 0, 0);
    slide.add(w);
    pivot.add(slide);
    g.add(pivot);
    arms.push({ slide, w });
  }
  mark(g, 'upright', g, 0.016, 0.2, 0.018);
  mark(g, 'bracket', g, 0.012, 0.0, 0.05);
  mark(g, 'end', arms[0].slide, 0.085, 0.03, 0.008);
  mark(g, 'wedge', arms[1].w, 0, 0.06, 0.003);
  g.userData.set = (t) => {
    arms.forEach(({ slide, w }, i) => {
      const d = i * 0.05;
      slide.position.x = 0.13 * (1 - seg(t, d, 0.4 + d));
      slide.position.y = 0.11 * (1 - seg(t, 0.34 + d, 0.6 + d));
      w.position.y = 0.004 + 0.062 * (1 - seg(t, 0.74 + d * 0.4, 0.9 + d * 0.4));
    });
  };
  return g;
}

/* ---------- Tube and coupler ---------- */
function coupler(mats) {
  const g = new T.Group();
  g.add(standard(mats));
  const off = R * 2 + 0.011;
  const band = (from, to) => {
    const s = new T.Shape();
    s.absarc(0, 0, R + 0.0065, from, to, false);
    s.absarc(0, 0, R + 0.0006, to, from, true);
    s.closePath();
    return extrude(s, 0.046, mats.forged, 0.0008);
  };
  const bolt = () => {
    const b = new T.Group();
    const rod = new T.Mesh(new T.CylinderGeometry(0.0058, 0.0058, 0.066, 16), mats.steel);
    const nut = new T.Mesh(new T.CylinderGeometry(0.0125, 0.0125, 0.013, 6), mats.steel);
    const washer = new T.Mesh(new T.CylinderGeometry(0.0135, 0.0135, 0.003, 20), mats.steel);
    nut.position.y = 0.024;
    washer.position.y = 0.0155;
    b.add(rod, nut, washer);
    b.traverse((m) => (m.castShadow = true));
    b.userData.nut = nut;
    return b;
  };
  /** One clamp: a fixed saddle, a hinged cap and an eye bolt. Tube axis is z, opening faces +y. */
  const clampUnit = () => {
    const u = new T.Group();
    u.add(band(Math.PI, Math.PI * 2));
    const hinge = new T.Group();
    hinge.position.set(-(R + 0.004), 0, 0);
    const cap = band(0, Math.PI);
    cap.position.x = R + 0.004;
    const ear = extrude([[0, 0.002], [0.026, 0.002], [0.026, 0.008], [0, 0.012]], 0.036, mats.forged, 0.0006);
    ear.position.set(R * 2 + 0.008, 0.002, 0);
    hinge.add(cap, ear);
    u.add(hinge);
    const ear2 = extrude([[0, -0.012], [0.026, -0.008], [0.026, -0.002], [0, -0.002]], 0.036, mats.forged, 0.0006);
    ear2.position.x = R + 0.004;
    u.add(ear2);
    const b = bolt();
    const bp = new T.Group();
    bp.position.set(R + 0.019, -0.014, 0);
    b.position.y = 0.014;
    bp.add(b);
    u.add(bp);
    u.userData = { hinge, bp, nut: b.userData.nut };
    return u;
  };
  const a = clampUnit(); // grips the standard
  a.rotation.set(-Math.PI / 2, 0, 0);
  a.rotation.order = 'YXZ';
  a.rotation.y = 0;
  const A = new T.Group();
  A.add(a);
  A.rotation.y = Math.PI; // cap faces away from the ledger
  g.add(A);
  const saddle = new T.Mesh(new T.BoxGeometry(0.044, 0.044, 0.014), mats.forged);
  saddle.position.z = off / 2;
  saddle.castShadow = true;
  g.add(saddle);
  const b = clampUnit(); // grips the ledger
  b.rotation.y = Math.PI / 2;
  const B = new T.Group();
  B.add(b);
  B.rotation.x = Math.PI / 2;
  B.position.z = off;
  g.add(B);
  const ledger = tube(1.5, mats.zinc);
  ledger.rotation.z = -Math.PI / 2;
  ledger.position.set(-0.75, 0, off);
  g.add(ledger);
  const brace = tube(1.5, mats.zinc);
  brace.visible = false;
  g.add(brace);
  mark(g, 'upright', g, 0.016, 0.22, 0.018);
  mark(g, 'ledger', ledger, 0, 1.12, 0.02);
  mark(g, 'cap', b.userData.hinge, 0.028, 0.03, 0.012);
  mark(g, 'nut', b.userData.nut, 0, 0.007, 0);
  g.userData.set = (t) => {
    ledger.position.z = off + 0.2 * (1 - seg(t, 0, 0.45));
    for (const [u, d] of [[a, -0.42], [b, 0]]) {
      const open = 1 - seg(t, 0.46 + d, 0.68 + d);
      u.userData.hinge.rotation.z = open * 1.9;
      u.userData.bp.rotation.z = -open * 1.15;
      const spin = seg(t, 0.7 + d, 1 + d);
      u.userData.nut.rotation.y = spin * 14;
      u.userData.nut.position.y = 0.03 - spin * 0.006;
    }
  };
  return g;
}

/* ---------- Uni-Lock, after SSF's product picture ---------- */
function unilock(mats) {
  const g = new T.Group();
  g.add(standard(mats));
  const r = R + 0.0045;
  g.add(lathe([[R, -0.036], [r, -0.036], [r, 0.036], [R, 0.036]], mats.forged));
  for (const y of [-0.034, 0.034]) g.add(lathe([[r - 0.001, y - 0.003], [r + 0.002, y - 0.002], [r + 0.002, y + 0.002], [r - 0.001, y + 0.003]], mats.steel));
  const pin = (x, y, z, h = 0.016) => {
    const p = new T.Mesh(new T.CylinderGeometry(0.0065, 0.0065, h, 20), mats.steel);
    p.position.set(x, y, z);
    p.castShadow = true;
    return p;
  };
  const arms = [];
  for (const a of [0, Math.PI]) {
    const pivot = new T.Group();
    pivot.rotation.y = a;
    /* a lug on the collar for the latch to close on */
    const lug = extrude([[0.02, -0.026], [0.046, -0.026], [0.046, -0.006], [0.02, -0.002]], 0.012, mats.forged);
    lug.rotation.y = -Math.PI / 2;
    lug.position.z = 0.004;
    pivot.add(lug);
    const slide = new T.Group();
    const cuff = lathe([[R - 0.002, 0.075], [R - 0.002, 0], [R + 0.0045, 0], [R + 0.0045, 0.075], [R, 0.075]], mats.forged);
    cuff.rotation.z = -Math.PI / 2;
    cuff.position.x = r - 0.001;
    slide.add(cuff, arm(0.034, 0.67, mats.zinc));
    /* the bracket on top */
    const plate = new T.Mesh(new T.BoxGeometry(0.036, 0.006, 0.03), mats.steel);
    plate.position.set(0.058, R + 0.007, 0);
    const horn = extrude([[0.036, 0.03], [0.046, 0.03], [0.047, 0.052], [0.066, 0.05], [0.07, 0.03], [0.077, 0.03], [0.076, 0.056], [0.068, 0.062], [0.04, 0.064], [0.035, 0.056]], 0.008, mats.steel);
    plate.castShadow = horn.castShadow = true;
    slide.add(plate, horn);
    /* the latch: a flat hook on a pin that swings across the front of the collar */
    const hub = new T.Group();
    hub.position.set(0.062, -0.017, R + 0.009);
    const hook = new T.Shape([[0.012, -0.012], [0.012, 0.012], [-0.058, 0.008], [-0.07, 0.014], [-0.082, 0.004], [-0.08, -0.024], [-0.07, -0.026], [-0.068, -0.008], [-0.052, -0.008]].map((p) => new T.Vector2(...p)));
    const flat = extrude(hook, 0.007, mats.steel);
    flat.rotation.x = -Math.PI / 2;
    hub.add(flat, pin(0, 0.004, 0));
    const ear = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.012, 24), mats.forged);
    ear.position.set(0.062, -0.028, R + 0.007);
    ear.castShadow = true;
    slide.add(hub, ear);
    pivot.add(slide);
    g.add(pivot);
    arms.push({ slide, hub });
  }
  mark(g, 'upright', g, 0.016, 0.2, 0.018);
  mark(g, 'collar', g, 0.004, 0.024, r);
  mark(g, 'cuff', arms[1].slide, 0.095, 0.016, -0.024);
  mark(g, 'latch', arms[0].hub, -0.03, 0.004, 0.004);
  g.userData.set = (t) => {
    arms.forEach(({ slide, hub }, i) => {
      const d = i * 0.08;
      slide.position.x = 0.15 * (1 - seg(t, d, 0.55 + d));
      hub.rotation.y = -1.25 * (1 - seg(t, 0.62 + d, 0.9 + d));
    });
  };
  return g;
}

export function makeJoints(mats) {
  const root = new T.Group();
  const all = { ringlock: ringlock(mats), cuplock: cuplock(mats), kwikstage: kwikstage(mats), coupler: coupler(mats), unilock: unilock(mats) };
  for (const k in all) {
    all[k].visible = false;
    all[k].userData.set(1);
    root.add(all[k]);
  }
  root.userData = {
    show(k) {
      for (const n in all) all[n].visible = n === k;
      root.userData.kind = k;
    },
    lock(t) {
      all[root.userData.kind]?.userData.set(t);
    },
    marks: () => all[root.userData.kind].userData.marks,
  };
  root.userData.show('ringlock');
  return root;
}
