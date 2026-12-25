/* The portrait's growth rings: one line per paper, one gap per year, oldest at the centre.
   Drawn from the publications list, so a new paper adds a line by itself. */
const C = 480, INNER = 178, OUTER = 462;
const wobble = a => .5 * Math.sin(2 * a + .6) + .3 * Math.sin(3 * a + 2.1) + .2 * Math.sin(5 * a + 4) ;
const radius = (r, a) => r + (r - INNER + 14) * .15 * wobble(a + r / 420);

export function rings(box, cap, papers, text) {
  const P = [...papers].sort((a, b) => a.year - b.year), first = P[0].year, last = P.at(-1).year;
  const step = (OUTER - INNER) / (P.length + (last - first) * 1.6);
  let r = INNER, y = first;
  const L = P.map(p => { r += step + (p.year - y) * step * 1.6; y = p.year; return { p, r }; });
  const d = r => { let s = ''; for (let i = 0; i < 120; i++) { const a = i / 120 * 2 * Math.PI, q = radius(r, a); s += `${i ? 'L' : 'M'}${(C + q * Math.cos(a)).toFixed(1)} ${(C + q * Math.sin(a)).toFixed(1)}`; } return s + 'Z'; };
  const svg = box.querySelector('svg');
  svg.innerHTML = L.map(l => `<path${l.p.year === last ? ' class="last"' : ''} d="${d(l.r)}"/>`).join('');
  const lines = [...svg.children];
  const rest = () => { box.classList.remove('pick'); cap.textContent = text.all.replace('{a}', first).replace('{b}', last); };
  const pick = e => {
    const m = svg.getBoundingClientRect(), k = 960 / m.width, x = (e.clientX - m.left) * k - C, z = (e.clientY - m.top) * k - C, q = Math.hypot(x, z), a = Math.atan2(z, x);
    let i = 0; L.forEach((l, j) => { if (Math.abs(radius(l.r, a) - q) < Math.abs(radius(L[i].r, a) - q)) i = j; });
    if (Math.abs(radius(L[i].r, a) - q) > 14) return rest();
    box.classList.add('pick');
    lines.forEach((l, j) => { l.classList.toggle('on', j === i); l.classList.toggle('y', L[j].p.year === L[i].p.year); });
    const b = document.createElement('b'); b.textContent = L[i].p.year; cap.replaceChildren(b, L[i].p.title);
  };
  rest(); box.onpointermove = box.onpointerdown = pick; box.onpointerleave = e => { if (e.pointerType === 'mouse') rest(); };
}
