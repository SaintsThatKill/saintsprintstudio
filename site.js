// Saints Print Studio: bag customizer + order form. Settings are in config.js.
{
const $ = (i) => document.getElementById(i), C = window.SHOP;
// iPhones before iOS 16 can't draw rounded boxes on their own
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = (n) => Number(n).toLocaleString('en-US');
const ic = (n) => `<svg class="i"><use href="#i-${n}"/></svg>`;
/* Dec 29 (Codex codex/sps-mobile-1229): 52 fonts = Fake Receipt + 14 web fonts + Saint's 37 uploaded fonts. The uploaded files live in
   a private folder (git-ignored, never on GitHub or a public deploy). Each loads only when it's on screen or used, never all at once. */
const STUDIO_FILES = [];   // public build: Saint's uploaded fonts are private
const studioFonts = STUDIO_FILES.map((f) => f.split('/').pop().slice(0, -4));
const fontFiles = new Map([...STUDIO_FILES.map((f, i) => [studioFonts[i], f])]);
if (window.FontFace && document.fonts) for (const [n, u] of fontFiles) { try { document.fonts.add(new FontFace(n, `url("${encodeURI(u)}")`, { display: 'swap' })); } catch { /* very old browser: falls back */ } }
const FONTS = ['Anton', 'Bungee', 'Rubik Wet Paint', 'Permanent Marker', 'Pirata One', 'Rajdhani', 'Bangers', 'Bebas Neue', 'Black Ops One', 'Lobster', 'Monoton', 'Righteous', 'Russo One', 'Staatliches', ...studioFonts];
const fontW = (f) => (f === 'Rajdhani' ? 700 : 400);
const useFont = (f) => (document.fonts ? document.fonts.load(`${fontW(f)} 40px "${f}"`).then((l) => l.length > 0 || document.fonts.check(`${fontW(f)} 40px "${f}"`), () => false) : Promise.resolve(true));
const fontsOf = (layers) => [...new Set(layers.filter((l) => (l.k === 'text' || l.k === 'panel') && l.font).map((l) => (FONTS.includes(l.font) ? l.font : 'Anton')))];
async function needFonts(layers) {   // every font the artwork uses, loaded for real before anything is drawn for the order
  const fs = fontsOf(layers), got = await Promise.all(fs.map(useFont)), bad = fs.filter((_, i) => !got[i]);
  if (bad.length) throw new Error(`The font "${bad[0]}" didn't load, so we can't draw your artwork with it yet. Check your connection and try again, or pick another font.`);
}
// Dec 29 (Codex codex/sps-artwork-1229): the font picker folds away. Open, it shows 10 named fonts a page (each in its own font, so a
// phone loads only those 10), with ‹ › buttons and a sideways swipe. It stays open, on the same page, while you try fonts.
const fontUI = { open: false, page: null };
const fontGrid = (cur, label = 'Font') => `<details class="fontPick"${fontUI.open ? ' open' : ''}><summary><span class="fpL">${label}</span><span class="fpF" style="font-family:'${esc(cur)}', sans-serif">${esc(cur)}</span><small>${FONTS.length} choices</small></summary><div class="fontNav"><button type="button" data-page="-1" aria-label="Previous fonts">‹</button><span aria-live="polite"></span><button type="button" data-page="1" aria-label="Next fonts">›</button></div><div class="fonts fgrid" role="group" aria-label="${label}" data-cur="${esc(cur)}"></div></details>`;
function lazyFonts(box) {   // wires the picker after each render
  const pk = box.querySelector('.fontPick'); if (!pk) return; const grid = pk.querySelector('.fgrid'), nav = pk.querySelector('.fontNav'), cur = grid.dataset.cur, last = Math.ceil(FONTS.length / 10) - 1;
  let page = fontUI.page ?? Math.max(0, Math.floor(FONTS.indexOf(cur) / 10));
  const turn = (d) => { page = Math.min(last, Math.max(0, page + d)); fontUI.page = page; const a = page * 10; nav.firstElementChild.disabled = !page; nav.lastElementChild.disabled = page >= last; nav.querySelector('span').textContent = `${a + 1}–${Math.min(a + 10, FONTS.length)} of ${FONTS.length}`;
    grid.innerHTML = FONTS.slice(a, a + 10).map((f) => `<button type="button" data-f="${esc(f)}" style="font-family:'${esc(f)}', sans-serif" aria-pressed="${f === cur}">${esc(f)}</button>`).join(''); };
  nav.addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (b) { e.stopPropagation(); turn(+b.dataset.page); } });
  pk.addEventListener('toggle', () => { fontUI.open = pk.open; if (!pk.open) fontUI.page = null; });
  let t0 = null, swiped = 0;
  grid.addEventListener('touchstart', (e) => { t0 = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  grid.addEventListener('touchend', (e) => { if (!t0) return; const dx = e.changedTouches[0].clientX - t0.clientX, dy = e.changedTouches[0].clientY - t0.clientY; t0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = Date.now(); turn(dx < 0 ? 1 : -1); } }, { passive: true });
  grid.addEventListener('click', (e) => { if (Date.now() - swiped < 350) e.stopPropagation(); }, true);   // a swipe that ends on a font doesn't pick it
  turn(0);
}
/* QR inks: dark enough on the white QR square for phone cameras (contrast 7:1 or better against white) */
const QR_INKS = ['#000000', '#1c326e', '#750d3b', '#4b167d', '#075344', '#8d2300', '#323232', '#00557c'];
const LABEL_BGS = ['#ffffff', '#f6e7c8', '#ffd6ec', '#d8f5d0', '#cfe8ff', '#ffe14a', '#0d0b0b', '#4b167d', '#750d3b', '#075344'];
const hexOk = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
const QR_BGS = ['#ffffff', '#f6e7c8', '#ffd6ec', '#d8f5d0', '#cfe8ff', '#ffe14a', '#ffd0a8', '#e6defc'];
const LABEL_INKS = ['#0d0b0b', '#ffffff', '#ff3a46', '#ffe14a', '#4be36a', '#4b167d', '#075344', '#750d3b'];
const qrInk = (l) => (hexOk(l.ink) ? l.ink.toLowerCase() : '#000000'), qrBg = (l) => (hexOk(l.bg) ? l.bg.toLowerCase() : '#ffffff');
const lumOf = (h) => { const r = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((t) => (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4)); return r[0] * 0.2126 + r[1] * 0.7152 + r[2] * 0.0722; };
const ratio = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const labelInk = (bg) => (lumOf(bg) > 0.179 ? '#0d0b0b' : '#ffffff');
const panelInk = (l) => (hexOk(l.ink) ? l.ink.toLowerCase() : labelInk(hexOk(l.bg) ? l.bg : '#ffffff'));
// Phone cameras need dark modules on a light background, well apart. 4.5:1 leaves room for ink and film losing a little contrast in print.
const qrSafe = (l) => lumOf(qrInk(l)) < lumOf(qrBg(l)) && ratio(qrInk(l), qrBg(l)) >= 4.5;
const qrNote = (l) => (qrSafe(l) ? `Scans well: dark on light, ${ratio(qrInk(l), qrBg(l)).toFixed(1)}:1 contrast. Test it with your phone camera before printing.` : lumOf(qrInk(l)) >= lumOf(qrBg(l)) ? 'Phones can\'t scan this: the ink must be darker than the background. Pick a darker ink or a lighter background.' : `Too close for phones to scan (${ratio(qrInk(l), qrBg(l)).toFixed(1)}:1, needs 4.5:1). Pick a darker ink or a lighter background.`);
const labNote = (l) => { const bg = hexOk(l.bg) ? l.bg : '#ffffff', r = ratio(panelInk(l), bg); return r < 3 ? `Hard to read: the text and background are close (${r.toFixed(1)}:1). Try a darker or lighter text color.` : ''; };
const COLORS = ['#ffffff', '#0d0b0b', '#ff3a46', '#ff9a1f', '#ffe14a', '#4be36a', '#35c8ff', '#9a5bff', '#ff6cc4'];
// Dec 29 (Codex codex/sps-recovery-1229, rebuilt here): customers see color names, never hex codes (the order desk still gets exact colors)
function hueName(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return 'custom';
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (sat < 0.15 || d < 0.08) return l > 0.9 ? 'white' : l < 0.12 ? 'black' : l > 0.6 ? 'light gray' : l < 0.3 ? 'dark gray' : 'gray';
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  const n = h < 15 || h >= 345 ? 'red' : h < 40 ? 'orange' : h < 65 ? 'yellow' : h < 160 ? 'green' : h < 195 ? (l > 0.5 ? 'aqua' : 'teal') : h < 255 ? 'blue' : h < 290 ? 'purple' : 'pink';
  const base = n === 'orange' && l < 0.4 ? 'brown' : n === 'yellow' && l > 0.82 ? 'cream' : n;
  return l < 0.28 ? `dark ${base}` : l > 0.8 && base !== 'cream' ? `light ${base}` : base;
}
// Strain labels: optional THC / CBD percentages (and their sum), and an editable warning. The state texts are starting drafts only.
const WARN = {
  NY: 'For use only by adults 21 years of age or older. Keep out of reach of children and pets. Do not use if pregnant or breastfeeding. Cannabis can impair concentration, coordination and judgment. Do not operate a vehicle or machinery under the influence of cannabis.',
  GA: 'Contains hemp-derived cannabinoids. For adults 21 and older. Keep out of reach of children and pets. May cause impairment. Do not drive or operate machinery after use.',
  FL: 'For medical use only. Keep out of reach of children. Marijuana can impair concentration, coordination and judgment. Do not drive or operate machinery under its influence. There may be health risks associated with consumption.',
  CA: 'GOVERNMENT WARNING: THIS PRODUCT CONTAINS CANNABIS, A SCHEDULE I CONTROLLED SUBSTANCE. KEEP OUT OF REACH OF CHILDREN AND ANIMALS. FOR USE ONLY BY ADULTS 21 AND OLDER. DO NOT USE IF PREGNANT OR BREASTFEEDING. CANNABIS CAN IMPAIR YOUR ABILITY TO DRIVE AND OPERATE MACHINERY.',
  TX: 'Contains hemp-derived cannabinoids. For adults 21 and older. Keep out of reach of children and pets. May cause drowsiness or impairment. Do not drive or operate machinery after use.',
};
// Dec 29 (SPS-Mobile-Review-v3): every state by full name, A to Z. Picking one prints its postal code large on the strain label;
// it never decides the warning text (only an empty or untouched starting draft is swapped).
const STATES = [['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],['MD','Maryland'],['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],['MS','Mississippi'],['MO','Missouri'],['MT','Montana'],['NE','Nebraska'],['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['RI','Rhode Island'],['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VT','Vermont'],['VA','Virginia'],['WA','Washington'],['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming']].sort((a, b) => a[1].localeCompare(b[1]));
const stateOk = (c) => STATES.some(([k]) => k === c);
// v5 (Dec 29): drafts are keyed by postal code. SHOP.warningDrafts (config.js) wins over the built-in drafts above; a state without
// either gets a generic placeholder marked in the editor with a small "Generic draft" line. None of it is approved legal text.
const WARN_GENERIC = 'WARNING: Contains THC. For adults 21 and older. Keep out of reach of children and pets. May impair judgment and coordination. Do not drive or operate machinery after use.';
const ownDraft = (c) => { const v = C.warningDrafts?.[c]; return typeof v === 'string' && v.trim() ? v.trim() : WARN[c] || ''; };
const draftFor = (c) => (stateOk(c) ? ownDraft(c) || WARN_GENERIC : '');
const draftKind = (c) => (!stateOk(c) ? '' : ownDraft(c) ? 'state' : 'generic');
const draftOnly = (t) => !String(t || '').trim() || t === WARN_GENERIC || Object.values(WARN).includes(t) || Object.values(C.warningDrafts || {}).includes(t);   // empty, or a starting draft left as it was
// Picking a state fills an empty warning the customer never touched, or swaps an untouched draft. Their own text, and a warning
// they deliberately emptied (warnCleared), are kept; "Use state draft" puts the draft in on request.
function setState(l, code) { const c = stateOk(code) ? code : '', empty = !String(l.warning || '').trim(); if (empty ? !l.warnCleared : draftOnly(l.warning)) l.warning = draftFor(c); l.region = c; }
function useDraft(l) { l.warning = draftFor(l.region); delete l.warnCleared; }
const warnTouch = (l, v) => { if (String(v || '').trim()) delete l.warnCleared; else l.warnCleared = true; };
// v6 (Dec 29): one small, muted line under the warning box (never red, never printed). Real problems (potency, QR) keep their own notes.
function warnNote(l) { const c = stateOk(l.region) ? l.region : '', w = String(l.warning || '').trim(), rules = 'Check your state\u2019s requirements before printing.';
  if (!c) return w ? `Your own warning. ${rules}` : 'Pick a state for a starting draft, or write your own.';
  if (w && w !== draftFor(c)) return `Your own warning, kept if you change the state. ${rules}`;
  if (!w) return 'Left empty on purpose. Tap \u201cUse state draft\u201d to bring the draft back.';
  return draftKind(c) === 'state' ? rules : `Generic draft. ${rules}`; }
function potency(l) {   // '' = none, 'bad' = not valid, else the line printed on the label
  const f = ['thc', 'cbd'].filter((k) => String(l[k] ?? '').trim()); if (!f.length) return '';
  if (f.some((k) => !/^\d{1,3}(\.\d{1,3})?$/.test(String(l[k]).trim()) || +l[k] > 100)) return 'bad';
  const sum = f.reduce((a, k) => a + +l[k], 0); if (sum > 100) return 'bad';
  return [...f.map((k) => `${k.toUpperCase()} ${+l[k]}%`), ...(l.combined && f.length === 2 ? [`THC + CBD ${+sum.toFixed(3)}%`] : [])].join('  ·  ');
}
const potNote = (l) => { const v = potency(l); return v === 'bad' ? 'Check the percentages: numbers up to 100, and THC + CBD can\'t add up to more than 100%.' : v ? `Prints as: ${v}` : ''; };
function wrapLines(x, text, max) {   // word wrap for canvas text; a word longer than the line is split
  const out = []; let cur = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    let word = w; while (x.measureText(word).width > max && word.length > 1) { let k = word.length - 1; while (k > 1 && x.measureText(word.slice(0, k)).width > max) k--; if (cur) { out.push(cur); cur = ''; } out.push(word.slice(0, k)); word = word.slice(k); }
    const t = cur ? `${cur} ${word}` : word; if (x.measureText(t).width > max && cur) { out.push(cur); cur = word; } else cur = t;
  }
  if (cur) out.push(cur); return out;
}
const PALS = [['#12060a', '#ff3a46', '#ffb3a0'], ['#0b0715', '#8a3dff', '#ff6cc4'], ['#04140c', '#1fc35a', '#d9ff5a'], ['#04101f', '#1787ff', '#8ff0ff'], ['#1a0b02', '#ff7a1a', '#ffe14a'], ['#101010', '#777777', '#f2f2f2']];
const BGS = [['smoke', 'Smoke'], ['drip', 'Drip'], ['checker', 'Warped Checker'], ['halftone', 'Halftone'], ['camo', 'Camo'], ['topo', 'Contour'], ['liquid', 'Liquid']];

// ───────── state ─────────
// Two order paths share one form: S.my = Mylar bags, S.pr = 3D prints.
const FLOW = {
  mylar: { steps: ['sBag', 'sQty', 'sDesign', 'sForm'], names: ['Bag', 'Quantity', 'Designs', 'Your details'], unit: 'bags' },
  print: { steps: ['sModel', 'sQty', 'sColor', 'sForm'], names: ['3D print', 'Quantity', 'Colors', 'Your details'], unit: 'pieces' },
};
const MAXN = 12, side0 = () => ({ layers: [] });
const design0 = (qty) => ({ color: 'white', qty, front: side0(), back: side0(), later: false });
const color0 = (qty, parts = []) => ({ parts, qty });   // parts[n] = { i: filament number, or -1 for custom, note }
const blank = () => ({ flow: 'mylar', my: { step: 0, bag: C.bags[0].id, list: [design0(C.mylar.min)], cur: 0, side: 'front' }, pr: { step: 0, kind: '', model: '', list: [color0(C.print.min)], cur: 0, sec: 0 }, c: { reach: 'Text' } });
const TH = C.theme; if (TH) for (const [k, v] of Object.entries({ bg: TH.bg, pan: TH.panel, pan2: TH.panel2, ln: TH.line, ink: TH.ink, mut: TH.muted, red: TH.main, on: TH.on, rose: TH.soft, deep: TH.band, bink: TH.bandInk, stage: TH.stage, bar: TH.bar, bgr: [1, 3, 5].map((i) => parseInt(TH.bg.slice(i, i + 2), 16)).join(' ') })) document.documentElement.style.setProperty(`--${k}`, v);
let S = blank(), sel = -1, hist = [], last = '', busy = false, sent = null, view = '3d';
const ups = new Map();      // uploaded images: id → { file, img }
let srcs = [], extraArt = [], extra3d = [];
const F = () => (S.flow === 'print' ? S.pr : S.my), D = () => S.my.list[S.my.cur], L = () => D()[S.my.side].layers;
const total = () => F().list.reduce((a, d) => a + d.qty, 0), step = () => FLOW[S.flow].steps[F().step];
const bagOf = (id = S.my.bag) => C.bags.find((b) => b.id === id) || C.bags[0];
const KEY = 'saints-shop-draft-5';
function light() {   // the draft as localStorage keeps it: uploads can't be kept in the browser's small storage
  const keep = JSON.parse(JSON.stringify(S));
  const noFile = (l) => { if (l.brandFile) delete l.brandFile; return l.k !== 'up'; };
  for (const d of keep.my.list) for (const s of ['front', 'back']) d[s].layers = d[s].layers.filter(noFile);
  for (const c of keep.pr.list) { if (c.art?.k === 'up') delete c.art; if (c.adds) c.adds = c.adds.filter(noFile); }
  return JSON.stringify(keep);
}
function save() {
  try { localStorage.setItem(KEY, light()); } catch { /* private mode */ }
  saveDeep();
}
// Dec 29 (Codex codex/sps-recovery-1229, rebuilt here): localStorage keeps the light draft (as before); IndexedDB keeps everything,
// including saved products, uploads and their files, for 7 days. A sent order whose files didn't all arrive is kept for 3 hours so
// they can be sent again after a refresh. If something else changed the light draft, it wins and the deep copy is set aside.
const DEEP = { db: null, q: 0, ok: null };
let parked = [];   // v5: unfinished products set aside by "Start your order": [{ S, srcs, ups: [[id, { file, img }]] }]
const deepTx = (mode, fn) => new Promise((ok) => { if (!DEEP.db) return ok(null); try { const tx = DEEP.db.transaction('draft', mode), r = fn(tx.objectStore('draft')); tx.oncomplete = () => ok(r && 'result' in r ? r.result : true); tx.onabort = tx.onerror = () => ok(null); } catch { ok(null); } });
const draftNote = (ok) => { DEEP.ok = ok; const n = $('draftNote'); if (n) n.textContent = ok ? 'Your quote is saved on this device for 7 days, uploads included. A refresh won\'t lose it.' : 'This browser isn\'t keeping drafts (private browsing?). Keep this page open until you send.'; };
// Files go in as they are; a browser that can't keep files there (some private modes) gets their bytes instead.
const asBytes = new WeakMap();
const pack = (v) => { if (!(v instanceof Blob)) return v; let q = asBytes.get(v); if (!q) { q = v.arrayBuffer().then((buf) => ({ __file: 1, buf, type: v.type, name: v.name || '' }), () => null); asBytes.set(v, q); } return q; };
const unpack = (v) => (v && v.__file ? (v.name ? new File([v.buf], v.name, { type: v.type }) : new Blob([v.buf], { type: v.type })) : v);
const packAll = async (rec, bytes) => { if (!bytes) return rec; const one = (v) => pack(v);
  return { ...rec, srcs: await Promise.all(rec.srcs.map(one)), ups: await Promise.all(rec.ups.map(async ([id, f]) => [id, await one(f)])),
    basket: await Promise.all(rec.basket.map(async (it) => ({ ...it, files: await Promise.all(it.files.map(async ([n, f]) => [n, await one(f)])), pics: await Promise.all((it.pics || []).map(one)) }))),
    ...(rec.parked ? { parked: await Promise.all(rec.parked.map(async (d) => ({ ...d, srcs: await Promise.all(d.srcs.map(one)), ups: await Promise.all(d.ups.map(async ([id, f]) => [id, await one(f)])) }))) } : {}),
    ...(rec.receipt ? { receipt: { ...rec.receipt, failed: await Promise.all(rec.receipt.failed.map(async ([n, f]) => [n, await one(f)])) } } : {}) }; };
async function deepPut(rec) {   // true when kept
  for (const bytes of DEEP.bytes ? [true] : [false, true]) { const packed = await packAll(rec, bytes), ok = await deepTx('readwrite', (st) => { st.put(packed, 'current'); }).catch(() => null);
    if (ok) { DEEP.bytes = bytes; return true; } }
  return false;
}
function saveDeep() {
  if (DEEP.q) { DEEP.again = true; return; } DEEP.q = 1;
  queueMicrotask(async () => { try { if (!DEEP.db || restoring || sent || DEEP.sending) return;
    const ls = light();   // paired with this exact S: if the saved draft is changed elsewhere (another tab), that newer draft wins on reload
    const rec = { v: 1, at: Date.now(), ls, S: JSON.parse(JSON.stringify(S)), srcs: [...srcs], basket: basket.map((b) => ({ ...b })), ups: [...ups].map(([id, u]) => [id, u.file]), parked: parked.map((d) => ({ S: d.S, srcs: [...d.srcs], ups: d.ups.map(([id, u]) => [id, u.file]) })) };
    draftNote(await deepPut(rec)); } finally { DEEP.q = 0; if (DEEP.again) { DEEP.again = false; saveDeep(); } } });
}
let restoring = true;
async function restoreDeep() {
  try {
    DEEP.db = await new Promise((ok) => { const r = indexedDB.open('sps-quote', 1); r.onupgradeneeded = () => r.result.createObjectStore('draft'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); });
    if (!DEEP.db) throw Error('no db');
    const d = await deepTx('readonly', (st) => st.get('current')); let ls = null; try { ls = localStorage.getItem(KEY); } catch { /* none */ }
    if (d?.receipt && Date.now() - d.at < 3 * 3600e3) { d.receipt.failed = d.receipt.failed.map(([n, f]) => [n, unpack(f)]); return d; }   // an order whose files still need sending
    if (!d || d.receipt || Date.now() - d.at > 7 * 86400e3 || !ls) { if (d) await deepTx('readwrite', (st) => st.delete('current')); return null; }
    d.ups = (d.ups || []).map(([id, f]) => [id, unpack(f)]).filter(([, f]) => f instanceof Blob); d.srcs = (d.srcs || []).map(unpack); d.basket = (d.basket || []).map((it) => ({ ...it, files: it.files.map(([n, f]) => [n, unpack(f)]).filter(([, f]) => f instanceof Blob), pics: (it.pics || []).map(unpack) }));
    const pics = await Promise.all(d.ups.map(async ([id, file]) => { const img = new Image(); img.src = URL.createObjectURL(file); try { await img.decode(); return [id, { file, img }]; } catch { return null; } }));
    pics.filter(Boolean).forEach(([id, v]) => ups.set(id, v));
    if (d.ls === ls && d.S?.my?.list?.length && d.S?.pr?.list?.length) S = d.S;   // the full copy: uploads stay on the design
    srcs = Array.isArray(d.srcs) ? d.srcs : []; basket.push(...(d.basket || []));
    for (const p of Array.isArray(d.parked) ? d.parked : []) { if (!p?.S?.my?.list?.length || !p?.S?.pr?.list?.length) continue;   // v5: unfinished products set aside by "Start your order"
      const pu = await Promise.all((p.ups || []).map(async ([id, f]) => { const file = unpack(f); if (!(file instanceof Blob)) return null; const img = new Image(); img.src = URL.createObjectURL(file); try { await img.decode(); return [id, { file, img }]; } catch { return null; } }));
      parked.push({ S: p.S, srcs: (p.srcs || []).map(unpack), ups: pu.filter(Boolean) }); }
  } catch { DEEP.db = null; }
  finally { restoring = false; }
  return null;
}
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)); if (!o?.my?.list?.length || !o?.pr?.list?.length || !o.my.list.every((d) => d.front?.layers && d.back?.layers && d.qty > 0)) return;
    S = { ...S, ...o, my: { ...S.my, ...o.my }, pr: { ...S.pr, ...o.pr }, c: { reach: 'Text', ...o.c } };
    for (const f of [S.my, S.pr]) { f.step = Math.min(3, Math.max(0, f.step | 0)); f.cur = Math.min(f.list.length - 1, Math.max(0, f.cur | 0)); }
  } catch { /* start fresh */ }
}
function commit() { const now = JSON.stringify(S.my.list); if (now !== last) { if (last) hist.push(last); if (hist.length > 60) hist.shift(); last = now; } $('undo').disabled = !hist.length; save(); }

