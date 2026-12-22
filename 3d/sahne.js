// alsupai masa sahnesi v2. Birimler metre.
// Oda Blender'da kurulur; ışığı (gündüz + gece) Cycles ile dokuya pişirilir (3d-kaynak/). Burada yalnız karıştırılır.
// 8 kart gerçek KiCad çıktısıdır: hareket ederler, bu yüzden ortam küresi + tek anahtar ışıkla aydınlanırlar.
import * as THREE from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/addons/GLTFLoader.js";
import { HDRLoader } from "./vendor/addons/HDRLoader.js";
import { MeshoptDecoder } from "./vendor/addons/meshopt_decoder.module.js";
import { islemeKur } from "./isleme.js?v=c3179c6d";
import { ekranCiz, oledCiz, gosterimCiz, EN, BOY } from "./ekran.js?v=c3179c6d";
import { P } from "./projeler.js?v=c3179c6d";
import { DETAY } from "./detay.js?v=c3179c6d";

const SORGU = new URLSearchParams(location.search), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, dokunmatik = matchMedia("(pointer: coarse)").matches;
const $ = (s, k) => (k || document).querySelector(s), kis = THREE.MathUtils.clamp, ara = THREE.MathUtils.lerp, yum = (t) => t * t * (3 - 2 * t), V = (x, y, z) => new THREE.Vector3(x, y, z);
const MY = 0.75, OLCEKLER = { aviyonik: 1.55 }; // masa yüksekliği; kartlar gerçek boyun 2,1 katı (okunsun diye), en büyük kart 1,55
const KOLTUK = { px: .36, py: 1.27, pz: 2.25, lx: .03, ly: 1.13, lz: .2, fov: 42 }, GENIS = { px: .1, py: 1.98, pz: 4.3, lx: .1, ly: 1.9, lz: 0, fov: 46 };
const YER = [[-.58, .96, .14], [-.5, .67, -.16], [-.225, .455, .05], [.012, .46, -.08], [.187, .45, .08], [.385, .45, -.06], [.627, .445, .07], [.885, .385, -.08]];

const N = P.length, canvas = $("#sahne"), yuk = $("[data-yuk]");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .02, 40), isleme = islemeKur(renderer, camera);

// ---------- ortak ışık durumu ----------
const saat = new Date().getHours();
let geceHedef = SORGU.has("gece") ? 1 : SORGU.has("gunduz") ? 0 : saat < 7 || saat >= 18 ? 1 : 0;
const U = { uGece: { value: geceHedef }, uAc: { value: reduce ? 1 : .0 }, uYaz: { value: reduce ? 1.1 : -.1 }, uZaman: { value: 0 } };

// Pişmiş ışıkla aydınlanan malzeme: doğrudan ışık yok, dağınık ışık haritadan, yansıma ortam küresinden (karanlık köşede kısılır).
const TEMEL = THREE.ShaderChunk.lights_fragment_begin.replaceAll("defined( RE_Direct )", "defined( PISMEMIS )");
const HARITA = `
  vec3 iG = pow(texture2D(lightMap, vLightMapUv).rgb, vec3(2.2)) * 6.0, iN = pow(texture2D(isikGece, vLightMapUv).rgb, vec3(2.2)) * 3.0;
  vec3 isik = mix(iG, iN, uGece) * uAc; irradiance += isik * PI;
  #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
    radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp(dot(isik, vec3(0.45)) * mix(1.6, 5.0, uGece) + 0.28, 0.0, 1.0);
  #endif
`;
function pismis(m, g) {
  m.lightMap = ISIK.gunduz[g]; m.lightMap.channel = 1;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { isikGece: { value: ISIK.gece[g] }, uGece: U.uGece, uAc: U.uAc, uYaz: U.uYaz });
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D isikGece; uniform float uGece, uAc, uYaz;").replace("#include <lights_fragment_begin>", TEMEL).replace("#include <lights_fragment_maps>", HARITA);
    if (m.userData.yazi) s.fragmentShader = s.fragmentShader.replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\n diffuseColor.a *= smoothstep(uYaz, uYaz - 0.09, vAlphaMapUv.x);");
  };
  m.customProgramCacheKey = () => "pismis" + (m.userData.yazi ? "Y" : ""); return m;
}

// ---------- yükleme ----------
const gl_ = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), hl = new HDRLoader(); let yuklenen = 0, toplam = 0;
const say = (p) => { toplam++; return p.then((v) => { yuklenen++; yuk.style.setProperty("--p", yuklenen / toplam); return v; }); };
// görüntü arka planda çözülür (createImageBitmap); ana iş parçacığı takılmaz
const coz = async (b, ters) => { try { return await createImageBitmap(b, Object.assign({ colorSpaceConversion: "none", premultiplyAlpha: "none" }, ters ? { imageOrientation: "flipY" } : {})); } catch (e) { const i = await createImageBitmap(b); if (!ters) return i; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = i.width; c.height = i.height; g.translate(0, c.height); g.scale(1, -1); g.drawImage(i, 0, 0); return c; } }; // eski tarayıcı seçenekleri tanımazsa sade yol
const bitmap = async (yol, ters) => { const y = await fetch(yol); if (!y.ok) throw new Error(yol + " " + y.status); const t = new THREE.Texture(await coz(await y.blob(), ters)); t.needsUpdate = true; return t; };
const dokuYukle = (yol, srgb, ters) => say(bitmap(yol, ters)).then((t) => { t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }), glb = (yol) => say(gl_.loadAsync(yol)).then((g) => g.scene);
const ISIK = { gunduz: {}, gece: {} }, ORTAM = {}, kartVeri = {};
async function yukle() {
  const isler = [];
  for (const m of ["gunduz", "gece"]) {
    for (const g of ["oda", "masa", "esya"]) isler.push(dokuYukle(`oda/isik-${m}-${g}.webp?v=c3179c6d`).then((t) => { t.anisotropy = 4; ISIK[m][g] = t; }));
    isler.push(say(hl.loadAsync(`oda/ortam-${m}.hdr?v=c3179c6d`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer); ORTAM[m] = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); }));
  }
  const oda = glb("oda/oda.glb?v=c3179c6d"), yazi = dokuYukle("oda/yazi.webp?v=c3179c6d", false, true), meta = fetch("kart2/kartlar.json?v=c3179c6d").then((r) => r.json());
  const K = dokunmatik ? "-k" : ""; // telefonda yarım boy doku: bellek dörtte bire iner
  P.forEach((p) => { const v = kartVeri[p.id] = {}; isler.push(glb(`kart2/${p.id}.glb?v=c3179c6d`).then((g) => { v.g = g; }), dokuYukle(`kart2/${p.id}-renk${K}.webp?v=c3179c6d`, true).then((t) => { v.renk = t; }), dokuYukle(`kart2/${p.id}-veri${K}.webp?v=c3179c6d`).then((t) => { v.veri = t; }), dokuYukle(`kart2/${p.id}-akim${K}.webp?v=c3179c6d`).then((t) => { v.akim = t; })); });
  const fontlar = Promise.all(['400 100px "Gochi Hand"', '800 40px "Manrope"', '700 40px "Manrope"'].map((f) => document.fonts.load(f, "alsupai ışğ")));
  await Promise.all([...isler, fontlar]); const m = await meta; P.forEach((p) => Object.assign(kartVeri[p.id], m[p.id])); return [await oda, await yazi];
}

