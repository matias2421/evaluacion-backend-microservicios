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
import { crearPerfil } from '../api/perfiles';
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
  // Sólo al registrar a alguien nuevo: su perfil en una red, de una vez.
  // No se mandan al servicio de personas; van en una segunda llamada.
  redSocialId: null,
  urlPerfil: '',
};

/** Los campos que entiende el servicio de personas, sin los del perfil. */
function soloDatosDePersona({ redSocialId, urlPerfil, ...persona }) {
  return persona;
}

export default function PersonasModule() {
  const { cuenta } = useSesion();
  const [personas, setPersonas] = useState([]);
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
      // Las redes se piden a la vez porque el alta ofrece elegir una. Si esa
      // consulta falla, el alta sigue funcionando: sólo se queda sin la lista.
      const [gente, catalogo] = await Promise.all([
        listarPersonas(),
        listarRedes().catch(() => []),
      ]);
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

    const quiereRed = !editando && formulario.redSocialId !== null;
    if (quiereRed && formulario.urlPerfil.trim() === '') {
      setErrorModal({
        message: 'Escriba la dirección del perfil, o quite la red elegida.',
        detalles: [],
      });
      return;
    }

    setGuardando(true);
    try {
      const datos = sinVacios(soloDatosDePersona(formulario));

      if (editando) {
        await actualizarPersona(editando.id, datos);
        setModalAbierto(false);
        await cargar();
        return;
      }

      const persona = await crearPersona(datos);
      setModalAbierto(false);

      // El perfil va aparte, en el segundo recurso. Si falla, la persona ya
      // quedó registrada: se dice con todas las letras en vez de dejar
      // creer que no se guardó nada.
      if (quiereRed) {
        try {
          await crearPerfil({
            redSocialId: formulario.redSocialId,
            usuarioId: persona.id,
            urlPerfil: formulario.urlPerfil.trim(),
          });
        } catch (falloPerfil) {
          setError({
            message:
              `${persona.nombreCompleto} quedó registrado, pero su perfil no: ` +
              falloPerfil.message,
            detalles: falloPerfil.detalles ?? [],
            textoDetalles: falloPerfil.textoDetalles,
          });
        }
      }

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

        {editando ? null : (
          <>
            {redes.length === 0 ? (
              <Text style={estilos.aviso}>
                Para agregar aquí mismo su perfil en una red, registre antes
                alguna en la pestaña Redes.
              </Text>
            ) : (
              <>
                <Selector
                  etiqueta="¿Está en alguna red? (opcional)"
                  valor={formulario.redSocialId}
                  onChange={(valor) =>
                    setFormulario((actual) => ({
                      ...actual,
                      // Volver a tocar la red elegida la quita.
                      redSocialId: actual.redSocialId === valor ? null : valor,
                    }))
                  }
                  opciones={redes.map((red) => ({
                    valor: red.id,
                    etiqueta: red.nombre,
                  }))}
                />

                {formulario.redSocialId === null ? null : (
                  <Campo
                    etiqueta="Dirección del perfil"
                    value={formulario.urlPerfil}
                    onChangeText={escribir('urlPerfil')}
                    placeholder="https://instagram.com/su.usuario"
                    autoCapitalize="none"
                    autoCorrect={false}
                    inputMode="url"
                  />
                )}
              </>
            )}
          </>
        )}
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
  aviso: {
    color: colores.textoSuave,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: espacio.md,
  },
});
