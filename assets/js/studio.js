/**
 * A small product studio: neutral light, clear background and a camera the
 * visitor turns by dragging or with the arrow keys. It draws only when
 * something changes, so an idle page costs nothing.
 */
import * as T from './vendor/three.module.min.js';

const RAD = Math.PI / 180;

/** Soft boxes in a grey room, seen only as reflections in the steel. */
function room() {
  const s = new T.Scene();
  const box = (w, h, d, x, y, z, v) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ side: T.DoubleSide }));
    m.material.color.setScalar(v);
    m.position.set(x, y, z);
    s.add(m);
  };
  box(20, 12, 20, 0, 0, 0, 0.34);
  box(20, 0.1, 20, 0, -5.6, 0, 0.1);
  box(8, 0.1, 7, -1, 5.6, 1, 9);
  box(0.1, 6, 4, -9.4, 1.5, 3, 6);
  box(0.1, 9, 1.6, 9.4, 0.5, 1, 5);
  box(0.1, 9, 3, 9.4, 0, 5, 0.02);
  box(0.1, 9, 2.4, -9.4, 0, -3, 0.02);
  box(2.2, 7, 0.1, -4, 1, 9.4, 4);
  box(3.4, 10, 0.1, 0.4, 0, 9.4, 0.03);
  box(1.6, 8, 0.1, 5.5, 1, 9.4, 2.4);
  box(7, 9, 0.1, 1, 0, -9.4, 0.05);
  return s;
}

