# Backend con microservicios, OAuth 2.0 y reportes en PDF

Evaluación del curso de Node.js · SENA 2026 · Fichas 3406204 y 3406211 · Instructor: Mauricio Rivero.

Backend para una app en React Native que administra el personal de una organización: personas, sus teléfonos y sus perfiles en redes sociales. Antes de ver cualquier dato, cada usuario inicia sesión con **su correo (verificado con EmailJS)**, con **Google** o con **Facebook**, y puede descargar un **reporte en PDF** con todo el personal activo.

Son tres microservicios en Node.js + Express, cada uno con su propio `package.json`, sus variables de entorno, su rama de Git y su despliegue. La base de datos es PostgreSQL en Supabase (solo como base de datos: el registro, la verificación, OAuth y el JWT están implementados en el servicio de autenticación).

> **Un componente, una rama.** Al clonar queda en `main`, que solo trae esta documentación: el código de cada componente vive en su propia rama y aparece al cambiarse a ella.
>
> | Busca… | Comando |
> |---|---|
> | Un microservicio | `git switch srv-autenticacion` · `srv-gestion` · `srv-reportes` |
> | La app en React Native | `git switch app-movil` |
>
> Para tenerlas todas a la vez en una sola carpeta, vea [Ramas](#ramas).

## Arquitectura

```mermaid
flowchart LR
  app["App React Native / Postman"]
  auth["srv-autenticacion :3001<br/>firma el JWT"]
  gest["srv-gestion :3000<br/>verifica el JWT"]
  rep["srv-reportes :3002<br/>verifica el JWT"]
  dbA[("Supabase<br/>esquema authentication")]
  dbG[("Supabase<br/>esquema personal_management")]
  ext["Google · Facebook · EmailJS"]

  app -- "HTTPS" --> auth
  app -- "HTTPS + Bearer JWT" --> gest
  app -- "HTTPS + Bearer JWT" --> rep
  auth --> dbA
  auth --> ext
  gest --> dbG
  rep -- "HTTPS + el mismo JWT<br/>GET /api/usuarios/completo" --> gest
```

| Microservicio | Rama | Puerto local | Datos | Dirección pública (Render) |
|---|---|---|---|---|
| Autenticación | `srv-autenticacion` | 3001 | Esquema `authentication` | https://matias2421-srv-autenticacion.onrender.com |
| Gestión de personal | `srv-gestion` | 3000 | Esquema `personal_management` | https://matias2421-srv-gestion.onrender.com |
| Reportes | `srv-reportes` | 3002 | Sin base propia (pide los datos a gestión por HTTPS) | https://matias2421-srv-reportes.onrender.com |

Los tres corren en Render (plan gratuito, región Virginia) y se despliegan solos con cada `git push` a su rama. La base es PostgreSQL en Supabase (región Ohio), por el *Session pooler*. Como son instancias gratuitas, la primera petición tras 15 minutos sin uso puede tardar cerca de un minuto.

- Los tres comparten `JWT_SECRET`: autenticación firma el token (HS256) y los otros dos lo verifican por sí mismos (401 si falta, es falso o venció).
- Ningún servicio consulta las tablas de otro. Reportes reenvía el token del usuario a gestión.
- Cada servicio está organizado por capas: `routes → middleware → controllers → services → models`. Los controladores no tienen SQL y los modelos no conocen `req` ni `res`.

### Ramas

| Rama | Contenido | ¿Se despliega? |
|---|---|---|
| `main` | Este README, `parametrization/` (SQL), `postman/` y `docs/` (evidencias y PDF de ejemplo) | No |
| `srv-autenticacion` | Solo el microservicio de autenticación, con `package.json`, `.env.example`, `.gitignore` y `src/` en la raíz | Sí |
| `srv-gestion` | Solo el microservicio de gestión de personal | Sí |
| `srv-reportes` | Solo el microservicio de reportes | Sí |
| `app-movil` | La app en React Native (Expo) que consume estos servicios. No forma parte de esta evaluación: la califica otro instructor | No |

Las ramas de servicio no se fusionan entre sí ni con `main`: son ramas independientes (huérfanas), cada una con su propio historial. `app-movil` sigue la misma regla.

Para tener las cuatro ramas a la vez en una sola carpeta se usan *worktrees* de Git: `main` queda en la raíz y cada rama de servicio en una subcarpeta con su nombre (ignoradas por `main`):

```bash
git clone <url-del-repositorio> evaluacion-backend
cd evaluacion-backend                         # rama main
git worktree add srv-autenticacion srv-autenticacion
git worktree add srv-gestion srv-gestion
git worktree add srv-reportes srv-reportes
git worktree add ../app-movil app-movil       # opcional: la app que los consume
```

```text
evaluacion-backend/          rama main: README, parametrization/, postman/, docs/
├── srv-autenticacion/       rama srv-autenticacion: package.json, .env.example, .gitignore, src/
├── srv-gestion/             rama srv-gestion
└── srv-reportes/            rama srv-reportes
app-movil/                   rama app-movil: la app en Expo, fuera de la carpeta del backend
```

Cada subcarpeta es un checkout normal de su rama: `git add`, `git commit` y `git push` dentro de ella actúan solo sobre esa rama.

## Instalación local

Requisitos: Node.js 20.12 o superior, un proyecto de Supabase y una cuenta de EmailJS.

1. En Supabase, abra **SQL Editor** y ejecute [`parametrization/script_homologado.sql`](parametrization/script_homologado.sql). Crea los esquemas `authentication` y `personal_management`, sus tablas y datos de ejemplo ficticios. Se puede ejecutar más de una vez.
2. En cada servicio (con las ramas en sus carpetas, ver arriba):

   ```bash
   cd srv-gestion            # luego srv-autenticacion y srv-reportes
   cp .env.example .env      # y complete los valores (ver "Variables de entorno")
   npm install
   npm start
   ```

3. Abra `http://localhost:3001/`, `http://localhost:3000/` y `http://localhost:3002/`: cada uno responde que está activo.

## Variables de entorno

Los valores reales van en `.env` (local, ignorado por git) o en el panel de la plataforma (despliegue). Cada servicio trae su `.env.example` sin secretos.

| Variable | Autenticación | Gestión | Reportes | Descripción |
|---|:-:|:-:|:-:|---|
| `PORT` | ✓ | ✓ | ✓ | Puerto. Render y Vercel lo asignan solos. |
| `JWT_SECRET` | ✓ | ✓ | ✓ | El mismo valor en los tres. Largo y aleatorio: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `JWT_EXPIRES_IN` | ✓ | | | Duración del token (`1h`, `30m`...). |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | ✓ | ✓ | | Conexión a Supabase por el pooler (ver abajo). |
| `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | ✓ | | | Envío del correo de verificación. |
| `PUBLIC_URL` | ✓ | | | Dirección pública del propio servicio de autenticación. Con ella se arman el enlace de verificación y las direcciones de retorno de Google y Facebook. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | ✓ | | | Credenciales OAuth de Google. Si faltan, `/api/auth/google` responde 503. |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_GRAPH_VERSION` | ✓ | | | Credenciales de Facebook Login (versión por defecto `v23.0`). |
| `APP_REDIRECT_URL` | ✓ | | | A dónde vuelve el navegador tras Google/Facebook **cuando el cliente no pide otra cosa**. Déjela en `{PUBLIC_URL}/api/auth/oauth/resultado`: así el ingreso se comprueba sin la app. |
| `APP_REDIRECT_URLS` | ✓ | | | Otras direcciones de vuelta que un cliente puede pedir con `?retorno=`, separadas por comas. `*` es comodín dentro de un tramo, así que `exp://*/--/auth` cubre cualquier IP. Lo que no esté en la lista se ignora. |

**Volver a una app, no a una web.** Si la dirección de vuelta es un enlace profundo (`appmovil://auth`, `exp://…/--/auth`), el callback **no** redirige a él directamente: Chrome no sigue una redirección del servidor hacia un esquema propio y se queda cargando, sin error. En su lugar redirige a `GET /api/auth/oauth/volver`, una página `https` de este mismo servicio que intenta el salto desde el propio documento —cosa que el navegador sí permite— y deja un botón por si tampoco. El `destino` se comprueba otra vez contra `APP_REDIRECT_URLS`, así que la página no sirve como redirector abierto. Para una vuelta `http`/`https` no interviene nada: la redirección es directa.
| `GESTION_URL` | | | ✓ | Dirección pública de srv-gestion. |
| `GESTION_TIMEOUT_MS`, `GESTION_REINTENTOS` | | | ✓ | Espera por intento (30000) y reintentos (2) al llamar a gestión. |
| `CORS_ORIGIN` | ✓ | ✓ | ✓ | `*` o lista separada por comas. |

**Conexión a Supabase.** La conexión directa (`db.<ref>.supabase.co`) del plan gratuito solo funciona por IPv6, y Render no tiene IPv6. Use el **pooler**: en Supabase → **Connect**, copie el host (`aws-0-<región>.pooler.supabase.com`) y el usuario (`postgres.<ref-del-proyecto>`). En Render use el *Session pooler* (puerto 5432); en Vercel, el *Transaction pooler* (puerto 6543). La conexión va cifrada (SSL). El paquete usado es `pg` con consultas parametrizadas (`$1, $2...`), que funciona en ambos modos.

## Configuración de EmailJS

1. **Email Services** → agregue un servicio (por ejemplo Gmail) → copie el *Service ID*.
2. **Email Templates** → cree una plantilla:
   - **To Email:** `{{to_email}}`
   - **Subject:** `Código de verificación`
   - **Contenido** (variables disponibles):

     ```text
     Hola {{nombre}}:
     Su código de verificación es {{codigo}}. Vence en {{minutos}} minutos.
     También puede verificar su cuenta con este enlace (válido 24 horas):
     {{enlace}}
     ```

   Copie el *Template ID*.
3. **Account → API Keys:** copie la *Public Key* y la *Private Key*.
4. **Account → Security:** active **"Allow EmailJS API for non-browser applications"**. Viene desactivada y, sin ella, EmailJS rechaza el envío desde el backend con un 403.

El correo lo envía siempre el backend (`@emailjs/nodejs` **5.x**: EmailJS rechaza las versiones 2.x con el error 418 *"This SDK version is unsupported"*); la app nunca ve el código. Si el envío falla, el registro igual responde 201 con `"correoEnviado": false` y la persona puede pedir el reenvío. El plan gratuito permite 200 envíos al mes.

## Configuración de Google y Facebook

Las direcciones de retorno se arman con `PUBLIC_URL`:

| Proveedor | Dirección de retorno (registrar exactamente así) |
|---|---|
| Google | `{PUBLIC_URL}/api/auth/google/callback` |
| Facebook | `{PUBLIC_URL}/api/auth/facebook/callback` |

**Google** (console.cloud.google.com):

1. Cree un proyecto → **APIs y servicios → Pantalla de consentimiento de OAuth** (tipo *Externo*, alcances `openid`, `email` y `profile`). Mientras esté en modo *Prueba* solo entran los correos de la lista de **usuarios de prueba**; para que entre cualquiera, complete en *Información de la marca* las direcciones de inicio, privacidad y condiciones, y pulse **Publicar app**. Con estos tres alcances, que no son sensibles, publicar no exige verificación.
2. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
3. En *URIs de redireccionamiento autorizados* agregue `http://localhost:3001/api/auth/google/callback` y la del servicio desplegado (`https://.../api/auth/google/callback`).
4. Copie el ID y el secreto a `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

**Facebook** (developers.facebook.com):

1. **Crear app** → caso de uso *Autenticar y solicitar datos a los usuarios con el inicio de sesión con Facebook*. Permisos: `email` y `public_profile`.
2. **Inicio de sesión con Facebook → Configuración → URI de redireccionamiento de OAuth válidos:** la dirección HTTPS del servicio desplegado. En modo desarrollo `localhost` se admite automáticamente.
3. **Configuración de la app → Básica:** copie el identificador y la clave secreta a `FACEBOOK_APP_ID` y `FACEBOOK_APP_SECRET`.
4. En modo desarrollo solo pueden ingresar las cuentas con un rol en la app (agréguelas en **Roles de la app**).

**Estado en el despliegue y cómo probarlo:**

> **Nota para quien evalúa.** **Google no necesita ningún permiso previo:** la
> pantalla de consentimiento está publicada, así que puede abrir
> `/api/auth/google` y entrar con **cualquier cuenta de Google**. Facebook sí
> sigue restringido, porque Meta exige verificación del negocio para publicar
> una app; si responde que la cuenta no tiene acceso, escríbame y lo agrego como
> Evaluador en menos de un minuto. El flujo completo funcionando contra este
> mismo despliegue está en
> [`docs/evidencias/07a_google.jpg`](docs/evidencias/07a_google.jpg) y
> [`07b_codigo.jpg`](docs/evidencias/07b_codigo.jpg).

- **Google** (proyecto *Microservicio*, cliente `microservicio-web`): está **en producción** desde el 4 de diciembre de 2026, así que entra cualquier cuenta de Google y la lista de usuarios de prueba dejó de aplicar. Publicarla no exigió verificación porque el servicio solo pide los permisos básicos `openid`, `email` y `profile`, que no son sensibles; lo que sí exigió fueron las páginas de inicio, privacidad y condiciones (`/inicio`, `/privacidad`, `/terminos`), que sirve el propio servicio.
- **Facebook** (app *Backend Microservicios SENA*): está en modo desarrollo. Publicarla exige política de privacidad, URL de eliminación de datos y **verificación del negocio**, así que para la revisión el instructor se agrega como **Evaluador** en *Roles de la app → Roles* y acepta la invitación.
- Si la cuenta de Facebook no comparte un correo confirmado, el ingreso termina con el error controlado `sin_correo` y el mensaje dice si el permiso fue negado o si la cuenta no tiene correo (se consulta `/me/permissions`). La app vuelve a pedir el correo con `auth_type=rerequest`.
- Facebook puede llamar al callback varias veces seguidas con el mismo `code` y `state`: las repeticiones reciben el resultado de la primera, sin gastar otra vez el `state`.

### Limitación conocida: Facebook no entrega el correo

El ingreso con Facebook está implementado y llega hasta leer el perfil, pero
**ninguna de las cuentas disponibles devuelve un correo**, así que el flujo
termina siempre en el error controlado `sin_correo`. No es un fallo del
servicio: lo registra él mismo, con el permiso concedido por el usuario. Del
log del 4 de diciembre de 2026, contra el despliegue:

```text
[OAuth facebook] callback recibido: code=sí state=sí error=no
[OAuth facebook] callback repetido: se reutiliza el resultado del primero
[OAuth facebook] perfil sin correo; permiso email: granted
[OAuth facebook] ingreso no completado: sin_correo - Facebook no entregó un
correo electrónico. Su cuenta no tiene un correo confirmado como contacto
principal.
```

`permiso email: granted` sale de consultar `/me/permissions`: Meta confirma
que el permiso está concedido y aun así no manda el dato. Se intentó por tres
caminos:

1. **La cuenta del autor**, agregándole correos confirmados. Meta siguió sin
   entregarlos.
2. **Otra cuenta**, que para aceptar el rol de Evaluador necesita registrar una
   cuenta de *Meta for Developers*; ese registro rechaza todo correo que ya
   pertenezca a alguna cuenta de Meta.
3. **Usuarios de prueba**, el mecanismo oficial de Meta para esto. Su
   documentación avisa: *"We are temporarily removing the ability for apps to
   create new test users"*.

Lo que el servicio sí hace, y se puede comprobar: pide `email` entre los
permisos, lo vuelve a pedir con `auth_type=rerequest`, distingue con
`/me/permissions` entre permiso denegado y cuenta sin correo, y responde con un
mensaje que explica cuál de los dos ocurrió. La evidencia está en
[`docs/evidencias/08_ingreso_facebook_sin_correo.jpg`](docs/evidencias/08_ingreso_facebook_sin_correo.jpg).

**Cómo se prueba sin la app ni Postman:** abra `{PUBLIC_URL}/api/auth/registro` en el navegador para crear una cuenta, recibir el correo, verificarla y entrar; cada paso muestra el código HTTP y la respuesta, así que también se ven los errores controlados. Para OAuth, abra `{PUBLIC_URL}/api/auth/google`. Al volver, la página `/api/auth/oauth/resultado` muestra el código de un solo uso y un botón para cambiarlo por el JWT (o use `POST /api/auth/oauth/token`).

## Despliegue en Render

Un *Web Service* por microservicio:

1. **New → Web Service** → conecte el repositorio → **Branch:** la rama del servicio (`srv-gestion`, `srv-autenticacion` o `srv-reportes`).
2. **Language:** Node (Render propone Docker porque `main` no tiene `package.json`) · **Build Command:** `npm install` · **Start Command:** `npm start` · **Instance type:** Free ($0; Render propone el de $7) · **Advanced → Health Check Path:** `/`.
3. **Environment → Add from .env:** pegue las variables del `.env.example` de ese servicio con sus propios valores (sin `PORT`, que lo pone Render).
4. Orden sugerido:
   1. `srv-gestion` → anote su dirección.
   2. `srv-reportes` con `GESTION_URL` = dirección de gestión.
   3. `srv-autenticacion` → cuando tenga su dirección, ponga `PUBLIC_URL` = esa dirección y `APP_REDIRECT_URL` = `{PUBLIC_URL}/api/auth/oauth/resultado`, y registre las direcciones de retorno en Google y Facebook.
5. Compruebe `GET /` en cada uno.

Un servicio gratuito de Render se duerme tras 15 minutos sin tráfico y tarda cerca de un minuto en despertar: reportes espera hasta 30 s por intento y reintenta 2 veces antes de responder 503. Antes de una revisión, abra las tres direcciones y verifique que el proyecto de Supabase no esté pausado.

En Vercel (un proyecto por servicio, *Branch Tracking* en la rama del servicio) use el *Transaction pooler* (puerto 6543). Cada `src/index.js` exporta `app` y solo llama a `listen()` cuando se ejecuta con `npm start`.

## Endpoints

Todas las respuestas son JSON, excepto el PDF, las redirecciones de OAuth y las páginas de prueba que se abren en el navegador. La sesión viaja en `Authorization: Bearer <token>` (sin cookies).

### srv-autenticacion (`/api/auth`)

| Método y ruta | Entrada | Respuesta |
|---|---|---|
| `GET /` | — | 200: servicio activo (JSON de salud) |
| `GET /inicio`, `/privacidad`, `/terminos` | — | 200: páginas informativas que Google exige para publicar la pantalla de consentimiento |
| `GET /api/auth/registro` | — | 200: formulario de prueba para registrarse, verificar y entrar desde el navegador, sin Postman |
| `POST /api/auth/registro` | `correo`, `password`, `nombre` | 201 y envío del código. 409 si el correo existe. 400 con el campo que falla. |
| `POST /api/auth/verificar` | `correo`, `codigo` (6 dígitos) | 200. 400 si es incorrecto (indica intentos restantes), ya se usó, venció o se agotaron los 5 intentos. |
| `GET /api/auth/verificar?token=` | enlace del correo | 200 (HTML en el navegador, JSON en otros clientes). 400 si es inválido, se usó o venció. |
| `POST /api/auth/reenviar-verificacion` | `correo` | 200 (misma respuesta exista o no la cuenta). Anula el código anterior. 429 si pasó menos de 1 minuto. |
| `POST /api/auth/login` | `correo`, `password` | 200 con `token`. 401 (mismo mensaje para correo inexistente o clave errada). 403 si la clave es correcta pero la cuenta no está verificada. |
| `GET /api/auth/google` y `GET /api/auth/google/callback` | `?retorno=` (opcional) | 302 a Google y regreso a la dirección de vuelta con `?codigo=...` (o `?error=...&mensaje=...`). Sin `retorno`, o si el pedido no está en `APP_REDIRECT_URLS`, vuelve a `APP_REDIRECT_URL` |
| `GET /api/auth/facebook` y `GET /api/auth/facebook/callback` | — | Igual con Facebook |
| `POST /api/auth/oauth/token` | `codigo` | 200 con `token`. 401 si el código es inválido, ya se usó o venció (5 minutos). |
| `GET /api/auth/oauth/resultado?codigo=` | — | 200: página que muestra el código para probar sin la app |
| `GET /api/auth/oauth/volver?destino=` | — | 200: página puente que devuelve el control a la app cuando la vuelta es un enlace profundo. 400 si `destino` no está en `APP_REDIRECT_URLS` |
| `GET /api/auth/perfil` | token | 200 con `id`, `correo`, `nombre`, `verificado`, `metodos`, `fechaCreacion` (sin datos sensibles) |

Respuesta de inicio de sesión (correo, Google o Facebook):

```json
{
  "mensaje": "Inicio de sesión exitoso",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "tipo": "Bearer",
  "expiraEn": "1h",
  "cuenta": { "id": 1, "correo": "persona@ejemplo.com", "nombre": "Persona", "verificado": true, "metodos": ["correo"], "fechaCreacion": "..." }
}
```

El JWT lleva `id`, `correo`, `iat` y `exp`, firmado con HS256.

### srv-gestion (todas las rutas exigen token)

| Recurso | Endpoints |
|---|---|
| Personas | `GET /api/usuarios` (solo activas) · `GET /api/usuarios/completo` (activas con teléfonos y perfiles) · `GET /api/usuarios/:id` (con teléfonos y perfiles) · `POST /api/usuarios` · `PUT /api/usuarios/:id` · `DELETE /api/usuarios/:id` (borrado lógico) |
| Teléfonos | `GET /api/telefonos` · `GET /api/telefonos/usuario/:usuarioId` · `POST /api/telefonos` · `PUT /api/telefonos/:id` · `DELETE /api/telefonos/:id` |
| Redes sociales | `GET /api/redes-sociales` · `POST /api/redes-sociales` · `PUT /api/redes-sociales/:id` · `DELETE /api/redes-sociales/:id` (409 si tiene perfiles) |
| Perfiles sociales | `GET /api/perfiles-sociales` · `GET /api/perfiles-sociales/usuario/:usuarioId` · `POST /api/perfiles-sociales` (409 si la persona ya tiene perfil en esa red) · `PUT` y `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` |

Cuerpos de ejemplo:

```json
// POST /api/usuarios  (edad y estado se ignoran si se envían: los calcula el servidor)
{ "primerNombre": "Laura", "segundoNombre": "Sofía", "primerApellido": "Ñáñez", "segundoApellido": "Ruiz",
  "fechaNacimiento": "2000-12-01", "ciudadDomicilio": "Pasto" }

// POST /api/telefonos  (tipoTelefono: Celular, Fijo, Trabajo u Otro; activo opcional, por defecto true)
{ "numeroTelefono": "+573001112233", "tipoTelefono": "Celular", "usuarioId": 1, "activo": true }

// POST /api/redes-sociales
{ "nombre": "TikTok", "url": "https://www.tiktok.com" }

// POST /api/perfiles-sociales
{ "redSocialId": 2, "usuarioId": 1, "urlPerfil": "https://instagram.com/laura.ejemplo" }
```

`PUT` acepta solo los campos que cambian.

### srv-reportes

| Método y ruta | Respuesta |
|---|---|
| `GET /api/reportes/personas` (token) | 200 `application/pdf` con `Content-Disposition: attachment; filename="reporte_personas_AAAA-MM-DD.pdf"`. 401 sin token válido. 502/503 en JSON si gestión no responde o falla (nunca un PDF incompleto). |

## Errores

Los tres servicios responden los errores con el mismo formato, desde un manejador centralizado (`src/middleware/errorHandler.js`). El cliente nunca recibe trazas, SQL ni datos internos; el detalle queda en el log del servidor.

```json
{ "error": "Datos inválidos", "detalles": [ { "campo": "fechaNacimiento", "mensaje": "No puede ser una fecha futura" } ] }
```

| Código | Cuándo |
|---|---|
| 200 / 201 | Operación correcta / registro creado |
| 400 | Datos inválidos (con todos los campos que fallan), JSON mal formado o referencia inexistente |
| 401 | Sin sesión válida o credenciales incorrectas |
| 403 | Cuenta sin verificar |
| 404 | Registro o ruta inexistente |
| 409 | Registro duplicado o con datos relacionados |
| 429 | Reenvío de verificación antes de 1 minuto |
| 500 | Error interno no previsto |
| 502 / 503 | Un servicio del que se depende (gestión, Google, Facebook, EmailJS, la base) no responde o falla |

## Patrones de diseño

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Strategy** | srv-autenticacion · `src/oauth/ProveedorOAuth.js`, `GoogleProveedor.js`, `FacebookProveedor.js` | Google y Facebook tienen URLs, intercambio del código y perfiles distintos, pero el flujo de ingreso es el mismo. | `OAuthService` ejecuta un único flujo (state → código → identidad → cuenta → código de un solo uso) con cualquier estrategia. Agregar un proveedor no cambia el service. |
| **Factory Method** | srv-autenticacion · `src/oauth/fabricaProveedores.js` | Elegir y construir la estrategia según la ruta, con sus credenciales y su dirección de retorno. | Centraliza la creación y la comprobación de configuración (503 si faltan credenciales). Quien la usa no hace `new GoogleProveedor(...)`. |
| **Adapter** | srv-autenticacion · `adaptarPerfil()` en cada proveedor | Google entrega `sub`, `email_verified`, `name`; Facebook entrega `id`, `email` (opcional), `name`. | Ambos se convierten al mismo formato `{ proveedor, proveedorId, correo, nombre }`, que es lo único que conoce la lógica de cuentas. |
| **Observer** | srv-autenticacion · `src/eventos/busEventos.js` y `suscriptores.js` | El registro y el reenvío deben disparar el correo y la auditoría sin acoplar el service a EmailJS. | `AuthService` publica `verificacion.solicitada`, `cuenta.verificada` e `ingreso.exitoso`; los suscriptores (envío con EmailJS, log de auditoría) reaccionan. Un suscriptor que falla no detiene a los demás. |
| **Decorator** | srv-reportes · `src/clientes/clienteHttp.js` | La llamada a gestión puede tardar (Render dormido) o fallar de forma transitoria. | `ConTiempoLimite`, `ConReintentos` y `ConRegistroDeTiempos` envuelven al `ClienteHttp` con la misma interfaz `pedir()` y se apilan sin modificarlo. |
| **Facade** | srv-reportes · `src/services/reporteService.js` | Generar el reporte implica consultar a gestión, ordenar los datos y dibujar el PDF. | `generarReportePersonas()` es la única entrada para el controlador; los tres subsistemas quedan ocultos. |
| **Singleton** | srv-autenticacion y srv-gestion · `src/config/database.js` | Abrir una conexión por consulta agotaría el pooler de Supabase. | Un único `Pool` por proceso, creado la primera vez que se usa y compartido por todos los services. |

## Validación, encapsulamiento y seguridad

| Dato | Regla | Dónde |
|---|---|---|
| Correo | Formato válido, máximo 255; se guarda sin espacios y en minúsculas | `srv-autenticacion/src/utils/validators.js`, modelo `Cuenta` |
| Contraseña | Mínimo 8 caracteres, con mayúscula, minúscula y número | `validators.js` |
| Textos | Obligatorios cuando corresponde y sin superar la columna (100 / 255) | Modelos de srv-gestion |
| Fecha de nacimiento | `AAAA-MM-DD`, fecha real (no 30 de febrero), desde 1900 y no futura (hora de Colombia) | `srv-gestion/src/utils/validacion.js` |
| Teléfono y tipo | 7 a 15 dígitos con `+` inicial opcional; tipo en Celular, Fijo, Trabajo u Otro | Modelo `Telefono` |
| Direcciones web | Deben empezar por `http://` o `https://` | Modelos `RedSocial` y `PerfilSocial` |
| Identificadores | Enteros positivos (en la ruta y en el cuerpo) | `validarId()` |
| Campos calculados | La edad, el estado de la persona y la verificación de la cuenta nunca se toman del cliente | Modelos `Usuario` y `Cuenta` |

- **Modelos con campos privados** (`#`) y setters que validan: `Cuenta`, `Usuario`, `Telefono`, `RedSocial`, `PerfilSocial`. Los errores de varios campos se devuelven juntos.
- **Contraseñas** con `crypto.scrypt` y sal aleatoria por contraseña; comparación en tiempo constante. Si el correo no existe, el login calcula igual un hash para no delatar qué correos están registrados.
- **Códigos, enlaces, `state` y códigos de un solo uso** se guardan como HMAC-SHA256, nunca en claro. El código de verificación es aleatorio (`crypto.randomInt`), de un solo uso, vence en 15 minutos y admite 5 intentos (contados de forma atómica en la base); el enlace vence en 24 horas.
- **OAuth:** `state` aleatorio guardado en la base y consumido una sola vez en el callback; una sola cuenta por correo (si el correo ya existía sin verificar, se anula su contraseña); el JWT nunca viaja en la URL. La dirección
  de vuelta viaja dentro del propio `state` y se comprueba contra
  `APP_REDIRECT_URLS` al regresar: manipularla no sirve de nada, así que el
  servicio no es un redirector abierto.
- **SQL** siempre con parámetros (`sql\`... ${valor}\`` se convierte en `$1, $2...`); nunca se concatenan valores.
- **Respuestas** sin contraseñas, hashes, códigos ni secretos. Los secretos solo existen en variables de entorno.

## Reporte en PDF

- **Paquete:** [`pdfkit`](https://www.npmjs.com/package/pdfkit), declarado en `dependencies` de `srv-reportes/package.json`. Se instala con:

  ```bash
  npm install pdfkit
  ```

- **Contenido:** título, fecha y hora de generación (hora de Colombia), correo de quien lo pidió, total de personas activas y, por cada persona: nombre completo, fecha de nacimiento, edad, ciudad, sus teléfonos (número, tipo, activo o inactivo) y sus perfiles sociales (red y dirección). Si no tiene teléfonos o perfiles, aparece "Sin registros".
- **Presentación:** tablas que miden el alto real de cada fila (las direcciones largas se parten sin superponerse), cambio de página sin cortar los bloques, cabeceras repetidas al continuar una tabla y "Página X de Y" en todas las páginas.
- Si no hay personas activas, el PDF lo indica. El archivo se genera completo en memoria y se envía; no se guarda en el servidor.

## Colección de Postman

[`postman/Evaluacion_Backend.postman_collection.json`](postman/Evaluacion_Backend.postman_collection.json): 52 peticiones en 8 carpetas, con casos correctos y de error, y pruebas automáticas del código HTTP y del formato de error.

1. Importe la colección. `AUTH_URL`, `GESTION_URL` y `REPORTES_URL` ya apuntan a los servicios desplegados en Render; en **Variables**, ponga su correo en `CORREO` y su contraseña en `PASSWORD`.
2. Ejecute la carpeta 1 en orden. Tras "Registro", copie el código del correo en `CODIGO_VERIFICACION`. "Login" guarda el JWT en `TOKEN`.
3. Las carpetas 3 a 7 crean, consultan y borran sus propios datos de prueba.

## Entregables

- [x] Repositorio público con las ramas `main`, `srv-autenticacion`, `srv-gestion` y `srv-reportes`, y commits progresivos.
- [x] Los tres servicios desplegados en Render y sus direcciones en la tabla de arquitectura.
- [x] Registro, verificación por correo (EmailJS), inicio de sesión, CRUD y reporte probados contra el despliegue.
- [x] Ingreso con Google probado en el despliegue (vincula la identidad a la cuenta existente).
- [ ] Ingreso con Facebook completo en el despliegue. El flujo está implementado y probado hasta la lectura del perfil, pero Meta no entrega el correo de ninguna de las cuentas disponibles, así que termina en el error controlado `sin_correo`. Ver [Limitación conocida](#limitación-conocida-facebook-no-entrega-el-correo).
- [ ] Cuenta de prueba verificada enviada al instructor **por un medio privado** (no se escribe en el repositorio).
- [x] Scripts SQL con datos ficticios (`parametrization/`).
- [x] Colección de Postman (`postman/`) apuntando a los servicios desplegados.
- [x] Capturas en [`docs/evidencias/`](docs/evidencias/) (lista en ese README). Todas salvo un ingreso con Facebook completado, por la limitación de arriba.
- [x] [`docs/reporte_ejemplo.pdf`](docs/reporte_ejemplo.pdf) generado por el sistema desplegado.
