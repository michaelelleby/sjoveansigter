// Alle masker. Hver maske tegnes i "ansigts-enheder": ansigtet er altid 100 bredt,
// x går mod højre, y går nedad. Så passer maskerne både til børn og voksne.
//
// En maske er { id, navn, farve, tegn(ctx, f, t) } og/eller { bul(f) }.
//   tegn: tegner ovenpå billedet.  bul: trækker i selve billedet (store øjne osv.)
//   f = ansigtet, t = tid i sekunder.

const STREG = '#2b1d3a';

// ---------- Ansigtets position i rummet ----------

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** pts: punkter i pixels, [x, y, z]. Punktnumrene er dem fra MediaPipe Face Mesh. */
export function lavAnsigt(pts) {
  const bred = sub(pts[454], pts[234]);
  const S = len(bred) || 1;
  const R = mul(bred, 1 / S);
  let D = sub(pts[152], pts[10]);
  D = sub(D, mul(R, dot(D, R)));
  D = mul(D, 1 / (len(D) || 1));
  // N peger ud af ansigtet mod kameraet
  const N = [-(R[1] * D[2] - R[2] * D[1]), -(R[2] * D[0] - R[0] * D[2]), -(R[0] * D[1] - R[1] * D[0])];
  const u = S / 100;
  const gab = len(sub(pts[14], pts[13])) / (len(sub(pts[291], pts[61])) || 1);
  return { pts, R, D, N, u, gab, aaben: Math.max(0, Math.min(1, (gab - 0.18) / 0.4)) };
}

const midt = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

function punkt(f, anker, x = 0, y = 0, z = 0) {
  const a = Array.isArray(anker) ? anker : f.pts[anker];
  return [0, 1].map(i => a[i] + (x * f.R[i] + y * f.D[i] + z * f.N[i]) * f.u);
}

/** Flyt papiret, så (0,0) ligger på ankeret og følger hovedets drejning. */
function paa(ctx, f, anker, [x, y, z], tegn) {
  const p = punkt(f, anker, x, y, z);
  ctx.save();
  ctx.transform(f.R[0] * f.u, f.R[1] * f.u, f.D[0] * f.u, f.D[1] * f.u, p[0], p[1]);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = STREG;
  tegn(ctx);
  ctx.restore();
}

/** Tegn det samme på venstre og højre side (spejlet). */
function beggeSider(ctx, f, anker, [x, y, z], tegn) {
  for (const s of [-1, 1]) paa(ctx, f, anker, [x * s, y, z], c => { c.scale(s, 1); tegn(c, s); });
}

const oje = (f, s) => s < 0 ? midt(f.pts[33], f.pts[133]) : midt(f.pts[362], f.pts[263]);

function form(c, sti, fyld, streg = true) {
  const p = new Path2D(sti);
  c.fillStyle = fyld; c.fill(p);
  if (streg) c.stroke(p);
}
function rund(c, x, y, rx, ry, fyld, streg = true, drej = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, drej, 0, 7);
  c.fillStyle = fyld; c.fill();
  if (streg) c.stroke();
}
function kinder(ctx, f, farve = 'rgba(255,105,140,.45)') {
  beggeSider(ctx, f, 168, [31, 36, 4], c => rund(c, 0, 0, 11, 8.5, farve, false));
}
function knurhaar(ctx, f, farve = '#fff') {
  beggeSider(ctx, f, 4, [15, 5, -3], c => {
    for (const [w, streg] of [[4.6, STREG], [2.4, farve]]) {
      c.lineWidth = w; c.strokeStyle = streg;
      c.stroke(new Path2D('M0 -3Q22 -12 42 -13M1 3Q23 2 45 5M0 9Q20 15 40 22'));
    }
  });
}

// ---------- Når munden åbnes ----------

