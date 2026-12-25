/* The one place that decides where papers, books and teaching come from.
   Until the portal exists, API is empty and the pages read the copies in /data.
   When it does, set API to its address, e.g. 'https://portal.example.com/api'. The pages then request
   GET {API}/publications, {API}/books and {API}/teaching, each returning a JSON array with the
   same fields as the matching file in /data. If the API is down or slow, the /data copy is shown. */
const API = '';

const get = async (url, ms) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const rows = await r.json();
  if (!Array.isArray(rows)) throw new Error(`${url}: expected a list`);
  return rows;
};

export async function load(name) {
  if (API) {
    try { return await get(`${API}/${name}`, 6000); }
    catch (e) { console.warn('Using the saved copy.', e); }
  }
  return get(`data/${name}.json`, 20000);
}

/* Everything from the API is text, never markup. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const link = (url, inner, cls = '') =>
  /^https:\/\//.test(url || '') ? `<a${cls && ` class="${cls}"`} href="${esc(url)}" target="_blank" rel="noopener">${inner}</a>` : inner;
