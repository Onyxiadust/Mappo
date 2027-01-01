// Portable behavioral reference for the ordinary household primary pass.
// One packed lot and one item describe every candidate center in source order.
// Dynamic occupancy, center distances, scoring and reservations stay in JS.
/**
 * @param {number[]} lot
 * @param {number} width
 * @param {number} radius
 * @returns {number[]}
 */
export function householdVacancy(lot, width, radius) {
  if (!(Number.isFinite(width) && width >= 0 && Number.isFinite(radius) && radius >= 0)) {
    throw new RangeError('invalid household dimensions');
  }
  let cursor = 0;
  function invalid() { throw new RangeError('invalid household lot'); }
  // The recorded adapter accepts plain numeric arrays. The offline editor
  // tests cover the separate direct Float64Array transport into WASM.
  if (!Array.isArray(lot)) invalid();
  function take() {
    const x = lot[cursor++];
    if (!Number.isFinite(x)) invalid();
    return x;
  }
  function count(minimum) {
    const n = take();
    if (!Number.isInteger(n) || n < minimum || n > 4294967295) invalid();
    return n;
  }
  function ring(minimum) {
    const n = count(minimum), points = [];
    for (let i = 0; i < n; i++) points.push({x: take(), y: take()});
    return points;
  }
  function polygon() {
    const n = count(1), outer = ring(3), holes = [];
    for (let i = 1; i < n; i++) holes.push(ring(3));
    return {outer, holes};
  }
  const n = count(0), edges = [];
  for (let i = 0; i < n; i++) {
    const edge = {ax: take(), ay: take(), u: take(), v: take(), len: take()};
    if (edge.len <= 1) invalid();
    edges.push(edge);
  }
  // Kinds are the wire tags from the editor's placement/batch.js writer.
  const OPEN_LINE = 1, SOLID = 2, RIM = 3;
  const obstacleCount = count(0), land = polygon(), obstacles = [];
  for (let i = 0; i < obstacleCount; i++) {
    const kind = count(OPEN_LINE);
    const left = take(), right = take(), bottom = take(), top = take();
    if (kind > RIM || left > right || bottom > top) invalid();
    if (kind === OPEN_LINE) {
      const pad = take();
      if (pad < 0) invalid();
      obstacles.push({kind, left, right, bottom, top, pad, line: ring(1)});
    } else {
      obstacles.push({kind, left, right, bottom, top, poly: polygon()});
    }
  }
  if (cursor !== lot.length) invalid();
  function clear(px, py, points, r, closed, inside) {
    let hit = false;
    for (let i = closed ? 0 : 1; i < points.length; i++) {
      const a = points[i ? i - 1 : points.length - 1], b = points[i];
      const x = b.x - a.x, y = b.y - a.y, u = px - a.x, v = py - a.y;
      if (closed && (a.y > py) !== (b.y > py) && u < x * v / y) hit = !hit;
      if (px < Math.min(a.x, b.x) - r || px > Math.max(a.x, b.x) + r ||
          py < Math.min(a.y, b.y) - r || py > Math.max(a.y, b.y) + r) continue;
      const projection = (u * x + v * y) / (x * x + y * y || 1);
      const t = Math.max(0, Math.min(1, projection));
      const dx = u - t * x, dy = v - t * y;
      if (dx ** 2 + dy ** 2 <= r * r) return false;
    }
    return !closed || inside === null || hit === inside;
  }
  function vacant(x, y) {
    const setback = radius + .18;
    if (!clear(x, y, land.outer, setback, true, true)) return false;
    for (const hole of land.holes) {
      if (!clear(x, y, hole, setback, true, false)) return false;
    }
    for (const o of obstacles) {
      if (x + radius < o.left || x - radius > o.right ||
          y + radius < o.bottom || y - radius > o.top) continue;
      if (o.kind === OPEN_LINE) {
        if (!clear(x, y, o.line, radius + o.pad, false, null)) return false;
        continue;
      }
      // A rim tests boundary distance only. A solid also excludes its interior.
      const r = radius + (o.kind === RIM ? .8 : .55);
      const requireOutside = o.kind === SOLID ? false : null;
      if (!clear(x, y, o.poly.outer, r, true, requireOutside)) return false;
      for (const hole of o.poly.holes) {
        if (!clear(x, y, hole, r, true, null)) return false;
      }
    }
    return true;
  }
  const flags = [];
  for (const {ax, ay, u, v, len} of edges) {
    if (len < width + .65) continue;
    for (const depth of [radius + .36, radius + 1.43, radius + 2.8]) {
      for (const t of [.5, .025, .975, .29, .71]) {
        const d = width / 2 + .32 + t * (len - width - .64);
        // Finite packets can still overflow during coordinate generation.
        const x = ax + d * u - depth * v;
        const y = ay + d * v + depth * u;
        if (!Number.isFinite(x) || !Number.isFinite(y)) invalid();
        flags.push(vacant(x, y) ? 1 : 0);
      }
    }
  }
  return flags;
}
