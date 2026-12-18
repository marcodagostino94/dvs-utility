# DVS Utility

## V5.1.7 — Attività mancanti

Nell'elenco Montaggio puntate, le puntate in lavorazione mostrano in rosso le voci ancora da spuntare: lavorazioni, controlli liberi compilati e controlli finali. Le puntate non iniziate e archiviate non mostrano questo riepilogo. La M.O. rimane visibile. Nessuna modifica al database.

## V5.1.6 — Messa in onda nell'elenco montaggio

La data M.O. è visibile in grassetto accanto allo stato nell'elenco Montaggio puntate, anche senza IN LAVORAZIONE e nelle archiviate. Se non compilata, compare M.O. —. Nessuna modifica al database.

## V5.1.5 — Programmi compatti

Riquadri rettangolari con nome a sinistra e logo accanto. I comandi Rinomina programma, Aggiungi/Sostituisci logo e Rimuovi logo sono dentro la pagina del programma, accanto al titolo. Nessuna modifica ai dati esistenti. SQL 008 include la correzione del percorso Storage: chi l'ha già applicata non deve rieseguirlo.

## V5.1.4 — Icona accesso e loghi programmi

Icona originale con chiave rossa nella barra laterale, senza ritocchi. Nella dashboard personale i programmi non mostrano più il simbolo generico: nome in alto a sinistra e logo PNG in basso a destra, proporzioni e trasparenza conservate. Pulsanti Carica logo PNG, Sostituisci PNG e Rimuovi logo (con conferma).

Eseguire SOLO `database/008_program_logos.sql` se l'area personale 007 è già attiva. Aggiunge `logo_path` ai programmi e il bucket privato dedicato `utility-program-logos`, con permessi limitati al proprietario autenticato e abilitato. Non modifica altri bucket o archivi. PNG massimo 2 MB. Le immagini originali non vengono convertite o ridisegnate. Il nuovo logo viene caricato prima di aggiornare il programma; se l'aggiornamento fallisce il vecchio logo resta associato. Le immagini vengono lette con la sessione autenticata, non con URL pubblici; sono disponibili sugli altri Mac accedendo allo stesso account.

Nessuna modifica remota eseguita: SQL e pubblicazione rimangono a cura dell'utente.

## V5.1.3 — Dalla scheda agli strumenti DCP e Loudness

Montaggio puntate: Genera DCP accanto alla spunta DCP apre DCP Puntate per caricare l'EDL. Le coppie IN/OUT complete vengono copiate negli intervalli DA–A da escludere (fino a tre), applicati a ogni EDL selezionato in quel caricamento. Sono modificabili prima di generare. Coppie parziali, invertite o non valide bloccano il trasferimento con un avviso. Il frame rate della scheda viene usato come valore di default in assenza di indicazione nell'EDL; un frame rate esplicito incompatibile impedisce di applicare le esclusioni.

Il trasferimento non modifica il titolo ricavato dall'EDL, gli storici, i DCP già generati o i timecode della scheda. Viene consumato al primo caricamento riuscito, cancellato uscendo dal modulo o tornando alla sua schermata iniziale. Nessun collegamento persistente con i DCP pubblici viene creato.

Analizza accanto a Loudness apre la pagina per caricare il WAV. Se è già presente un altro file, chiede conferma prima di liberare il precedente controllo locale; se è in corso un'analisi/normalizzazione, invita ad attendere. Non avvia l'analisi da solo e non imposta automaticamente le spunte DCP o Loudness OK. Salvataggio della scheda completato prima del cambio pagina. Nessun nuovo SQL.

## V5.1.2 — Timecode a segmenti e ordine PT

Montaggio puntate: tre IN e tre OUT sono suddivisi in H, MM, SS, FR. Tab passa al segmento successivo, Shift+Tab torna indietro. Le cifre singole ricevono lo zero iniziale quando si lascia il campo. I timecode rimangono salvati come HH:MM:SS:FF e i valori già esistenti sono conservati. La durata resta nel suo campo attuale.

Elenco Montaggio puntate e archiviate: ordinamento crescente per numero PT (2 prima di 10), schede senza numero in fondo; a parità di numero, per titolo. Restano i due controlli liberi, IN LAVORAZIONE e l'importazione della 5.1.1. Nessun nuovo SQL.

## Versione 4.6.2 — Miniature nella barra laterale

Le sei immagini originali della home sostituiscono le precedenti icone laterali,
in miniatura da 30 px, senza alterarne la grafica. Quattro quadratini Strumenti
e icona Informazioni invariati. Include i testi home abbassati della 4.6.1.
Nessun nuovo SQL.

