// Fotorealistiske scener: et baggrundsbillede, en figur og barnets egne øjne, mund eller ansigt.
// Billederne ligger i billeder/. Hvor de kommer fra, står i billeder/KILDER.md.

import { KLODS_FILER, nyDanser, dans, tegnFigur, seKrop, kropNu } from './klodser.js';

const V_OJE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const H_OJE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
const LAEBER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152,
  148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const PUNKTER = { V_OJE, H_OJE, LAEBER, OVAL };
export const SCENE_FILER = [];

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const lerred = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const filer = (navn, n) => Array.from({ length: n }, (_, i) => `billeder/${navn}_${String(i).padStart(2, '0')}.webp`);

// ---------- Billeder: kun den valgte scenes billeder ligger i hukommelsen ----------

async function hent(url) {
  const blob = await (await fetch(url)).blob();
  if (window.createImageBitmap) return createImageBitmap(blob);
  const i = new Image(); i.src = URL.createObjectURL(blob); await i.decode(); return i;
}
let aktiv = null, billeder = {}, valg = 0;
export async function klargoer(scene) {
  if (aktiv === scene) return true;
  const nr = ++valg;
  if (!scene) { slip(billeder); billeder = {}; aktiv = null; return true; }
  const nye = {};
  await Promise.all(scene.filer.map(async f => { nye[f] = await hent(f); }));
  if (nr !== valg) { slip(nye); return false; }
  slip(billeder); billeder = nye; aktiv = scene;
  return true;
}
const slip = b => Object.values(b).forEach(i => i.close?.());

// ---------- Udklip fra kameraet ----------

const kladde = [];
let kladdeNr = 0, maskeLaerred = null;
/** Klipper et stykke ud af kamerabilledet, rettet op og med blød kant. S = pixels pr. ansigtsenhed. */
function udklip(kilde, f, midte, halvB, halvH, S, liste, pad, blur) {
  const pts = f.raa || f.pts; // de udæmpede punkter passer præcist til netop dette billede
  const w = Math.ceil(halvB * 2 * S), h = Math.ceil(halvH * 2 * S);
  const c = kladde[kladdeNr] ||= lerred(8, 8); kladdeNr++;
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
  maskeLaerred ||= lerred(8, 8);
  if (maskeLaerred.width < w || maskeLaerred.height < h) { maskeLaerred.width = Math.max(maskeLaerred.width, w); maskeLaerred.height = Math.max(maskeLaerred.height, h); }
  const k = c.getContext('2d'), m = maskeLaerred.getContext('2d');
  const s = S / f.u, co = Math.cos(-f.rul) * s, si = Math.sin(-f.rul) * s;
  k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, c.width, c.height);
  k.setTransform(co, si, -si, co, w / 2 - (co * midte[0] - si * midte[1]), h / 2 - (si * midte[0] + co * midte[1]));
  k.drawImage(kilde, 0, 0);
  // Masken er skyggen af en form, der ligger uden for lærredet. Det giver blød kant, også i Safari.
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, maskeLaerred.width, maskeLaerred.height);
  m.shadowColor = '#000'; m.shadowBlur = blur * S; m.shadowOffsetX = 4000; m.fillStyle = '#000';
  const kant = liste.map(i => {
    const dx = pts[i][0] - midte[0], dy = pts[i][1] - midte[1];
    return [co * dx - si * dy, si * dx + co * dy];
  });
  // flyt kanten ud eller ind vinkelret på konturen, og rund hjørnerne
  const n = kant.length, areal = kant.reduce((a, p, i) => a + p[0] * kant[(i + 1) % n][1] - p[1] * kant[(i + 1) % n][0], 0), ret = areal > 0 ? 1 : -1;
  const ud = kant.map((p, i) => {
    const a = kant[(i + n - 1) % n], b = kant[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    return [p[0] + ty / l * pad * S * ret + w / 2 - 4000, p[1] - tx / l * pad * S * ret + h / 2];
  });
  const mid = i => [(ud[i % n][0] + ud[(i + 1) % n][0]) / 2, (ud[i % n][1] + ud[(i + 1) % n][1]) / 2];
  m.beginPath(); m.moveTo(...mid(0));
  for (let i = 1; i <= n; i++) m.quadraticCurveTo(...ud[i % n], ...mid(i));
  m.closePath(); m.fill(); m.fill();
  k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'destination-in'; k.drawImage(maskeLaerred, 0, 0);
  return { c, w, h };
}
const snit = (f, liste) => { const p = [0, 0], q = f.raa || f.pts; for (const i of liste) { p[0] += q[i][0]; p[1] += q[i][1]; } return [p[0] / liste.length, p[1] / liste.length]; };

/** Et punkt i ansigts-enheder, målt fra næseroden og rettet op. */
function lokal(f, p) {
  const dx = (p[0] - f.pts[168][0]) / f.u, dy = (p[1] - f.pts[168][1]) / f.u, co = Math.cos(-f.rul), si = Math.sin(-f.rul);
  return [co * dx - si * dy, si * dx + co * dy];
}
/** Øjne og mund, forstørret. g = skærm-pixels pr. ansigtsenhed. Papiret er allerede flyttet til næseroden. */
function oejneOgMund(ctx, kilde, f, g, { oje = 1.55, mund = 1.45, samlet = 1, loeft = 0 } = {}) {
  for (const [liste, stor, hb, hh, pad, blur] of [[V_OJE, oje, 19, 15, 0.9, 1.1], [H_OJE, oje, 19, 15, 0.9, 1.1], [LAEBER, mund, 38, 34, -0.35, 1.0]]) {
    const p = snit(f, liste), [x, y] = lokal(f, p), u = udklip(kilde, f, p, hb, hh, 6, liste, pad, blur), w = hb * 2 * g * stor, h = hh * 2 * g * stor;
    ctx.drawImage(u.c, 0, 0, u.w, u.h, x * samlet * g - w / 2, (y * (liste === LAEBER ? 1 : samlet) + loeft) * g - h / 2, w, h);
  }
}
/** Hele ansigtet, så det fylder en oval med radius rx, ry. */
function heltAnsigt(ctx, kilde, f, rx, ry, pad, blur) {
  const q = f.raa || f.pts, p = [(q[10][0] + q[152][0]) / 2, (q[10][1] + q[152][1]) / 2], u = udklip(kilde, f, p, 62, 82, 4, OVAL, pad, blur);
  const hoejde = Math.hypot(f.pts[10][0] - f.pts[152][0], f.pts[10][1] - f.pts[152][1]) / f.u / 2;
  const k = Math.max(rx / 47, ry / Math.max(52, hoejde - 3));
  ctx.drawImage(u.c, 0, 0, u.w, u.h, -62 * k, -82 * k, 124 * k, 164 * k);
}

