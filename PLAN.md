# Plan del 6.º Añiversario de Añilist

## Objetivo y alcance

La comunidad construye un challenge de 36 requisitos de anime durante seis meses de 2027. Seis ganan cada mes. El sitio gestiona propuestas, votación, anuncios y recuerdos. Cada persona completará los retos fuera de esta aplicación. No habrá seguimiento de obras ni paneles de estadísticas.

La fuente de reglas es este documento. [README](README.md) explica cómo ejecutar el proyecto. [BOT](BOT.md) delimita el trabajo del compañero. [Pendientes](DECISIONES-PENDIENTES.md) separa decisiones abiertas de trabajo técnico.

## Calendario definitivo en Argentina

Zona America/Argentina/Buenos_Aires. Para enero–junio de 2027 el código convierte la medianoche local en las 03:00 UTC. Los límites son inclusivos al inicio y exclusivos al final.

| Fase | Inicio local | Fin |
|---|---|---|
| Envíos | Día 1 a las 00:00 | Antes del 22 a las 00:00 |
| Votación definitiva | Día 22 a las 00:00 | Antes del 29 a las 00:00 |
| Resultados | Al cerrar la votación | Hasta la siguiente ronda |
| Archivo | 1 de julio a las 00:00 o cierre manual | Lectura y revelaciones |

El 1 de marzo a las 00:00 se resuelve febrero antes de aceptar propuestas de marzo. El primer acceso autenticado válido tras un límite materializa los resultados pendientes, incluso si se omitieron meses. No se ha instalado una tarea programada que escriba en la base justo a medianoche. El horario de cierre se aplica igualmente en el servidor.

## Etapa 1 · Rondas y voto definitivo

Implementada en la rama de trabajo. La versión anterior de producción aún tenía clasificación de 12 y registro manual desde Discord. Esos mecanismos quedan retirados del diseño, junto con los filtros de finalistas, las categorías y el desempate adicional de 48 horas.

### Requisitos y dificultades

- Solo anime, con texto de hasta 250 caracteres y dificultad aproximada. Sin nombre creativo ni categoría. Publicación inmediata, sugerencia de coincidencias por texto y eliminación manual de duplicados. Autor anónimo para otros participantes hasta que se revele su victoria. El staff puede moderar.
- Máximo tres envíos por mes y seis en total por miembro. La retirada o eliminación libera el cupo del mes original y el total. Editar o retirar durante envíos, incluidos requisitos de rondas anteriores. Los votos anteriores no bloquean una nueva edición.
- Cada mes admite cualquier combinación no vacía de Fácil, Medio y Difícil. Por defecto se habilitan las tres. En esta etapa administración puede ajustar un mes hasta el inicio del día 22. Las dificultades desactivadas se ocultan, conservan sus cupos y reaparecen cuando corresponda. Solo pueden enviarse y votarse las habilitadas.
- Si falta una dificultad necesaria para votar, el staff puede añadirla sin cancelar las siguientes rondas. Al haber una sola propuesta en ese nivel, todos los votos válidos la incluyen. Los requisitos institucionales del staff se distinguen de la participación personal de administradores.

### Votos y clasificación

1. Revisar cuántos premios pueden cubrirse respetando el límite por persona. Si no se puede llegar a seis, bloquear la continuación hasta que administración complete el total de 36 y confirme el cierre anticipado. Nunca completar con premios ficticios.
2. Si hay exactamente seis propuestas y pueden ganar todas, se asignan automáticamente al cerrar envíos. Si hay más, se vota. Antes de votar, comprobar que hay al menos un requisito de cada dificultad habilitada.
3. Admitir de tres a seis propuestas distintas, incluidas las propias. Un voto por propuesta y al menos uno de cada nivel activo. Con dos niveles, el tercero es libre. Con uno, los tres son de ese nivel. Mostrar seis corazones, revisar la selección y confirmar una sola vez. Tras confirmar no se permiten cambios ni votos adicionales.
4. Una papeleta por usuario y mes. Se empieza de cero en cada ronda. El orden de la lista cambia al recargar. Los recuentos se ocultan durante la votación. No hay cuotas de ganadores por dificultad.
5. Ordenar por votos descendentes. Se baraja antes de la ordenación estable para sortear empates, incluidos los ceros. Si nadie vota se sortean los seis. Si solo cuatro recibieron votos y son elegibles, completar las dos plazas entre los restantes.
6. Máximo tres victorias personales en todo el evento, incluso en un mes. Se eligen las mejor clasificadas hasta el límite y se continúa con las siguientes elegibles. Tras la tercera, retirar las propuestas restantes del autor. La identidad colectiva staff queda exenta en esta implementación para permitir completar el evento.
7. Guardar resultados y nombre del ganador al resolver. La pestaña Resultados muestra los seis farolillos de un solo mes. Al entrar se selecciona el último con resultados. Las flechas y el selector permiten recorrer los meses cerrados sin perder los farolillos abiertos en esa sección. Pulsar uno descubre solo su autor y requisito. Se abren en cualquier orden y se pueden volver a tapar. La API valida el mes y la posición del 1 al 6 y guarda el ID descubierto por persona. Omite los ganadores aún sin abrir y reserva el recuento hasta descubrir los seis. Las revelaciones antiguas por mes se ignoran. El confeti aparece la primera vez por reto y respeta la preferencia de movimiento reducido. Al recargar o cambiar de sección los farolillos vuelven a mostrarse cerrados.

