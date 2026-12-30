import { MASKER, lavAnsigt, tegnetAnsigt, tegnBarn } from './masks.js';
import { lavSpejl } from './spejl.js';
import { tegnScene, klargoer, erKlar } from './scener.js';

const $ = id => document.getElementById(id);
const video = $('video'), lag = $('lag'), ctx = lag.getContext('2d');
const optag = document.createElement('canvas'), optagCtx = optag.getContext('2d', { alpha: false });
const DEMO = new URLSearchParams(location.search).has('demo'); // ?demo: tegnet barn i stedet for kamera
const MAX_SIDE = 1280, MAX_ANSIGTER = 3;

let maske = MASKER[0], vistMaske = maske, retning = 'user', stream = null, koerer = false, runde = 0;
let ansigter = [], spejl = null, finderKlar = false, finder = null;

// ---------- Ansigtsfinder (kører på iPad'en, alt ligger i vendor/) ----------

async function startFinder() {
  finder = new FaceMesh({ locateFile: fil => `vendor/face_mesh/${fil}` });
  finder.setOptions({ maxNumFaces: MAX_ANSIGTER, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  finder.onResults(r => { ansigter = udglat(r.multiFaceLandmarks || []); });
  await finder.initialize();
  finderKlar = true;
}

/** Dæmper rysten når hovedet er stille, men følger med når det bevæger sig. */
let forrige = [], glemt = null; // glemt: husker bægeret, hvis et ansigt er væk et øjeblik
function udglat(alle) {
  const w = optag.width, h = optag.height;
  const nye = alle.map(l => l.map(p => [p.x * w, p.y * h, p.z * w]));
  const resultat = nye.map(pts => {
    const S = Math.hypot(pts[454][0] - pts[234][0], pts[454][1] - pts[234][1]) || 1;
    let gl = null, bedst = S * 0.5;
    for (const g of forrige) {
      const d = Math.hypot(g[4][0] - pts[4][0], g[4][1] - pts[4][1]);
      if (d < bedst) { bedst = d; gl = g; }
    }
    if (!gl) {
      pts.raa = pts;
      pts.minde = glemt && performance.now() - glemt.tid < 3000 ? glemt.minde : {};
      glemt = null;
      return pts;
    }
    const a = Math.min(1, 0.4 + (bedst / S) * 12);
    const ud = pts.map((p, i) => i === 13 || i === 14 ? p : p.map((v, k) => gl[i][k] + (v - gl[i][k]) * a));
    ud.minde = gl.minde; ud.raa = pts;
    return ud;
  });
  const tabt = forrige.find(g => !resultat.some(r => r.minde === g.minde));
  if (tabt) glemt = { minde: tabt.minde, tid: performance.now() };
  forrige = resultat;
  return resultat.map(pts => Object.assign(lavAnsigt(pts), { minde: pts.minde, raa: pts.raa }));
}

// ---------- Kamera ----------

async function startKamera() {
  const min = ++runde;
  stopKamera();
  vis('henter');
  try {
    if (!DEMO) {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('Kamera kræver https'), { name: 'NoCamera' });
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: retning, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
      });
      if (min !== runde || document.hidden) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s;
      video.srcObject = s;
      await video.play();
    }
    if (min !== runde) return;
    forrige = []; ansigter = [];
    koerer = true;
    vis('leg');
    holdVaagen();
    loop(min);
  } catch (e) {
    if (min !== runde) return;
    console.error(e);
    $('fejltekst').textContent = e.name === 'NotAllowedError'
      ? 'Appen må ikke bruge kameraet. Åbn Indstillinger på iPad’en, find Safari (eller appens navn) og tillad Kamera. Prøv så igen.'
      : 'Kameraet kunne ikke startes. Luk andre apps, der bruger kameraet, og prøv igen.';
    vis('fejl');
  }
}

function stopKamera() {
  koerer = false;
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  video.srcObject = null;
}

let laas = null;
async function holdVaagen() {
  try { if (!laas || laas.released) laas = await navigator.wakeLock?.request('screen'); } catch { /* ikke vigtigt */ }
}

// ---------- Tegneløkken ----------

