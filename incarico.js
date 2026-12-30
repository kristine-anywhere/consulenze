{
const TL = {
  recedi:"Rinuncia at recesso", h1a:"Basahin at", h1b:"pirmahan", lead:"Nakasulat dito kung ano ang gagawin ko para sa iyo, magkano, at ano ang mangyayari kung magbago ang isip mo.",
  carico:"Inihahanda ang incarico...", s1:"1. Basahin", ital:"Nasa Italian ang text dahil ito ang kontrata, at nakalagay na ang datos mo. Kung may hindi malinaw, mag-message ka muna bago pumirma.",
  s2:"2. Documento di identità", perche:"Kailangan ko ito para ma-verify kung sino ang pumipirma. Pagkatapos ma-verify, buburahin ko ang kopya at itatago ko lang ang uri, numero at expiry.",
  doc:"Anong documento ang gagamitin mo?", doc1:"Carta d'identità", doc2:"Passport", doc3:"Patente", numero:"Numero", scadenza:"Expiry", file:"Litrato o PDF ng documento", file1:"Ang side na may litrato at numero. PDF hanggang 5 MB.",
  bdoc:"Ipadala ang mga code", s3:"3. Pirma", mail:"Nagpadala ako ng dalawang code sa", mail1:"Valid nang 30 minuto. Kung hindi mo makita, paki-check ang spam.", codice1:"Unang code, para pirmahan ang incarico", buno:"Pinipirmahan ko ang incarico",
  ancora:"Magpadala ng bagong mga code", s4:"4. Aprubahan ang articolo 5", cinque:"Tungkol ito sa rinuncia, sospensione at rimborsi. Hinihingi ng batas na aprubahan ito nang hiwalay, kaya basahin ulit.", codice2:"Ikalawang code, para aprubahan ang articolo 5",
  dopo:"Pagkatapos, magbubukas ang page ng bayad. Ie-email ko sa iyo ang pinirmahang incarico na PDF."
};
const MSG = {
  it: { doc:"Scegli una risposta", numero:"Scrivi il numero del documento", scadenza:"Controlla la data: il documento deve essere valido", file:"Aggiungi una foto o un PDF del documento", grande:"Il PDF supera 5 MB. Prova con una foto", foto:"Non riesco a leggere questa immagine. Prova con una foto JPG o un PDF", codice:"Il codice non corrisponde. Controlla l'email più recente", sei:"Il codice ha 6 cifre",
    invio:"Un momento...", b:p => "Approvo e pago " + p, fatto:"Firmato!", paga:"Ti porto alla pagina di pagamento. L'incarico e il link sono anche nella tua email.", attesa:"L'incarico è nella tua email. Il pagamento si completa dal link che ti mando.", gia:"L'incarico è già firmato. Manca solo il pagamento.", vai:"Vai al pagamento",
    scaduti:"I codici sono scaduti o c'è stato qualche errore di troppo. Fattene mandare di nuovi e riparti dal primo.", attendi:"Hai chiesto molti codici. Riprova tra un'ora.", cambiato:"Il testo è cambiato mentre firmavi. Ricarica la pagina e rileggilo.", dati:"Controlla i dati del documento qui sopra.",
    link:"Questo link non è più valido. Aprilo dall'ultima email che ti ho mandato, oppure scrivimi su Instagram, @anywhere.architecture.", altro:"Qualcosa non ha funzionato. Riprova tra poco, oppure scrivimi su Instagram, @anywhere.architecture.", demo:"In questa anteprima non c'è un incarico da firmare." },
  tl: { doc:"Pumili ng sagot", numero:"Isulat ang numero ng documento", scadenza:"Paki-check ang petsa: dapat valid pa ang documento", file:"Magdagdag ng litrato o PDF ng documento", grande:"Lampas 5 MB ang PDF. Subukan ang litrato", foto:"Hindi mabasa ang litrato. Subukan ang JPG o PDF", codice:"Hindi tugma ang code. Paki-check ang pinakabagong email", sei:"6 na numero ang code",
    invio:"Sandali lang...", b:p => "Aprubado, magbabayad ng " + p, fatto:"Napirmahan na!", paga:"Dadalhin kita sa page ng bayad. Nasa email mo rin ang incarico at ang link.", attesa:"Nasa email mo ang incarico. Magbabayad ka gamit ang link na ipapadala ko.", gia:"Napirmahan na ang incarico. Bayad na lang ang kulang.", vai:"Pumunta sa bayad",
    scaduti:"Expired na ang mga code o masyadong maraming mali. Humingi ng bago at magsimula ulit sa una.", attendi:"Marami ka nang hininging code. Subukan ulit pagkalipas ng isang oras.", cambiato:"Nagbago ang text habang pumipirma ka. I-reload ang page at basahin ulit.", dati:"Paki-check ang datos ng documento sa itaas.",
    link:"Hindi na valid ang link na ito. Buksan mula sa huling email ko, o mag-message sa Instagram, @anywhere.architecture.", altro:"May hindi gumana. Subukan ulit mamaya, o mag-message sa Instagram, @anywhere.architecture.", demo:"Walang incarico na pipirmahan sa preview na ito." }
};
const id = params.get("id") || "", BOT = { "b-doc":"bdoc", "b-uno":"buno" };
let lang = "it", occupato = false, importo = 0, allegato = null, blocco = "";
const M = () => MSG[lang], v = n => $("#" + n).value.trim();

function righe(dove, testo) { // solo textContent: nel testo ci sono dati scritti da chi prenota
  dove.replaceChildren();
  let tab = null;
  testo.forEach(r => {
    if (r[0] === "tr") {
      if (!tab) { tab = document.createElement("table"); tab.className = "scala"; dove.append(tab); }
      const tr = tab.insertRow(); tr.insertCell().textContent = r[1]; tr.insertCell().textContent = r[2];
      return;
    }
    tab = null;
    const e = document.createElement(r[0] === "h" ? "h3" : "p");
    if (r[0] === "li") e.className = "punto";
    e.textContent = r[1]; dove.append(e);
  });
}
function testi() {
  $("#b-due").textContent = M().b(euro(importo));
  if (blocco) $("#blocco").textContent = M()[blocco];
  $("#errore").hidden = true;
}
function ferma(k) { blocco = k; $("#carico").hidden = true; $("#passi").hidden = true; $("#blocco").textContent = M()[k] || M().altro; $("#blocco").hidden = false; }
function chiudi(paga, gia) {
  const m = M(), ok = /^https:\/\//.test(paga || "");
  $("#passi").hidden = $("#carico").hidden = true;
  $("#f1").textContent = m.fatto; $("#f2").textContent = gia ? m.gia : ok ? m.paga : m.attesa;
  if (ok) { $("#f-link").href = paga; $("#f-link").textContent = m.vai; $("#f4").hidden = false; if (!gia) setTimeout(() => location.assign(paga), 2500); }
  $("#fatto").hidden = false; $("#fatto").focus({ preventScroll:true }); $("#fatto").scrollIntoView({ block:"center" });
}
/** Riduce le foto prima di spedirle: 1800 pixel bastano per leggere il documento. */
async function leggiFile(f) {
  if (f.type === "application/pdf") {
    if (f.size > 5e6) throw new Error("grande");
    const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
    return { tipofile:"application/pdf", file:u.split(",")[1] };
  }
  const url = URL.createObjectURL(f), i = new Image();
  try { i.src = url; await i.decode(); } catch (x) { throw new Error("foto"); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, 1800 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
  c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
  return { tipofile:"image/jpeg", file:c.toDataURL("image/jpeg", .85).split(",")[1] };
}
async function manda(b, dati, dopo) {
  if (occupato) return;
  occupato = true; b.disabled = true; b.textContent = M().invio; $("#errore").hidden = true;
  try { dopo(await invia(Object.assign({ id }, dati))); }
  catch (x) {
    console.error(x);
    if (x.codice === "codice") { const n = dati.azione === "firma" ? "codice1" : "codice2"; segna(n, M().codice); $("#" + n).focus(); }
    else if (x.codice === "link") ferma("link");
    else {
      if (x.codice === "scaduti") { $("#f-uno").hidden = false; $("#f-due").hidden = true; $("#codice1").value = $("#codice2").value = ""; }
      $("#errore").textContent = M()[x.codice] || M().altro; $("#errore").hidden = false; $("#errore").scrollIntoView({ block:"center" });
    }
  }
  occupato = false; b.disabled = false;
  b.textContent = b.id === "b-due" ? M().b(euro(importo)) : (lang === "tl" ? TL : IT)[BOT[b.id] || b.id];
}
const IT = Object.fromEntries(["bdoc", "buno", "ancora"].map(k => [k, $(`[data-i=${k}]`).textContent]));
const mostra = (s, f) => { $(s).hidden = false; $(s).scrollIntoView({ block:"start" }); $(f).focus({ preventScroll:true }); };

$("#f-doc").addEventListener("submit", async e => {
  e.preventDefault();
  if (occupato) return;
  const m = M(), f = $("#file").files[0], oggi = new Date(), bad = [], due = n => String(n).padStart(2, "0");
  const serve = (n, ok, t) => { segna(n, ok ? "" : t); if (!ok) bad.push(n); };
  serve("doc", $("[name=doc]:checked"), m.doc);
  serve("numero", v("numero").length > 3, m.numero);
  serve("scadenza", v("scadenza") >= oggi.getFullYear() + "-" + due(oggi.getMonth() + 1) + "-" + due(oggi.getDate()), m.scadenza);
  serve("file", f, m.file);
  if (f && !bad.length) try { allegato = await leggiFile(f); } catch (x) { serve("file", false, m[x.message] || m.foto); }
  if (bad.length) { const c = $(`[name=${bad[0]}]`); c.focus({ preventScroll:true }); c.closest(".q").scrollIntoView({ block:"center" }); return; }
  manda($("#b-doc"), { azione:"codici" }, () => mostra("#f-uno", "#codice1"));
});
$("#ancora").addEventListener("click", e => manda(e.target, { azione:"codici" }, () => { $("#f-due").hidden = true; $("#codice1").value = $("#codice2").value = ""; $("#codice1").focus(); }));
const cifre = n => { const c = v(n).replace(/\D/g, ""), ok = c.length === 6; segna(n, ok ? "" : M().sei); if (!ok) $("#" + n).focus(); return ok && c; };
$("#f-uno").addEventListener("submit", e => {
  e.preventDefault();
  const codice = cifre("codice1");
  if (codice) manda($("#b-uno"), { azione:"firma", codice }, () => mostra("#f-due", "#codice2"));
});
$("#f-due").addEventListener("submit", e => {
  e.preventDefault();
  const codice = cifre("codice2");
  if (codice) manda($("#b-due"), Object.assign({ azione:"approva", codice, doc:$("[name=doc]:checked").value, numero:v("numero").toUpperCase(), scadenza:v("scadenza") }, allegato), j => chiudi(j.paga));
});
$("#passi").addEventListener("input", e => { if (e.target.name) segna(e.target.name, ""); });

lingue(TL, l => { lang = l; testi(); });
$("#demo").hidden = !!ENDPOINT;
(async () => {
  try {
    const j = await invia({ azione:"incarico", id });
    if (!j) return ferma("demo");
    if (j.firmato) return chiudi(j.paga, true);
    importo = j.importo;
    righe($("#testo"), j.testo);
    const da = j.testo.findIndex(r => r[0] === "h" && r[1].startsWith("5.")), a = j.testo.findIndex(r => r[0] === "h" && r[1].startsWith("6."));
    righe($("#art5"), j.testo.slice(da, a));
    $("#email").textContent = j.email;
    testi(); $("#carico").hidden = true; $("#passi").hidden = false;
  } catch (x) { console.error(x); ferma(x.codice === "link" ? "link" : "altro"); }
})();
}
