// 32" ekranın canlı içeriği: solda proje dosyası, sağda o projenin çalışan küçük gösterimi.
// Gösterimler örnek veriyle çizilir; ekranda "örnek" yazar.
import { P } from "./projeler.js?v=e9d3d7f0";
export const EN = 1280, BOY = 720;
const R = { zemin: "#17150f", ust: "#211d15", cizgi: "#3a3325", soluk: "#8f8064", yazi: "#e6dcc6", altin: "#e0a53a", yesil: "#b5c47e", kiremit: "#c9743c", petrol: "#5fa3a0" };
const MONO = 'Consolas, "SF Mono", Menlo, monospace', X0 = 640, Y0 = 92, W = 592, H = 560;
const TAU = Math.PI * 2, kis = (v, a, b) => Math.min(b, Math.max(a, v));
const yaz = (g, m, x, y, r, b, hiza) => { g.font = (b || "500 20px") + " " + MONO; g.fillStyle = r || R.yazi; g.textAlign = hiza || "left"; g.fillText(m, x, y); };
const cizgi = (g, n, r, k) => { g.strokeStyle = r; g.lineWidth = k || 2; g.beginPath(); n.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
const nokta = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const kutu = (g, x, y, w, h, r, dolu) => { g.beginPath(); g.roundRect(x, y, w, h, 8); if (dolu) { g.fillStyle = r; g.fill(); } else { g.strokeStyle = r; g.lineWidth = 2; g.stroke(); } };

// TeleArm: ters kinematikli kol, fareyi izler (dijital ikizin 2B hâli)
const kol = { x: 150, y: 220 };
function telearm(g, t, f) {
  const tx = f.var ? f.x * 210 : Math.cos(t * .8) * 170, ty = f.var ? 170 + f.y * 130 : 190 + Math.sin(t * 1.25) * 90;
  kol.x += (tx - kol.x) * .12; kol.y += (ty - kol.y) * .12;
  const L1 = 170, L2 = 150, bx = X0 + W / 2, by = Y0 + H - 90, d = kis(Math.hypot(kol.x, kol.y), 40, L1 + L2 - 4), a = Math.atan2(kol.y, kol.x);
  const s = Math.acos(kis((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), yon = kol.x > 0 ? 1 : -1, a1 = a + s * yon;
  const ex = Math.cos(a1) * L1, ey = Math.sin(a1) * L1, ux = Math.cos(a) * d, uy = Math.sin(a) * d, p = [[bx, by], [bx + ex, by - ey], [bx + ux, by - uy]];
  g.setLineDash([4, 8]); g.strokeStyle = R.cizgi; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, L1 + L2, Math.PI, 0); g.stroke(); g.setLineDash([]);
  g.fillStyle = R.cizgi; g.fillRect(X0 + 40, by + 16, W - 80, 3); kutu(g, bx - 46, by - 8, 92, 26, R.soluk, true);
  g.lineCap = "round"; cizgi(g, p.slice(0, 2), R.altin, 22); cizgi(g, p.slice(1), R.kiremit, 16); cizgi(g, p, R.zemin, 3);
  const b = Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]), ac = 9 + Math.sin(t * 2.2) * 5;
  [-1, 1].forEach((k) => cizgi(g, [p[2], [p[2][0] + Math.cos(b) * 20 - Math.sin(b) * ac * k, p[2][1] + Math.sin(b) * 20 + Math.cos(b) * ac * k], [p[2][0] + Math.cos(b) * 42 - Math.sin(b) * ac * k, p[2][1] + Math.sin(b) * 42 + Math.cos(b) * ac * k]], R.yazi, 5));
  p.forEach((q, i) => nokta(g, q[0], q[1], i ? 9 : 13, R.yazi)); g.lineCap = "butt";
  const der = (v) => String(Math.round(((v * 180 / Math.PI) + 360) % 360)).padStart(3, " ") + "°";
  [["omuz", der(a1)], ["dirsek", der(Math.atan2(uy - ey, ux - ex) - a1)], ["taban", der(t * .3)]].forEach((k, i) => { yaz(g, k[0], X0 + 24 + i * 190, Y0 + 40, R.soluk); yaz(g, k[1], X0 + 110 + i * 190, Y0 + 40, R.yesil); });
  yaz(g, f.var ? "kaynak: fare (web)" : "kaynak: usta kol", X0 + 24, Y0 + H - 22, R.soluk, "500 18px");
}
// Spotify: 128x64 OLED görünümü, 1 bit dither kapak
let kapak = null;
export function oledCiz(g, w, h, t) { // aynı çizim hem monitörde hem kartın üstündeki gerçek OLED'de kullanılır
  if (!kapak) {
    kapak = document.createElement("canvas"); kapak.width = kapak.height = 44; const k = kapak.getContext("2d"), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) { const d = Math.hypot(x - 28, y - 16), v = d < 11 ? .95 : y > 26 + Math.sin(x * .3) * 4 ? .28 + (y - 26) * .02 : .5 - y * .012; if (v > (B[(y % 4) * 4 + x % 4] + .5) / 16) { k.fillStyle = "#dfeaf0"; k.fillRect(x, y, 1, 1); } }
  }
  const s = w / 128; g.save(); g.scale(s, h / 64); g.fillStyle = "#050607"; g.fillRect(0, 0, 128, 64); g.imageSmoothingEnabled = false; g.drawImage(kapak, 2, 2);
  g.fillStyle = "#dfeaf0"; g.textAlign = "left"; g.font = '700 9px ' + MONO; g.save(); g.beginPath(); g.rect(50, 0, 76, 30); g.clip(); g.fillText("Şimdi çalıyor", 50 - ((t * 9) % 60 > 40 ? 0 : 0), 11); g.font = '500 8px ' + MONO; g.fillText("sanatçı", 50, 23); g.restore();
  for (let i = 0; i < 15; i++) { const b = 2 + Math.abs(Math.sin(t * (2.1 + i * .37) + i * 1.7)) * 12; g.fillRect(50 + i * 5, 45 - b, 3, b); }
  const p = (t / 24) % 1; g.fillRect(2, 52, 124, 1); g.fillRect(2, 50, 124 * p, 5); g.font = "500 7px " + MONO; const sn = Math.floor(p * 204); g.fillText(Math.floor(sn / 60) + ":" + String(sn % 60).padStart(2, "0"), 2, 63); g.textAlign = "right"; g.fillText("3:24", 126, 63); g.restore();
}
function spotify(g, t) {
  kutu(g, X0 + 26, Y0 + 70, W - 52, 300, R.cizgi); g.save(); g.translate(X0 + 40, Y0 + 88); oledCiz(g, 512, 256, t); g.restore();
  const b = Math.floor(t * .7) % 3; ["önceki", "oynat", "sonraki"].forEach((m, i) => { const x = X0 + 110 + i * 186; kutu(g, x - 60, Y0 + 416, 120, 64, i === b && (t * .7) % 1 < .35 ? R.altin : R.cizgi, i === b && (t * .7) % 1 < .35); yaz(g, m, x, Y0 + 455, i === b && (t * .7) % 1 < .35 ? R.zemin : R.yazi, "600 20px", "center"); });
  yaz(g, "GPIO 5 · 6 · 4", X0 + 296, Y0 + 520, R.soluk, "500 18px", "center");
}
// Akıllı ev: MQTT düğümleri
const DUG = { esp: [120, 150, "ESP32"], cam: [120, 390, "ESP32-CAM"], mq: [320, 270, "MQTT"], fl: [500, 170, "Flask"], db: [500, 380, "SQLite"] }, YOLB = [["esp", "mq", "gaz/ldr"], ["cam", "mq", "kamera"], ["mq", "fl", "olay"], ["fl", "db", "kayıt"], ["mq", "esp", "röle"]];
function ev(g, t) {
  YOLB.forEach((y, i) => {
    const a = DUG[y[0]], b = DUG[y[1]], f = (t * .55 + i * .23) % 1, dx = b[0] - a[0], dy = b[1] - a[1], u = Math.hypot(dx, dy), nx = -dy / u * (i === 4 ? 12 : i ? 0 : -12), ny = dx / u * (i === 4 ? 12 : i ? 0 : -12);
    cizgi(g, [[X0 + a[0] + nx, Y0 + a[1] + ny], [X0 + b[0] + nx, Y0 + b[1] + ny]], R.cizgi, 3);
    const x = X0 + a[0] + dx * f + nx, yy = Y0 + a[1] + dy * f + ny; nokta(g, x, yy, 8, i === 4 ? R.kiremit : R.altin); yaz(g, y[2], x, yy - 16, R.soluk, "500 15px", "center");
  });
  Object.values(DUG).forEach((d) => { g.fillStyle = R.ust; g.beginPath(); g.roundRect(X0 + d[0] - 68, Y0 + d[1] - 30, 136, 60, 10); g.fill(); kutu(g, X0 + d[0] - 68, Y0 + d[1] - 30, 136, 60, R.petrol); yaz(g, d[2], X0 + d[0], Y0 + d[1] + 7, R.yazi, "600 20px", "center"); });
  ["pompa", "hava", "spot"].forEach((m, i) => { const ac = Math.sin(t * .6 + i * 2.1) > 0; nokta(g, X0 + 70 + i * 180, Y0 + 492, 10, ac ? R.altin : R.cizgi); yaz(g, m + (ac ? " açık" : " kapalı"), X0 + 90 + i * 180, Y0 + 499, ac ? R.yazi : R.soluk, "500 18px"); });
}
// Tab → Piyano: düşen notalar (elle yazılmış döngü)
const NOTA = [0, 4, 7, 11, 12, 11, 7, 4, 2, 5, 9, 12, 14, 12, 9, 5].map((n, i) => [n, i * .32]), SUR = NOTA.length * .32, BEY = [0, 2, 4, 5, 7, 9, 11];
function tab(g, t) {
  const n = 14, tw = (W - 20) / n, ky = Y0 + H - 130, yer = (s) => { const o = Math.floor(s / 12), k = s % 12, i = BEY.indexOf(k); return i >= 0 ? [X0 + 10 + (o * 7 + i) * tw, tw, 0] : [X0 + 10 + (o * 7 + BEY.filter((b) => b < k).length) * tw - tw * .3, tw * .6, 1]; }, bas = {};
  for (let i = 0; i <= n; i++) cizgi(g, [[X0 + 10 + i * tw, Y0 + 10], [X0 + 10 + i * tw, ky]], "#241f16", 1);
  g.save(); g.beginPath(); g.rect(X0, Y0 + 4, W, ky - Y0 - 4); g.clip();
  for (let d = -1; d < 2; d++) NOTA.forEach((k) => { const z = k[1] + d * SUR - (t % SUR), y = ky - z * 190, h = 52, p = yer(k[0]); if (y > Y0 - h && y - h < ky) { g.fillStyle = p[2] ? R.kiremit : R.altin; g.beginPath(); g.roundRect(p[0] + 3, y - h, p[1] - 6, h, 6); g.fill(); } if (z <= 0 && z > -.27) bas[k[0]] = 1; }); g.restore();
  for (let s = 0; s < 24; s++) { const p = yer(s); if (!p[2]) { g.fillStyle = bas[s] ? R.altin : "#efe7d6"; g.fillRect(p[0] + 1, ky, p[1] - 2, 112); } }
  for (let s = 0; s < 24; s++) { const p = yer(s); if (p[2]) { g.fillStyle = bas[s] ? R.kiremit : "#1d1913"; g.fillRect(p[0], ky, p[1], 68); } }
}
// NILM: canlı akım dalgası + P-Q düzleminde karar
const KUME = [[.22, .2, "lamba"], [.5, .68, "motor"], [.78, .28, "ısıtıcı"]];
function nilm(g, t) {
  const k = Math.floor(t / 3.2) % 4, c = KUME[k], y0 = Y0 + 110, n = [];
  for (let i = 0; i <= 140; i++) { const f = i / 140 * TAU * 3 + t * 5, A = [18, 40, 58, 30][k]; let v = Math.sin(f) * A; if (k === 0) v += Math.sin(f * 3) * 9; if (k === 1) v = Math.sin(f - .7) * A + Math.sin(f * 5) * 5; if (k === 3) v = Math.sin(f) * 24 + Math.sin(f * 3 + 1) * 16; n.push([X0 + 20 + i / 140 * (W - 40), y0 - v]); }
  cizgi(g, [[X0 + 20, y0], [X0 + W - 20, y0]], R.cizgi, 1); cizgi(g, n, R.altin, 3); yaz(g, "i(t)", X0 + 22, Y0 + 36, R.soluk, "500 18px");
  const px = X0 + 60, py = Y0 + 210, pw = W - 110, ph = 250; cizgi(g, [[px, py], [px, py + ph], [px + pw, py + ph]], R.soluk, 2); yaz(g, "ΔQ", px - 38, py + 14, R.soluk, "500 18px"); yaz(g, "ΔP", px + pw - 22, py + ph + 26, R.soluk, "500 18px");
  KUME.forEach((m, i) => { const x = px + m[0] * pw, y = py + ph - m[1] * ph; g.strokeStyle = i === k ? R.yesil : R.cizgi; g.lineWidth = i === k ? 4 : 2; g.beginPath(); g.ellipse(x, y, 54, 34, -.35, 0, TAU); g.stroke(); for (let j = 0; j < 14; j++) nokta(g, x + Math.sin(j * 12.9) * 32, y + Math.sin(j * 78.2) * 20, 3, i === k ? R.yesil : R.soluk); yaz(g, m[2], x, y + 56, i === k ? R.yesil : R.soluk, "500 17px", "center"); });
  const h = c || [.42, .32], q = Math.min(1, (t % 3.2) * 2), x = px + pw * .02 + (h[0] * pw - pw * .02) * q, y = py + ph - h[1] * ph * q; nokta(g, x, y, 9, c ? R.altin : R.kiremit);
  yaz(g, "karar: " + (q < 1 ? "ölçüyor" : c ? c[2] : "bilinmiyor"), X0 + 24, Y0 + H - 34, q < 1 ? R.soluk : c ? R.yesil : R.kiremit, "600 24px"); yaz(g, "simülasyon", X0 + W - 24, Y0 + H - 34, R.soluk, "500 18px", "right");
}
// Robot: çizgi izleyen, 5 sensör
function robot(g, t) {
  const c = (a) => [X0 + W / 2 + Math.cos(a) * (210 + 34 * Math.sin(a * 3)), Y0 + 235 + Math.sin(a) * (150 + 26 * Math.cos(a * 2))], n = []; for (let i = 0; i <= 120; i++) n.push(c(i / 120 * TAU));
  cizgi(g, n, "#efe7d6", 20); cizgi(g, n, "#17150f", 12);
  const a = t * .55, p = c(a), q = c(a + .02), y = Math.atan2(q[1] - p[1], q[0] - p[0]), sap = Math.sin(t * 5) * .16; g.save(); g.translate(p[0], p[1]); g.rotate(y + sap); g.fillStyle = R.kiremit; g.beginPath(); g.roundRect(-46, -28, 72, 56, 10); g.fill(); g.fillStyle = "#0e0c08"; g.fillRect(-36, -38, 30, 11); g.fillRect(-36, 27, 30, 11); g.fillStyle = R.altin; g.fillRect(26, -24, 9, 48); g.restore();
  for (let i = 0; i < 5; i++) { const v = Math.exp(-(((i - 2) - sap * 9) ** 2) / .9); kutu(g, X0 + 96 + i * 84, Y0 + H - 118, 64, 64, R.cizgi); g.fillStyle = v > .4 ? R.altin : R.ust; g.fillRect(X0 + 102 + i * 84, Y0 + H - 60 - 52 * v, 52, 52 * v); yaz(g, v > .4 ? "1" : "0", X0 + 128 + i * 84, Y0 + H - 24, v > .4 ? R.yazi : R.soluk, "600 20px", "center"); }
}
// Sofra: kişi sayısına göre ölçek -> sepet
const TARIF = [["domates", 150, "g"], ["biber", 60, "g"], ["yumurta", 1.5, "adet"], ["soğan", 40, "g"], ["zeytinyağı", 10, "ml"]];
function sofra(g, t) {
  const s = [2, 4, 6][Math.floor(t / 2.6) % 3], q = Math.min(1, (t % 2.6) * 2.4), e = 1 - (1 - q) ** 3, on = [6, 2, 4][Math.floor(t / 2.6) % 3], k = on + (s - on) * e; yaz(g, "menemen", X0 + 28, Y0 + 50, R.yazi, "700 34px");
  [2, 4, 6].forEach((n, i) => { const x = X0 + 330 + i * 86; kutu(g, x, Y0 + 14, 72, 50, n === s ? R.altin : R.cizgi, n === s); yaz(g, n + " kişi", x + 36, Y0 + 46, n === s ? R.zemin : R.soluk, "600 17px", "center"); });
  TARIF.forEach((m, i) => { const y = Y0 + 130 + i * 72, v = m[1] * k; yaz(g, m[0], X0 + 28, y, R.yazi, "500 22px"); g.fillStyle = R.ust; g.fillRect(X0 + 190, y - 18, 250, 20); g.fillStyle = i % 2 ? R.kiremit : R.altin; g.fillRect(X0 + 190, y - 18, 250 * Math.min(1, k / 6) * (1 - i * .13), 20); yaz(g, (m[2] === "adet" ? Math.ceil(v) : Math.round(v)) + " " + m[2], X0 + W - 28, y, R.yesil, "600 22px", "right"); });
  yaz(g, "→ sepete eklendi", X0 + 28, Y0 + H - 30, q === 1 ? R.yesil : R.ust, "600 22px");
}
// Aviyonik: benzetilmiş uçuş; iki basınç sensörü, ivme ve LoRa paketleri
const UC = 16, EV = [[1.5, "rampa"], [4, "motor yanıyor"], [9, "süzülme"], [15, "iniş"], [16, "yerde"]];
const gur = (i) => (Math.sin(i * 127.1) * 43758.5 % 1);
const irt = (t) => t < 1.5 ? 0 : t < 4 ? .333 * ((t - 1.5) / 2.5) ** 2 : t < 9 ? 1 - .02667 * (9 - t) ** 2 : t < 15 ? 1 - (t - 9) / 6 : 0;
const ivm = (t) => t < 1.5 ? .08 : t < 4 ? .82 + Math.sin(t * 40) * .06 : t < 9 ? -.24 + Math.sin(t * 13) * .02 : t < 15 ? .1 + Math.sin(t * 9) * .07 : .08;
function aviyonik(g, t) {
  const s = t % UC, e = EV.findIndex((x) => s < x[0]), gx = X0 + 62, gw = W - 92, gy = Y0 + 70, gh = 236, X = (z) => gx + z / UC * gw, Y = (v) => gy + gh - v * (gh - 16);
  yaz(g, EV[e][1], X0 + 24, Y0 + 40, R.altin, "600 24px"); yaz(g, "simülasyon", X0 + W - 24, Y0 + 40, R.soluk, "500 18px", "right");
  for (let i = 0; i < 4; i++) cizgi(g, [[gx, Y(i / 3)], [gx + gw, Y(i / 3)]], "#262116", 1); cizgi(g, [[gx, gy], [gx, gy + gh], [gx + gw, gy + gh]], R.soluk, 2); yaz(g, "h", X0 + 30, gy + 16, R.soluk, "500 18px"); yaz(g, "t", gx + gw - 8, gy + gh + 22, R.soluk, "500 18px");
  const tam = [], a = [], b = []; for (let i = 0; i <= 160; i++) { const z = i / 160 * UC; tam.push([X(z), Y(irt(z))]); if (z <= s) { a.push([X(z), Y(irt(z)) + gur(i) * 2.4]); b.push([X(z), Y(irt(z)) + 9 + gur(i + 300) * 2.4]); } }
  g.setLineDash([3, 8]); cizgi(g, tam, R.cizgi, 2); g.setLineDash([]); if (a.length > 1) { cizgi(g, b, R.petrol, 3); cizgi(g, a, R.altin, 3); }
  const y = Math.atan2(Y(irt(s + .1)) - Y(irt(s)), X(s + .1) - X(s)), inis = s > 9 && s < 15; g.save(); g.translate(X(s), Y(irt(s)) - 4); if (inis) { g.strokeStyle = R.yazi; g.lineWidth = 2; g.beginPath(); g.arc(0, -40, 20, Math.PI, 0); g.closePath(); g.moveTo(-20, -40); g.lineTo(0, -14); g.lineTo(20, -40); g.stroke(); } else g.rotate(s < 1.5 || s >= 15 ? 0 : y + Math.PI / 2);
  if (s > 1.5 && s < 4) { g.fillStyle = R.kiremit; g.beginPath(); g.moveTo(-5, 14); g.lineTo(0, 30 + Math.sin(t * 50) * 6); g.lineTo(5, 14); g.fill(); } g.fillStyle = R.yazi; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(8, -8, 6, 14); g.lineTo(-6, 14); g.quadraticCurveTo(-8, -8, 0, -20); g.fill(); g.restore();
  yaz(g, "MS5611", gx + 16, gy + 20, R.altin, "500 17px"); yaz(g, "BMP390L", gx + 96, gy + 20, R.petrol, "500 17px");
  const iy = Y0 + 392, n = []; for (let i = 0; i <= 150; i++) { const z = s - (150 - i) * .02; n.push([gx + i / 150 * gw, iy - (z < 0 ? .08 : ivm(z)) * 48]); } cizgi(g, [[gx, iy], [gx + gw, iy]], R.cizgi, 1); cizgi(g, n, R.yesil, 2.5); yaz(g, "a", X0 + 30, iy + 6, R.soluk, "500 18px"); yaz(g, "BMI088", gx + gw, iy + 34, R.yesil, "500 17px", "right");
  [["E22-400", .9, 0], ["E22-900", 1.4, .5]].forEach((k, i) => { const ly = Y0 + 462 + i * 48, x0 = X0 + 140, x1 = X0 + W - 110; yaz(g, k[0], X0 + 30, ly + 6, R.yazi, "500 19px"); cizgi(g, [[x0, ly], [x1, ly]], R.cizgi, 2); for (let q = 0; q < 3; q++) { const f = (t * k[1] * .4 + q / 3 + k[2]) % 1; g.fillStyle = i ? R.kiremit : R.altin; g.fillRect(x0 + f * (x1 - x0) - 9, ly - 6, 18, 12); } yaz(g, "yer", X0 + W - 28, ly + 6, R.soluk, "500 19px", "right"); });
}
// Boşta: 8 projenin listesi + osiloskop çizgisi
function bosta(g, t) {
  const n = [], cy = Y0 + 230; for (let i = 0; i <= 14; i++) cizgi(g, [[X0 + 20 + i * 39.4, Y0 + 50], [X0 + 20 + i * 39.4, Y0 + 410]], "#262116", 1); for (let i = 0; i <= 9; i++) cizgi(g, [[X0 + 20, Y0 + 50 + i * 40], [X0 + W - 20, Y0 + 50 + i * 40]], "#262116", 1);
  for (let i = 0; i <= 220; i++) { const u = i / 220, z = Math.sin(u * Math.PI) ** 2; n.push([X0 + 20 + u * (W - 40), cy - z * (Math.sin(u * 26 - t * 3.2) * 78 + Math.sin(u * 61 + t * 2.1) * 34 * Math.sin(t * .7))]); } cizgi(g, n, R.altin, 3);
  yaz(g, "CH1  1 V/böl", X0 + 24, Y0 + 446, R.altin, "500 18px"); yaz(g, "bir karta gel", X0 + 24, Y0 + 510, R.soluk, "500 20px");
}
// Boştayken ekran 8 projeyi sırayla oynatır; ilk 5 saniye osiloskop görünür
const TUR = 7, turda = (t) => t < 5 || reduce ? -1 : Math.floor((t - 5) / TUR) % P.length;
export function gosterimCiz(g, i, t, f) { // ayrıntı panelindeki tuval: 1184x1120
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.fillStyle = R.zemin; g.fillRect(0, 0, W * 2, H * 2); g.setTransform(2, 0, 0, 2, -X0 * 2, -Y0 * 2); g.save(); DEMO[P[i].id](g, t + 1, f); g.restore();
}
const DEMO = { telearm, spotify, ev, tab, nilm, robot, sofra, aviyonik };
function sar(g, m, en) { const s = [""]; m.split(" ").forEach((k) => { if (g.measureText(s[s.length - 1] + " " + k).width > en) s.push(k); else s[s.length - 1] += (s[s.length - 1] ? " " : "") + k; }); return s; }

