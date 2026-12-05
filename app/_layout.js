// Layout raíz: carga la tipografía de la marca, envuelve toda la app en la
// sesión y deja que el portero decida si se muestra el ingreso o las pestañas.

import {
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Guardia from '../src/auth/Guardia';
import { SesionProvider } from '../src/auth/SesionContext';
import { Cargando } from '../src/ui/componentes';
import { colores } from '../src/ui/tema';

export default function LayoutRaiz() {
  // Se espera a que Poppins esté lista porque en un teléfono una fuente que
  // aún no cargó no se sustituye sola: rompe el texto que la use.
  const [fuentesListas] = useFonts({ Poppins_600SemiBold, Poppins_700Bold });

  return (
    <SesionProvider>
      <SafeAreaProvider>
        <StatusBar style="light" />
        {fuentesListas ? (
          <>
            <Guardia />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colores.fondo },
              }}
            />
          </>
        ) : (
          <Cargando texto="Talento" />
        )}
      </SafeAreaProvider>
    </SesionProvider>
  );
}
