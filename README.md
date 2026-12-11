# Floriapp 🎨

App de Floripaint para celulares: código abierto (licencia MIT), sin instalaciones raras y fácil de editar.
Es una **app web instalable (PWA)**: se abre desde el navegador y el cliente puede tocar *"Agregar a pantalla de inicio"* para tenerla como una app más, en Android y iPhone.

## Qué incluye

| Sección | Qué hace |
|---|---|
| 🔍 Buscador al inicio | Busca productos, colores, sedes y secciones. Si no encuentra algo, se lo pregunta al asistente. |
| 💬 WhatsApp Business | Botón flotante en todas las pantallas + botones con mensaje ya escrito (color elegido, cálculo, producto). |
| 🎨 Simulador de pared | Pestañas por tipo de producto (Caucho Tipo A, B, C, Esmalte, Impermeabilizante…), cada una con su carta de colores. Toca una pared y elige un color de la carta o cualquier color. Funciona con la sala de ejemplo o con **una foto de tu casa**. Antes/después, deshacer y guardar imagen. Conserva luces y sombras. |
| 📍 Sedes | Mapa con todas las sucursales, "sede más cercana", horario, fotos, reseñas, "cómo llegar", enlace al perfil de Google Business. |
| 🪣 Productos | Ficha técnica completa de cada producto, precios y disponibilidad por sede. |
| 🧮 Calculadora | m² (o ancho × alto de cada pared, menos puertas/ventanas) → galones y la mejor combinación de cuñetes + galones según el rendimiento de cada producto. |
| 🏗️ Mayoristas | Canal separado para ferreterías y contratistas: código de acceso, lista de precios al mayor, pedido que va a un WhatsApp/correo distinto al de clientes. |
| 🏅 Perfil y niveles | Bronce, Plata, Oro y Diamante según compras. El cliente registra su factura y Floripaint la valida. |
| ✉️ Mensajería | Chat entre clientes, vendedores verificados y Floripaint. |
| 🪪 Vendedores verificados | Solicitud con cédula (frente y reverso), selfie con el documento, RIF. Floripaint aprueba o rechaza; los aprobados llevan la insignia ✓. |
| 🏢 Perfil oficial único | @floripaint con insignia OFICIAL. Nadie puede registrarse con ese nombre. |
| 🤖 Asistente "Flori" | Responde dudas y lleva a la sección correcta. **Aprende**: las preguntas que no sabe quedan en el panel para que les escribas la respuesta, y los 👍 de los usuarios le enseñan nuevas formas de preguntar. |
| 📈 Medición | Generador de enlaces UTM (bio, historias, posts, reels, TikTok, estados de WhatsApp, Google) y píxel de Meta. La app registra de qué enlace vino cada cliente y qué hizo (WhatsApp, cálculo, pedido, registro). |
| ⚙️ Panel de administración | Toca ⚙️ (PIN inicial **1234**). Edita todo sin programar: empresa, cartas de colores por tipo de producto, sedes (mueve el pin en el mapa para la ubicación exacta), descripción, horario, fotos, reseñas, productos, fichas, stock, colores, niveles, códigos mayoristas, asistente, píxel. |

## Probarla en tu computadora

1. Descomprime la carpeta.
2. Abre una terminal dentro de la carpeta y ejecuta `python3 -m http.server 8000` (o usa la extensión "Live Server" de VS Code).
3. Abre `http://localhost:8000` en el navegador. En Chrome, presiona F12 → ícono de teléfono para verla como celular.

## Publicarla gratis

- **Netlify Drop**: entra a https://app.netlify.com/drop y arrastra la carpeta. Te da un enlace al instante.
- **GitHub Pages**: sube la carpeta a un repositorio y activa *Settings → Pages*.
Luego conecta tu dominio (por ejemplo `app.floripaint.com`).

## Editar el contenido

- **Página de edición (recomendada)**: abre `editor.html` (por ejemplo `https://tu-sitio/editor.html`). A la izquierda está el panel de administración y a la derecha un **teléfono simulado** (iPhone, Samsung, Pixel, iPad; se puede girar) que muestra la app real y se actualiza sola con cada cambio. Con Supabase conectado y una cuenta administradora, cada cambio se publica al instante en la app oficial. La vista previa no cuenta en la medición.
- **Desde la app**: ⚙️ Panel. Con Supabase conectado, los cambios se publican para todos; en modo demo se quedan en ese dispositivo.
- **Para todos los usuarios**: en el Panel → 💾 Datos → *Descargar datos*, y pega ese contenido en `js/data.js` (reemplazando lo que va después de `window.FLORI_DEFAULT =`). Vuelve a publicar la carpeta.
- Cuando cambies archivos del código, sube el número `?v=` en `index.html` (y `version` en `js/data.js` si cambiaste el contenido) para que los teléfonos descarguen la versión nueva.
- Colores de la marca: Panel → Empresa, o en `css/styles.css` (`--primario`, `--secundario`).

> ⚠️ Las direcciones, teléfonos, precios y reseñas que trae son **de ejemplo**. Reemplázalos por los reales antes de publicar.

## Archivos

```
index.html          Estructura de la app
editor.html         Página de edición con vista previa en teléfono
css/styles.css      Diseño
js/data.js          CONTENIDO (sedes, productos, colores, niveles, asistente)
js/store.js         Guardado en el dispositivo
js/datos.js         Conexión con el servidor (Supabase) o modo demo
supabase/schema.sql Tablas y reglas de seguridad de la base de datos
js/app.js           Pantallas de la app
js/simulador.js     Simulador de pared
js/asistente.js     Asistente virtual
js/admin.js         Panel de administración
sw.js, manifest.json  Para instalarla como app y abrir sin internet
vendor/leaflet      Mapa (Leaflet + OpenStreetMap, libre y gratis)
vendor/supabase     Cliente de Supabase (licencia MIT)
```

