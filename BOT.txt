# Añilist · Guía de integración para el responsable del bot y Claude

## Qué mantener hoy

El comando /aniversario ya entregó enlaces en Discord y el equipo comprobó el acceso con y sin rol administrativo. Mantener ese flujo. La nueva votación se resuelve por completo en la web. Eliminar de los planes del bot cualquier consulta de finalistas, Top 12, segunda votación o anuncio automático. El staff decidirá qué compartir manualmente.

1. Validar que la interacción provenga del servidor permitido y que el solicitante sea miembro. Tomar su ID, nombre y roles de Discord. Usar cadenas para los IDs, sin convertirlos a números de JavaScript.
2. Desde el servidor del bot, enviar esta solicitud con los valores reales en lugar de los ejemplos.

~~~http
POST https://aniversario-6-anilist.netlify.app/api/event
Content-Type: application/json
Authorization: Bearer <BOT_SECRET>

{"op":"link","guild":"ID_SERVIDOR","uid":"ID_USUARIO","name":"Apodo","roles":["ID_ROL"]}
~~~

3. Una respuesta satisfactoria contiene un objeto como el siguiente.

~~~json
{"link":"https://aniversario-6-anilist.netlify.app/#login=EJEMPLO"}
~~~

4. Usar la URL completa sin modificar en el botón Participar de una respuesta efímera. El enlace dura cinco minutos y sirve una vez. Para renovarlo repetir /aniversario. Ante fallo responder en privado y registrar solo el código de estado y la hora. Nunca imprimir credenciales, cabeceras de autorización ni enlaces de acceso.

BOT_SECRET es la clave compartida entre bot y web. Es diferente del token de Discord. GUILD_ID identifica Añilist. ADMIN_ROLES contiene IDs separados por comas. La web compara la lista recibida al emitir el enlace y actualiza los permisos. En producción la sesión dura siete días fijos hasta desplegar la etapa 2. En la rama de desarrollo se renueva con cada solicitud autenticada y puede cerrarse en un dispositivo o en todos. SITE_ORIGIN indica el origen de producción. Las claves de Supabase permanecen en la web. No se necesita acceso del bot a la base.

## Etapa 2 · Implementada en la web de desarrollo

No activar los eventos en producción hasta desplegar la web nueva y coordinar el ensayo con el responsable del bot. Se conserva el mismo POST, BOT_SECRET y GUILD_ID. No hace falta una nueva clave. El bot actual puede seguir enviando link con name y roles.

### Nombre y foto

Incluir en link, member_join y member_update la lista completa de roles actuales como cadenas, incluso si está vacía. Enviar nick (apodo de Añilist), globalName y username. La web usa el primero no vacío en ese orden y mantiene name como alternativa de compatibilidad.

El bot elige el avatar del servidor, después el global y finalmente el predeterminado. Enviar en avatar una imagen estática cuadrada como cadena data:image/png;base64, seguida de los datos PNG en Base64, sin saltos de línea. Máximo 128 × 128 px y 16 KiB de imagen antes de codificar. Probar 64 × 64 si pesa demasiado. La web valida el formato y tamaño. No enviar enlaces externos, GIF ni SVG. Omitir avatar conserva la copia anterior si la descarga falla. Enviar null la elimina del perfil actual. Sin imagen se muestra una inicial.

~~~json
{"op":"link","guild":"ID_SERVIDOR","uid":"ID_USUARIO","nick":"Luz","globalName":"Luna","username":"luna","roles":["ID_ROL"]}
~~~

El perfil usa los datos más recientes. Cada victoria conserva una copia del nombre y del avatar disponibles al cerrarse la ronda, incluso al cambiar el perfil más tarde. Las victorias anteriores sin imagen conservan su inicial.

### Eventos de membresía

~~~json
{"op":"member_update","guild":"ID_SERVIDOR","uid":"ID_USUARIO","eventId":"actualizacion-123","occurredAt":"2027-01-12T15:00:00.123Z","nick":"Luz","globalName":"Luna","username":"luna","roles":[]}
~~~

- member_update actualiza identidad y permisos. Incluir cambios globales de nombre y foto además de los del servidor. member_join restaura la participación elegible y actualiza identidad y permisos.
- member_leave para salida voluntaria o expulsión. Revoca sesiones y enlaces, suspende propuestas y votos en rondas abiertas. Al regresar, pedir otro enlace con /aniversario. La inactividad web no afecta a la participación.
- member_ban suspende el acceso y activa revisión. member_unban mantiene la revisión hasta que el staff pulse Reactivar en Administración → Miembros. Una salida, actualización o reincorporación nunca libera el bloqueo por sí sola.
- Para salida, baneo y desbaneo bastan op, guild, uid, eventId y occurredAt. Respuesta satisfactoria de eventos {"ok":true}. El sitio ignora eventos de miembros desconocidos salvo baneos. El acceso link registra al participante.
- eventId debe ser estable por evento, de 1 a 120 caracteres. occurredAt es UTC terminado en Z. Conservar ambos en reintentos. Enviar en orden y con tiempos crecientes en milisegundos por persona. Se comparan por separado identidad, pertenencia y baneo. No adelantar el reloj más de un minuto. Tras una desconexión, el bot debe reconciliar cambios perdidos. La web no consulta Discord por su cuenta.
- Evitar registrar secretos, fotos, enlaces o cuerpos con datos personales. Ante un error de avatar durante link, se puede reintentar sin ese campo. Comprobar que el bot no entregue enlaces fuera del servidor.

### Prueba pendiente con el compañero

Usar base y entorno de ensayo independientes. Probar acceso existente y nuevo, apodo y avatar global, rol retirado durante sesión, resultados históricos, dos dispositivos, baja y regreso, baneo y desbaneo, eventos duplicados y perdidos. Confirmar que no hay fuga de datos de votos o autores entre dos miembros. Las pruebas locales no acreditan el envío de eventos del bot real.
