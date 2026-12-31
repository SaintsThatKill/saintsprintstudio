// Artwork on 3D products, full coverage (Dec 28). The artwork is drawn on a copy of the product's real outer triangles:
// Lunchables: the flat top of the lid. Slushie: the cup's whole outer wall, rim to base. Lean Bottle: the white band.
// UVs come from Codex's coverage.mjs (Y-up model coordinates). Little Huggs has no artwork.
// The site tells this module what to show with ART3D.set(); it re-attaches whenever the viewer shows a model.
import { coverage } from './coverage.mjs';

const PRODUCTS = {
  'snack-box': { name: 'Lunchables', part: 'Lid', mode: 'top' },
  slushie: { name: 'Slushie', part: 'Cup', mode: 'side' },
  'lean-bottle': { name: 'Lean Bottle', part: 'Label', mode: 'side' },
  // v7 (Dec 30): full 360° wraps (the Lean Bottle case only on its white band between the brown caps, y band as a fraction of the part)
  'custom-lighter-case': { name: 'Custom Lighter Case', part: 'Case', mode: 'side', map: 'Slushie' },
  'lean-bottle-lighter-case': { name: 'Lean Bottle Lighter Case', part: 'Label', mode: 'side', map: 'Slushie', band: [0.372, 0.666] },
  // front and back artwork: left half of the print area is the front, right half the back
  'glock-lighter-case': { name: 'Glock Lighter Case', part: 'Case', mode: 'faces' },
  'lv-lighter-case': { name: 'LV Lighter Case', part: 'Case', mode: 'faces' },
};
let label = null, labelFor = null, want = { model: null, img: null, place: null };
const thumbCovers = new WeakMap();   // model record → its still-picture surface

// the part's outer triangles, as a flat xyz list in the part's own (Y-up) coordinates
function outer(geo, mode, band) {
  const P = geo.attributes.position, I = geo.index, n = I ? I.count / 3 : P.count / 3, at = (t, j) => (I ? I.getX(3 * t + j) : 3 * t + j);
  geo.computeBoundingBox(); const bb = geo.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, top = bb.max.y - (bb.max.y - bb.min.y) * 0.1;
  const out = [];
  for (let t = 0; t < n; t++) {
    const a = at(t, 0), b = at(t, 1), c = at(t, 2);
    const ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), ux = P.getX(b) - ax, uy = P.getY(b) - ay, uz = P.getZ(b) - az, wx = P.getX(c) - ax, wy = P.getY(c) - ay, wz = P.getZ(c) - az;
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (!l) continue; nx /= l; ny /= l; nz /= l;
    const mx = (ax + P.getX(b) + P.getX(c)) / 3, my = (ay + P.getY(b) + P.getY(c)) / 3, mz = (az + P.getZ(b) + P.getZ(c)) / 3;
    let keep;
    if (mode === 'top') keep = ny > 0.95 && my > top;
    else if (mode === 'faces') keep = Math.abs(nz) > 0.7 && nz * (mz - cz) > 0;
    else { const rx = mx - cx, rz = mz - cz, rl = Math.hypot(rx, rz) || 1; keep = (nx * rx + nz * rz) / rl > 0.5 && Math.abs(ny) < 0.8; }
    if (!keep) continue;
    const tri = [a, b, c].map((v) => [P.getX(v), P.getY(v), P.getZ(v)]);
    if (band) out.push(...clipY(tri, bb.min.y + band[0] * (bb.max.y - bb.min.y), bb.min.y + band[1] * (bb.max.y - bb.min.y)));   // only what shows between the caps
    else for (const q of tri) out.push(...q);
  }
  return out;
}

