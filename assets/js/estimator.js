/** The scaffold estimator: a drawing to scale of the size the visitor enters. */
import { createStudio } from './studio.js';
import { Kit, makeMaterials, plan } from './kit.js';

export { plan };

export function mountEstimator(box, { reduced = false } = {}) {
  const canvas = box.querySelector('canvas');
  const dims = { w: box.querySelector('[data-dim="w"]'), h: box.querySelector('[data-dim="h"]'), d: box.querySelector('[data-dim="d"]') };
  const st = createStudio(canvas, { reduced, fov: 26 });
  const { T, scene, goal } = st;
  const kit = new Kit(makeMaterials());
  const line = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x5a606b }));
  scene.add(kit.group, line);
  st.limit(3, 60);
  Object.assign(goal, { az: 28, el: 14 });
  let size = null;
  let first = true;
  const v = new T.Vector3();

  st.after(() => {
    if (!size) return;
    const g = 0.75;
    const at = { w: [0, 0, size.d / 2 + g], h: [-size.w / 2 - g, size.top / 2, size.d / 2], d: [size.w / 2 + g, 0, 0] };
    for (const k in at) {
      const [x, y] = st.at(v.set(...at[k]));
      dims[k].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    }
  });

  return {
    draw(o) {
      const r = plan(kit, o, { fly: 0 });
      kit.build();
      const top = r.top + 0.28;
      size = { ...r.size, top };
      const { w, d } = r.size;
      const g = 0.75;
      const e = 0.18;
      const seg = [
        [-w / 2, 0.01, d / 2 + g], [w / 2, 0.01, d / 2 + g], [-w / 2, 0.01, d / 2 + g - e], [-w / 2, 0.01, d / 2 + g + e], [w / 2, 0.01, d / 2 + g - e], [w / 2, 0.01, d / 2 + g + e],
        [-w / 2 - g, 0, d / 2], [-w / 2 - g, top, d / 2], [-w / 2 - g - e, 0, d / 2], [-w / 2 - g + e, 0, d / 2], [-w / 2 - g - e, top, d / 2], [-w / 2 - g + e, top, d / 2],
        [w / 2 + g, 0.01, -d / 2], [w / 2 + g, 0.01, d / 2], [w / 2 + g - e, 0.01, -d / 2], [w / 2 + g + e, 0.01, -d / 2], [w / 2 + g - e, 0.01, d / 2], [w / 2 + g + e, 0.01, d / 2],
      ];
      line.geometry.dispose();
      line.geometry = new T.BufferGeometry().setFromPoints(seg.map((p) => new T.Vector3(...p)));
      const R = Math.hypot(w + 3.4, top + 1.2, d + 2.4) / 2;
      Object.assign(goal, { r: R * 0.8, y: (top + 0.6) / 2, x: 0.25 });
      st.light(R * 1.15);
      if (first) st.settle();
      first = false;
      st.invalidate();
      return r;
    },
    destroy: () => (kit.clear(), st.destroy()),
  };
}
