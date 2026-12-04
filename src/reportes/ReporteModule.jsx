// Pantalla del reporte en PDF.
//
// Es la única que habla con el tercer microservicio. No muestra los datos:
// los pide ya dibujados en PDF y los entrega al sistema.

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { descargarReportePersonas } from '../api/reportes';
import { AvisoError, Boton, Tarjeta } from '../ui/componentes';
import { colores, espacio } from '../ui/tema';

export default function ReporteModule() {
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const descargar = async () => {
    setError(null);
    setAviso(null);
    setDescargando(true);
    try {
      setAviso(await descargarReportePersonas());
    } catch (fallo) {
      setError(fallo);
    } finally {
      setDescargando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Tarjeta>
        <Text style={estilos.titulo}>Reporte de personal</Text>
        <Text style={estilos.parrafo}>
          Un PDF con todas las personas activas: nombre completo, fecha de
          nacimiento, edad y ciudad, con sus teléfonos y sus perfiles en redes
          sociales. Quien no tenga unos u otros aparece igual, con la nota «Sin
          registros».
        </Text>
        <Text style={estilos.nota}>
          Lo genera el servicio de reportes, que no consulta la base de datos:
          le pide los datos al servicio de gestión reenviando su sesión.
        </Text>
      </Tarjeta>

      <AvisoError error={error} />

      {aviso ? (
        <View style={estilos.exito}>
          <Text style={estilos.exitoTexto}>{aviso}</Text>
        </View>
      ) : null}

      <Boton
        titulo="Descargar el PDF"
        onPress={descargar}
        cargando={descargando}
      />

      <Text style={estilos.pie}>
        El servicio usa un plan gratuito: si lleva rato sin uso, la descarga
        puede tardar cerca de un minuto la primera vez.
      </Text>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: {
    padding: espacio.md,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  titulo: { fontSize: 17, fontWeight: '700', color: colores.texto },
  parrafo: { color: colores.texto, marginTop: espacio.sm, lineHeight: 20 },
  nota: {
    color: colores.textoSuave,
    marginTop: espacio.sm,
    fontSize: 13,
    lineHeight: 18,
  },
  exito: {
    backgroundColor: '#e8f5ee',
    borderRadius: 12,
    padding: espacio.md,
    marginBottom: espacio.md,
  },
  exitoTexto: { color: colores.acento, fontWeight: '600' },
  pie: {
    marginTop: espacio.md,
    color: colores.textoSuave,
    fontSize: 12,
    textAlign: 'center',
  },
});
