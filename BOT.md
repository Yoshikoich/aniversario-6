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

BOT_SECRET es la clave compartida entre bot y web. Es diferente del token de Discord. GUILD_ID identifica Añilist. ADMIN_ROLES contiene IDs separados por comas. La web compara la lista recibida al emitir el enlace y actualiza los permisos. En esta etapa la sesión dura siete días fijos. SITE_ORIGIN indica el origen de producción. Las claves de Supabase permanecen en la web. No se necesita acceso del bot a la base.

## Etapa 2 · Borrador pendiente de coordinación

**Todavía no enviar estos eventos.** Confirmar con el dueño del bot qué cambios de miembros detecta y probar la integración con datos aislados. Se propone reutilizar la misma autorización, sin otra clave. Acordar nombres y validación antes de activar ambos extremos.

- Propuesta de operaciones member_join, member_leave, member_ban, member_unban y member_update. Incluir guild, uid, eventId único y occurredAt en UTC. Deduplicar reintentos, controlar el orden y reconciliar eventos perdidos al reconectar.
- En alta, actualización y acceso incluir roles, apodo del servidor, nombre global, nombre de usuario y referencias al avatar del servidor y global. Preferir apodo, luego nombre global y finalmente usuario. Preferir avatar del servidor, luego global y finalmente el predeterminado. La web conservará una copia del nombre y avatar al ganar.
- Al salir o ser expulsado se revocarán todas las sesiones y se suspenderán propuestas y votos abiertos. Al regresar con el mismo ID se recuperará la participación todavía vigente. Para iniciar sesión se pedirá un nuevo enlace. Las victorias cerradas se conservan. La inactividad web no suspende a un miembro.
- Un baneo prevalece sobre una salida normal. El desbaneo y el regreso por sí solos no reactivan la cuenta. Requiere intervención del staff. Sincronizar también las retiradas de roles de administración.

## Ensayo conjunto antes de desplegar

Usar un entorno separado con su propia base, origen y secretos. Probar enlace de un uso, caducidad, servidor incorrecto, cambio de roles con sesión abierta, salida y regreso, baneo seguido de salida y desbaneo, eventos repetidos y reconexión. Verificar que los resultados cerrados y las fotos históricas permanecen intactos. Mantener la privacidad de las vistas previas.
