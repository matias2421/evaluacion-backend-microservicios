# Evidencias

Capturas pedidas en el numeral 10 del enunciado. Todas tomadas contra los servicios **desplegados** y sin secretos visibles (tape tokens completos, contraseñas, claves de EmailJS, Google, Facebook y Supabase).

| Archivo sugerido | Qué debe mostrar |
|---|---|
| `01_despliegue_autenticacion.png` | Panel de Render/Vercel con el servicio, su rama `srv-autenticacion` y `GET /` respondiendo |
| `02_despliegue_gestion.png` | Igual para `srv-gestion` |
| `03_despliegue_reportes.png` | Igual para `srv-reportes` |
| `04_registro.png` | `POST /api/auth/registro` con 201 y `"correoEnviado": true` |
| `05_correo_recibido.png` | El correo de verificación en la bandeja de entrada |
| `06_verificacion_y_login.png` | `POST /api/auth/verificar` (200) y `POST /api/auth/login` (200 con token) |
| `07_ingreso_google.png` | Pantalla de Google y la página `/api/auth/oauth/resultado` con el código |
| `08_ingreso_facebook.png` | Igual con Facebook |
| [`08_ingreso_facebook_sin_correo.jpg`](08_ingreso_facebook_sin_correo.jpg) | Facebook sin correo: el servicio desplegado responde con el error controlado `sin_correo` (la cuenta autorizó el permiso, pero Facebook no entregó un correo confirmado) |
| `09_personas.png` | Una operación de personas (p. ej. crear, 201) |
| `10_telefonos.png` | Una operación de teléfonos |
| `11_redes_sociales.png` | Una operación de redes sociales |
| `12_perfiles_sociales.png` | Una operación de perfiles sociales |
| `13_errores_controlados.png` | Ejemplos de 400, 401, 403, 404 y 409 con el formato `{ error, detalles }` |
| `14_reporte_descargado.png` | `GET /api/reportes/personas` con 200 y el PDF abierto |

El PDF generado por el sistema desplegado va en `docs/reporte_ejemplo.pdf`.