// ---------- Tegning ----------

function baggrund(ctx, b, W, H) { const s = Math.max(W, H); ctx.drawImage(b, (W - s) / 2, (H - s) / 2, s, s); }
/** Som baggrund, men gulvet (gulv = andel af billedets højde) lægges lige bag figurernes fødder. */
function baggrundMedGulv(ctx, b, s, gulv) {
  const g = Math.max(s.W, s.H);
  ctx.drawImage(b, (s.W - g) / 2, klem(s.b * 0.90 - gulv * g, s.H - g, 0), g, g);
}
function skygge(ctx, x, y, rx, ry, styrke) {
  ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(10,12,25,${styrke})`); g.addColorStop(0.55, `rgba(10,12,25,${styrke * 0.55})`); g.addColorStop(1, 'rgba(10,12,25,0)');
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
}
/** Kartoffel og nugget: tingen følger barnets hoved rundt på skærmen. */
function ting(sprite, enheder, bg, valgmuligheder) {
  return (ctx, s) => {
    baggrund(ctx, billeder[bg], s.W, s.H); valgmuligheder.bagved?.(ctx, s);
    const b = billeder[sprite], liste = s.f.length ? s.f : [null];
    for (const f of liste) {
      const max = s.b * 0.92 / Math.sqrt(liste.length), h = f ? klem(f.u * s.k * enheder, s.b * 0.42, max) : s.b * 0.7, w = h * b.width / b.height, g = h / enheder;
      const a = f ? f.rul : Math.sin(s.t * 1.5) * 0.05, hop = Math.sin(s.t * 3) * h * 0.006;
      const m = f ? s.paa([(f.pts[10][0] + f.pts[152][0]) / 2, (f.pts[10][1] + f.pts[152][1]) / 2]) : [s.W / 2, s.b / 2];
      const x = klem(m[0], Math.min(w * 0.45, s.W / 2), Math.max(s.W - w * 0.45, s.W / 2)), y = klem(m[1], h * 0.5, Math.max(h * 0.5, s.b - h * 0.47)) + hop;
      if (valgmuligheder.skygge) skygge(ctx, x + w * 0.05, y + h * 0.05, w * 0.72, h * 0.62, 0.62);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.drawImage(b, -w / 2, -h / 2, w, h);
      if (f) { ctx.translate(0, valgmuligheder.y * g); oejneOgMund(ctx, s.kilde, f, g, valgmuligheder); }
      ctx.restore();
    }
  };
}
/** Figur med hul til ansigtet (hul: true) eller hoved ovenpå (hul: false). */
function figur(ctx, s, navn, f, midtX, bund, hoejde, { fase = 0, fart = 1, hul = true, gulv = true } = {}) {
  const S = SLOTS[navn], n = S.slot.length, i = Math.floor((s.t * 14 * fart + fase * n) % n), b = billeder[S.filer[i]], q = S.slot[i];
  const h = hoejde, w = h * b.width / b.height, x = midtX - w / 2, y = bund - h;
  const cx = x + q.x * w, cy = y + q.y * h, rx = q.rx * w, ry = q.ry * h, a = q.r + klem(f.rul, -0.6, 0.6) * (hul ? 0.65 : 1);
  if (gulv) skygge(ctx, midtX, bund - h * 0.045, w * 0.42, h * 0.055, 0.5);
  ctx.save();
  if (n === 1) { // ét stillbillede: figuren vugger og hopper lidt
    const v = s.t * 5 * fart + fase * 6;
    ctx.translate(midtX, bund - Math.abs(Math.sin(v)) * h * 0.022); ctx.rotate(Math.sin(v) * 0.045); ctx.translate(-midtX, -bund);
  }
  if (!hul) ctx.drawImage(b, x, y, w, h);
  ctx.save(); ctx.translate(cx, cy);
  if (hul) {
    ctx.save(); ctx.rotate(q.r); ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.07, ry * 1.07, 0, 0, 7); ctx.clip();
    ctx.fillStyle = '#1b1311'; ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
    ctx.rotate(a - q.r); heltAnsigt(ctx, s.kilde, f, rx, ry, 3, 1.5); ctx.rotate(q.r - a);
    ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0.06, 0.70, 0, 0, 1.06); g.addColorStop(0, 'rgba(20,8,4,0)'); g.addColorStop(1, 'rgba(20,8,4,.62)'); ctx.fillStyle = g; ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    ctx.restore();
  } else {
    ctx.rotate(a); skygge(ctx, 0, ry * 0.86, rx * 0.95, ry * 0.34, 0.6); heltAnsigt(ctx, s.kilde, f, rx, ry, 0.5, 1.1);
  }
  ctx.restore();
  if (hul) ctx.drawImage(b, x, y, w, h);
  ctx.restore();
}
function raekke(ctx, s, navn, hoejde, bredde, opt) {
  const l = [...s.f].sort((a, b) => a.pts[168][0] - b.pts[168][0]), n = l.length;
  l.forEach((f, i) => {
    const h = Math.min(hoejde * s.b, s.W / n * bredde), m = s.paa(f.pts[168])[0], fri = s.W / n;
    figur(ctx, s, navn, f, fri * (i + 0.5) + klem((m - s.W / 2) / s.W, -0.5, 0.5) * fri * 0.3, s.b * opt.bund, h, { ...opt, fase: i * 0.37 });
  });
}

const kylling = (ctx, s) => { baggrund(ctx, billeder['billeder/spand.webp'], s.W, s.H); raekke(ctx, s, 'kylling', 0.71, 0.80, { hul: false, bund: 1.0, gulv: false }); };
const kaninScene = (ctx, s) => {
  const g = ctx.createLinearGradient(0, 0, 0, s.H); g.addColorStop(0, '#f4f6fa'); g.addColorStop(0.66, '#e4e8f0'); g.addColorStop(0.74, '#d3d8e2'); g.addColorStop(1, '#eceff5');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H); raekke(ctx, s, 'kanin', 1.0, 1.2, { bund: 1.03 });
};
function sne(ctx, s, lag) {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 46; i++) {
    const r = (0.0016 + 0.0042 * ((i * 0.618) % 1) ** 2) * s.H * (lag ? 1.7 : 1), fart = 0.05 + 0.09 * ((i * 0.37 + lag * 0.5) % 1) + lag * 0.05;
    const y = ((i * 0.7548 + s.t * fart) % 1.1 - 0.05) * s.H, x = ((i * 0.5698 + lag * 0.31 + Math.sin(s.t * 0.7 + i) * 0.015) % 1) * s.W;
    ctx.globalAlpha = 0.45 + 0.5 * ((i * 0.23) % 1); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
const rensdyr = (ctx, s) => {
  baggrund(ctx, billeder['billeder/sne.webp'], s.W, s.H); sne(ctx, s, 0);
  if (s.f.length) {
    const l = [...s.f].sort((a, b) => a.pts[168][0] - b.pts[168][0]), h = Math.min(s.b * 0.86, s.W * 0.66);
    figur(ctx, s, 'loft', l[l.length > 1 ? 1 : 0], s.W * 0.715, s.b * 0.95, h, { fart: 0.42 });
    figur(ctx, s, 'lob', l[0], s.W * 0.265, s.b * 1.0, h, { fart: 1 });
  }
  sne(ctx, s, 1);
};
// Det regner med chips, og der kommer mange flere, når nogen åbner munden
const SMAA = ['billeder/chiplille.webp', 'billeder/chip1.webp', 'billeder/chip2.webp'];
let regn = [], regnT = 0, regnKoe = 0;
function chipsregn(ctx, s, foran) {
  if (!foran) {
    const dt = klem(s.t - regnT, 0, 0.1); regnT = s.t;
    regnKoe += dt * (1.5 + 16 * Math.max(0, ...s.f.map(f => f.aaben)));
    while (regnKoe > 1) { regnKoe--; if (regn.length < 45) regn.push({ x: Math.random(), y: -0.15, v: 0.25 + Math.random() * 0.25, a: Math.random() * 6.3, d: (Math.random() - 0.5) * 5, k: Math.random() * 3 | 0, r: 0.10 + Math.random() * 0.07, foran: Math.random() < 0.35 }); }
    for (const c of regn) { c.v += dt * 0.55; c.y += c.v * dt; c.a += c.d * dt; }
    regn = regn.filter(c => c.y < 1.2);
  }
  const m = Math.min(s.W, s.H);
  for (const c of regn) if (c.foran === foran) {
    const b = billeder[SMAA[c.k]], w = c.r * m * (foran ? 1.35 : 1), h = w * b.height / b.width;
    ctx.save(); ctx.translate(c.x * s.W, c.y * s.H); ctx.rotate(c.a); ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(c.a * 1.3))); // vipper i luften
    ctx.drawImage(b, -w / 2, -h / 2, w, h); ctx.restore();
  }
}
const storChip = ting('billeder/chip0.webp', 218, 'billeder/chipsbg.webp', { oje: 1.6, mund: 1.5, y: -30, skygge: true, bagved: (ctx, s) => chipsregn(ctx, s, false) });
const chips = (ctx, s) => { storChip(ctx, s); chipsregn(ctx, s, true); };

// Farvekridttegning: vinduerne er øjnene, og døren er munden
const T = n => billeder[`billeder/tegn${n}.webp`];
function enDel(ctx, kilde, f, liste, x, y, stoerrelse, hb, hh, pad, blur) {
  const u = udklip(kilde, f, snit(f, liste), hb, hh, 6, liste, pad, blur);
  ctx.drawImage(u.c, 0, 0, u.w, u.h, x - hb * stoerrelse, y - hh * stoerrelse, hb * 2 * stoerrelse, hh * 2 * stoerrelse);
}
const hus = (ctx, s) => {
  const { W, H, b, t } = s, jord = b * 0.74, aaben = Math.max(0, ...s.f.map(f => f.aaben)), m = Math.min(W, H);
  baggrund(ctx, T('himmel'), W, H);
  const sol = m * 0.24; ctx.save(); ctx.translate(W * 0.11, m * 0.14); ctx.rotate(t * 0.15); ctx.drawImage(T('sol'), -sol / 2, -sol / 2, sol, sol); ctx.restore();
  for (const [y, w, v, x] of [[0.10, 0.34, 0.012, 0.55], [0.27, 0.24, 0.018, 0.05]]) { const sw = w * m; ctx.drawImage(T('sky'), ((x + t * v) % 1.3) * (W + sw) - sw, y * m, sw, sw * 300 / 560); }
  // regnbuen hopper lidt, når munden åbnes
  const rx = Math.min(W * 0.49, b * 0.78), ry = Math.min(b * 0.71, rx * 1.4) * (1 + aaben * 0.025 * Math.sin(t * 9));
  ctx.drawImage(T('regnbue'), W / 2 - rx, jord + b * 0.03 - ry, rx * 2, ry);
  ctx.drawImage(T('graes'), -W * 0.02, jord - b * 0.03, W * 1.04, H - jord + b * 0.05);
  const liste = s.f.length ? [...s.f].sort((p, q) => p.pts[168][0] - q.pts[168][0]) : [null], n = liste.length;
  liste.forEach((f, i) => {
    const bund = b * 0.985, h = Math.min(bund - jord + ry * 0.60, W * 0.94 / n * 1040 / 900), g = h / 1040, w = 900 * g, x = W * (i + 0.5) / n + (n > 1 ? 0 : (f ? klem((s.paa(f.pts[168])[0] / W - 0.5) * 0.12, -0.06, 0.06) * rx : 0));
    ctx.save(); ctx.translate(x, bund); ctx.rotate((f ? klem(f.rul, -0.5, 0.5) * 0.35 : 0) + Math.sin(t * 2.2 + i) * 0.012); ctx.scale(g, g * (1 + (f ? f.aaben : 0) * 0.02 * Math.sin(t * 9))); ctx.translate(-450, -1040);
    for (let k = 0; k < 6; k++) { // røg fra skorstenen
      const q = (t * 0.28 + k / 6) % 1, r = (34 + 85 * q) * (1 + (f ? f.aaben : 0) * 0.5);
      ctx.globalAlpha = Math.min(1, q * 8) * (1 - q); ctx.drawImage(T('roeg'), 678 + Math.sin(q * 5 + k) * 26 + q * 70 - r, 60 - q * 270 - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1; ctx.drawImage(T('hus'), 0, 0);
    if (f) {
      enDel(ctx, s.kilde, f, V_OJE, 270, 584, 8.2, 19, 15, 0.9, 1.1); enDel(ctx, s.kilde, f, H_OJE, 630, 584, 8.2, 19, 15, 0.9, 1.1);
      enDel(ctx, s.kilde, f, LAEBER, 450, 884, 6.6, 38, 34, -0.35, 1.0);
    }
    ctx.restore();
  });
};

// Barnets egen tegning. Den sorte plet er et hul, og bag hullet er ansigtet.
const TEGNING = { b: 2230, h: 1218, x: 965, y: 566, rx: 272, ry: 226, sort: 352, brun: '#ae5d1e' };
const tegning = (ctx, s) => {
  const { W, H, t } = s, d = TEGNING, g = Math.min(s.b * 1.01 / 1010, W / 1080), y0 = s.b * 1.01 - d.h * g, x0 = d.b * g > W ? klem(W / 2 - d.x * g, W - d.b * g, 0) : (W - d.b * g) / 2;
  // fortsæt tegningens farver ud til skærmens kanter
  ctx.fillStyle = d.brun; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, Math.max(0, x0 + d.sort * g), H);
  ctx.save(); ctx.translate(x0, y0); ctx.scale(g, g);
  ctx.save(); ctx.beginPath(); ctx.rect(d.x - d.rx, d.y - d.ry, d.rx * 2, d.ry * 2); ctx.clip();
  ctx.fillStyle = '#000'; ctx.fillRect(d.x - d.rx, d.y - d.ry, d.rx * 2, d.ry * 2);
  const l = [...s.f].sort((a, b) => a.pts[168][0] - b.pts[168][0]), n = l.length;
  l.forEach((f, i) => {
    ctx.save();
    if (n === 1) { // ét ansigt fylder hele pletten, fra panden til under munden
      const p = f.raa || f.pts, top = lokal(f, p[10])[1] * 0.62, bund = lokal(f, p[17])[1] + 7, k = Math.min(4.0, d.ry * 1.72 / (bund - top)) / f.u, m = (top + bund) / 2 * f.u, co = Math.cos(f.rul), si = Math.sin(f.rul);
      ctx.translate(d.x + 28, d.y + 16); ctx.rotate(-f.rul * 0.6); ctx.scale(k, k); ctx.translate(-(p[168][0] - si * m), -(p[168][1] + co * m)); ctx.drawImage(s.kilde, 0, 0);
    } else {
      const r = Math.min(d.rx / n * 0.98, d.ry * 0.72); ctx.translate(d.x + (i - (n - 1) / 2) * r * 2.02, d.y + Math.sin(t * 3 + i * 2) * 5); ctx.rotate(klem(f.rul, -0.5, 0.5) * 0.7); heltAnsigt(ctx, s.kilde, f, r, r * 1.3, 1, 1.2);
    }
    ctx.restore();
  });
  ctx.restore();
  ctx.drawImage(billeder['billeder/tegning.webp'], 0, 0, d.b, d.h); ctx.restore();
};

const pommes = (ctx, s) => {
  const side = Math.max(s.W, s.H); baggrund(ctx, billeder['billeder/ketchup.webp'], s.W, s.H);
  const b = billeder['billeder/fritte.webp'], liste = s.f.length ? [...s.f].sort((p, q) => p.pts[168][0] - q.pts[168][0]) : [null], n = liste.length;
  liste.forEach((f, i) => {
    const bx = s.W / 2 + (i - (n - 1) / 2) * side * 0.21, by = s.H / 2 + (0.557 - 0.5) * side + (i % 2) * side * 0.03;
    const h = Math.min(side * 0.50, by - s.H * 0.03) * (1 + 0.02 * Math.sin(s.t * 6 + i)), w = side * 0.135 / Math.sqrt(n);
    const a = (f ? klem(f.rul * 0.8 + (s.paa(f.pts[168])[0] / s.W - 0.5) * 0.45 / n, -0.5, 0.5) : 0) + Math.sin(s.t * 2.6 + i * 2) * 0.035;
    ctx.save();
    // bunden dypper ned i ketchuppen
    ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(s.W + 9, -9); ctx.lineTo(s.W + 9, by); ctx.lineTo(bx + w * 0.8, by); ctx.ellipse(bx, by, w * 0.8, w * 0.26, 0, 0, Math.PI); ctx.lineTo(-9, by); ctx.closePath(); ctx.clip();
    ctx.translate(bx, by + w * 0.2); ctx.rotate(a);
    arme(ctx, w, h, s.t + i * 1.3, f ? f.aaben : 0);
    ctx.drawImage(b, -w / 2, -h, w, h);
    const g = ctx.createLinearGradient(0, -h * 0.16, 0, 0); g.addColorStop(0, 'rgba(150,20,4,0)'); g.addColorStop(0.75, 'rgba(150,16,3,.65)'); g.addColorStop(1, 'rgba(110,8,2,.95)');
    ctx.globalCompositeOperation = 'source-atop'; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(-w * 0.44, -h * 0.16, w * 0.90, h * 0.16);
    if (f) { ctx.translate(0, -h * 0.80); oejneOgMund(ctx, s.kilde, f, w / 62, { oje: 1.45, mund: 1.2, loeft: 0 }); }
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.ellipse(bx, by + w * 0.02, w * 0.72, w * 0.25, 0, 0, Math.PI); ctx.lineWidth = w * 0.10; ctx.strokeStyle = 'rgba(120,8,2,.55)'; ctx.stroke(); ctx.beginPath(); ctx.ellipse(bx, by + w * 0.06, w * 0.74, w * 0.25, 0, 0.5, 2.0); ctx.lineWidth = w * 0.03; ctx.strokeStyle = 'rgba(255,190,170,.6)'; ctx.stroke(); ctx.restore();
  });
};
function arme(ctx, w, h, t, aaben) {
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = '#17110d';
  for (const s of [-1, 1]) {
    const v = Math.sin(t * 5 + s) * 0.35 + aaben * 0.7, x0 = s * w * 0.42, y0 = -h * 0.47, x1 = s * w * 0.95, y1 = y0 + w * 0.32 - v * w * 0.2, x2 = s * w * (1.02 + 0.16 * Math.cos(t * 5)), y2 = y0 - w * (0.35 + v * 0.6);
    ctx.lineWidth = w * 0.075; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x2, y2, w * 0.095, 0, 7); ctx.fill();
    ctx.lineWidth = w * 0.06; ctx.beginPath(); for (const q of [-0.5, 0, 0.5]) { ctx.moveTo(x2, y2); ctx.lineTo(x2 + Math.sin(q + s * 0.2) * w * 0.2, y2 - Math.cos(q) * w * 0.2); } ctx.stroke();
  }
}

/*SLOTS*/
// Hvor ansigtet sidder i hvert billede (lavet sammen med billederne)
const SLOTS = {
  kylling: { filer: filer('kylling', 1), slot: [{x:0.5223,y:-0.0375,rx:0.1467,ry:0.2354,r:0.0966}] },
  kanin: { filer: filer('kanin', 12), slot: [{x:0.5014,y:0.2928,rx:0.1315,ry:0.1424,r:0.0},{x:0.523,y:0.2838,rx:0.1315,ry:0.1424,r:-0.0351},{x:0.5391,y:0.2755,rx:0.1313,ry:0.1423,r:-0.0608},{x:0.5455,y:0.2691,rx:0.1311,ry:0.1419,r:-0.0702},{x:0.5402,y:0.2659,rx:0.1309,ry:0.1413,r:-0.0606},{x:0.524,y:0.2671,rx:0.1308,ry:0.1407,r:-0.0348},{x:0.5014,y:0.2734,rx:0.1306,ry:0.1405,r:0.0},{x:0.4787,y:0.2671,rx:0.1308,ry:0.1407,r:0.0348},{x:0.4626,y:0.2659,rx:0.1309,ry:0.1413,r:0.0606},{x:0.4572,y:0.2691,rx:0.1311,ry:0.1419,r:0.0702},{x:0.4636,y:0.2755,rx:0.1312,ry:0.1423,r:0.0608},{x:0.4797,y:0.2838,rx:0.1313,ry:0.1424,r:0.0351}] },
  lob: { filer: filer('lob', 1), slot: [{x:0.5151,y:0.3298,rx:0.2095,ry:0.1146,r:0.0103}] },
  dino: { filer: filer('dino', 1), slot: [{x:0.3617,y:0.3448,rx:0.1639,ry:0.1347,r:-0.03}] },
  katroed: { filer: filer('katroed', 1), slot: [{x:0.4275,y:0.2779,rx:0.1854,ry:0.1428,r:-0.0301}] },
  katsmoking: { filer: filer('katsmoking', 1), slot: [{x:0.4275,y:0.2779,rx:0.1854,ry:0.1428,r:-0.0301}] },
  kattrefarvet: { filer: filer('kattrefarvet', 1), slot: [{x:0.4275,y:0.2779,rx:0.1854,ry:0.1428,r:-0.0301}] },
  loft: { filer: filer('loft', 1), slot: [{x:0.5007,y:0.3494,rx:0.136,ry:0.1275,r:0.0}] },
};
/*SLUT*/

// Burger: øjnene sidder på bollen, munden på bøffen, og den gaber, når barnet gør
const burger = (ctx, s) => {
  baggrund(ctx, billeder['billeder/fritterbg.webp'], s.W, s.H);
  const liste = s.f.length ? [...s.f].sort((a, b) => a.u - b.u) : [null];
  for (const f of liste) {
    const max = Math.min(s.W * 0.96, s.b * 1.3) / Math.sqrt(liste.length), w = f ? klem(f.u * s.k * 260, max * 0.62, max) : max * 0.8, g = w / 1390, h = 864 * g, gab = f ? f.aaben : 0;
    const m = f ? s.paa([(f.pts[10][0] + f.pts[152][0]) / 2, (f.pts[10][1] + f.pts[152][1]) / 2]) : [s.W / 2, s.b / 2];
    const x = klem(m[0], w * 0.46, Math.max(w * 0.46, s.W - w * 0.46)), y = klem(m[1], h * 0.62, Math.max(h * 0.62, s.b - h * 0.48));
    skygge(ctx, x, y + h * 0.42, w * 0.50, h * 0.16, 0.8);
    ctx.save(); ctx.translate(x, y); ctx.rotate(f ? f.rul : Math.sin(s.t * 1.5) * 0.04); ctx.scale(g, g); ctx.translate(-690, -432);
    ctx.drawImage(billeder['billeder/burgerbund.webp'], 0, gab * 14);
    if (f) enDel(ctx, s.kilde, f, LAEBER, 705, 622 + gab * 14, 8.6, 38, 34, -0.35, 1.0);
    ctx.save(); ctx.translate(690, 400 - gab * 62); ctx.rotate(-gab * 0.045); ctx.translate(-690, -400);
    ctx.drawImage(billeder['billeder/burgertop.webp'], 0, 0);
    if (f) { enDel(ctx, s.kilde, f, V_OJE, 500, 232, 9.6, 19, 15, 0.9, 1.1); enDel(ctx, s.kilde, f, H_OJE, 880, 232, 9.6, 19, 15, 0.9, 1.1); }
    ctx.restore(); ctx.restore();
  }
};
// Dinosaur: brøler og ryster, når munden er åben
const dino = (ctx, s) => {
  const broel = Math.max(0, ...s.f.map(f => f.aaben)), r = broel * s.b * 0.006;
  ctx.save(); ctx.translate(Math.sin(s.t * 61) * r, Math.sin(s.t * 47) * r);
  baggrundMedGulv(ctx, billeder['billeder/jungle.webp'], s, 0.80); raekke(ctx, s, 'dino', 0.93, 1.15, { bund: 1.0, fart: 0.6 }); ctx.restore();
};
// Tre plyskatte. Er der færre børn end katte, er det samme barn flere katte
const katte = (ctx, s) => {
  baggrundMedGulv(ctx, billeder['billeder/stue.webp'], s, 0.76);
  const l = [...s.f].sort((a, b) => a.pts[168][0] - b.pts[168][0]); if (!l.length) return;
  const h = Math.min(s.b * 0.86, s.W * 0.80), side = Math.min(s.W * 0.33, h * 0.66);
  [['katsmoking', -1, 0.86, 0.93, 0], ['kattrefarvet', 1, 0.86, 0.93, l.length - 1], ['katroed', 0, 1, 1.0, l.length > 2 ? 1 : 0]].forEach(([navn, x, k, bund, i], n) =>
    figur(ctx, s, navn, l[i], s.W / 2 + x * side + h * 0.03, s.b * bund, h * k, { fase: n * 0.35, fart: 0.8 }));
};

// Hus, hvor man kigger ud ad det vindue, man er nærmest. Gardinerne går til og fra.
const HUS = { forhold: 1.0746, ruder: [[0.1338,0.6312,0.3562,0.8586],[0.6438,0.6312,0.8662,0.8586],[0.1338,0.3338,0.3562,0.5612],[0.6438,0.3338,0.8662,0.5612]].map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1, aaben: 0, f: null })) };
let husT = 0;
const vinduer = (ctx, s) => {
  const { W, H, b, t } = s, dt = klem(t - husT, 0, 0.1); husT = t;
  baggrundMedGulv(ctx, billeder['billeder/have.webp'], s, 0.80);
  const h = Math.min(b * 1.17, W * 0.98 / HUS.forhold), w = h * HUS.forhold, x = (W - w) / 2, y = b * 0.985 - h;
  skygge(ctx, W / 2, y + h * 0.985, w * 0.56, h * 0.05, 0.55);
  // Hvem står ved hvilket vindue? Lidt træghed, så man ikke hopper frem og tilbage på midten
  const taget = new Set();
  for (const f of [...s.f].sort((p, q) => q.u - p.u)) {
    const m = f.minde ||= {}, p = s.paa(f.pts[168]), px = p[0] / W, py = p[1] / b, foer = m.rude;
    const v = i => { const r = HUS.ruder[i], midtX = r.x0 < 0.5 ? 0 : 1, midtY = r.y0 < 0.45 ? 0 : 1; return Math.abs((px - 0.5) * 2 + (0.5 - midtX) * 1.0) + Math.abs((py - 0.46) * 2.4 + (0.5 - midtY) * 1.0) * 0.8 - (i === foer ? 0.16 : 0) + (taget.has(i) ? 9 : 0); };
    m.rude = [0, 1, 2, 3].sort((i, j) => v(i) - v(j))[0]; taget.add(m.rude); HUS.ruder[m.rude].f = f;
  }
  HUS.ruder.forEach((r, i) => {
    r.aaben = klem(r.aaben + (taget.has(i) ? dt * 3.2 : -dt * 3.6), 0, 1);
    // et ansigt, der er gået til et andet vindue, følger stadig med, mens gardinet går for
    if (r.f && !taget.has(i)) r.f = s.f.find(f => f.minde === r.f.minde) || r.f;
    const rx = x + r.x0 * w, ry = y + r.y0 * h, rw = (r.x1 - r.x0) * w, rh = (r.y1 - r.y0) * h, o = r.aaben * r.aaben * (3 - 2 * r.aaben);
    ctx.save(); ctx.beginPath(); ctx.rect(rx - 2, ry - 2, rw + 4, rh + 4); ctx.clip();
    const g = ctx.createRadialGradient(rx + rw / 2, ry + rh * 0.4, 0, rx + rw / 2, ry + rh * 0.4, rw * 0.8); g.addColorStop(0, '#f3d9a8'); g.addColorStop(1, '#a9793f'); ctx.fillStyle = g; ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
    if (r.f && o > 0.01) {
      const f = r.f, q = f.raa || f.pts, k = rh / 178 / f.u, mx = (q[10][0] + q[152][0]) / 2, my = (q[10][1] + q[152][1]) / 2, p = s.paa([mx, my]);
      const dx = klem(p[0] / W - (r.x0 < 0.5 ? 0.33 : 0.67), -0.3, 0.3) * rw * 0.7, dy = (1 - o) * rh * 0.5; // kigger op nedefra
      ctx.save(); ctx.translate(rx + rw / 2 + dx, ry + rh * 0.50 + dy); ctx.scale(k, k); ctx.drawImage(s.kilde, -mx, -my); ctx.restore();
      const l = ctx.createLinearGradient(0, ry, 0, ry + rh * 0.22); l.addColorStop(0, 'rgba(30,15,5,.5)'); l.addColorStop(1, 'rgba(30,15,5,0)'); ctx.fillStyle = l; ctx.fillRect(rx, ry, rw, rh * 0.22);
    }
    const gb = rw * (0.52 - 0.40 * o), blaf = Math.sin(t * 1.6 + i * 2) * rw * 0.006;
    for (const side of [-1, 1]) { ctx.save(); ctx.translate(side < 0 ? rx - 2 : rx + rw + 2, ry - 2); ctx.scale(-side, 1); ctx.drawImage(billeder['billeder/gardin.webp'], 0, 0, gb + blaf + 2, rh + 4); ctx.restore(); }
    ctx.restore();
  });
  ctx.drawImage(billeder['billeder/hus3d.webp'], x, y, w, h);
};

// Tændstikæske: skuffen glider ud, når der er et ansigt, og lukker igen, når det forsvinder.
// Billederne er 1140 x 870, og 300 pixels er én enhed. Æsken er 2,7 enheder bred.
const AE = { b: 1140, h: 870, ud: 1.80 * 300, x: 0.6237 * 1140, y: 0.4244 * 870 };
const aesker = []; let aeskeT = 0;
const aeske = (ctx, s) => {
  const { W, H, b, t } = s, dt = klem(t - aeskeT, 0, 0.1); aeskeT = t;
  baggrund(ctx, billeder['billeder/bord.webp'], W, H);
  // hvert barn beholder sin æske
  const fri = new Set(s.f);
  for (const a of aesker) { a.f = s.f.find(f => f.minde && f.minde === a.minde) || null; if (a.f) fri.delete(a.f); }
  for (const f of fri) { let a = aesker.find(a => !a.f); if (!a) aesker.push(a = { aaben: 0, set: -9, minde: null, huske: lerred(8, 8) }); a.f = f; a.minde = f.minde; }
  if (!aesker.length) aesker.push({ aaben: 0, set: -9, minde: null, huske: lerred(8, 8) });
  for (const a of aesker) {
    if (a.f) a.set = t;
    const mod = t - a.set < 0.35 ? 1 : 0; // et enkelt blink fra ansigtsfinderen lukker ikke skuffen
    a.aaben = klem(a.aaben + (mod ? dt * 1.9 : -dt * 2.4), 0, 1);
  }
  for (let i = aesker.length - 1; i > 0; i--) if (!aesker[i].f && aesker[i].aaben === 0) aesker.splice(i, 1);
  if (aesker.length > 1 && !aesker[0].f && aesker[0].aaben === 0) aesker.shift();
  const n = aesker.length, raekkeH = b / n;
  aesker.forEach((a, i) => {
    const o = a.aaben < 1 ? 1 - (1 - a.aaben) ** 3 : 1, g = Math.min(W * 0.94 / (4.5 * 300), raekkeH * 0.94 / 690), ud = AE.ud * o;
    // lukket æske: rasler lidt en gang imellem, så man får lyst til at kigge
    const r = a.aaben === 0 ? Math.max(0, Math.sin(t * 1.3) - 0.8) * 5 : 0;
    ctx.save(); ctx.translate(W / 2 - ud * g / 2, raekkeH * (i + 0.5)); ctx.rotate(-0.03 + Math.sin(t * 38) * 0.018 * r); ctx.scale(g, g); ctx.translate(-AE.b / 2, -AE.h / 2);
    const blok = (x, w, y, h) => { ctx.save(); ctx.shadowColor = 'rgba(15,5,0,.75)'; ctx.shadowBlur = 46 * g; ctx.shadowOffsetX = 26 * g; ctx.shadowOffsetY = 30 * g; ctx.fillStyle = '#2a1206'; ctx.fillRect(x, y, w, h); ctx.restore(); };
    if (o > 0.01) {
      blok(180 + ud, 780, 160, 540);
      ctx.save(); ctx.beginPath(); ctx.rect(560, -200, 2000, 1400); ctx.clip(); // resten er inde i hylsteret
      ctx.translate(ud, 0); ctx.drawImage(billeder['billeder/aeskuffe.webp'], 0, 0);
      const h = a.huske;
      if (a.f) { // gem det seneste ansigt, så det stadig ligger der, mens skuffen lukker
        if (h.width !== 420) { h.width = 420; h.height = 560; }
        const k = h.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 420, 560); k.translate(210, 280); k.rotate(klem(a.f.rul, -0.4, 0.4)); heltAnsigt(k, s.kilde, a.f, 150, 196, 1.5, 1.3);
      }
      const gab = a.f ? a.f.aaben : 0;
      skygge(ctx, AE.x + 14, AE.y + 14, 178, 208, 0.55); ctx.drawImage(h, AE.x - 210, AE.y - 280 - 8 - gab * 14);
      ctx.save(); ctx.translate(0, 34 + gab * 8 + Math.sin(t * 1.8) * 3); ctx.drawImage(billeder['billeder/aetaeppe.webp'], 0, 0); ctx.restore();
      ctx.translate(-ud, 0); // skyggen fra hylsterets kant
      const l = ctx.createLinearGradient(975, 0, 1065, 0); l.addColorStop(0, 'rgba(20,8,0,.62)'); l.addColorStop(1, 'rgba(20,8,0,0)'); ctx.fillStyle = l; ctx.fillRect(975, 158, Math.min(90, ud), 545);
      ctx.restore();
    }
    blok(172, 796, 148, 560); ctx.drawImage(billeder['billeder/aehylster.webp'], 0, 0);
    ctx.restore();
  });
};

// Klodsfigur: barnets øjne og mund på et klodshoved. Uden ansigt smiler hovedet selv
function klodsansigt(ctx, s, f) {
  if (f) {
    const gab = f.aaben * 0.05;
    enDel(ctx, s.kilde, f, V_OJE, -0.35, -0.90 - gab, 0.0150, 19, 15, 0.9, 1.1); enDel(ctx, s.kilde, f, H_OJE, 0.35, -0.90 - gab, 0.0150, 19, 15, 0.9, 1.1);
    enDel(ctx, s.kilde, f, LAEBER, 0, -0.42, 0.0128, 38, 34, -0.35, 1.0); return;
  }
  for (const q of [-1, 1]) for (const [r, c, dx, dy] of [[0.15, '#fff', 0, 0], [0.095, '#2b1d3a', 0, 0.01], [0.035, '#fff', -0.035, -0.035]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(q * 0.33 + dx, -0.88 + dy, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#2b1d3a'; ctx.lineWidth = 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -0.60, 0.26, 0.5, Math.PI - 0.5); ctx.stroke();
}
const klodshoved = (ctx, s) => {
  baggrund(ctx, billeder['billeder/klodsbunke.webp'], s.W, s.H);
  const b = billeder['billeder/kl_hoved.webp'], liste = s.f.length ? [...s.f].sort((p, q) => p.u - q.u) : [null], n = Math.sqrt(liste.length);
  for (const f of liste) { // hovedet er 1,56 enheder bredt og 2,1 højt med hatten på
    const g = f ? klem(f.u * s.k * 100 * 1.25, s.b * 0.26, Math.min(s.b * 0.44, s.W * 0.46) / n) : Math.min(s.b * 0.38, s.W * 0.4), m = f ? s.paa(f.pts[168]) : [s.W / 2, s.b * 0.55];
    const x = klem(m[0], g * 0.9, s.W - g * 0.9), y = klem(m[1] + g * 0.85, g * 2.1, Math.max(g * 2.1, s.b - g * 0.02)), hop = f ? 0 : Math.sin(s.t * 3) * 0.03;
    skygge(ctx, x + g * 0.08, y - g * 0.62, g * 1.35, g * 1.2, 0.7);
    ctx.save(); ctx.translate(x, y - g * 0.7); ctx.rotate(f ? f.rul : Math.sin(s.t * 1.7) * 0.06); ctx.translate(0, g * (0.7 + hop)); ctx.scale(g, g);
    ctx.drawImage(b, -330 / 300, -628.4 / 300, b.width / 300, b.height / 300); klodsansigt(ctx, s, f); ctx.restore();
  }
};
// Hele figuren danser. Kroppen fra kameraet hører til det ansigt, den passer på. De andre danser efter hovedet
const alene = nyDanser(); let dansT = 0;
const klodsdans = (ctx, s) => {
  const dt = klem(s.t - dansT, 0, 0.1); dansT = s.t;
  seKrop(s.kilde, s.t); const krop = kropNu(s.t);
  baggrundMedGulv(ctx, billeder['billeder/stue.webp'], s, 0.76);
  let l = [...s.f].sort((a, b) => a.pts[168][0] - b.pts[168][0]), ejer = null;
  if (krop) { let bedst = Infinity; for (const f of l) { const d = Math.hypot(krop[0][0] - f.pts[4][0], krop[0][1] - f.pts[4][1]) / f.u; if (d < 60 && d < bedst) { bedst = d; ejer = f; } } }
  if (!l.length || (krop && !ejer && krop[11][2] > 0.6 && krop[12][2] > 0.6)) l = [...l, null]; // en krop uden ansigt, fx når man danser med ryggen til
  const n = l.length, g = Math.min(s.b * 0.93 / 5.35, s.W / n / 3.4);
  l.forEach((f, i) => {
    const d = f ? ((f.minde ||= {}).dans ||= nyDanser()) : alene, k = f === ejer ? krop : null, fri = s.W / n;
    if (!f && !k) { const q = s.t * 3; dans(d, null, { pts: { 168: [Math.sin(q) * 9, Math.abs(Math.sin(q)) * 12, 0] }, u: 1, rul: Math.sin(q) * 0.1 }, s.t, dt); } else dans(d, k, f, s.t, dt);
    const p = f ? f.pts[168] : k ? k[0] : null, vx = p ? klem((s.paa(p)[0] - s.W / 2) / s.W, -0.5, 0.5) : 0;
    tegnFigur(ctx, billeder, d, fri * (i + 0.5) + vx * Math.max(0, fri - g * 3) * (n > 1 ? 0.3 : 0.9), s.b * 0.975, g, c => klodsansigt(c, s, f));
  });
};

const S = (navn, tegn, ...f) => ({ navn, tegn, filer: f.flat() });
export const SCENER = {
  kartoffel: S('kartoffel', ting('billeder/kartoffel.webp', 236, 'billeder/jord.webp', { oje: 1.7, mund: 1.55, y: -34, skygge: true }), 'billeder/kartoffel.webp', 'billeder/jord.webp'),
  nugget: S('nugget', ting('billeder/nugget.webp', 236, 'billeder/drivein.webp', { oje: 1.65, mund: 1.5, y: -36 }), 'billeder/nugget.webp', 'billeder/drivein.webp'),
  chips: S('chips', chips, 'billeder/chip0.webp', 'billeder/chipsbg.webp', SMAA),
  hus: S('hus', hus, ['himmel', 'sol', 'sky', 'regnbue', 'graes', 'roeg', 'hus'].map(n => `billeder/tegn${n}.webp`)),
  tegning: S('tegning', tegning, 'billeder/tegning.webp'),
  burger: S('burger', burger, ['burgertop', 'burgerbund', 'fritterbg'].map(n => `billeder/${n}.webp`)),
  dino: S('dino', dino, 'billeder/jungle.webp', SLOTS.dino.filer),
  katte: S('katte', katte, 'billeder/stue.webp', SLOTS.katroed.filer, SLOTS.katsmoking.filer, SLOTS.kattrefarvet.filer),
  vinduer: S('vinduer', vinduer, ['hus3d', 'have', 'gardin'].map(n => `billeder/${n}.webp`)),
  aeske: { ...S('aeske', aeske, ['aehylster', 'aeskuffe', 'aetaeppe', 'bord'].map(n => `billeder/${n}.webp`)), udenRing: true },
  klodshoved: { ...S('klodshoved', klodshoved, 'billeder/klodsbunke.webp', 'billeder/kl_hoved.webp'), udenRing: true },
  klodsdans: { ...S('klodsdans', klodsdans, KLODS_FILER), udenRing: true },
  pommes: S('pommes', pommes, 'billeder/fritte.webp', 'billeder/ketchup.webp'),
  kylling: S('kylling', kylling, 'billeder/spand.webp', SLOTS.kylling.filer),
  kanin: S('kanin', kaninScene, SLOTS.kanin.filer),
  rensdyr: S('rensdyr', rensdyr, 'billeder/sne.webp', SLOTS.lob.filer, SLOTS.loft.filer),
};

/** Tegner hele scenen. kilde = kamerabilledet, ansigter = fundne ansigter i kamerabilledets pixels, b = overkanten af knapperne. */
export function tegnScene(ctx, scene, kilde, ansigter, t, W, H, b) {
  kladdeNr = 0;
  const k = Math.max(W / kilde.width, H / kilde.height);
  for (const f of ansigter) f.rul = Math.atan2(f.R[1], f.R[0]);
  ctx.imageSmoothingQuality = 'high';
  scene.tegn(ctx, { W, H, b, t, k, kilde, f: ansigter, paa: p => [(p[0] - kilde.width / 2) * k + W / 2, (p[1] - kilde.height / 2) * k + H / 2] });
}
export const erKlar = scene => aktiv === scene;
