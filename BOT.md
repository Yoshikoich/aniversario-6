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

BOT_SECRET es la clave compartida entre bot y web. Es diferente del token de Discord. GUILD_ID identifica Añilist. ADMIN_ROLES contiene IDs separados por comas. La web compara la lista recibida al emitir el enlace y actualiza los permisos. En la web de ensayo la sesión dura siete días y se renueva con cada solicitud autenticada y puede cerrarse en un dispositivo o en todos. SITE_ORIGIN indica el origen de producción. Las claves de Supabase permanecen en la web. No se necesita acceso del bot a la base.

## Integración de avatares para Nai y Claude

La web live está en modo ensayo compartido. La identidad, los roles y las sesiones son reales. Probar primero el avatar en link y después member_update. Se conserva el mismo POST, BOT_SECRET y GUILD_ID. No hace falta una nueva clave. El bot actual puede seguir enviando link con name y roles.

### Nombre y foto

Incluir en link, member_join y member_update la lista completa de roles actuales como cadenas, incluso si está vacía. Enviar nick (apodo de Añilist), globalName y username. La web usa el primero no vacío en ese orden y mantiene name como alternativa de compatibilidad.

El bot elige el avatar de Añilist, luego el global y finalmente el predeterminado. Para usar el mismo servicio que /subirimagen, subir la foto a Firebase y enviar la URL directa de descarga en avatarUrl. También se acepta el enlace en avatar. Usar solo uno de los campos. Si se envían ambos, prevalece avatarUrl. No hace falta compartir credenciales de Firebase.

~~~json
{
  "op": "link",
  "guild": "ID_SERVIDOR",
  "uid": "ID_USUARIO",
  "nick": "Luz",
  "globalName": "Luna",
  "username": "luna",
  "roles": ["ID_ROL"],
  "avatarUrl": "https://firebasestorage.googleapis.com/v0/b/BUCKET/o/avatares%2Ffoto.png?alt=media&token=EJEMPLO"
}
~~~

- Usar la URL completa devuelta por el servicio, incluida la consulta y la codificación original. Debe responder directamente con la imagen sin cookies, redirecciones ni autorización adicional. Se admite HTTPS en firebasestorage.googleapis.com, storage.googleapis.com, subdominios de storage.googleapis.com, y dominios de proyecto web.app o firebaseapp.com. Si se usa un dominio propio, comunicar solo el host para revisarlo.
- Se admiten PNG, JPEG, WebP y GIF de hasta 4 MiB y 16 777 216 píxeles. La web toma una miniatura PNG estática de 96 × 96 px. El enlace y su token no se guardan en el perfil ni se devuelven al navegador. La opción anterior sigue disponible en avatar como data:image/png;base64, seguida del PNG cuadrado, máximo 128 × 128 px y 16 KiB antes de codificar.
- Si no hay cambio se puede omitir el campo. Para borrar la foto del perfil actual enviar null explícitamente. Si la descarga falla o tarda más de 3,5 segundos, la respuesta normal incorpora avatarWarning y se mantiene la última foto. Entregar el botón Participar igualmente. El bot puede reintentar la actualización más tarde con un evento nuevo.
- Cuando alguien cambie de avatar, volver a subirlo y enviar member_update aunque se haya reutilizado el enlace. La web no consulta Firebase en segundo plano. Usar la fecha real del cambio y roles vigentes. El usuario verá el nuevo perfil al actualizar la página, sin volver a iniciar sesión.

El perfil usa los datos más recientes. Cada victoria conserva una copia del nombre y del avatar disponibles al cerrarse la ronda, incluso al cambiar el perfil más tarde. Las victorias anteriores sin imagen conservan su inicial.

### Eventos de membresía

~~~json
{"op":"member_update","guild":"ID_SERVIDOR","uid":"ID_USUARIO","eventId":"actualizacion-123","occurredAt":"2027-01-12T15:00:00.123Z","nick":"Luz","globalName":"Luna","username":"luna","roles":["ID_ROL"],"avatarUrl":"https://storage.googleapis.com/BUCKET/avatares/nueva.png"}
~~~

- member_update actualiza identidad y permisos. Incluir cambios globales de nombre y foto además de los del servidor. member_join restaura la participación elegible y actualiza identidad y permisos.
- member_leave para salida voluntaria o expulsión. Revoca sesiones y enlaces, suspende propuestas y votos en rondas abiertas. Al regresar, pedir otro enlace con /aniversario. La inactividad web no afecta a la participación.
- member_ban suspende el acceso y activa revisión. member_unban mantiene la revisión hasta que el staff pulse Reactivar en Administración → Miembros. Una salida, actualización o reincorporación nunca libera el bloqueo por sí sola.
- Para salida, baneo y desbaneo bastan op, guild, uid, eventId y occurredAt. Respuesta satisfactoria de eventos {"ok":true}. El sitio ignora eventos de miembros desconocidos salvo baneos. El acceso link registra al participante.
- eventId debe ser estable por evento, de 1 a 120 caracteres. occurredAt es UTC terminado en Z. Conservar ambos en reintentos. Enviar en orden y con tiempos crecientes en milisegundos por persona. Se comparan por separado identidad, pertenencia y baneo. No adelantar el reloj más de un minuto. Tras una desconexión, el bot debe reconciliar cambios perdidos. La web no consulta Discord por su cuenta.
- Evitar registrar secretos, fotos, enlaces o cuerpos con datos personales. Ante un error de avatar durante link, se puede reintentar sin ese campo. Comprobar que el bot no entregue enlaces fuera del servidor.

### Prueba pendiente con el compañero

Ensayar los avatares en la web live con cuentas de prueba. Reservar bloqueos y expulsiones para pruebas aisladas y coordinadas porque afectan a la identidad real. Probar acceso existente y nuevo, apodo y avatar global, rol retirado durante sesión, resultados históricos, dos dispositivos, baja y regreso, baneo y desbaneo, eventos duplicados y perdidos. Confirmar que no hay fuga de datos de votos o autores entre dos miembros. Las pruebas locales no acreditan el envío de eventos del bot real.