// ───────── images ─────────
const cache = new Map(); let redrawQ = false;
const redraw = () => { if (!redrawQ) { redrawQ = true; requestAnimationFrame(() => { redrawQ = false; paint(); }); } };
function pic(url) {
  let e = cache.get(url);
  if (!e) { e = { img: null }; const im = new Image(); if (/^https?:/.test(url)) im.crossOrigin = 'anonymous'; im.decoding = 'async'; e.ready = new Promise((ok) => { let tries = 0; im.onload = () => { e.img = im; ok(im); };
    // Dec 28: a dropped request used to be remembered for good (a brown bag with no art until reload). Retry, then forget the failure.
    im.onerror = () => { if (++tries < 3) { setTimeout(() => { im.src = `${url}${url.includes('?') ? '&' : '?'}retry=${tries}`; }, 300 * 2 ** tries);   /* a new address: WebKit won't re-request the same one */ return; } if (cache.get(url) === e) cache.delete(url); ok(null); }; }); im.src = url; cache.set(url, e); }
  return e;
}
// Premades (premades.js, written by tools/import-premades.cjs) come after the original art; cards use their small thumbs.
const PREMADES = (window.SHOP_PREMADES || []).map((p) => ({ id: p.id, name: p.name, cat: p.cat, url: p.src, thumb: p.thumb }));
// Owner-corrected names (owner.js) win over the names the site ships with; IDs never change.
const NM = window.SHOP_NAMES || { nameOf: (k, d) => d, subscribe() {} };
const named = (kind) => (x) => ({ ...x, base: x.name, name: NM.nameOf(`${kind}:${x.id}`, x.name) });
let artMemo = null, artMemoFor = null, artIdx = null;
// SPS 2077 (owner app, private preview): which designs customers can pick now. Hidden or deleted ones drop out, new uploads and
// categories come in. Without it (public hosting) the shop's own lists are used as before.
let LIVE = null;
const liveReady = fetch('__sps_catalog.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && Array.isArray(j.bags) && Array.isArray(j.lids)) { LIVE = j; artMemoFor = null; } return LIVE; }).catch(() => null);
const liveBags = (list) => {
  if (!LIVE) return list;
  const on = new Map(LIVE.bags.map((b) => [b.id, b]));
  const ups = LIVE.bags.filter((b) => b.upload && /^bag-[0-9a-f-]{36}$/.test(b.id) && /^\/sps-assets\/bag-[0-9a-f-]{36}$/.test(b.url)).map((b) => ({ id: b.id, name: b.name, cat: b.cat || 'New', ...(b.cats ? { cats: b.cats } : {}), url: b.url, thumb: b.thumb }));
  return [...ups, ...list.filter((a) => on.has(a.id)).map((a) => (on.get(a.id).cat ? { ...a, cat: on.get(a.id).cat, ...(on.get(a.id).cats ? { cats: on.get(a.id).cats } : {}) } : a))];
};
const artList = () => { if (artMemoFor !== extraArt) { artMemoFor = extraArt; artMemo = [...extraArt.filter((a) => !isLid(a.id)), ...liveBags([...C.art.map(([id, name, cat]) => ({ id, name, cat, url: `art/${id}.webp`, thumb: `art/th/${id}.webp` })), ...PREMADES]), ...BGS.map(([id, name]) => ({ id: `bg:${id}`, name, cat: 'Backgrounds' }))].map(named('art')); artIdx = new Map(); for (const a of artMemo) if (!artIdx.has(a.id)) artIdx.set(a.id, a); } return artMemo; };
const artOf = (id) => (artList(), artIdx.get(id));
// Lunchables lid designs (lunchables-only/catalog.json, Codex lids.py): their own list, only ever offered for the Lunchables lid.
let LIDS = [], lidIdx = new Map();
const isLid = (id) => String(id).startsWith('lid-');
const lidList = () => LIDS.map(named('art'));
const lidOk = (model, id) => { try { checkSel(model, id, LIDS); return true; } catch { return false; } };
const checkSel = (model, id, lids) => { if (isLid(id) && (model !== 'snack-box' || !lids.some((a) => a.id === id))) throw Error('This design is only for Lunchables lids'); };   // = store.mjs checkSelection
const art3dOf = (id) => (isLid(id) ? (S.flow === 'print' && lidOk(S.pr.model, id) ? named('art')(lidIdx.get(id)) : null) : artOf(id));
const lidsReady = Promise.all([fetch('lunchables-only/catalog.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []), liveReady]).then(([l, live]) => {
  const okUrl = (u, t) => /^\/?lunchables-only\/lid-[0-9a-f]{20}\.(png|webp)$/.test(u) || /^\/sps-assets\/lid-[0-9a-f-]{36}(\.webp)?$/.test(u);
  if (live) l = live.lids.map((a) => ({ ...a, surface: 'lunchables-lid' }));   // SPS 2077 decides which lid designs show (names, hide, delete, uploads)
  LIDS = (Array.isArray(l) ? l : []).filter((a) => a && a.surface === 'lunchables-lid' && /^lid-([0-9a-f]{20}|[0-9a-f-]{36})$/.test(a.id) && okUrl(a.url) && okUrl(a.thumb));
  lidIdx = new Map(LIDS.map((a) => [a.id, a])); return LIDS;
}).catch(() => []);
const artUrl = (a, th) => (th && a.thumb ? a.thumb : a.url);
function noise(seed) {
  const g = new Float32Array(65536); let s = seed; for (let i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; g[i] = s / 0x7fffffff; }
  const at = (x, y) => g[((y & 255) << 8) | (x & 255)], n = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) + (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q; };
  return (x, y) => n(x, y) * 0.6 + n(x * 2.1 + 9, y * 2.1) * 0.28 + n(x * 4.3, y * 4.3 + 5) * 0.12;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const bgCache = new Map();
function bgPic(id, pal, tint) {   // Dec 29 (Codex codex/sps-artwork-1229): tint = [base, pattern, accent] custom colors; the pattern itself never changes
  const ok3 = Array.isArray(tint) && tint.length === 3 && tint.every(hexOk), key = JSON.stringify([id, pal, ok3 ? tint : null]); if (bgCache.has(key)) return bgCache.get(key);
  if (bgCache.size >= 12) bgCache.delete(bgCache.keys().next().value);   // each is an 800 × 1000 canvas: keep only the recent ones
  const W = 800, H = 1000, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), [a, b, d] = ok3 ? tint : PALS[pal] || PALS[0];
  x.fillStyle = a; x.fillRect(0, 0, W, H);
  if (['camo', 'topo', 'liquid', 'smoke'].includes(id)) {
    const n = noise(id.length * 977 + 31), im = x.createImageData(W, H), A = rgb(a), B = rgb(b), E = rgb(d), mix = (p, q, t) => p + (q - p) * t, st = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 4) {
      const u = i / 130, v = j / 130; let r, t1, t2;
      if (id === 'camo') { const m = n(u, v), k = n(u + 40, v + 17); t1 = st(0.495, 0.503, m); t2 = st(0.565, 0.573, k); r = [0, 1, 2].map((q) => mix(mix(A[q], B[q] * 0.75, t1), E[q], t2)); }
      else if (id === 'topo') { const m = n(u * 0.75, v * 0.75) * 15, f = Math.abs(m - Math.round(m)); t1 = 1 - st(0.05, 0.11, f); r = [0, 1, 2].map((q) => mix(mix(A[q], B[q], 0.12), Math.round(m) % 4 === 0 ? E[q] : B[q], t1)); }
      else if (id === 'liquid') { const w = n(u * 0.6, v * 0.6) * 7, m = Math.sin((n(u * 0.7 + w * 0.5, v * 0.7 + w * 0.3) * 5 + w * 0.5) * 6.283) * 0.5 + 0.5; t1 = st(0.15, 0.6, m); t2 = st(0.82, 0.99, m); r = [0, 1, 2].map((q) => mix(mix(A[q], B[q], t1), E[q], t2)); }
      else { const w = n(u * 0.5, v * 0.42) * 3.2, m = n(u * 0.6 + w, v * 0.42 + w * 1.6); t1 = st(0.36, 0.72, m); t2 = st(0.56, 0.84, m) * 0.8; r = [0, 1, 2].map((q) => mix(mix(A[q], B[q], t1), E[q], t2)); }
      im.data[o] = r[0]; im.data[o + 1] = r[1]; im.data[o + 2] = r[2]; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  } else if (id === 'drip') {
    const run = (col, base, amp, wd, sd) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); let s = sd; for (let i = 0; i <= W; i += wd) { s = (s * 16807) % 2147483647; const y = base + (s / 2147483647) * amp, r = wd * 0.36; x.lineTo(i, y - r); x.arc(i + r, y - r, r, Math.PI, 0, true); const g = (wd - 2 * r) / 2; x.lineTo(i + 2 * r, base * 0.62 + g); x.arc(i + 2 * r + g, base * 0.62 + g, g, Math.PI, 0); } x.lineTo(W, 0); x.fill(); };
    run(b, 420, 420, 92, 77); run(d, 190, 250, 70, 1234);
  } else if (id === 'checker') {
    const n = 11, p = (i, j) => [i * W / n + 34 * Math.sin(j * 0.75) + 14 * Math.sin(i * 1.3 + j), j * W / n + 30 * Math.sin(i * 0.8 + 1)];
    for (let j = -1; j < 16; j++) for (let i = -1; i < n + 1; i++) if ((i + j) & 1) { x.fillStyle = (i * 3 + j) % 4 === 0 ? d : b; x.beginPath(); for (const [q, w] of [[0, 0], [1, 0], [1, 1], [0, 1]]) x.lineTo(...p(i + q, j + w)); x.fill(); }
  } else {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, d); g.addColorStop(1, b); x.fillStyle = g;
    for (let j = 0; j < 54; j++) for (let i = -1; i < 44; i++) { const X = i * 20 + (j & 1) * 10, Y = j * 20, r = 15 * Math.pow(Math.min(1, Math.max(0, Y / H * 0.75 + 0.3 * Math.sin(X / 150 + Y / 210))), 0.9); if (r > 0.6) { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); } }
  }
  bgCache.set(key, c); return c;
}

// ───────── drawing a bag ─────────
// Layer spots are fractions of the bag, so the same design draws at any size.
const srcOf = (l) => l.wallImage || (l.k === 'up' ? ups.get(l.id)?.img : l.k === 'lib' ? (l.id.startsWith('bg:') ? bgPic(l.id.slice(3), l.pal || 0, l.tint) : artOf(l.id) ? pic(artUrl(artOf(l.id), l.th)).img : null) : null);
const meas = document.createElement('canvas').getContext('2d');
function boxOf(l, W, H) {
  if (l.k === 'text') { meas.font = `${fontW(l.font)} 100px "${l.font}", sans-serif`; const h = l.s * 0.15 * H, ls = String(l.t || ' ').split('\n');
    const k = Math.max(0.01, ...ls.map((t) => { const m = meas.measureText(t); return Math.max(m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0)); })) / 100;   // swashes and drips reach past the advance width
    const fs = Math.min(h, (W * 0.9) / (k + (l.o ? 0.16 : 0)), (H * 0.88) / (1.25 * ls.length)); return { w: k * fs, h: fs * 1.25 * ls.length, fs }; }
  if (l.k === 'qr') { const s = 0.24 * Math.min(W, H) * l.s; return { w: s, h: s }; }
  if (l.k === 'panel') { const w = Math.min(0.8 * W, H * 0.68) * l.s; return { w, h: w * 0.92 }; }
  const im = srcOf(l), r = im ? im.width / im.height : 0.8;
  if (l.fill) { const w = (l.contain ? Math.min : Math.max)(W, H * r) * l.s; return { w, h: w / r }; }
  const w = Math.min(0.6 * W, 0.6 * H * r) * l.s; return { w, h: w / r };
}
function drawLayer(x, l, W, H) {
  const { w, h, fs } = boxOf(l, W, H); x.save(); x.translate(l.x * W, l.y * H); x.rotate((l.r || 0) * Math.PI / 180);
  if (l.k === 'text') {
    x.font = `${fontW(l.font)} ${fs}px "${l.font}", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    String(l.t).split('\n').forEach((t, i, a) => { const y = (i - (a.length - 1) / 2) * fs * 1.25; if (l.o) { x.strokeStyle = l.o; x.lineWidth = fs * 0.16; x.strokeText(t, 0, y); } x.fillStyle = l.c; x.fillText(t, 0, y); });
  } else if (l.k === 'qr') {
    x.fillStyle = qrBg(l); x.fillRect(-w / 2, -h / 2, w, h);
    if (!l.t) { x.strokeStyle = '#0d0b0b'; x.lineWidth = w * 0.02; x.setLineDash([w * 0.06, w * 0.04]); x.strokeRect(-w * 0.43, -h * 0.43, w * 0.86, h * 0.86); x.fillStyle = '#0d0b0b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${w * 0.13}px Anton, sans-serif`; x.fillText('Your QR here', 0, 0); }
    else try { const q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(l.t || ' ')), 'Byte'); q.make(); const n = q.getModuleCount(), span = w * Math.min(122, Math.max(45, +(l.inner || 100))) / 100, u = span / (n + 8); if (span > w) x.fillRect(-span / 2, -span / 2, span, span); x.fillStyle = qrInk(l); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (q.isDark(j, i)) x.fillRect(-span / 2 + (i + 4) * u, -span / 2 + (j + 4) * u, u + 0.4, u + 0.4); } catch { /* too long */ }
  } else if (l.k === 'panel') {
    const bg = hexOk(l.bg) ? l.bg : '#ffffff', ink = panelInk(l), sf = FONTS.includes(l.font) ? l.font : 'Anton';
    const p = w * 0.06; x.fillStyle = bg; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, w * 0.04); x.fill(); x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    // Dec 29 (v3): the customer's brand logo sits in the upper-right corner; the state's postal code is printed large and bold beside it
    // (or in that corner when there's no logo). The brand and strain lines shrink to stay clear of both.
    const logo = l.brandFile ? ups.get(l.brandFile)?.img : null, code = stateOk(l.region) ? l.region : '';
    // v5: the logo scales on its own (40-115 %); the code sits just left of it. The code is two plain bold capitals on a white plate,
    // drawn one at a time in their own cells (never squeezed, never touching, no inherited outline, shadow or decorative font).
    const L = w * 0.21 * Math.min(1.15, Math.max(0.4, (+l.brandSize || 100) / 100)), cy = -h / 2 + w * 0.165;
    if (logo) { const k = L / Math.max(logo.width, logo.height); x.drawImage(logo, w / 2 - p - L / 2 - (logo.width * k) / 2, cy - (logo.height * k) / 2, logo.width * k, logo.height * k); }
    // v6 (Dec 29): the state code is two bold black letters, each with a thin white outline, on a transparent background (no plate,
    // no state name). Letters are placed by their measured ink edges with one fixed gap, so every pair (NY, LA, WY, MA…) reads as two
    // letters at the same spacing. Drawn in a clean context state, so no outline, shadow or font from other layers carries over.
    let plate = 0;
    if (code) { const face = 'Arial, Helvetica, sans-serif', lw = Math.max(w * 0.009, 3), gap = Math.max(w * 0.016, lw * 2 + 2); let sz = w * 0.137;
      x.save(); x.setLineDash([]); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
      x.textAlign = 'left'; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = '0px'; if ('fontKerning' in x) x.fontKerning = 'none';
      const ms = () => { x.font = `700 ${sz}px ${face}`; return [...code].map((ch) => { const m = x.measureText(ch); return { ch, l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent }; }); };
      let g = ms(), inkW = g.reduce((a, c) => a + c.l + c.r, 0) + gap * (g.length - 1);
      const maxW = w * 0.3; if (inkW > maxW) { sz *= maxW / inkW; g = ms(); inkW = g.reduce((a, c) => a + c.l + c.r, 0) + gap * (g.length - 1); }
      plate = inkW + lw * 2; const right = w / 2 - p - (logo ? L + w * 0.025 : 0) - lw, base = cy + Math.max(...g.map((c) => c.up)) / 2;
      x.lineJoin = 'round'; x.miterLimit = 2; x.lineWidth = lw; x.strokeStyle = '#ffffff'; x.fillStyle = '#101018';
      let at = right - inkW; for (const c of g) { const ox = at + c.l; x.strokeText(c.ch, ox, base); x.fillText(c.ch, ox, base); at += c.l + c.r + gap; }
      x.restore(); }
    const room = w - 2 * p - (logo ? L + w * 0.03 : 0) - (code ? plate + w * 0.03 : 0);
    const fit = (t, y, size, f, max = room) => { x.font = `${size}px ${f}`; const m = x.measureText(t).width; if (m > max) x.font = `${size * max / m}px ${f}`; x.fillText(t, -w / 2 + p, y); };
    fit((l.brand || 'Your brand').toUpperCase(), -h / 2 + w * 0.13, w * 0.075, 'Anton, sans-serif'); fit(l.strain || 'Strain name', -h / 2 + w * 0.27, w * 0.125, `"${sf}", Anton, sans-serif`);
    fit(`${l.type || 'Indica / Sativa / Hybrid'}   ·   NET WT ${l.wt || '3.5 g'}`, -h / 2 + w * 0.35, w * 0.052, 'Rajdhani, sans-serif', w - 2 * p);
    x.lineWidth = w * 0.006; x.strokeStyle = ink; const y0 = -h / 2 + w * 0.4, hh = h - w * 0.4 - p; x.setLineDash([w * 0.02, w * 0.015]); x.strokeRect(-w / 2 + p, y0, w - 2 * p, hh); x.setLineDash([]);
    const pot = potency(l), wt = String(l.warning || '').trim();
    if ((pot && pot !== 'bad') || wt) {
      x.textAlign = 'left'; x.fillStyle = ink; const lx = -w / 2 + p + w * 0.025, iw = w - 2 * p - w * 0.05; let y = y0 + w * 0.012;
      if (pot && pot !== 'bad') { const sz = w * 0.05; x.font = `700 ${sz}px Rajdhani, sans-serif`; const m = x.measureText(pot).width; if (m > iw) x.font = `700 ${sz * iw / m}px Rajdhani, sans-serif`; y += sz; x.fillText(pot, lx, y); y += w * 0.012; }
      if (wt) { const room = y0 + hh - y - w * 0.018; let sz = w * 0.042, lines = [];
        for (; sz > w * 0.01; sz *= 0.93) { x.font = `${sz}px Rajdhani, sans-serif`; lines = wrapLines(x, wt, iw); if (lines.length * sz * 1.1 <= room) break; }
        lines.forEach((t, i) => x.fillText(t, lx, y + sz * (i + 1) * 1.1 - sz * 0.1)); }
    } else { x.textAlign = 'center'; x.font = `${w * 0.05}px Rajdhani, sans-serif`; x.fillStyle = ink; x.globalAlpha = 0.75; x.fillText('Space for your state warning', 0, y0 + hh / 2 - w * 0.01); x.fillText('and test label', 0, y0 + hh / 2 + w * 0.05); }
  } else { const im = srcOf(l); if (im) x.drawImage(im, -w / 2, -h / 2, w, h); else { x.fillStyle = '#3a1a1a'; x.fillRect(-w / 2, -h / 2, w, h); } }
  x.restore();
}
// The printed area sits inside the bag with a blank edge all around, and its corners follow the bag.
// flat = the print file: the whole square artwork, no edge, no curved corners, nothing but the art.
const TRIM = 0.028, CURVE = 0.05;
function drawBag(cv, W, { color = 'white', layers = [], bag = S.my.bag, flat = false, plain = false, pick = -1 }) {
  const b = bagOf(bag), H = Math.round(W * b.h / b.w), x = cv.getContext('2d'); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  x.clearRect(0, 0, W, H); if (flat) { for (const l of layers) drawLayer(x, l, W, H); return; }
  const m = TRIM * Math.min(W, H), k = [W - 2 * m, H - 2 * m], r = CURVE * Math.min(W, H);
  x.save(); x.beginPath(); x.roundRect(0, 0, W, H, r * 0.8); x.clip(); x.fillStyle = color === 'black' ? '#141212' : '#f4f2f1'; x.fillRect(0, 0, W, H);
  x.save(); x.beginPath(); x.roundRect(m, m, k[0], k[1], r); x.clip(); x.translate(m, m); for (const l of layers) drawLayer(x, l, k[0], k[1]); x.restore();
  if (!plain) { const s = pic(b.w > b.h ? 'shade-side.webp' : 'shade-std.webp').img; if (s) x.drawImage(s, 0, 0, W, H); }
  x.restore();
  const l = layers[pick]; if (l && !(l.fill && l.s <= 1.001 && !l.r)) { const q = boxOf(l, ...k); x.save(); x.translate(m + l.x * k[0], m + l.y * k[1]); x.rotate((l.r || 0) * Math.PI / 180); for (const [c, w] of [['#0c0606', W / 90], ['#ff3a46', W / 180]]) { x.strokeStyle = c; x.lineWidth = w; x.strokeRect(-q.w / 2 - 6, -q.h / 2 - 6, q.w + 12, q.h + 12); } x.restore(); }
}
const artLayer = (id) => ({ k: 'lib', id, x: 0.5, y: 0.5, s: 1, r: 0, fill: 1, ...(id.startsWith('bg:') ? { pal: 0 } : {}) });
const artReady = (id, th) => Promise.all([pic('shade-std.webp').ready, pic('shade-side.webp').ready, ...(artOf(id)?.url ? [pic(artUrl(artOf(id), th)).ready] : [])]);

