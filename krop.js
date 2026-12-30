// Finder skuldre, arme og ben. Bruges kun af den dansende klodsfigur.
const papir = document.createElement('canvas'), kx = papir.getContext('2d', { alpha: false });
const pose = new Pose({ locateFile: fil => `vendor/pose/${fil}` });
pose.setOptions({ modelComplexity: 0, smoothLandmarks: true, enableSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
let svar = null;
pose.onResults(r => { svar = r.poseLandmarks || null; });
window.klar = pose.initialize();
/** kilde: et lærred. Svarer med 33 punkter i kildens pixels som [x, y, hvor sikkert], eller null. */
window.findKrop = async kilde => {
  const s = 480 / Math.max(kilde.width, kilde.height), w = Math.round(kilde.width * s), h = Math.round(kilde.height * s);
  if (papir.width !== w || papir.height !== h) { papir.width = w; papir.height = h; }
  kx.drawImage(kilde, 0, 0, w, h);
  await pose.send({ image: papir });
  return svar && svar.map(p => [p.x * kilde.width, p.y * kilde.height, p.visibility ?? 1]);
};