function regnbue(ctx, f, t) {
  if (f.aaben < 0.05) return;
  const farver = ['#ff4d5e', '#ff9a2e', '#ffe14a', '#4fd36b', '#3fa9ff', '#9b5cff'];
  paa(ctx, f, midt(f.pts[13], f.pts[14]), [0, 0, 6], c => {
    const L = 50 + 130 * f.aaben, b = 5 + 3 * f.aaben;
    farver.forEach((farve, i) => {
      const side = i - 2.5;
      c.beginPath();
      for (let k = 0; k <= 16; k++) {
        const s = k / 16;
        const x = side * b * (0.45 + 0.9 * s) + Math.sin(s * 5 - t * 7) * 7 * s;
        k ? c.lineTo(x, s * L) : c.moveTo(x, 0);
      }
      c.strokeStyle = farve; c.lineWidth = b * 1.45; c.stroke();
    });
    for (let i = 0; i < 6; i++) {
      const s = (t * 0.9 + i / 6) % 1;
      stjerne(c, Math.sin(i * 9.1) * 30 * s, s * L * 1.1, 5 * (1 - s) + 2, '#fff');
    }
  });
}
function stjerne(c, x, y, r, farve) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath(); c.fillStyle = farve; c.fill();
}
function ild(ctx, f, t) {
  if (f.aaben < 0.05) return;
  paa(ctx, f, midt(f.pts[13], f.pts[14]), [0, 0, 6], c => {
    const L = 60 + 110 * f.aaben;
    for (const [farve, k] of [['#ff3b1f', 1], ['#ff9a1f', 0.74], ['#ffe95c', 0.46]]) {
      c.beginPath(); c.moveTo(-9 * k, -2);
      const n = 7;
      for (let i = 1; i <= n; i++) {
        const s = i / n, w = (9 + 34 * Math.sin(s * Math.PI * 0.62)) * k;
        c.quadraticCurveTo(-w - 7 * k, (s - 0.1) * L * k, -w * (1 - s * s * 0.95) + Math.sin(t * 17 + i * 2) * 5, s * L * k);
      }
      for (let i = n; i >= 1; i--) {
        const s = i / n, w = (9 + 34 * Math.sin(s * Math.PI * 0.62)) * k;
        c.quadraticCurveTo(w + 7 * k, (s - 0.04) * L * k, w * (1 - s * s * 0.95) + Math.sin(t * 19 + i * 3) * 5, (s - 1 / n) * L * k);
      }
      c.closePath(); c.fillStyle = farve; c.fill();
    }
  });
}

// ---------- Maskerne ----------

const kat = (ctx, f) => {
  beggeSider(ctx, f, 10, [34, -2, -8], c => {
    form(c, 'M-22 6Q-14 -30 8 -52Q14 -56 17 -48Q27 -22 22 16Q2 -2 -22 6Z', '#ff9f43');
    form(c, 'M-10 -1Q-5 -22 9 -38Q17 -20 14 4Q3 -5 -10 -1Z', '#ffc9d6', false);
  });
  paa(ctx, f, 10, [0, 14, 2], c => {
    c.strokeStyle = '#e06f10'; c.lineWidth = 6;
    c.stroke(new Path2D('M0 -12V4M-14 -9L-11 3M14 -9L11 3'));
  });
  knurhaar(ctx, f);
  paa(ctx, f, 4, [0, 0, 5], c => {
    form(c, 'M-11 -6Q0 -11 11 -6Q12 -1 0 8Q-12 -1 -11 -6Z', '#ff6b8f');
    rund(c, -4, -4.5, 3, 1.6, 'rgba(255,255,255,.75)', false);
  });
};

const hund = (ctx, f, t) => {
  beggeSider(ctx, f, 10, [44, 4, -8], c => {
    form(c, 'M-20 -8Q-8 -26 12 -18Q34 -6 34 38Q33 66 18 66Q4 64 3 40Q0 14 -20 -8Z', '#8a5a35');
    form(c, 'M4 -8Q22 2 23 38Q22 54 17 54Q11 52 11 36Q10 10 4 -8Z', '#b98154', false);
  });
  if (f.aaben > 0.05) paa(ctx, f, midt(f.pts[13], f.pts[14]), [0, 0, 6], c => {
    const L = 24 + 52 * f.aaben, v = Math.sin(t * 9) * 3;
    form(c, `M-13 0L-14 ${L - 12}Q${-13 + v} ${L + 4} ${v} ${L + 4}Q${13 + v} ${L + 4} 14 ${L - 12}L13 0Q0 5 -13 0Z`, '#ff6f91');
    c.strokeStyle = '#d9466c'; c.stroke(new Path2D(`M0 5L${v / 2} ${L - 14}`));
  });
  paa(ctx, f, 4, [0, 0, 6], c => {
    form(c, 'M-17 -6Q-13 -15 0 -14Q13 -15 17 -6Q17 6 0 12Q-17 6 -17 -6Z', '#33272a');
    rund(c, -6, -7, 5, 2.6, 'rgba(255,255,255,.8)', false, -0.3);
  });
  beggeSider(ctx, f, 164, [16, 1, 2], c => {
    for (const [x, y] of [[0, 0], [7, -4], [8, 4]]) rund(c, x, y, 1.6, 1.6, '#5b3a22', false);
  });
};