// ───────── 3D ─────────
let v3p = null, gl = true;   // the 3D engine loads the first time it's needed
// Dec 29: the engine download gives up after 15 s (and is tried again next time) instead of waiting forever on a stalled connection.
// v7 (Dec 30): the engine gets three tries (300 ms, then 600 ms apart) before the site falls back to pictures
const need3d = async () => { for (let i = 0; i < 3; i++) { if (await start3d()) return true; await new Promise((r) => setTimeout(r, 300 * (i + 1))); } return false; };
const start3d = () => (v3p ||= new Promise((ok) => { const go = () => { try { const on = !!window.V3.start(); if (on) window.V3.onart = tapArt; ok(on); } catch { ok(false); } }; if (window.V3) return go();
  const t = document.createElement('script'), late = setTimeout(() => { t.remove(); ok(false); }, 15000); t.src = 'view3d.js?v=1230c'; t.onload = () => { clearTimeout(late); go(); }; t.onerror = () => { clearTimeout(late); t.remove(); ok(false); }; document.head.append(t); }).then((r) => { if (!r) v3p = null; return (gl = r); }));
const within = (job, ms, what) => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what} took too long`)), ms); })]).finally(() => clearTimeout(t)); };
// a blank picture is never accepted as a preview: transparent everywhere = nothing was drawn (lost WebGL context, model not in yet)
const blankCv = (c) => { try { const t = document.createElement('canvas'); t.width = t.height = 32; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 12) return false; return true; } catch { return false; } };
// v7 (Dec 30): the angle each product is first seen from (cards, posters and the live viewer), matched to Saint's photos
const VIEWS = { backpack: { yaw: 0, pitch: 0.16 }, 'lv-backpack-v1': { yaw: 0.8, pitch: 0.3 }, 'glock-lighter-case': { yaw: 0, pitch: 0.08 }, xanax: { yaw: 0, pitch: 0.22 }, kaws: { yaw: 0.15, pitch: 0.18 }, 'sour-patch-kids': { yaw: 0.15, pitch: 0.18 }, 'lv-lighter-case': { yaw: 0.25, pitch: 0.2 } };
const models = () => [...extra3d, ...C.models.map(([id, name, cat]) => ({ id, name, cat, url: `models/${id}.bin?v=1230c`, ...(VIEWS[id] ? { view: VIEWS[id] } : {}) }))].map(named('model')), modelOf = (id) => models().find((m) => m.id === id);
let thumbs = Promise.resolve();
const nameI = (n) => Math.max(0, C.colors.findIndex((c) => c[0] === n)), secsOf = {};   // section names per model, once it has loaded
const lookOf = (id, n = 8) => { const l = C.looks[id]; return Array.from({ length: n }, (_, i) => (l ? nameI(l[i % l.length]) : i % 2 ? 1 : 0)); }, hexes = (id) => lookOf(id).map((i) => C.colors[i][1]);
const thumb3d = (m, c, color = hexes(m.id), art = null) => {   // the poster shows at once; the live render replaces it (kept if it fails)
  const tkey = !art && c.width === 240 && /^models\//.test(m.url || '') ? `sps-th2-${m.url}-${color.join('')}` : null;   // grid thumbnails are kept for this visit
  if (tkey && !c.dataset.drawn) try { const u = sessionStorage.getItem(tkey); if (u) { const im = new Image(); im.onload = () => { if (c.dataset.drawn) return; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.dataset.drawn = '1'; c.style.background = ''; c.classList.remove('ld'); }; im.src = u; return Promise.resolve(); } } catch { /* no storage */ }
  const poster = c.id === 'kCus' ? 'custom' : C.models.some((x) => x[0] === m.id) ? m.id : ''; if (poster && !c.dataset.drawn) c.style.background = `url("models/posters/${poster}.webp?v=1230c") center / contain no-repeat`;   // v5: the custom choice has its own poster
  const stamp = {}; c._preview = stamp; if (!c.dataset.drawn) c.classList.add('ld'); c.classList.remove('nopv');
  // v6 (Dec 29): a grid card in the model's own colors is its poster, painted straight into the card. No model download and no
  // WebGL work for browsing; the interactive model loads only for the product picked. If the poster can't load, it renders live.
  if (poster && !art && (poster === 'custom' || (c.width === 240 && color.join() === hexes(m.id).slice(0, color.length).join()))) {
    const im = new Image(); im.decoding = 'async';
    return new Promise((ok) => { im.onload = () => { if (c._preview === stamp) { const x = c.getContext('2d'), k = Math.min(c.width / im.width, c.height / im.height); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, (c.width - im.width * k) / 2, (c.height - im.height * k) / 2, im.width * k, im.height * k); c.dataset.drawn = '1'; c.dataset.poster = '1'; c.style.background = ''; c.classList.remove('ld'); } ok(); };
      // v7 (Dec 30): a poster that fails is fetched again (after the connection returns, if it dropped) before falling back to a
      // live 3D render, so browsing never competes with the product being viewed for downloads
      let again = 0; im.onerror = () => { if (c._preview !== stamp) return ok(); if (navigator.onLine === false) { addEventListener('online', () => { im.src = `models/posters/${poster}.webp?v=1230c&r=${Date.now()}`; }, { once: true }); return; }
        if (again++ < 2) { setTimeout(() => { im.src = `models/posters/${poster}.webp?v=1230c&r=${Date.now()}`; }, 500 * again); return; } c.dataset.noposter = '1'; ok(thumb3dLive(m, c, color, art, poster, stamp)); }; im.src = `models/posters/${poster}.webp?v=1230c`; }); }
  return thumb3dLive(m, c, color, art, poster, stamp); };
const thumb3dLive = (m, c, color, art, poster, stamp) => {
  const tkey = !art && c.width === 240 && /^models\//.test(m.url || '') ? `sps-th2-${m.url}-${color.join('')}` : null;
  // Dec 29: a render that comes out blank (iOS dropped the WebGL context) is thrown away and tried again; the poster stays meanwhile.
  // Before, a blank render cleared the poster and was marked done for good: the empty thumbnails on the owner's iPhone.
  const attempt = (i) => (thumbs = thumbs.then(async () => {
    if (c._preview !== stamp || !c.isConnected) return;
    if (!(await need3d())) throw Error('Viewer unavailable');
    const keep = document.createElement('canvas'); keep.width = c.width; keep.height = c.height; if (c.dataset.drawn) keep.getContext('2d').drawImage(c, 0, 0);
    await within(window.V3.thumb(art ? { ...m, art, view: VIEW[m.id] } : m, c, color), 20000, 'Model');
    if (blankCv(c)) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (c.dataset.drawn) x.drawImage(keep, 0, 0); throw Error('Blank render'); }
    c.style.background = ''; c.dataset.drawn = '1'; c.classList.remove('ld');
    if (tkey) try { sessionStorage.setItem(tkey, c.toDataURL('image/webp', 0.85)); } catch { /* full */ }
  }).catch(() => { if (c._preview !== stamp) return; if (i < 4) setTimeout(() => attempt(i + 1), 400 * 2 ** i); else { c.classList.remove('ld'); if (!c.dataset.drawn && !poster) c.classList.add('nopv'); } }));
  return attempt(0); };
const storeMod = () => (storeMod.p ||= import('./store.mjs?v=1228b').catch((e) => { storeMod.p = null; throw e; }));
async function syncDrag() {   // dragBox (store.mjs) on each stage whose 3D view is showing; off again for the flat bag editor
  let mod; try { mod = await storeMod(); } catch { return; }
  for (const id of ['v3m', 'v3c', 'v3b']) {
    const v = $(id), st = v.closest('.stage') || v, cv = v.querySelector('canvas'), want = !!cv && !v.hidden;
    if (want && st._bound !== cv) { st._unbind?.(); st._unbind = mod.dragBox(st, cv); st._bound = cv; cv.style.touchAction = 'none'; }
    else if (!want && st._unbind) { st._unbind(); st._unbind = null; st._bound = null; }
  }
}
let bagRun = 0;   // Dec 29 (v3): the 3D bag waits for its fonts and pictures, and a newer request (another design or side) wins
async function show3dBag(spin) {
  const run = ++bagRun, design = D(), layers = [...design.front.layers, ...design.back.layers];
  await Promise.all([needFonts(layers), ...layers.filter((l) => l.k === 'lib' && !l.id.startsWith('bg:')).map((l) => artReady(l.id))]).catch(() => {});
  if (run !== bagRun || design !== D()) return;
  if (!(await need3d())) { view = 'edit'; modes(); paint(); return; }
  if (run !== bagRun || design !== D() || step() !== 'sDesign' || view !== '3d' || $('v-order').hidden) return; const b = bagOf();
  window.V3.mount($('v3b'), 'Your bag in 3D. Drag to turn it.'); syncDrag();
  window.V3.bag(b, b.w > b.h ? 'normal-side.jpg' : 'normal-std.jpg', (c, s) => drawBag(c, b.w > b.h ? 1280 : 1024, { color: design.color, layers: design[s].layers, plain: true })); if (spin !== undefined) window.V3.face(S.my.side, spin);
}
const GRAY_POSTER = new Set(['barrel-bottle', 'glock-lighter-case', 'kaws', 'lv-lighter-case', 'sour-patch-kids', 'xanax', 'custom-lighter-case', 'lean-bottle-lighter-case']);   // v6 models ship a neutral poster
async function show3dModel(host, id, color = hexes(id)) {
  const hostEl = $(host), m = modelOf(id); if (!id || !m || !hostEl) return; const turn = (hostEl.dataset.turn = String(+(hostEl.dataset.turn || 0) + 1));
  // Dec 29: a visible loading line and, if it can't load, a Retry button (Codex: timeouts and retry). Never a silent blank stage.
  let msg = hostEl.querySelector('.v3msg'); if (!msg) { msg = document.createElement('p'); msg.className = 'v3msg'; msg.setAttribute('role', 'status'); hostEl.append(msg); }
  msg.hidden = false; msg.innerHTML = `<span>Loading ${esc(m.name)}…</span>`;
  let po = hostEl.querySelector('img.poster'); if (!po) { po = document.createElement('img'); po.className = 'poster'; po.alt = ''; po.setAttribute('aria-hidden', 'true'); po.decoding = 'async'; hostEl.append(po); }
  // v6: in the model's own colors the poster matches; in the customer's colors a neutral gray one shows until the model is drawn
  const own = color.join() === hexes(id).slice(0, color.length).join(), plain = `models/posters/${id}.webp?v=1230c`;
  po.onerror = () => { if (!own && po.src.includes('-custom')) po.src = plain; else po.hidden = true; }; po.src = own || !GRAY_POSTER.has(id) ? plain : `models/posters/${id}-custom.webp?v=1230c`; po.hidden = false;
  // v7 (Dec 30): with no connection, say so and pick up again the moment it's back (no manual refresh)
  const resume = () => { if (hostEl.dataset.turn === turn && !$('v-order').hidden) { hostEl._fails = 0; show3dModel(host, id, color); } };
  if (navigator.onLine === false) { msg.innerHTML = `<span>Waiting for your connection to load ${esc(m.name)}…</span>`; addEventListener('online', resume, { once: true }); return; }
  const fail = (why) => { if (hostEl.dataset.turn !== turn || $('v-order').hidden) return; if (navigator.onLine === false) { msg.innerHTML = `<span>Waiting for your connection to load ${esc(m.name)}…</span>`; addEventListener('online', resume, { once: true }); return; } const n = (hostEl._fails = (hostEl._fails || 0) + 1);
    if (n <= 3) { msg.innerHTML = `<span>Still loading ${esc(m.name)}…</span>`; setTimeout(() => { if (hostEl.dataset.turn === turn && !$('v-order').hidden) show3dModel(host, id, color); }, 700 * 2 ** n); return; }
    msg.innerHTML = `<span>${esc(m.name)} didn't load in 3D${why ? ` (${esc(why)})` : ''}.</span><button type="button" class="btn line v3retry">Retry</button>`;
    msg.querySelector('button').onclick = () => { hostEl._fails = 0; show3dModel(host, id, color); }; };
  try {
    if (!(await need3d())) throw new Error('3D isn\'t available on this browser');
    if (hostEl.dataset.turn !== turn || $('v-order').hidden) return;   // a newer pick or another page took over
    window.V3.mount(hostEl, `${m.name} in 3D. Drag to turn it.`); syncDrag(); const cv = hostEl.querySelector('canvas'); if (cv) cv.style.visibility = 'hidden';
    await within(window.V3.model(m, color), 25000, 'Model'); if (hostEl.dataset.turn !== turn) return;
    secsOf[id] = await window.V3.sections(m);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); if (hostEl.dataset.turn !== turn) return;
    const live = hostEl.querySelector('canvas');
    if (window.V3.lost?.() || (live && hostEl.offsetParent && blankCv(live))) throw new Error('blank picture');
    po.hidden = true; if (live) live.style.visibility = ''; msg.hidden = true; hostEl._fails = 0;
  } catch (e) { fail(/took too long/.test(e.message) ? 'slow connection' : ''); } }
// back on screen, resized, or restored from the back/forward cache: redraw any viewer or card that hasn't drawn yet
function revive3d() {
  if ($('v-order').hidden) return; const lost = !!window.V3?.lost?.();   // lost: iOS dropped the WebGL context while we were away
  if (S.flow !== 'print') { if (lost && step() === 'sDesign' && view === '3d') show3dBag(); window.V3?.kick?.(); return; }
  for (const id of ['v3m', 'v3c']) { const v = $(id), po = v.querySelector('img.poster'); if (!v.hidden && v.offsetParent && (lost || po && !po.hidden || !v.querySelector('canvas'))) { v._fails = 0; (id === 'v3m' ? picked : showCombo)(); } }
  if (step() === 'sModel' && [...document.querySelectorAll('#kPre,#kCus,#mGrid canvas')].some((c) => !c.dataset.drawn && c.offsetParent)) render();
  window.V3?.kick?.();
}
addEventListener('pageshow', revive3d); addEventListener('v3-lost', () => revive3d()); document.addEventListener('visibilitychange', () => { if (!document.hidden) revive3d(); });
{ let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(revive3d, 300); }); }

// ───────── art grids ─────────
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); fillCard(e.target); } }, { rootMargin: '500px' }) : null;
async function fillCard(c) {   // never draws a plain bag in place of missing art: shows a retry tile instead (Codex shopfix, ported)
  const id = c.dataset.art;
  if (isLid(id)) { const a = lidIdx.get(id), im = a && await pic(a.thumb).ready; if (!c.isConnected) return; const x = c.getContext('2d'); x.fillStyle = '#171122'; x.fillRect(0, 0, c.width, c.height); if (im) { const k = Math.min(c.width / im.naturalWidth, c.height / im.naturalHeight); x.drawImage(im, (c.width - im.naturalWidth * k) / 2, (c.height - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); } return; }
  try {
    const v = await artReady(id, true); if (!c.isConnected || c.dataset.art !== id) return;
    if (!id.startsWith('bg:') && artOf(id)?.url && !v[2]) throw Error('Missing art');
    drawBag(c, 360, { layers: [{ ...artLayer(id), th: 1 }], bag: C.bags[0].id });
  } catch {
    if (!c.isConnected) return; const x = c.getContext('2d'); x.fillStyle = '#171122'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff'; x.font = '20px system-ui'; x.textAlign = 'center'; x.fillText('Tap to retry artwork', c.width / 2, c.height / 2);
    c.closest('button')?.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); fillCard(c); }, { capture: true, once: true });
  }
}
const cards = (list) => list.map((a) => `<button class="card" data-use="${esc(a.id)}"><canvas data-art="${esc(a.id)}" width="360" height="450"></canvas><span data-key="art:${esc(a.id)}" data-base="${esc(a.base)}">${esc(a.name)}</span></button>`).join('');
const watch = (root) => root.querySelectorAll('canvas[data-art]').forEach((c) => (io ? io.observe(c) : fillCard(c)));
const chipRow = (box, list, cur) => { $(box).innerHTML = list.map((c) => `<button data-cat="${esc(c)}" aria-pressed="${c === cur}">${esc(c)}</button>`).join(''); };
let cat = 'All', mcat = 'All';
// Grids show a page of cards at a time, so a phone never holds hundreds of bag canvases at once.
const PAGE = 24, shown = {};
function grid(box, chips, q = '', more = false) {
  const lids = box === 'pickGrid' && pickFor === '3d' && S.pr.model === 'snack-box', src = lids ? lidList() : artList();
  $('pickT').textContent = lids ? 'Lunchables lid designs' : 'Pick your art';
  chipRow(chips, lids ? ['All'] : ['All', ...new Set([...C.cats, ...artList().flatMap((a) => a.cats || [a.cat])].filter((c) => c && c !== 'Backgrounds' && artList().some((a) => a.cat === c || a.cats?.includes(c)))), ...(C.cats.includes('Backgrounds') ? ['Backgrounds'] : [])], cat);
  const qq = q.trim().toLowerCase(), list = src.filter((a) => (cat === 'All' || a.cat === cat || a.cats?.includes(cat)) && (a.name.toLowerCase().includes(qq) || a.id.toLowerCase().includes(qq) || a.base.toLowerCase().includes(qq)));
  const from = more ? shown[box] : 0; shown[box] = Math.min(list.length, from + PAGE);
  const left = list.length - shown[box], btn = left > 0 ? `<button type="button" class="btn line fit more" data-more="1">Show more designs (${left} left)</button>` : '';
  if (more) { $(box).querySelector('[data-more]')?.remove(); $(box).insertAdjacentHTML('beforeend', cards(list.slice(from, shown[box])) + btn); } else $(box).innerHTML = cards(list.slice(0, shown[box])) + btn;
  watch($(box)); return list.length;
}
const showLib = (more) => {
  $('libEmpty').hidden = grid('libGrid', 'libCats', $('libQ').value, more === true) > 0; };
