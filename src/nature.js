// The cost to nature of building lines: trees cut or moved, and the lakes, wetlands and drains that the track touches.
// Data: cities/<id>/nature.json (made by scripts/build_nature.py), cleaned by pack-check.js. Lines that are open today are built: not counted.
// A lake is "touched" when the track runs over its water or inside its buffer zone (no building there without a permit, by law).
// It is "close" when the track only passes within nearM metres (30 m: the old rule for every lake, still used in project reports).
// Track in a tunnel passes under the lake: listed, not counted.

// One line: its numbers, or null when the pack has none for it
export const lineNature = (N, id) => (N && N.lines[id]) || null;
export const touches = w => !w.under && (w.over > 0 || w.buffer > 0);
export const isClose = w => !w.under && !touches(w) && w.near > 0;

// A set of lines (the lines added in a plan): totals, and each lake once with the lines that reach it
export function planNature(N, ids) {
  if (!N) return null;
  let trees = 0, drains = 0, over = 0, buffer = 0, n = 0;
  const lakes = new Map(), lines = [];
  for (const id of ids) {
    const x = N.lines[id]; if (!x) continue;
    n++; trees += x.trees; drains += x.drains; lines.push({ id, trees: x.trees, basis: x.basis });
    for (const w of x.lakes) {
      if (!(touches(w) || isClose(w))) continue;
      const k = w.id || w.name || `${id}:${w.at}`, o = lakes.get(k) || { ...w, over: 0, buffer: 0, near: 0, lines: [] };
      o.over += w.over; o.buffer += w.buffer; o.near += w.near; o.lines.push(id); lakes.set(k, o); over += w.over; buffer += w.buffer;
    }
  }
  if (!n) return null;
  const all = [...lakes.values()], hit = w => w.over * 4 + w.buffer * 2 + w.near;   // track over the water weighs most
  return { trees, drains, over, buffer, touched: all.filter(touches).sort((a, b) => hit(b) - hit(a)), close: all.filter(w => !touches(w)).sort((a, b) => hit(b) - hit(a)),
    lines: lines.sort((a, b) => b.trees - a.trees) };
}

// A short name for a lake that the map does not name
export const lakeName = w => w.name || (w.kind === 'wetland' ? 'An unnamed wetland' : 'An unnamed lake');
// What a tree number is based on
export const BASIS = { count: 'official count', share: 'share of an official count', estimate: 'estimate' };
