{
const TL = {
  h1a:"Bago pumirma,", h1b:"mag-usap tayo",
  lead:"Piliin ang consulenza, ikuwento mo ang caso, at mag-book ng petsa at oras.",
  s1:"Ano ang kailangan mo?", smart:"Para sa urgent na tanong", smart1:"Video call na 60-90 minuti",
  rep:"Report na may riepilogo at piano d'azione", fatt:"Para malaman kung bagay sa'yo ang space",
  fatt1:"Analisi di normative e prassi burocratiche", boh:"Hindi ko pa alam", boh1:"Libreng 15 minutes na tawag para malaman kung paano kita matutulungan",
  tariffe:"Kasama na ang tasse. Hindi kasama ang sopralluogo at pratiche edilizie o burocratiche.",
  s2:"Ikuwento mo ang caso", spazio:"Anong space ang pinag-uusapan natin?", sp1:"Locale o negosyo", sp2:"Bahay", sp3:"Iba pa",
  fase:"Nasaan ka na sa proseso?", fa1:"Naghahanap pa", fa2:"May nakita na, hindi pa pumipirma", fa3:"Nakapirma na",
  luogo:"Saang Comune at zona?", luogoP:"Halimbawa: Milano, zona Loreto",
  racconto:"Ano ang tanong o duda mo?", raccontoP:"Ano ang gusto mong gawin at ano ang inaalala mo. Okay lang kahit hindi maayos ang pagkakasulat.",
  s3:"Paano kita mako-contact?", nome:"Pangalan at apelyido", telefono:"Telefono o WhatsApp", opt:"(opsyonal)",
  s4:"Kailan tayo magkikita?", n1:"Pagkatapos ng 18:00, may dagdag na 25% ang consulenza. Sa weekend at holiday sa Italia, 45%.",
  n2:"Wala ka pang babayaran ngayon. Makakatanggap ka ng email na may questionario: kapag nasagutan mo na, pipirmahan mo ang incarico at magbubukas ang page ng bayad.",
  n3:"Bago ang video call, kailangan ko ang questionario at mga documenti. Confirmed lang ang appointment kapag kumpleto na ang questionario, pirma at bayad.",
  n4:"Labinlimang minuto sa telepono, libre. Ako ang tatawag sa number na iiwan mo.",
  rate:"Makikita mo sa page ng bayad ang mga paraan ng pagbabayad na available para sa iyo.",
  leg:"Weekend at holiday, +45%", fuso:"Oras sa Italia.",
  priv:"Nabasa ko ang ", priv2:"informativa privacy", pol:"Tinatanggap ko ang ", pol2:"policy sa rinuncia at no show",
  ant:"Hinihiling ko na isagawa ang consulenza sa petsang pinili ko, at ipinapahayag ko na nauunawaan ko na kahit isagawa ito sa loob ng 14 na araw para sa recesso, hindi na maaaring umatras kapag naisagawa na ito.",
  recedi:"Rinuncia at recesso"
};
const MSG = {
  it: { scegli:"Scegli una risposta", luogo:"Scrivi almeno il Comune", racconto:"Raccontami qualcosa in più, bastano due righe", nome:"Scrivi il tuo nome", email:"Controlla l'email, sembra incompleta", telefono:"Per la telefonata mi serve il tuo numero", conferma:"Serve la tua conferma per procedere", slot:"Scegli giorno e ora",
    invio:"Invio in corso...", carico:"Cerco gli orari liberi...", vuoto:"Non ci sono orari liberi nelle prossime settimane. Scrivimi su Instagram, @anywhere.architecture.", noOrari:"Non riesco a leggere il calendario. Ricarica la pagina o scrivimi su Instagram, @anywhere.architecture.", ore:"Orari per ",
    err: { occupato:"Quell'orario è appena stato preso. Scegline un altro, i tuoi dati sono ancora qui.", aperte:"Hai già due prenotazioni da completare con questa email. Controlla la posta, anche nello spam.", altro:"L'invio non è riuscito. I tuoi dati sono ancora qui: riprova tra poco, oppure scrivimi su Instagram, @anywhere.architecture." },
    bott: { "SMART":() => "Prenota e vai alla firma", "FATTIBILITÀ":() => "Prenota l'appuntamento", "CALL 15 MIN":() => "Prenota la telefonata" },
    sotto: { "SMART":"Poi leggi e firmi l'incarico, tieni a portata di mano un documento di identità. Paghi solo dopo la firma.", "FATTIBILITÀ":"Prenotare ora non costa nulla.", "CALL 15 MIN":"La telefonata è gratuita e non ti impegna." },
    gratis:"Gratis",
    fatto: {
      paga:["Ci siamo quasi","Ho bloccato per te: ","Ora leggi e firma l'incarico, poi paghi. Il link è anche nella tua email.","Vai alla firma"],
      attesa:["Ci siamo quasi","Ho bloccato per te: ","Il pagamento si completa dal link che ti mando via email. Se non la vedi, controlla lo spam.",""],
      quest:["Manca un passo","Ho bloccato per te: ","Ti ho mandato un'email con il questionario. Compilalo per arrivare a firma e pagamento. Se non la vedi, controlla lo spam.",""],
      call:["Prenotata!","Ci sentiamo ","Ti ho mandato la conferma via email. Se non la vedi, controlla lo spam.",""],
      pagato:["Grazie!","Controllo il pagamento e ti mando la conferma via email, con il link alla video call.","Intanto, se puoi, aspetta a firmare.",""],
      demoPaga:"In questa anteprima il viaggio finisce qui: online si passa alla firma dell'incarico e poi al pagamento Stripe da ", demoQ:"In questa anteprima l'email non parte, ma puoi vedere il questionario.", vediQ:"Vedi il questionario" },
    giorni:["Lu","Ma","Me","Gi","Ve","Sa","Do"], loc:"it-IT",
    hint:["Ogni risposta accende un pezzo del disegno","Bene, si comincia","Il quartiere prende forma","Luce accesa al piano di sotto","Quasi arrivati","Tutto acceso, manca solo l'invio"] },
  tl: { scegli:"Pumili ng sagot", luogo:"Isulat kahit ang Comune lang", racconto:"Magkuwento ka pa ng kaunti, kahit dalawang linya", nome:"Isulat ang pangalan mo", email:"Paki-check ang email, parang kulang", telefono:"Kailangan ko ang number mo para matawagan ka", conferma:"Kailangan ang kumpirma mo para magpatuloy", slot:"Pumili ng araw at oras",
    invio:"Ipinapadala...", carico:"Hinahanap ang mga bakanteng oras...", vuoto:"Walang bakanteng oras sa mga susunod na linggo. Mag-message sa Instagram, @anywhere.architecture.", noOrari:"Hindi mabasa ang calendar. I-reload ang page o mag-message sa Instagram, @anywhere.architecture.", ore:"Mga oras sa ",
    err: { occupato:"May nakakuha na ng oras na iyon. Pumili ng iba, nandito pa ang mga sagot mo.", aperte:"May dalawang booking ka pang hindi tapos gamit ang email na ito. Paki-check ang email, pati ang spam.", altro:"Hindi naipadala. Nandito pa ang mga sagot mo: subukan ulit mamaya, o mag-message sa Instagram, @anywhere.architecture." },
    bott: { "SMART":() => "Mag-book at pumirma", "FATTIBILITÀ":() => "I-book ang appointment", "CALL 15 MIN":() => "I-book ang tawag" },
    sotto: { "SMART":"Pagkatapos, babasahin at pipirmahan mo ang incarico, ihanda ang documento di identità mo. Magbabayad ka lang pagkatapos pumirma.", "FATTIBILITÀ":"Walang bayad ang pag-book ngayon.", "CALL 15 MIN":"Libre ang tawag at walang obligasyon." },
    gratis:"Libre",
    fatto: {
      paga:["Malapit na","Naka-reserve na para sa iyo: ","Basahin at pirmahan ngayon ang incarico, saka magbayad. Nasa email mo rin ang link.","Pumunta sa pirma"],
      attesa:["Malapit na","Naka-reserve na para sa iyo: ","Magbabayad ka gamit ang link na ie-email ko. Kung hindi mo makita, paki-check ang spam.",""],
      quest:["Isang hakbang na lang","Naka-reserve na para sa iyo: ","Nag-email ako ng questionario. Sagutan ito para makarating sa pirma at bayad. Kung hindi mo makita, paki-check ang spam.",""],
      call:["Naka-book na!","Mag-usap tayo sa ","Nag-email ako ng confirmation. Kung hindi mo makita, paki-check ang spam.",""],
      pagato:["Salamat!","Iche-check ko ang bayad at ie-email ko ang confirmation na may link ng video call.","Habang naghihintay, huwag munang pumirma kung puwede.",""],
      demoPaga:"Sa preview na ito, hanggang dito lang: online, pipirma ka ng incarico at magbubukas ang Stripe page na ", demoQ:"Sa preview na ito walang ipapadalang email, pero puwede mong makita ang questionario.", vediQ:"Tingnan ang questionario" },
    giorni:["Lu","Ma","Mi","Hu","Bi","Sa","Li"], loc:"fil-PH",
    hint:["Bawat sagot ay nagbibigay-kulay sa drawing","Ayos, simula na","Nabubuo na ang lugar","May ilaw na sa ibaba","Malapit na","Kumpleto na, ipadala na lang"] }
};
const PREZZI = { "SMART":156, "FATTIBILITÀ":364, "CALL 15 MIN":0 };
const form = $("#form");
let lang = "it", sending = false, orari = {}, tipo = "", mese = "", giorno = "", slot = null, giro = 0;

const val = n => (form.elements[n].value || "").trim();
const all = n => $$(`[name=${n}]:checked`).map(i => i.value).join(", ");
const M = () => MSG[lang];
const data = s => { const [a, m, g] = s.split(/[-T]/).map(Number); return new Date(a, m - 1, g, 12); };
const scrivi = (s, o) => new Intl.DateTimeFormat(M().loc, o).format(data(s));
const esteso = s => scrivi(s, { weekday:"long", day:"numeric", month:"long" }) + (s[10] === "T" ? ", " + s.slice(11) : "");
const prezzo = () => PREZZI[tipo] * (100 + (slot ? slot[1] : 0)) / 100;
const primaMaiuscola = s => s[0].toUpperCase() + s.slice(1);

/* ---- Orari ---- */
function esempio(t) { // solo per l'anteprima: orari veri, disponibilità inventata
  const r = [], oggi = new Date(), due = n => String(n).padStart(2, "0"), mat = [540, 780], pom = [870, 1080], sera = [1110, 1230];
  const [dur, pausa, giorni] = { "SMART":[90, 30, 30], "FATTIBILITÀ":[45, 30, 30], "CALL 15 MIN":[15, 10, 10] }[t];
  for (let i = 2; i <= giorni; i++) {
    const d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + i), g = due(d.getMonth() + 1) + "-" + due(d.getDate()), w = d.getDay();
    const festa = ["01-01", "01-06", "04-25", "05-01", "06-02", "08-15", "10-04", "11-01", "12-08", "12-25", "12-26"].includes(g), f = festa || w % 6 === 0;
    if (t !== "SMART" && (festa || w === 0 || w === 6 && t === "FATTIBILITÀ")) continue;
    const fasce = w > 0 && w < 5 ? (t === "SMART" ? [mat, pom, sera] : [mat, pom]) : w === 6 && t === "SMART" ? [mat, pom] : [mat];
    let k = 0;
    for (const [da, al] of fasce) for (let m = da; m + dur <= al; m += dur + pausa)
      if ((i + k++) % 4) r.push([d.getFullYear() + "-" + g + "T" + due(m / 60 | 0) + ":" + due(m % 60), t !== "SMART" ? 0 : f ? 45 : m >= 1080 ? 25 : 0]);
  }
  return r;
}
async function carica() {
  const t = tipo, n = ++giro;
  if (!orari[t]) {
    $("#gg").replaceChildren(); $("#mese").textContent = ""; $("#ore-q").hidden = true;
    $("#stato").textContent = M().carico;
    try {
      const j = ENDPOINT ? await (await fetch(ENDPOINT + "?" + new URLSearchParams({ azione:"orari", tipo:t }))).json() : { ok:true, orari:esempio(t) };
      if (!j.ok) throw new Error(j.error);
      orari[t] = j.orari;
    } catch (x) {
      console.error(x);
      if (n === giro) $("#stato").textContent = M().noOrari;
      return;
    }
    if (n !== giro) return;
  }
  const o = orari[t];
  $("#stato").textContent = o.length ? "" : M().vuoto;
  mese = o.length ? o[0][0].slice(0, 7) : "";
  calendario();
}
function calendario() {
  const o = orari[tipo] || [], box = $("#gg");
  box.replaceChildren();
  $("#prima").hidden = $("#dopo").hidden = !mese;
  if (!mese) { $("#mese").textContent = ""; ore(); return; }
  const mesi = [...new Set(o.map(s => s[0].slice(0, 7)))], [a, m] = mese.split("-").map(Number);
  $("#mese").textContent = scrivi(mese + "-01", { month:"long", year:"numeric" });
  $("#prima").disabled = mese <= mesi[0]; $("#dopo").disabled = mese >= mesi[mesi.length - 1];
  M().giorni.forEach(g => box.append(Object.assign(document.createElement("span"), { textContent:g })));
  for (let i = 1; i <= new Date(a, m, 0).getDate(); i++) {
    const g = mese + "-" + String(i).padStart(2, "0"), l = o.filter(s => s[0].startsWith(g)), b = document.createElement("button");
    b.type = "button"; b.textContent = i; b.disabled = !l.length;
    b.setAttribute("aria-label", esteso(g) + (l.length && l[0][1] === 45 ? ", +45%" : ""));
    b.setAttribute("aria-pressed", g === giorno);
    if (l.length && l[0][1] === 45) b.className = "x";
    if (i === 1) b.style.gridColumnStart = (new Date(a, m - 1, 1).getDay() + 6) % 7 + 1;
    b.addEventListener("click", () => { giorno = g; slot = null; segna("slot", ""); $$("#gg button").forEach(x => x.setAttribute("aria-pressed", x === b)); ore(); paint(); });
    box.append(b);
  }
  ore();
}
function ore() {
  const l = (orari[tipo] || []).filter(s => giorno && s[0].startsWith(giorno));
  $("#ore-q").hidden = !l.length;
  if (l.length) $("#l-ore").textContent = M().ore + esteso(giorno);
  $("#ore").replaceChildren(...l.map(s => {
    const c = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
    c.className = "chip"; i.className = "r"; i.type = "radio"; i.name = "slot"; i.value = s[0]; i.checked = !!slot && slot[0] === s[0];
    t.textContent = s[0].slice(11); c.append(i, t);
    if (s[1]) c.append(Object.assign(document.createElement("small"), { textContent:"+" + s[1] + "%" }));
    i.addEventListener("change", () => { slot = s; });
    return c;
  }));
}
function cambiaMese(v) { const [a, m] = mese.split("-").map(Number), d = new Date(a, m - 1 + v, 1); mese = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); calendario(); }
$("#prima").addEventListener("click", () => cambiaMese(-1));
$("#dopo").addEventListener("click", () => cambiaMese(1));