// v7: a triangle cut to the y band lo..hi (polygon clip, then a fan), as a flat xyz list
function clipY(tri, lo, hi) {
  const cut = (poly, keep, y) => { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], pi = keep(p[1]), qi = keep(q[1]);
    if (pi) out.push(p); if (pi !== qi) { const t = (y - p[1]) / (q[1] - p[1]); out.push([p[0] + t * (q[0] - p[0]), y, p[2] + t * (q[2] - p[2])]); } } return out; };
  const poly = cut(cut(tri, (y) => y >= lo, lo), (y) => y <= hi, hi), out = [];
  for (let i = 1; i + 1 < poly.length; i++) out.push(...poly[0], ...poly[i], ...poly[i + 1]);
  return out;
}
// front/back: each side flat-projected, front on the left half, back (seen from behind, so mirrored in x) on the right half
function faces(xyz) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; xyz.forEach((x, i) => { lo[i % 3] = Math.min(lo[i % 3], x); hi[i % 3] = Math.max(hi[i % 3], x); });
  const w = hi[0] - lo[0], h = hi[1] - lo[1], cz = (lo[2] + hi[2]) / 2, uv = [];
  for (let i = 0; i < xyz.length; i += 9) { const back = (xyz[i + 2] + xyz[i + 5] + xyz[i + 8]) / 3 < cz;
    for (let k = i; k < i + 9; k += 3) uv.push(back ? 0.5 + 0.5 * (hi[0] - xyz[k]) / w : 0.5 * (xyz[k] - lo[0]) / w, (xyz[k + 1] - lo[1]) / h); }
  return { uv, repeatX: false, aspect: (2 * w) / h };
}
function makeCover(T, mesh, prod) {
  const xyz = outer(mesh.geometry, prod.mode, prod.band), { uv, repeatX, aspect } = prod.mode === 'faces' ? faces(xyz) : coverage(prod.map || prod.name, xyz);
  const g = new T.BufferGeometry(); g.setAttribute('position', T.Float32BufferAttribute(xyz, 3)); g.setAttribute('uv', T.Float32BufferAttribute(uv, 2));
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = Math.max(256, Math.min(4096, Math.round(2048 / aspect)));
  const ctx = canvas.getContext('2d'), map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; if (repeatX) map.wrapS = T.RepeatWrapping;   // wraps go all the way round; top/bottom stay clamped
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const m = new T.Mesh(g, material); m.raycast = () => {}; m.renderOrder = 2; mesh.add(m);
  // same placement rules as before (x, y: centre as a fraction; scale; degrees; fit). Default is Fill (cover).
  function update(image, { x = 0.5, y = 0.5, scale = 1, degrees = 0, fit = 'cover', whole = false } = {}) {
    const { width: w, height: h } = canvas; ctx.clearRect(0, 0, w, h);
    if (image) { const half = prod.mode === 'faces' && !whole, fw = half ? w / 2 : w, iw = image.naturalWidth || image.width, ih = image.naturalHeight || image.height, s = (fit === 'contain' ? Math.min : Math.max)(fw / iw, h / ih) * scale;
      ctx.save(); if (half) { ctx.beginPath(); ctx.rect(x < 0.5 ? 0 : fw, 0, fw, h); ctx.clip(); } ctx.translate(w * x, h * y); ctx.rotate(degrees * Math.PI / 180); ctx.drawImage(image, -iw * s / 2, -ih * s / 2, iw * s, ih * s); ctx.restore(); }
    map.needsUpdate = true;
  }
  return { mesh: m, update, triangles: xyz.length / 9, dispose() { mesh.remove(m); map.dispose(); material.dispose(); g.dispose(); } };
}

function attach(rec, modelId) {
  const prod = PRODUCTS[modelId], T = window.V3?.three;
  if (label && labelFor !== rec) { label.dispose(); label = null; labelFor = null; }
  if (!prod || !T || label) return;
  const k = rec.names.indexOf(prod.part), mesh = rec.grp.children.find((m) => m.userData.s === k); if (!mesh) return;
  label = makeCover(T, mesh, prod); labelFor = rec; draw(); window.dispatchEvent(new Event('art3d-attach'));
}
function draw() {
  if (!label) return;
  if (want.img && PRODUCTS[want.model] && labelFor === window.V3.current()) label.update(want.img, want.place || {});
  else label.update(null);
  window.V3.kick();
}

window.ART3D = {
  supports: (modelId) => !!PRODUCTS[modelId],
  surface: (modelId) => PRODUCTS[modelId]?.name,
  sides: (modelId) => PRODUCTS[modelId]?.mode === 'faces',
  set(model, img, place) { want = { model, img, place }; const rec = window.V3?.current?.(); if (rec && model) attach(rec, model); draw(); },
  // Dec 29: where a tap lands on the artwork surface (the surface itself ignores ordinary picking so part colors still work)
  pick(rc) { const rec = window.V3?.current?.(); if (!label || labelFor !== rec || !label.mesh.visible) return null; const out = []; window.V3.three.Mesh.prototype.raycast.call(label.mesh, rc, out); out.sort((a, b) => a.distance - b.distance); return out[0] || null; },
  canvas: () => label?.mesh.material.map.image || null,   // the flat print-area preview (the same canvas the 3D surface uses)
  aspect(modelId) { const c = this.canvas(); return c && labelFor && PRODUCTS[modelId] ? c.width / c.height : null; },
  info: () => (label ? { triangles: label.triangles, width: label.mesh.material.map.image.width, height: label.mesh.material.map.image.height, wrapS: label.mesh.material.map.wrapS } : null),
};
const hook = () => {
  const V = window.V3; if (!V) return setTimeout(hook, 200);
  const prevModel = V.onmodel, prevThumb = V.onthumb;
  V.onmodel = (m, rec) => { prevModel?.(m, rec); attach(rec, m.id); };
  // Dec 29: a still picture can carry one color version's own artwork (m.art = { img, place }) on its own copy of the surface, so the
  // live editor's surface is never touched and every version and product keeps its own art. Without m.art: colors only, as before.
  V.onthumb = (rec, before, m) => { prevThumb?.(rec, before, m); if (label && labelFor === rec) label.mesh.visible = !before;
    const prod = m && PRODUCTS[m.id], T = window.V3?.three; let tc = thumbCovers.get(rec);
    if (before && m?.art?.img && prod && T) {
      if (!tc) { const k = rec.names.indexOf(prod.part), mesh = rec.grp.children.find((x) => x.userData.s === k); if (mesh) { tc = makeCover(T, mesh, prod); thumbCovers.set(rec, tc); } }
      if (tc) { tc.update(m.art.img, m.art.place || {}); tc.mesh.visible = true; }
    } else if (tc) tc.mesh.visible = false; };
  const rec = V.current?.(); if (rec && want.model) attach(rec, want.model);
};
hook();
window.dispatchEvent(new Event('art3d-ready'));
