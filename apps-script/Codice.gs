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

const FOGLIO = 'Prenotazioni', FOGLIO_Q = 'Questionari', FOGLIO_R = 'Rinunce', FOGLIO_F = 'Fatture', FOGLIO_I = 'Incarichi';
const COLONNE = ['Data', 'Codice', 'Stato', 'Consulenza', 'Appuntamento', 'Importo', 'Extra %', 'Nome', 'Email', 'Telefono',
  'Contatto', 'Spazio', 'Fase', 'Luogo', 'Racconto', 'Lingua', 'Provenienza', 'Consensi', 'Questionario', 'Confermata il', 'Note', 'Evento', 'Chiave', 'Sollecito', 'Incarico'];
const STATI = ['Attesa questionario', 'Da firmare', 'Da pagare', 'Pagata', 'Confermata', 'Conclusa', 'Scaduta', 'Disdetta'];
const LIMITI = { consulenza: 20, slot: 16, spazio: 40, fase: 60, luogo: 150, racconto: 3000, nome: 100, email: 150,
  telefono: 40, lingua: 2, provenienza: 40, privacy: 2, policy: 2, anticipo: 2 };
const DOMANDE = { indirizzo: 200, uso: 300, attuale: 300, mq: 60, piano: 60, titolo: 60, documenti: 300, cartella: 500,
  lavori: 2000, scadenza: 200, domande: 2000 };
const DOMANDE_TESTO = { indirizzo: 'Indirizzo', uso: 'Cosa vuole farci', attuale: 'Uso attuale', mq: 'Superficie', piano: 'Piano',
  titolo: 'Titolo', documenti: 'Documenti', cartella: 'Link ai documenti', lavori: 'Lavori previsti', scadenza: 'Scadenza', domande: 'Domande' };

const FATTURA = { fchi: 10, frag: 150, fcf: 16, fpiva: 20, fsdi: 100, fvia: 150, fcap: 12, fcomune: 100, fprov: 30, fpaese: 60 };
const COLONNE_F = ['Data', 'Codice', 'Consulenza', 'Importo', 'Imponibile', 'CNPAIA', 'Pagata il', 'Intestata a', 'Nome o ragione sociale',
  'Codice fiscale', 'Partita IVA', 'SDI o PEC', 'Indirizzo', 'CAP', 'Comune', 'Provincia', 'Paese', 'Email'];
const COLONNE_I = ['Firmato il', 'Codice', 'Incarico', 'Nome', 'Email', 'Codici inviati il', 'Firma incarico', 'Approvazione art. 5',
  'Documento', 'Numero', 'Scadenza', 'Documento verificato', 'Impronta del testo'];
const DOCUMENTI = ["Carta d'identità", 'Passaporto', 'Patente'];
const APERTE = ['Attesa questionario', 'Da firmare', 'Da pagare'];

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
  if (esiste) {
    if (esiste.getRange(1, COLONNE.length).getValue() !== 'Incarico') { // foglio nato prima della firma online
      esiste.getRange(1, COLONNE.length).setValue('Incarico').setBackground('#45496A').setFontColor('#FFFDF7').setFontWeight('bold');
      esiste.getRange(2, COLONNE.indexOf('Stato') + 1, esiste.getMaxRows() - 1, 1)
        .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATI, true).build());
    }
    return esiste;
  }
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
  const azione = { prenota: prenota_, questionario: questionario_, rinuncia: rinuncia_,
    incarico: incarico_, codici: codici_, firma: firma_, approva: approva_ }[p.azione];
  if (!azione) return risposta_({ ok: false, error: 'dati' });
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    if (!sottoIlLimite_(p.azione)) return risposta_({ ok: false, error: 'troppe' });
    return risposta_(azione(p));
  } catch (x) {
    console.error(x);
    return risposta_({ ok: false, error: 'interno' });
  } finally {
    lock.releaseLock();
  }
}

function sottoIlLimite_(azione) {
  const cache = CacheService.getScriptCache(), k = 'n' + azione + Math.floor(Date.now() / 3600000);
  const n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), 3700);
  return n <= CONFIG.MAX_ALL_ORA * (azione === 'incarico' ? 5 : 1);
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
    APERTE.includes(x.Stato)).length;
  if (aperte >= CONFIG.MAX_APERTE) return { ok: false, error: 'aperte' };

  const slot = liberi_(d.consulenza).find(s => s[0] === d.slot);
  if (!slot) return { ok: false, error: 'occupato' };

  const n = d.slot.split(/[-T:]/).map(Number), inizio = new Date(n[0], n[1] - 1, n[2], n[3], n[4]);
  const x = {
    Data: new Date(), Codice: codice_(sh), Consulenza: d.consulenza, Appuntamento: inizio,
    Stato: !paga ? 'Confermata' : d.consulenza === 'SMART' ? 'Da firmare' : 'Attesa questionario',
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
  else prova_(() => scriviAlCliente_(x, x.Stato === 'Da firmare' ? 'firmare' : 'questionario'));
  prova_(() => avvisa_('Nuova prenotazione ' + x.Consulenza + ': ' + x.Nome, riepilogo_(x)));
  return { ok: true, codice: x.Codice, stato: x.Stato, importo: x.Importo, id: x.Stato === 'Da firmare' ? x.Chiave : '' };
}

