/**
 * Prenotazione consulenze, Anywhere Architecture
 * Mostra gli orari liberi, blocca l'appuntamento nel calendario, salva tutto nel foglio e manda le email.
 * È indipendente dallo script delle email di outreach.
 *
 * Prima volta: aggiungi il servizio "Google Calendar API", esegui "prepara", autorizza,
 * poi distribuisci come app web (vedi README).
 */
const CONFIG = {
  SITO: 'https://kristine-anywhere.github.io/consulenze/', // con la barra finale
  AVVISA: '',                 // email che riceve gli avvisi; vuoto = l'account proprietario dello script
  RISPONDI_A: 'hello@anywherearchitecture.com',
  MAX_ALL_ORA: 40,            // oltre questo numero le richieste vengono rifiutate (protezione dallo spam)
  MAX_APERTE: 2,              // prenotazioni non ancora confermate per la stessa email
  IGNORA: [],                 // nomi dei calendari che NON devono bloccare gli orari
  // Pagina di pagamento per ogni importo (vuoto = il link lo mandi tu via email)
  PAGAMENTO: { '156.00': 'https://buy.stripe.com/fZu7sN4ZabUS8py8eScwg06', '195.00': 'https://buy.stripe.com/eVqdRbcrC0cadJS1Qucwg07',
    '226.20': 'https://buy.stripe.com/00wdRb1MYe3035eeDgcwg08', '364.00': 'https://buy.stripe.com/6oU00laju7EC49igLocwg09' }
};
// Fasce di apertura
const MATTINA = '09:00-13:00', POMERIGGIO = '14:30-18:00', SERA = '18:30-20:30';
// durata e pausa in minuti, preavviso in ore, giorni prenotabili in anticipo, fasce da domenica a sabato
const REGOLE = {
  'SMART': { prezzo: 156, durata: 90, pausa: 30, preavviso: 24, giorni: 30, extra: true, festivi: true,
    fasce: [[MATTINA], [MATTINA, POMERIGGIO, SERA], [MATTINA, POMERIGGIO, SERA], [MATTINA, POMERIGGIO, SERA], [MATTINA, POMERIGGIO, SERA], [MATTINA], [MATTINA, POMERIGGIO]] },
  'FATTIBILITÀ': { prezzo: 364, durata: 45, pausa: 30, preavviso: 24, giorni: 30, festivi: false,
    fasce: [[], [MATTINA, POMERIGGIO], [MATTINA, POMERIGGIO], [MATTINA, POMERIGGIO], [MATTINA, POMERIGGIO], [MATTINA], []] },
  'CALL 15 MIN': { prezzo: 0, durata: 15, pausa: 10, preavviso: 2, giorni: 10, festivi: false,
    fasce: [[], [MATTINA, POMERIGGIO], [MATTINA, POMERIGGIO], [MATTINA, POMERIGGIO], [MATTINA, POMERIGGIO], [MATTINA], [MATTINA]] }
};
// Un evento di tutto il giorno con una di queste parole nel titolo blocca la data, anche se è segnato "Disponibile"
const CHIUSURA = /\b(ferie|vacanz[ae]|malattia|malata|chius[oa]|chiusura)\b/i;
const CASSA = 4;
const EXTRA_SERA = 25, EXTRA_FESTIVO = 45, ORA_SERA = 18;
const FESTE = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '10-04', '11-01', '12-08', '12-25', '12-26'];

const FOGLIO = 'Prenotazioni', FOGLIO_Q = 'Questionari', FOGLIO_R = 'Rinunce', FOGLIO_F = 'Fatture';
const COLONNE = ['Data', 'Codice', 'Stato', 'Consulenza', 'Appuntamento', 'Importo', 'Extra %', 'Nome', 'Email', 'Telefono',
  'Contatto', 'Spazio', 'Fase', 'Luogo', 'Racconto', 'Lingua', 'Provenienza', 'Consensi', 'Questionario', 'Confermata il', 'Note', 'Evento', 'Chiave', 'Sollecito'];
const STATI = ['Attesa questionario', 'Da pagare', 'Pagata', 'Confermata', 'Conclusa', 'Scaduta', 'Disdetta'];
const LIMITI = { consulenza: 20, slot: 16, spazio: 40, fase: 60, luogo: 150, racconto: 3000, nome: 100, email: 150,
  telefono: 40, lingua: 2, provenienza: 40, privacy: 2, policy: 2, anticipo: 2 };
const DOMANDE = { indirizzo: 200, uso: 300, attuale: 300, mq: 60, piano: 60, titolo: 60, documenti: 300, cartella: 500,
  lavori: 2000, scadenza: 200, domande: 2000 };
const DOMANDE_TESTO = { indirizzo: 'Indirizzo', uso: 'Cosa vuole farci', attuale: 'Uso attuale', mq: 'Superficie', piano: 'Piano',
  titolo: 'Titolo', documenti: 'Documenti', cartella: 'Link ai documenti', lavori: 'Lavori previsti', scadenza: 'Scadenza', domande: 'Domande' };

