// Piezas de interfaz que repiten las cuatro pantallas: botones, campos de
// formulario, tarjetas, avisos y los dos modales (formulario y confirmación).
//
// Los diálogos están hechos con <Modal> en vez de Alert.alert porque Alert no
// funciona cuando la app corre en navegador.

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colores, espacio, radio } from './tema';

export function Boton({ titulo, onPress, variante = 'principal', cargando, deshabilitado, estilo }) {
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      style={({ pressed }) => [
        estilos.boton,
        variante === 'secundario' && estilos.botonSecundario,
        variante === 'peligro' && estilos.botonPeligro,
        inactivo && estilos.botonInactivo,
        pressed && !inactivo && estilos.botonPulsado,
        estilo,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={variante === 'secundario' ? colores.principal : colores.textoClaro} />
      ) : (
        <Text
          style={[
            estilos.botonTexto,
            variante === 'secundario' && estilos.botonTextoSecundario,
          ]}
        >
          {titulo}
        </Text>
      )}
    </Pressable>
  );
}

export function Campo({ etiqueta, ayuda, ...props }) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        placeholderTextColor={colores.textoSuave}
        style={estilos.entrada}
        {...props}
      />
      {ayuda ? <Text style={estilos.ayuda}>{ayuda}</Text> : null}
    </View>
  );
}

