import LegalShell from '@/components/LegalShell'

export function Es() {
  return (
    <LegalShell title="Aviso legal" updated="23 de junio de 2026" label="Última actualización">
      <p><em>Traducción a título informativo. El texto de referencia es la versión francesa.</em></p>
      <h2>1. Editor del sitio</h2>
      <p>
        El sitio <strong>Memorabilius</strong>, accesible en{' '}
        <a href="https://www.memorabilius.fr">https://www.memorabilius.fr</a>, es editado por:
      </p>
      <ul>
        <li><strong>Estatus:</strong> Particular</li>
        <li><strong>Nombre:</strong> Killian BAJONI</li>
        <li><strong>Dirección:</strong> 20 Boulevard Pater, 59300 Valenciennes, Francia</li>
        <li><strong>Email:</strong> contact@memorabilius.fr</li>
      </ul>

      <h2>2. Director de la publicación</h2>
      <p>Killian BAJONI, en su calidad de editor.</p>

      <h2>3. Alojamiento</h2>
      <p>La aplicación y los datos están alojados por los siguientes proveedores:</p>
      <p>
        <strong>Alojamiento de la aplicación (front-end y funciones de servidor):</strong><br />
        Vercel Inc. — 340 S Lemon Ave #4133, Walnut, CA 91789, Estados Unidos —{' '}
        <a href="https://vercel.com">vercel.com</a>
      </p>
      <p>
        <strong>Alojamiento de la base de datos, almacenamiento de imágenes y autenticación:</strong><br />
        Supabase, Inc. — 970 Toa Payoh North, #07-04, Singapur 318992 —{' '}
        <a href="https://supabase.com">supabase.com</a><br />
        <em>Región de alojamiento de los datos: Unión Europea.</em>
      </p>
      <p>
        <strong>Nombre de dominio:</strong><br />
        LWS (Ligne Web Services) — <a href="https://www.lws.fr">lws.fr</a>
      </p>

      <h2>4. Propiedad intelectual</h2>
      <p>
        La estructura del sitio, su diseño, sus textos y sus elementos gráficos propios son propiedad del
        editor, salvo mención en contrario.
      </p>
      <p>
        Los <strong>nombres de marcas, logotipos, imágenes y denominaciones de cartas</strong> (en
        particular Panini, Topps, Upper Deck, Fleer, Donruss, Bowman, Pokémon, etc.), así como los nombres
        e imágenes de los jugadores y de las ligas (NBA, NFL, MLB, NHL…), siguen siendo propiedad
        exclusiva de sus respectivos titulares. Memorabilius <strong>no está afiliado, patrocinado ni
        respaldado</strong> por estas marcas, ligas o fabricantes. Estos elementos aparecen únicamente con
        fines de identificación y catalogación de cartas coleccionables dentro de las colecciones de los
        usuarios.
      </p>

      <h2>5. Contenido publicado por los usuarios</h2>
      <p>
        Las imágenes e información de cartas añadidas por los usuarios son de su exclusiva
        responsabilidad (véanse las <a href="/cgu">Condiciones Generales de Uso</a>). Para solicitar la
        retirada de un contenido, escribe a: contact@memorabilius.fr.
      </p>

      <h2>6. Datos personales</h2>
      <p>
        El tratamiento de los datos personales se describe en la{' '}
        <a href="/confidentialite">Política de privacidad</a>.
      </p>

      <h2>7. Contacto</h2>
      <p>Para cualquier pregunta sobre el sitio: contact@memorabilius.fr.</p>
    </LegalShell>
  )
}
