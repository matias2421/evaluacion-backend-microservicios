# App móvil · Gestión de personal

Aplicación en React Native (Expo) que consume el backend de microservicios de
la evaluación: ingreso con correo y administración de personas, teléfonos,
redes sociales y perfiles sociales.

El backend vive en otro repositorio
([evaluacion-backend-microservicios](https://github.com/matias2421/evaluacion-backend-microservicios))
y está desplegado en Render.

## Qué hace

| Pantalla | Qué permite |
|---|---|
| Ingreso | Entrar con un correo verificado. El JWT se guarda en el dispositivo y la sesión sobrevive al cierre de la app |
| Personas | Listar, crear, editar y eliminar (borrado lógico). La edad la calcula el servidor |
| Teléfonos | Listar, crear, editar y eliminar. Tipo entre Celular, Fijo, Trabajo u Otro |
| Redes sociales | Listar, crear, editar y eliminar. El servidor impide borrar una red con perfiles |
| Perfiles sociales | Listar, crear, editar y eliminar. Una persona no puede repetir red social |

Todas las pantallas se refrescan tirando hacia abajo, muestran los errores del
servidor con el campo que falla y cierran la sesión solas si el token caduca.

## Requisitos

- Node.js 20 o superior.
- La aplicación [Expo Go](https://expo.dev/go) en el teléfono, o un navegador
  para la versión web.

## Instalación

```bash
npm install
cp .env.example .env
```

El `.env` solo lleva las direcciones públicas de los servicios. Las variables
`EXPO_PUBLIC_*` quedan incrustadas en la app, así que **ahí nunca van claves**.

| Variable | Para qué |
|---|---|
| `EXPO_PUBLIC_AUTH_URL` | Servicio de autenticación (firma el JWT) |
| `EXPO_PUBLIC_GESTION_URL` | Servicio de gestión de personal (verifica el JWT) |
| `EXPO_PUBLIC_REPORTES_URL` | Servicio de reportes (aún no lo usa la app) |

## Cómo ejecutarla

```bash
npm start      # abre el menú de Expo: escanee el código QR con Expo Go
npm run web    # la abre en el navegador
npm run android
```

Como los servicios corren en el plan gratuito de Render, la primera petición
después de un rato sin uso tarda cerca de un minuto: la app espera hasta 70
segundos antes de darla por fallida.

## Estructura

```text
app/                      rutas (Expo Router: cada archivo es una pantalla)
├── _layout.js            sesión + portero de navegación
├── login.js              ingreso por correo
└── (tabs)/               las cuatro pestañas
src/
├── api/                  una función por endpoint, sobre dos instancias de axios
├── auth/                 contexto de sesión, portero y botón de salir
├── personas|telefonos|redes|perfiles/   un módulo por recurso
├── ui/                   tema y componentes compartidos
└── utils/                ayudas pequeñas
```

El token se inyecta en un interceptor de axios (`src/api/cliente.js`), así que
ninguna pantalla se ocupa de las cabeceras. Ese mismo interceptor traduce los
errores del backend —que llegan como `{ error, detalles }`— a un objeto
`ErrorApi` con el mensaje y los campos que fallaron.

## Lo que falta

- **Ingreso con Google y Facebook.** El backend ya lo resuelve: redirige a
  `APP_REDIRECT_URL` con un código de un solo uso que se cambia por el JWT en
  `POST /api/auth/oauth/token`. Para la app hay que apuntar esa variable al
  enlace profundo `appmovil://auth` (el `scheme` ya está configurado) y recoger
  el código con `expo-linking`.
- **Descarga del reporte PDF** desde el servicio de reportes.
- **Registro y verificación** de cuentas nuevas desde la app.
