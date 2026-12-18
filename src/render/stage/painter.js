// Paints the stage on a canvas.
// The stage is described as an SVG tree that is never shown. Redrawing ~1000 hand-drawn outlines every frame is far too
// slow, so each rigid part (a head, a hat, a hand, the scenery) is drawn once into a bitmap; a frame only moves bitmaps.
//
// What may move is whatever has an id or a data-* attribute. Everything between those is merged into one bitmap ("run").
import { clamp, pointsOf } from './draw.js';

const INK = '#14140f', MAX_PIXEL_RATIO = 1.5;
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const invert = (m) => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const IDENTITY = [1, 0, 0, 1, 0, 0];

function parseTransform(text) {
  let m = IDENTITY;
  for (const [, name, args] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a = 0, b, c] = args.trim().split(/[\s,]+/).map(Number);
    if (name === 'translate') m = mul(m, [1, 0, 0, 1, a, b || 0]);
    else if (name === 'scale') m = mul(m, [a, 0, 0, b ?? a, 0, 0]);
    else { const r = a * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r), turn = [cos, sin, -sin, cos, 0, 0]; m = b === undefined ? mul(m, turn) : mul(mul(mul(m, [1, 0, 0, 1, b, c]), turn), [1, 0, 0, 1, -b, -c]); }
  }
  return m;
}

const isNamed = (el) => Boolean(el.id) || Object.keys(el.dataset).some((k) => k !== 'hot');
// Colors can be set on a group and apply to everything inside it, as in any SVG.
const inherited = (el, name) => { for (let e = el; e; e = e.parentElement) { const v = e.getAttribute(name); if (v !== null) return v; } return null; };
const num = (el, name, fallback = 0) => { const v = el.getAttribute(name); return v === null ? fallback : +v; };

function ellipsePath(cx, cy, rx, ry) { const p = new Path2D(); p.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); return p; }
function pathBounds(d, el) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  if (/^[MLZ\d\s.,-]*$/.test(d)) { const v = d.match(/-?\d*\.?\d+/g) || []; for (let i = 0; i + 1 < v.length; i += 2) add(+v[i], +v[i + 1]); } else {
    for (const { points } of pointsOf(d, el, 12)) for (const [x, y] of points) { add(x - 2, y - 2); add(x + 2, y + 2); }
  }
  return [x0, y0, x1, y1];
}

