// Las cinco pestañas de Talento, en el orden en que se usan: primero el
// equipo, después sus datos de contacto y de redes, y al final el informe.
//
// Cinco es el máximo: más pestañas abajo dejan de leerse de un vistazo y hay
// que convertirlas en un menú (design-system/talento/MASTER.md, «Estructura»).

import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import BotonSalir from '../../src/auth/BotonSalir';
import { colores, fuentes } from '../../src/ui/tema';

function icono(nombre) {
  return ({ color, size }) => <Ionicons name={nombre} color={color} size={size} />;
}

export default function LayoutPestanas() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colores.principal },
        headerTintColor: colores.textoClaro,
        headerTitleStyle: { fontFamily: fuentes.titulo, fontSize: 18 },
        tabBarActiveTintColor: colores.principal,
        tabBarInactiveTintColor: colores.textoSuave,
        tabBarStyle: { backgroundColor: colores.superficie, borderTopColor: colores.borde },
        headerRight: () => <BotonSalir />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Equipo', tabBarIcon: icono('people-outline') }}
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
        options={{ title: 'Informe', tabBarIcon: icono('document-text-outline') }}
      />
    </Tabs>
  );
}