export function createStudio(canvas, { reduced = false, fov = 28, floor = true } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(room(), 0.02);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.95;
  pm.dispose();

  const sun = new T.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  const ground = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: 0x1a2530, opacity: 0.2 }));
  ground.receiveShadow = true;
  ground.visible = floor;
  scene.add(ground);

  const camera = new T.PerspectiveCamera(fov, 1, 0.02, 400);
  const goal = { az: 32, el: 14, r: 1, x: 0, y: 0, z: 0 };
  const now = { ...goal };
  let limits = [-4, 70];
  let raf = 0;
  let alive = true;
  let shown = true;
  let dirty = false;
  const after = new Set();
  let resized = () => {};
  const steps = new Map(); // running animations by name: each returns true while it still has work to do
  let paint = () => renderer.render(scene, camera);
  let prev = 0;

  function size() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 600 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resized();
    invalidate();
  }

  /** Distance at which a sphere of this radius fills the frame. */
  const reach = (r) => {
    const v = Math.tan((camera.fov * RAD) / 2);
    return r / Math.sin(Math.atan(v * Math.min(1, camera.aspect)));
  };

  function place(p) {
    const d = reach(p.r);
    const a = p.az * RAD;
    const e = p.el * RAD;
    camera.position.set(p.x + Math.sin(a) * Math.cos(e) * d, p.y + Math.sin(e) * d, p.z + Math.cos(a) * Math.cos(e) * d);
    camera.lookAt(p.x, p.y, p.z);
    camera.updateMatrixWorld();
  }

  function frame(t) {
    raf = 0;
    if (!alive || !shown) return;
    dirty = false;
    let busy = false;
    for (const [name, s] of [...steps]) {
      if (s(t)) busy = true;
      else if (steps.get(name) === s) steps.delete(name);
    }
    const ease = reduced ? 1 : 1 - Math.exp(-Math.min(100, t - prev) / 95); // the same speed at 60 or 120 frames a second
    prev = t;
    for (const k in goal) {
      const d = goal[k] - now[k];
      if (Math.abs(d) > 0.0004) {
        now[k] += d * ease;
        busy = true;
      } else now[k] = goal[k];
    }
    place(now);
    paint();
    after.forEach((f) => f());
    if (busy || dirty) invalidate();
  }
  function invalidate() {
    dirty = true;
    if (!raf && alive && shown) raf = requestAnimationFrame(frame);
  }

  /** Light and floor sized to the thing on show. */
  function light(r, y = 0, z = 0) {
    sun.position.set(-r * 1.6, y + r * 3.4, z + r * 2.2);
    sun.target.position.set(0, y, z);
    const c = sun.shadow.camera;
    c.left = c.bottom = -r * 1.5;
    c.right = c.top = r * 1.5;
    c.near = r * 0.4;
    c.far = r * 8;
    c.updateProjectionMatrix();
    sun.shadow.normalBias = r * 0.0016;
    sun.shadow.bias = -0.0002;
    ground.scale.setScalar(r * 14);
  }

  const off = new AbortController();
  const on = (el, type, fn, o = {}) => el.addEventListener(type, fn, { signal: off.signal, ...o });
  let last = null;
  on(canvas, 'pointerdown', (e) => {
    if (e.button) return;
    last = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas, 'pointermove', (e) => {
    if (!last) return;
    turn(-(e.clientX - last[0]) * 0.42, e.pointerType === 'touch' ? 0 : (e.clientY - last[1]) * 0.3);
    last = [e.clientX, e.clientY];
  });
  for (const t of ['pointerup', 'pointercancel']) on(canvas, t, () => (last = null));
  on(canvas, 'keydown', (e) => {
    const d = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (!d) return;
    e.preventDefault();
    turn(...d);
  });
  function turn(az, el) {
    goal.az += az;
    goal.el = Math.min(limits[1], Math.max(limits[0], goal.el + el));
    invalidate();
  }

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    if (shown) invalidate();
  });
  io.observe(canvas);
  size();

  const P = new T.Vector3();
  return {
    T, scene, camera, renderer, ground, goal, invalidate, light,
    limit: (a, b) => (limits = [a, b]),
    after: (f) => after.add(f),
    resized: (f) => (resized = f),
    /**
     * Camera place and size that show every point from one side, leaving the
     * given share of the frame. Points are [x, y, z, move x, move y, move z].
     */
    fit(points, open, az, el, wide, high) {
      const [sa, ca, se, ce] = [Math.sin(az * RAD), Math.cos(az * RAD), Math.sin(el * RAD), Math.cos(el * RAD)];
      const v = Math.tan((camera.fov * RAD) / 2);
      const [mx, my] = [v * camera.aspect * wide, v * high];
      const lim = [-1e9, 1e9, -1e9, 1e9, -1e9, 1e9];
      for (let i = 0; i < points.length; i += 6) {
        const x = points[i] + points[i + 3] * open;
        const y = points[i + 1] + points[i + 4] * open;
        const z = points[i + 2] + points[i + 5] * open;
        const h = x * ca - z * sa; // right, up and towards the camera
        const u = y * ce - (x * sa + z * ca) * se;
        const d = y * se + (x * sa + z * ca) * ce;
        lim[0] = Math.max(lim[0], h + mx * d);
        lim[1] = Math.min(lim[1], h - mx * d);
        lim[2] = Math.max(lim[2], u + my * d);
        lim[3] = Math.min(lim[3], u - my * d);
        lim[4] = Math.max(lim[4], d);
        lim[5] = Math.min(lim[5], d);
      }
      const far = Math.max((lim[0] - lim[1]) / (2 * mx), (lim[2] - lim[3]) / (2 * my));
      const [h, u, d] = [(lim[0] + lim[1]) / 2, (lim[2] + lim[3]) / 2, (lim[4] + lim[5]) / 2];
      return { r: ((far - d) * 1) / reach(1), x: h * ca - u * sa * se + d * sa * ce, y: u * ce + d * se, z: -h * sa - u * ca * se + d * ca * ce };
    },
    /** Replace the plain render with something else, such as a dissolve. */
    draw: (f) => (paint = f),
    /** Move the camera at once: a place and size to go to, and a turn on top of the visitor's own. */
    ride(to, az = 0, el = 0) {
      Object.assign(goal, to);
      Object.assign(now, to);
      goal.az += az;
      now.az += az;
      goal.el += el;
      now.el += el;
      invalidate();
    },
    /** Jump the camera to where it is heading, with no movement in between. */
    settle() {
      Object.assign(now, goal);
      invalidate();
    },
    /** Run f with an eased 0 to 1 over some milliseconds. A new one replaces a running one of the same name. */
    animate(name, ms, f) {
      if (reduced) {
        f(1);
        return invalidate();
      }
      let t0 = 0;
      let n = 0;
      const s = (t) => {
        if (n++ < 2) t0 = t; // start counting once the first frame is out, so a slow one is not skipped
        const k = Math.min(1, (t - t0) / ms);
        f(k * k * (3 - 2 * k));
        return k < 1;
      };
      steps.set(name, s);
      invalidate();
    },
    stop: (name) => steps.delete(name),
    /** A point in the scene as pixels in the canvas, optionally from where the camera is heading. */
    at(v, ahead = false) {
      if (ahead) place(goal);
      P.copy(v).project(camera);
      if (ahead) place(now);
      return [((P.x + 1) / 2) * canvas.clientWidth, ((1 - P.y) / 2) * canvas.clientHeight];
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      off.abort();
      ro.disconnect();
      io.disconnect();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
