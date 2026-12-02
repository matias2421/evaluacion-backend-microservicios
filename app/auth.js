// Pantalla de vuelta del ingreso con Google o Facebook.
//
// En navegador, el flujo termina en esta dirección dentro de una ventana
// emergente: maybeCompleteAuthSession() le pasa el resultado a la ventana que
// la abrió y la cierra. En el teléfono no llega a verse, porque el propio
// navegador de autenticación intercepta la vuelta.

import * as WebBrowser from 'expo-web-browser';
import { Cargando } from '../src/ui/componentes';

WebBrowser.maybeCompleteAuthSession();

export default function VueltaDelProveedor() {
  return <Cargando texto="Completando el ingreso…" />;
}
