/* =====================================================================
   FLORIAPP · PANEL DE ADMINISTRACIÓN
   Aquí Floripaint edita todo sin tocar código: datos de la empresa,
   sedes (ubicación en el mapa, descripción, horario, fotos, perfil de
   Google), productos y fichas técnicas, colores, clientes, vendedores,
   pedidos mayoristas, el asistente y la medición (UTM + píxel de Meta).
   ===================================================================== */
(function () {
  const F = () => window.Flori;
  const D = () => Store.data;
  const vista = document.getElementById("vista");
  let tab = "empresa";
  let abierto = false;

  /* Campo de formulario enlazado a un objeto */
  function campos(obj, defs, onSave) {
    const { esc } = F();
    return defs.map(([k, label, type = "text", opts]) => {
      const val = obj[k] ?? "";
      const id = "f_" + Math.random().toString(36).slice(2, 8);
      setTimeout(() => { const el = document.getElementById(id); if (!el) return;
        el.addEventListener("change", () => { obj[k] = type === "number" ? Number(el.value) : el.value; Store.saveData(); onSave && onSave(); F().toast("Guardado ✓"); }); });
      if (type === "textarea") return `<label for="${id}">${label}</label><textarea id="${id}">${esc(val)}</textarea>`;
      if (type === "select") return `<label for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
      return `<label for="${id}">${label}</label><input id="${id}" type="${type}" ${type === "number" ? 'step="any"' : ""} value="${esc(val)}">`;
    }).join("");
  }

  const Tabs = {
    empresa() {
      const e = D().empresa;
      return `<div class="card"><h3>Datos de la empresa y perfil oficial</h3>
        <p class="muted">El perfil oficial es único: ningún usuario puede registrarse con este nombre.</p>
        ${campos(e, [["nombre", "Nombre"], ["usuario", "Usuario oficial (@)"], ["eslogan", "Eslogan"], ["descripcion", "Descripción", "textarea"],
          ["whatsapp", "WhatsApp Business clientes (ej. 584141234567)"], ["whatsappMayoristas", "WhatsApp mayoristas"], ["emailMayoristas", "Correo mayoristas"],
          ["instagram", "Instagram (sin @)"], ["web", "Sitio web"], ["colorPrimario", "Color principal", "color"], ["colorSecundario", "Color secundario", "color"],
          ["pinAdmin", "PIN del panel (solo modo sin servidor)"]], F().aplicarConfig)}
        <h3 style="margin-top:16px">Funciones avanzadas</h3>
        ${campos(e, [["googleMapsApiKey", "Clave API de Google (opcional, para reseñas reales)"], ["inventarioApiUrl", "URL de inventario en tiempo real (futuro)"]])}
        <h3 style="margin-top:16px">Servidor (Supabase)</h3>
        <p class="muted">${Datos.cloud ? "✅ Conectado: los cambios de este panel se publican para todos los clientes." : "Modo demo: los datos se guardan solo en este dispositivo. Pega aquí los datos de tu proyecto de Supabase y recarga la app (ver README)."}</p>
        ${campos(e, [["supabaseUrl", "Project URL"], ["supabaseAnonKey", "anon public key"]])}
        <p class="muted">Los cambios se guardan al salir de cada campo.</p>
        ${Datos.cloud ? "" : `<button class="btn sec full" id="comoof" style="margin-top:10px">Entrar como perfil oficial para responder mensajes</button>`}</div>`;
    },

    sedes() {
      const { esc } = F();
      return D().sedes.map((s, i) => `<details ${i === abierto ? "open" : ""} data-i="${i}"><summary>📍 ${esc(s.nombre)}</summary>
        <p class="muted">Toca el mapa para mover la ubicación exacta de la sede.</p>
        <div class="minimap" id="am${i}"></div>
        <div class="two">${campos(s, [["lat", "Latitud", "number"], ["lng", "Longitud", "number"]])}</div>
        ${campos(s, [["nombre", "Nombre"], ["direccion", "Dirección"], ["ciudad", "Ciudad"], ["telefono", "Teléfono"], ["whatsapp", "WhatsApp de la sede"],
          ["descripcion", "Descripción", "textarea"], ["rating", "Calificación (1–5)", "number"],
          ["googleBusinessUrl", "Enlace de tu perfil de Google Business"], ["googlePlaceId", "Google Place ID (para reseñas automáticas)"]])}
        <label>Horario (una línea por día: Día | horas)</label>
        <textarea data-hor="${i}">${esc(s.horario.map(h => h.dia + " | " + h.horas).join("\n"))}</textarea>
        <label>Fotos (una URL por línea, o súbelas)</label>
        <textarea data-fot="${i}">${esc(s.fotos.filter(f => !f.startsWith("data:")).join("\n"))}</textarea>
        <div class="fotos" style="margin:6px 0">${s.fotos.map((f, j) => `<span style="position:relative"><img src="${esc(f)}" alt=""><button class="btn sec sm" style="position:absolute;top:4px;right:4px" data-delfoto="${i}:${j}">✕</button></span>`).join("")}</div>
        <input type="file" accept="image/*" data-upfoto="${i}">
        <label>Reseñas destacadas (Autor | estrellas | texto)</label>
        <textarea data-res="${i}">${esc(s.resenas.map(r => `${r.autor} | ${r.estrellas} | ${r.texto}`).join("\n"))}</textarea>
        <button class="btn sec sm" data-delsede="${i}" style="margin-top:10px">🗑️ Eliminar sede</button>
      </details>`).join("") + `<button class="btn full" id="addsede">+ Agregar sede</button>
      <div class="card" style="margin-top:12px"><h3>¿Cómo aparecer en “pintura cerca de mí”?</h3><ol class="muted">
        <li>Crea o reclama cada sede en <a href="https://business.google.com" target="_blank" rel="noopener">Google Business Profile</a> con la misma dirección, teléfono y horario que pones aquí.</li>
        <li>Categoría principal: “Tienda de pinturas”. Sube fotos reales y pide reseñas a tus clientes.</li>
        <li>Pega aquí el enlace del perfil: la app mostrará “Ver en Google” y “Escribir reseña”.</li>
        <li>La app publica los datos de cada sede en formato que Google entiende (schema.org), reforzando tu posicionamiento local.</li></ol></div>`;
    },

    productos() {
      const { esc } = F(); const est = ["disponible", "pocas", "agotado"];
      return D().productos.map((p, i) => `<details ${i === abierto ? "open" : ""}><summary>🪣 ${esc(p.nombre)}</summary>
        ${campos(p, [["nombre", "Nombre"], ["categoria", "Categoría"], ["descripcion", "Descripción", "textarea"], ["rendimiento", "Rendimiento (m² por galón por mano)", "number"],
          ["manosRecomendadas", "Manos recomendadas", "number"], ["precioGalon", "Precio galón $", "number"], ["precioCunete", "Precio cuñete $", "number"],
          ["precioMayorGalon", "Precio mayorista galón $", "number"], ["precioMayorCunete", "Precio mayorista cuñete $", "number"]])}
        <h3 style="margin-top:12px">Ficha técnica</h3>
        ${campos(p.ficha, [["acabado", "Acabado"], ["uso", "Uso"], ["base", "Base"], ["secadoTacto", "Secado al tacto"], ["secadoRepinte", "Repintado"], ["dilucion", "Dilución"],
          ["aplicacion", "Aplicación"], ["superficies", "Superficies"], ["lavabilidad", "Lavabilidad"], ["pdf", "Enlace al PDF de la ficha"]])}
        <h3 style="margin-top:12px">Disponibilidad por sede</h3>
        ${D().sedes.map(s => campos(p.stock = p.stock || {}, [[s.id, s.nombre, "select", est]])).join("")}
        <button class="btn sec sm" data-delprod="${i}" style="margin-top:10px">🗑️ Eliminar producto</button></details>`).join("")
        + `<button class="btn full" id="addprod">+ Agregar producto</button>
        <div class="card" style="margin-top:12px">${campos(D(), [["galonesPorCunete", "Galones por cuñete", "number"]])}</div>`;
    },

    colores() {
      const { esc } = F(); const prods = D().productos;
      return `<p class="muted">Cada carta es una pestaña del simulador. Asóciala a un producto para que "Calcular" y "Cotizar" usen su rendimiento y precio.</p>
        ${D().cartas.map((c, i) => `<details ${i === abierto ? "open" : ""}><summary>🎨 ${esc(c.nombre)} · ${c.colores.length} colores</summary>
          ${campos(c, [["nombre", "Nombre de la pestaña"], ["descripcion", "Descripción corta"]])}
          <label>Producto asociado</label><select data-cprod="${i}"><option value="">— Ninguno —</option>${prods.map(p => `<option value="${esc(p.id)}" ${p.id === c.producto ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select>
          <h3 style="margin-top:12px">Colores</h3>
          ${c.colores.map((col, j) => `<div class="row" style="margin-bottom:6px"><input type="color" value="${esc(col.hex)}" data-ch="${i}:${j}" style="width:56px" aria-label="Tono"><input value="${esc(col.nombre)}" data-cn="${i}:${j}" style="flex:1" aria-label="Nombre del color"><button class="btn sec sm" data-cd="${i}:${j}" aria-label="Quitar color">✕</button></div>`).join("")}
          <div class="row"><button class="btn sm" data-addcol="${i}">+ Agregar color</button><button class="btn sec sm" data-delcarta="${i}">🗑️ Eliminar carta</button></div>
        </details>`).join("")}
        <button class="btn full" id="addcarta">+ Agregar tipo de producto</button>`;
    },

    async clientes() {
      const { esc, money } = F();
      const us = (await Datos.clientes()).filter(u => u.rol !== "oficial");
      return `<div class="card"><h3>Clientes y niveles</h3>${us.map(u => { const n = Store.nivelDe(u);
        return `<details><summary>${n.actual.icono} ${esc(u.nombre)}${u.rol === "admin" ? " (equipo)" : ""} · ${money(n.total)}${u.compras.some(c => !c.ok) ? " · 🆕" : ""}</summary>
          <div class="muted">${esc(u.telefono || "")} ${esc(u.email || "")}</div>
          ${u.compras.map(c => `<div class="row" style="margin:6px 0"><span style="flex:1">Factura ${esc(c.factura)} · ${money(c.monto)}</span>${c.ok ? `<span class="pill ok">Validada</span>` : `<button class="btn sm" data-okc="${esc(u.id)}|${esc(c.id)}">Validar</button><button class="btn sec sm" data-noc="${esc(u.id)}|${esc(c.id)}">Rechazar</button>`}</div>`).join("") || `<p class="muted">Sin compras.</p>`}
          <form class="two" data-addc="${esc(u.id)}"><input name="factura" placeholder="Factura" required><input name="monto" type="number" step="0.01" min="0.01" placeholder="Monto $" required><button class="btn sec sm" style="grid-column:span 2">Registrar compra validada</button></form>
        </details>`; }).join("") || `<p class="muted">Aún no hay clientes.</p>`}</div>
        <div class="card"><h3>Niveles</h3>${D().niveles.map(n => `<details><summary>${n.icono} ${esc(n.nombre)}</summary>${campos(n, [["nombre", "Nombre"], ["icono", "Ícono"], ["minimo", "Compras mínimas $", "number"], ["beneficio", "Beneficio", "textarea"]])}</details>`).join("")}</div>`;
    },

    async vendedores() {
      const { esc } = F();
      const vs = await Datos.solicitudes();
      return `<div class="card"><h3>Solicitudes de vendedores</h3>${vs.map(s => { const v = s.v;
        return `<details ${s.estado === "pendiente" ? "open" : ""}><summary>${s.estado === "verificado" ? "✅" : s.estado === "rechazado" ? "❌" : "⏳"} ${esc(v.negocio)} — ${esc(s.nombre)}</summary>
          <p class="muted">Cédula: ${esc(v.cedula)} · RIF: ${esc(v.rif || "—")} · ${esc(v.ciudad)} · Tel: ${esc(s.telefono)}</p>
          <div class="fotos">${s.fotos.map(f => `<a href="${esc(f)}" target="_blank" rel="noopener"><img src="${esc(f)}" alt="Documento"></a>`).join("")}</div>
          <label>Motivo si la rechazas</label><input data-motivo="${esc(s.id)}" value="Documentos ilegibles">
          <div class="row" style="margin-top:8px"><button class="btn sm" data-ver="${esc(s.id)}">Aprobar ✓</button><button class="btn sec sm" data-rech="${esc(s.id)}">Rechazar</button></div></details>`; }).join("") || `<p class="muted">No hay solicitudes.</p>`}</div>`;
    },

    async mayoristas() {
      const { esc, money } = F();
      Tabs._pedidos = await Datos.pedidos();
      return `<div class="card"><h3>Configuración</h3>${campos(D().mayoristas, [["codigoAcceso", "Código de acceso para mayoristas aprobados"], ["pedidoMinimoUSD", "Pedido mínimo $", "number"], ["nota", "Nota", "textarea"]])}</div>
        <div class="card"><h3>Pedidos recibidos</h3>${Tabs._pedidos.map((p, i) => `<details><summary>${p.estado === "nuevo" ? "🆕" : "✔️"} ${esc(p.empresa)} · ${new Date(p.at).toLocaleDateString("es")}${p.total ? " · " + money(p.total) : ""}</summary>
          <p class="muted">${esc(p.tipo)} · RIF ${esc(p.rif)} · ${esc(p.ciudad)} · ${esc(p.contacto)} ${esc(p.telefono)}</p>
          <ul>${(p.items || []).map(x => `<li>${esc(x.nombre)}: ${+x.cunetes} cuñ + ${+x.galones} gal</li>`).join("")}</ul>${p.notas ? `<p>${esc(p.notas)}</p>` : ""}
          ${p.estado === "nuevo" ? `<button class="btn sm" data-pedok="${i}">Marcar como atendido</button>` : ""}</details>`).join("") || `<p class="muted">Sin pedidos.</p>`}</div>`;
    },

    async asistente() {
      const { esc } = F();
      Tabs._pend = await Datos.pendientes();
      return `<div class="card"><h3>🧠 Preguntas que el asistente no supo responder</h3>
        <p class="muted">Escribe la respuesta y desde ese momento Flori la sabrá.</p>
        ${Tabs._pend.map((p, i) => `<form class="card" data-ens="${i}"><b>“${esc(p.q)}”</b> <span class="muted">(${p.veces} ${p.veces > 1 ? "veces" : "vez"})</span>
          <textarea name="r" placeholder="Respuesta…" required></textarea>
          <select name="ir"><option value="">Sin botón</option>${["simulador", "calculadora", "sedes", "catalogo", "mayoristas", "perfil", "vendedores", "whatsapp"].map(x => `<option>${x}</option>`).join("")}</select>
          <div class="row" style="margin-top:8px"><button class="btn sm">Enseñar</button><button type="button" class="btn sec sm" data-ign="${i}">Ignorar</button></div></form>`).join("") || `<p class="muted">¡Nada pendiente!</p>`}</div>
        <div class="card"><h3>Conocimiento actual (${D().asistente.length} temas)</h3>${D().asistente.map((a, i) => `<details><summary>${esc(a.respuesta.slice(0, 60))}…</summary>
          <label>Formas de preguntar (una por línea)</label><textarea data-kbq="${i}">${esc(a.preguntas.join("\n"))}</textarea>
          ${campos(a, [["respuesta", "Respuesta", "textarea"], ["ir", "Botón lleva a"]])}<button class="btn sec sm" data-kbd="${i}">🗑️ Borrar</button></details>`).join("")}</div>`;
    },

    async medicion() {
      const { esc } = F(); const e = D().empresa;
      const evs = await Datos.eventos(); const grupos = {};
      evs.forEach(v => { const k = `${v.source} / ${v.medium || "—"} / ${v.campaign || "—"}`; grupos[k] = grupos[k] || {}; grupos[k][v.name] = (grupos[k][v.name] || 0) + 1; });
      const nombres = ["whatsapp", "calculo", "simulador", "registro", "pedido_mayorista", "compra"];
      const cortos = { whatsapp: "WhatsApp", calculo: "Cálculos", simulador: "Simulador", registro: "Registros", pedido_mayorista: "Pedidos may.", compra: "Compras" };
      return `<div class="card"><h3>📈 Píxel de Meta</h3>${campos(e, [["metaPixelId", "ID del píxel (Administrador de eventos de Meta)"]])}
        <p class="muted">Con el píxel activo, la app envía a Meta: Contact (clic en WhatsApp), Lead (pedido mayorista), CompleteRegistration (perfil), CustomizeProduct (cálculo) y ViewContent (simulador). Así ves qué anuncios traen ventas.</p></div>
        <div class="card"><h3>🔗 Generador de enlaces UTM</h3>
          <label>Enlace de destino</label><input id="ub" value="${esc(e.web || location.origin + location.pathname)}">
          <label>Campaña</label><input id="uc" placeholder="ej. promo-diciembre" value="promo">
          <label>Contenido (opcional)</label><input id="ux" placeholder="ej. reel-colores">
          <div id="ulinks" style="margin-top:10px"></div></div>
        <div class="card"><h3>Resultados por origen ${Datos.cloud ? "(todos los usuarios)" : "(este dispositivo)"}</h3>
          <div style="overflow-x:auto"><table class="h" style="font-size:.85rem"><tr><td><b>Origen / medio / campaña</b></td>${nombres.map(n => `<td style="padding:0 6px"><b>${cortos[n]}</b></td>`).join("")}</tr>
          ${Object.entries(grupos).map(([k, g]) => `<tr><td>${esc(k)}</td>${nombres.map(n => `<td>${g[n] || 0}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="7" class="muted">Sin datos aún.</td></tr>`}</table></div>
          <p class="muted">Para ver los datos de todos los usuarios juntos, activa el píxel de Meta o conecta Google Analytics (ver README).</p></div>`;
    },

    datos() {
      return `<div class="card"><h3>Exportar / importar contenido</h3>
        <p class="muted">Exporta para guardar una copia o para pegarla en <code>js/data.js</code> y publicar los cambios para todos.</p>
        ${Datos.cloud ? `<button class="btn full" id="pub" style="margin-bottom:8px">☁️ Publicar todo el contenido ahora</button>` : ""}
        <button class="btn rojo full" id="respaldo" style="margin-bottom:8px">🛟 Descargar copia completa (respaldo)</button>
        <p class="muted">Incluye contenido, clientes, compras, mensajes, pedidos, vendedores y medición${Datos.cloud ? " de todos los usuarios" : " de este dispositivo"}. Guárdalo en Google Drive o un pendrive. Las fotos de cédulas quedan en Supabase por seguridad: el respaldo solo guarda su ubicación.</p>
        <button class="btn full" id="exp">⬇️ Descargar datos (JSON)</button>
        <label>Importar datos</label><input type="file" accept="application/json" id="imp">
        <button class="btn sec full" style="margin-top:12px" id="reset">Restaurar datos de fábrica</button></div>`;
    }
  };

  /* Acciones de cada pestaña */
  function bind() {
    const { $, $$, toast, conLeaflet, fileToDataURL, esc } = F();
    const on = (sel, fn) => $$(sel).forEach(el => el.addEventListener(el.tagName === "FORM" ? "submit" : el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.tagName === "SELECT" ? "change" : "click", (e) => { if (el.tagName === "FORM") e.preventDefault(); fn(el, e); }));
    const re = () => render();

    on("#comoof", async () => { await Datos.actAsOficial(); location.hash = "#mensajes"; });
    const seguro = async (fn) => { try { await fn(); } catch (err) { toast(err.message || "Error"); } re(); };
    // Sedes
    $$("details[data-i]").forEach(det => det.addEventListener("toggle", () => {
      if (!det.open) return; const i = +det.dataset.i; const s = D().sedes[i]; const elId = "am" + i;
      conLeaflet(() => { const el = document.getElementById(elId); if (!el || el._map) return;
        const m = L.map(el).setView([s.lat, s.lng], 15); el._map = m; F().mapas.push(m);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(m);
        const mk = L.marker([s.lat, s.lng], { draggable: true }).addTo(m);
        const set = (ll) => { s.lat = +ll.lat.toFixed(6); s.lng = +ll.lng.toFixed(6); mk.setLatLng(ll); Store.saveData(); F().aplicarConfig();
          const ins = det.querySelectorAll("input[type=number]"); ins[0].value = s.lat; ins[1].value = s.lng; toast("Ubicación guardada ✓"); };
        m.on("click", (e) => set(e.latlng)); mk.on("dragend", () => set(mk.getLatLng()));
        setTimeout(() => m.invalidateSize(), 200); });
    }));
    $$("details[data-i][open]").forEach(d => d.dispatchEvent(new Event("toggle")));
    on("[data-hor]", (el) => { D().sedes[el.dataset.hor].horario = el.value.split("\n").filter(Boolean).map(l => { const [dia, ...h] = l.split("|"); return { dia: dia.trim(), horas: h.join("|").trim() }; }); Store.saveData(); toast("Guardado ✓"); });
    on("[data-fot]", (el) => { const s = D().sedes[el.dataset.fot]; s.fotos = [...el.value.split("\n").map(x => x.trim()).filter(Boolean), ...s.fotos.filter(f => f.startsWith("data:"))]; Store.saveData(); abierto = +el.dataset.fot; re(); });
    on("[data-upfoto]", async (el) => { const f = el.files[0]; if (!f) return; const s = D().sedes[el.dataset.upfoto];
      try { s.fotos.push(await Datos.subirFoto(f)); } catch (e) { return toast("No se pudo subir la foto: " + e.message); }
      try { Store.saveData(); } catch (e) { s.fotos.pop(); return toast("Sin espacio: usa enlaces a fotos"); } abierto = +el.dataset.upfoto; re(); });
    on("[data-delfoto]", (el) => { const [i, j] = el.dataset.delfoto.split(":").map(Number); D().sedes[i].fotos.splice(j, 1); Store.saveData(); abierto = i; re(); });
    on("[data-res]", (el) => { D().sedes[el.dataset.res].resenas = el.value.split("\n").filter(Boolean).map(l => { const [autor, e, ...t] = l.split("|"); return { autor: (autor || "").trim(), estrellas: Math.min(5, Math.max(1, +e || 5)), texto: t.join("|").trim() }; }); Store.saveData(); toast("Guardado ✓"); });
    on("[data-delsede]", (el) => { if (confirmar("¿Eliminar esta sede?")) { D().sedes.splice(+el.dataset.delsede, 1); Store.saveData(); re(); } });
    on("#addsede", () => { D().sedes.push({ id: "sede-" + Store.uid(), nombre: "Nueva sede", direccion: "", ciudad: "", lat: D().sedes[0]?.lat || 10.48, lng: D().sedes[0]?.lng || -66.9, telefono: "", whatsapp: "", descripcion: "",
      horario: [{ dia: "Lunes a Viernes", horas: "8:00 a. m. – 5:00 p. m." }], fotos: [], googleBusinessUrl: "", googlePlaceId: "", rating: 5, resenas: [] }); Store.saveData(); abierto = D().sedes.length - 1; re(); });
    // Productos
    on("[data-delprod]", (el) => { if (confirmar("¿Eliminar este producto?")) { D().productos.splice(+el.dataset.delprod, 1); Store.saveData(); re(); } });
    on("#addprod", () => { D().productos.push({ id: "prod-" + Store.uid(), nombre: "Nuevo producto", categoria: "Caucho", descripcion: "", rendimiento: 35, manosRecomendadas: 2, precioGalon: 0, precioCunete: 0, precioMayorGalon: 0, precioMayorCunete: 0, ficha: {}, stock: {} }); Store.saveData(); abierto = D().productos.length - 1; re(); });
    // Colores
    const ij = (v) => v.split(":").map(Number);
    on("[data-ch]", (el) => { const [i, j] = ij(el.dataset.ch); D().cartas[i].colores[j].hex = el.value; Store.saveData(); });
    on("[data-cn]", (el) => { const [i, j] = ij(el.dataset.cn); D().cartas[i].colores[j].nombre = el.value; Store.saveData(); });
    on("[data-cd]", (el) => { const [i, j] = ij(el.dataset.cd); D().cartas[i].colores.splice(j, 1); Store.saveData(); abierto = i; re(); });
    on("[data-addcol]", (el) => { const i = +el.dataset.addcol; D().cartas[i].colores.push({ nombre: "Nuevo color", hex: "#888888" }); Store.saveData(); abierto = i; re(); });
    on("[data-cprod]", (el) => { D().cartas[+el.dataset.cprod].producto = el.value; Store.saveData(); toast("Guardado ✓"); });
    on("[data-delcarta]", (el) => { if (confirmar("¿Eliminar este tipo de producto y sus colores?")) { D().cartas.splice(+el.dataset.delcarta, 1); Store.saveData(); abierto = false; re(); } });
    on("#addcarta", () => { D().cartas.push({ id: "carta-" + Store.uid(), nombre: "Nuevo tipo", producto: "", descripcion: "", colores: [{ nombre: "Blanco", hex: "#F7F7F5" }] }); Store.saveData(); abierto = D().cartas.length - 1; re(); });
    // Clientes
    const sp = (x) => x.split("|");
    on("[data-okc]", (el) => seguro(() => Datos.compraAccion(sp(el.dataset.okc)[0], sp(el.dataset.okc)[1], "validar")));
    on("[data-noc]", (el) => seguro(() => Datos.compraAccion(sp(el.dataset.noc)[0], sp(el.dataset.noc)[1], "rechazar")));
    on("[data-addc]", (el) => { const f = Object.fromEntries(new FormData(el)); seguro(async () => { await Datos.compraAccion(el.dataset.addc, null, "agregar", { factura: f.factura, monto: +f.monto }); Store.track("compra", { value: +f.monto, currency: "USD" }); }); });
    // Vendedores
    on("[data-ver]", (el) => seguro(() => Datos.decidirVendedor(el.dataset.ver, "verificado")));
    on("[data-rech]", (el) => seguro(() => Datos.decidirVendedor(el.dataset.rech, "rechazado", (document.querySelector(`[data-motivo="${el.dataset.rech}"]`) || {}).value)));
    // Mayoristas
    on("[data-pedok]", (el) => seguro(() => Datos.atenderPedido(Tabs._pedidos[+el.dataset.pedok])));
    // Asistente
    on("[data-ens]", (el) => { const p = Tabs._pend[+el.dataset.ens]; const f = Object.fromEntries(new FormData(el));
      seguro(async () => { Asistente.ensenar(p.q, f.r, f.ir); await Datos.quitarPendiente(p.q); toast("¡Flori aprendió algo nuevo!"); }); });
    on("[data-ign]", (el) => seguro(() => Datos.quitarPendiente(Tabs._pend[+el.dataset.ign].q)));
    on("[data-kbq]", (el) => { D().asistente[el.dataset.kbq].preguntas = el.value.split("\n").map(x => x.trim()).filter(Boolean); Store.saveData(); toast("Guardado ✓"); });
    on("[data-kbd]", (el) => { D().asistente.splice(+el.dataset.kbd, 1); Store.saveData(); re(); });
    // Medición: UTM
    const ub = $("#ub");
    if (ub) {
      const gen = () => {
        const base = $("#ub").value.trim(); const camp = $("#uc").value.trim(); const cont = $("#ux").value.trim();
        const fuentes = [["instagram", "bio"], ["instagram", "historia"], ["instagram", "post"], ["instagram", "reel"], ["facebook", "post"], ["tiktok", "bio"], ["whatsapp", "estado"], ["google", "perfil-negocio"]];
        $("#ulinks").innerHTML = fuentes.map(([s, m]) => { let u; try { u = new URL(base); } catch (e) { return ""; }
          u.searchParams.set("utm_source", s); u.searchParams.set("utm_medium", m); if (camp) u.searchParams.set("utm_campaign", camp); if (cont) u.searchParams.set("utm_content", cont);
          return `<div style="margin-bottom:8px"><b>${s} · ${m}</b><div class="row"><code style="flex:1">${esc(u.toString())}</code><button class="btn sec sm" data-copy="${esc(u.toString())}">Copiar</button></div></div>`; }).join("");
        $$("[data-copy]").forEach(b => b.onclick = () => { navigator.clipboard.writeText(b.dataset.copy).then(() => toast("Enlace copiado")); });
      };
      ["#ub", "#uc", "#ux"].forEach(s => $(s).addEventListener("input", gen)); gen();
    }
    // Datos
    on("#pub", async () => { try { await Datos.publicarAhora(); toast("✅ Contenido publicado para todos"); } catch (e) { toast("No se pudo publicar: " + e.message); } });
    on("#respaldo", async (el) => {
      el.disabled = true; el.textContent = "Preparando respaldo…";
      try {
        const r = await Datos.respaldo(); const fecha = new Date(); const f = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
        const total = Object.values(r.tablas).reduce((n, t) => n + (Array.isArray(t) ? t.length : 1), 0);
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "Floriapp", fecha: fecha.toISOString(), ...r }, null, 2)], { type: "application/json" }));
        a.download = `floriapp-respaldo-${f}.json`; a.click(); toast(`✅ Respaldo descargado (${total} registros)`);
      } catch (e) { toast("No se pudo crear el respaldo: " + e.message); }
      el.disabled = false; el.textContent = "🛟 Descargar copia completa (respaldo)";
    });
    on("#exp", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([Store.exportData()], { type: "application/json" })); a.download = "floriapp-datos.json"; a.click(); });
    on("#imp", (el) => { const f = el.files[0]; if (!f) return; f.text().then(t => { try { Store.importData(t); F().aplicarConfig(); toast("Datos importados"); re(); } catch (e) { toast("Archivo no válido"); } }); });
    on("#reset", () => { if (confirmar("¿Borrar tus cambios y volver a los datos de fábrica?")) { Store.resetData(); F().aplicarConfig(); re(); } });
  }
  const confirmar = (t) => window.confirm(t);
  /* En editor.html, la vista previa del teléfono salta a la pantalla de la pestaña que se edita */
  function avisarEditor() {
    if (window.FLORI_MODO !== "editor" || window.parent === window) return;
    window.parent.postMessage({ flori: "tab", tab }, location.origin);
  }

  async function render() {
    const { $$ } = F();
    if (Datos.cloud && !(await Datos.esAdmin())) {
      vista.innerHTML = `<h2>⚙️ Panel de Floripaint</h2><div class="card"><p>Para administrar la app entra con una cuenta del equipo Floripaint (rol administrador).</p>
        <a class="btn full" href="#perfil">Entrar a mi cuenta</a><p class="muted">¿Primera vez? Crea tu cuenta en Perfil y luego conviértela en administradora desde Supabase (ver README).</p></div>`;
      return;
    }
    if (!Datos.cloud && sessionStorage.getItem("flori-admin") !== "1") {
      vista.innerHTML = `<h2>⚙️ Panel de Floripaint</h2><form class="card" id="pinf"><label for="pin">PIN de administración</label><input id="pin" type="password" inputmode="numeric" autocomplete="off">
        <button class="btn full" style="margin-top:10px">Entrar</button><p class="muted">PIN inicial: 1234 (cámbialo en Empresa).</p></form>`;
      document.getElementById("pinf").onsubmit = (e) => { e.preventDefault(); if (document.getElementById("pin").value === String(D().empresa.pinAdmin)) { sessionStorage.setItem("flori-admin", "1"); render(); } else F().toast("PIN incorrecto"); };
      return;
    }
    F().mapas.forEach(m => m.remove()); F().mapas.length = 0;
    const nombres = { empresa: "🏢 Empresa", sedes: "📍 Sedes", productos: "🪣 Productos", colores: "🎨 Cartas de colores", clientes: "🏅 Clientes", vendedores: "🪪 Vendedores", mayoristas: "🏗️ Mayoristas", asistente: "🤖 Asistente", medicion: "📈 Medición", datos: "💾 Datos" };
    const [sol, pend] = await Promise.all([Datos.solicitudes().catch(() => []), Datos.pendientes().catch(() => [])]);
    const pendV = sol.filter(s => s.estado === "pendiente").length;
    vista.innerHTML = `<div class="row"><h2 style="flex:1">⚙️ Panel de Floripaint</h2><button class="btn sec sm" id="outadm">Salir</button></div>
      <div class="tabs">${Object.entries(nombres).map(([k, v]) => `<button data-tab="${k}" class="${k === tab ? "on" : ""}">${v}${k === "vendedores" && pendV ? ` (${pendV})` : ""}${k === "asistente" && pend.length ? ` (${pend.length})` : ""}</button>`).join("")}</div>
      <div id="tabc"><p class="muted">Cargando…</p></div>`;
    $$("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; avisarEditor(); abierto = false; F().mapas.forEach(m => m.remove()); F().mapas.length = 0; render(); });
    document.getElementById("outadm").onclick = async () => { sessionStorage.removeItem("flori-admin"); if (Datos.cloud) await Datos.signOut(); if (window.FLORI_MODO === "editor") render(); else location.hash = "#inicio"; };
    try { document.getElementById("tabc").innerHTML = await Tabs[tab](); } catch (err) { document.getElementById("tabc").innerHTML = `<p class="muted">No se pudo cargar: ${F().esc(err.message)}</p>`; }
    bind();
  }

  window.Admin = { render };
})();
