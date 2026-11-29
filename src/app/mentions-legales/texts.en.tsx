import LegalShell from '@/components/LegalShell'

export function En() {
  return (
    <LegalShell title="Legal notice" updated="23 June 2026" label="Last updated">
      <p><em>Courtesy translation. The French version is the reference text.</em></p>
      <h2>1. Website publisher</h2>
      <p>
        The <strong>Memorabilius</strong> website, available at{' '}
        <a href="https://www.memorabilius.fr">https://www.memorabilius.fr</a>, is published by:
      </p>
      <ul>
        <li><strong>Status:</strong> Private individual</li>
        <li><strong>Name:</strong> Killian BAJONI</li>
        <li><strong>Address:</strong> 20 Boulevard Pater, 59300 Valenciennes, France</li>
        <li><strong>Email:</strong> contact@memorabilius.fr</li>
      </ul>

      <h2>2. Publication director</h2>
      <p>Killian BAJONI, as publisher.</p>

      <h2>3. Hosting</h2>
      <p>The application and data are hosted by the following providers:</p>
      <p>
        <strong>Application hosting (front end and server functions):</strong><br />
        Vercel Inc. — 340 S Lemon Ave #4133, Walnut, CA 91789, United States —{' '}
        <a href="https://vercel.com">vercel.com</a>
      </p>
      <p>
        <strong>Database hosting, image storage and authentication:</strong><br />
        Supabase, Inc. — 970 Toa Payoh North, #07-04, Singapore 318992 —{' '}
        <a href="https://supabase.com">supabase.com</a><br />
        <em>Data hosting region: European Union.</em>
      </p>
      <p>
        <strong>Domain name:</strong><br />
        LWS (Ligne Web Services) — <a href="https://www.lws.fr">lws.fr</a>
      </p>

      <h2>4. Intellectual property</h2>
      <p>
        The structure of the site, its design, its texts and its own graphic elements are the property of
        the publisher, unless otherwise stated.
      </p>
      <p>
        The <strong>brand names, logos, artwork and card designations</strong> (in particular Panini,
        Topps, Upper Deck, Fleer, Donruss, Bowman, Pokémon, etc.), as well as the names and images of
        players and leagues (NBA, NFL, MLB, NHL…), remain the exclusive property of their respective
        owners. Memorabilius is <strong>neither affiliated with, sponsored by nor endorsed by</strong>{' '}
        these brands, leagues or manufacturers. These elements appear only for the purpose of identifying
        and cataloguing collectible cards within users’ collections.
      </p>

      <h2>5. Content published by users</h2>
      <p>
        The images and card information added by users are their sole responsibility (see the{' '}
        <a href="/cgu">Terms of Use</a>). To request the removal of any content, write to:
        contact@memorabilius.fr.
      </p>

      <h2>6. Personal data</h2>
      <p>
        The processing of personal data is described in the{' '}
        <a href="/confidentialite">Privacy Policy</a>.
      </p>

      <h2>7. Contact</h2>
      <p>For any question about the site: contact@memorabilius.fr.</p>
    </LegalShell>
  )
}
