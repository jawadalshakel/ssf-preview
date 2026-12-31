/* Preview only: moves between the exported WordPress pages without a server. */
import { boot } from './assets/js/site.js';

const real = window.fetch.bind(window);
window.fetch = (url, o) => (url === 'preview' ? Promise.resolve(new Response('{}')) : real(url, o));

let pages = null;
let now = 'home';
let stop = boot();
const load = async () => (pages ??= await (await real('pages.json')).json());

async function show(id, at) {
  const page = (await load()).find((p) => p.id === id);
  if (!page) return;
  stop();
  now = id;
  const root = document.documentElement;
  root.lang = page.lang;
  root.dir = page.lang === 'ar' ? 'rtl' : 'ltr';
  document.body.className = page.cls;
  document.body.innerHTML = page.html;
  scrollTo({ top: 0, behavior: 'instant' });
  stop = boot();
  const el = at && document.getElementById(at);
  if (el) el.scrollIntoView({ behavior: 'instant' });
}

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('[data-go]');
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (a.dataset.go === now && !a.dataset.at) return scrollTo({ top: 0 });
  history.replaceState(null, '', '#' + a.dataset.go);
  show(a.dataset.go, a.dataset.at);
});
const follow = async () => {
  const id = location.hash.slice(1);
  if (id && id !== now && (await load()).some((p) => p.id === id)) show(id);
};
addEventListener('hashchange', follow);
follow();