function scelta() {
  const t = all("consulenza");
  if (t === tipo) return;
  tipo = t; slot = null; giorno = "";
  $("#cal").hidden = $("#consensi").hidden = !t;
  $("#fattura").hidden = t !== "SMART";
  $$("[data-solo]").forEach(e => e.hidden = e.dataset.solo !== t);
  $$("[data-paga]").forEach(e => e.hidden = t === "CALL 15 MIN");
  if (t) carica();
}

/* ---- Pagina ---- */
function paint() {
  const done = [!!tipo, val("luogo").length > 1 && !!all("spazio") && !!all("fase"), val("racconto").length > 9, !!slot, val("nome").length > 1 && /\S+@\S+\.\S+/.test(val("email"))];
  done.forEach((d, i) => $("#art").classList.toggle("on" + (i + 1), d));
  const h = M().hint[done.filter(Boolean).length];
  if ($("#hint").textContent !== h) $("#hint").textContent = h;
  $("#opt").hidden = tipo === "CALL 15 MIN";
  $("#somma").hidden = !slot;
  if (slot) {
    $("#s-quando").textContent = primaMaiuscola(esteso(slot[0]));
    const p = prezzo();
    $("#s-prezzo").textContent = p ? euro(p) : M().gratis;
    $("#s-iva").textContent = p ? dettaglio(p) : "";
  }
  $("#q-rate").hidden = !slot || tipo !== "SMART";
  if (!sending) $("#invia").textContent = M().bott[tipo || "FATTIBILITÀ"](euro(prezzo() || 0));
  $("#sotto").textContent = tipo ? M().sotto[tipo] : "";
}
function check() {
  const m = M(), bad = [], need = (n, ok, t) => { segna(n, ok ? "" : t); if (!ok) bad.push(n); };
  const call = tipo === "CALL 15 MIN";
  need("consulenza", tipo, m.scegli);
  need("spazio", all("spazio"), m.scegli);
  need("fase", all("fase"), m.scegli);
  need("luogo", val("luogo").length > 1, m.luogo);
  need("racconto", val("racconto").length > 9, m.racconto);
  need("nome", val("nome").length > 1, m.nome);
  need("email", /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(val("email")), m.email);
  if (call) need("telefono", val("telefono").replace(/\D/g, "").length > 7, m.telefono);
  else segna("telefono", "");
  if (tipo) {
    need("slot", slot, m.slot);
    if (tipo === "SMART") bad.push(...Fattura.controlla(lang));
    need("privacy", all("privacy"), m.conferma);
    if (!call) { need("policy", all("policy"), m.conferma); need("anticipo", all("anticipo"), m.conferma); }
  }
  return bad;
}
form.addEventListener("input", e => { if (e.target.name && e.target.name !== "sito") segna(e.target.name, ""); scelta(); Fattura.mostra(); paint(); });
form.addEventListener("change", paint);