function questionario_(p) {
  const chiave = String(p.id || ''), sh = scheda_(), x = righe_(sh).find(y => chiave.length > 30 && y.Chiave === chiave);
  if (!x || !APERTE.includes(x.Stato)) return { ok: false, error: 'link' };
  if (x.Stato === 'Attesa questionario') {
    const d = leggi_(p, DOMANDE);
    const f = fattura_(p);
    if (!d.indirizzo || !d.uso || !d.documenti || !d.domande || !f) return { ok: false, error: 'dati' };
    salvaFattura_(x, f);
    const chiavi = Object.keys(DOMANDE);
    nuova_(FOGLIO_Q, ['Data', 'Codice', 'Nome'].concat(chiavi.map(k => DOMANDE_TESTO[k])))
      .appendRow([new Date(), x.Codice, x.Nome].concat(chiavi.map(k => d[k])).map(testo_));
    scrivi_(sh, x.riga, { Stato: 'Da firmare', Questionario: 'Compilato' });
    x.Stato = 'Da firmare';
    prova_(() => cliente_(x, f));
    prova_(() => evento_(x).setTitle(titolo_(x)));
    prova_(() => scriviAlCliente_(x, 'firmare'));
    prova_(() => avvisa_('Questionario compilato: ' + x.Nome, riepilogo_(x) + '\n\n' + chiavi.map(k => DOMANDE_TESTO[k] + ': ' + (d[k] || '-')).join('\n')));
  }
  return { ok: true, codice: x.Codice, importo: Number(x.Importo), id: x.Chiave };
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
  prova_(() => lavoroStato_(x, 'annullato'));
  prova_(() => scriviAlCliente_(x, 'rinuncia', ora));
  prova_(() => avvisa_('Rinuncia: ' + x.Nome + ', ' + x.Consulenza, riepilogo_(x) + '\n\n' + (pagata
    ? 'Rimborso secondo la policy: ' + quota_(x, ora) + '% = € ' + (Number(x.Importo) * quota_(x, ora) / 100).toFixed(2) + 
      '\nEntro 14 giorni dalla firma: ' + entro14_(x, ora) + ' (se sì e se ha acquistato come privato, può spettare il rimborso intero)'
    : 'Non risulta pagata: controlla se è arrivato un pagamento.')));
  return { ok: true, trovata: true };
}

function quota_(x, ora) {
  const ore = (new Date(x.Appuntamento).getTime() - ora.getTime()) / 3600000;
  return ore >= 72 ? 80 : ore >= 48 ? 60 : ore >= 24 ? 30 : 0;
}
/** I 14 giorni partono dalla firma dell'incarico; senza firma, dalla prenotazione. */
function entro14_(x, ora) {
  const i = file_().getSheetByName(FOGLIO_I), n = i ? i.getLastRow() - 1 : 0;
  const r = n > 0 ? i.getRange(2, 1, n, 2).getValues().filter(v => v[1] === x.Codice).pop() : null;
  return ora.getTime() - new Date(r ? r[0] : x.Data).getTime() <= 14 * 86400000 ? 'Sì' : 'No';
}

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
  return chi;
}

/* ---------- Incarico e firma ---------- */

/** Trova la prenotazione dal codice segreto del link. */
function daLink_(p, stati) {
  const chiave = String(p.id || ''), x = righe_(scheda_()).find(y => chiave.length > 30 && y.Chiave === chiave);
  return x && stati.includes(x.Stato) ? x : null;
}

function ultima_(foglio, codice) {
  const sh = file_().getSheetByName(foglio), v = sh ? sh.getDataRange().getValues() : [];
  const r = v.slice(1).filter(y => y[1] === codice).pop();
  return r ? v[0].reduce((o, c, i) => (o[c] = r[i], o), {}) : null;
}

/** Dati dello studio dalla tab CONFIG del database: qui il codice è pubblico, quindi non ci stanno. */
function studio_() {
  const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('DATABASE')).getSheetByName('CONFIG');
  const c = sh.getDataRange().getValues().reduce((o, r) => (o[String(r[0]).trim()] = String(r[1]).trim(), o), {});
  ['STUDIO_PIVA', 'STUDIO_CF', 'STUDIO_ORDINE', 'INCARICO_SEDE', 'INCARICO_PEC', 'INCARICO_POLIZZA'].forEach(k => { if (!c[k]) throw new Error('CONFIG: manca ' + k); });
  return c;
}