const FATTURA = { fchi: 10, frag: 150, fcf: 16, fpiva: 20, fsdi: 100, fvia: 150, fcap: 12, fcomune: 100, fprov: 30, fpaese: 60 };
const COLONNE_F = ['Data', 'Codice', 'Consulenza', 'Importo', 'Imponibile', 'CNPAIA', 'Pagata il', 'Intestata a', 'Nome o ragione sociale',
  'Codice fiscale', 'Partita IVA', 'SDI o PEC', 'Indirizzo', 'CAP', 'Comune', 'Provincia', 'Paese', 'Email'];

/* ---------- Preparazione ---------- */

/** Crea il foglio Google e i controlli automatici. Si può rieseguire: non cancella nulla. */
function prepara() {
  if (new Date(2027, 0, 7, 12).getTime() !== Date.UTC(2027, 0, 7, 11)) {
    throw new Error('In Impostazioni progetto scegli il fuso orario di Roma, poi riesegui.');
  }
  const ss = file_();
  scheda_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('suModifica').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('promemoria').timeBased().everyHours(6).create();
  impegni_(new Date(), new Date(Date.now() + 86400000));
  MailApp.getRemainingDailyQuota();
  Logger.log('Pronto: ' + ss.getUrl());
}

function file_() {
  const prop = PropertiesService.getScriptProperties();
  const id = prop.getProperty('FOGLIO_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('Prenotazioni consulenze');
  prop.setProperty('FOGLIO_ID', ss.getId());
  return ss;
}

function nuova_(nome, colonne) {
  const ss = file_();
  let sh = ss.getSheetByName(nome);
  if (sh) return sh;
  sh = ss.insertSheet(nome);
  sh.getRange(1, 1, 1, colonne.length).setValues([colonne])
    .setBackground('#45496A').setFontColor('#FFFDF7').setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange(2, 1, sh.getMaxRows() - 1, 1).setNumberFormat('dd/mm/yyyy hh:mm');
  return sh;
}

function scheda_() {
  const esiste = file_().getSheetByName(FOGLIO);
  if (esiste) return esiste;
  const sh = nuova_(FOGLIO, COLONNE), righe = sh.getMaxRows() - 1;
  const c = n => sh.getRange(2, COLONNE.indexOf(n) + 1, righe, 1);
  c('Appuntamento').setNumberFormat('ddd dd/mm/yyyy hh:mm');
  c('Confermata il').setNumberFormat('dd/mm/yyyy hh:mm');
  c('Importo').setNumberFormat('0.00');
  c('Telefono').setNumberFormat('@');
  c('Racconto').setWrap(true);
  c('Stato').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATI, true).build());
  sh.setColumnWidth(COLONNE.indexOf('Racconto') + 1, 420);
  sh.hideColumns(COLONNE.indexOf('Evento') + 1, 3);
  return sh;
}

/* ---------- Orari ---------- */

function festivo_(d) {
  const g = d.getDay();
  if (g === 0 || g === 6) return true;
  const due = n => String(n).padStart(2, '0');
  if (FESTE.includes(due(d.getMonth() + 1) + '-' + due(d.getDate()))) return true;
  const p = pasquetta_(d.getFullYear()); // lunedì di Pasquetta
  return d.getMonth() === p.getMonth() && d.getDate() === p.getDate();
}

