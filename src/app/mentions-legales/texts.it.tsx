import LegalShell from '@/components/LegalShell'

export function It() {
  return (
    <LegalShell title="Note legali" updated="23 giugno 2026" label="Ultimo aggiornamento">
      <p><em>Traduzione a titolo informativo. Il testo di riferimento è la versione francese.</em></p>
      <h2>1. Editore del sito</h2>
      <p>
        Il sito <strong>Memorabilius</strong>, accessibile all’indirizzo{' '}
        <a href="https://www.memorabilius.fr">https://www.memorabilius.fr</a>, è edito da:
      </p>
      <ul>
        <li><strong>Stato:</strong> Persona fisica</li>
        <li><strong>Nome:</strong> Killian BAJONI</li>
        <li><strong>Indirizzo:</strong> 20 Boulevard Pater, 59300 Valenciennes, Francia</li>
        <li><strong>Email:</strong> contact@memorabilius.fr</li>
      </ul>

      <h2>2. Direttore della pubblicazione</h2>
      <p>Killian BAJONI, in qualità di editore.</p>

      <h2>3. Hosting</h2>
      <p>L’applicazione e i dati sono ospitati dai seguenti fornitori:</p>
      <p>
        <strong>Hosting dell’applicazione (front-end e funzioni server):</strong><br />
        Vercel Inc. — 340 S Lemon Ave #4133, Walnut, CA 91789, Stati Uniti —{' '}
        <a href="https://vercel.com">vercel.com</a>
      </p>
      <p>
        <strong>Hosting del database, archiviazione delle immagini e autenticazione:</strong><br />
        Supabase, Inc. — 970 Toa Payoh North, #07-04, Singapore 318992 —{' '}
        <a href="https://supabase.com">supabase.com</a><br />
        <em>Regione di hosting dei dati: Unione Europea.</em>
      </p>
      <p>
        <strong>Nome di dominio:</strong><br />
        LWS (Ligne Web Services) — <a href="https://www.lws.fr">lws.fr</a>
      </p>

      <h2>4. Proprietà intellettuale</h2>
      <p>
        La struttura del sito, il suo design, i suoi testi e i suoi elementi grafici propri sono di
        proprietà dell’editore, salvo diversa indicazione.
      </p>
      <p>
        I <strong>nomi dei marchi, i loghi, le immagini e le denominazioni delle carte</strong> (in
        particolare Panini, Topps, Upper Deck, Fleer, Donruss, Bowman, Pokémon, ecc.), così come i nomi e
        le immagini dei giocatori e delle leghe (NBA, NFL, MLB, NHL…), restano di proprietà esclusiva dei
        rispettivi titolari. Memorabilius <strong>non è affiliato, sponsorizzato né approvato</strong> da
        tali marchi, leghe o produttori. Questi elementi compaiono solo ai fini dell’identificazione e
        della catalogazione delle carte da collezione all’interno delle collezioni degli utenti.
      </p>

      <h2>5. Contenuti pubblicati dagli utenti</h2>
      <p>
        Le immagini e le informazioni sulle carte aggiunte dagli utenti sono di loro esclusiva
        responsabilità (vedi le <a href="/cgu">Condizioni Generali d’Uso</a>). Per richiedere la rimozione
        di un contenuto, scrivere a: contact@memorabilius.fr.
      </p>

      <h2>6. Dati personali</h2>
      <p>
        Il trattamento dei dati personali è descritto nell’{' '}
        <a href="/confidentialite">Informativa sulla privacy</a>.
      </p>

      <h2>7. Contatti</h2>
      <p>Per qualsiasi domanda relativa al sito: contact@memorabilius.fr.</p>
    </LegalShell>
  )
}