export function createPainter(root, canvas) {
  const ctx = canvas.getContext('2d', { alpha: false }), view = { scale: 1, x: 0, y: 0, w: 1960, h: 912, ratio: 1 };
  const shapes = new WeakMap(), compiled = new WeakMap(), statics = new WeakMap(), clips = new Map(), shared = new Map();
  let generation = 0; // bumped when every bitmap must be redrawn (new window size, fonts arrived)

  const watch = new MutationObserver((records) => noticeChanges(records)); // changes between frames arrive here, changes just before painting in paint()
  watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['d', 'fill', 'r', 'y', 'height', 'width', 'font-size'] });
  function noticeChanges(records = watch.takeRecords()) {
    for (const record of records) {
      let el = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!el) continue;
      shapes.delete(el);
      for (; el; el = el.parentElement) { compiled.delete(el); statics.delete(el); if (isNamed(el)) break; }
      if (el) compiled.delete(el);
    }
  }

  // ---------------------------------------------------------------- shapes
  function shapeOf(el) {
    let s = shapes.get(el); if (s) return s;
    const tag = el.tagName, cls = el.classList, ink = cls.contains('ink'), thin = cls.contains('thin'), css = el.style;
    s = { tag, fill: thin || cls.contains('line') ? 'none' : inherited(el, 'fill') ?? '#000', hot: el.dataset.hot || null };
    s.stroke = css.stroke || (ink || thin ? INK : inherited(el, 'stroke'));
    s.width = parseFloat(css.strokeWidth) || (ink ? 4 : thin ? 2.5 : +(inherited(el, 'stroke-width') ?? 1));
    s.cap = ink || thin ? 'round' : el.getAttribute('stroke-linecap') || 'butt'; s.join = ink || thin ? 'round' : el.getAttribute('stroke-linejoin') || 'miter';
    s.fillAlpha = num(el, 'fill-opacity', 1);
    const pad = s.stroke ? s.width / 2 + 2 : 2; let b = [0, 0, 0, 0];
    if (tag === 'path') {
      const versions = el.versions || [el.getAttribute('d')]; s.paths = versions.map((d) => new Path2D(d)); b = pathBounds(versions[0], el);
    } else if (tag === 'rect') {
      const x = num(el, 'x'), y = num(el, 'y'), w = Math.max(0, num(el, 'width')), h = Math.max(0, num(el, 'height')), p = new Path2D(); p.rect(x, y, w, h); s.paths = [p]; b = [x, y, x + w, y + h];
    } else if (tag === 'circle' || tag === 'ellipse') {
      const x = num(el, 'cx'), y = num(el, 'cy'), rx = num(el, tag === 'circle' ? 'r' : 'rx'), ry = num(el, tag === 'circle' ? 'r' : 'ry'); s.paths = [ellipsePath(x, y, rx, ry)]; b = [x - rx, y - ry, x + rx, y + ry];
    } else if (tag === 'text') {
      const size = num(el, 'font-size', 16), x = num(el, 'x'), y = num(el, 'y');
      s.text = el.textContent; s.x = x; s.y = y; s.font = `${el.getAttribute('font-weight') || 400} ${size}px ${el.getAttribute('font-family') || 'Rubik, Arial'}`; s.rtl = el.getAttribute('direction') === 'rtl';
      const half = s.text.length * size * .42 + 10; b = [x - half, y - size * 1.1, x + half, y + size * .4];
    }
    s.bounds = [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad];
    shapes.set(el, s);
    return s;
  }
  function drawShape(g, el, version, hot) {
    const s = shapeOf(el), path = s.paths?.[version % s.paths.length], fill = hot && s.hot ? s.hot : s.fill;
    if (s.stroke) { g.strokeStyle = s.stroke; g.lineWidth = s.width; g.lineCap = s.cap; g.lineJoin = s.join; }
    if (s.tag === 'text') {
      g.font = s.font; g.textAlign = 'center'; g.direction = s.rtl ? 'rtl' : 'ltr'; g.fillStyle = fill;
      if (s.stroke) g.strokeText(s.text, s.x, s.y);
      g.fillText(s.text, s.x, s.y);
      return;
    }
    if (!path) return;
    if (fill !== 'none') { const alpha = g.globalAlpha; g.globalAlpha = alpha * s.fillAlpha; g.fillStyle = fill; g.fill(path); g.globalAlpha = alpha; }
    if (s.stroke) g.stroke(path);
  }
  function clipOf(el) {
    const ref = el.getAttribute('clip-path'); if (!ref) return null;
    const id = ref.slice(5, -1);
    if (!clips.has(id)) { const shape = root.querySelector(`#${CSS.escape(id)}`)?.firstElementChild; clips.set(id, shape ? shapeOf(shape).paths[0] : null); }
    return clips.get(id);
  }

  // ---------------------------------------------------------------- splitting the tree into moving parts and bitmaps
  function isStatic(el) {
    let known = statics.get(el);
    if (known === undefined) { known = !isNamed(el) && [...el.children].every(isStatic); statics.set(el, known); }
    return known;
  }
  function compile(el) {
    let items = compiled.get(el); if (items) return items;
    items = []; let run = null;
    for (const child of el.children) {
      if (child.tagName === 'defs' || child.tagName === 'clipPath') continue;
      if (isStatic(child)) { if (!run) { run = { run: [], bitmaps: new Map(), generation: -1 }; items.push(run); } run.run.push(child); } else { run = null; items.push({ el: child, group: child.tagName === 'g' }); }
    }
    compiled.set(el, items);
    return items;
  }
  function staticBounds(el, m, box) {
    const t = el.getAttribute('transform'), here = t ? mul(m, parseTransform(t)) : m;
    if (el.tagName === 'g') { for (const c of el.children) if (c.tagName !== 'clipPath') staticBounds(c, here, box); return; }
    const b = shapeOf(el).bounds;
    for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) { const [px, py] = apply(here, x, y); box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py); }
  }
  function drawStatic(g, el, version, hot) {
    const t = el.getAttribute('transform'), clip = clipOf(el), opacity = el.getAttribute('opacity');
    g.save(); if (t) g.transform(...parseTransform(t)); if (clip) g.clip(clip); if (opacity !== null) g.globalAlpha *= +opacity;
    if (el.tagName === 'g') { for (const c of el.children) if (c.tagName !== 'clipPath') drawStatic(g, c, version, hot); } else drawShape(g, el, version, hot);
    g.restore();
  }
  const hasHot = (el) => Boolean(el.dataset.hot) || [...el.children].some(hasHot);
  const hasVersions = (el) => Boolean(el.versions) || [...el.children].some(hasVersions);

  function prepare(run, rest) {
    run.generation = generation; run.bitmaps = new Map(); run.hot = run.run.some(hasHot); run.boils = run.run.some(hasVersions);
    const box = [Infinity, Infinity, -Infinity, -Infinity]; run.run.forEach((el) => staticBounds(el, IDENTITY, box));
    const scale = view.scale * view.ratio * Math.hypot(rest[0], rest[1]), huge = box[2] - box[0] > 2400 || box[3] - box[1] > 1600;
    if (huge) { // endless scenery: only the visible part is worth a bitmap
      const back = invert(rest), [ax, ay] = apply(back, view.x - 12, view.y - 12), [bx, by] = apply(back, view.x + view.w + 12, view.y + view.h + 12);
      box[0] = Math.max(box[0], ax); box[1] = Math.max(box[1], ay); box[2] = Math.min(box[2], bx); box[3] = Math.min(box[3], by);
    }
    run.box = box; run.scale = huge ? scale : scale * 1.1; run.empty = !(box[2] > box[0] && box[3] > box[1]);
  }
  function bitmapOf(run, version, hot) {
    const key = `${version}${hot ? 'h' : ''}`; let image = run.bitmaps.get(key);
    if (!image) {
      const [x0, y0, x1, y1] = run.box, k = run.scale, c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil((x1 - x0) * k)); c.height = Math.max(1, Math.ceil((y1 - y0) * k));
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      run.run.forEach((el) => drawStatic(g, el, version, hot));
      image = c; run.bitmaps.set(key, image);
    }
    return image;
  }

  // ---------------------------------------------------------------- drawing a frame
  // rest = the transform without the moving parts; it tells how large a bitmap has to be.
  function drawGroup(el, m, rest, alpha, look) {
    let items = compile(el), n = 0;
    for (const item of items) {
      n += 1;
      if (item.run) {
        let run = item;
        if (look.sprite) { // copies of the same person share their bitmaps
          const key = `${look.sprite}/${look.count += 1}`; run = shared.get(key); if (!run) { run = item; shared.set(key, run); }
        }
        if (run.generation !== generation) prepare(run, rest);
        if (run.empty) continue;
        const [x0, y0, x1, y1] = run.box, version = run.boils ? look.boil : 0;
        ctx.setTransform(...m); ctx.globalAlpha = alpha; ctx.drawImage(bitmapOf(run, version, false), x0, y0, x1 - x0, y1 - y0);
        if (run.hot && look.heat > .02) { ctx.globalAlpha = alpha * look.heat; ctx.drawImage(bitmapOf(run, version, true), x0, y0, x1 - x0, y1 - y0); }
      } else drawNode(item, m, rest, alpha, look);
    }
  }
  function skip(el, look) { if (look.sprite && el.tagName === 'g') for (const item of compile(el)) { if (item.run) look.count += 1; else skip(item.el, look); } } // keeps the shared numbering stable
  function drawNode(item, m, rest, alpha, look) {
    const { el } = item, opacityText = el.getAttribute('opacity'), opacity = opacityText === null ? 1 : clamp(+opacityText);
    if (el.getAttribute('visibility') === 'hidden' || el.style.display === 'none' || opacity < .004) { skip(el, look); return; }
    const t = el.getAttribute('transform'), own = t ? parseTransform(t) : null, here = own ? mul(m, own) : m, still = own && !isNamed(el) ? mul(rest, own) : rest;
    if (el.dataset.sprite) look = { sprite: el.dataset.sprite, count: 0, heat: +el.dataset.heat || 0, boil: +el.dataset.boil || 0 };
    const clip = clipOf(el);
    if (clip) { ctx.save(); ctx.setTransform(...here); ctx.clip(clip); }
    if (item.group) drawGroup(el, here, still, alpha * opacity, look);
    else { ctx.setTransform(...here); ctx.globalAlpha = alpha * opacity; drawShape(ctx, el, look.boil, false); }
    if (clip) ctx.restore();
  }
  const base = () => [view.scale * view.ratio, 0, 0, view.scale * view.ratio, -view.x * view.scale * view.ratio, -view.y * view.scale * view.ratio];
  function paint() { noticeChanges(); if (lost) return; drawGroup(root, base(), IDENTITY, 1, { sprite: null, count: 0, heat: 0, boil: 0 }); }

  // ---------------------------------------------------------------- what is under the pointer
  const inverseView = (clientX, clientY) => { const r = canvas.getBoundingClientRect(); return { x: (clientX - r.left) / view.scale + view.x, y: (clientY - r.top) / view.scale + view.y }; };
  const probe = document.createElement('canvas').getContext('2d');
  function find(el, m, x, y) {
    if (el.getAttribute('visibility') === 'hidden' || el.style.display === 'none' || el.style.pointerEvents === 'none' || el.getAttribute('pointer-events') === 'none') return null;
    if (el.tagName === 'defs' || el.tagName === 'clipPath') return null;
    const t = el.getAttribute('transform'), here = t ? mul(m, parseTransform(t)) : m, clip = clipOf(el), [px, py] = apply(invert(here), x, y);
    if (clip && !probe.isPointInPath(clip, px, py)) return null;
    if (el.tagName === 'g' || el === root) { for (let i = el.children.length - 1; i >= 0; i -= 1) { const hit = find(el.children[i], here, x, y); if (hit) return hit; } return null; }
    const s = shapeOf(el);
    if (s.tag === 'text' || s.fill === 'none') return null;
    return probe.isPointInPath(s.paths[0], px, py) ? el : null;
  }
  const hit = (point) => { noticeChanges(); return find(root, IDENTITY, point.x, point.y)?.closest('[data-action]') || null; };

  // ---------------------------------------------------------------- size: the whole scene always fits; the art continues past it
  function resize() {
    const { width, height } = canvas.getBoundingClientRect(); if (!width || !height) return;
    view.ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO); view.scale = Math.min(width / 1960, height / 912);
    view.w = width / view.scale; view.h = height / view.scale; view.x = (1960 - view.w) / 2; view.y = (912 - view.h) / 2;
    const w = Math.round(width * view.ratio), h = Math.round(height * view.ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; generation += 1; shared.clear(); }
  }
  function refresh() { generation += 1; shared.clear(); }
  // The browser may drop canvases when the graphics chip is overloaded or the computer sleeps. All stored bitmaps are
  // gone then, so once the canvas is back everything is drawn again.
  let lost = false;
  canvas.addEventListener('contextlost', () => { lost = true; });
  canvas.addEventListener('contextrestored', () => { lost = false; refresh(); paint(); });
  return { paint, hit, resize, refresh, toScene: inverseView, view };
}