let fejlITraek = 0;
async function loop(min) {
  if (!koerer || min !== runde) return;
  const t = performance.now() / 1000;
  if (DEMO) tegnDemo(t);
  else if (video.readyState >= 2 && video.videoWidth) {
    const k = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k);
    if (optag.width !== w || optag.height !== h) { optag.width = w; optag.height = h; forrige = []; }
    // Forreste kamera vises som et spejl
    if (retning === 'user') optagCtx.setTransform(-1, 0, 0, 1, w, 0); else optagCtx.setTransform(1, 0, 0, 1, 0, 0);
    optagCtx.drawImage(video, 0, 0, w, h);
    if (finderKlar) {
      // Vi venter på ansigterne og viser så præcis det samme billede. Derfor sidder masken fast.
      try { await finder.send({ image: optag }); fejlITraek = 0; }
      catch (e) { console.error(e); ansigter = []; if (++fejlITraek > 20) finderKlar = false; }
      if (!koerer || min !== runde) return;
    }
    $('leder').classList.toggle('vis', !ansigter.length);
    tegnAlt(t);
  }
  requestAnimationFrame(() => loop(min));
}

function tegnAlt(t) {
  // En scene vises først, når dens billeder er hentet. Indtil da beholder vi den forrige maske.
  const knapper = $('masker').offsetHeight;
  if (!maske.scene || erKlar(maske.scene)) vistMaske = maske;
  $('scene').classList.toggle('billedscene', !!vistMaske.scene);
  $('leder').hidden = !!vistMaske.scene?.udenRing;
  if (vistMaske.scene && erKlar(vistMaske.scene)) {
    const k = Math.min(devicePixelRatio || 1, 1440 / Math.max(innerWidth, innerHeight)), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k);
    if (lag.width !== W || lag.height !== H) { lag.width = W; lag.height = H; }
    tegnScene(ctx, vistMaske.scene, optag, ansigter, t, W, H, H - knapper * k);
    return;
  }
  const buler = [];
  if (vistMaske.bul) for (const f of ansigter) {
    const l = Math.hypot(f.R[0], f.R[1]) || 1;
    for (const b of vistMaske.bul(f)) buler.push({ x: b.p[0], y: b.p[1], rx: b.rx * f.u, ry: b.ry * f.u, k: b.k, cos: f.R[0] / l, sin: f.R[1] / l });
  }
  spejl(optag, buler);
  if (lag.width !== optag.width || lag.height !== optag.height) { lag.width = optag.width; lag.height = optag.height; }
  ctx.clearRect(0, 0, lag.width, lag.height);
  // den del af billedet, der ses over knapperne (billedet er beskåret, så det fylder skærmen)
  const k = Math.max(innerWidth / lag.width, innerHeight / lag.height), halv = innerWidth / k / 2;
  const udsyn = { v: lag.width / 2 - halv, h: lag.width / 2 + halv, b: lag.height / 2 + (innerHeight / 2 - knapper) / k };
  for (const f of ansigter) { f.udsyn = udsyn; f.kilde = optag; }
  if (vistMaske.tegn) {
    // de fjerneste ansigter først, så de nærmeste ligger øverst
    for (const f of [...ansigter].sort((a, b) => a.u - b.u)) vistMaske.tegn(ctx, f, t);
  }
}

function tegnDemo(t) {
  const w = Math.min(innerWidth, 1280), h = Math.round(w * innerHeight / innerWidth);
  if (optag.width !== w || optag.height !== h) { optag.width = w; optag.height = h; }
  optagCtx.setTransform(1, 0, 0, 1, 0, 0);
  optagCtx.fillStyle = '#9ed8c6'; optagCtx.fillRect(0, 0, w, h);
  const u = Math.min(w, h) / 290;
  const f = tegnetAnsigt(w / 2, h * 0.46, u, { drej: Math.sin(t) * 0.12, aaben: Math.max(0, Math.sin(t * 1.3)) });
  f.minde = demoMinde;
  tegnBarn(optagCtx, f);
  ansigter = [f];
  tegnAlt(t);
}

// ---------- Knapper ----------

function vis(skaerm) { document.body.dataset.skaerm = skaerm; }