/** Testo dell'incarico, già compilato: righe [tipo, testo]. Il numero e la data si aggiungono alla firma. */
function testoIncarico_(x) {
  const s = studio_(), f = ultima_(FOGLIO_F, x.Codice), q = ultima_(FOGLIO_Q, x.Codice), fatt = x.Consulenza === 'FATTIBILITÀ';
  if (!f) throw new Error('Mancano i dati di fatturazione di ' + x.Codice);
  const ditta = f['Intestata a'] === 'Attività', tot = Number(x.Importo), base = Math.round(tot / (1 + CASSA / 100) * 100) / 100;
  const chi = (ditta ? f['Nome o ragione sociale'] + ', rappresentata da ' + x.Nome : x.Nome) + ', ' +
    [f.Indirizzo, [f.CAP, f.Comune, f.Provincia].filter(String).join(' '), f.Paese].filter(String).join(', ') +
    (ditta ? ', P.IVA ' + f['Partita IVA'] : f['Codice fiscale'] ? ', C.F. ' + f['Codice fiscale'] : '');
  return [
    ['p', 'Prenotazione ' + x.Codice],
    ['p', 'Tra ' + chi + ', di seguito “Committente”,'],
    ['p', 'e arch. Kristine Hazel Macatangay, iscritta all’' + s.STUDIO_ORDINE + ', con sede in ' + s.INCARICO_SEDE + ', C.F. ' + s.STUDIO_CF + ', P.IVA ' + s.STUDIO_PIVA + ', PEC ' + s.INCARICO_PEC + ', di seguito “Professionista”.'],
    ['h', '1. Cosa mi affidi'],
    ['p', 'Il Committente affida alla Professionista la consulenza ' + x.Consulenza + ' sul caso descritto nella prenotazione, relativa a: ' + ((q && q.Indirizzo) || x.Luogo) + '.'],
    ['p', fatt ? 'Comprende l’analisi di normative e prassi burocratiche sul caso descritto nel questionario, una video call e un report con riepilogo e piano d’azione. L’incarico è di complessità media.'
      : 'Comprende una video call di 60-90 minuti e un report con riepilogo e piano d’azione. L’incarico è di complessità semplice.'],
    ...(fatt ? [
      ['p', 'Prima della video call il Committente compila il questionario e invia i documenti che ha. Dopo la call la Professionista può chiederne altri.'],
      ['p', 'Il report arriva entro 10-15 giorni lavorativi, che partono solo quando ci sono questionario, documenti, video call ed eventuali altri documenti chiesti dopo la call.'],
      ['p', 'Se i documenti non arrivano entro 10 giorni lavorativi dalla richiesta, e il Committente non comunica una data certa, l’incarico è sospeso finché arrivano.']
    ] : [['p', 'Il report arriva via email entro 3 giorni lavorativi dalla video call.']]),
    ['p', 'Sabati, domeniche e festivi non si contano: se il termine cade in uno di questi giorni, vale il primo giorno lavorativo successivo.'],
    ['p', 'Per due settimane dalla consegna del report il Committente può chiedere chiarimenti sul caso trattato, via email o WhatsApp. Nuove analisi e nuovi quesiti richiedono un altro incarico.'],
    ['h', '2. Cosa non è compreso'],
    ['p', 'Sono esclusi sopralluoghi, rilievi, progetti, pratiche edilizie, catastali o commerciali, accessi agli atti, asseverazioni e direzione lavori. Se servono, la Professionista prepara un preventivo a parte.'],
    ['h', '3. Su cosa si basa il parere'],
    ['p', 'La consulenza si basa sulle informazioni e sui documenti forniti dal Committente e sulle norme in vigore quel giorno. Non sostituisce il parere degli enti e non garantisce il rilascio di autorizzazioni. Il Committente risponde della correttezza di ciò che fornisce.'],
    ['h', '4. Compenso'],
    ['p', euro_(base) + ' + ' + CASSA + '% di contributo integrativo Inarcassa ' + euro_(tot - base) + ' = ' + euro_(tot) + ', pagato in anticipo online. Non sono previste altre spese. La fattura viene emessa dopo il pagamento, con i dati indicati nella prenotazione. L’appuntamento di ' + quando_(x, 'it') + ' (ora italiana) è confermato quando arriva il pagamento.'],
    ['h', '5. Rinuncia, sospensione e rimborsi'],
    ['p', 'Se il Committente rinuncia, il rimborso dipende da quando arriva la rinuncia rispetto all’appuntamento:'],
    ['tr', 'Più di 72 ore prima', '80%'], ['tr', 'Tra 72 e 48 ore prima', '60%'], ['tr', 'Tra 48 e 24 ore prima', '30%'], ['tr', 'Meno di 24 ore prima, o assenza', '0%'],
    ...(fatt ? [
      ['p', 'Se la sospensione per mancanza di documenti supera 30 giorni, il Committente sceglie:'],
      ['li', 'rinunciare, con rimborso del 40% di quanto pagato;'],
      ['li', 'proseguire, con una maggiorazione del 30% del compenso per ogni mese di attesa oltre i primi 30 giorni.']
    ] : []),
    ['p', 'La Professionista può recedere solo per giusta causa, cioè per forza maggiore o per gravi motivi, che comunica per iscritto appena possibile. In questo caso il Committente sceglie tra una nuova data e il rimborso completo.'],
    ['h', '6. Diritto di recesso dei privati'],
    ['p', 'Chi acquista come privato può recedere entro 14 giorni dalla firma, senza motivo e con rimborso completo, dalla pagina “Rinuncia e recesso”. Questo diritto prevale sull’articolo 5.'],
    ['p', 'Se il Committente chiede la consulenza prima dei 14 giorni e recede a lavoro iniziato, paga solo la parte già svolta. A consulenza conclusa, il recesso non è più possibile.'],
    ['h', '7. Assicurazione'],
    ['p', 'La Professionista è assicurata per la responsabilità civile professionale: ' + s.INCARICO_POLIZZA + '.'],
    ['h', '8. Uso del report e dati personali'],
    ['p', 'Il report è per uso del Committente e per il caso descritto. I diritti d’autore restano alla Professionista. I dati personali sono trattati come descritto nell’informativa privacy.'],
    ['p', 'Il Committente fornisce copia di un documento di identità valido, usata solo per verificare chi firma. Dopo la verifica la copia viene cancellata e restano tipo, numero e scadenza del documento.'],
    ['h', '9. Controversie'],
    ['p', 'Si applica la legge italiana. Per i privati è competente il giudice del luogo in cui risiedono.']
  ];
}