$('libCats').onclick = (e) => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; showLib(); } };
$('pickCats').onclick = (e) => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; grid('pickGrid', 'pickCats'); } };
$('libQ').oninput = showLib;
function setBase(l) { if (bagOf().w > bagOf().h && !String(l.id || '').startsWith('bg:')) l.contain = true; const ls = L(), i = ls.findIndex((x) => x.fill); if (i >= 0) ls[i] = l; else ls.unshift(l); sel = -1; D().later = false; view = '3d'; commit(); if (l.k === 'lib') artReady(l.id).then(() => { redraw(); }); }
const useFrom = (e) => { const b = e.target.closest('[data-use]'); if (!b || isLid(b.dataset.use)) return; if (sent) fresh(); S.flow = 'mylar'; S.my.side = 'front'; setBase(artLayer(b.dataset.use)); if (S.my.step > 2) S.my.step = 2; location.hash = 'mylar'; };
$('libGrid').onclick = (e) => (e.target.closest('[data-more]') ? showLib(true) : useFrom(e)); $('strip').onclick = useFrom;
const shutPick = () => { if ($('pick').close) $('pick').close(); else $('pick').removeAttribute('open'); };
$('pickGrid').onclick = (e) => { if (e.target.closest('[data-more]')) return grid('pickGrid', 'pickCats', '', true); const b = e.target.closest('[data-use]'); if (b && isLid(b.dataset.use) && pickFor !== '3d') return; if (b && pickFor === '3d') { pickFor = null; if (b.dataset.use.startsWith('bg:') || !art3dOf(b.dataset.use)) { $('artErr').textContent = 'Backgrounds are for bags. Pick a design.'; shutPick(); return; } $('artErr').textContent = ''; artNew({ k: 'lib', id: b.dataset.use }); shutPick(); return; } if (b) { setBase(artLayer(b.dataset.use)); shutPick(); render(); if (b.dataset.use.startsWith('bg:')) { view = 'edit'; sel = L().findIndex((x) => x.fill); modes(); inspect(); paint(); requestAnimationFrame(() => $('insp').scrollIntoView({ block: 'nearest', behavior: 'smooth' })); } else if (gl) show3dBag(true); } };
$('pickX').onclick = shutPick;
$('pick').onclick = (e) => { if (e.target === $('pick')) shutPick(); };

// ───────── bag designer ─────────
const cv = $('cv');
const modes = () => { press('mode', 'm', view); $('v3b').hidden = view !== '3d'; $('flat').hidden = view !== 'edit'; syncDrag(); };
function paint() {
  if ($('v-order').hidden) return; const at = sent ? '' : step();
  if (at === 'sDesign') { const ls = L(); if (sel >= ls.length) sel = -1; if (view === 'edit') { drawBag(cv, bagOf().w > bagOf().h ? 1000 : 800, { color: D().color, layers: ls, pick: sel }); cv.style.touchAction = ls.length ? 'none' : 'pan-y'; } else show3dBag(); }
  if (at === 'sBag') document.querySelectorAll('#bagList canvas').forEach((c) => drawBag(c, 300, { color: S.my.list[0].color, layers: S.my.list[0].front.layers, bag: c.dataset.bag }));
  document.querySelectorAll('canvas[data-d]').forEach((c) => { const d = S.my.list[c.dataset.d]; if (d) drawBag(c, 420, { color: d.color, layers: d[c.dataset.s].layers }); });
}
const spot = (e) => { const r = cv.getBoundingClientRect(), W = cv.width, H = cv.height, m = TRIM * Math.min(W, H); return [((e.clientX - r.left) / r.width * W - m) / (W - 2 * m), ((e.clientY - r.top) / r.height * H - m) / (H - 2 * m)]; };
function hit(px, py) {
  const m = TRIM * Math.min(cv.width, cv.height), W = cv.width - 2 * m, H = cv.height - 2 * m, ls = L();
  for (let i = ls.length - 1; i >= 0; i--) { const l = ls[i], b = boxOf(l, W, H), a = -(l.r || 0) * Math.PI / 180, dx = (px - l.x) * W, dy = (py - l.y) * H, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a), k = l.fill ? 0 : 24; if (Math.abs(u) < b.w / 2 + k && Math.abs(v) < b.h / 2 + k) return i; }
  return -1;
}
const pts = new Map(); let grab = null;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const maxS = (l) => (l.fill ? 4 : 5);
cv.onpointerdown = (e) => {
  pts.set(e.pointerId, spot(e)); const p = [...pts.values()];
  if (p.length === 1) { const i = hit(...p[0]); if (i !== sel) { sel = i; inspect(); paint(); } }
  const l = L()[sel]; if (!l) return; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ }
  const asp = cv.height / cv.width, dist = p[1] ? Math.hypot(p[1][0] - p[0][0], (p[1][1] - p[0][1]) * asp) : 0, ang = p[1] ? Math.atan2((p[1][1] - p[0][1]) * asp, p[1][0] - p[0][0]) : 0;
  grab = { p0: p[0], x: l.x, y: l.y, s: l.s, r: l.r || 0, dist, ang };
};
cv.onpointermove = (e) => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, spot(e)); const l = L()[sel]; if (!l || !grab) return;
  const p = [...pts.values()], asp = cv.height / cv.width;
  if (p[1] && grab.dist) { const d = Math.hypot(p[1][0] - p[0][0], (p[1][1] - p[0][1]) * asp), a = Math.atan2((p[1][1] - p[0][1]) * asp, p[1][0] - p[0][0]); l.s = lim(grab.s * d / grab.dist, 0.15, maxS(l)); let r = grab.r + (a - grab.ang) * 180 / Math.PI; r = ((r + 540) % 360) - 180; l.r = Math.abs(r) < 4 ? 0 : Math.round(r); }
  else { const n = (v) => (Math.abs(v - 0.5) < 0.014 ? 0.5 : lim(v, -0.4, 1.4)); l.x = n(grab.x + p[0][0] - grab.p0[0]); l.y = n(grab.y + p[0][1] - grab.p0[1]); }
  syncSliders(); redraw();
};
cv.onpointerup = cv.onpointercancel = (e) => { pts.delete(e.pointerId); grab = null; const p = [...pts.values()], l = L()[sel]; if (p.length && l) grab = { p0: p[0], x: l.x, y: l.y, s: l.s, r: l.r, dist: 0 }; else commit(); };
cv.onkeydown = (e) => { const l = L()[sel]; if (!l) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { l.x += m[0] * 0.01; l.y += m[1] * 0.01; } else if (e.key === '+' || e.key === '=') l.s = lim(l.s * 1.05, 0.15, maxS(l)); else if (e.key === '-') l.s = lim(l.s / 1.05, 0.15, maxS(l)); else if (e.key === 'Delete' || e.key === 'Backspace') { L().splice(sel, 1); sel = -1; inspect(); foot(); } else return; e.preventDefault(); commit(); syncSliders(); paint(); };
const syncSliders = () => { const l = L()[sel]; if (l && $('iS')) { $('iS').value = Math.round(l.s * 100); $('iR').value = l.r || 0; notes($('insp'), l); } };
const sw = (attr, list, cur, none = ['Off', 'No outline']) => `<div class="sw">${list.map((c) => `<button type="button" data-${attr}="${c}" style="--c:${c || 'transparent'}" aria-label="${c ? `Color ${c}` : none[1]}" aria-pressed="${(cur || '') === c}">${c ? '' : `<span>${none[0]}</span>`}</button>`).join('')}</div>`;
const labFields = (l) => (l.k === 'qr' ? `<div><p class="lab">QR ink</p>${sw('ink', QR_INKS, qrInk(l))}<label class="lab cbg">Any ink <input type="color" data-p="ink" value="${qrInk(l)}"></label></div>
<div><p class="lab">QR background</p>${sw('bg', QR_BGS, qrBg(l))}<label class="lab cbg">Any background <input type="color" data-p="bg" value="${qrBg(l)}"></label></div><label class="sl">Code size · keeps a clear scan margin<input type="range" data-p="inner" min="45" max="122" step="1" value="${Math.min(122, Math.max(45, +(l.inner || 100)))}" aria-label="QR code size, including its clear scan margin"></label><p class="note ${qrSafe(l) ? 'okay' : 'warn'}" data-note="qr" role="status">${esc(qrNote(l))}</p><p class="note warn" data-note="cover" role="status">${esc(coverNote(l))}</p>`
  : l.k === 'panel' ? `<div><p class="lab">Label background</p>${sw('bg', LABEL_BGS, hexOk(l.bg) ? l.bg.toLowerCase() : '#ffffff')}<label class="lab cbg">Any color <input type="color" data-p="bg" value="${esc(hexOk(l.bg) ? l.bg.toLowerCase() : '#ffffff')}"></label></div>
<div><p class="lab">Label text</p>${sw('ink', ['', ...LABEL_INKS], hexOk(l.ink) ? l.ink.toLowerCase() : '', ['Auto', 'Automatic: black or white, whichever reads best'])}<label class="lab cbg">Any color <input type="color" data-p="ink" value="${panelInk(l)}"></label></div><p class="note warn" data-note="panel" role="status">${esc(labNote(l))}</p>
<div class="pot"><label>THC %<input data-p="thc" inputmode="decimal" maxlength="7" placeholder="optional" value="${esc(l.thc || '')}"></label><label>CBD %<input data-p="cbd" inputmode="decimal" maxlength="7" placeholder="optional" value="${esc(l.cbd || '')}"></label></div>
<label class="chk"><input type="checkbox" data-p="combined"${l.combined ? ' checked' : ''}> Also show THC + CBD combined</label><p class="note ${potency(l) === 'bad' ? 'warn' : 'okay'}" data-note="pot" role="status">${esc(potNote(l))}</p>
<div><label class="lab">State<select data-preset aria-label="State"><option value="">Custom or none</option>${STATES.map(([k, n]) => `<option value="${k}"${l.region === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label><p class="note">${stateOk(l.region) ? `Prints <b>${l.region}</b> on the label.` : 'Pick a state to print its code on the label.'}</p></div>
<div><label class="lab">Brand logo · upper right<input type="file" data-brand accept="image/png,image/jpeg,image/webp"></label>${l.brandFile && ups.get(l.brandFile) ? `<p class="note okay">${esc(ups.get(l.brandFile).file.name)}</p><label class="sl">Logo size<input type="range" data-p="brandSize" min="40" max="115" step="1" value="${Math.round(Math.min(115, Math.max(40, +l.brandSize || 100)))}"></label><button type="button" class="btn line" data-a="removeBrand" data-aa="removeBrand">Remove brand logo</button>` : ''}</div>
<div><label class="lab">Warning text<textarea data-p="warning" rows="4" maxlength="400" placeholder="Write your warning, or pick a state above for a starting draft">${esc(l.warning || '')}</textarea></label><p class="note fine" data-note="warn" role="status">${esc(warnNote(l))}</p>${stateOk(l.region) ? `<button type="button" class="btn line" data-a="stateDraft" data-aa="stateDraft">Use state draft</button>` : ''}</div>
${fontGrid(FONTS.includes(l.font) ? l.font : 'Anton', 'Strain name font')}` : '');
// Dec 29: anything drawn on top of a QR code (a logo, label or text placed over it) breaks the scan, so the editor says so.
function qrCovered(l) {
  const bag = S.flow === 'mylar' && L().includes(l), list = bag ? L() : (artV3().adds || []), i = list.indexOf(l); if (i < 0) return false;
  const [W, H] = bag ? [bagOf().w * 100, bagOf().h * 100] : surfSize();
  const rect = (o) => { const { w, h } = boxOf(o, W, H), a = ((o.r || 0) * Math.PI) / 180, rw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), rh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)); return [o.x * W - rw / 2, o.y * H - rh / 2, o.x * W + rw / 2, o.y * H + rh / 2]; };
  const q = rect(l); return list.slice(i + 1).some((o) => { const r = rect(o); return Math.min(q[2], r[2]) - Math.max(q[0], r[0]) > 1 && Math.min(q[3], r[3]) - Math.max(q[1], r[1]) > 1; });
}
const coverNote = (l) => (qrCovered(l) ? 'Something is on top of this QR code, so phones may not scan it. Move it apart, or bring the QR code to the front.' : '');
// v5: after a state pick or Use state draft, the open label panel shows the new warning, the state line, the review note and the button.
function labSync(box, l) { if (!box || !l) return; const ta = box.querySelector('[data-p="warning"]'); if (ta) ta.value = l.warning || '';
  const sn = box.querySelector('select[data-preset]')?.closest('div')?.querySelector('.note'); if (sn) sn.innerHTML = stateOk(l.region) ? `Prints <b>${l.region}</b> on the label.` : 'Pick a state to print its code on the label.';
  const wn = box.querySelector('[data-note="warn"]'); let bt = box.querySelector('[data-aa="stateDraft"]');
  if (stateOk(l.region) && !bt && wn) { bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn line'; bt.dataset.a = 'stateDraft'; bt.dataset.aa = 'stateDraft'; bt.textContent = 'Use state draft'; wn.after(bt); }
  if (bt) bt.hidden = !stateOk(l.region); notes(box, l); }
const notes = (box, l) => { const cv2 = box.querySelector('[data-note="cover"]'); if (cv2 && l) cv2.textContent = coverNote(l); const pn = box.querySelector('[data-note="pot"]'); if (pn && l) { pn.textContent = potNote(l); pn.className = `note ${potency(l) === 'bad' ? 'warn' : 'okay'}`; } const q = box.querySelector('[data-note="qr"]'), n = box.querySelector('[data-note="panel"]'); if (q) { q.textContent = qrNote(l); q.className = `note ${qrSafe(l) ? 'okay' : 'warn'}`; } if (n) n.textContent = labNote(l); const wn = box.querySelector('[data-note="warn"]'); if (wn && l?.k === 'panel') { wn.textContent = warnNote(l); } };
function inspect() {
  const l = L()[sel], box = $('insp'); box.hidden = !l; if (!l) { box.innerHTML = ''; return; }
  const name = l.k === 'text' ? 'Text' : l.k === 'qr' ? 'QR code' : l.k === 'panel' ? 'Strain label' : l.k === 'up' ? ups.get(l.id)?.file.name || 'Upload' : artOf(l.id)?.name || 'Art';
  box.innerHTML = `<div class="hd"><b>${esc(name)}</b>${l.fill ? '' : `<button class="ico" data-a="front" aria-label="Bring to front">${ic('up')}</button><button class="ico" data-a="dup" aria-label="Duplicate">${ic('copy')}</button>`}<button class="ico" data-a="del" aria-label="Remove">${ic('del')}</button></div>
  ${l.k === 'text' ? `<div><label class="vh" for="iT">Your text</label><textarea id="iT" rows="2" maxlength="80">${esc(l.t)}</textarea></div>${fontGrid(l.font)}<div><p class="lab">Color</p>${sw('c', COLORS, l.c)}</div><div><p class="lab">Outline</p>${sw('o', ['', ...COLORS.slice(0, 6)], l.o)}</div>` : ''}
  ${l.k === 'qr' ? `<div><label class="lab" for="iT">What should it open or say?</label><input id="iT" maxlength="300" value="${esc(l.t)}" placeholder="A link, phone number or message" autocapitalize="none"></div>` : ''}
  ${l.k === 'panel' ? [['brand', 'Brand', 'Your brand'], ['strain', 'Strain', 'Strain name'], ['type', 'Type', 'Indica, sativa or hybrid'], ['wt', 'Net weight', '3.5 g']].map(([k, n, p]) => `<div><label class="lab" for="p-${k}">${n}</label><input id="p-${k}" data-p="${k}" maxlength="40" value="${esc(l[k] || '')}" placeholder="${p}"></div>`).join('') : ''}
  ${labFields(l)}
  ${l.k === 'lib' && l.id.startsWith('bg:') ? `<div><p class="lab">Pattern colors</p><div class="sw">${PALS.map((p, i) => `<button type="button" data-pal="${i}" style="--c:linear-gradient(135deg,${p[0]} 30%,${p[1]} 30% 68%,${p[2]} 68%)" aria-label="Color set ${i + 1}" aria-pressed="${!l.tint && (l.pal || 0) === i}"></button>`).join('')}</div></div>
  <div><p class="lab">Your own colors</p><div class="tones">${(Array.isArray(l.tint) ? l.tint : PALS[l.pal || 0]).map((c, i) => `<label>${['Base', 'Pattern', 'Accent'][i]}<input type="color" data-tone="${i}" value="${esc(c)}"></label>`).join('')}</div></div>
  <button type="button" class="btn line" data-a="tone0"${!l.tint && !(l.pal || 0) ? ' disabled' : ''}>Reset to the original colors</button>` : ''}
  <label class="sl">Size<input id="iS" type="range" min="${l.fill ? 50 : 20}" max="${maxS(l) * 100}" value="${Math.round(l.s * 100)}"></label><label class="sl">Turn<input id="iR" type="range" min="-180" max="180" value="${l.r || 0}"></label>
  ${['up', 'lib'].includes(l.k) ? `<button class="btn line" data-a="fit">${l.fill ? 'Reset to fill the bag' : 'Fill the whole bag'}</button>` : ''}${l.fill && !(l.id || '').startsWith('bg:') ? `<button class="btn line" data-a="contain">${l.contain ? 'Fill the bag (crops the edges)' : 'Show the whole design'}</button>` : ''}`;
  lazyFonts(box);
}
$('insp').oninput = (e) => { const l = L()[sel], t = e.target; if (!l) return; if (t.id === 'iS') l.s = t.value / 100; if (t.id === 'iR') l.r = Math.abs(t.value) < 4 ? 0 : +t.value; if (t.id === 'iT') l.t = t.value; if ('preset' in t.dataset) { setState(l, t.value); labSync($('insp'), l); }
  if (t.dataset.p && (!['bg', 'ink'].includes(t.dataset.p) || hexOk(t.value))) l[t.dataset.p] = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.p === 'warning') warnTouch(l, t.value); notes($('insp'), l); redraw(); };
// Dec 29 (v3): the brand logo for a strain label. Kept like any upload (device draft, original sent with the quote).
async function brandFrom(input) { const f = input.files?.[0]; input.value = ''; if (!f) return null;
  if (f.size > 25e6 || !['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) throw new Error('Choose a PNG, JPEG or WebP logo up to 25 MB.');
  const img = new Image(), src = URL.createObjectURL(f); img.src = src; try { await img.decode(); } catch { URL.revokeObjectURL(src); throw new Error('Couldn\'t open that logo. Use a PNG, JPEG or WebP.'); }
  const id = `u${Date.now()}b`; ups.set(id, { file: f, img }); return id; }
$('insp').addEventListener('change', async (e) => { const t = e.target; if (!('brand' in t.dataset)) return; const l = L()[sel]; if (l?.k !== 'panel') return;
  try { const id = await brandFrom(t); if (id && L()[sel] === l) { l.brandFile = id; commit(); inspect(); redraw(); } } catch (err) { $('edErr').textContent = err.message; } });
$('insp').addEventListener('change', (e) => { const l = L()[sel], t = e.target; if ('brand' in t.dataset) return; if (l && t.dataset.tone && hexOk(t.value)) { l.tint = [...(Array.isArray(l.tint) ? l.tint : PALS[l.pal || 0])]; l.tint[+t.dataset.tone] = t.value.toLowerCase(); commit(); inspect(); paint(); return; } commit(); });
$('insp').onclick = (e) => {
  const b = e.target.closest('button'), l = L()[sel]; if (!b || !l) return; const d = b.dataset;
  if (d.f && FONTS.includes(d.f)) { l.font = d.f; S.font = d.f; useFont(d.f).then(redraw); } if (d.c) l.c = d.c; if ('o' in d) l.o = d.o; if (d.pal) { l.pal = +d.pal; delete l.tint; } if (d.a === 'tone0') { l.pal = 0; delete l.tint; } if ('ink' in d && (hexOk(d.ink) || (d.ink === '' && l.k === 'panel'))) l.ink = d.ink; if (d.bg && hexOk(d.bg) && (l.k === 'panel' || l.k === 'qr')) l.bg = d.bg; if (d.a === 'removeBrand') delete l.brandFile; if (d.a === 'stateDraft') useDraft(l);
  if (d.a === 'del') { L().splice(sel, 1); sel = -1; } if (d.a === 'front') { L().splice(sel, 1); L().push(l); sel = L().length - 1; }
  if (d.a === 'dup') { L().push({ ...l, x: l.x + 0.04, y: l.y + 0.04 }); sel = L().length - 1; } if (d.a === 'fit') Object.assign(l, { fill: 1, x: 0.5, y: 0.5, s: 1, r: 0 }); if (d.a === 'contain') { l.contain = !l.contain; Object.assign(l, { x: 0.5, y: 0.5, s: 1, r: 0 }); }
  commit(); inspect(); foot(); paint();
};
$('undo').onclick = () => { if (!hist.length) return; S.my.list = JSON.parse(hist.pop()); last = JSON.stringify(S.my.list); if (S.my.cur >= S.my.list.length) S.my.cur = 0; sel = -1; save(); render(); };
const add = (l) => { L().push({ x: 0.5, y: 0.5, s: 1, r: 0, ...l }); sel = L().length - 1; view = 'edit'; commit(); modes(); inspect(); foot(); paint(); };
let upAs = 'art';
const tool = (e) => {
  const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return; $('edErr').textContent = '';
  if (t === 'lib') { pickFor = null; cat = 'All'; grid('pickGrid', 'pickCats'); if ($('pick').showModal) $('pick').showModal(); else $('pick').setAttribute('open', ''); $('pick').scrollTop = 0; }
  if (t === 'up' || t === 'logo') { upAs = t === 'up' ? 'art' : 'logo'; $('file').click(); }
  if (t === 'text') { add({ k: 'text', t: S.c.brand || 'YOUR NAME', font: FONTS.includes(S.font) ? S.font : 'Anton', c: '#ffffff', o: '#0d0b0b', y: 0.3 }); $('iT').select(); }
  if (t === 'qr') { add({ k: 'qr', t: S.c.ig ? `https://instagram.com/${S.c.ig.replace(/^@/, '')}` : '', x: 0.8, y: 0.84 }); $('iT').select(); }
  if (t === 'panel') add({ k: 'panel', brand: S.c.brand || '', font: FONTS.includes(S.font) ? S.font : 'Anton', y: 0.58 });
};
$('tools').onclick = tool; $('mainArt').onclick = tool;
$('mode').onclick = (e) => { const m = e.target.dataset.m; if (!m) return; view = m; if (m === '3d') sel = -1; else if (sel < 0 && L().length) sel = L().length - 1; modes(); inspect(); if (m === '3d') show3dBag(false); else paint(); };
$('file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('edErr').textContent = '';
  if (f.size > 25e6) { $('edErr').textContent = 'That image is over 25 MB. Try a smaller copy.'; return; }
  const im = new Image(); im.src = URL.createObjectURL(f);
  try { await im.decode(); } catch { $('edErr').textContent = 'Couldn\'t open that image. Use a PNG or JPG, or add it below as a print file.'; return; }
  if (!im.width) { $('edErr').textContent = 'That file has no size set. Export it as a PNG and try again.'; return; }
  const id = `u${Date.now()}`; ups.set(id, { file: f, img: im });
  if (upAs === 'art') { setBase({ k: 'up', id, x: 0.5, y: 0.5, s: 1, r: 0, fill: 1 }); render(); if (gl) show3dBag(true); const off = im.width / im.height / (bagOf().w / bagOf().h); if (off > 1.12 || off < 0.89) $('edErr').textContent = `Your art isn't ${bagOf().w}:${bagOf().h}, so the edges are cropped to fit. Tap Move & edit to adjust it.`; else if (im.width < 900) $('edErr').textContent = 'Heads up: this image is small and may print soft. Send a bigger one if you have it.'; } else add({ k: 'up', id, s: 0.7, y: 0.3 });
};
$('sides').onclick = (e) => { const s = e.target.closest('[data-side]')?.dataset.side; if (s) { S.my.side = s; sel = -1; save(); press('sides', 'side', s); inspect(); if (view === '3d' && window.V3) window.V3.face(s); else paint(); } };
$('colors').onclick = (e) => { const c = e.target.closest('[data-c]')?.dataset.c; if (c) { D().color = c; commit(); press('colors', 'c', c); paint(); } };
$('dLater').onchange = (e) => { D().later = e.target.checked; commit(); foot(); };

// how many designs / colors: 1 to 4, or 5+ with more added one at a time
function counts(box, add, what) { const n = F().list.length; $(box).innerHTML = [1, 2, 3, 4, 5].map((i) => `<button data-n="${i}" aria-pressed="${i === Math.min(5, n)}" aria-label="${i}${i === 5 ? ' or more' : ''} ${what}">${i}${i === 5 ? '+' : ''}</button>`).join(''); }
function split(t) { const l = F().list, n = l.length, q = Math.floor(t / n); l.forEach((d, i) => { d.qty = q + (i < t - q * n ? 1 : 0); }); }
function setCount(n) { const f = F(), t = total(); while (f.list.length > n) f.list.pop(); while (f.list.length < n) f.list.push(S.flow === 'print' ? { ...color0(1, JSON.parse(JSON.stringify(f.list[f.list.length - 1].parts))), ...(f.list[f.list.length - 1].art ? { art: { ...f.list[f.list.length - 1].art } } : {}) } : { ...design0(1), color: f.list[0].color }); split(t); f.cur = Math.min(f.cur, n - 1); sel = -1; commit(); render(); }
const onCount = (e) => { const n = +e.target.dataset.n; if (n && !(n === 5 && F().list.length >= 5)) setCount(n); };
$('dCount').onclick = onCount; $('cCount').onclick = onCount;
const onTab = (e) => { const b = e.target.closest('button'); if (!b) return; const f = F(); if (b.dataset.i) f.cur = +b.dataset.i; else if ('more' in b.dataset) { setCount(f.list.length + 1); f.cur = f.list.length - 1; } else if ('less' in b.dataset) { const t = total(); f.list.splice(f.cur, 1); f.cur = Math.max(0, f.cur - 1); split(t); } S.my.side = 'front'; sel = -1; commit(); render(); if (step() === 'sDesign' && view === '3d' && window.V3) window.V3.face('front'); };
$('dTabs').onclick = onTab; $('cTabs').onclick = onTab;
const more = (n) => (n >= 5 ? (n < MAXN ? '<button data-more>+ Add one</button>' : '') + '<button data-less>Remove this one</button>' : '');
const int = (v) => parseInt(String(v).replace(/[^\d]/g, ''), 10) || 0;
const onEach = (e) => { F().list[F().cur].qty = lim(int(e.target.value), 1, C.max); commit(); render(); };
$('dqty').onchange = onEach; $('cqty').onchange = onEach;
$('srcBtn').onclick = () => $('src').click();
$('src').onchange = (e) => { const all = [...e.target.files]; e.target.value = ''; const big = all.filter((f) => f.size > 25e6); srcs = [...srcs, ...all.filter((f) => f.size <= 25e6)].slice(0, 12); $('edErr').textContent = big.length ? `${big.map((f) => f.name).join(', ')}: over 25 MB. Get in touch and we'll take it another way.` : ''; files(); foot(); };
const files = () => { $('srcList').innerHTML = srcs.map((f, i) => `<li><span>${esc(f.name)}</span><button data-x="${i}">Remove</button></li>`).join(''); };
$('srcList').onclick = (e) => { const x = e.target.dataset.x; if (x) { srcs.splice(+x, 1); files(); foot(); } };

// ───────── 3D print picker ─────────
$('kind').onclick = (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'custom') { location.hash = 'custom'; } else if (k) { S.pr.kind = k; if (!modelOf(S.pr.model)) S.pr.model = models()[0].id; save(); render(); scrollTo(0, 0); } };
$('mCats').onclick = (e) => { const c = e.target.dataset.cat; if (c) { mcat = c; modelGrid(); } };
$('mGrid').onclick = (e) => { const b = e.target.closest('[data-id]'); if (!b) return; if (S.pr.model !== b.dataset.id) { S.pr.model = b.dataset.id; S.pr.sec = 0; for (const c of S.pr.list) { c.parts = []; delete c.art; delete c.adds; } addSel = -1; artHist = []; artFut = []; } save(); $('mGrid').querySelectorAll('[data-id]').forEach((x) => x.setAttribute('aria-pressed', x === b)); picked(); const r = $('v3m').getBoundingClientRect(); if (r.top < 0) $('mLib').scrollIntoView({ behavior: 'smooth' }); };
const picked = () => { $('mName').textContent = modelOf(S.pr.model)?.name || ''; show3dModel('v3m', S.pr.model); };
let gridSeen = null;
// Dec 29 (Codex codex/sps-recovery-1229): a tap on the artwork of the 3D bag or 3D print selects what's under the finger.
// u, v: where on the surface's picture (0..1 from the left and top); side: 'front' | 'back' on a bag, null on a 3D print.
function tapArt(u, v, side) {
  if (sent || $('v-order').hidden) return false;
  if (side) {
    if (step() !== 'sDesign' || view !== '3d') return false; S.my.side = side; if (!L().length) return false;
    const b = bagOf(), W = b.w > b.h ? 1280 : 1024, H = Math.round(W * b.h / b.w), m = TRIM * Math.min(W, H), px = (u * W - m) / (W - 2 * m), py = (v * H - m) / (H - 2 * m);
    view = 'edit'; render(); sel = hit(px, py); inspect(); paint(); requestAnimationFrame(() => (sel >= 0 ? $('insp') : $('flat')).scrollIntoView({ block: 'nearest', behavior: 'smooth' })); return true;
  }
  if (step() !== 'sColor' || !LAB() || S.pr.cm !== 'art') return false;
  const [W, H] = surfSize(), ls = artV3().adds || [], x = ((u % 1) + 1) % 1, px = x, py = v;
  for (let i = ls.length - 1; i >= 0; i--) { const l = ls[i], q = boxOf(l, W, H), a = -(l.r || 0) * Math.PI / 180, dx = (px - l.x) * W, dy = (py - l.y) * H, uu = dx * Math.cos(a) - dy * Math.sin(a), vv = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(uu) < q.w / 2 + 16 && Math.abs(vv) < q.h / 2 + 16) { addSel = i; addUI(); requestAnimationFrame(() => $('addEdit').scrollIntoView({ block: 'nearest', behavior: 'smooth' })); return true; } }
  if (artV3().art) { addSel = -1; addUI(); requestAnimationFrame(() => $('artEdit').scrollIntoView({ block: 'nearest', behavior: 'smooth' })); return true; }
  return false;
}
function modelGrid() {
  chipRow('mCats', ['All', ...new Set([...C.modelCats, ...models().map((m) => m.cat)].filter((c) => models().some((m) => m.cat === c)))], mcat);
  const list = models().filter((m) => mcat === 'All' || m.cat === mcat); $('mGrid').innerHTML = list.map((m) => `<button class="card" data-id="${esc(m.id)}" aria-pressed="${m.id === S.pr.model}"><canvas width="240" height="240"></canvas><span data-key="model:${esc(m.id)}" data-base="${esc(m.base)}">${esc(m.name)}</span></button>`).join('');
  gridSeen?.disconnect(); const draw = (b) => thumb3d(modelOf(b.dataset.id), b.firstChild);   // on-screen cards first; the rest as they scroll in
  gridSeen = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && e.target.isConnected) { gridSeen.unobserve(e.target); draw(e.target); } }, { rootMargin: '120px' }) : null;
  $('mGrid').querySelectorAll('[data-id]').forEach((b) => (gridSeen ? gridSeen.observe(b) : draw(b)));
}
const partsOf = (c) => { const n = (secsOf[S.pr.model] || ['']).length, d = lookOf(S.pr.model, n); while (c.parts.length < n) c.parts.push({ i: d[c.parts.length], note: '' }); return c.parts.slice(0, n); };
const secName = (i) => (secsOf[S.pr.model] || [])[i] || `Part ${i + 1}`, showCombo = () => show3dModel('v3c', S.pr.model, partsOf(F().list[F().cur]).map((x) => colorOf(x).hex));
const colorOf = (c) => (c.i < 0 ? { name: 'Custom', hex: '#8f8a88' } : { name: (C.colors[c.i] || C.colors[0])[0], hex: (C.colors[c.i] || C.colors[0])[1] });
$('cPal').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; partsOf(S.pr.list[S.pr.cur])[S.pr.sec].i = +b.dataset.i; save(); render(); if (+b.dataset.i < 0) $('cusT').focus(); };
$('cusT').oninput = (e) => { partsOf(S.pr.list[S.pr.cur])[S.pr.sec].note = e.target.value; save(); foot(); };