## Versione 4.6.1

Testi dei sei pulsanti abbassati di 8 px, mantenendo posizione a sinistra,
dimensioni, immagini, colori e bagliori invariati. Nessun nuovo SQL.

## Versione 4.6 — Pulsanti con immagini

Sei immagini originali fornite dall'utente, senza modifiche, nei pulsanti
I tuoi strumenti. Titolo in alto a sinistra, immagine a destra e tenue alone
coordinato; rimosso Disponibile. Colori, sfondi e funzioni invariati.
Nessun nuovo SQL.

## Versione 4.5.1

Correzione allineamento visivo titoli: margine sinistro comune alla dashboard
e compensazione verticale di 4 px su desktop, senza variazioni delle dimensioni.
Nessun nuovo SQL.

## Versione 4.5 — Allineamento titoli

Baseline dei titoli allineata a I tuoi strumenti tramite un riferimento
tipografico comune, senza modificarne le dimensioni. Nessun nuovo SQL.

## Versione 4.4 — Intestazioni compatte

Rimosse le barre superiori duplicate. Titoli grandi e titoletti verdi
mantengono le dimensioni precedenti, con margine superiore ridotto.
Frecce di navigazione conservate accanto al titolo. Nessun nuovo SQL.

## Versione 4.3 — Sfondo coordinato verde

Sfondo scuro con alone verde uniforme in tutte le sezioni, intestazioni grigie
con il solo nome pagina. Dashboard rinominata I tuoi strumenti nel menu.
Pannelli operativi leggibili e PDF invariati. Nessun nuovo SQL.

## Versione 4.2 — Animazione apertura

Stessa animazione di Planning 50.3 e Workspace 25.1: logo originale,
comparsa progressiva, scritta UTILITY e bagliore verde #32d874.
Tempi ed effetti invariati; supporto Riduci movimento.
Nessuna nuova migrazione SQL rispetto alla versione 4.1.1.

## Versione 4.1.1

Seleziona tutto e Deseleziona tutto nei quattro storici, sia in Senza cartella
sia dentro le cartelle. Durante la ricerca si selezionano solo i risultati visibili.
Nessun SQL aggiuntivo rispetto alla 4.1 (migrazione 006).

## Versione 4.1 — Cartelle negli storici

Prima di pubblicare eseguire database/006_archive_folders.sql nel SQL Editor
del progetto Utility, dopo le precedenti migrazioni. Non elimina dati.

Cartelle per programma separate per Audio, Video, Puntate e Schede Tecniche,
con riquadri grigi e alone verde, blu, rosa o giallo. I documenti esistenti
rimangono in Senza cartella. Elenchi ordinati A–Z, ricerca trasversale,
selezione multipla e Sposta selezionati. Rinominare o eliminare una cartella
non elimina documenti: alla cancellazione tornano in Senza cartella.
Salvataggi e PDF consentono di scegliere una destinazione facoltativa;
per i documenti già archiviati viene preselezionata quella esistente.
Dashboard con icona SVG a quattro quadratini.

Web app/PWA indipendente per gli strumenti interni di Digital Video Service, coordinata graficamente con DVS Planning e DVS Gestionale.

## Versione 4.0

- Storico Schede Tecniche ordinato alfabeticamente per titolo, inclusi i PDF RAI caricati;
- creazione del PDF DCP Puntata consentita anche senza selezionare clip video;
- pacchetto di distribuzione ripulito dai file di test e dagli elementi non utilizzati dall'app.

### Funzioni introdotte nella 3.9

- archivio delle Schede Tecniche PDF ricevute direttamente dalla RAI;
- caricamento singolo o multiplo di PDF fino a 50 MB ciascuno;
- titolo personalizzabile prima dell’archiviazione e modificabile successivamente;
- Storico Schede unificato con distinzione tra schede compilate nell’app e PDF RAI;
- ricerca per titolo o nome del file;
- apertura, download ed eliminazione dei PDF conservati nello Storage Supabase;
- migrazione SQL `005` con tabella metadati, bucket privato, RLS e privilegi espliciti.

- durata generale della puntata ricavata automaticamente dal Record TC dell’EDL;
- la durata va dall’inizio della timeline all’ultimo Record OUT e non viene modificata dagli intervalli esclusi;

