# Talento · El registro del personal de su empresa

Aplicación en React Native (Expo) para que una empresa lleve el control de su
gente: quién trabaja aquí, cómo contactarlo y dónde encontrarlo en redes.
Se entra con correo verificado, con Google o con Facebook.

El aspecto y el lenguaje de la app están definidos en
[`design-system/talento/MASTER.md`](design-system/talento/MASTER.md): colores
con el contraste medido, tipografía, estructura de pestañas y la regla de la
que salen casi todos los textos — **la app no habla como la base de datos**.

El backend vive en **este mismo repositorio**, en las ramas `srv-autenticacion`,
`srv-gestion` y `srv-reportes`; su documentación está en la rama `main`. Los
tres servicios están desplegados en Render. Esta rama, `app-movil`, contiene
solo la app.

## Qué hace

| Pantalla | Qué permite |
|---|---|
| Ingreso | Entrar con un correo verificado, con **Google** o con **Facebook**. El JWT se guarda en el dispositivo y la sesión sobrevive al cierre de la app |
| Registro | Crear la cuenta, recibir el código por correo, verificarla o pedir otro código. Al verificar entra sola, sin volver a pedir la contraseña |
| Reporte | Descargar en PDF el listado de personas activas con sus teléfonos y perfiles |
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

## Ingreso con Google y Facebook

El backend hace todo el flujo OAuth 2.0; la app solo lo abre y recoge el
resultado:

1. La app abre el navegador en
   `{AUTH_URL}/api/auth/google?retorno=<su dirección de vuelta>`.
2. El servicio lleva al proveedor y recibe la vuelta en su propio callback.
3. El servicio redirige a esa dirección con `?proveedor=…&codigo=…`, o con
   `?error=…&mensaje=…` si algo falló. **El JWT nunca viaja en la
   dirección**: solo un código de un solo uso que vence en cinco minutos.
4. La app cambia ese código por el JWT en `POST /api/auth/oauth/token`.

La dirección de vuelta **cambia según dónde corra la app**:

| Dónde corre la app | Dirección de vuelta |
|---|---|
| Compilación propia (EAS o `expo run`) | `appmovil://auth` |
| Dentro de Expo Go | `exp://<ip-del-equipo>:8081/--/auth` |
| En navegador | `http://localhost:8081/auth` |

El servicio solo respeta la que se le pide si figura en su lista
`APP_REDIRECT_URLS` (admite `*` como comodín, así que `exp://*/--/auth` cubre
cualquier IP). Si no figura, vuelve a su `APP_REDIRECT_URL` y la app no recibe
el código. La pantalla de ingreso muestra la dirección exacta en letra pequeña
mientras la app corre en modo desarrollo, para no tener que adivinarla. El
`scheme` `appmovil` está declarado en `app.json`.

## Estructura

```text
app/                      rutas (Expo Router: cada archivo es una pantalla)
├── _layout.js            sesión + portero de navegación
├── login.js              ingreso por correo
├── registro.js           crear la cuenta y verificarla (dos pasos, una pantalla)
├── auth.js               vuelta del navegador tras Google o Facebook
└── (tabs)/               las cinco pestañas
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

- **Pantalla de perfil.** El servicio ofrece `GET /api/auth/perfil`, pero la
  app no lo usa: muestra los datos de la cuenta que vinieron con el ingreso.
- **Recuperar la contraseña.** El backend todavía no tiene ese flujo.