const kanin = (ctx, f, t) => {
  beggeSider(ctx, f, 10, [21, 2, -8], (c, s) => {
    c.rotate(0.12 + Math.sin(t * 2.2 + s) * 0.05);
    form(c, 'M-14 4Q-20 -50 -8 -88Q0 -104 9 -88Q21 -50 14 6Q0 -4 -14 4Z', '#fdf7ff');
    form(c, 'M-6 -10Q-10 -50 -3 -76Q1 -84 5 -76Q12 -48 7 -10Z', '#ffb3cd', false);
  });
  kinder(ctx, f);
  knurhaar(ctx, f);
  paa(ctx, f, 4, [0, 0, 5], c => form(c, 'M-9 -5Q0 -10 9 -5Q9 1 0 6Q-9 1 -9 -5Z', '#ff7fa8'));
  paa(ctx, f, 13, [0, -1, 4], c => {
    form(c, 'M-10 0H0V16Q-1 19 -5 19Q-10 19 -10 15Z', '#fff');
    form(c, 'M10 0H0V16Q1 19 5 19Q10 19 10 15Z', '#fff');
  });
};

const love = (ctx, f, t) => {
  paa(ctx, f, midt(f.pts[10], f.pts[152]), [0, 0, -6], c => {
    for (const [n, r, farve, fase] of [[17, 34, '#b8500f', 0], [17, 25, '#e8811a', 0.5]]) {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i + fase) / n * Math.PI * 2, b = Math.PI / n, v = Math.sin(t * 2 + i * 1.7) * 2;
        const p = (q, k) => [Math.cos(q) * (52 + k), Math.sin(q) * (66 + k)];
        const x = p(a - b, 0), y = p(a, r * 2 + v), z = p(a + b, 0);
        i ? c.lineTo(...x) : c.moveTo(...x);
        c.quadraticCurveTo(...y, ...z);
      }
      c.closePath();
      c.ellipse(0, 0, 50, 64, 0, 0, Math.PI * 2);
      c.fillStyle = farve; c.fill('evenodd');
    }
  });
  beggeSider(ctx, f, 10, [41, -8, -2], c => {
    rund(c, 0, 0, 16, 16, '#f5a93b'); rund(c, 0, 2, 9, 9, '#ffd9a0', false);
  });
  knurhaar(ctx, f);
  paa(ctx, f, 4, [0, 0, 5], c => form(c, 'M-14 -7Q0 -13 14 -7Q14 1 0 9Q-14 1 -14 -7Z', '#6b3413'));
};

const enhjorning = (ctx, f, t) => {
  beggeSider(ctx, f, 10, [36, 0, -8], c => {
    form(c, 'M-14 6Q-10 -20 10 -38Q22 -14 14 12Q0 2 -14 6Z', '#fff');
    form(c, 'M-4 0Q-1 -14 8 -25Q14 -10 9 5Z', '#ffc4e1', false);
  });
  paa(ctx, f, 10, [0, 3, -4], c => {
    [['#ff8fc7', -26, -2, 15], ['#b48cff', 26, -2, 15], ['#7fd4ff', -13, -9, 15], ['#ffe07a', 13, -9, 15]]
      .forEach(([k, x, y, r]) => rund(c, x, y, r, r, k));
  });
  paa(ctx, f, 10, [0, -6, 4], c => {
    form(c, 'M-12 0Q0 6 12 0L2 -66Q0 -71 -2 -66Z', '#ffd24a');
    c.strokeStyle = '#e39a17';
    c.stroke(new Path2D('M-10 -10Q1 -8 9.5 -17M-7.5 -26Q1 -25 7 -33M-5 -43Q1 -42 4.4 -49'));
  });
  kinder(ctx, f, 'rgba(255,130,200,.5)');
  beggeSider(ctx, f, 168, [33, 21, 5], c => { stjerne(c, 0, 0, 5, '#fff'); stjerne(c, 9, 7, 3.4, '#ffe14a'); });
  regnbue(ctx, f, t);
};

const drage = (ctx, f, t) => {
  beggeSider(ctx, f, 10, [32, 0, -6], c => {
    form(c, 'M-11 4Q-6 -28 22 -52Q26 -20 12 10Q0 2 -11 4Z', '#ffe6a8');
    c.strokeStyle = '#c99a45'; c.stroke(new Path2D('M-6 -9Q4 -9 16 -4M0 -23Q9 -23 19 -17'));
  });
  beggeSider(ctx, f, 168, [54, 14, -14], c => {
    form(c, 'M-6 -16L30 -34L22 -12L38 -4L20 6L26 24L-6 14Z', '#36b56a');
    c.strokeStyle = '#1f7d45'; c.stroke(new Path2D('M0 -6L20 -18M0 0L22 -3M0 6L14 12'));
  });
  paa(ctx, f, 10, [0, 6, 2], c => {
    for (const [y, r] of [[-20, 15], [-4, 12], [9, 9]]) form(c, `M${-r} ${y + r * 0.7}L0 ${y - r}L${r} ${y + r * 0.7}Z`, '#2fa35d');
  });
  beggeSider(ctx, f, 168, [30, 34, 3], c => {
    for (const [x, y] of [[0, 0], [9, -5], [8, 6], [-6, 9]]) rund(c, x, y, 4, 3.4, '#48cf80');
  });
  paa(ctx, f, 4, [0, -2, 6], c => {
    form(c, 'M-20 2Q-18 -13 0 -13Q18 -13 20 2Q18 11 0 11Q-18 11 -20 2Z', '#3cc274');
    rund(c, -8, -1, 3.6, 4.6, STREG, false); rund(c, 8, -1, 3.6, 4.6, STREG, false);
  });
  ild(ctx, f, t);
};