const demoMinde = {};
function vaelg(m, rul = true) {
  maske = m;
  klargoer(m.scene).then(ok => { if (!ok && maske === m) return klargoer(m.scene); }).catch(e => { console.error(e); if (maske === m) vaelg(MASKER[(MASKER.indexOf(m) + 1) % MASKER.length]); });
  // nyt valg giver et fyldt bæger
  glemt = null;
  for (const { minde } of [...forrige, { minde: demoMinde }]) for (const k in minde) delete minde[k];
  for (const b of $('masker').children) {
    const valgt = b.dataset.id === m.id;
    b.setAttribute('aria-pressed', valgt);
    if (valgt && rul) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

for (const m of MASKER) {
  const b = document.createElement('button');
  b.dataset.id = m.id;
  if (m.scene || m.ikon) {
    b.setAttribute('aria-label', m.navn); b.className = 'foto';
    b.append(Object.assign(new Image(), { src: `billeder/ikon_${m.id}.webp`, alt: '', draggable: false }));
    b.onclick = () => vaelg(m); $('masker').append(b);
    continue;
  }
  b.style.setProperty('--farve', m.farve);
  b.setAttribute('aria-label', m.navn);
  const c = document.createElement('canvas');
  c.width = c.height = 240;
  const k = c.getContext('2d');
  const f = tegnetAnsigt(m.id === 'baeger' ? 84 : 120, ['kaninmaske', 'monster', 'klovn'].includes(m.id) ? 142 : 126, 1,
    { aaben: ['enhjorning', 'drage', 'hund', 'regnbue'].includes(m.id) ? 0.75 : 0 });
  f.minde = { niveau: 0.65, ud: 1 };
  tegnBarn(k, f, m.snyd);
  m.tegn?.(k, f, 0.4);
  b.append(c);
  b.onclick = () => vaelg(m);
  $('masker').append(b);
}
vaelg(MASKER[0], false);

// Et tryk hvor som helst på billedet giver næste maske
lag.addEventListener('click', () => vaelg(MASKER[(MASKER.indexOf(maske) + 1) % MASKER.length]));
$('vend').onclick = () => { retning = retning === 'user' ? 'environment' : 'user'; startKamera(); };
$('start').onclick = startKamera;
$('igen').onclick = startKamera;

// Voksen-siden åbner kun, når man holder knappen nede i 2 sekunder
{
  const b = $('voksen'); let ur = 0;
  const slip = () => { clearTimeout(ur); b.classList.remove('holdes'); };
  b.addEventListener('pointerdown', () => {
    b.classList.add('holdes');
    ur = setTimeout(() => { slip(); $('info').showModal(); }, 2000);
  });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, slip);
  b.addEventListener('keydown', e => { if (e.key === 'Enter') $('info').showModal(); });
  $('luk').onclick = () => $('info').close();
}

// Startskærm: tegnet barn, der prøver maskerne
{
  const c = $('forside'), k = c.getContext('2d'), FORSIDE = MASKER.filter(m => !m.scene && m.id !== 'regnbue');
  let sidst = null, forsideMinde = {};
  const tegn = () => {
    if (document.body.dataset.skaerm !== 'start') return;
    const t = performance.now() / 1000, m = FORSIDE[Math.floor(t / 2.2) % FORSIDE.length];
    if (m !== sidst) { sidst = m; forsideMinde = {}; }
    k.clearRect(0, 0, 900, 1000);
    const f = tegnetAnsigt(450, 420, 3.5, { drej: Math.sin(t * 1.6) * 0.09, aaben: m.tegn ? 0.6 * Math.max(0, Math.sin(t * 2.8)) : 0 });
    f.minde = forsideMinde;
    tegnBarn(k, f, m.snyd);
    m.tegn?.(k, f, t);
    requestAnimationFrame(tegn);
  };
  tegn();
}

// ---------- Små fingre ----------

for (const e of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(e, x => x.preventDefault(), { passive: false });

// Kameraet slukkes, når appen ikke er fremme
let varIGang = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { varIGang = ['leg', 'henter'].includes(document.body.dataset.skaerm); runde++; stopKamera(); }
  else if (varIGang) startKamera();
});
$('spejl').addEventListener('webglcontextlost', () => location.reload());

// ---------- Start ----------

try { spejl = lavSpejl($('spejl')); } catch (e) { console.error(e); }
if (!DEMO) startFinder().catch(e => console.error('Ansigtsfinderen kunne ikke starte', e));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
