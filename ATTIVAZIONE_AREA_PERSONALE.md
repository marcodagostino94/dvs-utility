# Utility V5.1 — Attivazione area personale

## Aggiornamento V5.1.4: loghi dei programmi

Se hai già attivato l'area personale con 007, esegui **solo `database/008_program_logos.sql`** nel SQL Editor del progetto Utility. Non occorre rieseguire 001–007 né ricreare l'account. Il nuovo SQL aggiunge una colonna ai programmi e un bucket privato dedicato ai loghi; non tocca PDF, DCP e altri archivi.

Dopo la pubblicazione, nell'Area personale premi **Carica logo PNG** sul programma desiderato e seleziona un PNG fino a 2 MB. Il nome resta in alto a sinistra e il logo appare in basso a destra senza deformazioni. Puoi sostituirlo o rimuoverlo; rimuovere un logo non cancella il programma o le schede. L'immagine viene salvata su Supabase, non solo nel browser. Nessuna immagine di programma è incorporata nei file pubblici dell'app.

Se parti da zero, segui prima i passaggi 007 sotto, poi esegui 008.

Questa versione aggiunge funzioni: non migra, modifica o elimina i dati dei moduli pubblici. Non importa automaticamente i due Excel, che sono stati usati come riferimento. Montaggio e PT/RVM eliminati hanno record indipendenti, anche all'interno dello stesso programma.

## 1. Nuove tabelle

Nel progetto Supabase **DVS Utility**, apri SQL Editor e avvia una nuova query.
Incolla ed esegui SOLO `database/007_personal_area.sql`.
Non occorre rieseguire 001–006. Il file 007 crea esclusivamente:

- utility_personal_members (account ammessi);
- utility_personal_programs (programmi e modelli);
- utility_personal_sheets (schede con copia del modello);
- utility_personal_deletions (elenco indipendente PT/RVM).

Non tocca Storage, PDF, DCP, cartelle o storici già esistenti. Si può rieseguire 007: le tabelle esistenti vengono conservate e solo le sue policy dedicate vengono ricreate.

## 2. Crea il tuo account

In Authentication > Users usa Add user > Create new user.
Inserisci la tua email e una password robusta. Abilita Auto Confirm User se presente.
Non usare come password quella del database. Non inserire mai service_role o secret key nell'app.
Se hai già il tuo utente in QUESTO progetto, riutilizzalo. Gli account degli altri progetti Supabase non si trasferiscono automaticamente.

Copia l'UUID del tuo utente. In una nuova query SQL esegui, sostituendo il segnaposto:

```sql
insert into public.utility_personal_members(user_id)
values ('INCOLLA_QUI_UUID_UTENTE')
on conflict do nothing;
```

Solo gli account presenti in questa tabella possono accedere ai nuovi dati, e ciascuno vede solo i propri. Non c'è registrazione pubblica nell'app. In Authentication > Sign In / Providers disattiva l'opzione di creazione di nuovi account (Allow new users to sign up), se abilitata. Non disabilitare il login email/password.

## 3. Recupero password

In Authentication > URL Configuration imposta Site URL:
`https://marcodagostino94.github.io/dvs-utility/`

Aggiungi lo stesso indirizzo ai Redirect URLs consentiti. Non servono wildcard.
L'app gestisce il link di recupero con la schermata Nuova password.
La consegna email dipende dalla configurazione email/SMTP di Supabase. Se le email non arrivano, controlla il servizio email del progetto; puoi gestire l'account anche dal pannello Supabase.

## 4. Pubblica

Sostituisci i file nella copia locale del repository, poi Commit e Push tramite GitHub Desktop.
Lo ZIP contiene i file direttamente nella cartella principale. Non copiare una sottocartella aggiuntiva.
Attendi il completamento della pubblicazione GitHub Pages.
Apri Utility, accetta l'aggiornamento se proposto e controlla **v5.1**.

## 5. Primo utilizzo

- Accedi dalla barra laterale sopra Informazioni (su mobile: pulsante nella pagina Informazioni).
- Rimani connesso mantiene la sessione su questo dispositivo; senza spunta la sessione usa la memoria della finestra/sessione browser. Su Mac condivisi usa sempre Esci al termine: alcuni browser ripristinano le sessioni delle finestre.
- Crea un programma, per esempio PASSATO E PRESENTE.
- Montaggio puntate mostra subito l'elenco operativo. Premi Nuova scheda: al primo utilizzo si apre Configura scheda. Puoi usare il modello suggerito, rinominare/ordinare/eliminare le voci e salvare. I campi vuoti vengono ignorati.
- Modificare un modello influenza solo le schede create successivamente in quel programma. Ogni scheda conserva le proprie etichette anche in archivio.
- Le modifiche alle schede e all'elenco PT/RVM vengono salvate automaticamente. Attendi **Salvato**. Un errore resta visibile: ripristina la connessione e premi Riprova. Non chiudere l'app con dati non salvati.
- RX è testo libero per più date. M.O. è una data manuale. Timecode e durata usano HH:MM:SS:FF e il frame rate scelto (default 25). Tre IN e tre OUT sono memorizzati separatamente, senza calcoli automatici.
- Audio autore completato/inviato sono due controlli indipendenti. Loudness è una conferma manuale OK e non avvia il misuratore. INGEST mostra INGESTATA in rosso, anche nell'elenco archiviato.
- Archivia nasconde la scheda dall'elenco operativo. Da Archiviate puoi aprirla, stamparla, ripristinarla o eliminarla con conferma.
- Stampa / PDF genera la scheda senza menu, con titolo grande in grassetto e sottotitolo più piccolo normale. Con molti controlli o note lunghe può occupare più pagine: non viene tagliata per forzare un singolo A4.
- PT e RVM eliminati è una tabella con dati propri. Ogni spunta registra il lavoro effettuato: NON cancella file. Il pulsante Archivia nasconde una riga; la freccia Archiviate le mostra e permette il ripristino. Elimina rimuove solo quel record, dopo conferma.

## Controllo consigliato prima di usarla per lavoro

Crea un programma e una scheda di prova, cambia alcune spunte, verifica il messaggio Salvato e riapri la scheda. Modifica il modello e controlla che la vecchia scheda rimanga invariata. Prova archivia/ripristina e Stampa/PDF. Verifica un DCP pubblico già esistente: gli archivi precedenti devono essere gli stessi.

Le autorizzazioni e il login reale richiedono l'attivazione nel TUO progetto; non sono stati modificati da remoto né sono stati caricati dati di prova nel database.
