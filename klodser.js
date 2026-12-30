// Vores egen klodsfigur. Den danser efter kroppen på kameraet.
const P = 300, // billederne har 300 pixels pr. enhed
  klem = (v, a, b) => Math.max(a, Math.min(b, v));
// hvor leddet sidder i hvert billede
const NUL = { hoved: [330, 628.4], krop: [270, 487.9], overarm: [105, 87.6], underarm: [120, 51.8], laar: [120, 87.6], laeg: [135, 51.8] };
export const KLODS_FILER = [...Object.keys(NUL).map(n => `billeder/kl_${n}.webp`), 'billeder/stue.webp'];

// ---------- Kropsfinderen starter først, når nogen vælger figuren ----------
let ramme = null, vindue = null, optaget = false, krop = null, kropT = -9, fejl = 0;
function start() {
  ramme = Object.assign(document.createElement('iframe'), { src: 'krop.html', hidden: true, title: '' });
  ramme.onload = () => { const w = ramme.contentWindow; w.klar?.then(() => { vindue = w; }).catch(e => console.error('Kropsfinderen kunne ikke starte', e)); };
  document.body.append(ramme);
}
/** Kaldes for hvert billede. Finder kroppen i hvert andet, så iPad'en kan følge med. */
let nr = 0;
export function seKrop(kilde, t) {
  if (!ramme) start();
  if (!vindue || optaget || fejl > 10 || nr++ % 2) return;
  optaget = true;
  vindue.findKrop(kilde).then(p => { fejl = 0; if (p) { krop = p; kropT = t; } else krop = null; }).catch(e => { console.error(e); fejl++; krop = null; }).finally(() => { optaget = false; });
}
export const kropNu = t => t - kropT < 0.6 ? krop : null;

// ---------- Figuren ----------
const vej = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
/** Husker en stilling og glider hen mod en ny, så figuren ikke ryster. */
export function nyDanser() { return { l: {}, ref: {}, ro: null, hop: 0 }; }
export function dans(d, k, f, t, dt) {
  const V = 0.5, set = (...i) => k && i.every(n => k[n][2] > V), maal = {};
  // hvor meget hovedet vipper op og ned i forhold til lige før. Det er takten, når kroppen ikke kan ses
  const y = f ? f.pts[168][1] / f.u : set(0) ? k[0][1] / (Math.hypot(k[11][0] - k[12][0], k[11][1] - k[12][1]) / 2.4 || 1) : d.y ?? 0;
  const x = f ? f.pts[168][0] / f.u : 0;
  d.y = d.y === undefined ? y : d.y; d.midY ??= y; d.midX ??= x; d.midY += (y - d.midY) * Math.min(1, dt * 1.2); d.midX += (x - d.midX) * Math.min(1, dt * 1.2); d.y = y;
  const vip = klem((y - d.midY) / 22, -1, 1), sving = klem((x - d.midX) / 30, -1, 1), rul = f ? klem(f.rul, -0.6, 0.6) : 0;
  const led = (navn, a, b, ellers) => {
    let v = ellers, s = 1;
    if (set(a, b)) {
      const dx = k[b][0] - k[a][0], dy = k[b][1] - k[a][1], l = Math.hypot(dx, dy); v = Math.atan2(-dx, dy); // 0 = hænger lige ned
      d.ref[navn] = Math.max(l, (d.ref[navn] || l) * (1 - dt * 0.03)); s = klem(l / d.ref[navn], 0.6, 1);
    }
    maal[navn] = [v, s];
  };
  // side: -1 = venstre på skærmen. 12, 14, 16 er den arm, der ses til venstre, når man vender mod kameraet
  for (const [n, s, A, B, C, D, E, F] of [['v', -1, 12, 14, 16, 24, 26, 28], ['h', 1, 11, 13, 15, 23, 25, 27]]) {
    const arm = -s * (0.55 + Math.max(0, -vip) * 1.5) - sving * 0.7 - rul;
    led('arm' + n, A, B, arm); led('haand' + n, B, C, arm - s * (0.7 + Math.max(0, -vip) * 0.9));
    const boej = Math.max(0, vip) * 0.55 + Math.max(0, sving * s) * 0.3;
    led('laar' + n, D, E, -s * (0.10 + boej)); led('laeg' + n, E, F, s * (boej * 0.75) - s * 0.02);
  }
  let laen = sving * 0.12 + rul * 0.3;
  if (set(11, 12, 23, 24)) { const a = [(k[11][0] + k[12][0]) / 2, (k[11][1] + k[12][1]) / 2], b = [(k[23][0] + k[24][0]) / 2, (k[23][1] + k[24][1]) / 2]; laen = Math.atan2(a[0] - b[0], b[1] - a[1]); }
  maal.krop = [klem(laen, -0.7, 0.7), 1];
  // begge fødder over deres normale plads = et hop
  let hop = 0;
  if (set(27, 28, 11, 12)) { const sk = Math.abs(k[11][0] - k[12][0]) || 1, fod = Math.max(k[27][1], k[28][1]); d.gulv = Math.max(fod, d.gulv === undefined ? fod : d.gulv - sk * dt * 0.25); hop = klem((d.gulv - fod) / sk - 0.08, 0, 1.2); } else d.gulv = undefined;
  d.hop += (hop - d.hop) * Math.min(1, dt * 16);
  for (const n in maal) { const l = d.l[n] ||= [...maal[n]], q = Math.min(1, dt * 14); l[0] += vej(l[0], maal[n][0]) * q; l[1] += (maal[n][1] - l[1]) * q; }
  d.hoved = (d.hoved || 0) + ((f ? klem(f.rul, -0.6, 0.6) : maal.krop[0]) - (d.hoved || 0)) * Math.min(1, dt * 16);
}

