// Crear una cuenta y verificarla.
//
// Son dos pasos, pero una sola pantalla: así la contraseña recién escrita no
// tiene que viajar entre rutas (en navegador acabaría en la barra de
// direcciones) y, en cuanto el correo queda verificado, la sesión se abre
// sola sin pedirla otra vez.
//
// Quien llegue con un código de un registro anterior puede saltar al segundo
// paso; en ese caso, al verificar se le lleva al ingreso.

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { registrar, reenviarVerificacion, verificarCodigo } from '../src/api/auth';
import { despertarServicios } from '../src/api/cliente';
import { useSesion } from '../src/auth/SesionContext';
import { AvisoError, Boton, Campo } from '../src/ui/componentes';
import { colores, espacio, fuentes, radio } from '../src/ui/tema';

export default function Registro() {
  const router = useRouter();
  const { iniciarSesion } = useSesion();

  const [paso, setPaso] = useState('datos');
  const [correo, setCorreo] = useState('');
  const [nombre, setNombre] = useState('');
  const [password, setPassword] = useState('');
  const [codigo, setCodigo] = useState('');

  const [trabajando, setTrabajando] = useState(null);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  // Mismo motivo que en el ingreso: que el minuto de arranque del plan
  // gratuito pase mientras se llena el formulario, no después de enviarlo.
  useEffect(() => {
    despertarServicios();
  }, []);

  /** Paso 1: crear la cuenta y pedir el envío del código. */
  const crearCuenta = async () => {
    setError(null);
    setAviso(null);

    if (!correo.trim() || !nombre.trim() || !password) {
      setError({ message: 'Complete los tres campos.', detalles: [] });
      return;
    }

    setTrabajando('registro');
    try {
      const respuesta = await registrar({ correo, nombre, password });
      setAviso(respuesta.mensaje);
      setPaso('codigo');
    } catch (fallo) {
      setError(fallo);
    } finally {
      setTrabajando(null);
    }
  };

  /** Paso 2: confirmar el código y, si se puede, entrar sin pedir la clave. */
  const verificar = async () => {
    setError(null);
    setAviso(null);

    if (!codigo.trim()) {
      setError({ message: 'Escriba el código que le llegó al correo.', detalles: [] });
      return;
    }

    setTrabajando('verificar');
    try {
      await verificarCodigo({ correo, codigo });

      if (password) {
        // Venimos del paso 1: la contraseña sigue en memoria.
        await iniciarSesion(correo, password);
        // A partir de aquí el portero lleva a las pestañas.
        return;
      }

      router.replace('/login');
    } catch (fallo) {
      setError(fallo);
    } finally {
      setTrabajando(null);
    }
  };

  const reenviar = async () => {
    setError(null);
    setAviso(null);
    setTrabajando('reenviar');
    try {
      const respuesta = await reenviarVerificacion(correo);
      setAviso(respuesta.mensaje);
    } catch (fallo) {
      setError(fallo);
    } finally {
      setTrabajando(null);
    }
  };

  const ocupado = Boolean(trabajando);

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView
        style={estilos.pantalla}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={estilos.contenido}>
          <View style={estilos.encabezado}>
            <Text style={estilos.titulo}>Crear una cuenta</Text>
            <Text style={estilos.subtitulo}>
              {paso === 'datos'
                ? 'Le enviaremos un código al correo para confirmarlo'
                : 'Escriba el código que le llegó al correo'}
            </Text>
          </View>

          <AvisoError error={error} />

          {aviso ? (
            <View style={estilos.aviso}>
              <Text style={estilos.avisoTexto}>{aviso}</Text>
            </View>
          ) : null}

          {paso === 'datos' ? (
            <>
              <Campo
                etiqueta="Correo"
                value={correo}
                onChangeText={setCorreo}
                placeholder="persona@ejemplo.com"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                inputMode="email"
                autoComplete="email"
              />

              <Campo
                etiqueta="Nombre"
                value={nombre}
                onChangeText={setNombre}
                placeholder="Nombre y apellido"
                autoComplete="name"
              />

              <Campo
                etiqueta="Contraseña"
                ayuda="Mínimo 8 caracteres, con mayúscula, minúscula y número."
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                onSubmitEditing={crearCuenta}
                returnKeyType="go"
              />

              <Boton
                titulo="Crear la cuenta"
                onPress={crearCuenta}
                cargando={trabajando === 'registro'}
                deshabilitado={ocupado}
              />

              <Pressable
                onPress={() => {
                  setError(null);
                  setAviso(null);
                  setPaso('codigo');
                }}
                style={estilos.enlace}
              >
                <Text style={estilos.enlaceTexto}>Ya me registré y tengo un código</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Campo
                etiqueta="Correo"
                value={correo}
                onChangeText={setCorreo}
                placeholder="persona@ejemplo.com"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                inputMode="email"
              />

              <Campo
                etiqueta="Código de verificación"
                ayuda="Seis dígitos. Vence en 15 minutos y sirve una sola vez."
                value={codigo}
                onChangeText={setCodigo}
                placeholder="123456"
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={6}
                onSubmitEditing={verificar}
                returnKeyType="go"
              />

              <Boton
                titulo="Verificar"
                onPress={verificar}
                cargando={trabajando === 'verificar'}
                deshabilitado={ocupado}
              />

              <View style={estilos.separacion} />

              <Boton
                titulo="Reenviar el código"
                variante="secundario"
                onPress={reenviar}
                cargando={trabajando === 'reenviar'}
                deshabilitado={ocupado}
              />

              <Text style={estilos.nota}>
                El correo también trae un enlace: abrirlo confirma la cuenta sin
                escribir el código.
              </Text>
            </>
          )}

          <View style={estilos.separador}>
            <View style={estilos.linea} />
            <Text style={estilos.separadorTexto}>o</Text>
            <View style={estilos.linea} />
          </View>

          <Boton
            titulo="Ya tengo cuenta · Entrar"
            variante="secundario"
            onPress={() => router.replace('/login')}
            deshabilitado={ocupado}
          />

          <Text style={estilos.pie}>
            El servidor usa un plan gratuito: si lleva rato sin uso, la primera
            petición puede tardar cerca de un minuto en responder.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: espacio.lg,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  encabezado: { marginBottom: espacio.lg, gap: espacio.xs },
  titulo: { fontFamily: fuentes.tituloFuerte, fontSize: 26, color: colores.principal },
  subtitulo: { color: colores.textoSuave },
  aviso: {
    backgroundColor: '#e8f5ee',
    borderRadius: radio,
    padding: espacio.md,
    marginBottom: espacio.md,
  },
  avisoTexto: { color: colores.acento, fontWeight: '600' },
  separacion: { height: espacio.sm },
  enlace: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  enlaceTexto: {
    color: colores.principal,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  nota: {
    marginTop: espacio.md,
    color: colores.textoSuave,
    fontSize: 13,
    lineHeight: 18,
  },
  separador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    marginVertical: espacio.md,
  },
  linea: { flex: 1, height: 1, backgroundColor: colores.borde },
  separadorTexto: { color: colores.textoSuave, fontSize: 13 },
  pie: {
    marginTop: espacio.lg,
    color: colores.textoSuave,
    fontSize: 12,
    textAlign: 'center',
  },
});