### Interfaz que ya existe

El [logo oficial de Añilist](public/anilist.png) es el PNG original Rgt68L2.png. Conservar la Ñ, las proporciones y el blanco y azul originales en la navegación, la pantalla de acceso y el icono de la pestaña.

Lista compacta con búsqueda, dificultad, propuestas propias, votos propios, y mes. El selector y los ganadores aparecen únicamente en Resultados. Barra de voto inferior fija en móvil. Cabecera de festival nocturno en pixel art con Marfil y matcha todos los meses, interfaz carbón, carmesí y dorado. Kitasan Black y Satono Diamond permanecen en los laterales al desplazarse desde 1200 px. El botón Administración abre un panel propio. El calendario indica la fase actual y pide confirmación antes de avanzar. Gestión del evento reúne dificultades, moderación y personajes. El cierre y el reinicio están en un apartado desplegable. El saludo usa el nombre recibido. Inicio es la entrada predeterminada. La lista completa se abre desde Requisitos.

## Etapa 2 · Identidad, sesiones y pertenencia

Implementada en la rama web. Falta conectar y probar los campos nuevos y los avisos del bot del compañero. Mantener /aniversario, enlace personal de un uso por cinco minutos, sesión por ID de Discord y permisos por ADMIN_ROLES. Renovar siete días en cada visita. Permitir cerrar sesión actual o todas. Al mostrar la sesión cerrada indicar el comando /aniversario.

- Nombre actual por apodo del servidor y, en su ausencia, nombre global. Avatar de Añilist o global. Actualizar cambios mediante eventos del bot. Guardar una copia estable del avatar y el nombre efectivo al ganar. Una dirección externa cambiante no basta como recuerdo.
- La inactividad en la web no afecta a los miembros del servidor. Una salida o expulsión revoca sesiones, inhabilita temporalmente propuestas y deja de contar sus votos en la ronda abierta. Al regresar, recuperar por ID las propuestas y las papeletas mientras sigan abiertas. No alterar resultados cerrados.
- El regreso se registra al solicitar un nuevo enlace con /aniversario. Se respetan los bloqueos manuales del staff. Se comprueba el orden por marcas de tiempo. La recuperación de eventos perdidos depende del bot. Ver [contrato del bot](BOT.md).
- Perfil propio con avatar, nombre, propuestas y estado, ganadoras, votos del mes, cupos, historial y cierre de sesión. Perfil para otros miembros identificados limitado a nombre, avatar y victorias ya reveladas por el visitante.
- En ambos perfiles, las victorias reveladas por el visitante siguen visibles aunque cierre la tarjeta en Resultados, cambie de sección o recargue la página. Cada cuenta conserva su propio historial de revelaciones.

La rama usa src/identity.ts para membresía y sesiones, src/Profile.tsx para el perfil y src/event.ts para votos y recuerdos. El bot puede enviar una URL de Firebase en avatarUrl o avatar. src/firebase-avatar.ts la convierte a PNG en el servidor. Actualizar con member_update cuando cambie la foto, sin pedir un nuevo inicio de sesión. El enlace no se conserva. Las miniaturas PNG se conservan dentro del JSON existente, con copia histórica por victoria y límite de 16 KiB cada una. Vigilar el peso de la fila antes del evento. El perfil personal conserva el texto confirmado de cada voto nuevo. Para votos anteriores a la etapa 2 solo se dispone del requisito actual o de la indicación de retirada. La prueba local simula el cierre de sesión hasta recargar.

## Textos de Inicio

En Administración → Textos de Inicio, el staff puede editar Calendario, Reglamento y Recompensas. Guardar publica los tres textos para todos los miembros. Se mantienen los saltos de línea. El cambio solo afecta al contenido de Inicio. Las fechas del sistema, los cupos y el cálculo de XP se configuran por separado. Los textos se guardan en payload.home y se conservan al reiniciar el ensayo y al retirar los datos ficticios.

