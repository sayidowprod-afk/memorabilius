import LegalShell from '@/components/LegalShell'

export function It() {
  return (
    <LegalShell title="Informativa sulla privacy" updated="12 agosto 2026" label="Ultimo aggiornamento">
      <p><em>Traduzione a titolo informativo. Il testo di riferimento è la versione francese.</em></p>
      <p>
        La presente informativa spiega come <strong>Memorabilius</strong>{' '}
        (<a href="https://www.memorabilius.fr">https://www.memorabilius.fr</a>) raccoglie, utilizza e protegge i
        dati personali dei suoi utenti, in conformità al Regolamento Generale sulla Protezione dei Dati
        (GDPR – UE 2016/679) e alla legge francese «Informatique et Libertés».
      </p>
      <p>
        Questa informativa si applica al <strong>sito web</strong> e all’<strong>applicazione mobile Android</strong>{' '}
        «Memorabilius – Card Collector» disponibile su Google Play.
      </p>

      <h2>1. Titolare del trattamento</h2>
      <p>
        Il titolare del trattamento è l’editore del sito (vedi le{' '}
        <a href="/mentions-legales">Note legali</a>): Killian BAJONI, 20 Boulevard Pater 59300
        Valenciennes, Francia, contattabile all’indirizzo contact@memorabilius.fr.
      </p>

      <h2>2. Dati che raccogliamo</h2>
      <table>
        <thead>
          <tr><th>Categoria</th><th>Dati interessati</th><th>Origine</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>Account &amp; identificazione</strong></td><td>Indirizzo email, nome visualizzato (username), password (conservata cifrata), avatar</td><td>Forniti dall’utente al momento della registrazione</td></tr>
          <tr><td><strong>Profilo</strong></td><td>Descrizione, link pubblici, preferenze di lingua, link a un file CSV della collezione (facoltativo)</td><td>Forniti dall’utente</td></tr>
          <tr><td><strong>Contenuto della collezione</strong></td><td>Immagini delle carte (fronte/retro), informazioni sulle carte (giocatore, anno, marchio, set, variante, numerazione…), classificazione in collezioni/setlist</td><td>Aggiunti dall’utente</td></tr>
          <tr><td><strong>Fotocamera (app mobile)</strong></td><td>Flusso della fotocamera utilizzato solo in tempo reale per scansionare le carte. Nessuna immagine viene salvata senza un’azione esplicita dell’utente.</td><td>Accesso concesso dall’utente su richiesta</td></tr>
          <tr><td><strong>Scambi &amp; comunicazioni</strong></td><td>Messaggi tra utenti, annunci di scambio (trades), partecipazioni a eventi</td><td>Generati dall’utente</td></tr>
          <tr><td><strong>Consegna tra membri</strong></td><td>Nome del destinatario, indirizzo postale o punto di ritiro, telefono (facoltativo), corriere scelto, numero di tracciamento. Visibili solo all’acquirente e al venditore interessati; <strong>cancellati dopo 30 giorni</strong> dalla consegna o dall’annullamento della richiesta.</td><td>Forniti dall’acquirente al momento di una richiesta di consegna</td></tr>
          <tr><td><strong>Vendite e spedizioni di gradazione (facoltativo)</strong></td><td>Le vendite che inserisci in «Le mie vendite» (carta, prezzo, spese, acquirente, costo d’acquisto) e le spedizioni che segui in «Monitoraggio gradazione» (società, n. di pratica, date, costo, carte, voti ottenuti). Visibili solo a te, modificabili e cancellabili in qualsiasi momento; cancellate con il tuo account.</td><td>Inseriti da te</td></tr>
          <tr><td><strong>Account eBay collegato (facoltativo)</strong></td><td>Se colleghi il tuo account eBay a «I miei acquisti»: il tuo identificativo eBay, un token di accesso in <strong>sola lettura</strong> (conservato cifrato, mai visibile) e l’elenco delle tue offerte, acquisti (titolo, foto, prezzo, venditore, date di pagamento e spedizione), articoli osservati e vendite (titolo, acquirente, importi, spese, date). La tua password eBay non viene mai trasmessa a Memorabilius, che non effettua alcuna offerta né acquisto. Puoi scollegare e cancellare in qualsiasi momento da «I miei acquisti»; cancellazione automatica se chiudi il tuo account eBay.</td><td>Importati da eBay, su tua richiesta</td></tr>
          <tr><td><strong>Dati tecnici</strong></td><td>Dati di connessione, cookie di sessione, log tecnici necessari al funzionamento e alla sicurezza</td><td>Raccolti automaticamente</td></tr>
        </tbody>
      </table>
      <p>
        <strong>Non raccogliamo</strong> dati sensibili (salute, opinioni, ecc.) e non richiediamo{' '}
        <strong>alcun dato bancario</strong>: il sito non effettua pagamenti online con gli utenti.
      </p>

      <h2>3. Finalità e basi giuridiche</h2>
      <table>
        <thead>
          <tr><th>Finalità</th><th>Base giuridica</th></tr>
        </thead>
        <tbody>
          <tr><td>Creazione e gestione dell’account utente</td><td>Esecuzione del contratto (Condizioni)</td></tr>
          <tr><td>Visualizzazione e gestione della collezione di carte</td><td>Esecuzione del contratto (Condizioni)</td></tr>
          <tr><td>Messa in contatto tra collezionisti (scambi, messaggi, elenco)</td><td>Esecuzione del contratto / legittimo interesse</td></tr>
          <tr><td>Analisi automatica delle immagini delle carte per precompilare le informazioni</td><td>Esecuzione del contratto (su richiesta dell’utente)</td></tr>
          <tr><td>Sicurezza, prevenzione degli abusi, corretto funzionamento</td><td>Legittimo interesse</td></tr>
          <tr><td>Misurazione del pubblico (statistiche anonime, senza cookie)</td><td>Legittimo interesse</td></tr>
        </tbody>
      </table>

      <h2>4. Destinatari e responsabili del trattamento</h2>
      <p>
        I tuoi dati <strong>non vengono mai venduti</strong>. Possono essere trattati dai seguenti
        responsabili tecnici, esclusivamente per il funzionamento del servizio:
      </p>
      <ul>
        <li><strong>Supabase, Inc.</strong> — hosting del database, delle immagini e dell’autenticazione. <em>Regione: Unione Europea.</em></li>
        <li><strong>Vercel Inc.</strong> — hosting dell’applicazione ed esecuzione delle funzioni server (Stati Uniti).</li>
        <li><strong>Google LLC (API Gemini)</strong> — analisi automatica delle <strong>immagini delle carte</strong> inviate dall’utente per estrarne le informazioni (giocatore, set, variante…). Vengono trasmesse solo le immagini delle carte sottoposte ad analisi. Lo stesso vale, su tua richiesta, per gli <strong>screenshot degli ordini</strong> (ad esempio Vinted) che aggiungi in «I miei acquisti»: servono solo a leggere titolo, importi e data e non vengono conservati da Memorabilius.</li>
        <li><strong>Anthropic PBC (API Claude)</strong> — analisi automatica delle <strong>immagini delle carte</strong> inviate dall’utente per estrarne le informazioni (giocatore, set, variante…), in aggiunta a Google o al suo posto. Vengono trasmesse solo le immagini delle carte sottoposte ad analisi (fronte e, se presente, retro), senza il tuo nome né il tuo identificativo.</li>
        <li><strong>eBay</strong> — stima indicativa del valore delle carte. Vengono trasmesse solo <strong>parole chiave di ricerca</strong> (nome della carta, anno, set…); <strong>nessun dato personale identificativo</strong> viene inviato.</li>
        <li><strong>eBay (account collegato, facoltativo)</strong> — se colleghi il tuo account a «I miei acquisti», Memorabilius legge le tue offerte, acquisti, articoli osservati e vendite su eBay, in sola lettura, con la tua autorizzazione data direttamente su eBay.</li>
      </ul>

      <h2>5. Trasferimenti al di fuori dell’Unione Europea</h2>
      <p>
        Alcuni responsabili (Vercel, Google, Anthropic) sono situati negli Stati Uniti. Tali trasferimenti sono
        coperti dalle garanzie adeguate previste dal GDPR (clausole contrattuali tipo e/o certificazione
        Data Privacy Framework). Per quanto possibile, i dati di base sono ospitati in una regione
        dell’<strong>Unione Europea</strong> presso Supabase.
      </p>

      <h2>6. Periodo di conservazione</h2>
      <ul>
        <li><strong>Dati dell’account e della collezione:</strong> conservati finché l’account è attivo.</li>
        <li><strong>Dopo l’eliminazione dell’account:</strong> cancellazione dei dati entro 30 giorni, salvo obbligo di legge di conservazione.</li>
        <li><strong>Log tecnici:</strong> 12 mesi al massimo.</li>
      </ul>

      <h2>7. I tuoi diritti</h2>
      <p>Ai sensi del GDPR, hai i seguenti diritti:</p>
      <ul>
        <li><strong>Accesso</strong> ai tuoi dati</li>
        <li><strong>Rettifica</strong> dei dati inesatti</li>
        <li><strong>Cancellazione</strong> («diritto all’oblio»)</li>
        <li><strong>Portabilità</strong> dei tuoi dati</li>
        <li><strong>Opposizione</strong> e <strong>limitazione</strong> del trattamento</li>
        <li><strong>Revoca del consenso</strong> in qualsiasi momento (quando costituisce la base giuridica)</li>
      </ul>
      <p>
        Per esercitare questi diritti, contatta: <strong>contact@memorabilius.fr</strong>. Una parte di
        queste azioni (modifica del profilo, eliminazione dell’account) è disponibile anche direttamente
        dalla tua area personale.
      </p>
      <p>
        Puoi in qualsiasi momento presentare un reclamo alla <strong>CNIL</strong>{' '}
        (<a href="https://www.cnil.fr">www.cnil.fr</a>) se ritieni che i tuoi diritti non siano rispettati.
      </p>

      <h2>8. Cookie</h2>
      <p>Il sito utilizza:</p>
      <ul>
        <li><strong>Cookie strettamente necessari</strong>: gestione della sessione e dell’autenticazione. Non richiedono consenso.</li>
      </ul>
      <p>
        <strong>Non viene utilizzato alcun cookie pubblicitario o di tracciamento di terzi</strong>, quindi
        il sito non mostra un banner di consenso ai cookie.
      </p>

      <h2>9. Sicurezza</h2>
      <p>
        Le password sono conservate in forma cifrata. L’accesso ai dati è protetto da meccanismi di
        autenticazione e da regole di accesso a livello di database. Poiché nessuna trasmissione su
        Internet è completamente sicura, non si può garantire una sicurezza assoluta.
      </p>

      <h2>10. Minori</h2>
      <p>
        Il servizio non è destinato ai minori di 15 anni senza l’autorizzazione del titolare della
        responsabilità genitoriale, in conformità alla normativa francese.
      </p>

      <h2>11. Modifiche</h2>
      <p>
        La presente informativa può essere aggiornata. La data dell’ultimo aggiornamento figura in alto nel
        documento. In caso di modifica sostanziale, gli utenti saranno informati con mezzi adeguati.
      </p>

      <h2>12. Contatti</h2>
      <p>Per qualsiasi domanda sui tuoi dati: <strong>contact@memorabilius.fr</strong>.</p>
    </LegalShell>
  )
}
