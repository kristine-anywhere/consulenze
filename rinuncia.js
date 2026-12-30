{
const TL = {
  recedi:"Rinuncia at recesso", h1a:"May pagbabago", h1b:"sa plano?", lead:"Mas maaga mong sabihin, mas malaki ang rimborso.",
  p1:"Magkano ang rimborso", r1:"Higit 72 oras bago ang appointment", r2:"Mula 72 hanggang 48 oras bago", r3:"Mula 48 hanggang 24 oras bago", r4:"Kulang 24 oras bago, o hindi ka dumating",
  p2:"Porsiyento ng binayaran mo, kasama ang extra. Ang oras ng pagpapadala ng rinuncia ang binibilang, oras sa Italia. Kung ako ang mag-cancel, ikaw ang pipili: bagong petsa o buong rimborso.",
  p3:"Para sa FATTIBILITÀ lang: kung hindi dumating ang mga documenti sa loob ng 10 working days mula sa paghingi, at wala kang ibinigay na tiyak na petsa, suspendido ang incarico. Kapag lampas 30 araw ang suspension, puwede kang umatras na may 40% rimborso, o magpatuloy na may dagdag na 30% sa bawat buwan ng paghihintay.",
  q1:"Kung bumili ka bilang privato", q2:"Binibigyan ka ng batas ng 14 na araw mula sa pagpirma ng incarico para umatras nang walang paliwanag. Kung aatras ka sa loob ng panahong iyon at hindi pa nagsisimula ang consulenza, ibabalik ko ang buong bayad, anuman ang porsiyento sa itaas.",
  q3:"Kung hiniling mong gawin ang consulenza sa loob ng 14 na araw at umatras ka nang nasimulan na, babayaran mo lang ang bahaging nagawa na. Kapag tapos na ang consulenza, hindi na puwedeng umatras.",
  m1:"Umatras sa contratto dito", m2:"Nasa mga email ko ang code at nagsisimula ito sa AA. Makakatanggap ka agad ng resibo na may petsa at oras.",
  nome:"Pangalan at apelyido", email:"Email ng booking", codice:"Code", invia:"Kumpirmahin ang recesso"
};
const MSG = {
  it: { nome:"Scrivi il tuo nome", email:"Controlla l'email, sembra incompleta", codice:"Scrivi il codice della prenotazione", invio:"Invio in corso...", fatto:"Ricevuto", ok:"Ho registrato il recesso e liberato l'orario. La ricevuta è nella tua email.", no:"Ho ricevuto la richiesta, ma codice ed email non corrispondono a una prenotazione. La controllo e ti scrivo.", demo:"In questa anteprima non viene inviato nulla.", altro:"L'invio non è riuscito. Riprova tra poco, oppure scrivi a hello@anywherearchitecture.com." },
  tl: { nome:"Isulat ang pangalan mo", email:"Paki-check ang email, parang kulang", codice:"Isulat ang code ng booking", invio:"Ipinapadala...", fatto:"Natanggap", ok:"Naitala ko ang recesso at nabakante na ang oras. Nasa email mo ang resibo.", no:"Natanggap ko ang request, pero hindi tugma ang code at email sa isang booking. Iche-check ko at mag-e-email ako.", demo:"Walang ipinapadala sa preview na ito.", altro:"Hindi naipadala. Subukan ulit mamaya, o sumulat sa hello@anywherearchitecture.com." }
};
let lang = "it", sending = false;
const form = $("#form");
lingue(TL, l => { lang = l; $("#errore").hidden = true; });
$("#demo").hidden = !!ENDPOINT;
form.addEventListener("input", e => segna(e.target.name, ""));
form.addEventListener("submit", async e => {
  e.preventDefault();
  if (sending) return;
  const m = MSG[lang], d = { azione:"rinuncia", lingua:lang };
  for (const n of ["nome", "email", "codice", "sito"]) d[n] = form.elements[n].value.trim();
  const ok = { nome:d.nome.length > 1, email:/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(d.email), codice:/^AA-\w{5}$/i.test(d.codice) };
  const bad = Object.keys(ok).filter(n => { segna(n, ok[n] ? "" : m[n]); return !ok[n]; });
  $("#errore").hidden = true;
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  sending = true;
  const b = $("#invia"), testo = b.textContent; b.disabled = true; b.textContent = m.invio;
  try {
    const j = await invia(d);
    form.hidden = true;
    $("#f1").textContent = m.fatto; $("#f2").textContent = !j ? m.demo : j.trovata ? m.ok : m.no;
    $("#fatto").hidden = false; $("#fatto").focus();
  } catch (x) { console.error(x); $("#errore").textContent = m.altro; $("#errore").hidden = false; }
  sending = false; b.disabled = false; b.textContent = testo;
});
}
