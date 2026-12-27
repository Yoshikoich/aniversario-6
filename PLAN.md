# Añilist · 6.º Añiversario

**Objetivo.** Construir con los miembros de Añilist un challenge de 36 requisitos de anime entre enero y junio de 2027. Cada mes la web recoge propuestas y preselecciona hasta 12. Discord elige 6. Las ideas que pierden siguen disponibles en la siguiente ronda.

**Estado.** Hay una aplicación Astro funcional en local con pruebas y datos ficticios. El código se gestiona en [Yoshikoich/aniversario-6](https://github.com/Yoshikoich/aniversario-6). La web está desplegada en [Netlify](https://aniversario-6-anilist.netlify.app) con entrada pública y propuestas privadas. Se verificó el acceso con /aniversario y la distinción de roles. El proyecto se llama `aniversario-6` en Git y en las direcciones web. La marca conserva la ñ.

## 1. Cómo retomar el proyecto

- [Guía de ejecución](README.md) · [Guía del bot y acceso pendiente en Netlify](BOT.md) · [Esquema de Supabase](schema.sql) · [Variables sin valores](.env.example).
- Desarrollo en Windows con PowerShell y Node 24 o superior. Desde la raíz del proyecto, ejecutar `npm.cmd ci` al instalar una copia nueva y `npm.cmd run dev` para iniciar. Abrir la URL que imprime Astro.
- Sin SUPABASE_URL, el servidor de desarrollo simula enero y entra como administrador. La barra superior permite avanzar de fase. «Reiniciar prueba» reemplaza los datos locales ficticios. La hora simulada queda fija. El modo de desarrollo debe permanecer en localhost.
- La aplicación guarda las pruebas en `event.local.json`. Recargar conserva los datos confirmados y reordena la lista. Los cambios de selección sin confirmar pueden perderse.
- Ejecutar `npm.cmd test` y `npm.cmd run build` antes de publicar. El servidor de desarrollo no necesita el adaptador de Netlify. La compilación de producción sí lo usa.

## 2. Reglas acordadas

| Días de cada mes | Actividad |
|---|---|
| 1 a 17 | Publicar y consultar requisitos. Se permite editar o retirar propuestas propias, también de meses anteriores. |
| 18 a 24 | Prevotar. Los envíos normales y la edición se bloquean. |
| 25 | Congelar finalistas y publicar en Discord con el bot. |
| 26 a 28 | Elegir los seis ganadores en Discord. |
| 29 a fin de mes | Anunciar los resultados y preparar el siguiente mes. En febrero se resuelve el día 28. |

El servidor usa UTC provisionalmente. El panel cambia los días de inicio de las fases para todas las rondas. No permite mover una transición ya cruzada al futuro. Los finalistas se calculan al recibir la primera petición válida de la fase correspondiente. El bot debe consultar la API aunque nadie visite la web.

### Propuestas

- Solo anime. Texto de hasta 250 caracteres en la implementación actual y dificultad aproximada elegida por el autor entre Fácil, Medio y Difícil. Se retiraron las categorías del formulario, lista, API y administración.
- Publicación inmediata. Las coincidencias de palabras sugieren posibles duplicados mientras se escribe. Administración decide si retira uno. Retirar o eliminar libera el cupo total y el del mes original.
- Máximo tres propuestas por persona al mes y seis durante el evento. La autoría permanece oculta a los demás participantes hasta ganar. Administración puede consultarla.
- Hasta tres victorias por persona, incluso en un mes. Al alcanzar tres se eliminan sus propuestas restantes del banco activo. Los finalistas perdedores pueden volver a competir sin descanso.

### Prevotación y resultados

- Cada cuenta puede votar propuestas propias. Selecciona entre tres y seis propuestas distintas, al menos una de cada dificultad. Los otros tres votos son opcionales. Seis corazones indican el progreso.
- La ventana de confirmación enumera la selección. Confirmar cierra la papeleta del mes, incluso si quedaron votos libres. El servidor valida la distribución y rechaza un segundo envío.
- Los recuentos se ocultan hasta el cierre. Cada mes se usa una papeleta independiente. Se conserva el historial interno. No hay paneles de estadísticas.
- Clasifican los 12 con más votos sin cuotas por dificultad. El servidor mezcla antes de ordenar por votos y guarda el resultado para resolver empates sin repetir el sorteo.
- De 6 a 11 propuestas pasan todas. Con menos de 6 o si falta una dificultad necesaria, el staff puede añadir requisitos. Si no hay participación suficiente, administración puede cerrar manualmente y aportar por escrito los que falten hasta 36.
- El staff registra los seis ganadores desde la web durante Discord o Resultados. No puede superar el límite por autor. La decisión sobre desempates definitivos o sustituciones pertenece al equipo de Discord.
- Al terminar se muestra un agradecimiento, la lista de ganadores y un archivo de propuestas en lectura. No se gestiona el seguimiento individual del challenge ni un tablero de progreso.

### Decisiones 57 y 58

- El staff puede completar las dificultades faltantes y continuar el evento. Esta intervención no cancela las rondas siguientes.
- Acordado, pendiente de implementación. Administración podrá elegir por ronda cualquier combinación no vacía de Fácil, Medio y Difícil. El modo normal incluye las tres. En rondas especiales se adaptará la validación del voto. Falta fijar el mínimo de votos y el tratamiento del banco de otros niveles.

## 3. Diseño y evolución

Se probaron tarjetas, lista y varias paletas. La versión elegida usa una lista compacta, fondo carbón, carmesí, dorado, crema y la cabecera fija Marfil y matcha durante los seis meses. Se retiraron el selector de paleta, la rotación mensual y las miniaturas por propuesta. Las ilustraciones aportadas son Kitasan Black a la izquierda y Satono Diamond a la derecha. Sustituyen la variante con fotografía.

La lista abre directamente al entrar. Hay búsqueda, dificultad, propuestas propias, votos propios, mes actual, finalistas anteriores y ganadoras. El control de administración está arriba. A partir de 1200 px los personajes acompañan el desplazamiento mediante CSS sticky. En pantallas pequeñas se ocultan. En móvil la barra de voto permanece abajo. Las animaciones ambientales respetan la preferencia de movimiento reducido.

## 4. Implementación y reparto

| Pieza | Archivo | Funcionamiento |
|---|---|---|
| Sitio | [index.astro](src/pages/index.astro) | Astro SSR carga React en el navegador. Los datos se solicitan a la API. |
| Interfaz | [App.tsx](src/App.tsx) y [style.css](src/style.css) | React, TypeScript, Tailwind y CSS. Filtros, formularios, confirmaciones, gestión y diseño adaptable. |
| Reglas | [event.ts](src/event.ts) | Calcula fases, valida operaciones, elige finalistas y limita los datos visibles según el rol. |
| API | [POST /api/event](src/pages/api/event.ts) | Identifica sesiones y bot, valida origen, procesa operaciones y guarda cambios. |
| Pruebas | [test.mjs](test.mjs) y [seed.ts](src/seed.ts) | Pruebas automatizadas de reglas y datos de ejemplo para desarrollo. |
| Persistencia | [schema.sql](schema.sql) | PostgreSQL en Supabase. Una fila JSON contiene estado, miembros, sesiones, propuestas, papeletas y finales. Se actualiza por versión con reintentos ante escrituras simultáneas. |
| Despliegue | [astro.config.mjs](astro.config.mjs) y [netlify.toml](netlify.toml) | Adaptador de Netlify para producción, Node 24, salida dist. |

**Web.** Mantener la API y las reglas, los permisos del panel, las fases, el almacenamiento y el despliegue. La clave de servicio queda en el servidor. El esquema activa RLS y restringe a los clientes directos.

**Responsable del bot.** Usar el bot existente. Verificar pertenencia al servidor, obtener ID y roles desde Discord, solicitar un enlace y responder en privado. La web usa el ID estable, no una contraseña. El enlace caduca en cinco minutos y solo se canjea una vez. La sesión dura siete días. Al cambiar de dispositivo se pide otro enlace. Programar publicación de finalistas con reintentos y protección frente a duplicados. Consultar [BOT.md](BOT.md) para formatos exactos.

**Staff.** Gestionar duplicados y bloqueos, ajustar calendario, resolver incidencias y registrar resultados antes de cambiar de mes. El panel de cierre exige completar los 36 y confirmar. El bot y la votación definitiva de Discord todavía necesitan una prueba conjunta.

## 5. GitHub privado · Yoshikoich

El repositorio privado usa la rama principal main. En la instalación original de Windows, Git Credential Manager selecciona Yoshikoich mediante la configuración local del proyecto. La integración de GitHub en Codex se autentica por separado.

Para trabajar en otro equipo con acceso al repositorio, clonar desde PowerShell y seguir el apartado 1.

```powershell
git clone https://Yoshikoich@github.com/Yoshikoich/aniversario-6.git
Set-Location aniversario-6
git remote -v
git status
```

En una copia existente, actualizar con `git pull --ff-only` antes de empezar. Revisar los cambios con `git diff --cached --stat` antes de crear un commit. Mantener fuera de Git las credenciales, .env y event.local.json. Para cambios compartidos, trabajar en una rama y revisar el pull request antes de integrarlo en main.

## 6. Plan de lanzamiento y pendientes

### Antes de publicar

- [x] Configurar el repositorio de Yoshikoich y el acceso por Git Credential Manager.
- [ ] Definir zona horaria del evento y horas de cierre, en especial febrero. Alinear el reloj del bot con la web.
- [ ] Crear el entorno de ensayo de Supabase y aplicar schema.sql una vez. Probar las políticas y la actualización simultánea de varias papeletas.
- [x] Conectar Netlify al repositorio privado en main y configurar SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y SITE_ORIGIN. Este último debe ser el origen HTTPS real sin barra final. Mantener secretos fuera de Git y separar ensayo de producción.
- [x] Configurar BOT_SECRET, GUILD_ID y ADMIN_ROLES en producción en Netlify. El secreto está protegido y los IDs tienen el formato previsto.
- [ ] Validar la publicación de finalistas con el bot real. Entregar BOT.md al responsable del bot, acordar el canal y probar un ciclo completo con usuarios, administrador y cuenta bloqueada. Acordar cómo se vota en Discord y cómo tratar empates o ganadores que superen el límite.
- [ ] Comprobar derechos de uso de los recursos gráficos para el alcance previsto. Revisar acceso a archivos estáticos, conservación de datos personales y copias de seguridad.

### Casos que necesitan revisión técnica

- [ ] Los permisos se actualizan al emitir enlaces. Una salida de Discord o pérdida de rol no revoca la sesión de inmediato. Definir sincronización y cierre de sesión.
- [ ] Si falta una dificultad al llegar el día 25, el cálculo actual puede clasificar sin una prevotación válida. Revisar la ronda antes del cierre y añadir una salvaguarda.
- [ ] Todos los requisitos administrativos usan el mismo autor interno staff. Resolver la excepción al máximo de tres si varios deben ganar. El cierre anticipado usa un flujo separado.
- [ ] La carga de resultados se limita al mes vigente. Probar el último día de febrero y el paso de junio a julio. Añadir una vía de corrección si el staff se retrasa. El archivo automático no inventa requisitos faltantes.
- [ ] El archivo muestra las entradas conservadas. Falta una vista detallada de resultados por ronda. Verificar que el cierre impida cambios administrativos desde la API además del bloqueo visual.
- [ ] Medir el tamaño de la fila JSON y los conflictos bajo carga. Si se necesita más concurrencia, separar sesiones, miembros, votos y propuestas en tablas con restricciones propias.

### Verificación realizada

Las seis pruebas automatizadas cubren anonimato y permisos, límites y devolución de cupo, papeleta definitiva y reinicio, finalistas y ganadores, participación baja y dificultad ausente. Se probaron en Chrome el envío, la votación, persistencia tras recargar, los 12 finalistas y la adaptación a móvil y escritorio. También se comprobó la compilación para Netlify. Estas pruebas locales no verifican una sesión real de Discord ni un despliegue con Supabase.

**Criterio de apertura.** Hacer un ensayo privado de principio a fin con roles reales, doce o más propuestas de las tres dificultades, seis ganadores, publicación única en Discord y cambio de mes. Comprobar que cada participante ve únicamente los datos autorizados y que el equipo puede recuperar el estado de una copia de seguridad.