const klovn = (ctx, f, t) => {
  beggeSider(ctx, f, 168, [57, -20, -8], c => {
    [[0, -22, '#ff5a5f'], [12, -4, '#ffb42e'], [10, 18, '#39c46f'], [-3, 30, '#3f9dff']]
      .forEach(([x, y, k]) => rund(c, x, y, 18, 18, k));
  });
  paa(ctx, f, 10, [0, 2, -2], c => {
    form(c, 'M-24 2L0 -62L24 2Q0 11 -24 2Z', '#7a5cff');
    rund(c, -7, -8, 4.5, 4.5, '#ffe14a', false); rund(c, 7, -17, 4, 4, '#ff7fb0', false); rund(c, -2, -31, 3.6, 3.6, '#6be3ff', false);
    rund(c, 0, -62 + Math.sin(t * 5) * 1.5, 9, 9, '#ff5a5f');
  });
  beggeSider(ctx, f, 168, [31, 35, 3], c => rund(c, 0, 0, 12, 12, 'rgba(255,70,90,.75)', false));
  paa(ctx, f, 4, [0, -1, 9], c => {
    rund(c, 0, 0, 17, 17, '#f5222d'); rund(c, -6, -7, 5, 3.6, 'rgba(255,255,255,.85)', false, -0.6);
  });
};

const pirat = (ctx, f) => {
  paa(ctx, f, 10, [0, 4, 4], c => {
    form(c, 'M-68 2Q-62 -14 -46 -22Q-30 -58 0 -58Q30 -58 46 -22Q62 -14 68 2Q36 -10 0 -8Q-36 -10 -68 2Z', '#2d2a3e');
    c.strokeStyle = '#ffd24a'; c.lineWidth = 4; c.stroke(new Path2D('M-61 -5Q-34 -15 0 -14Q34 -15 61 -5'));
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(new Path2D('M-15 -26L15 -44M15 -26L-15 -44'));
    rund(c, 0, -37, 10, 9.5, '#fff', false); form(c, 'M-5.5 -31H5.5V-24H-5.5Z', '#fff', false);
    rund(c, -4, -37, 2.6, 3, '#2d2a3e', false); rund(c, 4, -37, 2.6, 3, '#2d2a3e', false);
  });
  paa(ctx, f, oje(f, 1), [0, 0, 5], c => {
    c.lineWidth = 4; c.stroke(new Path2D('M12 -9L30 -20M-12 -9L-46 -31'));
    form(c, 'M-17 -11Q0 -17 17 -11Q18 12 0 15Q-18 12 -17 -11Z', '#2d2a3e');
  });
  paa(ctx, f, 164, [0, 0, 5], c =>
    form(c, 'M0 -3Q-12 -9 -22 0Q-31 8 -40 -3Q-39 15 -22 13Q-7 11 0 4Q7 11 22 13Q39 15 40 -3Q31 8 22 0Q12 -9 0 -3Z', '#6b3b1e'));
};

const monster = (ctx, f, t) => {
  [[-33, -40, 15, '#ff6b9a'], [0, -62, 19, '#7ee04f'], [33, -40, 15, '#5bb8ff']].forEach(([x, y, r, farve], i) => {
    const v = Math.sin(t * 3 + i * 2) * 5;
    paa(ctx, f, 10, [0, 4, -2], c => {
      const q = new Path2D(`M${x * 0.55} 2Q${x * 0.4} ${y / 2} ${x + v} ${y}`);
      c.lineWidth = 12; c.stroke(q); c.lineWidth = 7.5; c.strokeStyle = farve; c.stroke(q);
      c.lineWidth = 2.4; c.strokeStyle = STREG;
      rund(c, x + v, y, r + 3, r + 3, farve); rund(c, x + v, y, r - 1, r - 1, '#fff', false);
      const a = t * 2.6 + i * 2.1;
      rund(c, x + v + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.5, r * 0.5, STREG, false);
    });
  });
  beggeSider(ctx, f, 168, [32, 34, 3], c => {
    for (const [x, y, r] of [[0, 0, 5], [10, -7, 3.6], [9, 7, 4]]) rund(c, x, y, r, r, '#7ee04f');
  });
  beggeSider(ctx, f, 13, [15, 0, 4], c => form(c, 'M-6 -1H6L1 15Q0 17 -1 15Z', '#fff'));
};