/** Lista de opciones en forma de fichas. Sustituye a un desplegable. */
export function Selector({ etiqueta, valor, opciones, onChange }) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={estilos.fichas}>
        {opciones.map((opcion) => {
          const activa = String(opcion.valor) === String(valor);
          return (
            <Pressable
              key={String(opcion.valor)}
              onPress={() => onChange(opcion.valor)}
              style={[estilos.ficha, activa && estilos.fichaActiva]}
            >
              <Text style={[estilos.fichaTexto, activa && estilos.fichaTextoActiva]}>
                {opcion.etiqueta}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Tarjeta({ children, estilo }) {
  return <View style={[estilos.tarjeta, estilo]}>{children}</View>;
}

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <View style={estilos.centrado}>
      <ActivityIndicator size="large" color={colores.principal} />
      <Text style={estilos.textoSuave}>{texto}</Text>
    </View>
  );
}

export function Vacio({ texto }) {
  return (
    <View style={estilos.centrado}>
      <Text style={estilos.textoSuave}>{texto}</Text>
    </View>
  );
}

export function AvisoError({ error, onReintentar }) {
  if (!error) return null;
  return (
    <View style={estilos.aviso}>
      <Text style={estilos.avisoTitulo}>{error.message}</Text>
      {error.detalles?.length ? (
        <Text style={estilos.avisoDetalle}>{error.textoDetalles}</Text>
      ) : null}
      {onReintentar ? (
        <Pressable onPress={onReintentar}>
          <Text style={estilos.avisoEnlace}>Reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function BotonFlotante({ onPress, etiqueta = '+' }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [estilos.flotante, pressed && estilos.botonPulsado]}
    >
      <Text style={estilos.flotanteTexto}>{etiqueta}</Text>
    </Pressable>
  );
}

export function ModalFormulario({
  visible,
  titulo,
  onCerrar,
  onGuardar,
  guardando,
  error,
  children,
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onCerrar}>
      <View style={estilos.fondoModal}>
        <View style={estilos.hojaModal}>
          <View style={estilos.cabeceraModal}>
            <Text style={[estilos.tituloModal, estilos.tituloEnCabecera]}>{titulo}</Text>
            <Pressable onPress={onCerrar} hitSlop={12}>
              <Text style={estilos.cerrarModal}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={estilos.cuerpoModal}>
            <AvisoError error={error} />
            {children}
          </ScrollView>

          <View style={estilos.pieModal}>
            <Boton titulo="Cancelar" variante="secundario" onPress={onCerrar} estilo={estilos.mitad} />
            <Boton titulo="Guardar" onPress={onGuardar} cargando={guardando} estilo={estilos.mitad} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Pregunta antes de una acción que no es trivial deshacer.
 *
 * El texto del botón que confirma lo pone quien lo usa: un diálogo que dice
 * «Eliminar» para cerrar sesión asusta sin motivo. Y `peligroso` decide el
 * color, porque no todo lo que se confirma es destructivo.
 */
export function ModalConfirmacion({
  visible,
  titulo,
  mensaje,
  onCancelar,
  onConfirmar,
  trabajando,
  textoConfirmar = 'Confirmar',
  peligroso = true,
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onCancelar}>
      <View style={estilos.fondoModal}>
        <View style={estilos.hojaConfirmar}>
          <Text style={estilos.tituloModal}>{titulo}</Text>
          <Text style={estilos.textoSuave}>{mensaje}</Text>
          <View style={estilos.pieModal}>
            <Boton titulo="Cancelar" variante="secundario" onPress={onCancelar} estilo={estilos.mitad} />
            <Boton
              titulo={textoConfirmar}
              variante={peligroso ? 'peligro' : 'principal'}
              onPress={onConfirmar}
              cargando={trabajando}
              estilo={estilos.mitad}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  boton: {
    backgroundColor: colores.principal,
    borderRadius: radio,
    paddingVertical: 12,
    paddingHorizontal: espacio.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  botonSecundario: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  botonPeligro: { backgroundColor: colores.peligro },
  botonInactivo: { opacity: 0.6 },
  botonPulsado: { opacity: 0.85 },
  botonTexto: { color: colores.textoClaro, fontWeight: '600', fontSize: 15 },
  botonTextoSecundario: { color: colores.principal },

  campo: { marginBottom: espacio.md },
  etiqueta: { color: colores.textoSuave, marginBottom: espacio.xs, fontSize: 13 },
  entrada: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radio,
    backgroundColor: colores.superficie,
    paddingHorizontal: espacio.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colores.texto,
  },
  ayuda: { color: colores.textoSuave, fontSize: 12, marginTop: espacio.xs },

  fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.sm },
  ficha: {
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: espacio.md,
  },
  fichaActiva: { backgroundColor: colores.principalClaro, borderColor: colores.principal },
  fichaTexto: { color: colores.textoSuave, fontSize: 14 },
  fichaTextoActiva: { color: colores.principal, fontWeight: '600' },

  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: espacio.md,
    marginBottom: espacio.sm,
  },

  centrado: { padding: espacio.lg, alignItems: 'center', gap: espacio.sm },
  textoSuave: { color: colores.textoSuave, textAlign: 'center' },

  aviso: {
    backgroundColor: '#fdecea',
    borderRadius: radio,
    padding: espacio.md,
    marginBottom: espacio.md,
    gap: espacio.xs,
  },
  avisoTitulo: { color: colores.peligro, fontWeight: '600' },
  avisoDetalle: { color: colores.peligro, fontSize: 13 },
  avisoEnlace: { color: colores.principal, fontWeight: '600', marginTop: espacio.xs },

  flotante: {
    position: 'absolute',
    right: espacio.md,
    bottom: espacio.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colores.principal,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  flotanteTexto: { color: colores.textoClaro, fontSize: 28, lineHeight: 32 },

  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: espacio.md,
  },
  hojaModal: {
    backgroundColor: colores.fondo,
    borderRadius: radio,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  hojaConfirmar: {
    backgroundColor: colores.fondo,
    borderRadius: radio,
    padding: espacio.md,
    gap: espacio.sm,
  },
  cabeceraModal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: espacio.md,
    backgroundColor: colores.principal,
  },
  tituloModal: { color: colores.texto, fontSize: 17, fontWeight: '700' },
  tituloEnCabecera: { color: colores.textoClaro },
  cerrarModal: { color: colores.textoClaro, fontSize: 18 },
  cuerpoModal: { padding: espacio.md },
  pieModal: { flexDirection: 'row', gap: espacio.sm, padding: espacio.md },
  mitad: { flex: 1 },
});
