/* Incolla qui l'URL della Web App di Apps Script, quello che finisce con /exec (vedi README). Vuoto = anteprima. */
const ENDPOINT = "https://script.google.com/macros/s/AKfycbx1v3VRmYQXnQwG5SQnLsjNYqfKLQ-b8YqN3oLSmIeyQc7AR3SeFP-7PfOAUpKtwYO1/exec";

/* Strumenti comuni alle pagine */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const euro = n => "€ " + Number(n).toLocaleString("it-IT", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
async function invia(dati) {
  if (!ENDPOINT) return null;
  const j = await (await fetch(ENDPOINT, { method: "POST", body: new URLSearchParams(dati) })).json();
  if (!j.ok) throw Object.assign(new Error(j.error), { codice: j.error });
  return j;
}
function segna(n, m) {
  const e = $(`[data-e=${n}]`);
  if (e) { e.textContent = m || ""; e.hidden = !m; }
  $$(`[name=${n}]`).forEach(i => i.toggleAttribute("aria-invalid", !!m));
}
/* Lingua: i testi italiani stanno nell'HTML, quelli in taglish nel dizionario TL di ogni pagina */
function lingue(TL, dopo) {
  const IT = {};
  $$("[data-i]").forEach(e => IT[e.dataset.i] = e.textContent);
  $$("[data-p]").forEach(e => IT[e.dataset.p] = e.placeholder);
  const metti = l => {
    const d = l === "tl" ? TL : IT;
    document.documentElement.lang = l === "tl" ? "fil" : "it";
    $$("[data-i]").forEach(e => e.textContent = d[e.dataset.i] || IT[e.dataset.i]);
    $$("[data-p]").forEach(e => e.placeholder = d[e.dataset.p] || IT[e.dataset.p]);
    $$("[data-l]").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === l));
    $$("[data-e]").forEach(e => e.hidden = true);
    $$('a[href^="rinuncia.html"],a[href^="questionario.html"]').forEach(a => {
      const u = new URL(a.href); l === "tl" ? u.searchParams.set("lang", "tl") : u.searchParams.delete("lang"); a.href = u.href;
    });
    dopo(l);
  };
  $$("[data-l]").forEach(b => b.addEventListener("click", () => metti(b.dataset.l)));
  metti(params.get("lang") === "tl" ? "tl" : "it");
}
/* Imponibile e contributo cassa */
const cent = n => Math.round(n * 100) / 100, CASSA = 4;
const dettaglio = n => { const b = cent(n / (1 + CASSA / 100)); return euro(b) + " + " + CASSA + "% CNPAIA " + euro(cent(n - b)); };