// ---------- Mad: dækker hele hovedet, så kun øjne og mund kigger ud ----------

// Et ekstra stykke papir, så hullerne ikke klipper i de andre ansigters masker
const kopi = document.createElement('canvas'), kopiCtx = kopi.getContext('2d');

function medHuller(ctx, f, tegn) {
  const { width: w, height: h } = ctx.canvas;
  if (kopi.width !== w || kopi.height !== h) { kopi.width = w; kopi.height = h; }
  const k = kopiCtx;
  k.globalCompositeOperation = 'source-over';
  k.clearRect(0, 0, w, h);
  tegn(k);
  k.globalCompositeOperation = 'destination-out';
  const hul = (anker, rx, ry) => paa(k, f, anker, [0, 0, 0], c => {
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0.66, 0, 0, 1);
    g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
  });
  hul(oje(f, -1), 21, 16); hul(oje(f, 1), 21, 16);
  const gab = len(sub(f.pts[14], f.pts[13])) / f.u;
  hul(midt(f.pts[13], f.pts[14]), 34, 16 + gab * 0.9);
  k.globalCompositeOperation = 'source-over';
  ctx.drawImage(kopi, 0, 0);
}
/** Større øjne og mund, så de fylder godt på maden. */
const madBul = f => [
  ...[-1, 1].map(s => ({ p: oje(f, s), rx: 26, ry: 26, k: 0.42 })),
  { p: midt(f.pts[13], f.pts[14]), rx: 44, ry: 40, k: 0.36 },
];

// Faste "tilfældige" prikker, så de ikke flimrer
const PRIKKER = Array.from({ length: 90 }, (_, i) => {
  const r = n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { x: (r(1) - 0.5) * 156, y: (r(2) - 0.5) * 200, s: 1.2 + r(3) * 2.8, lys: r(4) > 0.5, v: r(5) * 3 };
});
function prikker(c, sti, lys, moerk) {
  c.save(); c.clip(new Path2D(sti));
  for (const p of PRIKKER) rund(c, p.x, p.y, p.s * 1.5, p.s, p.lys ? lys : moerk, false, p.v);
  c.restore();
}
function kuglefarve(c, lys, mellem, moerk) {
  const g = c.createRadialGradient(-24, -48, 8, 0, 0, 122);
  g.addColorStop(0, lys); g.addColorStop(0.55, mellem); g.addColorStop(1, moerk);
  return g;
}

const NUGGET = 'M-34 -92Q-12 -110 14 -100Q46 -104 62 -78Q82 -58 74 -28Q88 2 74 32Q74 66 46 78Q22 98 -8 86Q-44 92 -62 64Q-84 42 -74 10Q-88 -22 -72 -50Q-66 -80 -34 -92Z';
const nugget = (ctx, f) => medHuller(ctx, f, k => paa(k, f, midt(f.pts[10], f.pts[152]), [0, 0, -4], c => {
  form(c, NUGGET, kuglefarve(c, '#ffd27a', '#eda53a', '#c4741a'), false);
  prikker(c, NUGGET, '#ffe2a0', '#b9681a');
  c.lineWidth = 3; c.stroke(new Path2D(NUGGET));
  // en klat ketchup på toppen
  form(c, 'M-44 -88Q-20 -116 12 -106Q46 -110 58 -82Q60 -68 50 -68Q42 -68 40 -76Q34 -82 28 -74Q28 -54 18 -54Q8 -54 8 -72Q0 -82 -8 -72Q-10 -62 -18 -62Q-26 -62 -27 -74Q-34 -80 -40 -76Q-50 -78 -44 -88Z', '#e23a2e');
  rund(c, -14, -95, 13, 4, 'rgba(255,255,255,.6)', false, -0.15);
}));

