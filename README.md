# Añilist · 6.º Añiversario

De enero a junio de 2027, la comunidad elige seis requisitos de anime al mes. La votación definitiva se realiza en la web. El bot de Discord identifica a los participantes.

**Modo ensayo compartido en Netlify** · [Guía de prueba y retirada de los datos ficticios](ENSAYO.md). La rama main se publica automáticamente. La sesión de Discord es real y los datos del evento se guardan por separado durante el ensayo.

- [Plan, decisiones y etapas](PLAN.md)
- [Contrato para el responsable del bot y Claude](BOT.md)
- [Pendientes y criterios de aceptación](DECISIONES-PENDIENTES.md)
- [Aplicación publicada](https://aniversario-6-anilist.netlify.app) · [Repositorio privado](https://github.com/Yoshikoich/aniversario-6)

## Probar sin tocar datos reales

Usar Node 24 o superior. En Windows, desde la raíz de una copia nueva de esta rama, ejecutar en PowerShell

~~~powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 4331
~~~

Abrir [la vista local](http://127.0.0.1:4331/). Para la simulación dejar SUPABASE_URL sin configurar. Sin esa variable, solo en modo desarrollo se accede como administrador ficticio. No exponer ese servidor a la red. El reloj de prueba simula enero con días 1, 22 y 29. Reiniciar prueba reemplaza únicamente `rounds.local.json`, que Git ignora. El antiguo `event.local.json` queda intacto.

1. Ir a Propuestas y abrir Administración → Dificultades por mes. Activar Fácil y Difícil en enero. Comprobar que Medio queda oculto y desaparece del formulario.
2. Avanzar a Votación. Seleccionar tres entradas distintas con ambos niveles. Confirmar y recargar. La papeleta debe continuar cerrada.
3. Avanzar a la fase de resultados. Abrir Inicio y seguir el enlace a Resultados. Descubrir un farolillo, abrir el perfil e inspeccionar solo las victorias reveladas. Comprobar que Propuestas no tiene farolillos ni filtro de ganadoras.
4. Abrir Perfil junto al saludo. Comprobar cupos, propuestas, votos, victorias y cierre de sesión. En local, recargar recupera la cuenta ficticia.
5. Usar Reiniciar prueba para empezar otra vez. La prueba local no autentica contra Discord.

## Verificación

~~~powershell
npm.cmd test
npm.cmd run build
~~~

El conjunto de [pruebas](test.mjs) cubre calendario, permisos, cupos, rondas especiales, ranking, sorteo, cierre y revelación. No sustituye un ensayo conjunto de Discord, Supabase y Netlify.

## Infraestructura

- [Astro y React](src/pages/index.astro) · [Interfaz](src/App.tsx) · [Estilos](src/style.css) · [Reglas](src/event.ts) · [API](src/pages/api/event.ts).
- Producción utiliza Netlify con [adaptador SSR](astro.config.mjs), [Node 24](netlify.toml) y Supabase. La tabla de producción ya existe. Aplicar [schema.sql](schema.sql) solo al preparar una base nueva. Esta etapa añade campos dentro del estado JSON y no requiere borrar ni reemplazar la fila real.
- Configurar las seis variables de [.env.example](.env.example) en el servidor. SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY permiten leer y escribir desde el servidor. BOT_SECRET autentica al bot. GUILD_ID identifica el servidor. ADMIN_ROLES son IDs separados por comas. SITE_ORIGIN es el origen HTTPS exacto sin barra final. No copiar valores privados al repositorio ni al navegador.
- La entrada de producción es pública. Las propuestas requieren sesión. Las vistas previas están restringidas al equipo. Una vista previa puede compartir datos si reutiliza las variables de producción. Aislar las credenciales antes de realizar ensayos con escritura.
- El estado se guarda en una fila con revisión numérica. Cada escritura condiciona la actualización a la revisión leída y vuelve a calcular si hay conflicto. Preparar copia y verificar restauración antes de migraciones futuras.