function fine(k, q, link, extra) {
  const f = M().fatto[k];
  form.hidden = true;
  for (let i = 1; i < 6; i++) $("#art").classList.add("on" + i);
  $("#hint").textContent = "";
  $("#f1").textContent = f[0]; $("#f2").textContent = f[1] + (q ? esteso(q) + "." : ""); $("#f3").textContent = extra || f[2];
  $("#f4").hidden = !link;
  if (link) { $("#f-link").href = link; $("#f-link").textContent = f[3] || M().fatto.vediQ; }
  $("#fatto").hidden = false;
  $("#fatto").focus({ preventScroll:true });
  $("#fatto").scrollIntoView({ block:"center" });
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (sending) return;
  $("#errore").hidden = true;
  const bad = check();
  if (bad.length) {
    const f = bad[0] === "slot" ? $("#slot-q") : $(`[name=${bad[0]}]`);
    f.focus({ preventScroll:true });
    f.closest("label.card, .q").scrollIntoView({ block:"center" });
    return;
  }
  const d = { azione:"prenota", lingua:lang, provenienza:(params.get("da") || "").slice(0, 40), slot:slot[0] };
  for (const n of ["luogo", "racconto", "nome", "email", "telefono", "sito"]) d[n] = val(n);
  for (const n of ["consulenza", "spazio", "fase", "privacy", "policy", "anticipo"]) d[n] = all(n);
  if (tipo === "SMART") Object.assign(d, Fattura.dati());
  sending = true;
  const b = $("#invia"); b.disabled = true; b.textContent = M().invio;
  try {
    const j = await invia(d), f = M().fatto;
    if (tipo === "CALL 15 MIN") fine("call", d.slot);
    else if (tipo === "FATTIBILITÀ") j ? fine("quest", d.slot) : fine("quest", d.slot, "questionario.html" + (lang === "tl" ? "?lang=tl" : ""), f.demoQ);
    else if (!j) fine("attesa", d.slot, "", f.demoPaga + euro(prezzo()) + ".");
    else if (j.id) { const u = "incarico.html?id=" + encodeURIComponent(j.id) + (lang === "tl" ? "&lang=tl" : ""); fine("paga", d.slot, u); setTimeout(() => location.assign(u), 2500); }
    else fine("attesa", d.slot);
  } catch (x) {
    console.error(x);
    $("#errore").textContent = M().err[x.codice] || M().err.altro; $("#errore").hidden = false;
    if (x.codice === "occupato") { orari = {}; slot = null; giorno = ""; carica(); }
  }
  sending = false; b.disabled = false; paint();
});

$("#demo").hidden = !!ENDPOINT;
const pre = { smart:"SMART", fattibilita:"FATTIBILITÀ", call:"CALL 15 MIN" }[(params.get("consulenza") || "").toLowerCase()];
if (pre) $(`[value="${pre}"]`).checked = true;
lingue(Object.assign(TL, FATTURA_TL), l => { lang = l; $("#errore").hidden = true; scelta(); if (tipo && orari[tipo]) calendario(); paint(); });
if (params.get("pagato")) fine("pagato");
}
