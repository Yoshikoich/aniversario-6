# Seguimiento del Añiversario

El [plan](PLAN.md) recoge los acuerdos. La [guía del bot](BOT.md) distingue el acceso actual de los cambios futuros. Esta lista sustituye a las preguntas sobre la prevotación y Discord.

## Decisiones cerradas

- Seis ganadores mensuales en la web. Sorteo directo en empates. Se eliminan Top 12 y votación final en Discord.
- Meses con dificultades configurables, tres votos mínimos y al menos uno por dificultad habilitada. Cada farolillo revela un solo reto por clic.
- Conservar propuestas de miembros inactivos. Suspender la participación al salir y recuperarla al volver si sigue abierta. Reactivación manual tras baneo.
- Inicio, Propuestas, Resultados y Personajes propuestos en el menú. Perfil, anuncios, camino y recuerdos históricos conforme al plan. Sin estadísticas.

## Casos que faltan por validar antes de publicar

1. Revisar con el staff la excepción provisional del autor colectivo a los tres triunfos. Comprobar el cierre anticipado y que se completen exactamente 36 requisitos.
2. Definir qué hacer si la moderación o las salidas reducen la lista a seis o invalidan votos ya confirmados. Ensayar también bajas y regresos con el cupo mensual completo.
3. Si falta una dificultad hasta después del plazo, completar la lista puede provocar un cierre sin tiempo para votar. Decidir si se habilitará una prórroga en ese caso.
4. Probar escrituras simultáneas y cambios de mes en una base aislada. El cierre se procesa al siguiente acceso autenticado. Evaluar una tarea programada solo si se requiere persistencia exacta a medianoche.
5. Ensayar el contrato de BOT.md con el responsable antes de desplegar la etapa 2. Comprobar renovación, revocación, pérdida de roles, identidad y recuperación después de eventos perdidos.
6. Validar que perfiles, anuncios, archivo e historial no adelanten ganadores sin revelar. Probar imágenes, caducidad y navegación táctil en las etapas 3 y 4.

## Registro de pruebas de las etapas 1 y 2

Se probaron las reglas con Node y se compiló Astro para Netlify. En Chrome local, con datos ficticios, se probaron anchos de 390 y 1440 px, una ronda Fácil y Difícil, la confirmación de tres votos y la apertura independiente de farolillos con cambio de sección y recarga. Queda el ensayo integral de la rama con Discord, Netlify y Supabase antes de publicarla.

Se verificaron perfiles y navegación a 320, 390 y 1440 px en Chrome con datos simulados. Las pruebas de Node cubren el avatar histórico, la prioridad de nombres, los permisos, el cierre y la renovación de sesiones, la membresía y la privacidad del historial de voto. Falta confirmar las imágenes y eventos reales con el bot del compañero.
