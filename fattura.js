/* Dati per la fattura: stessi campi nella prenotazione SMART e nel questionario */
const FATTURA_TL = {
  fs:"Para sa fattura", fchi:"Kanino nakapangalan ang fattura?", fchi1:"Sa akin, bilang privato", fchi2:"Sa negosyo o partita IVA",
  frag:"Ragione sociale", fragP:"Pangalan ng negosyo gaya ng nasa visura", fsdi:"Codice SDI o PEC", fvia:"Address ng residenza o sede", fviaP:"Via at numero civico", fprovP:"MI",
  fpaese:"Bansa"
};
const FATTURA_MSG = {
  it:{ fchi:"Scegli una risposta", fcf:"Controlla il codice fiscale, c'è qualcosa che non torna", frag:"Scrivi la ragione sociale", fpiva:"Controlla la partita IVA, sono 11 cifre", fsdi:"Il codice SDI ha 7 caratteri. In alternativa scrivi la PEC", fvia:"Scrivi via e numero civico", fcap:"Il CAP ha 5 cifre", fcomune:"Scrivi il Comune", fprov:"Due lettere, per esempio MI", fpaese:"Scrivi il Paese" },
  tl:{ fchi:"Pumili ng sagot", fcf:"Paki-check ang codice fiscale, parang may mali", frag:"Isulat ang ragione sociale", fpiva:"Paki-check ang partita IVA, 11 numero ito", fsdi:"May 7 characters ang codice SDI. Puwede ring PEC ang isulat", fvia:"Isulat ang via at numero civico", fcap:"5 numero ang CAP", fcomune:"Isulat ang Comune", fprov:"Dalawang letra, halimbawa MI", fpaese:"Isulat ang bansa" }
};
const Fattura = (() => {
  const campi = ["fcf", "frag", "fpiva", "fsdi", "fvia", "fcap", "fcomune", "fprov", "fpaese"];
  const v = n => $(`[name=${n}]`).value.trim(), chi = () => ($("[name=fchi]:checked") || {}).value || "";
  const stretto = n => v(n).replace(/[\s.\-]/g, "").toUpperCase();
  const italia = () => /^ital(ia|y)$/i.test(v("fpaese"));
  const undici = s => { // partita IVA e codici fiscali numerici
    if (!/^\d{11}$/.test(s) || /^0+$/.test(s)) return false;
    return [...s].reduce((t, c, i) => { const n = i % 2 ? c * 2 : +c; return t + (n > 9 ? n - 9 : n); }, 0) % 10 === 0;
  };
  const cf = s => {
    if (undici(s)) return true;
    if (!/^[A-Z]{6}[\dL-NP-V]{2}[A-EHLMPR-T][\dL-NP-V]{2}[A-Z][\dL-NP-V]{3}[A-Z]$/.test(s)) return false;
    const D = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
    const n = [...s].map(c => /\d/.test(c) ? +c : c.charCodeAt(0) - 65);
    return n.slice(0, 15).reduce((t, x, i) => t + (i % 2 ? x : D[x]), 0) % 26 === n[15];
  };
  const mostra = () => {
    $$("[data-f]").forEach(e => e.hidden = e.dataset.f !== chi());
    $("#fdati").hidden = !chi();
  };
  return {
    mostra,
    controlla(lang) { // restituisce i campi da correggere
      mostra();
      const it = italia(), ditta = chi() === "Attività", s = stretto("fsdi"), k = {
        fchi: !!chi(),
        fcf: !chi() || ditta || (it ? cf(stretto("fcf")) : true),
        frag: !ditta || v("frag").length > 1,
        fpiva: !ditta || (it ? undici(stretto("fpiva").replace(/^IT/, "")) : v("fpiva").length > 3),
        fsdi: !ditta || !v("fsdi") || /^[A-Z0-9]{7}$/.test(s) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("fsdi")),
        fvia: !chi() || v("fvia").length > 3,
        fcap: !chi() || !it || /^\d{5}$/.test(v("fcap")),
        fcomune: !chi() || v("fcomune").length > 1,
        fprov: !chi() || !it || /^[a-z]{2}$/i.test(v("fprov")),
        fpaese: !chi() || v("fpaese").length > 1
      };
      return Object.keys(k).filter(n => { segna(n, k[n] ? "" : FATTURA_MSG[lang][n]); return !k[n]; });
    },
    dati() {
      const ditta = chi() === "Attività", d = { fchi: chi() };
      campi.forEach(n => d[n] = v(n));
      d.fcf = ditta ? "" : stretto("fcf");
      d.fpiva = ditta ? stretto("fpiva").replace(/^IT(?=\d{11}$)/, "") : "";
      if (!ditta) d.frag = d.fsdi = "";
      else if (!d.fsdi.includes("@")) d.fsdi = stretto("fsdi");
      d.fprov = d.fprov.toUpperCase();
      return d;
    }
  };
})();
