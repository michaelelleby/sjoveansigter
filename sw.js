// Gemmer appen på iPad'en, så den virker uden internet.
// Ret nummeret, når du ændrer noget, så iPad'en henter den nye udgave.
const LAGER = 'sjove-ansigter-v1';
const V = 'vendor/face_mesh/';
const FILER = ['./', 'index.html', 'style.css', 'app.js', 'masks.js', 'spejl.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  V + 'face_mesh.js', V + 'face_mesh.binarypb', V + 'face_mesh_solution_packed_assets.data', V + 'face_mesh_solution_packed_assets_loader.js',
  V + 'face_mesh_solution_simd_wasm_bin.js', V + 'face_mesh_solution_simd_wasm_bin.wasm'];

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