const KARTOFFEL = 'M-20 -104Q16 -112 44 -90Q70 -72 72 -38Q88 -8 80 28Q76 70 42 84Q12 98 -22 88Q-60 82 -72 48Q-86 22 -72 -8Q-78 -40 -62 -66Q-48 -96 -20 -104Z';
const kartoffel = (ctx, f, t) => medHuller(ctx, f, k => paa(k, f, midt(f.pts[10], f.pts[152]), [0, 0, -4], c => {
  // en lille spire, der vipper
  c.save(); c.translate(4, -102); c.rotate(Math.sin(t * 2.4) * 0.14);
  c.lineWidth = 8; c.stroke(new Path2D('M0 6Q-2 -8 0 -20'));
  c.strokeStyle = '#7cc84a'; c.lineWidth = 4; c.stroke(new Path2D('M0 6Q-2 -8 0 -20'));
  c.strokeStyle = STREG; c.lineWidth = 2.4;
  form(c, 'M0 -18Q-8 -40 -30 -36Q-26 -14 0 -18Z', '#6fc043'); form(c, 'M0 -18Q6 -44 30 -42Q28 -16 0 -18Z', '#8ad65a');
  c.restore();
  form(c, KARTOFFEL, kuglefarve(c, '#e8c48a', '#c9995a', '#97683a'), false);
  c.lineWidth = 3; c.stroke(new Path2D(KARTOFFEL));
  c.lineWidth = 2.6; c.strokeStyle = '#8a5c30';
  for (const [x, y, d] of [[-40, -72, 0.2], [34, -66, -0.3], [-62, 8, 1.3], [64, 6, 1.7], [-44, 62, -0.5], [46, 60, 0.6], [2, -84, 0]]) {
    c.save(); c.translate(x, y); c.rotate(d);
    c.stroke(new Path2D('M-8 -1Q0 5 8 -1')); rund(c, 0, -3, 2.4, 1.6, '#8a5c30', false);
    c.restore();
  }
}));

const FRITTER = [[-58, 34, -0.2], [-44, 54, -0.1], [-30, 40, -0.13], [-17, 62, -0.03], [-3, 46, 0.04], [11, 66, 0], [25, 44, 0.08], [38, 58, 0.09], [52, 38, 0.2],
  [-50, 26, -0.06], [-24, 28, 0.06], [4, 30, -0.06], [31, 27, 0.02], [54, 22, 0.1]];
const pommes = (ctx, f, t) => medHuller(ctx, f, k => paa(k, f, midt(f.pts[10], f.pts[152]), [0, 0, -4], c => {
  // fritterne hopper, når munden er åben
  FRITTER.forEach(([x, h, d], i) => {
    const hop = f.aaben * Math.abs(Math.sin(t * 7 + i * 1.9)) * 22;
    c.save(); c.translate(x, -62); c.rotate(d); c.translate(0, -hop);
    form(c, `M-6.5 60V${-h}H6.5V60Z`, i % 3 ? '#ffd75e' : '#ffc93c');
    form(c, `M2 60V${-h + 1.5}H5.4V60Z`, '#eda92c', false);
    c.restore();
  });
  const boks = 'M-76 -72Q0 -34 76 -72L62 90Q0 100 -62 90Z';
  form(c, boks, '#fff', false);
  c.save(); c.clip(new Path2D(boks));
  for (let i = -3; i <= 3; i++) form(c, `M${i * 22 - 5.5} -80H${i * 22 + 5.5}L${i * 18 + 4.5} 104H${i * 18 - 4.5}Z`, '#ff5b52', false);
  c.restore();
  c.lineWidth = 3; c.stroke(new Path2D(boks));
}));

// ---------- Bægeret ----------

const DRIKKETID = 9; // sekunder fra fyldt til tomt

/** f.minde følger ansigtet fra billede til billede, så hvert barn har sit eget bæger. */
function drik(f, t) {
  const m = f.minde ||= {};
  m.niveau ??= 1;
  const dt = Math.min(0.15, Math.max(0, t - (m.t ?? t)));
  m.t = t;
  // Man drikker, når munden er åben, eller når den spidses om sugerøret
  const bredde = len(sub(f.pts[291], f.pts[61])) / f.u;
  m.drikker = !m.fylder && (f.gab > 0.2 || bredde < 26);
  if (m.drikker) m.niveau = Math.max(0, m.niveau - dt / DRIKKETID);
  if (m.niveau === 0 && !m.fylder) { m.tom = (m.tom || 0) + dt; if (m.tom > 2.5) { m.fylder = true; m.tom = 0; } }
  if (m.fylder) { m.niveau = Math.min(1, m.niveau + dt / 1.5); if (m.niveau === 1) m.fylder = false; }
  return m;
}

