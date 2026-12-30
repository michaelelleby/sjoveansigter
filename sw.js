// Gemmer appen på iPad'en, så den virker uden internet.
// Ret nummeret, når du ændrer noget, så iPad'en henter den nye udgave.
const LAGER = 'sjove-ansigter-v10';
const V = 'vendor/face_mesh/';
const K = 'vendor/pose/';
const FILER = [K + 'pose.js', K + 'pose_landmark_lite.tflite', K + 'pose_solution_packed_assets.data', K + 'pose_solution_packed_assets_loader.js',
  K + 'pose_solution_simd_wasm_bin.js', K + 'pose_solution_simd_wasm_bin.wasm', K + 'pose_web.binarypb',
  './', 'index.html', 'style.css', 'app.js', 'masks.js', 'spejl.js', 'scener.js', 'klodser.js', 'krop.html', 'krop.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  V + 'face_mesh.js', V + 'face_mesh.binarypb', V + 'face_mesh_solution_packed_assets.data', V + 'face_mesh_solution_packed_assets_loader.js',
  V + 'face_mesh_solution_simd_wasm_bin.js', V + 'face_mesh_solution_simd_wasm_bin.wasm', /*BILLEDER*/ 'billeder/aehylster.webp', 'billeder/aeskuffe.webp', 'billeder/aetaeppe.webp', 'billeder/bord.webp', 'billeder/burgerbund.webp', 'billeder/burgertop.webp', 'billeder/chip0.webp', 'billeder/chip1.webp', 'billeder/chip2.webp', 'billeder/chiplille.webp', 'billeder/chipsbg.webp', 'billeder/dino_00.webp', 'billeder/drivein.webp', 'billeder/fritte.webp', 'billeder/fritterbg.webp', 'billeder/gardin.webp', 'billeder/have.webp', 'billeder/hus3d.webp', 'billeder/ikon_aeske.webp', 'billeder/ikon_burger.webp', 'billeder/ikon_chips.webp', 'billeder/ikon_dino.webp', 'billeder/ikon_hus.webp', 'billeder/ikon_kanin.webp', 'billeder/ikon_kartoffel.webp', 'billeder/ikon_katte.webp', 'billeder/ikon_klodshoved.webp', 'billeder/ikon_kylling.webp', 'billeder/ikon_nugget.webp', 'billeder/ikon_pommes.webp', 'billeder/ikon_rensdyr.webp', 'billeder/ikon_slush.webp', 'billeder/ikon_sut.webp', 'billeder/ikon_tegning.webp', 'billeder/ikon_vinduer.webp', 'billeder/jord.webp', 'billeder/jungle.webp', 'billeder/kanin_00.webp', 'billeder/kanin_01.webp', 'billeder/kanin_02.webp', 'billeder/kanin_03.webp', 'billeder/kanin_04.webp', 'billeder/kanin_05.webp', 'billeder/kanin_06.webp', 'billeder/kanin_07.webp', 'billeder/kanin_08.webp', 'billeder/kanin_09.webp', 'billeder/kanin_10.webp', 'billeder/kanin_11.webp', 'billeder/kartoffel.webp', 'billeder/katroed_00.webp', 'billeder/katsmoking_00.webp', 'billeder/kattrefarvet_00.webp', 'billeder/ketchup.webp', 'billeder/kl_hoved.webp', 'billeder/kl_krop.webp', 'billeder/kl_laar.webp', 'billeder/kl_laeg.webp', 'billeder/kl_overarm.webp', 'billeder/kl_underarm.webp', 'billeder/klodsbunke.webp', 'billeder/kylling_00.webp', 'billeder/lob_00.webp', 'billeder/loft_00.webp', 'billeder/nugget.webp', 'billeder/slushglas.webp', 'billeder/slushis.webp', 'billeder/sne.webp', 'billeder/spand.webp', 'billeder/stue.webp', 'billeder/sut.webp', 'billeder/tegngraes.webp', 'billeder/tegnhimmel.webp', 'billeder/tegnhus.webp', 'billeder/tegning.webp', 'billeder/tegnregnbue.webp', 'billeder/tegnroeg.webp', 'billeder/tegnsky.webp', 'billeder/tegnsol.webp', 'billeder/ikon_klodsdans.webp'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(LAGER).then(c => c.addAll(FILER.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('sjove-ansigter-') && n !== LAGER) await caches.delete(n);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(LAGER);
    const gemt = await c.match(e.request, { ignoreSearch: true });
    if (gemt) return gemt;
    const svar = await fetch(e.request);
    if (svar.ok) c.put(e.request, svar.clone());
    return svar;
  })());
});