// ---------- ekran dokuları ----------
// Canlı tuvaller düz RGBA8 olarak yüklenir (GPU'dan GPU'ya kopya); sRGB biçimi tarayıcıyı yavaş yola düşürüp kareyi 25-50 ms durduruyordu. Renk dönüşümü gölgelendiricide.
const tuval = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { alpha: false }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; return { c, g, t }; };
const ekranM = (t) => { const m = new THREE.MeshBasicMaterial({ map: t }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec3 ek = texture2D(map, vMapUv).rgb; diffuseColor.rgb *= mix(ek / 12.92, pow((ek + 0.055) / 1.055, vec3(2.4)), step(0.04045, ek));"); }; m.customProgramCacheKey = () => "ekran"; return m; };
const EK = tuval(EN, BOY), LP = tuval(512, 320), OL = tuval(512, 256); OL.t.flipY = true; let ekranMalz, lapMalz, ampul = [];

function odaKur(oda, yaziDoku) {
  oda.updateMatrixWorld(true); const duvar = [];
  oda.traverse((o) => {
    if (!o.isMesh) return; let k = o; while (k.parent && k.parent !== oda) k = k.parent; const g = k.name; o.matrixAutoUpdate = false;
    if (g === "ekran") { ekranMalz = o.material = ekranM(EK.t); return; }
    if (g === "lapekran") { lapMalz = o.material = ekranM(LP.t); return; }
    ["map", "normalMap", "roughnessMap"].forEach((a) => { if (o.material[a]) o.material[a].anisotropy = 8; });
    if (/light/.test(o.material.name)) { o.material.emissive.set("#ffb866"); o.material.emissiveMap = null; ampul.push(o.material); }
    if (o.material.name === "duvar") duvar.push(o); pismis(o.material, g);
  });
  scene.add(oda);
  // duvar yazısı: boya gibi, duvarın kendi pişmiş ışığını kullanır (duvarın ışık koordinatı doğrusal olarak bulunur)
  const w = 3.0, h = .75, geo = new THREE.PlaneGeometry(w, h), yz = V(.1, 2.62, .002), noktalar = [], a = new THREE.Vector3();
  duvar.forEach((o) => { const po = o.geometry.attributes.position, uv = o.geometry.attributes.uv1; for (let i = 0; i < po.count; i++) { a.fromBufferAttribute(po, i).applyMatrix4(o.matrixWorld); if (Math.abs(a.z) < .002 && Math.abs(Math.abs(a.x) - 3.2) < .01) noktalar.push([a.x, a.y, uv.getX(i), uv.getY(i)]); } });
  const kose = (x, y) => noktalar.filter((n) => Math.abs(n[0] - x) < .01 && Math.abs(n[1] - y) < .01), taban = (s) => { const A = kose(-3.2, 0), B = kose(3.2, 0), C = kose(-3.2, 3.5); for (const p of A) for (const q of B) for (const r of C) { const e = Math.hypot(q[2] - p[2], q[3] - p[3]), f = Math.hypot(r[2] - p[2], r[3] - p[3]); if (Math.abs(e / f - 6.4 / 3.5) < .05) return [p, q, r]; } return s; }, T = taban(null);
  if (T) { const po = geo.attributes.position, u = new Float32Array(po.count * 2); for (let i = 0; i < po.count; i++) { const s = (po.getX(i) + yz.x + 3.2) / 6.4, t = (po.getY(i) + yz.y) / 3.5; for (let k = 0; k < 2; k++) u[i * 2 + k] = T[0][2 + k] + (T[1][2 + k] - T[0][2 + k]) * s + (T[2][2 + k] - T[0][2 + k]) * t; } geo.setAttribute("uv1", new THREE.BufferAttribute(u, 2)); }
  const m = new THREE.MeshStandardMaterial({ color: "#f4ead4", roughness: .8, alphaMap: yaziDoku, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.yazi = true;
  const y = new THREE.Mesh(geo, pismis(m, "oda")); y.position.copy(yz); scene.add(y);
  lapCiz();
}
function lapCiz() { const g = LP.g; g.fillStyle = "#23251b"; g.fillRect(0, 0, 512, 320); g.fillStyle = "#f1e6cf"; g.font = '400 118px "Gochi Hand"'; g.textAlign = "center"; g.fillText("alsupai", 256, 180); g.font = '700 20px "Manrope"'; g.fillStyle = "#a59a7c"; g.fillText(new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }), 256, 236); LP.t.needsUpdate = true; }

// ---------- kartlar ----------
let raf = [], vurulan = [];
const golgeDoku = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.filter = "blur(7px)"; g.fillStyle = "#fff"; g.fillRect(25, 25, 78, 78); return new THREE.CanvasTexture(c); })();
const PATLA = "#include <begin_vertex>\n float pt = clamp(uPatla * 1.6 - uv.x * 0.6, 0.0, 1.0); transformed.z += pt * pt * (3.0 - 2.0 * pt) * (1.0 - uv.y) * uBoy;";
function kartKur(p, i) {
  const OLCEK = OLCEKLER[p.id] || 2.1;
  const v = kartVeri[p.id], u = { uPatla: { value: 0 }, uBoy: { value: .062 }, uAkim: { value: 0 }, uZaman: U.uZaman, uAc: U.uAc, akim: { value: v.akim } }, ic = new THREE.Group(), g = new THREE.Group(), malz = new Map(), golgeM = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); golgeM.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPatla, uBoy;").replace("#include <begin_vertex>", PATLA); }; golgeM.customProgramCacheKey = () => "parcaGolge"; let ledM = null; v.g.updateMatrixWorld(true); v.g.traverse((o) => { if (o.isMesh && !o.material.name.startsWith("kart")) u.uBoy.value = .062 / o.getWorldScale(V()).z; }); // sıkıştırılmış ağda köşeler ölçekli saklanır
  ic.scale.setScalar(OLCEK); ic.add(v.g); g.add(ic);
  v.g.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.userData.i = i; const ad = o.material.name;
    if (!malz.has(ad)) {
      let m;
      if (ad === "kartust") {
        m = new THREE.MeshStandardMaterial({ map: v.renk, roughnessMap: v.veri, metalnessMap: v.veri, metalness: 1, roughness: 1, bumpMap: v.veri, bumpScale: 1.1 });
        m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D akim; uniform float uAkim, uZaman, uAc;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          if (uAkim > 0.001) { vec2 a = texture2D(akim, vMapUv).rg; float f = fract(a.r * 5.0 - uZaman * 0.55), d = pow(f, 7.0) + 0.05; totalEmissiveRadiance += vec3(1.0, 0.62, 0.2) * smoothstep(0.35, 0.8, a.g) * d * uAkim * 2.6; }`); };
        m.customProgramCacheKey = () => "kartust";
      } else {
        m = o.material.clone(); m.side = THREE.FrontSide;
        if (ad !== "kartyan") { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPatla, uBoy;").replace("#include <begin_vertex>", PATLA); }; m.customProgramCacheKey = () => "parca"; }
        if (ad === "led") { m.emissive.set("#ffae45"); m.emissiveIntensity = 0; ledM = m; }
      }
      malz.set(ad, m);
    }
    if (!ad.startsWith("kart")) o.customDepthMaterial = golgeM; // gölge de patlayan parçayla birlikte kalkar
    o.material = malz.get(ad); if (!["kartust", "kartyan"].includes(ad)) o.frustumCulled = false;
  });
  let oled = null; if (v.oled) { const [x0, y0, x1, y1, z] = v.oled; oled = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) * .9, (y1 - y0) * .9), ekranM(OL.t)); oled.position.set((x0 + x1) / 2, (y0 + y1) / 2, z + .00012); oled.userData = { i, z: z + .00012 }; ic.add(oled); }
  const w = v.w * OLCEK, h = v.h * OLCEK, y = YER[i], ev = { x: y[0], y: MY + .0016 * OLCEK + .0008, z: y[1], rz: y[2] };
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#0d0a05", alphaMap: golgeDoku, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); gm.rotation.set(-Math.PI / 2, 0, ev.rz); gm.renderOrder = 1; scene.add(gm);
  // kâğıt bant etiketi: kartın ön kenarının önünde, masada
  const B = document.createElement("canvas"); B.width = 512; B.height = 112; const b = B.getContext("2d"); b.fillStyle = "#fff3d2"; b.beginPath(); b.moveTo(6, 8); for (let x = 6; x <= 506; x += 14) b.lineTo(x, 6 + (x * 7 % 5)); for (let yy = 8; yy <= 104; yy += 12) b.lineTo(506 - (yy * 5 % 7), yy); for (let x = 506; x >= 6; x -= 14) b.lineTo(x, 104 + (x * 5 % 5)); for (let yy = 104; yy >= 8; yy -= 12) b.lineTo(6 + (yy * 3 % 7), yy); b.closePath(); b.fill();
  b.fillStyle = "#1c1510"; b.textBaseline = "middle"; b.font = '800 72px "Manrope"'; b.fillText(String(i + 1).padStart(2, "0"), 30, 58); let fs = 64; do { b.font = `700 ${fs}px "Manrope"`; fs -= 2; } while (b.measureText(p.short).width > 350); b.fillText(p.short, 140, 60);
  const bt = new THREE.CanvasTexture(B); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8; const bw = .142, bant = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw * 112 / 512), new THREE.MeshStandardMaterial({ map: bt, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3 })), eg = [.03, -.02, .015, -.03, .02, -.012, .026, -.018][i];
  const lx = -w / 2 + bw / 2 + .004, ly = -h / 2 - .026; bant.rotation.set(-Math.PI / 2, 0, ev.rz + eg); bant.position.set(ev.x + lx * Math.cos(ev.rz) - ly * Math.sin(ev.rz), MY + .0006, ev.z - (lx * Math.sin(ev.rz) + ly * Math.cos(ev.rz))); bant.userData.i = i; bant.renderOrder = 2; scene.add(bant);
  scene.add(g); return { g, ic, u, w, h, ev, gm, bant, oled, ledM, kalk: 0, hiz: 0, ay: 0, dagit: reduce ? 1 : 0, tx: 0, ty: 0, sx: 0, sy: 0 };
}
const kq = new THREE.Quaternion(), eQ = new THREE.Euler();
function kartKoy(r, i) {
  const d = r.dagit, e = d >= 1 ? 1 : 1 + 2.1 * Math.pow(d - 1, 3) + 1.1 * Math.pow(d - 1, 2), k = r.kalk, a = r.ay;
  r.g.position.set(r.ev.x + (1 - e) * (.55 - i * .1), r.ev.y + Math.max(0, 1 - e) * .5 + k * .055 + a * (dar ? .1 : .085), r.ev.z + (1 - e) * .5 + k * .02 + a * .03);
  r.g.rotation.set(-Math.PI / 2 + k * .62 + a * .22, 0, r.ev.rz * (1 - k * .7) + (1 - e) * 1.5, "XYZ");
  const pt = r.u.uPatla.value, sal = reduce ? 0 : a * (1 - pt * .4), z = U.uZaman.value; r.ic.rotation.set(r.sx - pt * .78 + Math.sin(z * .9) * .035 * sal, r.sy + pt * .3 + Math.sin(z * .63) * .09 * sal, -pt * .3); r.ic.position.y = -pt * .02; r.g.visible = r.dagit > 0; r.bant.material.opacity = kis(d * 3 - 2, 0, 1);
  const yk = Math.max(0, r.g.position.y - r.ev.y), b = 1 + yk * 3.2; r.gm.position.set(r.g.position.x + (yk * .7 + .006) * (1 - 2 * U.uGece.value), MY + .0004, r.g.position.z - yk * .3 - .003); r.gm.scale.set(r.w * 1.62 * b, r.h * 1.62 * b, 1); r.gm.rotation.z = r.g.rotation.z; r.gm.material.opacity = .88 / (1 + yk * 7) * kis(d * 2, 0, 1);
}

// ---------- anahtar ışık (yalnız kartlar) ----------
const isik = new THREE.DirectionalLight("#ffe2bd", 0); isik.castShadow = true; isik.shadow.mapSize.set(1024, 1024); isik.shadow.bias = -.0006; isik.shadow.normalBias = .0012; isik.shadow.radius = 2.5; scene.add(isik, isik.target);
const G_YON = V(-.72, .52, .62).normalize(), N_YON = V(.62, .78, -.1).normalize(), odakN = V(.1, MY, .6);
function isikKoy() {
  const n = U.uGece.value, r = aktif >= 0 ? raf[aktif] : null, s = r ? .2 : 1.15; odakN.copy(r ? r.g.position : V(.1, MY, .6)); isik.target.position.copy(odakN); isik.position.copy(odakN).addScaledVector(n < .5 ? G_YON : N_YON, 2);
  isik.color.set(n < .5 ? "#ffe2bd" : "#ffc489"); isik.intensity = (n < .5 ? 3.4 * (1 - 2 * n) : 2.6 * (2 * n - 1)) * U.uAc.value; const c = isik.shadow.camera; if (c.right !== s) { c.left = c.bottom = -s; c.right = c.top = s; c.near = .5; c.far = 4; c.updateProjectionMatrix(); }
  scene.environment = n < .5 ? ORTAM.gunduz : ORTAM.gece; scene.environmentIntensity = (n < .5 ? ara(1.2, .55, n * 2) : ara(.6, 1.25, n * 2 - 1)) * Math.max(.02, U.uAc.value);
  scene.background.set("#efe2c8").multiplyScalar(2.2).lerp(GECE_GOK, n); ampul.forEach((m) => { m.emissiveIntensity = n * 9 * U.uAc.value; });
  const ek = .25 + .75 * U.uAc.value; if (ekranMalz) { ekranMalz.color.setScalar(ara(1.75, 1.15, n) * ek); lapMalz.color.setScalar(ara(1.5, .95, n) * ek); } raf.forEach((q) => { if (q.oled) q.oled.material.color.setScalar(ara(1.6, 1.3, n)); });
  renderer.shadowMap.needsUpdate = true;
}
const GECE_GOK = new THREE.Color("#0c1118"); scene.background = new THREE.Color();

// ---------- hava: ışık huzmesinde toz, kupada buhar ----------
let toz, buhar;
function havaKur() {
  const n = 90, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([-1.3 + Math.random() * 2.6, .8 + Math.random() * 1.1, .25 + Math.random() * 1.2], i * 3); s[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("s", new THREE.BufferAttribute(s, 1));
  toz = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { z: U.uZaman, uGece: U.uGece, uAc: U.uAc, dpr: { value: 1 } }, vertexShader: "attribute float s; uniform float z, dpr; varying float a; void main(){ vec3 p = position; p += vec3(sin(z * .13 + s * 40.), sin(z * .1 + s * 70.) , cos(z * .11 + s * 55.)) * .07; vec4 m = modelViewMatrix * vec4(p, 1.); a = (.35 + .65 * sin(z * .7 + s * 90.)) * smoothstep(.25, .8, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = dpr * (2.2 + s * 3.) / -m.z; }", fragmentShader: "uniform float uGece, uAc; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .86, .62) * .5, smoothstep(.5, .1, d) * max(a, 0.) * .5 * uAc * (1. - uGece * .82)); }" })); toz.frustumCulled = false; scene.add(toz);
  buhar = new THREE.Mesh(new THREE.PlaneGeometry(.075, .15), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { z: U.uZaman, uAc: U.uAc, uGece: U.uGece }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; uniform float z, uAc, uGece; float r(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r(i), r(i + vec2(1, 0)), f.x), mix(r(i + vec2(0, 1)), r(i + 1.), f.x), f.y); } void main(){ vec2 p = v; p.x += (n(vec2(v.y * 3. - z * .5, 1.)) - .5) * .5 * v.y; float a = n(vec2(p.x * 5., p.y * 3.5 - z * .55)) * n(vec2(p.x * 9. + 4., p.y * 5. - z * .8)); a *= smoothstep(.5, .1, abs(p.x - .5)) * smoothstep(0., .18, v.y) * smoothstep(1., .35, v.y); gl_FragColor = vec4(vec3(1., .93, .82) * mix(1.1, .55, uGece) * uAc, a * .3); }" })); buhar.position.set(.35, MY + .165, .15); scene.add(buhar);
}

// ---------- kamera ----------
let dar = false, panHedef = -.05, aktif = -1, acikDetay = -1, giris = null, W = 1, H = 1, kaliteN = 2, hazir = false;
const AN = ["px", "py", "pz", "lx", "ly", "lz", "fov", "kay", "kayY", "bul", "yak"], kam = { ...GENIS, kay: 0, kayY: 0, bul: 0, yak: 0 }, hedef = { ...KOLTUK, kay: 0, kayY: 0, bul: 0, yak: 0 }, hiz = Object.fromEntries(AN.map((a) => [a, 0])), fare = { x: 0, y: 0, sx: 0, sy: 0, var: false };
function hedefKur() {
  if (aktif >= 0 && raf[aktif]) {
    const r = raf[aktif], c = r.ev, d = acikDetay >= 0, ol = kis(Math.max(r.w / .2, r.h / .125), .82, 1.25) * (dar ? 1.45 : 1) * (d && !dar ? .68 : 1);
    Object.assign(hedef, { px: c.x, py: MY + .06 + .37 * ol + (d ? .08 : 0), pz: c.z + .06 + .46 * ol, lx: c.x, ly: MY + .05 + (d ? .085 : 0), lz: c.z + .01, fov: 42, kay: dar ? 0 : d ? Math.min(290, W * .21) : 175, kayY: dar ? (d ? H * .27 : H * .16) : 0, bul: d ? .8 : 1, yak: kis((c.x + .1) / .65, 0, 1) }); // yak: lambaya yakınlık; gece göz gibi kısılır
  } else {
    const o = W / H; Object.assign(hedef, KOLTUK, { kay: 0, kayY: 0, bul: 0, yak: 0 });
    if (dar) Object.assign(hedef, { fov: 56, px: panHedef + .1, lx: panHedef, pz: 2.3, ly: 1.08, py: 1.3 }); else if (o < 1.68) { const k = 1.68 / o; hedef.pz = .2 + 2.05 * k; hedef.py += (k - 1) * .25; }
  }
}
function boyut() {
  W = innerWidth; H = innerHeight; dar = W / H < 1; const dpr = kaliteN === 2 ? Math.min(devicePixelRatio, 1.5) : kaliteN === 1 ? Math.min(devicePixelRatio, dokunmatik ? 1.6 : 1) : dokunmatik ? 1 : .75;
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); isleme.boyut(W, H, dpr, kaliteN); camera.aspect = W / H; if (toz) toz.material.uniforms.dpr.value = dpr; hedefKur(); if (!giris) AN.forEach((a) => { kam[a] = hedef[a]; hiz[a] = 0; }); kirli = true;
}
const wide = () => { const o = W / H, g = { ...GENIS }; if (o < 1.3) { g.fov = 58; g.pz = dar ? 4.9 : 4.6; } return g; };
function kamYaz() {
  const s = reduce || dar ? 0 : 1 - kam.bul * .72, x = fare.sx * .055 * s, y = fare.sy * .03 * s; camera.position.set(kam.px + x, kam.py + y, kam.pz); camera.lookAt(kam.lx + x * .25, kam.ly, kam.lz); camera.fov = kam.fov;
  if (Math.abs(kam.kay) + Math.abs(kam.kayY) > .5) camera.setViewOffset(W, H, kam.kay, kam.kayY, W, H); else if (camera.view && camera.view.enabled) camera.clearViewOffset(); camera.updateProjectionMatrix();
}

// ---------- etkileşim ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), kart = $("[data-card]"), ipucu = $("[data-hint]"), panel = $("[data-detay]"), lambaDugme = $("[data-isik]"), lambaKure = [new THREE.Sphere(V(.89, 1.46, .27), .13), new THREE.Sphere(V(1.12, 1.33, .19), .1), new THREE.Sphere(V(1.28, 1.05, .12), .12)];
$("[data-ipucu]").textContent = dokunmatik ? "Masadaki her devre kartı bir projem. Sağa sola kaydır, birine dokun." : "Masadaki her devre kartı bir projem, üstüne gel. Lambaya da basabilirsin.";
function vur(e) {
  const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); let en = 1e9, i = -1; const q = V();
  // sınır kutusuyla seçim: 200 bin üçgene ışın atmaktan hızlı, kart kenarında titreme yapmaz
  raf.forEach((k, n) => { const t = new THREE.Matrix4().copy(k.g.matrixWorld).invert(), y = ray.ray.clone().applyMatrix4(t), b = new THREE.Box3(V(-k.w / 2, -k.h / 2 - .03, -.004), V(k.w / 2, k.h / 2, .02)), h = y.intersectBox(b, q); if (h) { const d = h.applyMatrix4(k.g.matrixWorld).distanceTo(ray.ray.origin); if (d < en) { en = d; i = n; } } });
  return i;
}
const lambaMi = () => aktif < 0 && lambaKure.some((k) => ray.ray.intersectsSphere(k));
function isikDegis() { geceHedef = geceHedef ? 0 : 1; lambaDugme.textContent = geceHedef ? "Gündüz" : "Gece"; lambaDugme.setAttribute("aria-pressed", String(!!geceHedef)); if (reduce) { U.uGece.value = geceHedef; isikKoy(); } kirli = true; }
lambaDugme.textContent = geceHedef ? "Gündüz" : "Gece"; lambaDugme.setAttribute("aria-pressed", String(!!geceHedef)); lambaDugme.addEventListener("click", isikDegis);
let ekranT0 = 0;
function ac(i) {
  if (i === aktif) return; aktif = i; ekranT0 = U.uZaman.value; hedefKur(); if (hazir) isikKoy(); kirli = true;
  if (i < 0) { kart.classList.remove("on"); ipucu.classList.remove("gizli"); canvas.style.cursor = ""; return; }
  const p = P[i], dl = $("[data-d]", kart); $("[data-k]", kart).textContent = "ALSUPAI · KART " + String(i + 1).padStart(2, "0"); $("[data-t]", kart).textContent = p.title; $("[data-s]", kart).textContent = p.spoiler; dl.textContent = "";
  [["Tür", p.year], ["Teknik", p.tags.slice(0, 3).join(", ")], ["Not", p.meta], ["Kart", KARTNOT(p)]].forEach((s) => { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = s[0]; dd.textContent = s[1]; dl.append(dt, dd); });
  $("[data-a]", kart).href = "#" + p.id; kart.classList.add("on"); ipucu.classList.add("gizli"); canvas.style.cursor = "pointer";
}
const KARTNOT = (p) => p.id === "nilm" || p.id === "aviyonik" ? "Kendi KiCad tasarımım" : "Temsili çizim, üretilmedi";
let kapat = 0; const kapatPlanla = () => { clearTimeout(kapat); kapat = setTimeout(() => { if (acikDetay < 0) ac(-1); }, 280); }, kapatIptal = () => clearTimeout(kapat);
const sonFare = { x: -1, y: -1 }, oynadi = (e) => Math.abs(e.clientX - sonFare.x) + Math.abs(e.clientY - sonFare.y) > .5;
addEventListener("pointermove", (e) => { fare.x = e.clientX / innerWidth * 2 - 1; fare.y = 1 - e.clientY / innerHeight * 2; if (e.pointerType === "mouse") fare.var = true; }, { passive: true });
kart.addEventListener("pointerenter", kapatIptal); kart.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && oynadi(e) && vur(e) !== aktif) kapatPlanla(); }); $("[data-x]", kart).addEventListener("click", () => ac(-1));
// imleç karttan bilgi kutusuna giderken aradaki boşlukta kart kapanmasın: kart + kutu + geliş noktasını saran alan güvenlidir
const gelis = { x: 0, y: 0 };
function koridor(e) {
  const r = raf[aktif], k = kart.getBoundingClientRect(), x = [k.left, k.right, gelis.x], y = [k.top, k.bottom, gelis.y];
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = r.g.localToWorld(V(a * r.w / 2, b * r.h / 2, 0)).project(camera); x.push((p.x + 1) / 2 * W); y.push((1 - p.y) / 2 * H); }
  return e.clientX > Math.min(...x) - 16 && e.clientX < Math.max(...x) + 16 && e.clientY > Math.min(...y) - 16 && e.clientY < Math.max(...y) + 16;
}
let surukle = null;
canvas.addEventListener("pointermove", (e) => {
  if (surukle) { const dx = e.clientX - surukle.x, dy = e.clientY - surukle.y; if (Math.abs(dx) + Math.abs(dy) > 6) surukle.oynadi = true; if (acikDetay >= 0) { const r = raf[acikDetay]; r.ty = surukle.ty + dx * .008; r.tx = kis(surukle.tx + dy * .006, -1.1, .9); kirli = true; return; } if (dar && aktif < 0) { panHedef = kis(surukle.pan - dx / innerWidth * 1.3, -.75, .8); hedefKur(); kirli = true; return; } }
  if (e.pointerType !== "mouse" || giris || acikDetay >= 0 || !hazir) return; if (!oynadi(e)) return; sonFare.x = e.clientX; sonFare.y = e.clientY;
  const i = vur(e); if (i >= 0) { kapatIptal(); if (i !== aktif) { gelis.x = e.clientX; gelis.y = e.clientY; ac(i); } } else if (aktif >= 0) { if (koridor(e)) kapatIptal(); else kapatPlanla(); } else canvas.style.cursor = lambaMi() ? "pointer" : "";
});
canvas.addEventListener("pointerdown", (e) => { if (giris) { girisBitir(); return; } const r = raf[Math.max(0, acikDetay)]; surukle = { x: e.clientX, y: e.clientY, pan: panHedef, tx: r ? r.tx : 0, ty: r ? r.ty : 0, oynadi: false }; if (acikDetay >= 0) canvas.setPointerCapture(e.pointerId); });
addEventListener("pointercancel", () => { surukle = null; });
canvas.addEventListener("pointerup", (e) => {
  const s = surukle; surukle = null; if (!s || s.oynadi || !hazir) return; if (acikDetay >= 0) { if (!dar) detayKapat(); return; }
  const i = vur(e); if (i < 0 && lambaMi()) { isikDegis(); return; } if (e.pointerType !== "mouse") { ac(i); return; } if (i >= 0) detayAc(i);
});
canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && aktif >= 0 && !kart.matches(":hover")) kapatPlanla(); });
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || !hazir) return; if (giris) girisBitir(); const ok = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (acikDetay >= 0) { if (e.key === "Escape") detayKapat(); else if (ok) detayAc((acikDetay + ok + N) % N, true); return; }
  if (e.key === "Escape") ac(-1); else if (ok) ac(aktif < 0 ? (ok > 0 ? 0 : N - 1) : (aktif + ok + N) % N); else if (e.key === "Enter" && aktif >= 0 && (document.activeElement === document.body)) detayAc(aktif);
});

// ---------- proje ayrıntısı ----------
let bizAcdik = false, patHedef = 0, panelG = null, panelT0 = 0; const pf = { x: 0, y: 0, var: false };
const el = (etiket, sinif, metin) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; }, bolum = (b, ic) => { const s = el("section"); s.append(el("h3", null, b), ic); return s; }, liste2 = (d) => { const u = el("ul"); d.forEach((x) => u.append(el("li", null, x))); return u; };
function detayDoldur(i) {
  const p = P[i], d = DETAY[i], govde = $("[data-govde]", panel); $("[data-dk]", panel).textContent = "KART " + String(i + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0") + " · " + p.meta; $("[data-dt]", panel).textContent = p.title; $("[data-dd]", panel).textContent = d.desc;
  const gh = $("[data-dl]", panel); gh.hidden = !d.link; if (d.link) gh.href = d.link; govde.textContent = "";
  const gc = el("canvas"); gc.width = 1184; gc.height = 1120; gc.setAttribute("role", "img"); gc.setAttribute("aria-label", p.title + " canlı gösterimi"); const gk = el("figure", "gosterim"); gk.append(gc, el("figcaption", null, "Canlı gösterim, örnek veriyle çizilir.")); govde.append(gk); panelG = gc.getContext("2d"); panelT0 = U.uZaman.value; gosterimCiz(panelG, i, reduce ? 6 : 0, pf);
  gc.addEventListener("pointermove", (e) => { const r = gc.getBoundingClientRect(); pf.x = (e.clientX - r.left) / r.width * 2 - 1; pf.y = 1 - (e.clientY - r.top) / r.height * 2; pf.var = true; }); gc.addEventListener("pointerleave", () => { pf.var = false; });
  if (d.stats.length) { const o = el("div", "sayilar"); d.stats.forEach((x) => { const k = el("div"); k.append(el("b", null, x[0]), el("span", null, x[1])); o.append(k); }); govde.append(o); }
  if (d.did.length) govde.append(bolum("Ne yaptım", liste2(d.did)));
  if (d.specs.length) { const dl = el("dl"); d.specs.concat([["Masadaki kart", KARTNOT(p)]]).forEach((x) => dl.append(el("dt", null, x[0]), el("dd", null, x[1]))); govde.append(bolum("Teknik", dl)); }
  if (d.gallery.length) { const g = el("div", "galeri"); d.gallery.forEach((x) => { const src = "../img/proje/" + p.id + "/" + x[0], a = el("a"); a.href = src; a.target = "_blank"; a.rel = "noopener"; const im = el("img"); im.src = src; im.alt = x[1]; im.loading = "lazy"; const fc = el("figure"); fc.append(im, el("figcaption", null, x[1])); a.append(fc); g.append(a); }); govde.append(bolum("Fotoğraflar ve şemalar", g)); }
  if (d.lessons.length) govde.append(bolum("Zor kısımlar ve dersler", liste2(d.lessons)));
  $("[data-onceki]", panel).textContent = "← " + P[(i + N - 1) % N].short; $("[data-sonraki]", panel).textContent = P[(i + 1) % N].short + " →"; document.title = p.title + " | alsupai";
}
function detayGoster(i) {
  if (giris) girisBitir(); acikDetay = i; patHedef = 0; detayDoldur(i); if (aktif === i) hedefKur(); else ac(i); hedefKur(); raf.forEach((r) => { r.tx = r.ty = 0; }); kart.classList.remove("on"); document.body.classList.add("detayda");
  panel.hidden = false; requestAnimationFrame(() => panel.classList.add("on")); panel.scrollTop = 0; $("[data-kapat]", panel).focus({ preventScroll: true }); canvas.style.cursor = "grab"; kirli = true;
}
panel.addEventListener("scroll", () => { patHedef = kis(panel.scrollTop / Math.max(1, Math.min(900, panel.scrollHeight - panel.clientHeight)), 0, 1); kirli = true; }, { passive: true });
function detayAc(i, yerine) { if (yerine && acikDetay >= 0) history.replaceState(null, "", "#" + P[i].id); else { history.pushState(null, "", "#" + P[i].id); bizAcdik = true; } detayGoster(i); }
function detayGizle() { if (acikDetay < 0) return; raf.forEach((r) => { r.tx = r.ty = 0; }); acikDetay = -1; patHedef = 0; document.body.classList.remove("detayda"); panel.classList.remove("on"); document.title = "alsupai — Samet Can Oruç"; setTimeout(() => { if (acikDetay < 0) panel.hidden = true; }, 450); ac(-1); }
function detayKapat() { if (bizAcdik) { bizAcdik = false; history.back(); } else { history.replaceState(null, "", location.pathname + location.search); detayGizle(); } }
function yol() { const i = P.findIndex((p) => "#" + p.id === location.hash); if (i >= 0) detayGoster(i); else { bizAcdik = false; detayGizle(); } }
addEventListener("popstate", () => hazir && yol()); addEventListener("hashchange", () => hazir && yol());
$("[data-kapat]", panel).addEventListener("click", detayKapat); $("[data-onceki]", panel).addEventListener("click", () => detayAc((acikDetay + N - 1) % N, true)); $("[data-sonraki]", panel).addEventListener("click", () => detayAc((acikDetay + 1) % N, true)); $("[data-a]", kart).addEventListener("click", (e) => { e.preventDefault(); if (aktif >= 0) detayAc(aktif); });
const liste = $("[data-liste]"); P.forEach((p, i) => { const a = el("a", null, p.title + ": " + p.spoiler); a.href = "#" + p.id; a.addEventListener("focus", () => { if (hazir && !giris && acikDetay < 0) ac(i); }); liste.append(a); });

const kn = V();
function kartYeri() { if (aktif < 0 || dar || acikDetay >= 0) return; const r = raf[aktif]; kn.set(r.w / 2 + .012, r.h / 2, 0); r.g.localToWorld(kn).project(camera); kart.style.left = Math.round(Math.min(W - 344, (kn.x + 1) / 2 * W + 18)) + "px"; kart.style.top = Math.round(kis((1 - kn.y) / 2 * H - 30, 76, H - 430)) + "px"; }

// ---------- açılış: karanlıkta yazı yazılır, ışık yanar, kamera koltuğa iner, kartlar dağıtılır ----------
const YOL = new THREE.CatmullRomCurve3([V(GENIS.px, GENIS.py, GENIS.pz), V(-.12, 1.86, 3.5), V(.18, 1.5, 2.75), V(KOLTUK.px, KOLTUK.py, KOLTUK.pz)], false, "centripetal");
function girisBitir() { if (!giris) return; giris = null; U.uAc.value = 1; U.uYaz.value = 1.1; raf.forEach((r) => { if (r.dagit <= 0) r.dagit = .01; }); document.body.classList.add("acildi"); isikKoy(); kirli = true; }
function girisAdim(t) {
  const y = kis((t - .75) / 1.2, 0, 1), l = kis((t - .25) / 1.2, 0, 1), k = kis((t - 2.1) / 2.7, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2; U.uYaz.value = ara(-.05, 1.1, yum(y));
  // gece ampul önce iki kez kırpışır; gündüz ışık yumuşak dolar
  let a = yum(l); if (geceHedef) a = l <= 0 ? 0 : l < .08 ? .55 : l < .16 ? .12 : l < .22 ? .75 : l < .3 ? .3 : ara(.6, 1, yum((l - .3) / .7)); U.uAc.value = .13 + .87 * a;
  const g = wide(), p = YOL.getPoint(e); ["lx", "ly", "lz", "fov"].forEach((n) => { kam[n] = ara(g[n], hedef[n], e); }); kam.px = p.x + (hedef.px - KOLTUK.px) * e; kam.py = p.y + (hedef.py - KOLTUK.py) * e; kam.pz = p.z + (g.pz - GENIS.pz) * (1 - e) + (hedef.pz - KOLTUK.pz) * e; kam.kay = kam.kayY = kam.bul = 0;
  if (t > 3.4) document.body.classList.add("acildi"); if (k >= 1) girisBitir(); return t;
}

// ---------- döngü ----------
let kirli = true, sonKare = 0, sonCizim = 0, yavas = 0, basla = 0, ekranSon = 0, oncekiAktif = -1, oncekiSurekli = false; const timer = new THREE.Timer(); timer.connect(document);
const olcum = SORGU.has("olc") ? document.body.appendChild(Object.assign(document.createElement("div"), { className: "olc" })) : null; let oS = 0, oT = 0, oMs = 0;
const glc = renderer.getContext(), dbg = glc.getExtension("WEBGL_debug_renderer_info"), GPU = dbg ? glc.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "?"; if (/SwiftShader|llvmpipe|Basic Render|Software/i.test(GPU)) kaliteN = 0; else if (dokunmatik) kaliteN = 1; if (SORGU.has("kalite")) kaliteN = kis(+SORGU.get("kalite"), 0, 2);
const yay = (o, a, h, w, dt) => { const f = 1 + 2 * dt * w, ww = w * w, d = 1 / (f + dt * dt * ww), x = (f * o[a] + dt * hiz[a] + dt * dt * ww * h) * d; hiz[a] = (hiz[a] + dt * ww * (h - o[a])) * d; o[a] = x; }; // kritik sönümlü yay
function kare(zaman) {
  if (zaman - sonKare < 14) return; const T0 = performance.now(); timer.update(); const dt = Math.min(timer.getDelta(), .05); let hareket = kirli; kirli = false;
  const yeniZ = U.uZaman.value + (reduce ? 0 : dt); U.uZaman.value = yeniZ;
  if (giris) { if (!basla) basla = zaman; girisAdim((zaman - basla) / 1000); isikKoy(); hareket = true; }
  else for (const a of AN) { if (Math.abs(hedef[a] - kam[a]) + Math.abs(hiz[a]) > (a.startsWith("kay") ? .3 : .0004)) { if (reduce) { kam[a] = hedef[a]; hiz[a] = 0; } else yay(kam, a, hedef[a], aktif >= 0 ? 5.6 : 4.4, dt); hareket = true; } }
  if (!giris && U.uGece.value !== geceHedef) { const y = geceHedef ? 1 : -1; U.uGece.value = kis(U.uGece.value + y * dt / 1.1, 0, 1); isikKoy(); hareket = true; }
  const fx = 1 - Math.pow(.02, dt); if (Math.abs(fare.x - fare.sx) + Math.abs(fare.y - fare.sy) > .002 && !dar && !reduce) { fare.sx += (fare.x - fare.sx) * fx; fare.sy += (fare.y - fare.sy) * fx; hareket = true; }
  let golge = false; raf.forEach((r, i) => {
    let d = false; if (r.dagit < 1 && (r.dagit > 0 || !giris || (zaman - basla) / 1000 > 3.0 + i * .15)) { r.dagit = Math.min(1, r.dagit + dt / .75); d = true; }
    const hk = i === aktif ? 1 : 0, ha = i === acikDetay ? 1 : 0;
    if (Math.abs(hk - r.kalk) + Math.abs(r.hiz) > .001) { if (reduce) { r.kalk = hk; r.hiz = 0; } else { r.hiz += ((hk - r.kalk) * 120 - r.hiz * 15) * dt; r.kalk += r.hiz * dt; } d = true; }
    if (Math.abs(ha - r.ay) > .001) { r.ay += (ha - r.ay) * (reduce ? 1 : 1 - Math.pow(.006, dt)); d = true; }
    if (!reduce && r.ay > .01) d = true; if (Math.abs(r.tx - r.sx) + Math.abs(r.ty - r.sy) > .001) { r.sx += (r.tx - r.sx) * fx * 1.4; r.sy += (r.ty - r.sy) * fx * 1.4; d = true; }
    const pt = ha ? patHedef : 0, u = r.u.uPatla; if (Math.abs(pt - u.value) > .001) { u.value += (pt - u.value) * (reduce ? 1 : 1 - Math.pow(.01, dt)); d = true; if (r.oled) { const o = r.oled, v = kartVeri[P[i].id].oled, q = kis(u.value * 1.6 - v[5] * .6, 0, 1); o.position.z = o.userData.z + yum(q) * v[6] * .062; } }
    const ak = hk ? 1 : 0; if (Math.abs(ak - r.u.uAkim.value) > .004) { r.u.uAkim.value += (ak - r.u.uAkim.value) * (1 - Math.pow(.05, dt)); hareket = true; } if (r.ledM) r.ledM.emissiveIntensity = r.u.uAkim.value * (3.2 + 2.2 * Math.sin(yeniZ * 5)) + .35;
    if (d) { kartKoy(r, i); hareket = golge = true; }
  });
  if (golge) { if (aktif >= 0) isikKoy(); renderer.shadowMap.needsUpdate = true; }
  const surekli = hareket; // yalnız ardışık hareket karelerinde hız ölçülür; boştaki seyrek çizim yavaşlık sayılmaz
  // canlı ekranlar: 30 kare/sn (düşük kalitede 12); hareket yoksa sahne de bu hızda çizilir
  const aralik = kaliteN === 2 ? 32 : kaliteN === 1 ? 50 : 160; if ((!reduce && zaman - ekranSon > aralik) || oncekiAktif !== aktif) { const degisti = oncekiAktif !== aktif; ekranSon = zaman; oncekiAktif = aktif; if (acikDetay >= 0 && panelG) { if (panel.scrollTop < 700) gosterimCiz(panelG, acikDetay, yeniZ - panelT0, pf); } else if (aktif < 0 || degisti) { ekranCiz(EK.g, aktif, aktif < 0 ? yeniZ - ekranT0 : 9, fare); EK.t.needsUpdate = true; } // kartta monitör kadraj dışı: proje dosyası bir kez çizilir, sonra donar
    if (aktif === 1 || !OL.hazir) { OL.hazir = 1; oledCiz(OL.g, 512, 256, yeniZ); OL.t.needsUpdate = true; } hareket = true; }
  if (!hareket) { oncekiSurekli = false; return; } sonKare = zaman;
  kamYaz(); buhar.lookAt(camera.position.x, buhar.position.y, camera.position.z); toz.visible = !reduce && kaliteN > 0; buhar.visible = !reduce; scene.updateMatrixWorld(); kartYeri();
  const o = aktif >= 0 ? raf[aktif].g.position : null; isleme.ciz(scene, { odak: o ? camera.position.distanceTo(o) : 1.9, bulanik: kam.bul * .95, gece: U.uGece.value, poz: ara(1.12, 1.42 - kam.yak * .62, U.uGece.value), zaman: reduce ? 0 : yeniZ });
  if (olcum) { oS++; oMs += performance.now() - T0; if (zaman - oT > 1000) { olcum.textContent = `${GPU} | ${Math.round(oS * 1000 / (zaman - oT))} kare/sn | işlemci ${(oMs / oS).toFixed(1)} ms | kalite ${kaliteN}`; oS = oMs = 0; oT = zaman; } }
  if (surekli && oncekiSurekli) yavas = zaman - sonCizim > 45 ? yavas + 1 : Math.max(0, yavas - .5); oncekiSurekli = surekli; sonCizim = zaman; if (yavas > 14 && kaliteN > 0 && !SORGU.has("kalite")) { yavas = 0; kaliteN--; boyut(); }
}

// hata olursa acilis.js yakalar ve düz listeyi açar
  const [oda, yazi] = await yukle(); odaKur(oda, yazi); raf = P.map(kartKur); havaKur(); raf.forEach(kartKoy);
  const dogrudan = P.some((p) => "#" + p.id === location.hash) || SORGU.has("koltuk"); if (!reduce && !dogrudan) giris = { t: 0 }; else { U.uAc.value = 1; U.uYaz.value = 1.1; raf.forEach((r) => { r.dagit = 1; }); document.body.classList.add("acildi"); }
  boyut(); addEventListener("resize", boyut); if (giris) Object.assign(kam, wide()); isikKoy(); raf.forEach(kartKoy); kamYaz(); ekranCiz(EK.g, -1, 0, fare); EK.t.needsUpdate = true;
  await renderer.compileAsync(scene, camera, scene).catch(() => {});
  // ısınma: dokular ve son işleme gölgelendiricileri perde kapalıyken yüklenir, açılış takılmaz
  scene.traverse((o) => { if (o.isMesh) Object.values(o.material).forEach((d) => { if (d && d.isTexture) renderer.initTexture(d); }); }); [...Object.values(ISIK.gunduz), ...Object.values(ISIK.gece), ...P.map((p) => kartVeri[p.id].akim)].forEach((d) => renderer.initTexture(d));
  { const v = raf.map((r) => r.g.visible); raf.forEach((r) => { r.g.visible = true; }); renderer.shadowMap.needsUpdate = true; for (let k = 0; k < 2; k++) { isleme.ciz(scene, { odak: 1, bulanik: 1, gece: U.uGece.value, poz: 1, zaman: 0 }); glc.finish(); await new Promise((r) => setTimeout(r, 30)); } raf.forEach((r, k) => { r.g.visible = v[k]; }); isleme.ciz(scene, { odak: 1.9, bulanik: 0, gece: U.uGece.value, poz: ara(1.12, 1.5, U.uGece.value), zaman: 0 }); }
  hazir = true; if (dogrudan && location.hash) yol(); renderer.setAnimationLoop(kare); requestAnimationFrame(() => requestAnimationFrame(() => yuk.classList.add("bitti")));
  if (SORGU.has("debug")) window.__s = { scene, renderer, camera, raf, kam, hedef, U, ac, detayAc, isikDegis, isleme, kare };
