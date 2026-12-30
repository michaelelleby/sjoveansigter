// Tegner kamerabilledet med WebGL, så det kan bule ud og ind.
const MAX = 12;
const VS = `attribute vec2 a; varying vec2 v;
void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
const FS = `precision highp float;
varying vec2 v; uniform sampler2D billede; uniform vec2 str; uniform int antal;
uniform vec4 bul[${MAX}]; uniform vec3 retning[${MAX}];
void main(){
  vec2 p = v*str;
  for(int i=0;i<${MAX};i++){
    if(i>=antal) break;
    vec2 d = p-bul[i].xy;
    vec2 r = retning[i].xy;
    vec2 e = vec2(dot(d,r), dot(d,vec2(-r.y,r.x)))/bul[i].zw;
    float q = dot(e,e);
    if(q<1.) p = bul[i].xy + d*(1.-retning[i].z*(1.-q)*(1.-q));
  }
  gl_FragColor = vec4(texture2D(billede, p/str).rgb, 1.);
}`;

export function lavSpejl(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) throw new Error('WebGL mangler');
  const prog = gl.createProgram();
  for (const [type, kode] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, kode); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  const u = n => gl.getUniformLocation(prog, n);
  const uStr = u('str'), uAntal = u('antal'), uBul = u('bul'), uRet = u('retning');
  const bul = new Float32Array(MAX * 4), ret = new Float32Array(MAX * 3);

  return function tegn(billede, buler) {
    const w = billede.width, h = billede.height;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, billede);
    const n = Math.min(buler.length, MAX);
    for (let i = 0; i < n; i++) {
      const b = buler[i];
      bul.set([b.x, b.y, b.rx, b.ry], i * 4);
      ret.set([b.cos, b.sin, b.k], i * 3);
    }
    gl.uniform2f(uStr, w, h); gl.uniform1i(uAntal, n);
    gl.uniform4fv(uBul, bul); gl.uniform3fv(uRet, ret);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
