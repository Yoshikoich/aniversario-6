# Añilist · Guía para el responsable del bot y Claude

**Estado actual** — El sitio de producción es [aniversario-6-anilist.netlify.app](https://aniversario-6-anilist.netlify.app). La rama `main` de `Yoshikoich/aniversario-6` alimenta Netlify. La aplicación usa Supabase desde el servidor. El código de la API está en [src/pages/api/event.ts](src/pages/api/event.ts) y las reglas en [PLAN.md](PLAN.md).

## Pendiente de autorización del propietario · Visibilidad de Netlify

**Mantener el sitio privado por ahora.** No modificar la visibilidad, deshabilitar controles de acceso ni publicar mensajes de prueba en el servidor por iniciativa propia. La persona propietaria decidirá cuándo abrir el acceso.

Netlify exige actualmente una sesión del equipo para todo el sitio, incluida la ruta `/api/event`. Un administrador con sesión de Netlify puede ver la pantalla de Añilist mientras que el bot y un miembro normal de Discord reciben una página HTML de inicio de sesión. El secreto del bot solo sirve cuando la petición llega al servidor de Añilist.

| Respuesta | Qué significa | Acción |
|---|---|---|
| HTTP 401 con HTML y «Login Redirect» o redirección al acceso de Netlify | La petición se detuvo antes de llegar a la aplicación | Avisar al propietario y esperar. No reenviar el secreto a una redirección. |
| HTTP 401 con JSON al abrir la web sin sesión de Añilist | La aplicación pide un enlace válido de Discord | Es el resultado esperado para una visita sin sesión cuando Netlify permite llegar a la web. |
| HTTP 400 con JSON en una operación del bot | Se rechazó la solicitud | Comprobar cabeceras, operación, servidor y configuración de ambos extremos. |

Cuando el propietario autorice el cambio, revisar con él la visibilidad de **producción** en el [panel de Netlify](https://app.netlify.com/projects/aniversario-6-anilist). El objetivo es que los miembros puedan cargar la pantalla de entrada y el bot pueda llamar a la API sin cuenta de Netlify. Mantener privados el repositorio, la base de datos y los datos de participantes. Conservar la validación de sesión y roles en el servidor. Al abrir producción, el HTML y las imágenes podrán ser accesibles públicamente. Revisar por separado las vistas previas.

## Configuración que debe coordinar el equipo

| Variable | Dónde y para qué |
|---|---|
| SITE_ORIGIN | Netlify. Valor exacto `https://aniversario-6-anilist.netlify.app`, sin barra final. El servidor lo usa para construir los enlaces. |
| BOT_SECRET | Mismo secreto aleatorio en el servidor del bot y en Netlify. Independiente del token de Discord. |
| GUILD_ID | Netlify. ID del servidor de Añilist como cadena. El bot debe validar el mismo servidor. |
| ADMIN_ROLES | Netlify. IDs de roles de administración separados por comas, sin espacios. |
| SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY | Exclusivas del servidor web. El bot no necesita acceso directo a Supabase. |

Guardar los secretos en los gestores de variables de cada servicio. No incluirlos en el repositorio, mensajes, capturas, registros ni conversaciones con asistentes. Desplegar de nuevo la web después de modificar variables. Acordar además el canal de finalistas, la zona horaria y quién gestiona los resultados.

## Contrato de la API

Enviar ambas operaciones mediante `POST https://aniversario-6-anilist.netlify.app/api/event` con `Content-Type: application/json` y `Authorization: Bearer <BOT_SECRET>`. No seguir redirecciones. Comprobar el código de respuesta y el tipo de contenido antes de procesar JSON.

### Acceso mediante el botón Participar

Obtener la identidad y los roles de la interacción de Discord. Verificar que la persona sigue perteneciendo al servidor. Los IDs se transmiten como cadenas, nunca como números de JavaScript.

```json
{"op":"link","guild":"ID_SERVIDOR","uid":"ID_USUARIO","name":"Nombre visible","roles":["ID_ROL"]}
```

La respuesta incluye `link`. Comprobar el origen exacto y el fragmento `#login=`. Enviar el enlace devuelto, sin reconstruirlo, solo en una respuesta efímera. No registrarlo. Caduca a los cinco minutos y se canjea una vez. La sesión dura siete días. Solicitar otro enlace recupera la cuenta por ID. Los roles se actualizan al emitir un enlace. La revocación automática al abandonar el servidor sigue pendiente.

### Publicación mensual

```json
{"op":"finalists"}
```

La respuesta contiene `month`, `phase` e `items`. Cada elemento incluye `id`, `text` y `difficulty`. No hay categorías. No revelar autores. Desactivar las menciones automáticas de Discord al publicar textos de usuarios.

El calendario inicial usa UTC. Días 1–17 para envíos, 18–24 para prevotación, 25 para finalistas y 26–28 para votar en Discord. El panel permite modificar fechas. Consultar el día 25 y publicar solo durante la fase `Finalistas` con entre 6 y 12 elementos. Guardar el ID del mensaje por evento y mes para evitar duplicados tras reinicios. Avisar al staff ante incidencias. El staff registra los seis ganadores en la web antes del cambio de mes, incluido febrero. Acordar el mecanismo de voto de Discord y los desempates antes del lanzamiento.

## Prueba conjunta cuando se autorice el acceso

- [ ] Desde una ventana privada, verificar que se ve la entrada y que no se pueden consultar propuestas sin sesión.
- [ ] Probar un enlace efímero, comprobar el dominio nuevo y confirmar que el mismo enlace no se puede reutilizar.
- [ ] Comprobar un miembro normal, un administrador y una cuenta bloqueada. Confirmar que un nuevo enlace conserva la identidad.
- [ ] Ensayar finalistas en un canal de pruebas autorizado. Verificar que repetir la consulta no duplica el mensaje.
- [ ] Verificar que el bot informa de los errores sin mostrar secretos ni enlaces personales.