// v6: button rows are only rebuilt when they change, so a redraw (a quantity committing as the box loses focus) never swaps out the
// button being tapped: that tap used to be lost and the color went to the previous part.
const same = (id, html) => { const el = $(id); if (el && el._html !== html) { el.innerHTML = html; el._html = html; } };
const pickSec = (i) => { S.pr.sec = i; save(); render(); window.V3?.flash(i); };
$('sSecs').onclick = (e) => { const b = e.target.closest('[data-sec]'); if (b) pickSec(+b.dataset.sec); };

// ───────── steps ─────────
const hasArt = (d) => d.front.layers.length || d.back.layers.length, ready = (d) => hasArt(d) || d.later || srcs.length;
$('bagList').onclick = (e) => { const b = e.target.closest('[data-b]'); if (b) { S.my.bag = b.dataset.b; save(); render(); } };
$('qtyList').onclick = (e) => { const q = e.target.dataset.q; if (q) { split(+q); commit(); $('qErr').textContent = ''; render(); } };
const typed = () => int($('qty').value), Q = () => C[S.flow];
$('qty').onchange = () => checkQty();
function checkQty() { const n = typed(), u = FLOW[S.flow].unit; if (n < Q().min || n > C.max) { $('qErr').textContent = n < Q().min ? `The minimum is ${nf(Q().min)} ${u}.` : `For more than ${nf(C.max)} ${u}, get in touch.`; return false; } $('qErr').textContent = ''; if (n !== total()) { split(n); commit(); render(); } return true; }
const bump = (d) => { split(lim(typed() + d, Q().min, C.max)); commit(); $('qErr').textContent = ''; render(); };
$('qMinus').onclick = () => bump(-Q().step); $('qPlus').onclick = () => bump(Q().step);
const FIELDS = { cName: 'name', cPhone: 'phone', cEmail: 'email', cBrand: 'brand', cIg: 'ig', cDue: 'due', cNotes: 'notes' };
$('form').oninput = (e) => { const k = FIELDS[e.target.id]; if (k) { S.c[k] = e.target.value; e.target.classList.remove('bad'); $('fErr').textContent = ''; save(); } };
$('form').onsubmit = (e) => e.preventDefault();
$('reach').onclick = (e) => { const r = e.target.dataset.r; if (r) { S.c.reach = r; save(); press('reach', 'r', r); } };
function press(box, k, v) { $(box).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset[k] === String(v))); }
const go = (n) => { F().step = n; sel = -1; view = '3d'; save(); render(); scrollTo(0, 0); };
$('oBack').onclick = () => { if (sent) { fresh(); location.hash = 'home'; } else if (step() === 'sModel' && S.pr.kind) { S.pr.kind = ''; save(); render(); } else if (F().step > 0) go(F().step - 1); else location.hash = 'home'; };
$('next').onclick = () => {
  if (busy) return; const s = step(); if (s === 'sQty' && !checkQty()) return;
  if ((s === 'sDesign' || s === 'sColor') && total() < Q().min) { $(s === 'sDesign' ? 'edErr' : 'cErr').textContent = `You need at least ${nf(Q().min)} ${FLOW[S.flow].unit} in total. You have ${nf(total())}.`; return; }
  $('cErr').textContent = ''; if (F().step < 3) go(F().step + 1); else submit();
};
$('sum').onclick = (e) => { const g = e.target.dataset.go; if (g) go(+g); };
function foot() {
  const n = $('next'), s = step(), wait = s === 'sDesign' ? S.my.list.map((d, i) => (ready(d) ? 0 : i + 1)).filter(Boolean) : s === 'sColor' ? S.pr.list.map((c, i) => (partsOf(c).some((x) => x.i < 0 && !x.note.trim()) ? i + 1 : 0)).filter(Boolean) : [];
  $('laterL').hidden = s !== 'sDesign' || !!hasArt(D()); n.disabled = !!busy || wait.length > 0; n.textContent = busy || (s === 'sForm' ? 'Send my request' : 'Continue'); $('oFoot').hidden = !!sent || (s === 'sModel' && !S.pr.kind);
  const many = F().list.length > 1; $('footNote').textContent = s === 'sForm' ? 'No payment now. We reply with the price. By sending this you confirm you\'re 21+ and have the right to use any art you uploaded.' : wait.length && s === 'sDesign' ? `Add art${many ? ` to design ${wait.join(', ')}` : ''}, or check "I'll send this art later".` : wait.length ? `Tell us the custom color you want${many ? ` for version ${wait.join(', ')}` : ''}.` : '';
}
function render() {
  for (const id of ['sBag', 'sModel', 'sQty', 'sDesign', 'sColor', 'sForm']) $(id).hidden = !!sent || step() !== id; $('sDone').hidden = !sent;
  document.querySelector('.prog').hidden = !!sent; $('oBack').querySelector('span').textContent = sent || (F().step === 0 && !(S.flow === 'print' && S.pr.kind)) ? 'Home' : 'Back';
  if (sent) { $('oFoot').hidden = true; return; } const s = step(), f = F(), fl = FLOW[S.flow];
  $('stepName').textContent = `Step ${f.step + 1} of 4: ${fl.names[f.step]}`; $('stepBar').style.width = `${(f.step + 1) * 25}%`;
  if (s === 'sBag') $('bagList').innerHTML = C.bags.map((b) => `<button role="radio" data-b="${b.id}" aria-checked="${b.id === S.my.bag}"><canvas data-bag="${b.id}"></canvas><span><b>${esc(b.name)}</b><i>${b.w}" × ${b.h}"</i><small>${esc(b.note)}</small></span></button>`).join('');
  if (s === 'sModel') { $('kind').hidden = !!S.pr.kind; $('mLib').hidden = !S.pr.kind; if (S.pr.kind) { if (!modelOf(S.pr.model)) S.pr.model = models()[0].id; picked(); modelGrid(); } else { thumb3d(models()[0], $('kPre')); thumb3d(models()[3] || models()[0], $('kCus'), ['#8d87a0']); } }
  if (s === 'sQty') { $('qT').textContent = S.flow === 'print' ? 'How many pieces?' : 'How many bags?'; $('minNote').textContent = `Minimum order is ${nf(Q().min)} ${fl.unit}.`; $('qtyList').innerHTML = Q().quick.map((q) => `<button data-q="${q}" aria-pressed="${q === total()}">${nf(q)}</button>`).join(''); $('qty').value = nf(total()); }
  if (s === 'sDesign') {
    counts('dCount', 0, 'designs'); const n = f.list.length; $('dTabs').hidden = n < 2; $('dTabs').innerHTML = f.list.map((_, i) => `<button data-i="${i}" aria-pressed="${i === f.cur}">Design ${i + 1}</button>`).join('') + more(n);
    press('sides', 'side', S.my.side); press('colors', 'c', D().color); $('dqWrap').hidden = n < 2; $('dqty').value = nf(D().qty); $('flat').classList.toggle('side', bagOf().w > bagOf().h); $('dLater').checked = D().later; $('laterT').textContent = n > 1 ? `I'll send the art for design ${f.cur + 1} later` : 'I\'ll send my art later'; modes(); inspect(); files();
  }
  if (s === 'sColor') {
    if (!modelOf(S.pr.model)) S.pr.model = models()[0].id;
    if (!secsOf[S.pr.model]) { show3dModel('v3c', S.pr.model).then(() => { secsOf[S.pr.model] ||= ['Whole piece']; if (!sent && step() === 'sColor') render(); }); foot(); return; }   // wait until we know the parts
    counts('cCount', 0, 'color versions'); const n = f.list.length, ps = partsOf(f.list[f.cur]), k = (S.pr.sec = Math.min(S.pr.sec || 0, ps.length - 1)), c = ps[k];
    $('cTabs').hidden = n < 2; same('cTabs', f.list.map((_, i) => `<button data-i="${i}" aria-pressed="${i === f.cur}">Version ${i + 1}</button>`).join('') + more(n));
    $('secTip').textContent = ps.length > 1 ? 'Tap a part to color it. Drag to turn.' : 'Drag to turn.'; same('sSecs', ps.map((x, i) => `<button data-sec="${i}" aria-pressed="${i === k}"><i style="--c:${colorOf(x).hex}"></i>${esc(secName(i))}</button>`).join(''));
    same('cPal', C.colors.map(([name, hex], i) => `<button data-i="${i}" aria-pressed="${i === c.i}"><i style="--c:${hex}"></i>${esc(name)}</button>`).join('') + `<button data-i="-1" aria-pressed="${c.i < 0}"><i style="--c:conic-gradient(#ff3a46,#ffe14a,#4be36a,#35c8ff,#9a5bff,#ff3a46)"></i>Custom</button>`);
    $('cusBox').hidden = c.i >= 0; $('cusT').value = c.note; $('cqWrap').hidden = n < 2; $('cqty').value = nf(f.list[f.cur].qty); showCombo(); window.V3.onpick = (i) => { if (!sent && step() === 'sColor') pickSec(i); };
    artUI(); art3dShow();
  } else if (S.flow === 'print' && window.ART3D) art3dShow();
  if (s === 'sForm') { renderBasket();
    for (const [id, k] of Object.entries(FIELDS)) $(id).value = S.c[k] || ''; press('reach', 'r', S.c.reach); const b = bagOf(), n = f.list.length, pl = (k, w) => `${k} ${w}${k > 1 ? 's' : ''}`;
    const rows = S.flow === 'print' ? [[modelOf(S.pr.model)?.name || '3D print', 0], [`${nf(total())} pieces`, 1], [pl(n, 'color version'), 2]] : [[`Mylar, ${b.name}, ${b.w}" × ${b.h}"`, 0], [`${nf(total())} bags`, 1], [`${pl(n, 'design')}${srcs.length ? `, ${pl(srcs.length, 'print file')}` : ''}`, 2]];
    $('sum').innerHTML = rows.map(([t, g]) => `<div><b>${esc(t)}</b><button data-go="${g}">Edit</button></div>`).join('') + (S.flow === 'print'
      ? `<ul>${f.list.map((c, i) => `<li class="big1"><canvas data-v="${i}" width="600" height="600" aria-label="${n > 1 ? `Version ${i + 1}` : 'Your print'} in 3D"></canvas><span><b>${n > 1 ? `Version ${i + 1}: ` : ''}${nf(c.qty)} pieces</b><br>${partsOf(c).map((x, q) => `${esc(secName(q))}: ${esc(x.i < 0 ? `custom, ${x.note}` : colorOf(x).name)}`).join('<br>')}</span></li>`).join('')}</ul>`
      : `<ul>${f.list.map((d, i) => `<li><canvas data-d="${i}" data-s="front" aria-label="Design ${i + 1} front"></canvas><canvas data-d="${i}" data-s="back" aria-label="Design ${i + 1} back"></canvas><span><b>Design ${i + 1}</b><br>${nf(d.qty)} ${d.color} bags${hasArt(d) ? '' : '<br>Art coming later'}</span></li>`).join('')}</ul>`) + '<div class="price">Price: we\'ll send it to you after we check your order</div>';
    if (S.flow === 'print') { if (secsOf[S.pr.model]) $('sum').querySelectorAll('[data-v]').forEach(async (c) => { const v = f.list[c.dataset.v], art = await artFor(v).catch(() => null); if (!c.isConnected) return; thumb3d(modelOf(S.pr.model), c, partsOf(v).map((x) => colorOf(x).hex), art);
      if (art) { const pr = document.createElement('canvas'), [w, h] = surfSize(); pr.width = 900; pr.height = Math.round(900 * h / w); pr.className = 'artProof'; pr.setAttribute('aria-label', `Flat artwork proof${f.list.length > 1 ? `, version ${+c.dataset.v + 1}` : ''}`); pr.getContext('2d').drawImage(art.img, 0, 0, pr.width, pr.height); const cap = document.createElement('small'); cap.className = 'proofCap'; cap.textContent = `Flat artwork proof (${window.ART3D.surface(S.pr.model)})`; c.closest('li').append(pr, cap); } }); else need3d().then((ok) => (ok ? window.V3.sections(modelOf(S.pr.model)) : ['Whole piece'])).then((l) => { secsOf[S.pr.model] = l; render(); }).catch(() => {}); }
  }
  $('undo').disabled = !hist.length; foot(); paint();
}