const baeger = (ctx, f, t) => {
  const m = drik(f, t);
  kinder(ctx, f);
  const mund = midt(f.pts[13], f.pts[14]);
  // Hvor meget plads er der på skærmen? Bægeret må ikke gemme sig bag knapperne eller ude over kanten.
  const syn = f.udsyn || { v: -Infinity, h: Infinity, b: Infinity };
  const plads = { 1: (syn.h - mund[0]) / f.u, [-1]: (mund[0] - syn.v) / f.u };
  m.side ||= 1;
  if (plads[m.side] < 105 && plads[-m.side] > plads[m.side] + 25) m.side = -m.side;
  const px = plads[m.side];
  const q = Math.max(0.6, Math.min(1, (px - 30) / 75));
  const bund = Math.min(112, (syn.b - mund[1]) / f.u - 8);
  const X = Math.min(bund < 100 ? 86 : 68, px - 38 * q), top = bund - 102 * q;

  paa(ctx, f, mund, [0, 0, 6], c => {
    c.scale(m.side, 1);
    const knaek = Math.min(-26, top - 12);
    const roer = new Path2D(`M0 1L${X - 14} ${knaek}Q${X - 3} ${knaek - 5} ${X - 2} ${knaek + 6}L${X} ${bund - 10 * q}`);
    const udenfor = new Path2D(); udenfor.rect(-300, -400, 700, 400 + top + 1); udenfor.rect(-300, -400, 300 + X - 34 * q, 900);
    const sug = () => {
      c.strokeStyle = STREG; c.lineWidth = 11; c.stroke(roer);
      c.lineWidth = 6.6; c.strokeStyle = '#fff'; c.stroke(roer);
      if (!m.drikker) return;
      c.strokeStyle = m.niveau > 0 ? '#ff4f7d' : '#ffb3c6';
      c.lineCap = 'butt'; c.setLineDash(m.niveau > 0 ? [15, 5] : [4, 13]); c.lineDashOffset = t * 75; c.stroke(roer);
      c.setLineDash([]); c.lineCap = 'round';
    };
    const glasset = tegn => { c.save(); c.translate(X, bund); c.scale(q, q); tegn(); c.restore(); };
    const glas = 'M-31 -90L-23 -2Q0 4 23 -2L31 -90Z';

    glasset(() => {
      form(c, glas, 'rgba(255,255,255,.55)', false);
      if (m.niveau <= 0) return;
      // saftens overflade holder sig vandret, selv om hovedet hælder
      c.save(); c.clip(new Path2D(glas));
      const y = 2 - 82 * m.niveau;
      const skraa = Math.max(-0.5, Math.min(0.5, -Math.atan2(f.R[1], f.R[0]))) * m.side * Math.min(1, m.niveau * 4);
      c.beginPath(); c.moveTo(-40, 10);
      for (let x = -40; x <= 40; x += 5) c.lineTo(x, y + x * Math.tan(skraa) + Math.sin(x * 0.16 + t * 5) * (m.drikker ? 1.8 : 0.8));
      c.lineTo(40, 10); c.closePath();
      c.fillStyle = '#ff4f7d'; c.fill();
      for (let i = 0; i < 7; i++) {
        const s = (t * 0.35 + i / 7) % 1;
        rund(c, -18 + (i * 13) % 36, y + 5 - (1 - s) * y, 1.6 + i % 3, 1.6 + i % 3, 'rgba(255,255,255,.55)', false);
      }
      c.restore();
    });
    sug();
    glasset(() => {
      c.lineWidth = 3; c.strokeStyle = STREG; c.stroke(new Path2D(glas));
      form(c, 'M-35 -98Q-35 -102 -31 -102H31Q35 -102 35 -98V-88H-35Z', '#5bc6ff');
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.stroke(new Path2D('M21 -74L16 -24'));
    });
    // den del af sugerøret, der er uden for bægeret, ligger øverst
    c.save(); c.clip(udenfor); sug(); c.restore();
    // tomt bæger: stjerner, og så fyldes det igen
    if (m.niveau === 0 || m.fylder) for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + t * 1.6; stjerne(c, X + Math.cos(a) * 46 * q, bund - 50 * q + Math.sin(a) * 58 * q, 8 * q, '#ffe14a');
    }
  });
};

// ---------- Trylle-spejle (billedet trækkes skævt) ----------
// bul: {p: midte, rx, ry (ansigts-enheder), k: styrke}. Plus = større, minus = mindre.

