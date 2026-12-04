// Las cuatro pestañas de la app, una por cada recurso del servicio de gestión.

import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import BotonSalir from '../../src/auth/BotonSalir';
import { colores } from '../../src/ui/tema';

function icono(nombre) {
  return ({ color, size }) => <Ionicons name={nombre} color={color} size={size} />;
}

export default function LayoutPestanas() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colores.principal },
        headerTintColor: colores.textoClaro,
        tabBarActiveTintColor: colores.principal,
        tabBarInactiveTintColor: colores.textoSuave,
        headerRight: () => <BotonSalir />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Personas', tabBarIcon: icono('people-outline') }}
      />
      <Tabs.Screen
        name="telefonos"
        options={{ title: 'Teléfonos', tabBarIcon: icono('call-outline') }}
      />
      <Tabs.Screen
        name="redes"
        options={{ title: 'Redes', tabBarIcon: icono('globe-outline') }}
      />
      <Tabs.Screen
        name="perfiles"
        options={{ title: 'Perfiles', tabBarIcon: icono('at-outline') }}
      />
      <Tabs.Screen
        name="reporte"
        options={{ title: 'Reporte', tabBarIcon: icono('document-text-outline') }}
      />
    </Tabs>
  );
}
