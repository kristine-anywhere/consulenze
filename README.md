# Consulenze

Pagina di prenotazione di Anywhere Architecture: GitHub Pages per le pagine, Apps Script per orari ed email, Google Sheets per le prenotazioni, Google Calendar per gli appuntamenti, Stripe per i pagamenti.

- `index.html`: scelta, caso, contatti, calendario
- `questionario.html`: questionario della FATTIBILITÀ (si apre dal link nell'email)
- `incarico.html`: lettura e firma dell'incarico, con documento di identità e due codici via email
- `rinuncia.html`: policy di rinuncia e no show, recesso
- `fattura.js`: campi e controlli dei dati per la fattura
- `config.js`: indirizzo della Web App
- `apps-script/Codice.gs`: lo script. In cima ci sono orari, prezzi, extra e link di pagamento

## 1. Stripe
Crea quattro link di pagamento: **€ 156**, **€ 195** (sera), **€ 226,20** (weekend e festivi), **€ 364**. In ognuno, come conferma, reindirizza a `https://kristine-anywhere.github.io/consulenze/?pagato=1`. Incollali in `CONFIG.PAGAMENTO`. Per le 3 rate attiva **Klarna** nei metodi di pagamento di Stripe: compare da sola negli stessi link, solo per chi compra come privato. Sul sito non si scrive nulla su Klarna o sulle rate senza i testi approvati da Klarna.

## 2. Script
1. Progetto su [script.google.com](https://script.google.com) con `Codice.gs`. In **Servizi** aggiungi **Google Calendar API**. Fuso orario di Roma nelle impostazioni.
2. Esegui la funzione `prepara` e autorizza. Crea il foglio "Prenotazioni consulenze".
3. **Esegui il deployment > Nuovo deployment > App web**. Esegui come: *Me*. Accesso: *Chiunque*.
4. Copia l'URL che finisce con `/exec` in `config.js`.

Se cambi lo script: **Gestisci deployment > Modifica > Nuova versione**, così l'URL resta lo stesso.

**Database generale.** In **Impostazioni progetto > Proprietà script** aggiungi `DATABASE` con l'id del foglio dello studio. Chi prenota entra in CLIENTI come `lead` e diventa `cliente attuale` quando segni **Pagata**. Se c'è già (stessa email, partita IVA o telefono) la sua riga viene solo completata, mai sovrascritta. Il codice fiscale dei privati va in ANAGRAFICA_RISERVATA. Senza la proprietà il collegamento è spento.

**Incarico.** Il testo sta in `testoIncarico_`. Sede, PEC e polizza si leggono dalla tab CONFIG del database (`INCARICO_SEDE`, `INCARICO_PEC`, `INCARICO_POLIZZA`), insieme a `STUDIO_PIVA`, `STUDIO_CF` e `STUDIO_ORDINE`: qui non si scrivono perché il repository è pubblico. Alla firma lo script registra la riga in LAVORI con il prossimo progressivo `Disc.AA-NN`, salva la prova nella scheda **Incarichi** e manda il PDF a cliente e studio.

## 3. Pagine
**Settings > Pages > Deploy from a branch > main / (root)**. Con il piano gratuito il repository deve essere pubblico.

## Ogni giorno
Quando arriva un pagamento, nel foglio scegli **Pagata**: il cliente riceve conferma, invito e link Meet. **Scaduta** libera l'orario. I dati per la fattura sono nella scheda **Fatture**: emetti quelle con la data in "Pagata il". Dopo 24 ore senza questionario, firma o pagamento ricevi un promemoria.
Quando un cliente firma ricevi due email: una con il PDF dell'incarico, da tenere, e una con il documento di identità. Verifica il documento, scrivi "Sì" nella scheda **Incarichi** e cancella la seconda email anche dal cestino.
Gli impegni segnati "Occupato" in uno qualsiasi dei tuoi calendari Google non sono prenotabili. Gli orari di apertura stanno in `REGOLE`, in cima allo script.

**Ferie o malattia:** crea nel calendario un evento di tutto il giorno, anche su più giorni, con FERIE o MALATTIA nel titolo. Quelle date spariscono dalla pagina. Gli appuntamenti già presi restano: vanno spostati a mano.

## Link utili
- `?lang=tl` apre in taglish
- `?consulenza=smart`, `?consulenza=fattibilita`, `?consulenza=call` preseleziona
- `?da=instagram` registra la provenienza nel foglio

Si possono combinare: `?lang=tl&da=facebook`