// i: proje sırası (-1 boşta), t: saniye (seçimden beri), f: fare {x,y: -1..1, var}
export function ekranCiz(g, i, t, f) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textBaseline = "alphabetic"; g.fillStyle = R.zemin; g.fillRect(0, 0, EN, BOY); g.fillStyle = R.ust; g.fillRect(0, 0, EN, 48); g.fillRect(0, 48, 62, BOY); g.fillStyle = R.cizgi; g.fillRect(X0 - 22, 72, 2, BOY - 110);
  const p = P[i]; g.fillStyle = R.zemin; g.fillRect(62, 0, 330, 48); g.fillStyle = R.altin; g.fillRect(62, 0, 330, 3); yaz(g, p ? "projeler/" + p.id + ".md" : "masa.md", 84, 31, R.yazi, "500 19px"); yaz(g, p ? "canlı · örnek veri" : "alsupai", EN - 26, 31, R.soluk, "500 18px", "right");
  const s = []; g.font = "500 21px " + MONO;
  if (!p) { s.push([R.altin, "# alsupai / Samet Can Oruç"], [R.yazi, "Elektronik + yazılım."], null, [R.soluk, "// masadaki " + P.length + " kart = " + P.length + " projem"], null); P.forEach((q, k) => s.push([k === turda(t) ? R.altin : R.yesil, (k === turda(t) ? "> [" : "- [") + String(k + 1).padStart(2, "0") + "] " + q.title])); }
  else { s.push([R.altin, "# " + p.title]); sar(g, p.spoiler, 490).forEach((m) => s.push([R.yazi, m])); s.push(null, [R.soluk, "tür:    " + p.year], [R.soluk, "teknik:"]); p.tags.slice(0, 5).forEach((m) => s.push([R.yesil, "  - " + m])); s.push(null, [R.kiremit, "> tıkla: projeyi aç"]); }
  for (let k = 0; k < 18; k++) yaz(g, String(k + 1).padStart(2, " "), 20, 92 + k * 34, "#5e533e", "500 18px");
  let harf = reduce ? 1e9 : Math.floor(t * 95), son = [84, 92];
  s.forEach((m, k) => { if (!m || harf <= 0) return; const y = 92 + k * 34, z = m[1].slice(0, harf); harf -= m[1].length; yaz(g, z, 84, y, m[0], "500 21px"); son = [84 + g.measureText(z).width + 5, y]; });
  if (reduce || t % 1 < .55) { g.fillStyle = R.altin; g.fillRect(son[0], son[1] - 18, 11, 23); }
  g.save(); g.globalAlpha = reduce ? 1 : kis(t * 2.2 - .15, 0, 1); const u = p ? -1 : turda(t);
  if (u >= 0) { const s = (t - 5) % TUR; g.globalAlpha = kis(Math.min(s, TUR - s) * 2.5, 0, 1); g.translate(X0 * .2, Y0 * .2); g.scale(.8, .8); DEMO[P[u].id](g, s + 1, BOSF); } else (p ? DEMO[p.id] : bosta)(g, t + 1, f); g.restore();
}
const BOSF = { x: 0, y: 0, var: false };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