- nuovo modulo DCP Puntate con rapporto unico Video + Audio;
- selezione indipendente delle tracce video e musicali;
- esclusione precisa di uno o più intervalli `DA–A` sul Record TC della timeline;
- sottrazione parziale degli intervalli anche quando tagliano una clip o una dissolvenza;
- PDF unico con Immagini e Musiche e salvataggio automatico nello Storico Puntate;
- Storico Puntate separato dagli storici Audio e Video, con ricerca, modifica ed eliminazione;
- importazione multipla EDL anche per le puntate;
- migrazione Supabase con privilegi espliciti per `anon` e `authenticated`.

- Menu laterale coordinato al Planning: stessi tab Liquid Glass, con accento verde Utility.
- voce iniziale del menu rinominata Dashboard, con icona a quattro quadratini;
- importazione simultanea di più EDL Audio o Video, mantenuti come DCP indipendenti;
- titolo, tracce, righe, ricerca Video, salvataggio e PDF separati per ogni EDL importato;
- il pulsante PDF salva automaticamente nello storico soltanto il relativo DCP.

- dashboard principale a riquadri in stile DVS liquid glass;
- colori coordinati per ogni riquadro: verde Audio, blu Video, ciano Loudness, arancione Scheda Tecnica e viola Calcolatrice;
- navigazione desktop e mobile coordinata;
- logo Digital Video originale;
- icona Utility con bagliore verde;
- icona coordinata Utility originale applicata a favicon, iPhone e manifest PWA, con formati derivati dal master PNG 1024 px;
- modulo DCP Audio invariato nella logica e ottimizzato per Mac, iPhone e iPad.
- titolo del DCP modificabile;
- tabella finale senza la colonna tecnica delle tracce;
- storico DCP condiviso tramite Supabase, senza archiviare l'EDL;
- storici DCP Audio e DCP Video separati, ciascuno con ricerca immediata per titolo;
- salvataggio esplicito oppure automatico quando si genera il PDF;
- riapertura, modifica, aggiornamento, eliminazione e nuovo PDF dei DCP salvati.
- home compatta senza scorrimento su desktop;
- accesso immediato a Carica EDL e Storico DCP;
- moduli attivi presenti anche nella navigazione laterale;
- schermata Informazioni coordinata al DVS Planning.
- Calcolatrice Timecode con 24, 25, 30 e 60 fps, operazioni concatenate, DA–A e cronologia;
- DCP Video con selezione tracce, elenco alfabetico, ricerca e selezione delle righe;
- nel DCP Video schermata e PDF dichiarano soltanto i nomi delle clip, senza indicarne la durata;
- il PDF Video include soltanto le righe selezionate, mentre lo storico conserva l'elenco completo;
- storici Audio e Video separati.
- cronologia Timecode immediata: il primo operando e l'operatore compaiono prima del risultato;
- piste DCP Video selezionabili e deselezionabili singolarmente, con conteggio visibile;
- Scheda Tecnica RAI con compilazione moderna, 15 servizi e PDF A4;
- Scheda Tecnica con esito Trasmettibile/Non trasmettibile, TC finale e durata automatica a 25 fps;
- PDF tecnico su una sola pagina A4, con omissione automatica delle righe servizio vuote;
- storico Supabase delle Schede Tecniche con riapertura, modifica, eliminazione e PDF automatico;
- menu Servizio con Anteprima, Programma, Orologio, Barre colore, Neri commerciali, Nero, Intro, Coda finale e Coda finale + fondini;
- Loudness locale per WAV PCM/Float mono e multicanale fino a 8 canali;
- controllo RAI di Program Loudness, Maximum True Peak e LRA;
- waveform reale con avanzamento, normalizzazione manuale e verifica automatica del nuovo WAV;
- esportazione WAV normalizzato a 24 bit / 48 kHz senza invio del file a servizi esterni.

## Moduli

- **DCP Audio**: disponibile.
- **DCP Video**: disponibile.
- **DCP Puntate**: disponibile.
- **Loudness**: disponibile.
- **Scheda Tecnica**: disponibile.
- **Calcolatrice Timecode**: disponibile.

## Funzionamento DCP Audio

1. In Avid Media Composer aprire **Tools → List Tool**.
2. Caricare la sequenza e includere tutte le tracce audio e video.
3. Usare `File_129`, ordinamento `A (Record In)`, handles a `0`.
4. In **Both Picture and Sound** includere Clip Names e Source File Name.
5. In **Sound** attivare Dissolves.
6. Salvare la lista come `.edl` e trascinarla nella Utility.
7. Selezionare le sole tracce musicali e generare il rapporto.

Il file è analizzato localmente nel browser e non viene inviato a un server.
Nel database viene salvato esclusivamente il rapporto DCP elaborato.

