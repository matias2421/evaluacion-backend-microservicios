// Perfiles sociales: la relación entre una persona y una red social.
//
// La clave son los dos identificadores juntos, así que al editar no se pueden
// cambiar: solo la dirección del perfil. Una persona no puede tener dos
// perfiles en la misma red (el servidor responde 409).

import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { listarPersonas } from '../api/personas';
import {
  actualizarPerfil,
  crearPerfil,
  eliminarPerfil,
  listarPerfiles,
} from '../api/perfiles';
import { listarRedes } from '../api/redes';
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

const claveDe = (perfil) => `${perfil.redSocialId}-${perfil.usuarioId}`;

export default function PerfilesModule() {
  const [perfiles, setPerfiles] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [redes, setRedes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(null);

  const [formulario, setFormulario] = useState({
    redSocialId: null,
    usuarioId: null,
    urlPerfil: '',
  });
  const [editando, setEditando] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorModal, setErrorModal] = useState(null);

  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const [lista, gente, catalogo] = await Promise.all([
        listarPerfiles(),
        listarPersonas(),
        listarRedes(),
      ]);
      setPerfiles(lista);
      setPersonas(gente);
      setRedes(catalogo);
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
    setFormulario({
      redSocialId: redes[0]?.id ?? null,
      usuarioId: personas[0]?.id ?? null,
      urlPerfil: '',
    });
    setErrorModal(null);
    setModalAbierto(true);
  };

  const abrirEdicion = (perfil) => {
    setEditando(perfil);
    setFormulario({
      redSocialId: perfil.redSocialId,
      usuarioId: perfil.usuarioId,
      urlPerfil: perfil.urlPerfil ?? '',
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
      const urlPerfil = formulario.urlPerfil.trim();

      if (editando) {
        await actualizarPerfil(editando.redSocialId, editando.usuarioId, { urlPerfil });
      } else {
        await crearPerfil({
          redSocialId: formulario.redSocialId,
          usuarioId: formulario.usuarioId,
          urlPerfil,
        });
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
      await eliminarPerfil(porEliminar.redSocialId, porEliminar.usuarioId);
      setPorEliminar(null);
      await cargar();
    } catch (fallo) {
      setPorEliminar(null);
      setError(fallo);
    } finally {
      setEliminando(false);
    }
  };

  const nombrePersona = (usuarioId) =>
    porId(personas, usuarioId)?.nombreCompleto ?? `Persona ${usuarioId}`;

  const nombreRed = (perfil) =>
    perfil.redSocial?.nombre ?? porId(redes, perfil.redSocialId)?.nombre ?? `Red ${perfil.redSocialId}`;

  if (cargando) return <Cargando texto="Cargando los perfiles…" />;

  const faltanDatos = personas.length === 0 || redes.length === 0;

  return (
    <View style={estilos.pantalla}>
      <FlatList
        data={perfiles}
        keyExtractor={claveDe}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} />}
        ListHeaderComponent={<AvisoError error={error} onReintentar={cargar} />}
        ListEmptyComponent={
          error ? null : <Vacio texto="Nadie tiene todavía un perfil en una red. Use el botón + para asociar el primero." />
        }
        renderItem={({ item }) => (
          <Tarjeta>
            <Text style={estilos.titulo}>{nombreRed(item)}</Text>
            <Text style={estilos.dato}>{nombrePersona(item.usuarioId)}</Text>
            <Text style={estilos.datoSuave}>{item.urlPerfil}</Text>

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

      {faltanDatos ? null : <BotonFlotante onPress={abrirNuevo} />}

      <ModalFormulario
        visible={modalAbierto}
        titulo={editando ? 'Editar el perfil' : 'Asociar un perfil'}
        onCerrar={() => setModalAbierto(false)}
        onGuardar={guardar}
        guardando={guardando}
        error={errorModal}
      >
        {editando ? (
          <Text style={estilos.datoSuave}>
            {nombrePersona(editando.usuarioId)} en {nombreRed(editando)}. La red y
            la persona no se pueden cambiar: forman la clave del perfil.
          </Text>
        ) : (
          <>
            <Selector
              etiqueta="¿En qué red?"
              valor={formulario.redSocialId}
              onChange={escribir('redSocialId')}
              opciones={redes.map((red) => ({ valor: red.id, etiqueta: red.nombre }))}
            />
            <Selector
              etiqueta="¿De quién es?"
              valor={formulario.usuarioId}
              onChange={escribir('usuarioId')}
              opciones={personas.map((persona) => ({
                valor: persona.id,
                etiqueta: persona.nombreCompleto,
              }))}
            />
          </>
        )}

        <Campo
          etiqueta="Dirección del perfil"
          value={formulario.urlPerfil}
          onChangeText={escribir('urlPerfil')}
          placeholder="https://instagram.com/usuario"
          autoCapitalize="none"
          keyboardType="url"
          ayuda="Debe empezar por http:// o https://"
        />
      </ModalFormulario>

      <ModalConfirmacion
        visible={Boolean(porEliminar)}
        titulo="Quitar el perfil"
        textoConfirmar="Quitar"
        mensaje={
          porEliminar
            ? `Se eliminará el perfil de ${nombrePersona(porEliminar.usuarioId)} en ${nombreRed(porEliminar)}.`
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
  titulo: { fontSize: 16, fontWeight: '700', color: colores.texto },
  dato: { color: colores.texto, marginTop: espacio.xs },
  datoSuave: { color: colores.textoSuave, fontSize: 13, marginTop: espacio.xs },
  acciones: { flexDirection: 'row', gap: espacio.lg, marginTop: espacio.sm },
  enlace: { color: colores.principal, fontWeight: '600' },
  enlacePeligro: { color: colores.peligro, fontWeight: '600' },
});
