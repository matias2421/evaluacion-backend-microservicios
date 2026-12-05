// Equipo: el personal de la empresa. Resumen arriba, lista debajo, y el alta,
// la edición y la baja desde la misma pantalla.
//
// La edad y el estado los calcula el servidor, así que el formulario no los
// pide ni los envía. La baja es lógica: el registro se conserva.

import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  actualizarPersona,
  crearPersona,
  eliminarPersona,
  listarPersonas,
} from '../api/personas';
import {
  AvisoError,
  BotonFlotante,
  Cargando,
  Campo,
  ModalConfirmacion,
  ModalFormulario,
  Tarjeta,
  Vacio,
} from '../ui/componentes';
import { useSesion } from '../auth/SesionContext';
import { colores, espacio, fuentes } from '../ui/tema';
import { sinVacios } from '../utils/datos';
import ResumenEquipo from './ResumenEquipo';

const FORMULARIO_VACIO = {
  primerNombre: '',
  segundoNombre: '',
  primerApellido: '',
  segundoApellido: '',
  fechaNacimiento: '',
  ciudadDomicilio: '',
};

export default function PersonasModule() {
  const { cuenta } = useSesion();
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
      setPersonas(await listarPersonas());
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

  const abrirNueva = () => {
    setEditando(null);
    setFormulario(FORMULARIO_VACIO);
    setErrorModal(null);
    setModalAbierto(true);
  };

  const abrirEdicion = (persona) => {
    setEditando(persona);
    setFormulario({
      primerNombre: persona.primerNombre ?? '',
      segundoNombre: persona.segundoNombre ?? '',
      primerApellido: persona.primerApellido ?? '',
      segundoApellido: persona.segundoApellido ?? '',
      fechaNacimiento: (persona.fechaNacimiento ?? '').slice(0, 10),
      ciudadDomicilio: persona.ciudadDomicilio ?? '',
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
      const datos = sinVacios(formulario);
      if (editando) {
        await actualizarPersona(editando.id, datos);
      } else {
        await crearPersona(datos);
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
      await eliminarPersona(porEliminar.id);
      setPorEliminar(null);
      await cargar();
    } catch (fallo) {
      setPorEliminar(null);
      setError(fallo);
    } finally {
      setEliminando(false);
    }
  };

  if (cargando) return <Cargando texto="Cargando el equipo…" />;

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={personas}
        keyExtractor={(persona) => String(persona.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
        ListHeaderComponent={
          <>
            <AvisoError error={error} onReintentar={cargar} />
            <ResumenEquipo personas={personas} nombre={cuenta?.nombre} />
          </>
        }
        ListEmptyComponent={
          error ? null : (
            <Vacio texto="Todavía no hay nadie en el equipo. Use el botón + para registrar a la primera persona." />
          )
        }
        renderItem={({ item }) => (
          <Tarjeta>
            <Text style={estilos.nombre}>{item.nombreCompleto}</Text>
            <Text style={estilos.dato}>
              {item.edad} años · {item.ciudadDomicilio}
            </Text>
            <Text style={estilos.datoSuave}>
              Nació el {(item.fechaNacimiento ?? '').slice(0, 10)}
            </Text>

            <View style={estilos.acciones}>
              <Pressable onPress={() => abrirEdicion(item)} hitSlop={8}>
                <Text style={estilos.enlace}>Editar</Text>
              </Pressable>
              <Pressable onPress={() => setPorEliminar(item)} hitSlop={8}>
                <Text style={estilos.enlacePeligro}>Dar de baja</Text>
              </Pressable>
            </View>
          </Tarjeta>
        )}
      />

      <BotonFlotante onPress={abrirNueva} />

      <ModalFormulario
        visible={modalAbierto}
        titulo={editando ? 'Editar los datos' : 'Registrar a alguien'}
        onCerrar={() => setModalAbierto(false)}
        onGuardar={guardar}
        guardando={guardando}
        error={errorModal}
      >
        <Campo
          etiqueta="Primer nombre"
          value={formulario.primerNombre}
          onChangeText={escribir('primerNombre')}
        />
        <Campo
          etiqueta="Segundo nombre (opcional)"
          value={formulario.segundoNombre}
          onChangeText={escribir('segundoNombre')}
        />
        <Campo
          etiqueta="Primer apellido"
          value={formulario.primerApellido}
          onChangeText={escribir('primerApellido')}
        />
        <Campo
          etiqueta="Segundo apellido (opcional)"
          value={formulario.segundoApellido}
          onChangeText={escribir('segundoApellido')}
        />
        <Campo
          etiqueta="Fecha de nacimiento"
          value={formulario.fechaNacimiento}
          onChangeText={escribir('fechaNacimiento')}
          placeholder="AAAA-MM-DD"
          ayuda="No puede ser una fecha futura."
          autoCapitalize="none"
        />
        <Campo
          etiqueta="Ciudad de domicilio"
          value={formulario.ciudadDomicilio}
          onChangeText={escribir('ciudadDomicilio')}
        />
      </ModalFormulario>

      <ModalConfirmacion
        visible={Boolean(porEliminar)}
        titulo="Dar de baja"
        textoConfirmar="Dar de baja"
        mensaje={
          porEliminar
            ? `${porEliminar.nombreCompleto} dejará de aparecer en el equipo. No se borra nada: el registro se conserva y la baja puede deshacerse desde la base de datos.`
            : ''
        }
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
  nombre: { fontFamily: fuentes.titulo, fontSize: 16, color: colores.texto },
  dato: { color: colores.texto, marginTop: espacio.xs },
  datoSuave: { color: colores.textoSuave, fontSize: 13, marginTop: espacio.xs },
  acciones: { flexDirection: 'row', gap: espacio.lg, marginTop: espacio.sm },
  enlace: { color: colores.principal, fontWeight: '600' },
  enlacePeligro: { color: colores.peligro, fontWeight: '600' },
});