/** Tegner figuren med fødderne på (x, gulv). g = pixels pr. enhed. ansigt(ctx) tegnes på hovedet. */
export function tegnFigur(ctx, billeder, d, x, gulv, g, ansigt) {
  const b = n => billeder[`billeder/kl_${n}.webp`], l = d.l, del = (n, [px, py], v, s = 1, spejl = 1) => {
    ctx.save(); ctx.translate(px, py); ctx.rotate(v); ctx.scale(spejl / P, s / P); ctx.drawImage(b(n), -NUL[n][0], -NUL[n][1]); ctx.restore();
  };
  const ende = ([px, py], v, laengde) => [px - Math.sin(v) * laengde, py + Math.cos(v) * laengde];
  // benene bestemmer, hvor højt kroppen er: sætter man sig på hug, gør figuren det også
  const ben = ['v', 'h'].map((n, i) => { const s = i ? 1 : -1, A = l['laar' + n], B = l['laeg' + n], kn = ende([s * 0.36, 0], A[0], 0.74 * A[1]), fod = ende(kn, B[0], 0.90 * B[1]); return { s, A, B, kn, fod, hofte: [s * 0.36, 0] }; });
  const hofteY = -Math.max(ben[0].fod[1], ben[1].fod[1]) - d.hop, c = Math.cos(l.krop[0]), q = Math.sin(l.krop[0]);
  ctx.save(); ctx.translate(x, gulv); ctx.scale(g, g);
  ctx.save(); ctx.scale(1, 0.16); const sk = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.5); sk.addColorStop(0, `rgba(20,10,20,${0.5 - 0.25 * Math.min(1, d.hop)})`); sk.addColorStop(1, 'rgba(20,10,20,0)'); ctx.fillStyle = sk; ctx.fillRect(-1.6, -1.6, 3.2, 3.2); ctx.restore();
  ctx.translate(0, hofteY);
  for (const e of ben) { del('laeg', e.kn, e.B[0] * 0.999, e.B[1]); del('laar', e.hofte, e.A[0], e.A[1]); }
  const paa = (px, py) => [px * c + py * q, px * q - py * c]; // fra kroppens egne mål
  for (const [n, s] of [['v', -1], ['h', 1]]) { const sk2 = paa(s * 0.84, 1.10), A = l['arm' + n], B = l['haand' + n], al = ende(sk2, A[0], 0.76 * A[1]); del('underarm', al, B[0], B[1], s < 0 ? 1 : -1); del('overarm', sk2, A[0], A[1]); }
  del('krop', [0, 0], l.krop[0]);
  const hals = paa(0, 1.44); del('hoved', hals, d.hoved);
  ctx.save(); ctx.translate(...hals); ctx.rotate(d.hoved); ansigt(ctx); ctx.restore();
  ctx.restore();
}