// ───────── sending ─────────
const describe = (l) => (l.k === 'lib' ? { art: l.id, name: l.id.startsWith('bg:') ? (BGS.find((x) => x[0] === l.id.slice(3))?.[1] || l.id) : artOf(l.id)?.name, colors: Array.isArray(l.tint) ? l.tint : l.pal } : l.k === 'up' ? { upload: ups.get(l.id)?.file.name } : l.k === 'text' ? { text: l.t, font: l.font, color: l.c, outline: l.o } : l.k === 'qr' ? { qr: l.t, ink: qrInk(l), bg: qrBg(l), ...(+l.inner !== 100 && +l.inner ? { inner: Math.min(122, Math.max(45, +l.inner)) } : {}) } : { label: [l.brand, l.strain, l.type, l.wt || '3.5 g'].filter(Boolean).join(' / '), fields: { brand: String(l.brand || '').trim(), strain: String(l.strain || '').trim(), type: String(l.type || '').trim(), weight: String(l.wt || '3.5 g').trim() }, ...(potency(l) && potency(l) !== 'bad' ? { potency: potency(l) } : {}), ...(stateOk(l.region) ? { state: l.region } : {}), ...(l.brandFile && ups.get(l.brandFile) ? { brandLogo: `original-${ups.get(l.brandFile).file.name}` } : {}), ...(String(l.warning || '').trim() ? { warning: String(l.warning).trim().slice(0, 400), warningDraft: stateOk(l.region) && String(l.warning).trim() === draftFor(l.region) ? (draftKind(l.region) === 'generic' ? `generic-${l.region}` : l.region) : 'own' } : {}), bg: hexOk(l.bg) ? l.bg.toLowerCase() : '#ffffff', ink: hexOk(l.ink) ? l.ink.toLowerCase() : `auto ${panelInk(l)}`, font: FONTS.includes(l.font) ? l.font : 'Anton' });
const blobOf = (c, type, q) => new Promise((ok) => { try { c.toBlob(ok, type, q); } catch { ok(null); } });
const state = (t) => { busy = t; foot(); };
function check(itemOnly = false) {
  const c = S.c, bad = []; const need = (id, ok, msg) => { $(id).classList.toggle('bad', !ok); if (!ok) bad.push([id, msg]); };
  if (!itemOnly) { need('cName', (c.name || '').trim(), 'Add your name.'); need('cPhone', String(c.phone || '').replace(/\D/g, '').length >= 10, 'Add a phone number with area code.');
  need('cEmail', c.email ? /^\S+@\S+\.\S+$/.test(c.email.trim()) : c.reach !== 'Email', c.email ? 'Check your email address.' : 'Add your email so we can reach you there.');
  need('cIg', c.reach !== 'Instagram' || (c.ig || '').trim(), 'Add your Instagram so we can reach you there.');
  need('cBrand', (c.brand || '').trim(), 'Add your brand name.'); }
  if (S.flow === 'print' && S.pr.list.some((v) => (v.adds || []).some((l) => l.k === 'qr' && !String(l.t || '').trim()))) bad.push(['cName', 'A QR code on your 3D print is blank. Go back to Colors → Artwork to fill it in or remove it.']);
  if (S.flow === 'mylar' && S.my.list.some((d) => [...d.front.layers, ...d.back.layers].some((l) => l.k === 'qr' && !l.t.trim()))) bad.push(['cName', 'A QR code on your bag is blank. Edit your design to fill it in or remove it.']);
  const qrs = S.flow === 'print' ? S.pr.list.flatMap((v) => (v.adds || []).filter((l) => l.k === 'qr')) : S.my.list.flatMap((d) => [...d.front.layers, ...d.back.layers].filter((l) => l.k === 'qr'));
  const panels = S.flow === 'print' ? S.pr.list.flatMap((v) => (v.adds || []).filter((l) => l.k === 'panel')) : S.my.list.flatMap((d) => [...d.front.layers, ...d.back.layers].filter((l) => l.k === 'panel'));
  if (panels.some((l) => potency(l) === 'bad')) bad.push(['cName', 'Check the THC and CBD percentages on your strain label: numbers up to 100, and together no more than 100%.']);
  if (qrs.some((l) => !qrSafe(l))) bad.push(['cName', `A QR code's colors won't scan: ${qrNote(qrs.find((l) => !qrSafe(l)))}`]);
  $('fErr').textContent = bad.length ? bad[0][1] : ''; if (bad.length) $(bad[0][0]).focus(); return !bad.length;
}
async function artLoaded(layers) {   // Dec 29: every picture the artwork uses must really be here, or the print files would have holes
  for (const l of layers) { if (l.k === 'lib' && !l.id.startsWith('bg:') && artOf(l.id)?.url) await artReady(l.id); if ((l.k === 'lib' || l.k === 'up') && !srcOf(l)) throw new Error(`${l.k === 'up' ? 'One of your uploads' : `The artwork "${artOf(l.id)?.name || l.id}"`} didn't load, so we can't make its print file yet. Check your connection and try again.`); }
}
async function gather() {   // print-size art, a preview of each side, and every original the customer added
  const out = [], b = bagOf(), used = new Set();
  if (S.flow === 'print') {   // 3D: each version's art preview + the customer's original uploads (premades are already in the shop's library)
    const used = new Set(); await needFonts(S.pr.list.flatMap((c) => c.adds || []));
    if (LAB()) for (const [i, c] of S.pr.list.entries()) if (c.art || c.adds?.length) { if (c.art?.k === 'up') used.add(c.art.id); (c.adds || []).forEach((l) => { if (l.k === 'up') used.add(l.id); if (l.brandFile && ups.get(l.brandFile)) used.add(l.brandFile); }); if (c.art && !(await artImg(c.art))) throw new Error(`The artwork "${artName(c.art)}" didn't load, so we can't make its preview yet. Check your connection and try again.`);
      const cv = await composeSurface(c); if (blankCv(cv)) throw new Error('The artwork preview came out empty. Try again.'); out.push([`version-${i + 1}-art-preview.png`, await blobOf(cv, 'image/png')]); }
    for (const id of used) if (ups.get(id)) out.push([`original-${ups.get(id).file.name}`, ups.get(id).file]);
    return out.filter((x) => x[1]);
  }
  await needFonts(S.my.list.flatMap((d) => [...d.front.layers, ...d.back.layers])); await artLoaded(S.my.list.flatMap((d) => [...d.front.layers, ...d.back.layers]));
  for (const [i, d] of S.my.list.entries()) for (const s of ['front', 'back']) {
    const layers = d[s].layers; if (!layers.length) continue; layers.forEach((l) => { if (l.k === 'up') used.add(l.id); if (l.brandFile && ups.get(l.brandFile)) used.add(l.brandFile); });
    const c = document.createElement('canvas'), n = `design-${i + 1}-${s}`;
    drawBag(c, 800, { color: d.color, layers }); out.push([`${n}-preview.jpg`, await blobOf(c, 'image/jpeg', 0.86)]);
    drawBag(c, b.w * 300, { color: d.color, layers, flat: true }); out.push([`${n}-print.png`, await blobOf(c, 'image/png')]);
  }
  for (const id of used) if (ups.get(id)) out.push([`original-${ups.get(id).file.name}`, ups.get(id).file]);
  for (const f of srcs) out.push([`file-${f.name}`, f]);
  return out.filter((x) => x[1]);
}
async function put(o, list) {
  const failed = [], left = [...list];
  for (const [i, [name, blob]] of list.entries()) {
    state(`Sending file ${i + 1} of ${list.length}`); let ok = false;
    for (let t = 0; t < 2 && !ok; t++) try { ok = (await fetch(`${C.api}/shop/order/${o.id}/file?k=${encodeURIComponent(o.key)}&name=${encodeURIComponent(name)}`, { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream' }, body: blob })).ok; } catch { /* try again */ }
    if (!ok) failed.push([name, blob]); else { left.splice(left.findIndex((x) => x[0] === name), 1); keepReceipt({ ...o, failed: [...failed, ...left] }); }   // what's still to send, kept as each file lands
  }
  return failed;
}
function itemData() {   // one product of the quote: what the order desk needs to build it
  return { kind: S.flow, adult: true, ...(S.flow === 'print' ? { model: { id: S.pr.model, name: modelOf(S.pr.model)?.name }, colors: S.pr.list.map((c, ci) => ({ qty: c.qty, ...(LAB() && c.art ? { art: artDesc(c.art, ci) } : {}), ...(LAB() && (c.art || c.adds?.length) ? { label: surfLabel(c) } : {}), parts: partsOf(c).map((x, i) => ({ part: secName(i), name: colorOf(x).name, hex: x.i < 0 ? '' : colorOf(x).hex, note: x.i < 0 ? x.note : '' })) })) } : { bag: S.my.bag, designs: S.my.list.map((d) => ({ color: d.color, qty: d.qty, later: !hasArt(d), front: d.front.layers.map(describe), back: d.back.layers.map(describe) })) }) };
}
// Dec 28 (quote studio): one quote for several products. Each added product keeps its own artwork, quantities, colors and files;
// the order desk gets kind 'quote' with items[], and every file is named item-N-... so nothing gets mixed up.
const basket = [];
addEventListener('beforeunload', (e) => { if (basket.length && !sent && !DEEP.db) { e.preventDefault(); e.returnValue = ''; } });   // with IndexedDB the quote survives a refresh
const itemTitle = () => `${nf(total())} × ${S.flow === 'print' ? modelOf(S.pr.model)?.name || '3D print' : `Mylar ${bagOf().w}″ × ${bagOf().h}″`}`;
// Dec 29 (Codex codex/sps-mobile-1229, rebuilt for this storefront): every product, saved or current, is a card with its own header.
// Tap a header to open or close that card; any number can be open at once. Inside: type and name, quantity, bag size and colors,
// each design or color version with its artwork, part colors, uploads, QR codes and strain labels (colors, font, placement) and options.
const pct = (v) => `${Math.round((+v || 0) * 100)}%`;
const placeOf = (l) => `${pct(l.x)} across, ${pct(l.y)} down, size ${pct(l.s)}${l.r ? `, turned ${l.r}°` : ''}`;
const layerLine = (l) => (l.k === 'qr' ? `QR code: ${l.t || '(blank)'} · ${hueName(qrInk(l))} on ${hueName(qrBg(l))}`
  : l.k === 'panel' ? `Strain label: ${[l.brand, l.strain, l.type, l.wt].filter(Boolean).join(' / ') || '(blank)'} · font ${FONTS.includes(l.font) ? l.font : 'Anton'} · ${hueName(panelInk(l))} text on ${hueName(hexOk(l.bg) ? l.bg : '#ffffff')}${potency(l) && potency(l) !== 'bad' ? ` · ${potency(l).replace(/ {2}·  /g, ', ')}` : ''}${stateOk(l.region) ? ` · state ${l.region} printed` : ''}${l.brandFile && ups.get(l.brandFile) ? ` · brand logo ${ups.get(l.brandFile).file.name}` : ''}${String(l.warning || '').trim() ? ` · ${WARN[l.region] === l.warning ? `${l.region} warning draft (verify before printing)` : 'your own warning'}` : ''}`
  : l.k === 'text' ? `Text "${l.t}" · font ${l.font} · ${hueName(l.c)}${l.o ? ` with ${hueName(l.o)} outline` : ''}`
  : l.k === 'up' ? `Your upload: ${ups.get(l.id)?.file.name || 'image'}${l.fill ? ' (fills the side)' : ''}`
  : `${l.id.startsWith('bg:') ? 'Background' : 'Premade'}: ${l.id.startsWith('bg:') ? `${BGS.find((x) => x[0] === l.id.slice(3))?.[1] || l.id} · ${Array.isArray(l.tint) ? `your colors: ${l.tint.map(hueName).join(', ')}` : `color set ${(l.pal || 0) + 1}`}` : artOf(l.id)?.name || l.id}${l.fill ? (l.contain ? ' (whole design shows)' : ' (fills the side)') : ''}`);
function reviewOf() {   // the current product, written out (no pictures: those come from its files)
  if (S.flow === 'print') {
    const m = modelOf(S.pr.model), n = S.pr.list.length;
    return { type: '3D print', name: m?.name || '3D print', model: S.pr.model, qty: `${nf(total())} pieces`, head: [`3D print: ${m?.name || 'model to choose'}`, `${nf(total())} pieces`, `${n} color version${n > 1 ? 's' : ''}`],
      groups: S.pr.list.map((c, i) => ({ name: `${n > 1 ? `Version ${i + 1}` : 'Colors'}: ${nf(c.qty)} pieces`, colors: partsOf(c).map((x) => (x.i < 0 ? '' : colorOf(x).hex)),
        lines: [...partsOf(c).map((x, q) => `${secName(q)}: ${x.i < 0 ? `custom, ${x.note || 'to discuss'}` : colorOf(x).name}`), ...(c.art ? [`Artwork on the ${window.ART3D?.surface(S.pr.model) || 'surface'}: ${artName(c.art)} · ${c.art.fit === 'cover' ? 'fills the area' : 'whole image fits'}`] : []), ...(c.adds || []).map((l) => `On the ${window.ART3D?.surface(S.pr.model) || 'surface'}: ${layerLine(l)}`)] })),
      opts: [...(n > 1 && LAB() && S.pr.list.some((c) => c.art || c.adds?.length) ? [artAllOn() ? 'Same artwork on every color version' : 'Artwork set for each color version'] : []), ...(LAB() ? ['Print placement and size to confirm from the proof'] : [])] };
  }
  const b = bagOf(), n = S.my.list.length;
  return { type: 'Mylar bags', name: `${b.name}, ${b.w}″ × ${b.h}″`, qty: `${nf(total())} bags`, head: [`Mylar bag: ${b.name}, ${b.w}″ × ${b.h}″`, `${nf(total())} bags`, `${n} design${n > 1 ? 's' : ''}`],
    groups: S.my.list.map((d, i) => ({ name: `Design ${i + 1}: ${nf(d.qty)} ${d.color} bags`, lines: [`Bag color: ${d.color}`, ...(hasArt(d) ? [] : ['Artwork to follow']), ...['front', 'back'].flatMap((sd) => (d[sd].layers.length ? d[sd].layers.map((l) => `${sd === 'front' ? 'Front' : 'Back'}: ${layerLine(l)}`) : [`${sd === 'front' ? 'Front' : 'Back'}: blank`]))] })),
    opts: srcs.length ? [`Print files: ${srcs.map((f) => f.name).join(', ')}`] : [] };
}
let reviewURLs = [];
function cardBody(rv, files, pics = []) {   // one saved product's details, with the pictures from its own files
  const url = (blob) => { const u = URL.createObjectURL(blob); reviewURLs.push(u); return u; };
  const fig = (src, cap) => `<figure${/3D preview|art preview/.test(cap) ? ' class="wide"' : ''}><img src="${src}" alt="${esc(cap)}" loading="lazy"><figcaption>${esc(cap.replace(/^art preview$/, 'flat artwork proof'))}</figcaption></figure>`;
  const imgs = (re) => files.filter(([n, f]) => re.test(n) && /^image\//.test(f.type || 'image/png')).map(([n, f]) => fig(url(f), n.replace(/\.[a-z]+$/, '').replace(/^(design|version)-(\d+)-/, '').replace(/^original-/, 'your upload: ').replaceAll('-', ' ')));
  return `<ul class="hd">${rv.head.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${rv.groups.map((g, i) => { const own = imgs(new RegExp(`^(design|version)-${i + 1}-.*(preview\\.jpg|art-preview\\.png)$`)), p = pics[i] ? [fig(pics[i], `3D preview${rv.groups.length > 1 ? `, version ${i + 1}` : ''}`)] : [];
    return `<section><h4>${g.colors ? `<span class="dots">${g.colors.map((c) => `<i style="--c:${c || 'conic-gradient(#ff3a46,#ffe14a,#4be36a,#35c8ff,#9a5bff,#ff3a46)'}"></i>`).join('')}</span>` : ''}${esc(g.name)}</h4><ul>${g.lines.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${own.length + p.length ? `<div class="imgs">${[...p, ...own].join('')}</div>` : ''}</section>`; }).join('')}
  ${(() => { const u = imgs(/^original-/); return u.length ? `<section><h4>Uploaded artwork</h4><div class="imgs">${u.join('')}</div></section>` : ''; })()}
  ${files.some(([n]) => /^file-/.test(n)) ? `<section><h4>Print files</h4><ul>${files.filter(([n]) => /^file-/.test(n)).map(([n]) => `<li>${esc(n.slice(5))}</li>`).join('')}</ul></section>` : ''}
  ${rv.opts.length ? `<section><h4>Options</h4><ul>${rv.opts.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}`;
}
async function shot3d(rv) {   // a still 3D picture of each color version of a saved 3D print, with that version's own artwork (blank renders are refused)
  const m = modelOf(rv.model); if (!m) return []; const out = [];
  for (const [i, g] of rv.groups.entries()) { const c = document.createElement('canvas'); c.width = c.height = 600;
    try { if (!(await need3d())) break; const art = await artFor(S.pr.list[i], rv.model).catch(() => null); await within(window.V3.thumb(art ? { ...m, art, view: VIEW[m.id] } : m, c, g.colors.map((h) => h || '#e8e4df')), 20000, 'Model'); out.push(blankCv(c) ? null : await blobOf(c, 'image/png')); } catch { out.push(null); } }
  return out;
}
function renderBasket() {
  reviewURLs.forEach((u) => URL.revokeObjectURL(u)); reviewURLs = [];
  const open = new Set([...$('basket').querySelectorAll('details[open]')].map((d) => d.dataset.i));
  $('basket').innerHTML = basket.map(({ title, review: rv, files, pics }, i) => `<details class="pcard" data-i="${i}"${open.has(String(i)) ? ' open' : ''}><summary><span><b>Product ${i + 1}: ${esc(title)}</b><small>${esc(rv.type)} · ${esc(rv.qty)} · saved</small></span></summary>
    <div class="rv">${cardBody(rv, files, (pics || []).map((b) => (b ? (() => { const u = URL.createObjectURL(b); reviewURLs.push(u); return u; })() : null)))}<button type="button" class="btn line rm" data-remove="${i}">Remove product ${i + 1}</button></div></details>`).join('');
  const rv = reviewOf(); $('curHead').innerHTML = `<span><b>${basket.length ? `Product ${basket.length + 1}: ` : ''}${esc(itemTitle())}</b><small>${esc(rv.type)} · ${esc(rv.qty)} · ${basket.length ? 'the one you\'re on now' : 'tap to open or close'}</small></span>`;
  $('curRv').innerHTML = `${rv.groups.map((g) => `<section><h4>${esc(g.name)}</h4><ul>${g.lines.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}${rv.opts.length ? `<section><h4>Options</h4><ul>${rv.opts.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}`;
  $('basketNote').textContent = (basket.length ? `One quote for ${basket.length + 1} products. Tap any product to open or close it; several can be open at once. Keep this page open until you send.` : '') + (parked.length ? ` ${parked.length} unfinished draft${parked.length > 1 ? 's are' : ' is'} saved on Home and not part of this quote.` : '');
}
$('basket').onclick = (e) => { const b = e.target.closest('[data-remove]'); if (busy || !b) return; $('basket').querySelectorAll('details').forEach((d) => d.removeAttribute('open')); basket.splice(+b.dataset.remove, 1); renderBasket(); save(); };
$('addProduct').onclick = (e) => { const next = e.target.closest('[data-product]')?.dataset.product; if (next && !busy) appendProduct(next); };
// Adds the product on screen to the quote (checked, files gathered, like always). With next: starts that product. true = added.
async function appendProduct(next) {
  if (basket.length >= 11) { $('fErr').textContent = 'One quote can hold up to 12 products.'; return false; }
  if (!check(true)) return false; $('fErr').textContent = ''; state('Saving this product');
  try {
    const title = itemTitle(), data = JSON.parse(JSON.stringify(itemData())), files = await gather(), review = reviewOf(), pics = S.flow === 'print' ? await shot3d(review) : [];
    basket.push({ title, data, files, review, pics }); const contact = S.c; fresh(); S.c = contact;
    if (next) { S.flow = next; save(); if (location.hash === `#${next}`) route(); else location.hash = next; } else save();
    return true;
  } catch (err) { $('fErr').textContent = `Couldn't save this product. ${err.message}`; return false; } finally { state(false); }
}
async function submit() {
  if (!check()) return; $('fErr').textContent = ''; state('Getting your files ready');
  const order = { ...S.c, website: $('cWeb').value, ...itemData() };
  if (!C.api) { finish({ demo: true }); return; }
  try {
    const all = [...basket, { data: itemData(), files: await gather() }];
    const list = all.flatMap((it, i) => it.files.map(([n, v]) => [all.length > 1 ? `item-${i + 1}-${n}` : n, v]));
    if (all.length > 1) { for (const k of ['colors', 'designs', 'model', 'bag']) delete order[k]; order.kind = 'quote'; order.items = all.map((x) => x.data); }
    if (list.length > 40 || list.reduce((n, x) => n + x[1].size, 0) > 150e6 || list.some((x) => x[1].size > 25e6)) throw new Error('These files are over our upload limit (40 files, 25 MB each). Use smaller copies or send fewer products at once.');
    state('Sending your order');
    const r = await fetch(`${C.api}/shop/order`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'We couldn\'t take the order just now.');
    if (!j.id || !j.key || !j.ref) throw new Error('The order desk didn\'t confirm this order. Get in touch before sending it again.');
    DEEP.sending = true; const rec = { ...j, many: basket.length, at: Date.now() }; await keepReceipt({ ...rec, failed: list });   // kept before the first file, so closing the page mid-upload loses nothing
    finish({ ...rec, failed: await put(rec, list) });
  } catch (e) { DEEP.sending = false; state(false); $('fErr').textContent = `${e instanceof TypeError ? 'No connection to our order desk.' : e.message} Your design is still here. Try again, or get in touch.`; }
}
function keepReceipt(o) {   // files that didn't arrive: kept (3 hours, like the desk's upload window) so a refresh can still send them
  DEEP.chain = (DEEP.chain || Promise.resolve()).then(() => keepReceipt1(o)); return DEEP.chain;   // one at a time, in order
}
function keepReceipt1(o) {
  if (!DEEP.db || o.demo) return Promise.resolve(); if (o.failed?.length) return deepPut({ srcs: [], ups: [], basket: [], receipt: { id: o.id, key: o.key, ref: o.ref, failed: o.failed, many: o.many || 0 }, at: o.at || Date.now(), flow: S.flow, c: S.c }); else return deepTx('readwrite', (st) => st.delete('current'));
}
function finish(o) {
  const many = o.many ?? basket.length; basket.length = 0; o.many = many; keepReceipt(o);
  const c = S.c, art = S.flow === 'print' ? 0 : S.my.list.findIndex((d) => d.front.layers.length); busy = false; sent = o; render();
  $('doneBody').innerHTML = `${art >= 0 ? '<canvas id="doneCv" width="420" height="420"></canvas>' : ''}<h1>${o.demo ? 'Preview only' : 'Request sent'}</h1><p>${o.demo ? 'This is where your customer sees their order number. Nothing was sent, because the order desk isn\'t switched on yet.' : `Your order number is <b>${esc(o.ref)}</b>${many ? ` for ${many + 1} products` : ''}. We'll ${({ Text: 'text', Call: 'call', Email: 'email', Instagram: 'message' })[c.reach] || 'contact'} you with a price, ${esc(c.name.trim().split(' ')[0])}.`}</p><div id="failBox"></div><button class="btn line fit" id="again">Start another order</button>`;
  if (S.flow === 'print' && S.pr.model) artFor(S.pr.list[0]).catch(() => null).then((a) => thumb3d(modelOf(S.pr.model), $('doneCv'), partsOf(S.pr.list[0]).map((x) => colorOf(x).hex), a)); else if (art >= 0) drawBag($('doneCv'), 420, { color: S.my.list[art].color, layers: S.my.list[art].front.layers });
  $('again').onclick = () => { fresh(); location.hash = 'home'; }; fails(); scrollTo(0, 0);
  try { localStorage.removeItem(KEY); } catch { /* fine */ }
}
function fails() {
  const f = sent?.failed || []; $('failBox').innerHTML = f.length ? `<p class="err">We have your order, but ${f.length} file${f.length > 1 ? 's' : ''} didn't make it: ${esc(f.map((x) => x[0]).join(', '))}</p><button class="btn big" id="retry">Send the files again</button>` : '';
  if (f.length) $('retry').onclick = async () => { $('retry').disabled = true; $('retry').textContent = 'Sending'; sent.failed = await put(sent, f); keepReceipt(sent); busy = false; fails(); };
}
function fresh() { DEEP.sending = false; const { name, phone, email, brand, ig, reach } = S.c; sent = null; busy = false; srcs = []; ups.clear(); hist = []; sel = -1; S = { ...blank(), font: S.font, c: { name, phone, email, brand, ig, reach: reach || 'Text' } }; last = JSON.stringify(S.my.list); }

// ───────── artwork on 3D products (Lunchables lid, Lean Bottle, Slushie, Little Huggs) ─────────
// Each color version keeps its own art: { k: 'lib' | 'up', id, x, y, s, r, fit }. The 3D surface comes from 3d/art3d.mjs.
// "Same artwork on every color version" (on by default) applies each edit to all versions; off edits only the open one.
const LAB = (id = S.pr.model) => !!window.ART3D?.supports(id);
const SIDES = (id = S.pr.model) => !!window.ART3D?.sides?.(id);   // v7: front (left half of the print area) and back (right half)
const artV = () => S.pr.list[S.pr.cur]?.art || null, artAllOn = () => S.pr.artAll !== false;
const artTargets = () => (artAllOn() ? S.pr.list : [S.pr.list[S.pr.cur]]);
let artHist = [], artFut = [], artTurn = 0, artLive = false, pickFor = null;
const artSnap = () => JSON.stringify(S.pr.list.map((c) => ({ a: c.art || null, d: c.adds || [] })));
const artMark = () => { artHist.push(artSnap()); if (artHist.length > 60) artHist.shift(); artFut = []; };
const artUndoTo = (from, to) => { if (!from.length) return; to.push(artSnap()); JSON.parse(from.pop()).forEach((o, i) => { const v = S.pr.list[i]; if (!v) return; if (o.a) v.art = o.a; else delete v.art; v.adds = o.d || []; }); if (addSel >= (artV3().adds || []).length) addSel = -1; save(); artUI(); art3dShow(); };
function artEdit(fn, mark = true) { if (mark) artMark(); for (const c of artTargets()) fn(c); save(); artUI(); art3dShow(); }
const artNew = (src) => artEdit((c) => { c.art = { ...src, x: SIDES() ? 0.25 : 0.5, y: 0.5, s: 1, r: 0, fit: SIDES() ? 'contain' : 'cover' }; });
const artImg = async (a) => (a.k === 'up' ? ups.get(a.id)?.img || null : art3dOf(a.id) ? pic(artUrl(art3dOf(a.id))).ready : null);
const artName = (a) => (a.k === 'up' ? ups.get(a.id)?.file.name || 'Your artwork' : art3dOf(a.id)?.name || a.id);
// Dec 28 (quote studio): logo, QR code and strain label layers on the 3D surface, drawn with the bag editor's own layer drawing.
// v.adds = [{ k: 'up' | 'qr' | 'panel', x, y, s, r, ... }] per color version, on top of the main artwork.
let addSel = -1;
const artV3 = () => S.pr.list[S.pr.cur] || {};
// each surface's shape (fixed by the model): the 3D texture, the art preview file and the product cards all use it
const SURF = { 'snack-box': [2048, 2048], slushie: [2048, 1064], 'lean-bottle': [2048, 801] };
function surfSize(id = S.pr.model) { if (SURF[id]) return SURF[id]; const c = window.ART3D?.canvas(); return c ? [c.width, c.height] : [2048, 1024]; }
// how a product's still picture is taken: the lid from above, the wraps facing their artwork
const VIEW = { 'snack-box': { yaw: 0.35, pitch: 0.85, zoom: 1.05 }, slushie: { yaw: 0, pitch: 0.18, zoom: 1.08 }, 'lean-bottle': { yaw: 0, pitch: 0.18, zoom: 1.1 },
  'custom-lighter-case': { yaw: 0, pitch: 0.15 }, 'lean-bottle-lighter-case': { yaw: 0, pitch: 0.15 }, 'glock-lighter-case': { yaw: 0, pitch: 0.08 }, 'lv-lighter-case': { yaw: 0, pitch: 0.12 } };
async function artFor(v, id = S.pr.model) {   // one color version's own artwork, composed at its surface's shape, for its still 3D picture
  if (!window.ART3D?.supports(id) || !(v?.art || v?.adds?.length)) return null;
  const c = await composeSurface(v, surfSize(id)); return blankCv(c) ? null : { img: c, place: { x: 0.5, y: 0.5, scale: 1, degrees: 0, fit: 'cover', whole: true } };
}
function drawMain(x, a, img, w, h) { if (!a || !img) return; const half = SIDES(), fw = half ? w / 2 : w, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = (a.fit === 'cover' ? Math.max : Math.min)(fw / iw, h / ih) * a.s;
  x.save(); if (half) { x.beginPath(); x.rect(a.x < 0.5 ? 0 : fw, 0, fw, h); x.clip(); } x.translate(w * a.x, h * a.y); x.rotate(a.r * Math.PI / 180); x.drawImage(img, -iw * k / 2, -ih * k / 2, iw * k, ih * k); x.restore(); }
async function composeSurface(v, [w, h] = surfSize()) {
  await needFonts(v.adds || []).catch(() => {});   // the surface preview waits for its fonts; the order itself refuses to send without them (gather)
  const a = v.art || null, img = a ? await artImg(a) : null, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  drawMain(x, a, img, w, h); for (const l of v.adds || []) drawLayer(x, l, w, h); return c;
}
async function art3dShow() {
  if (!window.ART3D) return; if (S.flow === 'print' && !LAB() && S.pr.list.some((c) => c.art)) { S.pr.list.forEach((c) => delete c.art); save(); }
  if (S.flow === 'print' && S.pr.list.some((c) => c.art?.k === 'lib' && isLid(c.art.id))) { await lidsReady; const bad = S.pr.list.filter((c) => c.art?.k === 'lib' && !lidOk(S.pr.model, c.art.id)); if (bad.length) { bad.forEach((c) => delete c.art); save(); } }   // e.g. Little Huggs: no artwork, drop any saved before
  const mine = ++artTurn, on = LAB() && step() === 'sColor', a = on ? artV() : null, adds = on ? artV3().adds || [] : [];
  if (adds.length) { if (!window.ART3D.canvas()) window.ART3D.set(S.pr.model, null); const comp = await composeSurface(artV3()); if (mine !== artTurn) return;
    window.ART3D.set(S.pr.model, comp, { x: 0.5, y: 0.5, scale: 1, degrees: 0, fit: 'cover', whole: true }); artCrop(); return; }
  const img = a ? await artImg(a) : null; if (mine !== artTurn) return;
  window.ART3D.set(S.pr.model, img, a && { x: a.x, y: a.y, scale: a.s, degrees: a.r, fit: a.fit }); artCrop();
}
// v5 (Dec 29): the lower "What lands on the lid / wrap" proof. Drawn by the quote proof's own renderer (composeSurface: the original art,
// every layer, fonts ready) at this screen's real pixel density and the surface's true shape. Never the 3D texture, a CSS filter or a
// cached thumbnail. Only the newest request paints, so fast slider moves never show an older state.
let cropRun = 0;
async function artCrop() {
  const cv = $('artCropCv'); if (!cv || !LAB()) return; const run = ++cropRun, v = artV3();
  const [sw, sh] = surfSize(), css = cv.getBoundingClientRect().width || cv.parentElement?.getBoundingClientRect().width || 340;
  const W = Math.min(2560, Math.max(1024, Math.ceil(css * (window.devicePixelRatio || 1) * 1.25))), H = Math.round(W * sh / sw);
  if (!v.art && !v.adds?.length) { cv.width = W; cv.height = H; cv.getContext('2d').clearRect(0, 0, W, H); return; }
  const src = await composeSurface(v, [W, H]).catch(() => null); if (run !== cropRun || !src || !cv.isConnected) return;
  cv.width = W; cv.height = H; cv.dataset.proof = `${W}x${H}`; const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0);
}
function artUI() {
  const on = LAB() && step() === 'sColor'; $('cMode').hidden = !on; const art = on && S.pr.cm === 'art'; press('cMode', 'cm', art ? 'art' : 'colors');
  $('artBox').hidden = !art; $('sSecs').hidden = art; $('cPal').hidden = art; if (art) { $('cusBox').hidden = true; $('secTip').textContent = 'Drag to turn. The artwork stays on the surface.'; }
  $('artAllBox').hidden = S.pr.list.length < 2; $('artAll').checked = artAllOn();
  $('artUndo').disabled = !artHist.length; $('artRedo').disabled = !artFut.length;
  addUI();
  const a = artV(); $('artEdit').hidden = !a; if (!a || !on) return;
  $('artName').textContent = artName(a); $('artX').value = a.x; $('artY').value = a.y; $('artS').value = a.s; $('artR').value = a.r; press('artFit', 'fit', a.fit);
  $('artCropT').textContent = `What lands on the ${window.ART3D.surface(S.pr.model) === 'Lunchables' ? 'lid' : SIDES() ? 'front (left) and back (right)' : 'wrap'} (preview). We print from your original file.`;
}
function addUI() {
  const ls = artV3().adds || [], l = ls[addSel]; if (!l) addSel = -1;
  $('addTabs').hidden = !ls.length; $('addTabs').innerHTML = ls.map((x, i) => `<button data-ai="${i}" aria-pressed="${i === addSel}">${esc(x.k === 'qr' ? 'QR code' : x.k === 'panel' ? 'Strain label' : x.k === 'text' ? `Text: ${String(x.t || '').split('\n')[0].slice(0, 14) || 'blank'}` : 'Logo')}</button>`).join('');
  const box = $('addEdit'); box.hidden = !l; if (!l) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="hd"><b>${esc(l.k === 'qr' ? 'QR code' : l.k === 'panel' ? 'Strain label' : l.k === 'text' ? 'Text' : ups.get(l.id)?.file.name || 'Logo')}</b><button class="ico" data-aa="del" aria-label="Remove">${ic('del')}</button></div>
  ${l.k === 'text' ? `<div><label class="lab" for="aT">Your text</label><textarea id="aT" rows="2" maxlength="80">${esc(l.t)}</textarea></div>${fontGrid(FONTS.includes(l.font) ? l.font : 'Anton')}<div><p class="lab">Color</p>${sw('c', COLORS, l.c)}</div><div><p class="lab">Outline</p>${sw('o', ['', ...COLORS.slice(0, 6)], l.o)}</div>` : ''}
  ${l.k === 'qr' ? `<div><label class="lab" for="aT">What should it open or say?</label><input id="aT" maxlength="300" value="${esc(l.t)}" placeholder="A link, phone number or message" autocapitalize="none"></div>` : ''}
  ${l.k === 'panel' ? [['brand', 'Brand', 'Your brand'], ['strain', 'Strain', 'Strain name'], ['type', 'Type', 'Indica, sativa or hybrid'], ['wt', 'Net weight', '3.5 g']].map(([k, n, p]) => `<div><label class="lab" for="a-${k}">${n}</label><input id="a-${k}" data-p="${k}" maxlength="40" value="${esc(l[k] || '')}" placeholder="${p}"></div>`).join('') : ''}
  ${labFields(l)}
  <label class="sl">Left/right<input type="range" data-n="x" min="0" max="1" step="0.005" value="${l.x}"></label><label class="sl">Up/down<input type="range" data-n="y" min="0" max="1" step="0.005" value="${l.y}"></label>
  <label class="sl">Size<input type="range" data-n="s" min="0.2" max="3" step="0.01" value="${l.s}"></label><label class="sl">Rotate<input type="range" data-n="r" min="-180" max="180" step="1" value="${l.r || 0}"></label>`;
  lazyFonts(box);
}
// One edit to the open version's layers; with "same artwork on every color version" on, every version gets the same layers.
function addEdit(fn, mark = true, quiet = false) { if (mark) artMark(); const v = artV3(); v.adds ||= []; fn(v.adds); if (artAllOn()) for (const o of S.pr.list) if (o !== v) o.adds = JSON.parse(JSON.stringify(v.adds)); save(); if (!quiet) artUI(); art3dShow(); }
const addNew = (l) => { addEdit((ls) => { ls.push({ x: 0.5, y: 0.5, s: 1, r: 0, ...l, ...(SIDES() ? { x: 0.25, s: 0.52 } : {}) }); addSel = ls.length - 1; }); };
$('addRow').onclick = (e) => { const t = e.target.closest('[data-add]')?.dataset.add; if (!t) return; $('artErr').textContent = '';
  if ((artV3().adds || []).length >= 8) { $('artErr').textContent = 'Up to 8 extras per version.'; return; }
  const [w, h] = surfSize(), sq = w / h < 1.5;   // square Lunchables lid vs the long wraps: start each item in its own spot, sized for the surface
  if (t === 'text') { addNew({ k: 'text', t: S.c.brand || 'YOUR NAME', font: FONTS.includes(S.font) ? S.font : 'Anton', c: '#ffffff', o: '#0d0b0b', s: sq ? 1.2 : 1.4, x: 0.5, y: sq ? 0.5 : 0.42 }); $('aT')?.select(); return; }
  if (t === 'logo') $('addFile').click(); else if (t === 'qr') addNew({ k: 'qr', t: '', ink: '#000000', bg: '#ffffff', s: sq ? 0.9 : 1.0, x: sq ? 0.24 : 0.34, y: sq ? 0.76 : 0.62 }); else addNew({ k: 'panel', brand: S.c.brand || '', strain: '', type: '', wt: '', bg: '#ffffff', ink: '', font: FONTS.includes(S.font) ? S.font : 'Anton', s: sq ? 0.55 : 0.85, x: sq ? 0.68 : 0.62, y: sq ? 0.7 : 0.62 }); };
$('addFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('artErr').textContent = '';
  if (f.size > 25e6) { $('artErr').textContent = 'That image is over 25 MB. Try a smaller copy.'; return; }
  const im = new Image(); im.src = URL.createObjectURL(f);
  try { await im.decode(); } catch { $('artErr').textContent = 'Couldn\'t open that image. Use a PNG, JPG, WebP or SVG.'; return; }
  const id = `u${Date.now()}`; ups.set(id, { file: f, img: im }); const [w, h] = surfSize(); addNew({ k: 'up', id, s: w / h < 1.5 ? 0.6 : 0.36, y: w / h < 1.5 ? 0.26 : 0.19 });
};
$('addTabs').onclick = (e) => { const b = e.target.closest('[data-ai]'); if (!b) return; addSel = +b.dataset.ai === addSel ? -1 : +b.dataset.ai; addUI(); };
let addLive = false;
$('addEdit').addEventListener('input', (e) => { const t = e.target, l = (artV3().adds || [])[addSel]; if (!l) return;
  if ('brand' in t.dataset) return;
  if ('preset' in t.dataset) { addEdit((ls) => { setState(ls[addSel], t.value); }, true, true); labSync($('addEdit'), (artV3().adds || [])[addSel]); return; }
  const k = t.dataset.n ? t.dataset.n : t.dataset.p ? t.dataset.p : t.id === 'aT' ? 't' : null; if (!k) return; const val = t.dataset.n ? +t.value : t.type === 'checkbox' ? t.checked : t.value;
  if ((k === 'bg' || k === 'ink') && !hexOk(val)) return;
  addEdit((ls) => { ls[addSel][k] = val; if (k === 'warning') warnTouch(ls[addSel], val); }, !addLive, true); addLive = true; $('artUndo').disabled = !artHist.length; notes($('addEdit'), (artV3().adds || [])[addSel]); });
$('addEdit').addEventListener('change', async (e) => { addLive = false; const t = e.target; if (!('brand' in t.dataset)) return; const l = (artV3().adds || [])[addSel]; if (l?.k !== 'panel') return;
  try { const id = await brandFrom(t); if (id) { const at = addSel; addEdit((ls) => { if (ls[at]) ls[at].brandFile = id; }); } } catch (err) { $('artErr').textContent = err.message; } });
$('addEdit').addEventListener('click', (e) => { const b = e.target.closest('button'), l = (artV3().adds || [])[addSel]; if (!b || !l) return; const d = b.dataset;
  if (d.aa === 'del') return addEdit((ls) => { ls.splice(addSel, 1); addSel = -1; });
  if (d.aa === 'removeBrand') return addEdit((ls) => { delete ls[addSel].brandFile; });
  if (d.aa === 'stateDraft') { addEdit((ls) => { useDraft(ls[addSel]); }, true, true); labSync($('addEdit'), (artV3().adds || [])[addSel]); return; }
  if (d.f && FONTS.includes(d.f)) { S.font = d.f; useFont(d.f).then(() => art3dShow()); addEdit((ls) => { ls[addSel].font = d.f; }); }
  if ('ink' in d && (hexOk(d.ink) || (d.ink === '' && l.k === 'panel'))) addEdit((ls) => { ls[addSel].ink = d.ink; });
  if (d.bg && hexOk(d.bg)) addEdit((ls) => { ls[addSel].bg = d.bg; });
  if (l.k === 'text' && d.c && COLORS.includes(d.c)) addEdit((ls) => { ls[addSel].c = d.c; });
  if (l.k === 'text' && 'o' in d && (d.o === '' || COLORS.includes(d.o))) addEdit((ls) => { ls[addSel].o = d.o; }); });
$('cMode').onclick = (e) => { const m = e.target.closest('[data-cm]')?.dataset.cm; if (!m) return; S.pr.cm = m; save(); render(); };
$('artUp').onclick = () => $('artFile').click();
$('artLib').onclick = async () => { pickFor = '3d'; cat = 'All'; if (S.pr.model === 'snack-box') await lidsReady; grid('pickGrid', 'pickCats'); if ($('pick').showModal) $('pick').showModal(); else $('pick').setAttribute('open', ''); $('pick').scrollTop = 0; };
$('artFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('artErr').textContent = '';
  if (f.size > 25e6) { $('artErr').textContent = 'That image is over 25 MB. Try a smaller copy.'; return; }
  const im = new Image(); im.src = URL.createObjectURL(f);
  try { await im.decode(); } catch { $('artErr').textContent = 'Couldn\'t open that image. Use a PNG, JPG or WebP.'; return; }
  if (!im.naturalWidth) { $('artErr').textContent = 'That file has no size set. Export it as a PNG and try again.'; return; }
  const id = `u${Date.now()}`; ups.set(id, { file: f, img: im }); artNew({ k: 'up', id });
  if (im.naturalWidth < 900) $('artErr').textContent = 'Heads up: this image is small, so it may print soft. A bigger original prints sharper.';
};
for (const [id, k] of [['artX', 'x'], ['artY', 'y'], ['artS', 's'], ['artR', 'r']]) {
  $(id).addEventListener('input', (e) => { const v = +e.target.value; artEdit((c) => { if (c.art) c.art[k] = v; }, !artLive); artLive = true; });
  $(id).addEventListener('change', () => { artLive = false; });
}
$('artFit').onclick = (e) => { const f = e.target.closest('[data-fit]')?.dataset.fit; if (f) artEdit((c) => { if (c.art) c.art.fit = f; }); };
$('artCenter').onclick = () => artEdit((c) => { if (c.art) Object.assign(c.art, { x: SIDES() ? (c.art.x > 0.5 ? 0.75 : 0.25) : 0.5, y: 0.5 }); });
$('artReset').onclick = () => artEdit((c) => { if (c.art) Object.assign(c.art, { x: SIDES() ? (c.art.x > 0.5 ? 0.75 : 0.25) : 0.5, y: 0.5, s: 1, r: 0, fit: SIDES() ? 'contain' : 'cover' }); });
$('artDel').onclick = () => artEdit((c) => { delete c.art; });
$('artUndo').onclick = () => artUndoTo(artHist, artFut); $('artRedo').onclick = () => artUndoTo(artFut, artHist);
$('artSpin').onclick = () => window.V3?.face('front', true);
$('artAll').onchange = (e) => { artMark(); S.pr.artAll = e.target.checked; const a = artV(); if (S.pr.artAll) for (const c of S.pr.list) { if (a) c.art = { ...a }; else delete c.art; } save(); artUI(); art3dShow(); };
addEventListener('art3d-attach', () => { if (!$('v-order').hidden && S.flow === 'print' && step() === 'sColor') art3dShow(); });   // surface size known now: redraw the extras at the right shape
addEventListener('art3d-ready', () => { if (!$('v-order').hidden && S.flow === 'print') render(); });
// the surface written out for the order notes: main art, then each logo, QR code and strain label (same wording as bag layers)
const surfLabel = (c) => ({ kind: `${window.ART3D.surface(S.pr.model)} artwork`, size: 'Placement to confirm', layers: [...(c.art ? [c.art.k === 'up' ? { upload: ups.get(c.art.id)?.file.name } : { art: c.art.id, name: artName(c.art) }] : []),
  ...(c.adds || []).map((l) => (l.k === 'up' ? { upload: ups.get(l.id)?.file.name } : describe(l)))] });
// what the order desk gets for a version's art: the original (premade file or the customer's own upload, never the preview)
const artDesc = (a, i) => { const ar = art3dOf(a.id), up = ups.get(a.id); return { surface: window.ART3D.surface(S.pr.model), source: a.k === 'up' ? 'upload' : 'premade', id: a.k === 'up' ? undefined : a.id, name: artName(a),
  original: a.k === 'up' ? `original-${up?.file.name}` : ar?.url, placement: { x: a.x, y: a.y, scale: a.s, degrees: a.r, fit: a.fit }, preview: `version-${i + 1}-art-preview.png`, note: 'Preview shows placement only; printable size to be confirmed from the proof.' }; };
async function artPreviewBlob(a) {   // same drawing as the 3D surface, for the shop's reference
  const src = window.ART3D?.canvas(), img = await artImg(a); if (!src || !img) return null; const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = (a.fit === 'cover' ? Math.max : Math.min)(c.width / iw, c.height / ih) * a.s;
  x.translate(c.width * a.x, c.height * a.y); x.rotate(a.r * Math.PI / 180); x.drawImage(img, -iw * k / 2, -ih * k / 2, iw * k, ih * k); return blobOf(c, 'image/png');
}

// ───────── pages ─────────
function contact(custom) {
  $('conT').textContent = custom ? 'Let\'s make your custom 3D print' : 'Get in touch'; $('conP').textContent = custom ? 'Send us your idea, a picture or your STL file, plus how many you need (32 minimum).' : 'Custom designs, questions, or an order you already sent.';
  const msg = custom ? 'Hi Saints Print Studio, I want a custom 3D print. ' : 'Hi Saints Print Studio, ', nice = C.phone.replace(/^\+?1?(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3'), way = (href, i, t, sub, off) => `<a class="btn line" ${off ? 'aria-disabled="true"' : `href="${esc(href)}"`}>${ic(i)}<span><b>${t}</b><small>${esc(sub)}</small></span></a>`;
  const ways = [];   // a missing number or email shows only in the preview, never to customers
  if (C.phone) ways.push(way(`sms:${C.phone}?&body=${encodeURIComponent(msg)}`, 'chat', 'Text us', nice || 'Your number goes here', !C.phone));
  if (C.email || !C.api) ways.push(way(`mailto:${C.email}?subject=${encodeURIComponent(custom ? 'Custom 3D print' : 'Question')}&body=${encodeURIComponent(msg)}`, 'mail', 'Email us', C.email || 'Your email goes here', !C.email));
  if (C.instagram) ways.push(way(`https://www.instagram.com/${C.instagram}/`, 'ig', 'Instagram', `@${C.instagram}`)); $('ways').innerHTML = ways.join('');
}
// When names change (owner edit here, or loaded from the shop), update every name on screen in place.
NM.subscribe(() => { artMemoFor = null; document.querySelectorAll('[data-key]').forEach((s) => { const [k, ...id] = s.dataset.key.split(':'), x = k === 'art' ? (isLid(id.join(':')) ? (lidIdx.has(id.join(':')) ? named('art')(lidIdx.get(id.join(':'))) : null) : artOf(id.join(':'))) : modelOf(id.join(':')); if (x && s.textContent !== x.name) s.textContent = x.name; });
  if (!$('v-order').hidden && !sent) render(); });
/* Dec 28 (quote studio): no owner controls on the customer site. Renaming, the libraries and orders live in SPS 2077 (/owner/, owner-only). */
// Dec 29 (v3): Resume quote on the home page whenever a quote is in progress (products already added and the one being made). The
// quote is saved when leaving the order page (Home, logo) and when the app is hidden or closed; reopening brings it all back.
const resume = document.createElement('a'); resume.className = 'btn cho big'; resume.id = 'resume'; resume.hidden = true; document.querySelector('#v-home .lede')?.after(resume);
resume.onclick = (e) => { e.preventDefault(); location.hash = S.flow === 'print' ? 'print' : 'mylar'; };
const started = () => (S.flow === 'print' ? !!S.pr.model || S.pr.step > 0 || S.pr.list.some((c) => c.art || c.adds?.length) : S.my.step > 0 || S.my.list.some((d) => d.front.layers.length || d.back.layers.length));
// v5 (Dec 29): every "Start your order" starts a new, blank product in the same quote. The product on screen is never lost: one
// waiting at its last step (contact & send) joins the quote like "Add another product"; one still being made is set aside as a draft,
// listed on Home ("Resume draft"), kept with its uploads, and never sent until it's finished and added. Resume quote is the only
// Home button that carries on with the product on screen.
const draftsBox = document.createElement('div'); draftsBox.id = 'drafts'; draftsBox.className = 'drafts'; resume.after(draftsBox);
const snapshot = () => ({ S: JSON.parse(JSON.stringify(S)), srcs: [...srcs], ups: [...ups] });
const goFlow = (f) => { if (location.hash === `#${f}`) route(); else location.hash = f; };
async function shelve() {   // false: it couldn't be put anywhere (stay put)
  if (!started()) return true;
  if (step() === 'sForm' && basket.length < 11 && (await appendProduct(null))) return true;
  parked.push(snapshot()); return true;
}
async function startItem(next) {
  if (busy || restoring) return; if (sent?.failed?.length) { goFlow(S.flow); return; }
  if (sent) { fresh(); } else if (!(await shelve())) return;
  const c = S.c; fresh(); S.c = c; S.flow = next; save(); goFlow(next);
}
async function openDraft(i) {
  const d = parked[i]; if (!d || busy || restoring) return; if (!sent && !(await shelve())) return;
  parked.splice(parked.indexOf(d), 1); const c = S.c; fresh(); S = d.S; S.c = c; srcs = d.srcs; d.ups.forEach(([id, u]) => ups.set(id, u)); last = JSON.stringify(S.my.list); save(); goFlow(S.flow);
}
for (const a of document.querySelectorAll('#v-home a.cho[href="#mylar"], #v-home a.cho[href="#print"]')) if (a !== resume) a.addEventListener('click', (e) => { e.preventDefault(); startItem(a.hash.slice(1)); });
function listDrafts() {
  draftsBox.replaceChildren(); if (sent) return;
  parked.forEach((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn line'; b.dataset.draft = i;
    b.textContent = `Resume draft ${i + 1} · ${d.S.flow === 'print' ? (modelOf(d.S.pr.model)?.name || '3D print') : 'Mylar bags'} (not in the quote yet)`; b.onclick = () => openDraft(i); draftsBox.append(b); });
}
function resumeUI() { listDrafts(); const n = basket.length + (started() ? 1 : 0); resume.hidden = !!sent || !n; resume.href = `#${S.flow === 'print' ? 'print' : 'mylar'}`; resume.innerHTML = `<b>Resume quote · ${n} item${n === 1 ? '' : 's'}</b><small>${basket.length ? `${basket.length} saved, ` : ''}${started() ? `${S.flow === 'print' ? '3D print' : 'Mylar bag'} in progress` : 'ready to send'}</small>`; }
let onOrder = false;
document.addEventListener('visibilitychange', () => { if (document.hidden && !sent && !restoring) save(); });
addEventListener('pagehide', () => { if (!sent && !restoring) save(); });
function route() {
  if (onOrder && !sent && !restoring) save();
  let v = location.hash.slice(1); if (v === 'order') v = 'mylar'; if (!['library', 'mylar', 'print', 'contact', 'custom'].includes(v)) v = 'home';
  const page = { mylar: 'order', print: 'order', custom: 'contact' }[v] || v; for (const n of ['home', 'library', 'order', 'contact']) $(`v-${n}`).hidden = n !== page;
  onOrder = page === 'order'; if (page === 'home') resumeUI();
  if (page === 'library') showLib(); if (page === 'contact') contact(v === 'custom');
  if (page === 'order') { if (sent?.failed?.length) { render(); return; } if (sent) fresh(); S.flow = v; sel = -1; view = gl ? '3d' : 'edit'; save(); render(); if (step() === 'sDesign' && window.V3) window.V3.face(S.my.side); } scrollTo(0, 0);
}
load(); last = JSON.stringify(S.my.list);
$('strip').innerHTML = cards(artList().slice(0, 10)); watch($('strip'));
// hero wall (Dec 29, Codex codex/sps-recovery-1229): the same shared, shuffled Mylar wall as SPS 2077 (/wall.mjs + /__sps_wall: visible bag premades
// only, new designs come in, hidden ones leave). Columns of printed bags, each doubled so the scroll loops. Never touches a customer's design.
import(new URL('wall.mjs', document.baseURI).href).then(({ rotateWall }) => rotateWall($('wall'), {
  columns: 8,
  fallback: () => C.art.map(([id]) => ({ id, group: 'Bags', thumb: `art/${id}.webp` })),
  paint: async (target, r, img) => { await pic('shade-std.webp').ready; drawBag(target, 240, { layers: [{ ...artLayer(r.id), wallImage: img }], bag: C.bags[0].id }); },
})).catch(() => console.warn('Background unavailable'));
for (const u of ['shade-std.webp', 'shade-side.webp']) pic(u).ready.then(redraw);
{ // Our work (Dec 28): Saint's 31 approved photos (gallery31.js: window.SHOP.work = [[slug, title], ...], files in showcase31/) in a square swipe carousel; tap one to see it big. It moves by itself only
  // while it's on screen, nobody has touched it, and the visitor hasn't asked for less motion.
  const W = Array.isArray(C.work) ? C.work : [], tr = $('showTrack'), n = W.length, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (!n) $('show').hidden = true; else {
    const small = (slug) => `showcase31/${encodeURIComponent(slug)}-s.webp`, big = (slug) => `showcase31/${encodeURIComponent(slug)}.webp`;
    tr.innerHTML = W.map(([slug, title], i) => `<button data-i="${i}" aria-label="Photo ${i + 1} of ${n}: ${esc(String(title).trim())}. Tap to enlarge."><img src="${small(slug)}" width="860" height="860" alt="${esc(String(title).trim())}, by Saints Print Studio" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" draggable="false"></button>`).join('');
    // Both sizes are real files: a slide that can't load its small copy uses the full one (and the reverse when enlarging);
    // only if both fail does it show a retry tile, and tapping retries.
    tr.querySelectorAll('img').forEach((im, i) => { im.onerror = () => { const t = +(im.dataset.t || 0); im.dataset.t = t + 1;
      if (t === 0) im.src = big(W[i][0]); else if (t === 1) im.src = `${small(W[i][0])}?retry=${Date.now()}`; else if (t === 2) im.src = `${big(W[i][0])}?retry=${Date.now()}`; else im.closest('button').classList.add('miss'); }; });
    W.slice(0, 2).forEach(([slug]) => { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'image'; l.href = small(slug); document.head.append(l); });
    let at = 0, timer = 0, held = false, seen = false, raf = 0;
    const mark = () => { at = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)); $('showAt').textContent = `${at + 1} / ${n}`; $('showDots').firstElementChild.style.width = `${((at + 1) / n) * 100}%`; };
    const go = (i) => { at = (i + n) % n; tr.scrollTo({ left: at * tr.clientWidth, behavior: still ? 'auto' : 'smooth' }); };
    const tick = () => { clearTimeout(timer); if (!still && !held && seen && !document.hidden) timer = setTimeout(() => { go(at + 1); tick(); }, 4500); };
    const hold = () => { held = true; clearTimeout(timer); };
    tr.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }, { passive: true });
    for (const ev of ['pointerdown', 'focusin', 'wheel', 'touchstart']) tr.addEventListener(ev, hold, { passive: true });
    $('showL').onclick = () => { hold(); go(at - 1); }; $('showR').onclick = () => { hold(); go(at + 1); };
    tr.onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); hold(); go(at + (e.key === 'ArrowRight' ? 1 : -1)); } };
    tr.onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; hold(); if (b.classList.contains('miss')) { const im = b.querySelector('img'); b.classList.remove('miss'); im.dataset.t = 0; im.src = `${small(W[b.dataset.i][0])}?retry=${Date.now()}`; return; }
      const si = $('showImg'); si.onerror = () => { si.onerror = null; si.src = b.querySelector('img').currentSrc || small(W[b.dataset.i][0]); }; si.src = big(W[b.dataset.i][0]); $('showImg').alt = b.querySelector('img').alt; $('showBig').showModal(); };
    $('showX').onclick = () => $('showBig').close(); $('showBig').onclick = (e) => { if (e.target === $('showBig')) $('showBig').close(); };
    document.addEventListener('visibilitychange', tick);
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; tick(); }, { threshold: 0.5 }).observe(tr); else { seen = true; tick(); }
    mark();
  }
}
S.my.list.forEach((d) => ['front', 'back'].forEach((s) => { d[s].layers = d[s].layers.filter((l) => !(l.k === 'lib' && isLid(l.id))); }));   // lid designs never go on a bag
S.my.list.forEach((d) => ['front', 'back'].forEach((s) => d[s].layers.forEach((l) => { if (l.k === 'lib' && artOf(l.id)?.url) pic(artOf(l.id).url).ready.then(redraw); })));
{ const inUse = fontsOf([...S.my.list.flatMap((d) => [...d.front.layers, ...d.back.layers]), ...S.pr.list.flatMap((c) => c.adds || [])]);
  FONTS.filter((f) => !fontFiles.has(f) || inUse.includes(f)).forEach((f) => useFont(f).then(redraw)); }
