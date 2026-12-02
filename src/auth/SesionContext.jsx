// Sesión de la app.
//
// Guarda el JWT y los datos de la cuenta, los conserva entre arranques con
// AsyncStorage y se los pasa al cliente HTTP para que los mande en cada
// petición. Si el servidor responde 401, la sesión se cierra sola.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { alCaducarSesion, apiAuth, fijarToken } from '../api/cliente';
import { pedirCodigo } from './oauth';

const CLAVE_ALMACEN = '@sesion';

const SesionContext = createContext(null);

export function SesionProvider({ children }) {
  const [cargando, setCargando] = useState(true);
  const [token, setToken] = useState(null);
  const [cuenta, setCuenta] = useState(null);

  const cerrarSesion = useCallback(async () => {
    fijarToken(null);
    setToken(null);
    setCuenta(null);
    await AsyncStorage.removeItem(CLAVE_ALMACEN);
  }, []);

  // Al arrancar: recuperar la sesión guardada, si la hay.
  useEffect(() => {
    let vigente = true;

    (async () => {
      try {
        const guardado = await AsyncStorage.getItem(CLAVE_ALMACEN);
        if (guardado && vigente) {
          const { token: tokenGuardado, cuenta: cuentaGuardada } = JSON.parse(guardado);
          fijarToken(tokenGuardado);
          setToken(tokenGuardado);
          setCuenta(cuentaGuardada);
        }
      } catch (error) {
        console.warn('No se pudo leer la sesión guardada:', error.message);
      } finally {
        if (vigente) setCargando(false);
      }
    })();

    return () => {
      vigente = false;
    };
  }, []);

  // Que el cliente HTTP sepa a quién avisar cuando el token deje de servir.
  useEffect(() => {
    alCaducarSesion(() => {
      cerrarSesion();
    });
  }, [cerrarSesion]);

  /** Deja la sesión abierta y la guarda en el dispositivo. */
  const guardarSesion = useCallback(async (datos) => {
    fijarToken(datos.token);
    setToken(datos.token);
    setCuenta(datos.cuenta);
    await AsyncStorage.setItem(
      CLAVE_ALMACEN,
      JSON.stringify({ token: datos.token, cuenta: datos.cuenta })
    );
    return datos.cuenta;
  }, []);

  /** Ingreso por correo. Lanza ErrorApi si las credenciales no sirven. */
  const iniciarSesion = useCallback(
    async (correo, password) => {
      const { data } = await apiAuth.post('/api/auth/login', {
        correo: correo.trim().toLowerCase(),
        password,
      });
      return guardarSesion(data);
    },
    [guardarSesion]
  );

  /**
   * Ingreso con Google o Facebook. Devuelve null si la persona cerró el
   * navegador sin terminar; lanza ErrorOAuth o ErrorApi si algo falló.
   */
  const iniciarSesionConProveedor = useCallback(
    async (proveedor) => {
      const codigo = await pedirCodigo(proveedor);
      if (!codigo) return null;

      // El código es de un solo uso y vence a los 5 minutos.
      const { data } = await apiAuth.post('/api/auth/oauth/token', { codigo });
      return guardarSesion(data);
    },
    [guardarSesion]
  );

  const valor = {
    cargando,
    token,
    cuenta,
    haySesion: Boolean(token),
    iniciarSesion,
    iniciarSesionConProveedor,
    cerrarSesion,
  };

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  const valor = useContext(SesionContext);
  if (!valor) {
    throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  }
  return valor;
}
