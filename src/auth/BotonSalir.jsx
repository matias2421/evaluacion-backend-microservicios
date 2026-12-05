// Botón de la cabecera para cerrar la sesión. Pide confirmación primero.

import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { ModalConfirmacion } from '../ui/componentes';
import { colores, espacio } from '../ui/tema';
import { useSesion } from './SesionContext';

export default function BotonSalir() {
  const { cuenta, cerrarSesion } = useSesion();
  const [preguntando, setPreguntando] = useState(false);

  return (
    <>
      <Pressable onPress={() => setPreguntando(true)} hitSlop={8} style={estilos.boton}>
        <Text style={estilos.texto}>Salir</Text>
      </Pressable>

      <ModalConfirmacion
        visible={preguntando}
        titulo="Cerrar sesión"
        textoConfirmar="Cerrar sesión"
        peligroso={false}
        mensaje={`Se cerrará la sesión de ${cuenta?.correo ?? 'esta cuenta'} en este dispositivo.`}
        onCancelar={() => setPreguntando(false)}
        onConfirmar={async () => {
          setPreguntando(false);
          await cerrarSesion();
        }}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  boton: { paddingHorizontal: espacio.md },
  texto: { color: colores.textoClaro, fontWeight: '600' },
});