liveReady.then((j) => { if (!j) return; $('strip').innerHTML = cards(artList().slice(0, 10)); watch($('strip')); if (!$('v-library').hidden) showLib(); });
restoreDeep().then((receipt) => {   // the page opens once the saved quote (if any) is back
  last = JSON.stringify(S.my.list); addEventListener('hashchange', route); draftNote(!!DEEP.db);
  if (receipt) { S.flow = receipt.flow || S.flow; S.c = { ...S.c, ...receipt.c }; sent = { ...receipt.receipt, at: receipt.at }; route(); finish(sent); return; }
  const inUse = fontsOf([...S.my.list.flatMap((d) => [...d.front.layers, ...d.back.layers]), ...S.pr.list.flatMap((c) => c.adds || [])]); inUse.forEach((f) => useFont(f).then(redraw));
  route(); if (basket.length || DEEP.db) saveDeep();   // only the device copy: never rewrite the saved draft at startup (another tab or a just-changed draft wins)
});
if (C.api) fetch(`${C.api}/shop/art`).then((r) => (r.ok ? r.json() : null)).then((j) => {
  if (!j) return; extraArt = (j.art || []).filter((a) => a.url); extra3d = (j.models || []).filter((m) => m.url);
  if (extraArt.length) { $('strip').innerHTML = cards(artList().slice(0, 10)); watch($('strip')); if (!$('v-library').hidden) showLib(); redraw(); }
  if (extra3d.length && !$('v-order').hidden && !sent && step() === 'sModel') render();
}).catch(() => {});
}
