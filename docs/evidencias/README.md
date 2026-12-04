# Evidencias

Capturas pedidas en el numeral 10 del enunciado. Todas están tomadas contra los
servicios **desplegados en Render** y sin secretos a la vista: en la captura del
inicio de sesión el token aparece tapado, y no hay contraseñas ni claves de
EmailJS, Google, Facebook o Supabase.

En las capturas de Postman la dirección aparece como `{{AUTH_URL}}` o
`{{GESTION_URL}}`; en cada una se dejó el cursor encima para que el globo
muestre la dirección real del servicio desplegado.

| Archivo | Qué muestra |
|---|---|
| [`01_despliegue_autenticacion.jpg`](01_despliegue_autenticacion.jpg), [`02_despliegue_gestion.jpg`](02_despliegue_gestion.jpg), [`03_despliegue_reportes.jpg`](03_despliegue_reportes.jpg) | Panel de Render de cada servicio: Node, plan Free, repositorio y rama, commit desplegado, estado *Live* y dirección pública |
| [`04_registro.jpg`](04_registro.jpg) | `POST /api/auth/registro` → **201 Created** con `"correoEnviado": true` y la cuenta creada como no verificada |
| [`05_correo_recibido.jpg`](05_correo_recibido.jpg) | El correo de verificación recibido en la bandeja del destinatario, con el código y el enlace de verificación |
| [`05b_destinatario.jpg`](05b_destinatario.jpg) | El mismo correo con los detalles desplegados: `para: autoprime.atalier@gmail.com`, es decir, llegó a la dirección que se registró |
| [`06a_verificacion.jpg`](06a_verificacion.jpg) | `POST /api/auth/verificar` con el código recibido → **200 OK**, *"Cuenta verificada. Ya puede iniciar sesión."* |
| [`06b_login.jpg`](06b_login.jpg) | `POST /api/auth/login` → **200 OK** con el JWT (tapado), `tipo: Bearer`, `expiraEn: 1h` y la cuenta ya verificada |
| [`07a_google.jpg`](07a_google.jpg) | Pantalla de Google para entrar al servicio desplegado (*Ir a matias2421-srv-autenticacion.onrender.com*). Recortada: el selector mostraba también cuentas de otras personas |
| [`07b_codigo.jpg`](07b_codigo.jpg) | Vuelta del flujo OAuth a `/api/auth/oauth/resultado`: *"Ingreso con google correcto"* y el código de un solo uso que se canjea por el JWT (vence en 5 minutos) |
| [`08_ingreso_facebook_sin_correo.jpg`](08_ingreso_facebook_sin_correo.jpg) | Facebook sin correo: el servicio desplegado responde con el error controlado `sin_correo` (la cuenta autorizó el permiso, pero Facebook no entregó un correo confirmado) |
| [`09_personas.jpg`](09_personas.jpg) | `POST /api/usuarios` → **201 Created**, con la edad calculada en el servidor y `estado: 1` |
| [`10_telefonos.jpg`](10_telefonos.jpg) | `POST /api/telefonos` → **201 Created**, tipo `Celular` asociado a la persona creada |
| [`11_redes_sociales.jpg`](11_redes_sociales.jpg) | `POST /api/redes-sociales` → **201 Created** |
| [`12_perfiles_sociales.jpg`](12_perfiles_sociales.jpg) | `POST /api/perfiles-sociales` → **201 Created**, con la red social embebida en la respuesta |
| [`13a_error_400_validacion.jpg`](13a_error_400_validacion.jpg) | **400** `{ error, detalles }`: url sin `http://` ni `https://`, indicando el campo que falla |
| [`13b_error_401_sin_token.jpg`](13b_error_401_sin_token.jpg) | **401**: petición a gestión sin `Authorization: Bearer` |
| [`13c_error_403_sin_verificar.jpg`](13c_error_403_sin_verificar.jpg) | **403**: contraseña correcta pero cuenta sin verificar |
| [`13d_error_404_inexistente.jpg`](13d_error_404_inexistente.jpg) | **404**: persona que no existe o fue eliminada |
| [`13e_error_409_duplicado.jpg`](13e_error_409_duplicado.jpg) | **409**: la persona ya tiene un perfil en esa red social |
| [`14_reporte_pdf.png`](14_reporte_pdf.png) | Primera página del PDF generado por el servicio desplegado ([`docs/reporte_ejemplo.pdf`](../reporte_ejemplo.pdf)) |

## Sobre el ingreso con Facebook

No hay captura de un ingreso con Facebook completado, y no por falta de
intentos: Meta no entrega el correo de ninguna de las cuentas disponibles,
aunque el permiso figure como concedido. El servicio lo detecta y responde con
su error controlado, que es lo que muestra
[`08_ingreso_facebook_sin_correo.jpg`](08_ingreso_facebook_sin_correo.jpg).

El detalle completo —el registro del servicio y los tres caminos que se
intentaron— está en la sección *Limitación conocida* del
[README](../../README.md).

## Registro de pruebas contra el despliegue

[`pruebas_postman_render.txt`](pruebas_postman_render.txt): las 46 peticiones
automatizables de la colección de Postman ejecutadas contra los tres servicios
en Render, con fecha, método, dirección, código obtenido y código esperado.
Cubre la salud de los servicios, el ingreso por correo (409, 400, 401, 200), el
perfil, una operación de cada recurso (personas, teléfonos, redes y perfiles
sociales), los errores controlados (400, 401, 404, 409) y la descarga del PDF.
No incluye tokens ni contraseñas.
