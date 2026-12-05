// Teléfonos: cada uno pertenece a una persona y tiene un tipo de la lista
// permitida (Celular, Fijo, Trabajo u Otro).

import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { listarPersonas } from '../api/personas';
import {
  actualizarTelefono,
  crearTelefono,
  eliminarTelefono,
  listarTelefonos,
  TIPOS_TELEFONO,
} from '../api/telefonos';
import {
  AvisoError,
  BotonFlotante,
  Cargando,
  Campo,
  ModalConfirmacion,
  ModalFormulario,
  Selector,
  Tarjeta,
  Vacio,
} from '../ui/componentes';
import { colores, espacio } from '../ui/tema';
import { porId } from '../utils/datos';

const FORMULARIO_VACIO = {
  numeroTelefono: '',
  tipoTelefono: 'Celular',
  usuarioId: null,
  activo: true,
};

export default function TelefonosModule() {
  const [telefonos, setTelefonos] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(null);

  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [editando, setEditando] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState(null);

  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const [lista, gente] = await Promise.all([listarTelefonos(), listarPersonas()]);
      setTelefonos(lista);
      setPersonas(gente);
    } catch (fallo) {
      setError(fallo);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await cargar();
      setCargando(false);
    })();
  }, [cargar]);

  const refrescar = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  const abrirNuevo = () => {
    setEditando(null);
    setFormulario({ ...FORMULARIO_VACIO, usuarioId: personas[0]?.id ?? null });
    setErrorModal(null);
    setModalAbierto(true);
  };

  const abrirEdicion = (telefono) => {
    setEditando(telefono);
    setFormulario({
      numeroTelefono: telefono.numeroTelefono ?? '',
      tipoTelefono: telefono.tipoTelefono ?? 'Celular',
      usuarioId: telefono.usuarioId,
      activo: telefono.activo !== false,
    });
    setErrorModal(null);
    setModalAbierto(true);
  };

  const escribir = (campo) => (valor) =>
    setFormulario((actual) => ({ ...actual, [campo]: valor }));

  const guardar = async () => {
    setErrorModal(null);
    setGuardando(true);
    try {
      const datos = {
        numeroTelefono: formulario.numeroTelefono.trim(),
        tipoTelefono: formulario.tipoTelefono,
        activo: formulario.activo,
      };

      if (editando) {
        await actualizarTelefono(editando.id, datos);
      } else {
        await crearTelefono({ ...datos, usuarioId: formulario.usuarioId });
      }

      setModalAbierto(false);
      await cargar();
    } catch (fallo) {
      setErrorModal(fallo);
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      await eliminarTelefono(porEliminar.id);
      setPorEliminar(null);
      await cargar();
    } catch (fallo) {
      setPorEliminar(null);
      setError(fallo);
    } finally {
      setEliminando(false);
    }
  };

  const nombreDe = (usuarioId) =>
    porId(personas, usuarioId)?.nombreCompleto ?? `Persona ${usuarioId}`;

  if (cargando) return <Cargando texto="Cargando teléfonos…" />;

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={telefonos}
        keyExtractor={(telefono) => String(telefono.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
        ListHeaderComponent={<AvisoError error={error} onReintentar={cargar} />}
        ListEmptyComponent={
          error ? null : <Vacio texto="Nadie tiene un teléfono registrado todavía. Use el botón + para agregar el primero." />
        }
        renderItem={({ item }) => (
          <Tarjeta>
            <Text style={estilos.numero}>{item.numeroTelefono}</Text>
            <Text style={estilos.dato}>
              {item.tipoTelefono} · {item.activo === false ? 'Inactivo' : 'Activo'}
            </Text>
            <Text style={estilos.datoSuave}>{nombreDe(item.usuarioId)}</Text>

            <View style={estilos.acciones}>
              <Pressable onPress={() => abrirEdicion(item)} hitSlop={8}>
                <Text style={estilos.enlace}>Editar</Text>
              </Pressable>
              <Pressable onPress={() => setPorEliminar(item)} hitSlop={8}>
                <Text style={estilos.enlacePeligro}>Eliminar</Text>
              </Pressable>
            </View>
          </Tarjeta>
        )}
      />

      <BotonFlotante onPress={abrirNuevo} />

      <ModalFormulario
        visible={modalAbierto}
        titulo={editando ? 'Editar el teléfono' : 'Agregar un teléfono'}
        onCerrar={() => setModalAbierto(false)}
        onGuardar={guardar}
        guardando={guardando}
        error={errorModal}
      >
        <Campo
          etiqueta="Número"
          value={formulario.numeroTelefono}
          onChangeText={escribir('numeroTelefono')}
          placeholder="+573001112233"
          keyboardType="phone-pad"
          ayuda="Entre 7 y 15 dígitos. Admite un + al principio."
        />

        <Selector
          etiqueta="Tipo"
          valor={formulario.tipoTelefono}
          onChange={escribir('tipoTelefono')}
          opciones={TIPOS_TELEFONO.map((tipo) => ({ valor: tipo, etiqueta: tipo }))}
        />

        <Selector
          etiqueta="Estado"
          valor={formulario.activo}
          onChange={escribir('activo')}
          opciones={[
            { valor: true, etiqueta: 'Activo' },
            { valor: false, etiqueta: 'Inactivo' },
          ]}
        />

        {editando ? (
          <Text style={estilos.datoSuave}>
            Pertenece a {nombreDe(editando.usuarioId)}. Para moverlo a otra
            persona, elimínelo y créelo de nuevo.
          </Text>
        ) : (
          <Selector
            etiqueta="¿De quién es?"
            valor={formulario.usuarioId}
            onChange={escribir('usuarioId')}
            opciones={personas.map((persona) => ({
              valor: persona.id,
              etiqueta: persona.nombreCompleto,
            }))}
          />
        )}
      </ModalFormulario>

      <ModalConfirmacion
        visible={Boolean(porEliminar)}
        titulo="Quitar el teléfono"
        textoConfirmar="Quitar"
        mensaje={porEliminar ? `${porEliminar.numeroTelefono} dejará de aparecer entre los contactos del equipo.` : ''}
        onCancelar={() => setPorEliminar(null)}
        onConfirmar={confirmarEliminar}
        trabajando={eliminando}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  // En un teléfono ocupa todo el ancho; en el navegador se queda en una
  // columna legible en vez de estirar las tarjetas de lado a lado.
  lista: {
    padding: espacio.md,
    paddingBottom: 96,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  numero: { fontSize: 16, fontWeight: '700', color: colores.texto },
  dato: { color: colores.texto, marginTop: espacio.xs },
  datoSuave: { color: colores.textoSuave, fontSize: 13, marginTop: espacio.xs },
  acciones: { flexDirection: 'row', gap: espacio.lg, marginTop: espacio.sm },
  enlace: { color: colores.principal, fontWeight: '600' },
  enlacePeligro: { color: colores.peligro, fontWeight: '600' },
});