/** Restituisce il lunedì dell'Angelo dell'anno. */
function pasquetta_(a) {
  const c = a % 19, s = Math.floor(a / 100), r = a % 100, h = (19 * c + s - Math.floor(s / 4) - Math.floor((s - Math.floor((s + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (s % 4) + 2 * Math.floor(r / 4) - h - r % 4) % 7, m = Math.floor((c + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(a, Math.floor(n / 31) - 1, n % 31 + 2);
}

function testoSlot_(d) {
  const due = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()) + 'T' + due(d.getHours()) + ':' + due(d.getMinutes());
}

function extra_(regola, d) {
  if (!regola.extra) return 0;
  return festivo_(d) ? EXTRA_FESTIVO : d.getHours() >= ORA_SERA ? EXTRA_SERA : 0;
}

/** Elenco degli orari liberi: [['2027-01-07T18:00', 25], ...] */
function liberi_(tipo) {
  const r = REGOLE[tipo], ora = new Date(), minimo = ora.getTime() + r.preavviso * 3600000;
  const fine = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate() + r.giorni + 1);
  const occupati = impegni_(ora, fine).map(e => [e.getStartTime().getTime() - r.pausa * 60000, e.getEndTime().getTime() + r.pausa * 60000]);
  const lista = [];
  for (let i = 0; i <= r.giorni; i++) {
    const g = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate() + i);
    if (!r.festivi && festivo_(g) && g.getDay() % 6) continue;
    r.fasce[g.getDay()].forEach(f => {
      const [da, al] = f.split('-').map(h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3)));
      for (let m = da; m + r.durata <= al; m += r.durata + r.pausa) {
        const d = new Date(g.getFullYear(), g.getMonth(), g.getDate(), 0, m), a = d.getTime(), b = a + r.durata * 60000;
        if (a >= minimo && !occupati.some(o => a < o[1] && b > o[0])) lista.push([testoSlot_(d), extra_(r, d)]);
      }
    });
  }
  return lista;
}

/** Impegni di tutti i calendari dell'account, tranne quelli in IGNORA. */
function impegni_(da, a) {
  return CalendarApp.getAllCalendars().filter(c => !CONFIG.IGNORA.includes(c.getName()))
    .reduce((l, c) => l.concat(c.getEvents(da, a)), []).filter(impegnato_);
}

function impegnato_(e) {
  if (e.isAllDayEvent() && CHIUSURA.test(e.getTitle())) return true;
  try { if (e.getTransparency() === CalendarApp.EventTransparency.TRANSPARENT) return false; } catch (x) {}
  return e.getMyStatus() !== CalendarApp.GuestStatus.NO;
}

/* ---------- Richieste dalla pagina ---------- */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.azione === 'orari' && REGOLE[p.tipo]) return risposta_({ ok: true, orari: liberi_(p.tipo) });
    return risposta_({ ok: true, servizio: 'prenota-consulenza' });
  } catch (x) {
    console.error(x);
    return risposta_({ ok: false, error: 'interno' });
  }
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.sito) return risposta_({ ok: true }); // campo trappola: è un bot
  const azione = { prenota: prenota_, questionario: questionario_, rinuncia: rinuncia_ }[p.azione];
  if (!azione) return risposta_({ ok: false, error: 'dati' });
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    if (!sottoIlLimite_()) return risposta_({ ok: false, error: 'troppe' });
    return risposta_(azione(p));
  } catch (x) {
    console.error(x);
    return risposta_({ ok: false, error: 'interno' });
  } finally {
    lock.releaseLock();
  }
}

function sottoIlLimite_() {
  const cache = CacheService.getScriptCache(), k = 'n' + Math.floor(Date.now() / 3600000);
  const n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), 3700);
  return n <= CONFIG.MAX_ALL_ORA;
}

function leggi_(p, limiti) {
  const d = {};
  Object.keys(limiti).forEach(k => d[k] = String(p[k] || '').trim().slice(0, limiti[k]));
  return d;
}
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

function prenota_(p) {
  const d = leggi_(p, LIMITI), r = REGOLE[d.consulenza], paga = r && r.prezzo > 0;
  if (!r || !d.nome || !d.luogo || !d.racconto || !d.privacy || !EMAIL.test(d.email) ||
      (paga && (!d.policy || !d.anticipo)) || (!paga && !d.telefono)) return { ok: false, error: 'dati' };
  const f = d.consulenza === 'SMART' ? fattura_(p) : null;
  if (d.consulenza === 'SMART' && !f) return { ok: false, error: 'dati' };

  const sh = scheda_();
  const aperte = righe_(sh).filter(x => String(x.Email).toLowerCase() === d.email.toLowerCase() &&
    ['Attesa questionario', 'Da pagare'].includes(x.Stato)).length;
  if (aperte >= CONFIG.MAX_APERTE) return { ok: false, error: 'aperte' };

  const slot = liberi_(d.consulenza).find(s => s[0] === d.slot);
  if (!slot) return { ok: false, error: 'occupato' };

  const n = d.slot.split(/[-T:]/).map(Number), inizio = new Date(n[0], n[1] - 1, n[2], n[3], n[4]);
  const x = {
    Data: new Date(), Codice: codice_(sh), Consulenza: d.consulenza, Appuntamento: inizio,
    Stato: !paga ? 'Confermata' : d.consulenza === 'SMART' ? 'Da pagare' : 'Attesa questionario',
    Importo: r.prezzo * (100 + slot[1]) / 100, 'Extra %': slot[1], Nome: d.nome, Email: d.email, Telefono: d.telefono,
    Contatto: paga ? 'Video call' : 'Telefonata', Spazio: d.spazio, Fase: d.fase, Luogo: d.luogo, Racconto: d.racconto,
    Lingua: d.lingua === 'tl' ? 'tl' : 'it', Provenienza: d.provenienza, Chiave: Utilities.getUuid(),
    Consensi: ['privacy'].concat(paga ? ['policy rinuncia', 'inizio entro 14 giorni'] : []).join(', ')
  };
  const ev = CalendarApp.getDefaultCalendar().createEvent(titolo_(x), inizio, new Date(inizio.getTime() + r.durata * 60000),
    { description: 'Codice ' + x.Codice + '\nTelefono: ' + (x.Telefono || 'non indicato') + '\n\n' + x.Racconto });
  x.Evento = ev.getId();
  sh.appendRow(COLONNE.map(c => testo_(x[c] === undefined ? '' : x[c])));
  if (f) salvaFattura_(x, f);
  SpreadsheetApp.flush();
  prova_(() => cliente_(x, f));

  if (!paga) conferma_(sh, sh.getLastRow(), x);
  else prova_(() => scriviAlCliente_(x, x.Stato === 'Da pagare' ? 'pagare' : 'questionario'));
  prova_(() => avvisa_('Nuova prenotazione ' + x.Consulenza + ': ' + x.Nome, riepilogo_(x)));
  return { ok: true, codice: x.Codice, stato: x.Stato, importo: x.Importo, paga: x.Stato === 'Da pagare' ? pagina_(x) : '' };
}

