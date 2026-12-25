import { es } from './es.js';
import { load, esc, link } from './api.js';
import { rings } from './rings.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

/* Language. English is in the HTML; Spanish is in es.js, keyed by data-t. */
const en = {};
$$('[data-t]').forEach(e => { en[e.dataset.t] = e.innerHTML; });
let lang = store.get('lang') || ((navigator.language || '').startsWith('es') ? 'es' : 'en');
const say = (key, english) => (lang === 'es' && es[key]) || english;
const TOPICS = {
  leadership: 'Leadership and management', satisfaction: 'Satisfaction and motivation at work', conflict: 'Conflict and burnout',
  personality: 'Personality and emotional intelligence', learning: 'Learning and education', health: 'Health and therapy',
  society: 'Society and culture', methods: 'Research methods' };
const topic = k => say('topic.' + k, TOPICS[k] || k);
const papers = n => `${n} ${n === 1 ? say('paper', 'paper') : say('papers', 'papers')}`;

const paper = (p, authors) => `<p class="t">${link(p.url, esc(p.title))}</p>${authors && p.authors ? `<p class="soft">${esc(p.authors)}</p>` : ''}<p class="soft">${esc(p.venue)}${authors ? '' : `, ${esc(p.year)}`}</p>`;
const views = {
  async home() {
    const [P, B, T] = await Promise.all(['publications', 'books', 'teaching'].map(load));
    rings($('.rings'), $('.cap'), P, { all: say('rings.all', 'Each line is a paper. Growth starts at the centre in {a} and reaches the edge in {b}.') });
    $$('[data-count]').forEach(e => { e.textContent = papers(P.filter(p => p.topic === e.dataset.count).length); });
    $('#latest').innerHTML = P.slice(0, 4).map(p => `<li>${paper(p)}</li>`).join('');
    $('#shelf').innerHTML = B.filter(b => b.cover).map(b => `<a href="books.html"><img src="${esc(b.cover)}" alt="${esc(b.title)}"></a>`).join('');
    $$('#shelf img').forEach(i => { const f = () => i.parentNode.style.setProperty('--w', i.naturalWidth / i.naturalHeight / .7); i.complete ? f() : i.addEventListener('load', f); });
    const now = T.filter(t => !t.to).map(t => esc(t.university.replace(/ \(.*\)$/, '')));
    $('#schools').textContent = '';
    $('#schools').innerHTML = `${say('teaches', 'Dr. Mehrad currently teaches at')} ${now.slice(0, -1).join(', ')} ${say('and', 'and')} ${now.at(-1)}.`;
  },
  async research() {
    const P = await load('publications');
    const S = this.S ??= { q: '', topic: TOPICS[location.hash.slice(1)] ? location.hash.slice(1) : '', year: 0 };
    const years = []; for (let y = Math.min(...P.map(p => p.year)); y <= Math.max(...P.map(p => p.year)); y++) years.push(y);
    $('#topic').innerHTML = `<option value="">${say('alltopics', 'All topics')}</option>` + Object.keys(TOPICS).map(k => `<option value="${k}">${esc(topic(k))}</option>`).join('');
    const draw = () => {
      const q = S.q.toLowerCase(), base = P.filter(p => (!S.topic || p.topic === S.topic) && (!q || `${p.title} ${p.authors} ${p.venue}`.toLowerCase().includes(q)));
      const L = base.filter(p => !S.year || p.year === S.year);
      $('#years').innerHTML = years.map(y => { const n = base.filter(p => p.year === y).length; return `<button type="button" data-y="${y}" aria-pressed="${S.year === y}" aria-label="${y}, ${papers(n)}"><i style="--n:${n}"></i><b><span class="c">${String(y).slice(0, 2)}</span>${String(y).slice(2)}</b></button>`; }).join('');
      $('#topic').value = S.topic; $('#q').value = S.q;
      $('#n').textContent = papers(L.length); $('#clear').hidden = !(S.q || S.topic || S.year);
      const by = [...new Set(L.map(p => p.year))];
      $('#list').innerHTML = by.map(y => `<section class="year"><h2>${esc(y)}</h2><ul>${L.filter(p => p.year === y).map(p => `<li>${paper(p, true)}</li>`).join('')}</ul></section>`).join('') || `<p>${say('none', 'No papers match. Try a shorter word or another topic.')}</p>`;
    };
    $('#years').onclick = e => { const b = e.target.closest('button'); if (!b) return; const y = +b.dataset.y; S.year = S.year === y ? 0 : y; draw(); $(`[data-y="${y}"]`).focus(); };
    $('#q').oninput = e => { S.q = e.target.value; draw(); };
    $('#topic').onchange = e => { S.topic = e.target.value; draw(); };
    $('#clear').onclick = () => { S.q = S.topic = ''; S.year = 0; draw(); $('#q').focus(); };
    draw();
  },
  async books() {
    const B = await load('books');
    for (const l of ['en', 'fa', 'ch']) $('#books-' + l).innerHTML = B.filter(b => (b.kind === 'chapter' ? 'ch' : b.language) === l).sort((a, c) => !a.cover - !c.cover).map(b => {
      const shop = /amazon/.test(b.url) ? 'Amazon' : /ketabrah/.test(b.url) ? 'Ketabrah' : '';
      return `<li class="book${b.cover ? '' : ' bare'}">${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : ''}<div><h3>${esc(b.title)}</h3>${b.subtitle ? `<p>${esc(b.subtitle)}</p>` : ''}<p class="soft">${esc(b.authors)}<br>${esc(b.publisher)}, ${esc(b.year)}</p>${b.url ? `<p>${link(b.url, shop ? `${say('buy', 'Buy on')} ${shop}` : b.kind === 'chapter' ? say('viewchapter', 'View the chapter') : say('viewbook', 'View the book'))}</p>` : ''}</div></li>`; }).join('');
  },
  async teaching() {
    const T = await load('teaching');
    const row = t => {
      const f = { online: say('online', 'online'), visiting: say('visiting', 'visiting professor') }[t.format], long = t.subjects.length > 8;
      const li = a => a.map(s => `<li>${esc(s)}</li>`).join('');
      return `<li class="course">${t.logo ? `<div class="logo"><img src="${esc(t.logo)}" alt="" loading="lazy"></div><div>` : '<div class="nologo">'}<h3>${link(t.url, esc(t.university))}</h3><p class="soft">${esc(say('country.' + t.country, t.country))}${f ? `, ${f}` : ''}<br>${t.to ? (t.to === t.from ? esc(t.from) : `${esc(t.from)}–${esc(t.to)}`) : `${say('since', 'Since')} ${esc(t.from)}`}</p></div><div><ul class="${t.subjects.length < 5 ? 'few' : ''}">${li(t.subjects.slice(0, long ? 8 : 99))}</ul>${long ? `<button type="button" class="link" data-id="${esc(t.id)}">${say('showall', 'Show all')} ${t.subjects.length}</button>` : ''}</div></li>`; };
    $('#now').innerHTML = T.filter(t => !t.to).map(row).join(''); $('#past').innerHTML = T.filter(t => t.to).map(row).join('');
    $$('.course .link').forEach(b => b.onclick = () => { const t = T.find(t => String(t.id) === b.dataset.id); b.previousElementSibling.innerHTML = t.subjects.map(s => `<li>${esc(s)}</li>`).join(''); b.remove(); });
    $('#sup').innerHTML = T.filter(t => t.supervision).map(t => `<li><span class="soft">${esc(t.supervision)}</span><span>${esc(t.university)}</span></li>`).join('');
  }
};

async function render() {
  root.lang = lang;
  $$('[data-t]').forEach(e => { e.innerHTML = say(e.dataset.t, en[e.dataset.t]); });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  const v = document.body.dataset.view;
  if (!views[v]) return;
  try { await views[v](); }
  catch (e) { console.error(e); $$('[data-live]').forEach(x => { x.innerHTML = `<p>${say('fail', 'This list could not be loaded. Reload the page to try again.')}</p>`; }); }
}
$$('.lang button').forEach(b => b.onclick = () => { lang = b.dataset.lang; store.set('lang', lang); render(); });

/* Phone menu */
const burger = $('.burger'), menu = open => { document.body.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; };
burger.onclick = () => menu(!document.body.classList.contains('open'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open')) { menu(false); burger.focus(); } });
matchMedia('(min-width:1001px)').addEventListener('change', () => menu(false));
render();
