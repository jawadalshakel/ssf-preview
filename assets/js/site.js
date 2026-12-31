/**
 * Page behaviour. Every text, product and form works without this file. The
 * 3D files are fetched only when a viewer is about to come on screen.
 */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function boot() {
  const off = new AbortController();
  const { signal } = off;
  const on = (el, type, fn, o = {}) => el?.addEventListener(type, fn, { signal, ...o });
  const rtl = document.documentElement.dir === 'rtl';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cleanup = [];
  const near = (el, fn) => {
    const io = new IntersectionObserver((list) => {
      if (list.some((e) => e.isIntersecting)) {
        io.disconnect();
        fn();
      }
    }, { rootMargin: '500px 0px' });
    io.observe(el);
    cleanup.push(() => io.disconnect());
  };
  /** 3D is optional: a file that does not load or a device without WebGL keeps the still picture. */
  const load3d = async (box, file, start) => {
    try {
      const mod = await import(file);
      if (signal.aborted) return;
      const made = start(mod);
      box.classList.add('live');
      cleanup.push(() => made.destroy());
    } catch (e) {
      box.classList.add('flat');
      console.info('3D is not available here, showing a still picture instead.', e.message);
    }
  };

  /* ---------- menu ---------- */
  const burger = $('.burger');
  const menu = (open) => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.textContent = open ? burger.dataset.close : burger.dataset.open;
  };
  on(burger, 'click', () => menu(!document.body.classList.contains('menu-open')));
  const drop = $('[aria-controls="menu-products"]');
  const dropped = (v) => drop?.setAttribute('aria-expanded', v);
  on(drop, 'click', () => dropped(drop.getAttribute('aria-expanded') !== 'true'));
  on($('#nav'), 'click', (e) => {
    if (!e.target.closest('a')) return;
    menu(false);
    dropped(false);
  });
  on(document, 'click', (e) => !e.target.closest('.menu') && dropped(false));
  on(document, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (drop?.getAttribute('aria-expanded') === 'true') {
      dropped(false);
      drop.focus();
    } else if (document.body.classList.contains('menu-open')) {
      menu(false);
      burger.focus();
    }
  });

  /* ---------- product viewer ---------- */
  const viewer = $('[data-viewer]');
  if (viewer) {
    let model = null;
    const tabs = $$('[role="tab"]', viewer);
    const groups = $$('[data-group]', viewer);
    const state = { model: tabs[0].dataset.product, view: 'joint', open: 0 };
    const views = $('[data-switch="view"]', viewer);
    const tools = () => (views.hidden = !model?.twoViews(state.model));
    const pick = (tab, focus) => {
      for (const g of groups) g.setAttribute('aria-pressed', g.dataset.group === tab.dataset.in);
      for (const t of tabs) {
        const me = t === tab;
        t.hidden = t.dataset.in !== tab.dataset.in;
        t.setAttribute('aria-selected', me);
        t.tabIndex = me ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !me;
      }
      if (focus) tab.focus();
      state.model = tab.dataset.product;
      for (const s of $$('[data-still]', viewer)) s.hidden = s.dataset.still !== state.model;
      model?.set({ model: state.model });
      tools();
    };
    for (const g of groups) on(g, 'click', () => pick(tabs.find((t) => t.dataset.in === g.dataset.group)));
    for (const t of tabs) {
      on(t, 'click', () => pick(t));
      on(t, 'keydown', (e) => {
        const d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const row = tabs.filter((x) => !x.hidden);
        pick(row[(row.indexOf(t) + d + row.length) % row.length], true);
      });
    }
    for (const group of $$('[data-switch]', viewer)) {
      on(group, 'click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        for (const x of $$('button', group)) x.setAttribute('aria-pressed', x === b);
        const key = group.dataset.switch;
        state[key] = key === 'open' ? +b.value : b.value;
        model?.set({ [key]: state[key] });
      });
    }
    for (const a of $$('[data-model]')) on(a, 'click', () => pick($('#tab-' + a.dataset.model)));
    near(viewer, () =>
      load3d(viewer, './viewer.js', (m) => {
        model = m.mountViewer($('.frame', viewer), { reduced, model: state.model });
        model.set(state);
        tools();
        $('[data-tools]', viewer).hidden = false;
        return model;
      })
    );
  }

  /* ---------- maps ---------- */
  for (const map of $$('[data-map]')) {
    const room = map.closest('.atlas, .map-box');
    const names = $$('.place', map).sort((a, b) => b.matches('.far') - a.matches('.far'));
    /** Put each name where it covers neither a point nor another name. One that fits nowhere shows when its city is chosen. */
    const lay = () => {
      const edge = room.getBoundingClientRect();
      const taken = $$('.spot', map).map((e) => e.getBoundingClientRect());
      for (const el of names) {
        el.classList.remove('tight');
        const fits = (rtl ? ['left', 'right', 'top', 'bottom'] : ['right', 'left', 'top', 'bottom']).some((side) => {
          el.dataset.side = side;
          const r = el.getBoundingClientRect();
          const hit = r.left < edge.left + 4 || r.right > edge.right - 4 || taken.some((t) => r.left < t.right + 1 && r.right > t.left - 1 && r.top < t.bottom + 1 && r.bottom > t.top - 1);
          if (!hit) taken.push(r);
          return !hit;
        });
        el.classList.toggle('tight', !fits);
      }
    };
    const ro = new ResizeObserver(lay);
    ro.observe(map);
    cleanup.push(() => ro.disconnect());
    document.fonts?.ready.then(() => !signal.aborted && lay());
  }

  /* ---------- projects: list and map ---------- */
  const atlas = $('[data-atlas]');
  if (atlas) {
    const rows = $$('[data-city]', atlas);
    const provinces = $$('.ksa path', atlas);
    const svg = $('.map svg', atlas);
    /** The province a point stands in, or the nearest one for a point on the coast. */
    const home = new Map();
    for (const s of $$('button.spot', atlas)) {
      const [x, y] = [(parseFloat(s.style.left) / 100) * svg.viewBox.baseVal.width, (parseFloat(s.style.top) / 100) * svg.viewBox.baseVal.height];
      for (let r = 0; r <= 24 && !home.has(s.dataset.spot); r += 4) {
        for (let a = 0; a < 8 && !home.has(s.dataset.spot); a++) {
          const at = new DOMPoint(x + Math.cos((a * Math.PI) / 4) * r, y + Math.sin((a * Math.PI) / 4) * r);
          const p = provinces.find((e) => e.isPointInFill(at));
          if (p) home.set(s.dataset.spot, p);
        }
      }
    }
    const light = (city) => {
      for (const el of $$('.spot, .place', atlas)) el.classList.toggle('on', !!city && (el.dataset.spot || el.dataset.for) === city);
      for (const p of provinces) p.classList.toggle('on', p === home.get(city));
    };
    let open = rows[0];
    const show = (row) => {
      open = row;
      for (const r of rows) {
        $('button', r).setAttribute('aria-expanded', r === row);
        $('.atlas-more', r).hidden = r !== row;
      }
      light(row?.dataset.city);
    };
    for (const r of rows) {
      on($('button', r), 'click', () => show(r === open ? null : r));
      on(r, 'pointerenter', (e) => e.pointerType === 'mouse' && light(r.dataset.city));
      on(r, 'pointerleave', (e) => e.pointerType === 'mouse' && light(open?.dataset.city));
    }
    for (const s of $$('button.spot', atlas)) {
      on(s, 'click', () => {
        /* the first project of that city, then the next one with each further click */
        const here = rows.filter((r) => r.dataset.city === s.dataset.spot);
        const next = here[(here.indexOf(open) + 1) % here.length];
        show(next);
        next.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      });
    }
    light(open?.dataset.city);
  }

  /* ---------- client logos: show the name if a picture cannot load ---------- */
  for (const img of $$('.logos img')) {
    on(img, 'error', () => {
      const name = document.createElement('bdi');
      name.textContent = img.alt;
      img.replaceWith(name);
    });
  }

  /* ---------- estimator ---------- */
  const form = $('[data-builder]');
  if (form) {
    let spec = '';
    let count = null;
    let drawing = null;
    const val = (n) => form.querySelector(`[name="${n}"]:checked`);
    const unit = $('.parts [data-part="metres"] dd').textContent.trim();
    const nf = (n) => String(Math.round(n * 10) / 10);
    const update = () => {
      const type = val('type').value;
      const get = (id) => +$('#b-' + id).value;
      $('[data-row="length"]').hidden = type === 'tower';
      $('[data-row="width"]').hidden = type !== 'birdcage';
      $('#b-height').max = type === 'tower' ? 10 : 20;
      const o = { type, system: val('system').value, length: get('length'), width: get('width'), height: get('height') };
      for (const k of ['length', 'width', 'height']) $(`[data-out="${k}"]`).textContent = `${nf(o[k])} ${unit}`;
      if (!count) return;
      const r = drawing ? drawing.draw(o) : count(null, o); // the count works without 3D too
      for (const row of $$('[data-part]')) {
        const n = r[row.dataset.part];
        row.hidden = !n;
        $('dd span', row).textContent = n;
      }
      $('[data-part="jacks"] dt').textContent = type === 'tower' ? form.dataset.castors : form.dataset.jacks;
      $('[data-ties]').hidden = r.top <= 4 * r.base;
      const size = [r.size.w, r.size.d, r.top].map(nf);
      ['w', 'd', 'h'].forEach((k, i) => ($(`[data-dim="${k}"]`).textContent = `${size[i]} ${unit}`));
      const by = size.join(' × ');
      spec = [
        `${val('type').nextElementSibling.textContent}, ${val('system').nextElementSibling.textContent}`,
        rtl ? `\u2066${by}\u2069 ${unit}` : `${by} ${unit}`,
        $('#b-load').selectedOptions[0].textContent,
        $$('[data-part]').filter((p) => !p.hidden).map((p) => `${$('dt', p).textContent}: ${$('dd', p).textContent.trim()}`).join('; '),
      ].join('\n');
    };
    on(form, 'input', update);
    update();
    const frame = $('.frame', form);
    load3d(frame, './estimator.js', (m) => {
      count = m.plan;
      update();
      drawing = m.mountEstimator(frame, { reduced });
      update();
      return drawing;
    });
    on(form, 'submit', (e) => {
      e.preventDefault();
      $('#q-build').value = spec;
      $('[data-spec]').textContent = spec.split('\n').slice(0, 3).join(', ');
      $('[data-attached]').hidden = false;
      $('#quote').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      $('#q-name').focus({ preventScroll: true });
    });
    on($('[data-detach]'), 'click', () => {
      $('#q-build').value = '';
      $('[data-attached]').hidden = true;
    });
  }

  /* ---------- quotation form ---------- */
  const ask = $('[data-ask]');
  if (ask) {
    ask.noValidate = true;
    const error = (el, text) => {
      const id = 'e-' + el.name;
      let p = $('#' + id);
      if (!text) {
        p?.remove();
        el.removeAttribute('aria-invalid');
        return false;
      }
      if (!p) {
        p = Object.assign(document.createElement('p'), { id, className: 'bad' });
        el.after(p);
      }
      p.textContent = text;
      el.setAttribute('aria-invalid', 'true');
      return true;
    };
    const check = (el) => {
      if (!el.value.trim()) return error(el, ask.dataset.required);
      if (el.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(el.value.trim())) return error(el, ask.dataset.email);
      return error(el, '');
    };
    const must = $$('[required]', ask);
    must.forEach((el) => on(el, 'input', () => el.getAttribute('aria-invalid') && check(el)));
    on(ask, 'submit', async (e) => {
      e.preventDefault();
      const bad = must.filter(check);
      if (bad.length) return bad[0].focus();
      const btn = $('[type="submit"]', ask);
      const out = $('[data-result]');
      btn.disabled = true;
      out.textContent = '';
      try {
        const r = await fetch(ask.dataset.ask, { method: 'POST', body: new FormData(ask) });
        if (!r.ok) throw new Error(r.status);
        out.textContent = out.dataset.ok;
        ask.reset();
        $('[data-attached]').hidden = true;
      } catch {
        out.textContent = out.dataset.bad;
      }
      btn.disabled = false;
    });
  }

  return () => {
    off.abort();
    cleanup.forEach((f) => f());
  };
}

if (!window.ssfManual) boot();
