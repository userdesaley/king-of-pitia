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
export function drawnVersions(path, count) {
  const d = path.getAttribute('d');
  if (!d || /m/.test(d)) return null; // small detail strokes with relative jumps stay as they are
  const out = Array.from({ length: count }, () => '');
  for (const part of d.match(/M[^M]+/g) || []) {
    path.setAttribute('d', part);
    const len = path.getTotalLength(), n = Math.max(2, Math.ceil(len / 5)), closed = /z\s*$/i.test(part);
    for (let k = 0; k <= n; k += 1) {
      const p = path.getPointAtLength(len * k / n);
      for (let v = 0; v < count; v += 1) { const b = bend(p.x, p.y, v * .55); out[v] += `${k ? 'L' : 'M'}${(p.x + b[0]).toFixed(1)} ${(p.y + b[1]).toFixed(1)}`; }
    }
    if (closed) out.forEach((_, v) => { out[v] += 'Z'; });
  }
  path.setAttribute('d', out[0]);
  return out;
}