## Loudness

Il WAV viene elaborato soltanto nel browser e non viene caricato su Supabase. L'analisi verifica il target RAI `-23 LUFS ± 0,2`, il Maximum True Peak `-2 dBTP` e il limite LRA di `20 LU`. La normalizzazione parte solo dopo la scelta esplicita dell'utente; il file creato viene rianalizzato automaticamente prima del download.

L'esportazione standard è WAV PCM a 24 bit / 48 kHz. I WAV RIFF oltre 4 GB richiedono RF64 e vengono segnalati prima dell'esportazione.

## Scheda Tecnica

La schermata di compilazione genera tramite il comando **PDF** il modello RAI in formato A4. La finestra di sistema consente di salvarlo direttamente come PDF.

## Database storico

Per una nuova installazione, eseguire nel SQL Editor del progetto Supabase dedicato a DVS Utility:

`database/001_dcp_audio_history.sql`

Se la versione Audio era già installata, eseguire una sola volta:

`database/002_dcp_video_history.sql`

Per abilitare lo storico delle Schede Tecniche, eseguire una sola volta:

`database/003_technical_sheets_history.sql`

Per abilitare lo Storico Puntate, eseguire una sola volta:

`database/004_dcp_episode_history.sql`

Per abilitare l’archivio dei PDF delle Schede Tecniche RAI, eseguire una sola volta:

`database/005_technical_pdf_archive.sql`

## Avvio locale

```bash
npm start
```

Aprire `http://localhost:4173`.

## Pubblicazione GitHub Pages

Il progetto è statico e non richiede build. È sufficiente pubblicare la radice del repository tramite GitHub Pages.
# V4.6.3

Icone originali Strumenti e Informazioni nella barra laterale. Controllo aggiornamenti all'apertura, al ritorno in primo piano e al ripristino della connessione; pulsante di ricaricamento esplicito per proteggere il lavoro aperto. Navigazione online non bloccata dalla vecchia pagina in cache; modalità offline mantenuta. Nessun nuovo SQL.

# V5.0

Blocco dello zoom accidentale da doppio tocco/clic, gesture pinch, Ctrl/Command + rotella e scorciatoie zoom gestibili dalla pagina. Scorrimento e clic normali mantenuti, selezione testo nei campi invariata. I comandi di accessibilità e zoom imposti dal browser/sistema possono prevalere sul blocco della pagina. Nessun nuovo SQL.

# V5.1 — Area personale per programmi e puntate

Nuova voce Accedi sopra Informazioni, login email/password riservato agli utenti abilitati, Rimani connesso, recupero password ed Esci. Dashboard personale con programmi, modelli di montaggio per programma e copia delle etichette per ogni nuova scheda. Spunte verdi, audio autore completato/inviato, RX, data M.O., PT, durata, tre IN/OUT, INGESTATA, Loudness OK, note, archivia/ripristina, eliminazione con conferma e Stampa/PDF. Tabella separata PT/RVM eliminati con ricerca e archivio espandibile.

Leggere **ATTIVAZIONE_AREA_PERSONALE.md**. Eseguire solo il nuovo SQL **007_personal_area.sql** e abilitare il proprio account. Nessuna modifica alle tabelle o ai file Supabase esistenti. I moduli precedenti e le loro migrazioni sono conservati. La nuova sessione autenticata è isolata dal client pubblico.

# V5.1.1

Due controlli liberi con testo e X verde, personali per ogni scheda (anche quelle già create), inclusi in stampa. Nell'elenco operativo IN LAVORAZIONE compare in verde al centro solo se il numero PT contiene un valore; non compare in archivio.

Per il vecchio elenco Passato e Presente: scarica separatamente IMPORTA_PASSATO_E_PRESENTE.json, entra nel programma giusto > PT e RVM eliminati > Importa elenco preparato e seleziona il file. Conferma l'importazione. Sono presenti 37 righe (PT 24–60), incluse quelle con solo numero. Le date e tutte le spunte provengono dal foglio Excel. Le righe già presenti con lo stesso numero (anche archiviate) sono saltate senza aggiornamenti. L'operazione non archivia automaticamente e non modifica Montaggio puntate. In caso di interruzione si può riprovare: identificatori deterministici prevengono duplicati delle righe importate. NON caricare il JSON su GitHub: contiene l'elenco di lavoro e va scelto solo nell'app autenticata.

Nessun nuovo SQL rispetto alla V5.1. I campi aggiuntivi usano il payload già presente. Nessuna modifica remota è stata eseguita.