function impronta_(testo) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(testo), Utilities.Charset.UTF_8)
    .map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

/** L'incarico da leggere nella pagina. */
function incarico_(p) {
  const x = daLink_(p, ['Da firmare', 'Da pagare']);
  if (!x) return { ok: false, error: 'link' };
  if (x.Stato === 'Da pagare') return { ok: true, firmato: true, paga: pagina_(x) };
  return { ok: true, testo: testoIncarico_(x), importo: Number(x.Importo), email: x.Email };
}

/** Manda via email due codici: uno per firmare, uno per approvare a parte l'articolo 5. */
function codici_(p) {
  const x = daLink_(p, ['Da firmare']), cache = CacheService.getScriptCache();
  if (!x) return { ok: false, error: 'link' };
  const k = 'inv' + x.Codice, n = Number(cache.get(k) || 0) + 1;
  if (n > 5) return { ok: false, error: 'attendi' };
  cache.put(k, String(n), 3600);
  const sei = () => String(parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000).padStart(6, '0');
  const c = { c1: sei(), c2: sei(), inviati: Date.now(), prove: 0, impronta: impronta_(testoIncarico_(x)) };
  while (c.c2 === c.c1) c.c2 = sei();
  scriviAlCliente_(x, 'codici', c);
  cache.put('cod' + x.Codice, JSON.stringify(c), 1800);
  return { ok: true };
}

/** Controlla un codice: al massimo 5 errori, poi vanno richiesti di nuovo. */
function controlla_(x, quale, scritto) {
  const cache = CacheService.getScriptCache(), k = 'cod' + x.Codice, c = JSON.parse(cache.get(k) || 'null');
  if (!c || Date.now() - c.inviati > 1800000) return { errore: 'scaduti' };
  if (String(scritto || '').replace(/\D/g, '') !== c[quale]) {
    c.prove++;
    if (c.prove >= 5) { cache.remove(k); return { errore: 'scaduti' }; }
    cache.put(k, JSON.stringify(c), 1800);
    return { errore: 'codice' };
  }
  return { c: c, k: k };
}

function firma_(p) {
  const x = daLink_(p, ['Da firmare']);
  if (!x) return { ok: false, error: 'link' };
  const e = controlla_(x, 'c1', p.codice);
  if (e.errore) return { ok: false, error: e.errore };
  if (e.c.impronta !== impronta_(testoIncarico_(x))) return { ok: false, error: 'cambiato' };
  if (!e.c.firma) e.c.firma = Date.now();
  CacheService.getScriptCache().put(e.k, JSON.stringify(e.c), 1800);
  return { ok: true };
}

