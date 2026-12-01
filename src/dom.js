// Safe templating. Station and place names come from outside data (OpenStreetMap, RTI files),
// so every value put into a template is escaped unless it is itself a template result.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v).replace(/[&<>"']/g, c => ESC[c]);
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const one = v => v instanceof Safe ? v.s : v == null || v === false ? '' : esc(v);
/** Tagged template: h`<b>${name}</b>` escapes name. Nest h`` results or arrays of them for markup. */
export function h(strings, ...vals) {
  let o = '';
  strings.forEach((s, i) => { o += s; if (i < vals.length) { const v = vals[i]; o += Array.isArray(v) ? v.map(one).join('') : one(v); } });
  return new Safe(o);
}
/** Replace the children of el with a template result. Plain strings are refused. */
export function put(el, safe) {
  if (!(safe instanceof Safe)) throw new Error('put() needs an h`...` template');
  el.replaceChildren(document.createRange().createContextualFragment(safe.s));
}
export const $ = s => document.querySelector(s);
