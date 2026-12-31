/**
 * Product viewer: one model at a time, assembled or exploded, with its parts
 * named. The scaffold systems are here; every other product is in models.js.
 *
 * A scaffold system has two views, a single connection and a full scaffold.
 * The detailed connection stands at its true size at one joint of the full
 * scaffold. Going from one view to the other is a single camera move into that
 * joint and back, and the scaffold dissolves into the detail on the way.
 */
import { createStudio } from './studio.js';
import { Kit, makeMaterials, plan } from './kit.js';
import { makeJoints } from './joints.js';
import { MODELS } from './models.js';

const JOINT = { ringlock: ['upright', 'rosette', 'wedge', 'head'], cuplock: ['upright', 'topcup', 'lowcup', 'blade'], kwikstage: ['upright', 'bracket', 'wedge', 'end'], coupler: ['upright', 'cap', 'nut', 'ledger'], unilock: ['upright', 'collar', 'latch', 'cuff'] };
/* Points on the full scaffold: where the part is, and where it moves to when exploded. */
const WHOLE = {
  rail: [[3.6, 5.28, 1.1], [0, 1.28, 2.2]],
  plank: [[3.6, 4.36, 0.4], [0, 1.53, 0.45]],
  brace: [[1.2, 1.34, 1.14], [0, 0.7, 3]],
  upright: [[4.8, 3.6, 1.1], [0.29, 0.49, 0.9]],
  ledger: [[3.6, 2.28, 1.1], [0, 0.74, 1.6]],
  jack: [[4.8, 0.14, 1.1], [0, 0, 0]],
};

const SPREAD = 0.62; // how far the full scaffold opens
const NODE = { x: 0, y: 2.28, z: 0.55 }; // the joint to zoom into: middle upright, first deck, outer face
const CLOSE = { ringlock: 0.3, cuplock: 0.3, kwikstage: 0.33, coupler: 0.27, unilock: 0.29 }; // radius of the close view
const ZOOM_TIME = 2000;

