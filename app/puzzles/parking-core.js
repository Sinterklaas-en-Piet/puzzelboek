// Puzzle 4 logic (no DOM): a 6x6 parking garage seen from above. Vehicles slide along their length only.
// Vehicle: { id, kind, x, y, len, dir: "h" | "v" }, origin top-left. The target leaves through the right edge of exitRow.

const cells = v => Array.from({ length: v.len }, (_, i) => v.dir === "h" ? [v.x + i, v.y] : [v.x, v.y + i]);

function grid(vehicles, size, skip) {
  const g = Array.from({ length: size }, () => Array(size).fill(false));
  for (const v of vehicles) if (v.id !== skip) for (const [x, y] of cells(v)) if (x >= 0 && x < size && y >= 0 && y < size) g[y][x] = true;
  return g;
}

// Allowed slide range for one vehicle: { min (<= 0), max (>= 0) } in cells.
export function maxSlide(vehicles, id, size, exitRow, target) {
  const v = vehicles.find(o => o.id === id), g = grid(vehicles, size, id);
  const free = (x, y) => y >= 0 && y < size && x >= 0 && x < size && !g[y][x];
  let min = 0, max = 0;
  if (v.dir === "h") {
    while (free(v.x + min - 1, v.y)) min--;
    while (free(v.x + v.len + max, v.y)) max++;
    if (id === target && v.y === exitRow && v.x + v.len + max === size) max += v.len; // drive out through the exit
  } else {
    while (free(v.x, v.y + min - 1)) min--;
    while (free(v.x, v.y + v.len + max)) max++;
  }
  return { min, max };
}

export function slide(vehicles, id, delta) {
  return vehicles.map(v => v.id !== id ? v : { ...v, [v.dir === "h" ? "x" : "y"]: v[v.dir === "h" ? "x" : "y"] + delta });
}

export const isSolved = (vehicles, target, size) => vehicles.find(v => v.id === target).x >= size;

// Shortest solution (one move = one vehicle, any distance), breadth-first. Returns [{ id, delta }] or null.
export function solve(level) {
  const { size, exitRow, target } = level;
  const key = vs => vs.map(v => v.dir === "h" ? v.x : v.y).join(",");
  const start = level.vehicles.map(v => ({ ...v }));
  const prev = new Map([[key(start), null]]);
  let frontier = [start];
  while (frontier.length) {
    const next = [];
    for (const vs of frontier) {
      for (const v of vs) {
        const { min, max } = maxSlide(vs, v.id, size, exitRow, target);
        for (let d = min; d <= max; d++) {
          if (!d) continue;
          const ns = slide(vs, v.id, d), k = key(ns);
          if (prev.has(k)) continue;
          prev.set(k, { from: key(vs), move: { id: v.id, delta: d } });
          if (isSolved(ns, target, size)) {
            const moves = [];
            for (let c = k; prev.get(c); c = prev.get(c).from) moves.unshift(prev.get(c).move);
            return moves;
          }
          next.push(ns);
        }
      }
    }
    frontier = next;
  }
  return null;
}

// Dutch move list for the hints, e.g. "het busje 2 omlaag".
export function describe(moves, names, vehicles) {
  return moves.map(({ id, delta }) => {
    const v = vehicles.find(o => o.id === id), n = Math.abs(delta);
    const way = v.dir === "h" ? (delta > 0 ? "naar rechts" : "naar links") : (delta > 0 ? "omlaag" : "omhoog");
    return `${names[id] || id} ${n} ${way}`;
  });
}
