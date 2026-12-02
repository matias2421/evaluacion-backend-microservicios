// Layout raíz: envuelve toda la app en la sesión y deja que el portero
// decida si se muestra el login o las pestañas.

import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Guardia from '../src/auth/Guardia';
import { SesionProvider } from '../src/auth/SesionContext';
import { colores } from '../src/ui/tema';

export default function LayoutRaiz() {
  return (
    <SesionProvider>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Guardia />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colores.fondo },
          }}
        />
      </SafeAreaProvider>
    </SesionProvider>
  );
}
