// Drawing and math helpers shared by everything on the stage. All art is plain SVG path data.
export const ink = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" class="ink" ${extra}/>`;
export const skin = (d, c = 'ink') => `<path d="${d}" class="skin ${c}"/>`;
export const shade = (d, c = '') => `<path d="${d}" class="shade ${c}"/>`;
export const thin = (d, style = '') => `<path d="${d}" class="thin" style="${style}"/>`;
export const limb = (x1, y1, x2, y2, w1, w2) => { const l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l; return `M${x1 + nx * w1} ${y1 + ny * w1}L${x2 + nx * w2} ${y2 + ny * w2}L${x2 - nx * w2} ${y2 - ny * w2}L${x1 - nx * w1} ${y1 - ny * w1}Z`; };

export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k)))})`;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, q = reduced ? 0 : 1;
export const out = (k) => 1 - (1 - k) ** 3;

// Hand-drawn line: an outline is bent by a smooth noise field, in a few slightly different versions.
// Swapping the versions a few times a second gives the "boiling" cartoon line without a costly filter.
export const bend = (x, y, v) => [Math.sin(x * .071 + y * .043 + v * 1.9) * 1.1 + Math.sin(y * .128 - x * .03 + v) * .8, Math.sin(y * .067 - x * .049 + v * 2.3) * 1.1 + Math.sin(x * .119 + y * .02 + v) * .8];
// Turns path data into points, a few units apart. Doing the math here is far faster than asking the browser for every
// point with getPointAtLength. Returns null for arcs (the caller then asks the browser).
export function flatten(d, gap = 5) {
  if (/[aAtTsS]/.test(d)) return null;
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [], parts = [];
  let i = 0, command = '', x = 0, y = 0, part = null;
  const next = () => +tokens[i++];
  const line = (x2, y2) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x, y2 - y) / gap)), x1 = x, y1 = y; for (let k = 1; k <= n; k += 1) part.points.push([x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n]); x = x2; y = y2; };
  const curve = (ax, ay, bx, by, x2, y2) => {
    const x1 = x, y1 = y, n = Math.max(3, Math.ceil((Math.hypot(ax - x1, ay - y1) + Math.hypot(bx - ax, by - ay) + Math.hypot(x2 - bx, y2 - by)) / gap));
    for (let k = 1; k <= n; k += 1) { const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t; part.points.push([a * x1 + b * ax + c * bx + e * x2, a * y1 + b * ay + c * by + e * y2]); }
    x = x2; y = y2;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    const kind = command.toUpperCase(), relative = command !== kind, ox = relative ? x : 0, oy = relative ? y : 0;
    if (kind === 'M') { x = ox + next(); y = oy + next(); part = { points: [[x, y]], closed: false }; parts.push(part); command = relative ? 'l' : 'L'; }
    else if (kind === 'Z') { const [sx, sy] = part.points[0]; line(sx, sy); part.closed = true; }
    else if (kind === 'L') line(ox + next(), oy + next());
    else if (kind === 'H') line(ox + next(), y);
    else if (kind === 'V') line(x, oy + next());
    else if (kind === 'C') curve(ox + next(), oy + next(), ox + next(), oy + next(), ox + next(), oy + next());
    else if (kind === 'Q') { const cx = ox + next(), cy = oy + next(), x2 = ox + next(), y2 = oy + next(); curve(x + (cx - x) * 2 / 3, y + (cy - y) * 2 / 3, x2 + (cx - x2) * 2 / 3, y2 + (cy - y2) * 2 / 3, x2, y2); }
    else return null;
  }
  return parts;
}
export function pointsOf(d, path, gap = 5) {
  const flat = flatten(d, gap);
  if (flat) return flat;
  const out = [];
  for (const data of d.match(/M[^M]+/g) || []) {
    path.setAttribute('d', data);
    const length = path.getTotalLength(), n = Math.max(2, Math.ceil(length / gap)), points = [];
    for (let k = 0; k <= n; k += 1) { const p = path.getPointAtLength(length * k / n); points.push([p.x, p.y]); }
    out.push({ points, closed: /z\s*$/i.test(data) });
  }
  path.setAttribute('d', d);
  return out;
}

export function drawnVersions(path, count) {
  const d = path.getAttribute('d');
  if (!d || /m/.test(d)) return null; // small detail strokes with relative jumps stay as they are
  const parts = pointsOf(d, path), out = [];
  for (let v = 0; v < count; v += 1) {
    let text = '';
    for (const { points, closed } of parts) {
      points.forEach(([x, y], k) => { const b = bend(x, y, v * .55); text += `${k ? 'L' : 'M'}${(x + b[0]).toFixed(1)} ${(y + b[1]).toFixed(1)}`; });
      if (closed) text += 'Z';
    }
    out.push(text);
  }
  path.setAttribute('d', out[0]);
  return out;
}
