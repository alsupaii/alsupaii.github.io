// Sahneyi yükler. WebGL yoksa ya da bir dosya gelmezse ziyaretçi yükleme ekranında kalmaz: projeler düz sayfa olarak açılır.
import { P } from "./projeler.js?v=e9d3d7f0";
import { DETAY } from "./detay.js?v=e9d3d7f0";
const yuk = document.querySelector("[data-yuk]"); let listede = false;
function listeAc() {
  if (listede) return; listede = true; const el = (e, m, s) => { const x = document.createElement(e); if (m) x.textContent = m; if (s) x.className = s; return x; };
  const ana = el("main", "", "duz"); ana.append(el("h1", "Samet Can Oruç"), el("p", "Elektronik + yazılım. 3B masa açılamadı, projelerim burada."));
  P.forEach((p, i) => { const d = DETAY[i], b = el("section"); b.id = p.id; b.append(el("h2", p.title), el("small", p.meta), el("p", d.desc)); if (d.did.length) { const u = el("ul"); d.did.forEach((m) => u.append(el("li", m))); b.append(u); } if (d.link) { const a = el("a", "GitHub'da kodu aç"); a.href = d.link; b.append(a); } ana.append(b); });
  document.body.append(ana); document.body.classList.add("yedek", "acildi"); yuk.classList.add("bitti"); if (location.hash) { const h = document.getElementById(location.hash.slice(1)); if (h) h.scrollIntoView(); }
}
const sure = setTimeout(() => { const d = document.createElement("button"); d.type = "button"; d.textContent = "Beklemeden listeye geç"; d.addEventListener("click", listeAc); yuk.append(d); }, 12000);
import("./sahne.js?v=e9d3d7f0").then(() => clearTimeout(sure), (e) => { clearTimeout(sure); console.error(e); listeAc(); });
