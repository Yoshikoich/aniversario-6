# Ensayo compartido de Añilist

La dirección es https://aniversario-6-anilist.netlify.app/. Se entra con /aniversario y el botón privado de Discord. No hace falta cuenta de Netlify. La banda «Prueba compartida» identifica el ensayo. La autenticación y los roles son reales. El calendario y los premios son de prueba. No se otorgan XP en Discord.

## Textos de Inicio

En Administración → Textos de Inicio, el staff puede editar Calendario, Reglamento y Recompensas. Guardar publica los tres textos para todos los miembros. Se mantienen los saltos de línea. El cambio solo afecta al contenido de Inicio. Las fechas del sistema, los cupos y el cálculo de XP se configuran por separado. Los textos se guardan en payload.home y se conservan al reiniciar el ensayo y al retirar los datos ficticios.

## Recorrido recomendado

1. Probar envíos desde Requisitos. Hay ejemplos y participantes ficticios para poder votar con un grupo pequeño.
2. En Administración, elegir «Enero · Votación» en el calendario, pulsar «Avanzar prueba» y confirmar. La fecha queda fija para todos. Los compañeros que ya tengan la web abierta deben pulsar Actualizar al cambiar de fase.
3. Confirmar votos. Abrir Perfil → Votos y comprobar que la estrella de enero sigue encendida al recargar. Se persiste una insignia por cuenta y mes confirmado, incluso si la persona cierra sesión. No se reciben insignias por los duelos de julio.
4. Avanzar a Resultados y abrir los farolillos por separado. En febrero el cierre coincide con el inicio de marzo. Saltar fases resuelve las anteriores, incluso por sorteo cuando no haya votos. Para comprobar seis insignias hay que votar en cada mes antes de avanzar.
5. Antes de julio, abrir Administración → Personajes. Seleccionar al ganador, introducir el nombre y pegar una URL de imagen de AniList o subir un archivo. El staff puede editar o quitar el personaje. Se admite una candidatura por ID ganador en todo el evento. El staff colectivo no participa. Para probar duelos, preparar dos o más candidaturas.
6. Avanzar al 1 de julio. Los emparejamientos y pases directos se sortean. Cada miembro vota una vez por duelo. Usar «Siguiente ronda de duelos» hasta la final. Ir directamente al día 4 cierra todas las rondas pendientes.
7. Desde el 4 de julio, activar Administración y abrir Personajes → Solo staff. El resultado final no se envía a participantes, ni siquiera el día 7. El anuncio en Añilist es manual.

## Limpiar y volver a empezar

Administración → Cierre anticipado y reinicio → Reiniciar ensayo requiere escribir REINICIAR. Reemplaza para todos los datos de prueba, incluidas las insignias y los personajes, por otro ensayo con ejemplos en enero. No toca las sesiones ni el contenido definitivo. Este botón no inicia el evento real.

## Retirar los datos de prueba al lanzar

En src/rehearsal.ts cambiar rehearsalEnabled a false. Probar y desplegar en main. Confirmar que se retiraron la banda de pruebas, los controles de simulación y los participantes ficticios. El calendario vuelve al reloj real argentino y no se carga ningún ejemplo.

Los registros de ensayo están exclusivamente en payload.rehearsal de la fila 1 de public.anniversary. Tras verificar el cambio y autorizar la limpieza, guardar una copia y ejecutar una sola vez en Supabase la sentencia siguiente. No ejecutarla durante el ensayo ni sustituir la fila entera. El incremento de versión evita sobrescrituras concurrentes.

~~~sql
update public.anniversary
set payload = payload - 'rehearsal', version = version + 1
where id = 1 and payload ? 'rehearsal';
~~~

Las cuentas, las sesiones, las propuestas y las insignias definitivas permanecen fuera de ese bloque. Eliminar el bloque evita arrastrar el tamaño de las imágenes de ensayo. No modificar las variables reales del bot para limpiar la prueba.
