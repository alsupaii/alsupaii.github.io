// Son işleme: HDR hedef (MSAA) -> alan derinliği -> parlama -> AgX ton eşleme + hafif gren ve kenar kararması.
// Kalite 2: hepsi, 1: parlama var alan derinliği yok, 0: yalnız ton eşleme.
import * as THREE from "./vendor/three.module.min.js";

const KOSE = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const gecis = (frag, uni, ek) => new THREE.ShaderMaterial(Object.assign({ vertexShader: KOSE, fragmentShader: frag, uniforms: uni, depthTest: false, depthWrite: false, toneMapped: false }, ek || {}));

export function islemeKur(renderer, camera) {
  const HF = { type: THREE.HalfFloatType, depthBuffer: false }, ek = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); ek.frustumCulled = false; sahne.add(ek);
  let ana, yari, yari2, mip = [], kalite = 2;
  const kucult = gecis(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float ilk, esik;
    vec3 a(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.0)); if (ilk > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(esik, esik * 2.2, l); } return c; }
    void main(){ gl_FragColor = vec4(a(vec2(0.0)) * 0.25 + (a(vec2(1.0,1.0)) + a(vec2(-1.0,1.0)) + a(vec2(1.0,-1.0)) + a(vec2(-1.0,-1.0))) * 0.125 + (a(vec2(2.0,0.0)) + a(vec2(-2.0,0.0)) + a(vec2(0.0,2.0)) + a(vec2(0.0,-2.0))) * 0.0625, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, ilk: { value: 0 }, esik: { value: 1 } });
  const yumusat = gecis(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec4 c = vec4(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(t, vUv + vec2(float(x), float(y)) * px * 1.5) * float((2 - abs(x)) * (2 - abs(y))); gl_FragColor = c / 16.0; }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
  const buyut = gecis(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
    void main(){ vec3 c = texture2D(t, vUv).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 d = vec2(float(i < 2) * 2.0 - 1.0, 0.0); vec2 k = i == 0 ? vec2(1,0) : i == 1 ? vec2(-1,0) : i == 2 ? vec2(0,1) : vec2(0,-1); c += texture2D(t, vUv + k * px).rgb * 2.0; } c += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px * vec2(1,-1)).rgb + texture2D(t, vUv + px * vec2(-1,1)).rgb; gl_FragColor = vec4(c / 16.0, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  const COC = `uniform sampler2D derin; uniform float yakin, uzak, odak, guc;
    float uzaklik(vec2 u){ float z = texture2D(derin, u).x; return yakin * uzak / (uzak - z * (uzak - yakin)); }
    float coc(vec2 u){ float d = uzaklik(u); return clamp((d - odak) / d * guc, -1.0, 1.0); }`;
  const bokeh = gecis(`varying vec2 vUv; uniform sampler2D t; uniform float oran, yaricap; ${COC}
    void main(){ float c0 = coc(vUv); vec3 top = texture2D(t, vUv).rgb; float ag = 1.0; float don = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
      for (int i = 1; i < 56; i++) { float r = sqrt(float(i) / 56.0), a = float(i) * 2.39996 + don; vec2 u = vUv + vec2(cos(a), sin(a) * oran) * r * yaricap; float c = coc(u); float k = c < 0.0 ? abs(c) : min(abs(c), abs(c0) * 1.6 + 0.02); float w = smoothstep(r - 0.18, r + 0.05, k); top += min(texture2D(t, u).rgb, vec3(8.0)) * w; ag += w; }
      gl_FragColor = vec4(top / ag, abs(c0)); }`, { t: { value: null }, derin: { value: null }, yakin: { value: .02 }, uzak: { value: 40 }, odak: { value: 1 }, guc: { value: 0 }, oran: { value: 1 }, yaricap: { value: .012 } });
  const son = gecis(`varying vec2 vUv; uniform sampler2D t, tb, tp; uniform float bokehVar, parlama, poz, zaman, gece, oran; ${COC}
    #define saturate(a) clamp(a, 0.0, 1.0)
    ${THREE.ShaderChunk.tonemapping_pars_fragment.replace("uniform float toneMappingExposure;", "const float toneMappingExposure = 1.0;")}
    float ras(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec3 c = texture2D(t, vUv).rgb;
      if (bokehVar > 0.5) { float k = abs(coc(vUv)); vec4 b = texture2D(tb, vUv); c = mix(c, b.rgb, smoothstep(0.04, 0.16, max(k, b.a * 0.9))); }
      c += texture2D(tp, vUv).rgb * parlama; vec2 q = vUv - 0.5; float kenar = dot(q * vec2(1.0, 0.92), q); c *= poz * (1.0 - kenar * mix(0.62, 0.95, gece));
      c = AgXToneMapping(c); c = max(c, 0.0); c = pow(c, vec3(mix(1.27, 1.2, gece))) * 1.12; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.2);
      c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      c += (ras(gl_FragCoord.xy + fract(zaman) * 61.0) - 0.5) * 0.022; gl_FragColor = vec4(c, 1.0); }`,
    { t: { value: null }, tb: { value: null }, tp: { value: null }, bokehVar: { value: 0 }, parlama: { value: .5 }, poz: { value: 1 }, zaman: { value: 0 }, gece: { value: 0 }, oran: { value: 1 }, derin: { value: null }, yakin: { value: .02 }, uzak: { value: 40 }, odak: { value: 1 }, guc: { value: 0 } });
  const siyah = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); siyah.needsUpdate = true;
  const pas = (m, hedef) => { ek.material = m; renderer.setRenderTarget(hedef); renderer.render(sahne, kam); };
  function boyut(w, h, dpr, k) {
    kalite = k; const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); [ana, yari, yari2, ...mip].forEach((r) => r && r.dispose()); mip = [];
    ana = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: k === 2 ? 4 : k === 1 ? 2 : 0, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    yari = k === 2 ? new THREE.WebGLRenderTarget(W >> 1, H >> 1, HF) : null;
    yari2 = k === 2 ? new THREE.WebGLRenderTarget(W >> 1, H >> 1, HF) : null;
    if (k > 0) { let a = W >> 1, b = H >> 1; for (let i = 0; i < 5 && b > 8; i++) { mip.push(new THREE.WebGLRenderTarget(a, b, HF)); a >>= 1; b >>= 1; } }
    bokeh.uniforms.oran.value = son.uniforms.oran.value = W / H;
  }
  function ciz(scene, a) { // a: {odak, bulanik, gece, poz, zaman}
    const oto = renderer.autoClear; renderer.setRenderTarget(ana); renderer.clear(); renderer.render(scene, camera); renderer.autoClear = false;
    const dof = yari && a.bulanik > .02; [bokeh, son].forEach((m) => { const u = m.uniforms; u.derin.value = ana.depthTexture; u.odak.value = a.odak; u.guc.value = a.bulanik; u.yakin.value = camera.near; u.uzak.value = camera.far; });
    if (dof) { bokeh.uniforms.t.value = ana.texture; pas(bokeh, yari); yumusat.uniforms.t.value = yari.texture; yumusat.uniforms.px.value.set(1 / yari.width, 1 / yari.height); pas(yumusat, yari2); }
    if (mip.length) {
      kucult.uniforms.esik.value = 1.9 - a.gece * .8;
      mip.forEach((m, i) => { const k = i ? mip[i - 1] : ana; kucult.uniforms.t.value = k.texture; kucult.uniforms.px.value.set(1 / k.width, 1 / k.height); kucult.uniforms.ilk.value = i ? 0 : 1; pas(kucult, m); });
      for (let i = mip.length - 1; i > 0; i--) { buyut.uniforms.t.value = mip[i].texture; buyut.uniforms.px.value.set(1 / mip[i].width, 1 / mip[i].height); pas(buyut, mip[i - 1]); }
    }
    const u = son.uniforms; u.t.value = ana.texture; u.tb.value = dof ? yari2.texture : siyah; u.tp.value = mip.length ? mip[0].texture : siyah; u.bokehVar.value = dof ? 1 : 0; u.parlama.value = .1 + a.gece * .06; u.poz.value = a.poz; u.zaman.value = a.zaman; u.gece.value = a.gece;
    pas(son, null); renderer.autoClear = oto;
  }
  return { boyut, ciz, hedef: () => ana };
}