function questionario_(p) {
  const chiave = String(p.id || ''), sh = scheda_(), x = righe_(sh).find(y => chiave.length > 30 && y.Chiave === chiave);
  if (!x || !['Attesa questionario', 'Da pagare'].includes(x.Stato)) return { ok: false, error: 'link' };
  if (x.Stato === 'Attesa questionario') {
    const d = leggi_(p, DOMANDE);
    const f = fattura_(p);
    if (!d.indirizzo || !d.uso || !d.domande || !f) return { ok: false, error: 'dati' };
    salvaFattura_(x, f);
    const chiavi = Object.keys(DOMANDE);
    nuova_(FOGLIO_Q, ['Data', 'Codice', 'Nome'].concat(chiavi.map(k => DOMANDE_TESTO[k])))
      .appendRow([new Date(), x.Codice, x.Nome].concat(chiavi.map(k => d[k])).map(testo_));
    scrivi_(sh, x.riga, { Stato: 'Da pagare', Questionario: 'Compilato' });
    x.Stato = 'Da pagare';
    prova_(() => cliente_(x, f));
    prova_(() => evento_(x).setTitle(titolo_(x)));
    prova_(() => scriviAlCliente_(x, 'pagare'));
    prova_(() => avvisa_('Questionario compilato: ' + x.Nome, riepilogo_(x) + '\n\n' + chiavi.map(k => DOMANDE_TESTO[k] + ': ' + (d[k] || '-')).join('\n')));
  }
  return { ok: true, codice: x.Codice, importo: Number(x.Importo), paga: pagina_(x) };
}

/** Dati per la fattura controllati, oppure null se manca qualcosa. */
function fattura_(p) {
  const f = leggi_(p, FATTURA), it = /^ital(ia|y)$/i.test(f.fpaese), ditta = f.fchi === 'Attività';
  if (!['Privato', 'Attività'].includes(f.fchi) || !f.fvia || !f.fcomune || !f.fpaese) return null;
  if (ditta ? !f.frag || !f.fpiva : it && !f.fcf) return null;
  if (it && (!/^\d{5}$/.test(f.fcap) || !/^[A-Z]{2}$/i.test(f.fprov) || (ditta ? !/^\d{11}$/.test(f.fpiva) : !/^([A-Z0-9]{16}|\d{11})$/i.test(f.fcf)))) return null;
  return f;
}

