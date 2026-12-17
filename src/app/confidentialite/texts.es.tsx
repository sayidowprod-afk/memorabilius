import LegalShell from '@/components/LegalShell'

export function Es() {
  return (
    <LegalShell title="Política de privacidad" updated="12 de agosto de 2026" label="Última actualización">
      <p><em>Traducción a título informativo. El texto de referencia es la versión francesa.</em></p>
      <p>
        Esta política explica cómo <strong>Memorabilius</strong>{' '}
        (<a href="https://www.memorabilius.fr">https://www.memorabilius.fr</a>) recoge, utiliza y protege los
        datos personales de sus usuarios, de conformidad con el Reglamento General de Protección de Datos
        (RGPD – UE 2016/679) y la ley francesa «Informatique et Libertés».
      </p>
      <p>
        Esta política se aplica al <strong>sitio web</strong> y a la <strong>aplicación móvil Android</strong>{' '}
        «Memorabilius – Card Collector» disponible en Google Play.
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <p>
        El responsable del tratamiento es el editor del sitio (véase el{' '}
        <a href="/mentions-legales">Aviso legal</a>): Killian BAJONI, 20 Boulevard Pater 59300
        Valenciennes, Francia, localizable en contact@memorabilius.fr.
      </p>

      <h2>2. Datos que recogemos</h2>
      <table>
        <thead>
          <tr><th>Categoría</th><th>Datos afectados</th><th>Origen</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>Cuenta &amp; identificación</strong></td><td>Dirección de email, nombre visible (usuario), contraseña (almacenada cifrada), avatar</td><td>Facilitados por el usuario al registrarse</td></tr>
          <tr><td><strong>Perfil</strong></td><td>Descripción, enlaces públicos, preferencias de idioma, enlace a un archivo CSV de colección (opcional)</td><td>Facilitados por el usuario</td></tr>
          <tr><td><strong>Contenido de la colección</strong></td><td>Imágenes de cartas (anverso/reverso), información de las cartas (jugador, año, marca, set, variación, numeración…), clasificación en colecciones/setlists</td><td>Añadidos por el usuario</td></tr>
          <tr><td><strong>Cámara (app móvil)</strong></td><td>Flujo de cámara utilizado únicamente en tiempo real para escanear cartas. No se guarda ninguna imagen sin una acción explícita del usuario.</td><td>Acceso concedido por el usuario cuando se solicita</td></tr>
          <tr><td><strong>Intercambios &amp; comunicaciones</strong></td><td>Mensajes entre usuarios, anuncios de intercambio (trades), participación en eventos</td><td>Generados por el usuario</td></tr>
          <tr><td><strong>Entrega entre miembros</strong></td><td>Nombre del destinatario, dirección postal o punto de recogida, teléfono (opcional), transportista elegido, número de seguimiento. Visibles únicamente para el comprador y el vendedor implicados; <strong>borrados a los 30 días</strong> de la entrega o de la cancelación de la solicitud.</td><td>Facilitados por el comprador al solicitar una entrega</td></tr>
          <tr><td><strong>Ventas y envíos de gradación (opcional)</strong></td><td>Las ventas que introduces en «Mis ventas» (carta, precio, gastos, comprador, coste de compra) y los envíos que sigues en «Seguimiento de gradación» (empresa, n.º de expediente, fechas, coste, cartas, notas obtenidas). Visibles solo para ti, modificables y eliminables en cualquier momento; borrados con tu cuenta.</td><td>Introducidos por ti</td></tr>
          <tr><td><strong>Cuenta de eBay vinculada (opcional)</strong></td><td>Si vinculas tu cuenta de eBay a «Mis compras»: tu identificador de eBay, un token de acceso de <strong>solo lectura</strong> (almacenado cifrado, nunca visible) y la lista de tus pujas, compras (título, foto, precio, vendedor, fechas de pago y de envío), artículos seguidos y ventas (título, comprador, importes, gastos, fechas). Tu contraseña de eBay nunca se transmite a Memorabilius, que no realiza ninguna puja ni compra. Puedes desconectar y borrar en cualquier momento desde «Mis compras»; borrado automático si cierras tu cuenta de eBay.</td><td>Importados desde eBay, a petición tuya</td></tr>
          <tr><td><strong>Datos técnicos</strong></td><td>Datos de conexión, cookies de sesión, registros técnicos necesarios para el funcionamiento y la seguridad</td><td>Recogidos automáticamente</td></tr>
        </tbody>
      </table>
      <p>
        <strong>No recogemos</strong> datos sensibles (salud, opiniones, etc.) y no solicitamos{' '}
        <strong>ningún dato bancario</strong>: el sitio no realiza pagos en línea con los usuarios.
      </p>

      <h2>3. Finalidades y bases jurídicas</h2>
      <table>
        <thead>
          <tr><th>Finalidad</th><th>Base jurídica</th></tr>
        </thead>
        <tbody>
          <tr><td>Creación y gestión de la cuenta de usuario</td><td>Ejecución del contrato (Condiciones)</td></tr>
          <tr><td>Visualización y gestión de la colección de cartas</td><td>Ejecución del contrato (Condiciones)</td></tr>
          <tr><td>Contacto entre coleccionistas (intercambios, mensajes, directorio)</td><td>Ejecución del contrato / interés legítimo</td></tr>
          <tr><td>Análisis automático de imágenes de cartas para rellenar previamente la información</td><td>Ejecución del contrato (a petición del usuario)</td></tr>
          <tr><td>Seguridad, prevención de abusos, buen funcionamiento</td><td>Interés legítimo</td></tr>
          <tr><td>Medición de audiencia (estadísticas anónimas, sin cookies)</td><td>Interés legítimo</td></tr>
        </tbody>
      </table>

      <h2>4. Destinatarios y encargados del tratamiento</h2>
      <p>
        Tus datos <strong>nunca se venden</strong>. Pueden ser tratados por los siguientes encargados
        técnicos, estrictamente para el funcionamiento del servicio:
      </p>
      <ul>
        <li><strong>Supabase, Inc.</strong> — alojamiento de la base de datos, de las imágenes y de la autenticación. <em>Región: Unión Europea.</em></li>
        <li><strong>Vercel Inc.</strong> — alojamiento de la aplicación y ejecución de las funciones de servidor (Estados Unidos).</li>
        <li><strong>Google LLC (API Gemini)</strong> — análisis automático de las <strong>imágenes de cartas</strong> enviadas por el usuario para extraer la información (jugador, set, variación…). Solo se transmiten las imágenes de cartas sometidas a análisis. Lo mismo ocurre, a petición tuya, con las <strong>capturas de pantalla de pedidos</strong> (por ejemplo, Vinted) que añades en «Mis compras»: solo sirven para leer el título, los importes y la fecha, y Memorabilius no las conserva.</li>
        <li><strong>Anthropic PBC (API Claude)</strong> — análisis automático de las <strong>imágenes de cartas</strong> enviadas por el usuario para extraer la información (jugador, set, variación…), además de Google o en su lugar. Solo se transmiten las imágenes de cartas sometidas a análisis (anverso y, en su caso, reverso), sin tu nombre ni tu identificador.</li>
        <li><strong>eBay</strong> — estimación orientativa del valor de las cartas. Solo se transmiten <strong>palabras clave de búsqueda</strong> (nombre de la carta, año, set…); <strong>no se envía ningún dato personal identificativo</strong>.</li>
        <li><strong>eBay (cuenta vinculada, opcional)</strong> — si vinculas tu cuenta a «Mis compras», Memorabilius lee tus pujas, compras, artículos seguidos y ventas en eBay, en solo lectura, con tu autorización dada directamente en eBay.</li>
      </ul>

      <h2>5. Transferencias fuera de la Unión Europea</h2>
      <p>
        Algunos encargados (Vercel, Google, Anthropic) están situados en Estados Unidos. Estas transferencias están
        amparadas por las garantías adecuadas previstas por el RGPD (cláusulas contractuales tipo y/o
        certificación del Data Privacy Framework). En la medida de lo posible, los datos básicos se alojan
        en una región de la <strong>Unión Europea</strong> en Supabase.
      </p>

      <h2>6. Plazo de conservación</h2>
      <ul>
        <li><strong>Datos de cuenta y de colección:</strong> se conservan mientras la cuenta esté activa.</li>
        <li><strong>Tras la eliminación de la cuenta:</strong> eliminación de los datos en un plazo de 30 días, salvo obligación legal de conservación.</li>
        <li><strong>Registros técnicos:</strong> 12 meses como máximo.</li>
      </ul>

      <h2>7. Tus derechos</h2>
      <p>De conformidad con el RGPD, dispones de los siguientes derechos:</p>
      <ul>
        <li><strong>Acceso</strong> a tus datos</li>
        <li><strong>Rectificación</strong> de datos inexactos</li>
        <li><strong>Supresión</strong> («derecho al olvido»)</li>
        <li><strong>Portabilidad</strong> de tus datos</li>
        <li><strong>Oposición</strong> y <strong>limitación</strong> del tratamiento</li>
        <li><strong>Retirada del consentimiento</strong> en cualquier momento (cuando sea la base jurídica)</li>
      </ul>
      <p>
        Para ejercer estos derechos, contacta con: <strong>contact@memorabilius.fr</strong>. Parte de estas
        acciones (modificar el perfil, eliminar la cuenta) también está disponible directamente desde tu
        espacio personal.
      </p>
      <p>
        Puedes presentar en cualquier momento una reclamación ante la <strong>CNIL</strong>{' '}
        (<a href="https://www.cnil.fr">www.cnil.fr</a>) si consideras que no se respetan tus derechos.
      </p>

      <h2>8. Cookies</h2>
      <p>El sitio utiliza:</p>
      <ul>
        <li><strong>Cookies estrictamente necesarias</strong>: gestión de la sesión y de la autenticación. No requieren consentimiento.</li>
      </ul>
      <p>
        <strong>No se utiliza ninguna cookie publicitaria ni de seguimiento de terceros</strong>, por lo que
        el sitio no muestra un banner de consentimiento de cookies.
      </p>

      <h2>9. Seguridad</h2>
      <p>
        Las contraseñas se almacenan cifradas. El acceso a los datos está protegido mediante mecanismos de
        autenticación y reglas de acceso a nivel de base de datos. Como ninguna transmisión por Internet es
        totalmente segura, no se puede garantizar una seguridad absoluta.
      </p>

      <h2>10. Menores</h2>
      <p>
        El servicio no está destinado a niños menores de 15 años sin autorización del titular de la patria
        potestad, de conformidad con la normativa francesa.
      </p>

      <h2>11. Modificaciones</h2>
      <p>
        Esta política puede actualizarse. La fecha de la última actualización figura en la parte superior
        del documento. En caso de modificación sustancial, se informará a los usuarios por un medio
        adecuado.
      </p>

      <h2>12. Contacto</h2>
      <p>Para cualquier pregunta sobre tus datos: <strong>contact@memorabilius.fr</strong>.</p>
    </LegalShell>
  )
}
