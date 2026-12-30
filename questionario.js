{
const TL = {
 "costo": "Studio di fattibilità",
 "rate": "Makikita mo sa page ng bayad ang mga paraan ng pagbabayad na available para sa iyo.",
 "opt": "(opsyonal)",
 "recedi": "Rinuncia at recesso",
 "h1a": "Ikuwento mo ang",
 "h1b": "space",
 "lead": "Ito ang batayan ng analisi. Kung may hindi ka alam, isulat lang na hindi mo alam: impormasyon din iyon.",
 "s1": "Ang space",
 "s2": "Mga documenti",
 "s3": "Ang project mo",
 "nota": "Pagkatapos, babasahin at pipirmahan mo ang incarico: ihanda ang documento di identità mo. Magbabayad ka lang pagkatapos pumirma.",
 "docnota": "Kailangan ko ang mga ito bago ang video call: kung wala, hindi makakapagsimula ang studio. Pagkatapos ng call, puwede akong humingi ng iba pa.",
 "cartella1": "Puwede mo ring ipadala sa pag-reply sa email na natanggap mo.",
 "indirizzo": "Kumpletong address",
 "indirizzoP": "Via, numero civico, Comune",
 "uso": "Ano ang gusto mong gawin dito?",
 "usoP": "Halimbawa: bar na may kusina, bahay para sa apat",
 "attuale": "Ano ang nandito ngayon o dati?",
 "attualeP": "Halimbawa: tindahan ng damit, isang taon nang bakante",
 "mq": "Ilang metro quadro?",
 "piano": "Anong piano?",
 "pianoP": "Pati interrato o soppalco",
 "titolo": "Paano mo ito kukunin?",
 "titolo0": "Upa",
 "titolo1": "Bili",
 "titolo2": "Subentro",
 "titolo3": "Akin na",
 "documenti": "Anong mga documenti ang hawak mo na?",
 "documenti0": "Planimetria",
 "documenti1": "Visura catastale",
 "documenti2": "Kontrata o proposta",
 "documenti3": "Pratiche edilizie",
 "documenti4": "Annuncio",
 "documenti5": "Litrato",
 "documenti6": "Wala pa",
 "cartella": "Link ng folder na may mga documenti",
 "cartellaP": "Drive, Dropbox o WeTransfer",
 "lavori": "Anong mga trabaho ang naiisip mo?",
 "lavoriP": "Pader, banyo, kusina, vetrina, impianti, dehor",
 "scadenza": "Hanggang kailan ka puwedeng magdesisyon?",
 "scadenzaP": "Halimbawa: pirmahan sa 15 Pebrero",
 "domande": "Anong mga tanong ang gusto mong masagot?",
 "domandeP": "Ang tatlong pinakamahalaga, sunod-sunod"
};
const MSG = {
  it: { docs:"Scegli almeno una risposta", manca:"Questa risposta mi serve per l'analisi", invio:"Invio in corso...", b:() => "Invia e vai alla firma", fatto:"Ricevuto!", paga:"Ora leggi e firma l'incarico, poi paghi. Il link è anche nella tua email.", attesa:"Firma e pagamento si completano dal link che ti mando via email.", vai:"Vai alla firma", demo:"In questa anteprima il viaggio finisce qui: online si passa alla firma e poi al pagamento Stripe.",
    link:"Questo link non è più valido. Aprilo dall'ultima email che ti ho mandato, oppure scrivimi su Instagram, @anywhere.architecture.", altro:"L'invio non è riuscito. Le tue risposte sono ancora qui: riprova tra poco, oppure scrivimi su Instagram, @anywhere.architecture." },
  tl: { docs:"Pumili ng kahit isang sagot", manca:"Kailangan ko ang sagot na ito para sa analisi", invio:"Ipinapadala...", b:() => "Ipadala at pumirma", fatto:"Natanggap ko!", paga:"Basahin at pirmahan ngayon ang incarico, saka magbayad. Nasa email mo rin ang link.", attesa:"Pipirma at magbabayad ka gamit ang link na ie-email ko.", vai:"Pumunta sa pirma", demo:"Sa preview na ito, hanggang dito lang: online, pipirma ka at magbubukas ang Stripe page.",
    link:"Hindi na valid ang link na ito. Buksan mula sa huling email ko, o mag-message sa Instagram, @anywhere.architecture.", altro:"Hindi naipadala. Nandito pa ang mga sagot mo: subukan ulit mamaya, o mag-message sa Instagram, @anywhere.architecture." }
};
let lang = "it", sending = false;
const PREZZO = 364;
const form = $("#form"), id = params.get("id") || "";
function costo() {
  $("#s-prezzo").textContent = euro(PREZZO); $("#s-iva").textContent = dettaglio(PREZZO);
  if (!sending) $("#invia").textContent = MSG[lang].b(euro(PREZZO));
}
lingue(Object.assign(TL, FATTURA_TL), l => { lang = l; costo(); $("#errore").hidden = true; });
$("#demo").hidden = !!ENDPOINT;
form.addEventListener("input", e => { segna(e.target.name, ""); Fattura.mostra(); });
form.addEventListener("submit", async e => {
  e.preventDefault();
  if (sending) return;
  const m = MSG[lang], bad = ["indirizzo", "uso", "domande"].filter(n => { const k = form.elements[n].value.trim().length > 2; segna(n, k ? "" : m.manca); return !k; });
  const docs = $$("[name=documenti]:checked").length; segna("documenti", docs ? "" : m.docs); if (!docs) bad.push("documenti");
  bad.push(...Fattura.controlla(lang));
  $("#errore").hidden = true;
  if (bad.length) { const f = $(`[name=${bad[0]}]`); f.focus({ preventScroll:true }); f.closest(".q").scrollIntoView({ block:"center" }); return; }
  const d = { azione:"questionario", id };
  for (const [k, v] of new FormData(form)) d[k] = d[k] ? d[k] + ", " + v : v.trim();
  Object.assign(d, Fattura.dati());
  sending = true;
  const b = $("#invia"); b.disabled = true; b.textContent = m.invio;
  try {
    const j = await invia(d), ok = j && j.id, u = ok ? "incarico.html?id=" + encodeURIComponent(j.id) + (lang === "tl" ? "&lang=tl" : "") : "";
    form.hidden = true;
    $("#f1").textContent = m.fatto; $("#f2").textContent = !j ? m.demo : ok ? m.paga : m.attesa;
    if (ok) { $("#f-link").href = u; $("#f-link").textContent = m.vai; $("#f4").hidden = false; setTimeout(() => location.assign(u), 2500); }
    $("#fatto").hidden = false; $("#fatto").focus({ preventScroll:true }); $("#fatto").scrollIntoView({ block:"center" });
  } catch (x) {
    console.error(x);
    $("#errore").textContent = m[x.codice] || m.altro; $("#errore").hidden = false;
  }
  sending = false; b.disabled = false; costo();
});
}
