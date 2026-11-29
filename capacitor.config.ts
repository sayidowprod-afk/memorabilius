import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'fr.memorabilius.app',
  appName: 'Memorabilius',
  webDir: 'android-web',
  server: {
    // L'app charge directement le site en production
    // → les mises à jour du site sont automatiquement reflétées dans l'app
    // CAP_SERVER_URL=http://localhost:3001 (avec « adb reverse tcp:3001 tcp:3001 ») : essai de l'app sur le site local ; sans variable, le site en production
    url: process.env.CAP_SERVER_URL || 'https://www.memorabilius.fr',
    cleartext: !!process.env.CAP_SERVER_URL,
  },
  android: {
    allowMixedContent: false,
    // captureInput:true bascule la WebView sur un BaseInputConnection minimal
    // (CapacitorWebView.java) qui ne supporte ni la correction automatique ni
    // la suppression arriere normale au clavier tactile -- reserve aux
    // claviers physiques/Chromebooks, pas a l'usage telephone standard.
    // Signale : pas de correcteur, backspace peu fiable dans les formulaires.
    captureInput: false,
    webContentsDebuggingEnabled: false,
  },
}

export default config
