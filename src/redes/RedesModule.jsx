// Redes sociales. Son el catálogo sobre el que se crean los perfiles, así que
// el servidor no deja borrar una red que ya tenga perfiles asociados (409).

import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { actualizarRed, crearRed, eliminarRed, listarRedes } from '../api/redes';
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
import { colores, espacio } from '../ui/tema';
import { sinVacios } from '../utils/datos';

const FORMULARIO_VACIO = { nombre: '', url: '' };

export default function RedesModule() {
  const [redes, setRedes] = useState([]);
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
      setRedes(await listarRedes());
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

  const abrirEdicion = (red) => {
    setEditando(red);
    setFormulario({ nombre: red.nombre ?? '', url: red.url ?? '' });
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
        await actualizarRed(editando.id, datos);
      } else {
        await crearRed(datos);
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
      await eliminarRed(porEliminar.id);
      setPorEliminar(null);
      await cargar();
    } catch (fallo) {
      // El caso típico es 409: la red tiene perfiles asociados.
      setPorEliminar(null);
      setError(fallo);
    } finally {
      setEliminando(false);
    }
  };

  if (cargando) return <Cargando texto="Cargando las redes…" />;

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={redes}
        keyExtractor={(red) => String(red.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
        ListHeaderComponent={<AvisoError error={error} onReintentar={cargar} />}
        ListEmptyComponent={
          error ? null : <Vacio texto="La empresa todavía no registra ninguna red. Agregue las que use su equipo." />
        }
        renderItem={({ item }) => (
          <Tarjeta>
            <Text style={estilos.nombre}>{item.nombre}</Text>
            <Text style={estilos.datoSuave}>{item.url}</Text>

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

      <BotonFlotante onPress={abrirNueva} />

      <ModalFormulario
        visible={modalAbierto}
        titulo={editando ? 'Editar la red' : 'Agregar una red'}
        onCerrar={() => setModalAbierto(false)}
        onGuardar={guardar}
        guardando={guardando}
        error={errorModal}
      >
        <Campo
          etiqueta="Nombre"
          value={formulario.nombre}
          onChangeText={escribir('nombre')}
          placeholder="Instagram"
        />
        <Campo
          etiqueta="Dirección"
          value={formulario.url}
          onChangeText={escribir('url')}
          placeholder="https://www.instagram.com"
          autoCapitalize="none"
          keyboardType="url"
          ayuda="Debe empezar por http:// o https://"
        />
      </ModalFormulario>

      <ModalConfirmacion
        visible={Boolean(porEliminar)}
        titulo="Quitar la red"
        textoConfirmar="Quitar"
        mensaje={
          porEliminar
            ? `Se eliminará ${porEliminar.nombre}. Si alguna persona tiene un perfil en esta red, el servidor lo impedirá.`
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
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  datoSuave: { color: colores.textoSuave, fontSize: 13, marginTop: espacio.xs },
  acciones: { flexDirection: 'row', gap: espacio.lg, marginTop: espacio.sm },
  enlace: { color: colores.principal, fontWeight: '600' },
  enlacePeligro: { color: colores.peligro, fontWeight: '600' },
});