/** Secondo codice: approva l'articolo 5 e chiude la firma. Da qui in poi si paga. */
function approva_(p) {
  const gia = daLink_(p, ['Da pagare']);
  if (gia) return { ok: true, paga: pagina_(gia) };
  const x = daLink_(p, ['Da firmare']);
  if (!x) return { ok: false, error: 'link' };
  const d = leggi_(p, { doc: 20, numero: 30, scadenza: 10, tipofile: 20 }), dati = String(p.file || '');
  const oggi = testoSlot_(new Date()).slice(0, 10);
  if (!DOCUMENTI.includes(d.doc) || d.numero.length < 4 || !/^\d{4}-\d\d-\d\d$/.test(d.scadenza) || d.scadenza < oggi ||
    !['image/jpeg', 'application/pdf'].includes(d.tipofile) || dati.length < 100 || dati.length > 8000000) return { ok: false, error: 'dati' };
  const byte = Utilities.base64Decode(dati), inizio = byte.slice(0, 4).map(b => (b + 256) % 256).join();
  if (inizio.indexOf(d.tipofile === 'image/jpeg' ? '255,216,255' : '37,80,68,70') !== 0) return { ok: false, error: 'dati' };
  const e = controlla_(x, 'c2', p.codice);
  if (e.errore) return { ok: false, error: e.errore };
  if (!e.c.firma) return { ok: false, error: 'scaduti' };
  const testo = testoIncarico_(x);
  if (e.c.impronta !== impronta_(testo)) return { ok: false, error: 'cambiato' };

  const ora = new Date(), f = datiFattura_(x), quando = t => Utilities.formatDate(new Date(t), 'Europe/Rome', 'dd/MM/yyyy HH:mm:ss');
  const numero = prova_(() => lavoro_(x, f, ora)) || x.Codice; // se il database non risponde, vale il codice della prenotazione
  const firma = { nome: x.Nome, email: x.Email, firma: quando(e.c.firma), approva: quando(ora), doc: d.doc, numero: d.numero, scadenza: d.scadenza.split('-').reverse().join('/'), impronta: e.c.impronta };
  nuova_(FOGLIO_I, COLONNE_I).appendRow([ora, x.Codice, numero, x.Nome, x.Email, new Date(e.c.inviati), firma.firma, firma.approva,
    d.doc, d.numero, firma.scadenza, '', e.c.impronta].map(testo_));
  scrivi_(scheda_(), x.riga, { Stato: 'Da pagare', Incarico: testo_(numero) });
  x.Stato = 'Da pagare';
  CacheService.getScriptCache().remove(e.k);
  SpreadsheetApp.flush();
  const pdf = prova_(() => pdf_(numero, ora, testo, firma));
  prova_(() => evento_(x).setTitle(titolo_(x)));
  prova_(() => scriviAlCliente_(x, 'pagare', null, pdf ? [pdf] : []));
  prova_(() => avvisa_('Incarico firmato: ' + x.Nome + ', ' + numero, (pdf ? '' : 'ATTENZIONE: il PDF non è stato creato, ma la firma è registrata nella scheda Incarichi.\n\n') + riepilogo_(x), pdf ? [pdf] : []));
  prova_(() => avvisa_('Documento da verificare e cancellare: ' + x.Nome, 'Documento di chi ha firmato ' + numero + '.\n\n' + d.doc + ' n. ' + d.numero + ', scade il ' + firma.scadenza +
    '\n\n1. Controlla che nome, numero e scadenza corrispondano.\n2. Scrivi "Sì" in "Documento verificato", nella scheda Incarichi.\n3. Elimina questa email anche dal cestino: la copia non va conservata.',
    [Utilities.newBlob(byte, d.tipofile, 'documento ' + x.Codice + (d.tipofile === 'image/jpeg' ? '.jpg' : '.pdf'))]));
  return { ok: true, incarico: numero, paga: pagina_(x) };
}

/** I dati della fattura salvati, nella forma che usa cliente_. */
function datiFattura_(x) {
  const f = ultima_(FOGLIO_F, x.Codice), t = k => String(f[k] === undefined ? '' : f[k]);
  return f && { fchi: t('Intestata a'), frag: t('Nome o ragione sociale'), fcf: t('Codice fiscale'), fpiva: t('Partita IVA'), fsdi: t('SDI o PEC'),
    fvia: t('Indirizzo'), fcap: t('CAP'), fcomune: t('Comune'), fprov: t('Provincia'), fpaese: t('Paese') };
}

