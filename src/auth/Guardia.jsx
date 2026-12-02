// Portero de la navegación: manda al login a quien no tenga sesión y saca del
// login a quien ya la tenga. No pinta nada en pantalla.

import { useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { useSesion } from './SesionContext';

export default function Guardia() {
  const { cargando, haySesion } = useSesion();
  const segmentos = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (cargando) return;

    const dentroDeLaApp = segmentos[0] === '(tabs)';

    if (!haySesion && dentroDeLaApp) {
      router.replace('/login');
    } else if (haySesion && !dentroDeLaApp) {
      router.replace('/');
    }
  }, [cargando, haySesion, segmentos, router]);

  return null;
}