## Etapa 3 · Inicio y avisos automáticos

Menú superior con Inicio, Requisitos, Resultados y Personajes propuestos. Inicio incorpora anuncios predeterminados de apertura y cierre según el mes y la fase, además de un aviso durante la votación. El de cierre enlaza a Resultados. Requisitos mantiene la lista sin farolillos ni filtro de ganadoras. Se conservan los avisos automáticos. El editor de anuncios y el carrusel se aplazaron por decisión del equipo. Saludo con avatar y botón Perfil.  Inicio incluye ronda, plazo, dificultades, acción principal, reglamento, anuncios y enlace a Resultados. Ningún anuncio o ganador se carga públicamente sin sesión.

### Ideas aplazadas fuera del alcance actual

- Administración crea, edita, elimina y programa con fecha y hora argentina. Caducidad opcional. Al vencer desaparece de Inicio y permanece en el archivo administrativo.
- Editor visual con formato, enlaces e imágenes opcionales. Adjuntar por URL, archivo, pegado o arrastre. Previsualizar y quitar antes de publicar. Las cargas propias irán a Supabase Storage privado. Validar tipo y tamaño, restringir URL y sanear el contenido antes de mostrarlo.
- Hasta tres destacados con rotación automática, indicadores, transición suave, pausa al interactuar y deslizamiento táctil. Dos noticias normales recientes y «Ver todos». Mostrar «Nuevo» hasta abrir el anuncio, sincronizado entre dispositivos. Cualquier edición restablece el indicador para cada lector.

## Etapa 4 · Camino, perfiles y revelación

Seis grupos de seis farolillos. La pestaña Resultados ya reúne seis farolillos por mes con avatar histórico y acceso al perfil. Queda pendiente el diseño del camino. Mostrar el avatar y nombre que tenía el ganador en esa victoria, el requisito y acceso al perfil actual. Permanecen ocultos por mes y visitante en Inicio, camino, perfiles, búsquedas y respuestas de la API. Completar la revelación básica de la etapa 1 con encendido progresivo y animación especial si el visitante ganó. Avisos en Discord a cargo del staff. Las plantillas para copiar quedaron aplazadas.

## Etapa 5 · Validación y publicación

Probar en un entorno aislado con usuarios reales de ensayo, sesiones simultáneas y datos recuperables. Verificar visualmente escritorio y móvil, el cambio de febrero a marzo, el límite de tres, bajas y regresos, permisos y archivo. Revisar uso de imágenes y tratamiento de datos antes de abrir el evento. Revisar la rama, integrar en main, comprobar el despliegue y verificar que la entrada sea pública y los datos de miembros permanezcan privados. No anunciar resultados reales durante las pruebas.

## Recompensas, personajes y torneo de julio

La web publicada usa el calendario real de Argentina. La cuenta y los permisos vienen de Discord. El [ensayo](ENSAYO.md) queda limitado al entorno local sin Supabase.

- Inicio → Recompensas, debajo de Reglamento. Cada ganador puede proponer un único personaje en todo el evento. Premio de 2222 XP por requisito ganador hasta 6666 XP y participación en el sorteo especial del Añiversario.
- Cada papeleta mensual confirmada acredita una insignia persistente al ID del miembro para ese mes. Se muestra en Perfil → Votos. Las seis de enero a junio dan derecho a 3996 XP, equivalentes a 666 × 6. No hay abonos parciales ni por votar en julio. La entrega de XP y el sorteo especial quedan a cargo del staff.
- Solo el staff puede registrar, corregir y retirar las propuestas de personajes hasta el inicio de julio. La galería admite enlaces de imágenes de AniList o archivos PNG, JPG y WebP de hasta 8 MB. Los archivos se recortan en el navegador a 230 × 345 px y se guardan en WebP de hasta 32 KiB. Las URL dependen de la disponibilidad del servidor externo.
- Del 1 de julio de 2027 a las 00:00 hasta el 4 a las 00:00, hora de Argentina. Eliminación directa, un voto confirmado por miembro y duelo. Repartir las 72 horas entre las rondas, con límites redondeados hacia arriba a la hora entera. Se sortean los cruces iniciales y los pases necesarios. Los empates, incluso sin votos, se resuelven por sorteo persistente. Con un solo personaje pasa automáticamente. Sin candidatos no hay ganador.
- Desde el 4 solo se informa al staff del ganador para preparar la badge. El 7 el equipo publica manualmente en Añilist. El sitio nunca anuncia el ganador a miembros normales. No hay carga de imagen final en la web. Las insignias mensuales son independientes del personaje ganador.
