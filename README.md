# Añilist · Añiversario 6

[Plan completo, decisiones, GitHub y pendientes](PLAN.md)

Con Node 24 o superior, instala con `npm ci` y ejecuta `npm run dev`. Sin SUPABASE_URL, el servidor de desarrollo abre una sesión local de administración con propuestas ficticias en event.local.json. Usa el selector superior para avanzar por enero y Reiniciar prueba para empezar de nuevo. Mantén el servidor de desarrollo en localhost.

## Comprobaciones

- `npm test` ejecuta las pruebas de reglas.
- `npm run build` compila la aplicación SSR para Netlify.

## Preparación del entorno privado

1. En un proyecto Supabase vacío ejecuta schema.sql. El estado se guarda en una fila JSON con actualización condicionada por versión para evitar sobrescrituras simultáneas. Es una primera implementación para una comunidad pequeña.
2. Configura las variables de .env.example en el servidor. SITE_ORIGIN debe ser la URL HTTPS final sin barra al final. ADMIN_ROLES admite IDs separados por coma sin espacios. BOT_SECRET debe ser un secreto aleatorio compartido exclusivamente con el servidor del bot. No subir .env ni las claves al repositorio.
3. Conecta el repositorio privado en Netlify. El archivo netlify.toml define el build. Consulta BOT.txt para la integración. El acceso sin configurar falla cerrado en producción.
4. Prueba enlaces, reuso, bloqueo, permisos, votación concurrente y publicación en un servidor de ensayo antes de abrir el evento.

## Decisiones provisionales

Horario UTC, votación definitiva en Discord y registro manual de ganadores en el mes correspondiente. La sesión actualiza roles al emitir un nuevo enlace, sin sincronización continua. El panel permite ajustar los días de inicio para todas las rondas sin reabrir fases pasadas. En febrero la publicación debe coordinarse el día 28. La selección ganadora debe respetar tres victorias por autor. Los seis ganadores y el desempate en Discord los resuelve el staff. La interfaz de desarrollo simula enero y no avanza por sí sola. No hay estadísticas.

No se han provisionado servicios externos. El modo local y el modo publicado no comparten datos.