function pdf_(numero, ora, testo, f) {
  const h = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const riga = { h: t => '<h3 style="font-size:12pt;margin:14pt 0 4pt">' + h(t) + '</h3>', p: t => '<p style="margin:0 0 6pt">' + h(t) + '</p>',
    li: t => '<p style="margin:0 0 4pt 14pt">- ' + h(t) + '</p>', tr: (a, b) => '<p style="margin:0 0 3pt 14pt">' + h(a) + ': <b>' + h(b) + '</b></p>' };
  const corpo = testo.map(r => riga[r[0]](r[1], r[2])).join('');
  const html = '<html><head><meta charset="utf-8"></head><body style="font-family:Arial,sans-serif;font-size:10pt;line-height:1.4;color:#45496A">' +
    '<p style="letter-spacing:2pt;font-size:9pt">ANYWHERE ARCHITECTURE</p><h1 style="font-size:16pt">Incarico professionale n. ' + h(numero) + '</h1><p>del ' +
    Utilities.formatDate(ora, 'Europe/Rome', 'dd/MM/yyyy') + '</p>' + corpo + '<h3 style="font-size:12pt;margin:18pt 0 4pt">Firma del Committente</h3>' +
    riga.p(f.nome + ', il ' + f.firma + ', con codice di verifica inviato a ' + f.email + '. Documento: ' + f.doc + ' n. ' + f.numero + ', scadenza ' + f.scadenza + '.') +
    '<h3 style="font-size:12pt;margin:14pt 0 4pt">Approvazione specifica dell’articolo 5 (rinuncia, sospensione e rimborsi)</h3>' +
    riga.p(f.nome + ', il ' + f.approva + ', con un secondo codice di verifica dedicato inviato a ' + f.email + '.') +
    '<p style="font-size:8pt;margin-top:12pt">Impronta SHA-256 del testo: ' + f.impronta + '</p></body></html>';
  return Utilities.newBlob(html, 'text/html', 'incarico.html').getAs('application/pdf').setName('Incarico ' + numero.replace(/[\\/:*?"<>|]+/g, ' ') + '.pdf');
}

/** Registra l'incarico firmato in LAVORI con il prossimo progressivo dei disciplinari (Disc.AA-NN-Titolo-Sito). Restituisce il codice. */
function lavoro_(x, f, ora) {
  const id = PropertiesService.getScriptProperties().getProperty('DATABASE');
  if (!id) return '';
  const cliente = cliente_(x, f), db = SpreadsheetApp.openById(id), sh = db.getSheetByName('LAVORI');
  const v = sh.getDataRange().getValues(), col = v[0].map(String), c = k => col.indexOf(k);
  ['id', 'codice', 'cliente_id', 'titolo', 'stato', 'note'].forEach(k => { if (c(k) < 0) throw new Error('LAVORI: manca la colonna ' + k); });
  const righe = v.slice(1), gia = righe.find(r => String(r[c('note')]).includes('Prenotazione ' + x.Codice));
  if (gia) return gia[c('codice')];

  const aa = String(ora.getFullYear()).slice(-2), codici = righe.reduce((l, r) => l.concat(r[c('codice')], r[c('codice_storico')]), []);
  ['CONTRATTI', 'CONTRATTI_STORICO', 'CONTRATTI_storico'].forEach(n => {
    const s = db.getSheetByName(n), t = s ? s.getDataRange().getValues() : [[]], i = t[0].map(String).indexOf('ID_Contratto');
    if (i >= 0) t.slice(1).forEach(r => codici.push(r[i]));
  });
  const max = codici.reduce((m, k) => {
    const s = String(k || '').trim(), a = s.match(/^Disc\.(\d{2})-(\d{1,3})(?!\d)/), b = s.match(/^Disc\.(\d{1,3})\.(\d{2})(?!\d)/);
    return Math.max(m, a && a[1] === aa ? Number(a[2]) : 0, b && b[2] === aa ? Number(b[1]) : 0);
  }, 0);
  const pulito = s => String(s || '').replace(/[\/\\:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  const titolo = x.Consulenza === 'SMART' ? 'Consulenza SMART' : 'Studio di fattibilità', sito = pulito(x.Luogo).slice(0, 60);
  const codice = 'Disc.' + aa + '-' + String(max + 1).padStart(2, '0') + '-' + titolo + '-' + sito;
  const giorno = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate()), tot = Number(x.Importo), base = Math.round(tot / (1 + CASSA / 100) * 100) / 100;
  const u = Utilities.getUuid().replace(/-/g, '').slice(0, 10), confermati = ['programmato', 'in corso', 'in attesa', 'completato'];
  const fonte = String(x.Provenienza || '').toLowerCase();
  const n = { id: /^\d/.test(u) ? 'abcdefghij'[Number(u[0])] + u.slice(1) : u, codice: codice, versione: 1, cliente_id: cliente,
    nuovo_o_vecchio: righe.some(r => r[c('cliente_id')] === cliente && confermati.includes(r[c('stato')])) ? 'vecchio' : 'nuovo',
    fonte_lead: ['instagram', 'facebook', 'linkedin', 'substack'].includes(fonte) ? fonte : '', titolo: titolo, scopo: x.Racconto, sito: sito, stato: 'contratto inviato',
    data_creazione: giorno, contratto_accettato: giorno, data_disciplinare: giorno, importo_preventivo: tot, totale_servizi: base, imponibile: base,
    contributo: Math.round((tot - base) * 100) / 100, condizioni_pagamento: 'saldo unico anticipato', note: 'Prenotazione ' + x.Codice + ', firmata online' };
  const piena = righe.reduce((m, r, i) => String(r[c('id')]) || String(r[c('codice')]) ? i : m, -1) + 3; // prima riga libera
  if (piena > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
  sh.getRange(piena, 1, 1, col.length).setValues([col.map(k => n[k] === undefined ? '' : testo_(n[k]))]);
  return codice;
}

/** Pagamento o rinuncia: aggiorna la riga di LAVORI, solo se tu non l'hai già portata avanti. */
function lavoroStato_(x, stato) {
  const id = PropertiesService.getScriptProperties().getProperty('DATABASE');
  if (!id || !x.Incarico) return;
  const sh = SpreadsheetApp.openById(id).getSheetByName('LAVORI'), v = sh.getDataRange().getValues(), c = k => v[0].map(String).indexOf(k);
  const i = v.findIndex((r, k) => k && String(r[c('note')]).includes('Prenotazione ' + x.Codice));
  if (i < 0 || !['contratto inviato', 'programmato'].includes(v[i][c('stato')])) return;
  const ora = new Date();
  sh.getRange(i + 1, c('stato') + 1).setValue(stato);
  if (stato === 'programmato' && !v[i][c('acconto_pagato')]) sh.getRange(i + 1, c('acconto_pagato') + 1).setValue(new Date(ora.getFullYear(), ora.getMonth(), ora.getDate()));
}

/* ---------- Quando cambi lo stato nel foglio ---------- */

/** "Pagata" conferma l'appuntamento e scrive al cliente. "Scaduta" o "Disdetta" liberano l'orario. */
function suModifica(e) {
  const c = e.range, sh = c.getSheet();
  if (sh.getName() !== FOGLIO || c.getRow() < 2 || c.getNumRows() > 1 || c.getColumn() !== COLONNE.indexOf('Stato') + 1) return;
  const x = righe_(sh).find(y => y.riga === c.getRow());
  if (!x || !x.Codice) return;
  if (x.Stato === 'Pagata' && !x['Confermata il']) conferma_(sh, x.riga, x);
  if (x.Stato === 'Scaduta' || x.Stato === 'Disdetta') {
    prova_(() => evento_(x).deleteEvent());
    prova_(() => lavoroStato_(x, 'annullato'));
  }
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
  if (Number(x.Importo) > 0) prova_(() => lavoroStato_(x, 'programmato'));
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
  const sh = scheda_(), ferme = righe_(sh).filter(x => APERTE.includes(x.Stato) && !x.Sollecito &&
    Date.now() - new Date(x.Data).getTime() > 86400000);
  if (!ferme.length) return;
  avvisa_('Prenotazioni da controllare: ' + ferme.length, 'Se il pagamento è arrivato scegli "Pagata" nel foglio, altrimenti "Scaduta" per liberare l\'orario.\n\n' +
    ferme.map(x => x.Codice + ', ' + x.Nome + ', ' + x.Consulenza + ', ' + quando_(x, 'it') + ': ' + x.Stato).join('\n'));
  ferme.forEach(x => scrivi_(sh, x.riga, { Sollecito: 'Inviato' }));
}

/* ---------- Email ---------- */

/** Nel testo non entrano i dati scritti da chi compila: così nessuno può usare il form per spedire messaggi suoi. */
function scriviAlCliente_(x, tipo, dato, allegati) {
  const tl = x.Lingua === 'tl', q = quando_(x, x.Lingua), euro = euro_(x.Importo) + ' (' + dettaglio_(x.Importo) + ')';
  const ora = tipo === 'rinuncia' ? Utilities.formatDate(dato, 'Europe/Rome', 'dd/MM/yyyy HH:mm:ss') : '';
  const link = pagina_(x), pol = CONFIG.SITO + 'rinuncia.html' + (tl ? '?lang=tl' : '');
  const modulo = CONFIG.SITO + 'questionario.html?id=' + x.Chiave + (tl ? '&lang=tl' : '');
  const firma = CONFIG.SITO + 'incarico.html?id=' + x.Chiave + (tl ? '&lang=tl' : ''), fatt = x.Consulenza === 'FATTIBILITÀ';
  const it = {
    firmare: ['Manca la firma', 'Ho bloccato per te: ' + q + ' (ora italiana), consulenza ' + x.Consulenza + '.\n\nLeggi e firma l\'incarico, bastano pochi minuti e un documento di identità:\n' + firma +
      '\n\nDopo la firma si apre la pagina di pagamento. L\'appuntamento è confermato quando arriva il pagamento.'],
    codici: ['I codici per firmare', dato ? '1. Codice per firmare l\'incarico: ' + dato.c1 + '\n2. Codice per approvare l\'articolo 5 (rinuncia, sospensione e rimborsi): ' + dato.c2 +
      '\n\nValgono 30 minuti. Se non li hai chiesti tu, ignora questa email e non darli a nessuno.' : ''],
    pagare: ['Incarico firmato, manca il pagamento', 'In allegato trovi l\'incarico firmato, conservalo.\n\nHo bloccato per te: ' + q + ' (ora italiana), consulenza ' + x.Consulenza + '.\n\nPer confermare manca il pagamento di ' + euro + '.\n' +
      (link ? 'Paga qui: ' + link : 'Ti mando a breve il link per pagare.') + '\n\nAppena lo ricevo, ti arriva la conferma con il link alla video call.'],
    questionario: ['Manca il questionario', 'Ho bloccato per te: ' + q + ' (ora italiana), consulenza FATTIBILITÀ. Non hai ancora pagato nulla.\n\nCompila il questionario, serve a preparare l\'analisi:\n' + modulo +
      '\n\nMi servono anche i documenti che hai, prima della video call: senza, lo studio non può partire.\n\nDopo l\'invio firmi l\'incarico e si apre la pagina di pagamento. L\'appuntamento è confermato quando questionario, firma e pagamento sono completi.'],
    confermata: ['Appuntamento confermato', (x.Contatto === 'Telefonata' ? 'Ci sentiamo ' : 'Ci vediamo ') + q + ' (ora italiana).\n\n' + (x.Contatto === 'Telefonata' ? 'Ti chiamo io al numero che mi hai lasciato.' : dato ? 'Video call: ' + dato : 'Il link alla video call ti arriva a parte.') +
      (fatt ? '\n\nSe non l\'hai già fatto, mandami i documenti prima della call rispondendo a questa email: senza, lo studio non può partire.' : '\n\nSe hai una planimetria, l\'annuncio o il contratto, tienili a portata di mano.')],
    rinuncia: ['Rinuncia ricevuta', 'Ho ricevuto la tua rinuncia alla consulenza ' + x.Consulenza + ' del ' + q + '.\nDichiarazione: "Recedo dal contratto relativo alla prenotazione ' + x.Codice + '".\nInviata il ' +
      ora + '.\n\nSe hai già pagato, ti scrivo per il rimborso.']
  };
  const fil = {
    firmare: ['Pirma na lang ang kulang', 'Naka-reserve na para sa iyo: ' + q + ' (oras sa Italia), consulenza ' + x.Consulenza + '.\n\nBasahin at pirmahan ang incarico. Ilang minuto lang, ihanda ang documento di identità mo:\n' + firma +
      '\n\nPagkatapos pumirma, magbubukas ang page ng bayad. Confirmed ang appointment kapag dumating na ang bayad.'],
    codici: ['Mga code para sa pirma', dato ? '1. Code para pirmahan ang incarico: ' + dato.c1 + '\n2. Code para aprubahan ang articolo 5 (rinuncia, sospensione e rimborsi): ' + dato.c2 +
      '\n\nValid nang 30 minuto. Kung hindi ikaw ang humingi nito, huwag pansinin ang email na ito at huwag ibigay kahit kanino.' : ''],
    pagare: ['Napirmahan na ang incarico, bayad na lang', 'Naka-attach ang pinirmahang incarico, itago mo ito.\n\nNaka-reserve na para sa iyo: ' + q + ' (oras sa Italia), consulenza ' + x.Consulenza + '.\n\nPara ma-confirm, bayad na ' + euro + ' na lang ang kulang.\n' +
      (link ? 'Magbayad dito: ' + link : 'Ipapadala ko agad ang link para sa bayad.') + '\n\nPagkatanggap ko, makukuha mo ang confirmation na may link ng video call.'],
    questionario: ['Questionario na lang ang kulang', 'Naka-reserve na para sa iyo: ' + q + ' (oras sa Italia), consulenza FATTIBILITÀ. Wala ka pang binabayaran.\n\nSagutan ang questionario para maihanda ko ang analisi:\n' + modulo +
      '\n\nKailangan ko rin ang mga documenti na hawak mo bago ang video call: kung wala, hindi makakapagsimula ang studio.\n\nPagkatapos, pipirmahan mo ang incarico at magbubukas ang page ng bayad. Confirmed ang appointment kapag kumpleto na ang questionario, pirma at bayad.'],
    confermata: ['Confirmed na ang appointment', 'Mag-usap tayo sa ' + q + ' (oras sa Italia).\n\n' + (x.Contatto === 'Telefonata' ? 'Ako ang tatawag sa number na iniwan mo.' : dato ? 'Video call: ' + dato : 'Hiwalay na darating ang link ng video call.') +
      (fatt ? '\n\nKung hindi mo pa nagagawa, ipadala ang mga documenti bago ang call sa pamamagitan ng pag-reply dito: kung wala, hindi makakapagsimula ang studio.' : '\n\nKung may planimetria, annuncio o kontrata ka na, ihanda mo na.')],
    rinuncia: ['Natanggap ang rinuncia', 'Natanggap ko ang rinuncia mo sa consulenza ' + x.Consulenza + ' ng ' + q + '.\nDichiarazione: "Recedo dal contratto relativo alla prenotazione ' + x.Codice + '".\nIpinadala noong ' +
      ora + '.\n\nKung nakabayad ka na, mag-e-email ako tungkol sa rimborso.']
  };
  const t = (tl ? fil : it)[tipo];
  MailApp.sendEmail({
    attachments: allegati || [],
    to: x.Email, name: 'Anywhere Architecture', replyTo: CONFIG.RISPONDI_A, subject: t[0] + ', ' + x.Codice,
    body: 'Ciao!\n\n' + t[1] + (tipo === 'rinuncia' ? '' : '\n\n' + (tl ? 'Hindi makakarating? Policy at rinuncia: ' : 'Non puoi più? Policy e rinuncia: ') + pol +
      (tl ? '\nCode ng booking: ' : '\nCodice prenotazione: ') + x.Codice) + '\n\nKristine\nAnywhere Architecture'
  });
}

function avvisa_(oggetto, testo, allegati) {
  MailApp.sendEmail({ attachments: allegati || [], to: CONFIG.AVVISA || Session.getEffectiveUser().getEmail(), subject: oggetto.replace(/[\r\n]+/g, ' '), body: testo + '\n\nFoglio: ' + file_().getUrl() });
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