export const MASKER = [
  { id: 'kat', navn: 'Kat', farve: '#ffd166', tegn: kat },
  { id: 'nugget', navn: 'Nugget', farve: '#9fd0ff', tegn: nugget, bul: madBul },
  { id: 'pommes', navn: 'Pommes frites', farve: '#bdeaa0', tegn: pommes, bul: madBul },
  { id: 'kartoffel', navn: 'Kartoffel', farve: '#ffc2dd', tegn: kartoffel, bul: madBul },
  { id: 'baeger', navn: 'Bæger med sugerør', farve: '#ffe08a', tegn: baeger },
  { id: 'enhjorning', navn: 'Enhjørning med regnbue', farve: '#c9b6ff', tegn: enhjorning },
  { id: 'drage', navn: 'Drage med ild', farve: '#ffb199', tegn: drage },
  { id: 'store-ojne', navn: 'Kæmpe øjne', farve: '#8fe3ff', snyd: { oje: 2 },
    bul: f => [-1, 1].map(s => ({ p: oje(f, s), rx: 25, ry: 25, k: 0.62 })) },
  { id: 'hund', navn: 'Hund med tunge', farve: '#a8e6a1', tegn: hund },
  { id: 'love', navn: 'Løve', farve: '#9be0d0', tegn: love },
  { id: 'stor-mund', navn: 'Kæmpe mund', farve: '#ffc2dd', snyd: { mund: 2 },
    bul: f => [{ p: midt(f.pts[13], f.pts[14]), rx: 50, ry: 42, k: 0.62 }] },
  { id: 'klovn', navn: 'Klovn', farve: '#ffe08a', tegn: klovn },
  { id: 'monster', navn: 'Monster', farve: '#d8c4ff', tegn: monster },
  { id: 'ballon', navn: 'Ballonhoved', farve: '#ffb3a7', snyd: { rund: 1.35 },
    bul: f => [{ p: punkt(f, 168, 0, 14), rx: 125, ry: 135, k: 0.55 }] },
  { id: 'pirat', navn: 'Pirat', farve: '#9fd0ff', tegn: pirat },
  { id: 'kanin', navn: 'Kanin', farve: '#bdeaa0', tegn: kanin },
  { id: 'lille', navn: 'Bittelille ansigt', farve: '#ffd9a0', snyd: { alt: 0.55 },
    bul: f => [{ p: punkt(f, 168, 0, 26), rx: 72, ry: 78, k: -0.75 }] },
];

// ---------- Et tegnet barn, til knapper og startskærm ----------

/** Laver de punkter maskerne bruger, uden kamera. */
export function tegnetAnsigt(cx, cy, u, { drej = 0, aaben = 0 } = {}) {
  const co = Math.cos(drej), si = Math.sin(drej), pts = [];
  const g = 3 + aaben * 20;
  const p = {
    10: [0, -46], 152: [0, 92], 234: [-50, 10], 454: [50, 10], 168: [0, 0], 4: [0, 33], 164: [0, 48],
    33: [-32, 2], 133: [-14, 2], 362: [14, 2], 263: [32, 2], 13: [0, 62 - g / 2], 14: [0, 62 + g / 2], 61: [-19, 60], 291: [19, 60],
  };
  for (const [i, [x, y]] of Object.entries(p)) pts[i] = [cx + (x * co - y * si) * u, cy + (x * si + y * co) * u, 0];
  return lavAnsigt(pts);
}

export function tegnBarn(ctx, f, { oje: o = 1, mund: m = 1, rund: bred = 1, alt = 1 } = {}) {
  paa(ctx, f, 168, [0, 0, 0], c => {
    c.lineWidth = 3;
    c.translate(0, 16); c.scale(bred, bred * 0.5 + 0.5); c.translate(0, -16);
    const w = 50, pande = 1;
    // øre, hår, hoved
    for (const s of [-1, 1]) rund(c, s * 51, 14, 10, 12, '#f2b48a');
    form(c, `M${-w - 6} 4Q${-w - 8} ${-74 * pande} 0 ${-76 * pande}Q${w + 8} ${-74 * pande} ${w + 6} 4Z`, '#6a4028');
    form(c, `M${-w} -10Q${-w} ${-58 * pande} 0 ${-58 * pande}Q${w} ${-58 * pande} ${w} -10Q54 88 0 92Q-54 88 ${-w} -10Z`, '#ffcfa6');
    form(c, `M${-w + 1} -20Q${-w} ${-60 * pande} 0 ${-60 * pande}Q${w} ${-60 * pande} ${w - 1} -20Q${w * 0.5} ${-46 * pande} ${w * 0.1} ${-44 * pande}Q${-w * 0.6} ${-40 * pande} ${-w + 1} -20Z`, '#6a4028');
    c.translate(0, 26); c.scale(alt, alt); c.translate(0, -26);
    for (const s of [-1, 1]) {
      rund(c, s * 23, 2, 8.5 * o, 10 * o, '#fff', o > 1);
      rund(c, s * 23, 3, 5.4 * o, 6.6 * o, STREG, false);
      rund(c, s * 23 - 2 * o, 0, 2 * o, 2.2 * o, '#fff', false);
      rund(c, s * 32, 36, 8, 6, 'rgba(255,110,120,.4)', false);
    }
    if (o < 1.5) c.stroke(new Path2D('M-5 32Q0 37 5 32'));
    const g = f.aaben;
    c.save(); c.translate(0, 58); c.scale(m, m);
    if (g > 0.05 || m > 1) {
      const h = 8 + 20 * g;
      form(c, `M-19 -3Q0 2 19 -3Q18 ${h} 0 ${h}Q-18 ${h} -19 -3Z`, '#8d2340');
      form(c, 'M-14 -1Q0 3 14 -1L13 4Q0 7 -13 4Z', '#fff', false);
    } else c.stroke(new Path2D('M-17 -1Q0 14 17 -1'));
    c.restore();
  });
}