function salvaFattura_(x, f) {
  const sh = nuova_(FOGLIO_F, COLONNE_F), tot = Number(x.Importo), base = Math.round(tot / (1 + CASSA / 100) * 100) / 100;
  if (sh.getLastRow() === 1) ['Codice fiscale', 'Partita IVA', 'SDI o PEC', 'CAP'].forEach(c => // gli zeri iniziali restano
    sh.getRange(2, COLONNE_F.indexOf(c) + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@'));
  sh.appendRow([new Date(), x.Codice, x.Consulenza, tot, base, Math.round((tot - base) * 100) / 100, '', f.fchi, f.fchi === 'Privato' ? x.Nome : f.frag,
    f.fcf.toUpperCase(), f.fpiva, f.fsdi, f.fvia, f.fcap, f.fcomune, f.fprov.toUpperCase(), f.fpaese, x.Email].map(testo_));
}

/** Rinuncia o recesso: registra, libera l'orario, manda la ricevuta. Il rimborso lo fai tu. */
function rinuncia_(p) {
  const d = leggi_(p, { nome: 100, email: 150, codice: 12, lingua: 2 });
  if (!d.nome || !d.codice || !EMAIL.test(d.email)) return { ok: false, error: 'dati' };
  const ora = new Date(), sh = scheda_();
  const x = righe_(sh).find(y => y.Codice === d.codice.toUpperCase() && String(y.Email).toLowerCase() === d.email.toLowerCase());
  nuova_(FOGLIO_R, ['Data', 'Codice', 'Nome', 'Email', 'Trovata', 'Rimborso da policy', 'Entro 14 giorni'])
    .appendRow([ora, d.codice, d.nome, d.email, x ? 'Sì' : 'No', x ? quota_(x, ora) + '%' : '', x ? entro14_(x, ora) : ''].map(testo_));
  if (!x) {
    prova_(() => avvisa_('Rinuncia da controllare: ' + d.nome, 'Codice o email non corrispondono a una prenotazione.\nNome: ' + d.nome + '\nEmail: ' + d.email + '\nCodice: ' + d.codice));
    return { ok: true, trovata: false };
  }
  if (['Conclusa', 'Disdetta', 'Scaduta'].includes(x.Stato)) return { ok: true, trovata: true };
  const pagata = x.Stato === 'Pagata' || (x.Stato === 'Confermata' && Number(x.Importo) > 0);
  scrivi_(sh, x.riga, { Stato: 'Disdetta' });
  prova_(() => evento_(x).deleteEvent());
  prova_(() => scriviAlCliente_(x, 'rinuncia', ora));
  prova_(() => avvisa_('Rinuncia: ' + x.Nome + ', ' + x.Consulenza, riepilogo_(x) + '\n\n' + (pagata
    ? 'Rimborso secondo la policy: ' + quota_(x, ora) + '% = € ' + (Number(x.Importo) * quota_(x, ora) / 100).toFixed(2) + 
      '\nEntro 14 giorni dalla prenotazione: ' + entro14_(x, ora) + ' (se sì e se ha acquistato come privato, può spettare il rimborso intero)'
    : 'Non risulta pagata: controlla se è arrivato un pagamento.')));
  return { ok: true, trovata: true };
}

function quota_(x, ora) {
  const ore = (new Date(x.Appuntamento).getTime() - ora.getTime()) / 3600000;
  return ore >= 72 ? 80 : ore >= 48 ? 60 : ore >= 24 ? 30 : 0;
}
function entro14_(x, ora) { return ora.getTime() - new Date(x.Data).getTime() <= 14 * 86400000 ? 'Sì' : 'No'; }

/* ---------- Database generale ---------- */

/**
 * Aggiunge chi prenota alla tab CLIENTI del database dello studio, oppure completa la sua riga se c'è già.
 * Non sovrascrive mai un dato esistente. Alla prenotazione è un "lead", con il pagamento diventa "cliente attuale".
 * L'id del database sta nelle proprietà dello script (DATABASE), non nel codice: se manca, non fa nulla.
 */
function cliente_(x, f, pagato) {
  const id = PropertiesService.getScriptProperties().getProperty('DATABASE');
  if (!id) return;
  const db = SpreadsheetApp.openById(id), sh = db.getSheetByName('CLIENTI');
  const dati = sh.getDataRange().getValues(), col = dati[0].map(String);
  ['ID_Cliente', 'Tipo_Contatto', 'Email', 'Telefono'].forEach(c => { if (!col.includes(c)) throw new Error('CLIENTI: manca la colonna ' + c); });
  const v = (r, c) => String(r[col.indexOf(c)] === undefined ? '' : r[col.indexOf(c)]).trim();
  const cifre = s => String(s || '').replace(/\D/g, ''), mail = x.Email.toLowerCase(), tel = cifre(x.Telefono).slice(-9);
  const ditta = f && f.fchi === 'Attività', piva = ditta ? cifre(f.fpiva) : '', righe = dati.slice(1).map((r, i) => ({ r, n: i + 2 })).filter(y => v(y.r, 'ID_Cliente'));
  // Prima l'email, poi la partita IVA, poi il telefono (solo se appartiene a una persona sola)
  const perTel = tel.length === 9 ? righe.filter(y => cifre(v(y.r, 'Telefono')).slice(-9) === tel) : [];
  const c = righe.find(y => [v(y.r, 'Email'), v(y.r, 'PEC')].some(e => e.toLowerCase() === mail)) ||
    (piva && righe.find(y => cifre(v(y.r, 'P.IVA')) === piva)) || (perTel.length === 1 ? perTel[0] : null);

  const nomi = x.Nome.split(/\s+/), indirizzo = f ? [f.fvia, [f.fcap, f.fcomune, f.fprov.toUpperCase()].filter(String).join(' '), f.fpaese].filter(String).join(', ') : '';
  const pec = ditta && f.fsdi.includes('@');
  const nuovi = { Tipo: f ? (ditta ? 'Impresa' : 'Privato') : '', Nome: nomi[0], Cognome: nomi.slice(1).join(' '), Email: x.Email, Telefono: cifre(x.Telefono),
    Residenza: ditta ? '' : indirizzo, Azienda: ditta ? f.frag : '', Referente: ditta ? x.Nome : '', 'Sede Aziendale': ditta ? indirizzo : '',
    'P.IVA': ditta ? f.fpiva : '', 'CF Azienda': ditta ? f.fcf.toUpperCase() : '', SDI: ditta && !pec ? f.fsdi : '', PEC: pec ? f.fsdi : '' };
  const cella = s => /^0\d/.test(s) ? "'" + s : testo_(s); // gli zeri iniziali restano
  const nota = 'Consulenza ' + x.Consulenza + ', ' + x.Codice + (x.Provenienza ? ', da ' + x.Provenienza : '');
  let chi;
  if (c) {
    chi = v(c.r, 'ID_Cliente');
    const scrivi = (k, s) => { if (col.includes(k)) sh.getRange(c.n, col.indexOf(k) + 1).setValue(s); };
    Object.keys(nuovi).forEach(k => { if (nuovi[k] && col.includes(k) && !v(c.r, k)) scrivi(k, cella(nuovi[k])); });
    const tipo = v(c.r, 'Tipo_Contatto');
    if (pagato && ['', 'lead', 'cold lead', 'contatto'].includes(tipo)) scrivi('Tipo_Contatto', 'cliente attuale');
    if (!v(c.r, 'note_contatto').includes(x.Codice)) scrivi('note_contatto', testo_([v(c.r, 'note_contatto'), nota].filter(String).join(' | ')));
    scrivi('ultimo_entry', new Date());
  } else {
    const n = Math.max(0, ...righe.map(y => parseInt(v(y.r, 'ID_Cliente'), 10) || 0)) + 1;
    chi = String(n).padStart(3, '0') + '-' + (ditta ? f.frag : x.Nome);
    const riga = Object.assign({}, nuovi, { ID_Cliente: chi, 'Nuovo o Esistente': 'Nuovo', Tipo_Contatto: pagato ? 'cliente attuale' : 'lead',
      ultimo_entry: new Date(), n_preventivi: 0, n_lavori: 0, fatturato: 0, note_contatto: nota });
    const vuota = righe.length ? righe[righe.length - 1].n + 1 : 2;
    sh.getRange(vuota, 1, 1, col.length).setValues([col.map(k => typeof riga[k] === 'string' ? (k === 'ID_Cliente' ? riga[k] : cella(riga[k])) : riga[k] === undefined ? '' : riga[k])]);
  }
  if (f && !ditta && f.fcf) prova_(() => { // il codice fiscale dei privati sta nell'anagrafica riservata
    const a = db.getSheetByName('ANAGRAFICA_RISERVATA'), t = a.getDataRange().getValues(), h = t[0].map(String), iC = h.indexOf('cliente_id'), iF = h.indexOf('cf_referente');
    if (iC < 0 || iF < 0) return;
    const i = t.findIndex((r, k) => k && r[iC] === chi);
    if (i < 0) a.appendRow(h.map(k => ({ id: Utilities.getUuid().replace(/-/g, '').slice(0, 10), cliente_id: chi, cf_referente: f.fcf.toUpperCase() })[k] || ''));
    else if (!t[i][iF]) a.getRange(i + 1, iF + 1).setValue(f.fcf.toUpperCase());
  });
}

/* ---------- Quando cambi lo stato nel foglio ---------- */

/** "Pagata" conferma l'appuntamento e scrive al cliente. "Scaduta" o "Disdetta" liberano l'orario. */
function suModifica(e) {
  const c = e.range, sh = c.getSheet();
  if (sh.getName() !== FOGLIO || c.getRow() < 2 || c.getNumRows() > 1 || c.getColumn() !== COLONNE.indexOf('Stato') + 1) return;
  const x = righe_(sh).find(y => y.riga === c.getRow());
  if (!x || !x.Codice) return;
  if (x.Stato === 'Pagata' && !x['Confermata il']) conferma_(sh, x.riga, x);
  if (x.Stato === 'Scaduta' || x.Stato === 'Disdetta') prova_(() => evento_(x).deleteEvent());
}

function conferma_(sh, riga, x) {
  scrivi_(sh, riga, { Stato: 'Confermata', 'Confermata il': new Date() });
  x.Stato = 'Confermata';
  prova_(() => {
    const f = Number(x.Importo) > 0 && file_().getSheetByName(FOGLIO_F), n = f ? f.getLastRow() - 1 : 0;
    const i = n > 0 ? f.getRange(2, 2, n, 1).getValues().findIndex(r => r[0] === x.Codice) : -1;
    if (i >= 0) f.getRange(i + 2, COLONNE_F.indexOf('Pagata il') + 1).setValue(new Date());
  });
  if (Number(x.Importo) > 0) prova_(() => cliente_(x, null, true));
  prova_(() => evento_(x).setTitle(titolo_(x)));
  let meet = '';
  prova_(() => {
    const corpo = { attendees: [{ email: x.Email }] };
    if (x.Contatto !== 'Telefonata') corpo.conferenceData = { createRequest: { requestId: x.Codice, conferenceSolutionKey: { type: 'hangoutsMeet' } } };
    // Il cliente vede l'invito: niente note interne nella descrizione.
    corpo.description = 'Codice ' + x.Codice;
    corpo.summary = 'Consulenza ' + x.Consulenza + ', Anywhere Architecture e ' + x.Nome;
    meet = Calendar.Events.patch(corpo, 'primary', x.Evento.replace('@google.com', ''), { conferenceDataVersion: 1, sendUpdates: 'all' }).hangoutLink || '';
  });
  prova_(() => scriviAlCliente_(x, 'confermata', meet));
}

/** Ogni 6 ore: ti ricorda, una volta sola, le prenotazioni ferme da più di 24 ore. */
function promemoria() {
  const sh = scheda_(), ferme = righe_(sh).filter(x => ['Attesa questionario', 'Da pagare'].includes(x.Stato) && !x.Sollecito &&
    Date.now() - new Date(x.Data).getTime() > 86400000);
  if (!ferme.length) return;
  avvisa_('Prenotazioni da controllare: ' + ferme.length, 'Se il pagamento è arrivato scegli "Pagata" nel foglio, altrimenti "Scaduta" per liberare l\'orario.\n\n' +
    ferme.map(x => x.Codice + ', ' + x.Nome + ', ' + x.Consulenza + ', ' + quando_(x, 'it') + ': ' + x.Stato).join('\n'));
  ferme.forEach(x => scrivi_(sh, x.riga, { Sollecito: 'Inviato' }));
}

/* ---------- Email ---------- */

/** Nel testo non entrano i dati scritti da chi compila: così nessuno può usare il form per spedire messaggi suoi. */
function scriviAlCliente_(x, tipo, dato) {
  const tl = x.Lingua === 'tl', q = quando_(x, x.Lingua), euro = euro_(x.Importo) + ' (' + dettaglio_(x.Importo) + ')';
  const ora = tipo === 'rinuncia' ? Utilities.formatDate(dato, 'Europe/Rome', 'dd/MM/yyyy HH:mm:ss') : '';
  const link = pagina_(x), pol = CONFIG.SITO + 'rinuncia.html' + (tl ? '?lang=tl' : '');
  const modulo = CONFIG.SITO + 'questionario.html?id=' + x.Chiave + (tl ? '&lang=tl' : '');
  const it = {
    pagare: ['Completa la prenotazione', 'Ho bloccato per te: ' + q + ' (ora italiana), consulenza ' + x.Consulenza + '.\n\nPer confermare manca il pagamento di ' + euro + '.\n' +
      (link ? 'Paga qui: ' + link : 'Ti mando a breve il link per pagare.') + '\n\nAppena lo ricevo, ti arriva la conferma con il link alla video call.'],
    questionario: ['Manca il questionario', 'Ho bloccato per te: ' + q + ' (ora italiana), consulenza FATTIBILITÀ. Non hai ancora pagato nulla.\n\nCompila il questionario, serve a preparare l\'analisi:\n' + modulo +
      '\n\nDopo l\'invio si apre la pagina di pagamento. L\'appuntamento è confermato quando questionario e pagamento sono completi.'],
    confermata: ['Appuntamento confermato', (x.Contatto === 'Telefonata' ? 'Ci sentiamo ' : 'Ci vediamo ') + q + ' (ora italiana).\n\n' + (x.Contatto === 'Telefonata' ? 'Ti chiamo io al numero che mi hai lasciato.' : dato ? 'Video call: ' + dato : 'Il link alla video call ti arriva a parte.') +
      '\n\nSe hai una planimetria, l\'annuncio o il contratto, tienili a portata di mano.'],
    rinuncia: ['Rinuncia ricevuta', 'Ho ricevuto la tua rinuncia alla consulenza ' + x.Consulenza + ' del ' + q + '.\nDichiarazione: "Recedo dal contratto relativo alla prenotazione ' + x.Codice + '".\nInviata il ' +
      ora + '.\n\nSe hai già pagato, ti scrivo per il rimborso.']
  };
  const fil = {
    pagare: ['Kumpletuhin ang booking', 'Naka-reserve na para sa iyo: ' + q + ' (oras sa Italia), consulenza ' + x.Consulenza + '.\n\nPara ma-confirm, bayad na ' + euro + ' na lang ang kulang.\n' +
      (link ? 'Magbayad dito: ' + link : 'Ipapadala ko agad ang link para sa bayad.') + '\n\nPagkatanggap ko, makukuha mo ang confirmation na may link ng video call.'],
    questionario: ['Questionario na lang ang kulang', 'Naka-reserve na para sa iyo: ' + q + ' (oras sa Italia), consulenza FATTIBILITÀ. Wala ka pang binabayaran.\n\nSagutan ang questionario para maihanda ko ang analisi:\n' + modulo +
      '\n\nPagkatapos, magbubukas ang page ng bayad. Confirmed ang appointment kapag kumpleto na ang questionario at bayad.'],
    confermata: ['Confirmed na ang appointment', 'Mag-usap tayo sa ' + q + ' (oras sa Italia).\n\n' + (x.Contatto === 'Telefonata' ? 'Ako ang tatawag sa number na iniwan mo.' : dato ? 'Video call: ' + dato : 'Hiwalay na darating ang link ng video call.') +
      '\n\nKung may planimetria, annuncio o kontrata ka na, ihanda mo na.'],
    rinuncia: ['Natanggap ang rinuncia', 'Natanggap ko ang rinuncia mo sa consulenza ' + x.Consulenza + ' ng ' + q + '.\nDichiarazione: "Recedo dal contratto relativo alla prenotazione ' + x.Codice + '".\nIpinadala noong ' +
      ora + '.\n\nKung nakabayad ka na, mag-e-email ako tungkol sa rimborso.']
  };
  const t = (tl ? fil : it)[tipo];
  MailApp.sendEmail({
    to: x.Email, name: 'Anywhere Architecture', replyTo: CONFIG.RISPONDI_A, subject: t[0] + ', ' + x.Codice,
    body: 'Ciao!\n\n' + t[1] + (tipo === 'rinuncia' ? '' : '\n\n' + (tl ? 'Hindi makakarating? Policy at rinuncia: ' : 'Non puoi più? Policy e rinuncia: ') + pol +
      (tl ? '\nCode ng booking: ' : '\nCodice prenotazione: ') + x.Codice) + '\n\nKristine\nAnywhere Architecture'
  });
}

function avvisa_(oggetto, testo) {
  MailApp.sendEmail({ to: CONFIG.AVVISA || Session.getEffectiveUser().getEmail(), subject: oggetto.replace(/[\r\n]+/g, ' '), body: testo + '\n\nFoglio: ' + file_().getUrl() });
}

function riepilogo_(x) {
  return ['Codice: ' + x.Codice, 'Stato: ' + x.Stato, 'Quando: ' + quando_(x, 'it'), 'Importo: € ' + Number(x.Importo).toFixed(2) + (Number(x['Extra %']) ? ' (extra ' + x['Extra %'] + '%)' : ''),
    'Nome: ' + x.Nome, 'Email: ' + x.Email, 'Telefono: ' + (x.Telefono || 'non indicato'), 'Contatto: ' + x.Contatto, 'Spazio: ' + x.Spazio, 'A che punto è: ' + x.Fase,
    'Luogo: ' + x.Luogo, 'Arriva da: ' + (x.Provenienza || 'non indicato'), '', x.Racconto].join('\n');
}

/* ---------- Strumenti ---------- */

function euro_(n) { return '€ ' + Number(n).toFixed(2).replace('.', ','); }
function dettaglio_(n) {
  const base = Math.round(Number(n) / (1 + CASSA / 100) * 100) / 100;
  return 'imponibile ' + euro_(base) + ' + ' + CASSA + '% CNPAIA ' + euro_(Number(n) - base);
}
function pagina_(x) {
  const u = CONFIG.PAGAMENTO[Number(x.Importo).toFixed(2)] || '';
  return u.indexOf('https://buy.stripe.com/') === 0 ? u + '?client_reference_id=' + x.Codice : u;
}
function titolo_(x) {
  return (x.Stato === 'Confermata' ? '' : '[' + x.Stato.toUpperCase() + '] ') + x.Consulenza + ', ' + x.Nome;
}
function quando_(x, lingua) {
  const d = new Date(x.Appuntamento), due = n => String(n).padStart(2, '0');
  const g = { it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], tl: ['Linggo', 'Lunes', 'Martes', 'Miyerkules', 'Huwebes', 'Biyernes', 'Sabado'] };
  return (g[lingua] || g.it)[d.getDay()] + ' ' + due(d.getDate()) + '/' + due(d.getMonth() + 1) + '/' + d.getFullYear() + ', ' + due(d.getHours()) + ':' + due(d.getMinutes());
}
function evento_(x) { return CalendarApp.getDefaultCalendar().getEventById(x.Evento); }
function righe_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, COLONNE.length).getValues().map((v, i) => COLONNE.reduce((o, c, j) => (o[c] = v[j], o), { riga: i + 2 }));
}
function scrivi_(sh, riga, valori) {
  Object.keys(valori).forEach(k => sh.getRange(riga, COLONNE.indexOf(k) + 1).setValue(valori[k]));
}
function codice_(sh) {
  const usati = righe_(sh).map(x => x.Codice), L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let c;
  do { c = 'AA-' + Array.from({ length: 5 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (usati.includes(c));
  return c;
}
/** Evita che un testo che inizia con = + - @ venga letto come formula. */
function testo_(v) { return typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
/** La prenotazione è già salva: se un'email o il calendario falliscono, chi compila non deve vedere un errore. */
function prova_(f) { try { return f(); } catch (x) { console.error(x); } }
function risposta_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