## Conectar el servidor (Supabase)

Sin servidor, la app funciona en **modo demo**: todo se guarda en el mismo teléfono. Con Supabase (plan gratis) los perfiles, compras, mensajes en tiempo real, pedidos mayoristas, solicitudes de vendedores, la medición y todo lo que edites en el Panel se comparten entre todos los teléfonos.

1. Crea una cuenta y un proyecto en https://supabase.com.
2. En el proyecto abre **SQL Editor**, pega el contenido de `supabase/schema.sql` y presiona **Run**.
3. En **Project Settings → API** copia el *Project URL* y la *anon public key* y pégalos en `js/data.js` (`supabaseUrl` y `supabaseAnonKey`). La clave *anon* es pública por diseño; **nunca** pongas la *service_role* en la app.
4. Publica la app, entra a **Perfil → Crear cuenta** con el correo del equipo Floripaint y escribe el código que llega al correo.
5. Conviértela en administradora en el SQL Editor:
   ```sql
   update public.profiles set rol = 'admin' where email = 'tu-correo@ejemplo.com';
   ```
6. Entra a ⚙️ Panel con esa cuenta → 💾 Datos → **Publicar todo el contenido ahora**. Desde ese momento, lo que edites en el Panel lo ven todos los clientes.
7. En *Authentication → URL Configuration* pon la dirección donde publicaste la app en **Site URL** y en **Redirect URLs** (la usan Gmail y Outlook para volver a la app).

### Registro con código de 6 dígitos, Gmail y Outlook

La app ya no usa enlaces de confirmación: pide el código de 6 dígitos que llega al correo (se puede pegar y se comprueba solo) y después el cliente elige su **nombre de usuario**.

1. **Correo propio (SMTP)**: el correo incluido en Supabase solo escribe a los miembros de tu equipo de Supabase (2 por hora). Para clientes reales configura uno en *Authentication → Emails → SMTP Settings* (Brevo, Resend, Gmail con contraseña de aplicación, etc.).
2. **Plantilla "Confirm signup"** (*Authentication → Emails → Templates*): asunto `Tu código de Floriapp: {{ .Token }}` y en el cuerpo muestra `{{ .Token }}` en lugar de `{{ .ConfirmationURL }}`.
3. **Largo del código**: en *Authentication → Sign In / Providers → Email* deja **Email OTP Length = 6**.
4. **Gmail**: crea un cliente OAuth (tipo *Aplicación web*) en Google Cloud Console con la URI de redirección `https://TU-PROYECTO.supabase.co/auth/v1/callback` y pega el Client ID y Secret en *Providers → Google*.
5. **Outlook**: en portal.azure.com → *App registrations* registra una app para "cuentas de cualquier organización y cuentas personales de Microsoft", con la misma URI de redirección; crea un *client secret* y pégalos en *Providers → Azure* (Azure Tenant URL vacío). Luego pon `loginOutlook: true` en `js/data.js` para mostrar el botón (viene escondido).
6. Ejecuta `supabase/actualizacion-registro.sql` en el SQL Editor (agrega el nombre de usuario único).

**Seguridad incluida** (reglas de la base de datos, no solo de la app):
- Cada cliente solo ve sus propias compras y conversaciones.
- Nadie puede darse rol de administrador, validar sus propias compras ni autoaprobarse como vendedor.
- El nombre "Floripaint" está reservado para el perfil oficial.
- Las fotos de cédulas y selfies van a un almacenamiento **privado**: solo las ve el dueño y los administradores (con enlaces que caducan en 10 minutos).
- Cualquier visitante puede enviar un pedido mayorista o una pregunta al asistente, pero solo los administradores pueden leerlos.

Los mensajes que los clientes envían al perfil oficial los ve y responde cualquier cuenta administradora, y al cliente le aparecen como enviados por **Floripaint OFICIAL**.

## Google Business ("pintura cerca de mí")

La app no puede crear el perfil de Google por ti, pero lo complementa:
1. Crea o reclama cada sede en https://business.google.com con categoría **Tienda de pinturas**, el mismo nombre, dirección, teléfono y horario que en la app.
2. Pega el enlace del perfil en Panel → Sedes. La app mostrará "Ver perfil en Google" y "Escribir una reseña".
3. Opcional: con una clave de Google Places API y el Place ID de cada sede, la app muestra las reseñas reales de Google automáticamente.
4. La app publica los datos de cada sede en formato schema.org, que Google lee para la búsqueda local.

## Medición

1. Crea tu píxel en el Administrador de eventos de Meta y pega el ID en Panel → Medición.
2. Usa los enlaces UTM generados en la bio, historias y posts. Cada canal tiene su propio enlace.
3. En Meta verás eventos *Contact* (WhatsApp), *Lead* (pedido mayorista), *CompleteRegistration*, *CustomizeProduct* (calculadora), *ViewContent* (simulador) y *Purchase* (compra validada).

## Inventario en tiempo real (más adelante)

En Panel → Empresa → *URL de inventario* pon un enlace que responda, por producto, algo como
`{"principal":"disponible","valencia":"pocas","maracaibo":"agotado"}`. La ficha de cada producto lo mostrará automáticamente.

## Licencia

MIT: cualquiera puede usar, copiar y modificar el código. Ver `LICENSE`.
