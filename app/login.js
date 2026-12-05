// Pantalla de ingreso por correo.
//
// El servicio de autenticación responde 401 cuando el correo no existe o la
// clave es errada (el mismo mensaje en los dos casos, para no revelar si la
// cuenta existe) y 403 cuando la cuenta todavía no está verificada.

import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { despertarServicios } from '../src/api/cliente';
import { direccionDeRetorno } from '../src/auth/oauth';
import { useSesion } from '../src/auth/SesionContext';
import { AvisoError, Boton, Campo } from '../src/ui/componentes';
import { colores, DESCRIPCION_APP, espacio, fuentes, NOMBRE_APP } from '../src/ui/tema';

export default function Login() {
  const router = useRouter();
  const { iniciarSesion, iniciarSesionConProveedor } = useSesion();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [entrandoCon, setEntrandoCon] = useState(null);
  const [error, setError] = useState(null);
  const [tardando, setTardando] = useState(false);
  const temporizador = useRef(null);

  // Los servicios del plan gratuito se duermen. Se los despierta en cuanto
  // se abre esta pantalla, para que el minuto de arranque transcurra
  // mientras se escribe el correo y no después de pulsar un botón.
  useEffect(() => {
    despertarServicios();
    return () => clearTimeout(temporizador.current);
  }, []);

  /** Si la espera pasa de unos segundos, decir por qué en vez de callar. */
  const vigilarDemora = (activa) => {
    clearTimeout(temporizador.current);
    if (activa) {
      temporizador.current = setTimeout(() => setTardando(true), 6000);
    } else {
      setTardando(false);
    }
  };

  const entrar = async () => {
    setError(null);

    if (!correo.trim() || !password) {
      setError({ message: 'Escriba su correo y su contraseña.', detalles: [] });
      return;
    }

    setEntrando(true);
    vigilarDemora(true);
    try {
      await iniciarSesion(correo, password);
      // El portero se encarga de llevarnos a las pestañas.
    } catch (fallo) {
      setError(fallo);
    } finally {
      setEntrando(false);
      vigilarDemora(false);
    }
  };

  /** Ingreso con Google o Facebook: abre el navegador y espera la vuelta. */
  const entrarCon = async (proveedor) => {
    setError(null);
    setEntrandoCon(proveedor);
    vigilarDemora(true);
    try {
      await iniciarSesionConProveedor(proveedor);
      // Si devuelve null es que se cerró el navegador sin terminar: no hay
      // nada que avisar.
    } catch (fallo) {
      setError(fallo);
    } finally {
      setEntrandoCon(null);
      vigilarDemora(false);
    }
  };

  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView
        style={estilos.pantalla}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={estilos.contenido}>
          <View style={estilos.encabezado}>
            <Text style={estilos.marca}>{NOMBRE_APP}</Text>
            <Text style={estilos.subtitulo}>{DESCRIPCION_APP}</Text>
          </View>

          <AvisoError error={error} />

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
            etiqueta="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            autoCapitalize="none"
            onSubmitEditing={entrar}
            returnKeyType="go"
          />

          <Boton titulo="Entrar" onPress={entrar} cargando={entrando} />

          <View style={estilos.separacionBotones} />

          <Boton
            titulo="Crear una cuenta"
            variante="secundario"
            onPress={() => router.push('/registro')}
            deshabilitado={entrando || Boolean(entrandoCon)}
          />

          <View style={estilos.separador}>
            <View style={estilos.linea} />
            <Text style={estilos.separadorTexto}>o</Text>
            <View style={estilos.linea} />
          </View>

          <Boton
            titulo="Entrar con Google"
            variante="secundario"
            onPress={() => entrarCon('google')}
            cargando={entrandoCon === 'google'}
            deshabilitado={Boolean(entrandoCon)}
          />

          <View style={estilos.separacionBotones} />

          <Boton
            titulo="Entrar con Facebook"
            variante="secundario"
            onPress={() => entrarCon('facebook')}
            cargando={entrandoCon === 'facebook'}
            deshabilitado={Boolean(entrandoCon)}
          />

          {__DEV__ ? (
            <Text style={estilos.nota}>
              Esta app vuelve a:{'\n'}
              {direccionDeRetorno()}{'\n'}
              Si el ingreso con Google o Facebook no regresa, esa dirección no
              está en APP_REDIRECT_URLS del servicio de autenticación.
            </Text>
          ) : null}

          <Text style={tardando ? estilos.pieAviso : estilos.pie}>
            {tardando
              ? 'El servidor estaba dormido y está arrancando. Puede tardar cerca de un minuto; no cierre la app.'
              : 'El servidor usa un plan gratuito: si lleva rato sin uso, el primer ingreso puede tardar cerca de un minuto en responder.'}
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
  marca: {
    fontFamily: fuentes.tituloFuerte,
    fontSize: 34,
    letterSpacing: -0.5,
    color: colores.principal,
  },
  subtitulo: { color: colores.textoSuave },
  pie: {
    marginTop: espacio.lg,
    color: colores.textoSuave,
    fontSize: 12,
    textAlign: 'center',
  },
  pieAviso: {
    marginTop: espacio.lg,
    color: colores.acento,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  separador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    marginVertical: espacio.md,
  },
  linea: { flex: 1, height: 1, backgroundColor: colores.borde },
  separadorTexto: { color: colores.textoSuave, fontSize: 13 },
  separacionBotones: { height: espacio.sm },
  nota: {
    marginTop: espacio.md,
    color: colores.textoSuave,
    fontSize: 11,
    textAlign: 'center',
  },
});
