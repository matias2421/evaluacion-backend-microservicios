// El estado del equipo, encima de la lista.
//
// Por qué existe: la pantalla abría con una lista cruda, y una lista no
// responde la primera pregunta que uno trae al abrir la app —cuánta gente hay
// y si falta alguien—. Tres números la responden antes de leer una sola fila.
//
// No pide nada al servidor: se calcula con las mismas personas que ya se
// descargaron para la lista. Un número que tarda en llegar es peor que no
// tenerlo.

import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio, fuentes, radio } from '../ui/tema';

/** Los cuatro datos que se muestran, a partir de la lista ya cargada. */
export function resumirEquipo(personas) {
  const total = personas.length;

  const ciudades = new Set(
    personas.map((p) => (p.ciudadDomicilio ?? '').trim()).filter(Boolean)
  ).size;

  const edades = personas.map((p) => p.edad).filter((e) => Number.isFinite(e));
  const edadPromedio = edades.length
    ? Math.round(edades.reduce((suma, e) => suma + e, 0) / edades.length)
    : null;

  // El identificador es autoincremental, así que el mayor es el último que
  // se dio de alta. No hay fecha de creación en el servicio.
  const ultimo = personas.reduce(
    (mayor, p) => (mayor === null || p.id > mayor.id ? p : mayor),
    null
  );

  return { total, ciudades, edadPromedio, ultimo };
}

function Dato({ valor, etiqueta }) {
  return (
    <View style={estilos.dato}>
      <Text style={estilos.valor}>{valor}</Text>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
    </View>
  );
}

export default function ResumenEquipo({ personas, nombre }) {
  const { total, ciudades, edadPromedio, ultimo } = resumirEquipo(personas);

  if (total === 0) return null;

  return (
    <View style={estilos.bloque}>
      {nombre ? (
        <Text style={estilos.saludo} numberOfLines={1}>
          Hola, {nombre}
        </Text>
      ) : null}

      <Text style={estilos.titular}>
        {total === 1 ? 'Hay 1 persona en el equipo' : `Hay ${total} personas en el equipo`}
      </Text>

      <View style={estilos.fila}>
        <Dato valor={total} etiqueta={total === 1 ? 'activo' : 'activos'} />
        <Dato valor={ciudades} etiqueta={ciudades === 1 ? 'ciudad' : 'ciudades'} />
        <Dato
          valor={edadPromedio ?? '—'}
          etiqueta={edadPromedio ? 'edad media' : 'sin edades'}
        />
      </View>

      {ultimo ? (
        <Text style={estilos.pie} numberOfLines={1}>
          Último en entrar: {ultimo.nombreCompleto}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: espacio.md,
    marginBottom: espacio.md,
  },
  saludo: {
    color: colores.textoSuave,
    fontSize: 13,
  },
  titular: {
    fontFamily: fuentes.titulo,
    fontSize: 18,
    color: colores.texto,
    marginTop: espacio.xs,
  },
  fila: {
    flexDirection: 'row',
    gap: espacio.sm,
    marginTop: espacio.md,
  },
  dato: {
    flex: 1,
    backgroundColor: colores.principalClaro,
    borderRadius: radio,
    paddingVertical: espacio.sm,
    paddingHorizontal: espacio.xs,
    alignItems: 'center',
  },
  valor: {
    fontFamily: fuentes.tituloFuerte,
    fontSize: 24,
    color: colores.principal,
  },
  etiqueta: {
    color: colores.textoSuave,
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  pie: {
    color: colores.textoSuave,
    fontSize: 13,
    marginTop: espacio.md,
  },
});