const ramp = (t, a, b) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export function mountViewer(box, { reduced = false, model = 'ringlock' } = {}) {
  const canvas = box.querySelector('canvas');
  const layer = box.querySelector('[data-labels]');
  const names = JSON.parse(layer.dataset.labels);
  const st = createStudio(canvas, { reduced });
  const { T, scene, renderer, camera } = st;
  const mats = makeMaterials();
  const joints = makeJoints(mats);
  joints.position.set(NODE.x, NODE.y, NODE.z);
  const whole = new T.Group();
  scene.add(joints, whole);

  let system = 'ringlock'; // the scaffold system on show, or the last one
  let prop = null; // any other product on show: { def, kit, points, near, far, size }
  let zoom = 1; // 0 = full scaffold, 1 = connection
  let open = 0; // 0 = assembled, 1 = exploded
  const want = { zoom: 1, open: 0 }; // where the two are heading
  let alive = true;

  /* one scaffold per system, made the first time it is needed */
  const kits = {};
  function raise() {
    if (!kits[system]) {
      const kit = (kits[system] = new Kit(mats));
      plan(kit, { type: 'facade', system, length: 4.8, height: 4 }, { fly: 0 });
      whole.add(kit.build());
    }
    for (const k in kits) kits[k].group.visible = k === system;
  }

  /* the other products, each made the first time it is chosen */
  const props = {};
  function make(id) {
    const def = MODELS[id];
    const kit = new Kit(def.mats ? def.mats(mats) : mats);
    def.build(kit);
    const points = kit.outline();
    let size = 0;
    for (let i = 0; i < points.length; i += 6) for (const o of [0, def.spread ?? 1]) size = Math.max(size, Math.hypot(points[i] + points[i + 3] * o, (points[i + 1] + points[i + 4] * o) * 0.8, points[i + 2] + points[i + 5] * o));
    scene.add(kit.build());
    return (props[id] = { def, kit, points, size });
  }
  /** Frame a product, assembled and exploded, for the shape of the window. */
  function frame() {
    if (!prop) return;
    const { def, points } = prop;
    const slim = camera.aspect < 1.15;
    for (const [k, o] of [['shut', 0], ['wide', def.spread ?? 1]]) prop[k] = st.fit(points, o, def.az, def.el, slim ? 0.9 : 0.72, slim ? 0.7 : 0.9);
  }

  /* ---------- drawing ---------- */
  const film = new T.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: T.SRGBColorSpace, internalFormat: 'RGBA8', generateMipmaps: false });
  film.isXRRenderTarget = true; // three.js then gives it the same tones as the screen, so the dissolve has no jump
  const mix = new T.ShaderMaterial({
    uniforms: { film: { value: film.texture }, rest: { value: 1 } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D film; uniform float rest; varying vec2 at; void main() { gl_FragColor = texture2D(film, at) * rest; }',
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ConstantAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ConstantAlphaFactor,
  });
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), mix);
  sheet.frustumCulled = false;
  const table = new T.Scene().add(sheet);
  const px = new T.Vector2();

  /** Show the product, or one of the two views of a system, and light it for its size. */
  function stage(joint) {
    for (const p of Object.values(props)) p.kit.group.visible = p === prop;
    joints.visible = !prop && joint;
    whole.visible = !prop && !joint;
    st.ground.visible = prop ? prop.def.floor !== false : !joint;
    if (prop) st.light(prop.size * 1.15);
    else if (joint) st.light(0.5, NODE.y, NODE.z);
    else st.light(5.4);
  }
  /** Draw one of them off screen. */
  function shoot(joint) {
    renderer.getDrawingBufferSize(px);
    if (film.width !== px.x || film.height !== px.y) film.setSize(px.x, px.y);
    stage(joint);
    renderer.setRenderTarget(film);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
  }
  /** Lay the off-screen picture over the screen: k = 0 shows only it, 1 only what is below. */
  function dissolve(k) {
    mix.uniforms.rest.value = 1 - k;
    mix.blendAlpha = k;
    renderer.autoClear = false;
    renderer.render(table, camera);
    renderer.autoClear = true;
  }
  let now = model;
  let swap = 1; // 0 to 1 while one product gives way to the next
  st.draw(() => {
    const k = prop ? 1 : ramp(zoom, 0.62, 0.96); // late enough for the cut ends of the detail to be out of frame
    const mid = k > 0 && k < 1;
    if (mid) shoot(false);
    stage(k > 0);
    renderer.render(scene, camera);
    if (mid) dissolve(k);
    else if (swap < 1) dissolve(swap);
  });

  /* ---------- labels: a word at the edge of the frame and a thin line to the part ---------- */
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  layer.replaceChildren(svg);
  let tags = [];
  const v = new T.Vector3();
  const wholeOpen = () => open * (1 - ramp(zoom, 0, 0.42)); // on the way in, the scaffold closes first...
  const jointOpen = () => open * ramp(zoom, 0.8, 1); // ...and the connection opens on arrival
  const spot = (key, joint, def) => {
    if (def) {
      const [p, e] = def.marks[key];
      const o = open * (def.spread ?? 1);
      return v.set(p[0] + e[0] * o, p[1] + e[1] * o, p[2] + e[2] * o);
    }
    if (joint) return joints.userData.marks()[key].getWorldPosition(v);
    const [p, e] = WHOLE[key];
    const o = wholeOpen() * SPREAD;
    return v.set(p[0] + e[0] * o - 2.4, p[1] + e[1] * o, p[2] + e[2] * o - 0.55);
  };
  const unlabel = () => {
    tags.forEach((t) => (t.el.remove(), t.g.remove()));
    tags = [];
  };
  function label() {
    unlabel();
    /* lay the labels out for the pose the model is moving to: nearest side, top to bottom */
    const was = [zoom, open];
    [zoom, open] = [want.zoom, want.open];
    apply();
    const joint = zoom === 1;
    const def = prop?.def;
    const keys = def ? Object.keys(def.marks) : joint ? JOINT[system] : Object.keys(WHOLE);
    scene.updateMatrixWorld(true);
    const all = keys.map((key) => ({ key, p: st.at(spot(key, joint, def), true) })).sort((a, b) => a.p[0] - b.p[0]);
    [zoom, open] = was;
    apply();
    const half = Math.ceil(all.length / 2);
    tags = [all.slice(0, half), all.slice(half)].flatMap((list, side) =>
      list.sort((a, b) => a.p[1] - b.p[1]).map(({ key }, i) => {
        const el = document.createElement('span');
        el.textContent = names[key];
        el.className = side ? 'right' : 'left';
        el.style.top = `${((i + 0.5) / list.length) * (list.length > 2 ? 82 : 74) + (list.length > 2 ? 6 : 9)}%`;
        layer.append(el);
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = '<path/><circle r="3"/>';
        svg.append(g);
        return { key, joint, def, side, el, g };
      })
    );
  }
  st.after(() => {
    const W = layer.clientWidth;
    for (const t of tags) {
      const [x, y] = st.at(spot(t.key, t.joint, t.def));
      const ly = t.el.offsetTop; // the label is centred on its top edge
      const lx = t.side ? t.el.offsetLeft - 8 : t.el.offsetLeft + t.el.offsetWidth + 8;
      const elbow = t.side ? Math.max(lx - 22, Math.min(x, W)) : Math.min(lx + 22, Math.max(x, 0));
      t.g.firstChild.setAttribute('d', `M${lx} ${ly}H${elbow.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`);
      t.g.lastChild.setAttribute('cx', x.toFixed(1));
      t.g.lastChild.setAttribute('cy', y.toFixed(1));
    }
  });

  /* ---------- movement ---------- */
  /** Put the models and the camera where zoom and open say, plus an optional turn. */
  function apply(az, el) {
    if (prop) {
      const [a, b] = [prop.shut, prop.wide];
      prop.kit.u.uExp.value = open * (prop.def.spread ?? 1);
      const mid = (k) => a[k] + (b[k] - a[k]) * open;
      return st.ride({ r: mid('r'), x: mid('x'), y: mid('y'), z: mid('z') }, az, el);
    }
    const w = wholeOpen();
    const j = jointOpen();
    if (kits[system]) kits[system].u.uExp.value = w * SPREAD;
    joints.userData.lock(1 - j);
    const far = { r: 3.4 + w * 0.7, x: 0, y: 2.75 + w * 0.35, z: w * 0.5 };
    const near = { r: CLOSE[system] + j * 0.06, x: NODE.x, y: NODE.y + (system === 'kwikstage' ? -0.04 : 0.02 + j * 0.02), z: NODE.z };
    const r = far.r * (near.r / far.r) ** zoom; // each moment enlarges by the same factor, so the zoom feels even
    const s = ((1 - zoom) * r) / far.r; // and the joint slides straight to the middle of the frame
    st.ride({ r, x: near.x + (far.x - near.x) * s, y: near.y + (far.y - near.y) * s, z: near.z + (far.z - near.z) * s }, az, el);
  }
  const front = () => (prop ? { az: prop.def.az, el: prop.def.el } : want.zoom ? { az: system === 'coupler' ? 38 : 26, el: 24 } : { az: 26, el: 16 });
  const reins = () => (prop ? st.limit(prop.def.floor === false ? -10 : 2, 70) : want.zoom ? st.limit(-10, 75) : st.limit(2, 60));

  function fly(to) {
    const from = zoom;
    want.zoom = to;
    raise();
    layer.classList.add('off');
    const f = front();
    const az = ((((f.az - st.goal.az + 180) % 360) + 360) % 360) - 180; // the short way round
    const el = f.el - st.goal.el;
    let done = 0;
    let named = false;
    st.animate('zoom', ZOOM_TIME * Math.max(0.4, Math.abs(to - from)), (k) => {
      zoom = k === 1 ? to : from + (to - from) * k;
      apply(az * (k - done), el * (k - done));
      done = k;
      if (!named && k > 0.9) {
        named = true;
        label();
        layer.classList.remove('off');
      }
      if (k === 1) reins();
    });
  }

  if (JOINT[model]) system = model;
  else prop = make(model);
  joints.userData.show(system);
  frame();
  apply();
  Object.assign(st.goal, front());
  reins();
  label();
  st.settle();

  /* get the full scaffold ready while the visitor reads, so the first zoom starts without a pause */
  const ready = async () => {
    if (!alive) return;
    if (!prop) raise();
    await renderer.compileAsync(scene, camera);
    if (!alive) return;
    renderer.compile(table, camera);
    shoot(false);
    st.invalidate();
  };
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 400);
  if (!reduced) idle(() => ready().catch(() => {}));

  /** Change to another product. The last picture dissolves into the new one. */
  function change(id) {
    if (!reduced) {
      stage(zoom > 0.8);
      shoot(zoom > 0.8);
      swap = 0;
    }
    const other = !JOINT[id];
    prop = other ? props[id] || make(id) : null;
    if (!other) {
      system = id;
      joints.userData.show(id);
    }
    st.stop('zoom');
    zoom = want.zoom;
    if (!other && zoom < 1) raise();
    frame();
    apply();
    Object.assign(st.goal, front());
    st.settle();
    reins();
    label();
    layer.classList.remove('off');
    if (!reduced) st.animate('swap', 420, (k) => (swap = k));
    st.invalidate();
  }
  st.resized(() => {
    if (!prop) return;
    frame();
    apply();
  });

  return {
    /** Does this model have a second view, the full scaffold? */
    twoViews: (id) => !!JOINT[id],
    set(next) {
      const flying = zoom !== want.zoom;
      if (next.model && next.model !== now) change(next.model);
      if (next.model) now = next.model;
      if ('open' in next && +next.open !== want.open) {
        const from = open;
        want.open = +next.open;
        if (!flying) label();
        st.animate('open', prop ? 1100 : want.zoom ? 1500 : 900, (k) => {
          open = from + (want.open - from) * k;
          apply();
        });
      }
      if (next.view) {
        const to = next.view === 'joint' ? 1 : 0;
        if (to !== want.zoom && !prop) fly(to);
        else if (prop) zoom = want.zoom = to; // kept for the next scaffold system
      }
    },
    studio: st,
    destroy() {
      alive = false;
      for (const k of [...Object.values(kits), ...Object.values(props).map((p) => p.kit)]) k.clear();
      film.dispose();
      mix.dispose();
      st.destroy();
    },
  };
}
