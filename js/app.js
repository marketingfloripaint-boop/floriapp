/* =====================================================================
   FLORIAPP · APLICACIÓN PRINCIPAL
   Cada pantalla es una función dentro de "Vistas". La URL (#sedes,
   #producto/id…) decide qué pantalla se muestra.
   ===================================================================== */
(function () {
  const D = () => Store.data;
  const fotoEnCatalogo = p => p.soloCatalogo ? p.foto : Store.fotoProducto(p)?.src;
  const productosCatalogo = () => {
    const productos = D().productos;
    const ids = new Set(productos.map(p => p.id));
    return [...productos, ...(window.FLORI_PRODUCTOS_FOTOS || []).filter(p => !ids.has(p.id))].filter(p => Boolean(fotoEnCatalogo(p)));
  };
  const fpIconos = { flecha: "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 12h12m-5-5 5 5-5 5\"/></svg>", volver: "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m14.5 6-6 6 6 6\"/></svg>", buscar: "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.5\" cy=\"10.5\" r=\"5.75\"/><path d=\"m15 15 4.2 4.2\"/></svg>", envase: "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"6.2\" rx=\"7\" ry=\"2.6\"/><path d=\"m5 6.2 1.2 12c0 1.5 2.6 2.6 5.8 2.6s5.8-1.1 5.8-2.6l1.2-12M5.5 11.4c-.7.2-1.1.7-1.1 1.3 0 1.4 3.4 2.8 7.6 2.8s7.6-1.4 7.6-2.8c0-.6-.4-1.1-1.1-1.3\"/></svg>" };
  const filtrosProductos = { categoria: '', consulta: '' };
  const fotoProductoUI = (p, detalle = false) => {
    const src = fotoEnCatalogo(p);
    const foto = src ? `<img src="${esc(src)}" width="240" height="240" ${detalle ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${detalle ? esc('Envase de ' + p.nombre) : ''}">` : '';
    return `<div class="fp-product-media${detalle ? ' is-detail' : ''}${foto ? '' : ' is-placeholder'}" ${detalle ? '' : 'aria-hidden="true"'}>${foto || '<span class="fp-placeholder" aria-hidden="true">' + fpIconos.envase + '</span>'}</div>`;
  };
  const validarFotosProductos = (raiz) => $$('.fp-product-media img', raiz).forEach(img => {
    const recuperar = () => {
      if (!img.parentElement) return;
      img.parentElement.classList.add('is-placeholder');
      img.parentElement.innerHTML = '<span class="fp-placeholder" aria-hidden="true">' + fpIconos.envase + '</span>';
    };
    if (img.complete && !img.naturalWidth) recuperar(); else img.addEventListener('error', recuperar, { once: true });
  });
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const vista = $("#vista");
  const fmt = (n, d = 1) => Number(n).toLocaleString("es", { maximumFractionDigits: d });
  const money = (n) => "$" + Number(n).toLocaleString("es", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const toast = (t) => { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); };
  const waLink = (num, text) => `https://wa.me/${String(num).replace(/\D/g, "")}?text=${encodeURIComponent(text || "")}`;
  const stars = (n) => "★★★★★".slice(0, Math.round(n)) + "☆☆☆☆☆".slice(0, 5 - Math.round(n));
  const stockLabel = { disponible: ["Disponible", "ok"], pocas: ["Pocas unidades", "pocas"], agotado: ["Agotado", "agotado"] };
  let mapas = [];

  /* Reduce fotos para guardarlas en el teléfono */
  function fileToDataURL(file, max = 700) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = img.width * s; c.height = img.height * s;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.7));
      };
      img.src = URL.createObjectURL(file);
    });
  }

  /* ---------------- Perfil oficial (único) ---------------- */
  const userBadge = (u) => u.rol === "oficial" ? ` <span class="badge-of">OFICIAL</span>` : u.rol === "admin" ? ` <span class="badge-of">EQUIPO ${esc(D().empresa.nombre).toUpperCase()}</span>` :
    (u.vendedor && u.vendedor.estado === "verificado") ? ` <span class="badge-v" title="Vendedor verificado">✓</span>` : "";

  /* ---------------- Tema, píxel, SEO ---------------- */
  function aplicarConfig() {
    const e = D().empresa;
    document.documentElement.style.setProperty("--primario", e.colorPrimario);
    document.documentElement.style.setProperty("--secundario", e.colorSecundario);
    $("#marca").textContent = e.nombre;
    $("#fabwa").href = waLink(e.whatsapp, `Hola ${e.nombre}, vengo desde la app y quisiera información.`);
    // Píxel de Meta
    if (e.metaPixelId && !window.fbq) {
      !function (f, b, en, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(en); t.async = !0;
        t.src = v; s = b.getElementsByTagName(en)[0]; s.parentNode.insertBefore(t, s) }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", e.metaPixelId); window.fbq("track", "PageView");
    }
    // Datos estructurados para Google ("pintura cerca de mí")
    let ld = $("#ld-sedes"); if (!ld) { ld = document.createElement("script"); ld.type = "application/ld+json"; ld.id = "ld-sedes"; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify(D().sedes.map(s => ({
      "@context": "https://schema.org", "@type": "HardwareStore", name: s.nombre, description: s.descripcion,
      telephone: s.telefono, url: e.web, image: s.fotos[0] || undefined,
      address: { "@type": "PostalAddress", streetAddress: s.direccion, addressLocality: s.ciudad },
      geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng },
      aggregateRating: s.rating ? { "@type": "AggregateRating", ratingValue: s.rating, reviewCount: Math.max(1, s.resenas.length) } : undefined,
      sameAs: s.googleBusinessUrl ? [s.googleBusinessUrl] : undefined
    })));
  }

  /* ---------------- Buscador ---------------- */
  function buscar(q) {
    q = norm(q.trim()); if (!q) return [];
    const r = [];
    const secciones = [
      ["🎨", "Simulador de pared", "Prueba colores en tu pared", "#simulador", "simular color pared probar"],
      ["🧮", "Calculadora de pintura", "Metros → galones o cuñetes", "#calculadora", "calcular galones cuñetes metros rendimiento"],
      ["📍", "Sedes y horarios", "Mapa de sucursales", "#sedes", "sucursal tienda mapa horario direccion cerca"],
      ["🏗️", "Mayoristas", "Ferreterías y contratistas", "#mayoristas", "mayor ferreteria contratista precio lista"],
      ["🪪", "Vendedores verificados", "Compra con confianza", "#vendedores", "vendedor verificado revendedor"],
      ["💬", "Mensajes", "Chatea con vendedores", "#mensajes", "mensaje chat"],
      ["👤", "Mi perfil y nivel", "Bronce, Plata, Oro, Diamante", "#perfil", "perfil nivel puntos cuenta"]
    ];
    secciones.forEach(([ic, t, s, h, k]) => { if (norm(t + " " + k).includes(q)) r.push({ ic, t, s, h }); });
    productosCatalogo().forEach(p => { if (norm(p.nombre + " " + (Store.fotoProducto(p)?.anterior || "") + " " + p.categoria + " " + (p.descripcion || "")).includes(q)) r.push({ ic: "🪣", t: p.nombre, s: p.soloCatalogo ? p.categoria : `${p.categoria} · rinde ${p.rendimiento} m²/gal`, h: "#producto/" + p.id }); });
    D().cartas.forEach(ct => { if (norm(ct.nombre).includes(q)) r.push({ ic: "🎨", t: "Colores " + ct.nombre, s: ct.colores.length + " colores · Probar en el simulador", h: "#simulador?carta=" + ct.id }); });
    Store.todosColores().forEach(c => { if (norm(c.nombre).includes(q)) r.push({ ic: `<span style="display:inline-block;width:20px;height:20px;border-radius:6px;background:${esc(c.hex)}"></span>`, t: c.nombre, s: c.carta + " · Probar en el simulador", h: "#simulador?carta=" + c.cartaId + "&c=" + encodeURIComponent(c.hex), raw: true }); });
    D().sedes.forEach(s => { if (norm(s.nombre + " " + s.ciudad + " " + s.direccion).includes(q)) r.push({ ic: "📍", t: s.nombre, s: s.direccion, h: "#sede/" + s.id }); });
    return r.slice(0, 12);
  }

  /* =================================================================== */
  const Vistas = {
    async inicio() {
      const e = D().empresa; const u = await Datos.me().catch(() => null);
      vista.innerHTML = `
        <section class="hero">
          <img class="brand" src="img/logo.jpg" alt="${esc(e.nombre)} · ${esc(e.eslogan)}">
          <h1>${u ? "¡Hola, " + esc(u.nombre.split(" ")[0]) + "!" : "¿Qué quieres hacer hoy?"}</h1>
          <p>${u ? "¿Qué quieres hacer hoy?" : "Pinturas, colores y asesoría en un solo lugar"}</p>
          <div class="search"><input id="q" type="search" placeholder="Busca productos, colores, sedes…" autocomplete="off" aria-label="Buscar"></div>
          <div class="results hidden" id="res"></div>
        </section>
        <div class="grid">
          <a class="tile wa" data-wa href="${waLink(e.whatsapp, "Hola " + e.nombre + ", quisiera información.")}" target="_blank" rel="noopener"><span class="ic">💬</span><b>WhatsApp Business</b><small>Habla con un asesor</small></a>
          <a class="tile rojo" href="#simulador"><span class="ic">🎨</span><b>Simular mi pared</b><small>Elige un color y míralo</small></a>
          <a class="tile" href="#calculadora"><span class="ic">🧮</span><b>Calculadora</b><small>m² → galones o cuñetes</small></a>
          <a class="tile" href="#sedes"><span class="ic">📍</span><b>Sedes</b><small>Mapa, horario y reseñas</small></a>
          <a class="tile" href="#catalogo"><span class="ic">🪣</span><b>Productos</b><small>Fichas técnicas y stock</small></a>
          <a class="tile" href="#mayoristas"><span class="ic">🏗️</span><b>Mayoristas</b><small>Ferreterías y contratistas</small></a>
          <a class="tile" href="#vendedores"><span class="ic">🪪</span><b>Vendedores</b><small>Perfiles verificados</small></a>
          <a class="tile" href="#mensajes"><span class="ic">✉️</span><b>Mensajes</b><small>Chatea con vendedores</small></a>
          <a class="tile" href="#perfil"><span class="ic">🏅</span><b>Mi nivel</b><small>Beneficios por compras</small></a>
        </div>
        <a class="card row" href="#oficial" style="margin-top:12px;text-decoration:none;color:inherit">
          <span class="avatar"><img src="img/flori.png" alt=""></span>
          <div style="flex:1"><b>${esc(e.nombre)}</b> <span class="badge-of">OFICIAL</span><div class="muted">@${esc(e.usuario)} · Perfil principal</div></div><span>›</span>
        </a>`;
      const q = $("#q"), res = $("#res");
      q.addEventListener("input", () => {
        const r = buscar(q.value);
        res.classList.toggle("hidden", !q.value.trim());
        res.innerHTML = r.length ? r.map(x => `<a href="${x.h}"><span>${x.raw ? x.ic : esc(x.ic)}</span><span><b>${esc(x.t)}</b><br><small>${esc(x.s)}</small></span></a>`).join("")
          : `<a href="#" id="askbot"><span>🤖</span><span><b>Preguntarle a Flori</b><br><small>No encontré “${esc(q.value)}”. Toca para preguntarle al asistente.</small></span></a>`;
        const ab = $("#askbot"); if (ab) ab.onclick = (ev) => { ev.preventDefault(); Bot.open(q.value); };
      });
    },

    oficial() {
      const e = D().empresa;
      vista.innerHTML = `
        <div class="card" style="text-align:center">
          <img src="img/logo.jpg" alt="${esc(e.nombre)}" style="width:100%;max-width:360px;border-radius:16px;margin:0 auto 8px;display:block">
          <h2>${esc(e.nombre)} <span class="badge-of">OFICIAL</span></h2>
          <div class="muted">@${esc(e.usuario)} · Perfil principal y único</div>
          <p>${esc(e.descripcion)}</p>
          <div class="row" style="justify-content:center">
            <a class="btn wa" data-wa href="${waLink(e.whatsapp, "Hola " + e.nombre)}" target="_blank" rel="noopener">WhatsApp</a>
            <button class="btn sec" id="msgof">Enviar mensaje</button>
            ${e.instagram ? `<a class="btn sec" href="https://instagram.com/${esc(e.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ""}
          </div>
        </div>
        <h3>Nuestras sedes</h3>
        <div class="card list">${D().sedes.map(s => `<a href="#sede/${esc(s.id)}"><span>📍</span><span style="flex:1"><b>${esc(s.nombre)}</b><br><small class="muted">${esc(s.direccion)}</small></span><span class="stars">${stars(s.rating || 0)}</span></a>`).join("")}</div>`;
      $("#msgof").onclick = () => abrirChatCon(Datos.OFICIAL, e.nombre);
    },

    simulador(params) {
      const cartas = D().cartas;
      let carta = cartas.find(c => c.id === (params.carta || Vistas._carta)) || cartas[0];
      vista.innerHTML = `
        <h2>🎨 Simula tu pared</h2>
        <p class="muted">1) Elige el tipo de pintura · 2) Elige un color · 3) Toca la pared. Puedes usar una foto de tu casa.</p>
        <div class="tabs" id="cartas" role="tablist" aria-label="Tipo de producto">${cartas.map(c => `<button role="tab" data-carta="${esc(c.id)}">${esc(c.nombre)}</button>`).join("")}</div>
        <div class="simwrap"><canvas id="sim" aria-label="Habitación para pintar"></canvas><div class="hint" id="hint">Toca una pared para pintarla</div></div>
        <div class="row" style="margin-top:10px">
          <span class="sw on" style="width:34px;height:34px;flex:none;background:${esc(Sim.color)}" id="actual"></span>
          <div style="flex:1"><div class="colorname" id="cname"></div><div class="muted" id="chex"></div></div>
          <input type="color" id="picker" value="${esc(Sim.color)}" style="width:56px" aria-label="Elegir cualquier color">
        </div>
        <div class="card" style="margin:10px 0 0;padding:12px 14px"><div class="row"><b style="flex:1" id="cartanom"></b><span class="pill" id="cartacant"></span></div><div class="muted" id="cartadesc"></div>
          <div class="swatches" id="swatches"></div></div>
        <div class="card">
          <label for="tol">Precisión al seleccionar la pared</label>
          <input type="range" id="tol" min="8" max="80" value="${Sim.tolerance}">
          <div class="muted">Si se pinta de más, baja la precisión; si quedan huecos, súbela.</div>
        </div>
        <div class="two">
          <label class="btn sec" style="margin:0">📷 Usar mi foto<input type="file" accept="image/*" id="foto" hidden></label>
          <button class="btn sec" id="ejemplo">🛋️ Sala de ejemplo</button>
          <button class="btn sec" id="deshacer">↩️ Deshacer</button>
          <button class="btn sec" id="antes">👁️ Antes / Después</button>
          <button class="btn sec" id="bajar">⬇️ Guardar imagen</button>
          <a class="btn" id="cotizar" href="#calculadora">🧮 Calcular pintura</a>
        </div>
        <a class="btn wa full" style="margin-top:10px" id="pedir" target="_blank" rel="noopener">Pedir este color por WhatsApp</a>`;
      Sim.mount($("#sim"));
      let nombre = "Personalizado";
      const setColor = (hex, n) => {
        Sim.color = hex; nombre = n || (carta.colores.find(c => c.hex.toLowerCase() === hex.toLowerCase()) || {}).nombre || "Personalizado";
        $("#actual").style.background = hex; $("#cname").textContent = nombre; $("#chex").textContent = `${hex.toUpperCase()} · ${carta.nombre}`; $("#picker").value = hex;
        $$("#swatches .sw").forEach(b => b.classList.toggle("on", b.dataset.hex.toLowerCase() === hex.toLowerCase()));
        $("#cotizar").href = "#calculadora?" + (carta.producto ? "p=" + encodeURIComponent(carta.producto) + "&" : "") + "color=" + encodeURIComponent(nombre);
        $("#pedir").href = waLink(D().empresa.whatsapp, `Hola, probé el color ${nombre} (${hex.toUpperCase()}) de ${carta.nombre} en el simulador de la app y quiero cotizarlo.`);
      };
      const elegirCarta = (c, hex) => {
        carta = c; Vistas._carta = c.id;
        $$("#cartas button").forEach(b => { const on = b.dataset.carta === c.id; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
        $("#cartanom").textContent = "Colores " + c.nombre; $("#cartacant").textContent = c.colores.length + " colores"; $("#cartadesc").textContent = c.descripcion || "";
        $("#swatches").innerHTML = c.colores.map(x => `<button class="sw" title="${esc(x.nombre)}" aria-label="${esc(x.nombre)}" style="background:${esc(x.hex)}" data-hex="${esc(x.hex)}" data-n="${esc(x.nombre)}"></button>`).join("");
        $$("#swatches .sw").forEach(b => b.onclick = () => setColor(b.dataset.hex, b.dataset.n));
        const inicial = hex ? c.colores.find(x => x.hex.toLowerCase() === hex.toLowerCase()) : null;
        setColor(inicial ? inicial.hex : (hex || c.colores[0]?.hex || Sim.color), inicial?.nombre);
      };
      $$("#cartas button").forEach(b => b.onclick = () => elegirCarta(cartas.find(c => c.id === b.dataset.carta)));
      elegirCarta(carta, params.c || null);
      $("#picker").oninput = (e) => setColor(e.target.value);
      $("#tol").oninput = (e) => Sim.tolerance = +e.target.value;
      $("#foto").onchange = (e) => e.target.files[0] && Sim.loadFile(e.target.files[0]);
      $("#ejemplo").onclick = () => Sim.loadScene();
      $("#deshacer").onclick = () => Sim.undo();
      $("#antes").onclick = () => { Sim.showOriginal = !Sim.showOriginal; Sim.render(); $("#antes").textContent = Sim.showOriginal ? "👁️ Ver pintado" : "👁️ Antes / Después"; };
      $("#bajar").onclick = () => Sim.download();
      $("#pedir").addEventListener("click", () => Store.track("whatsapp", { origen: "simulador", color: nombre }));
      Sim.onChange = () => { $("#hint").classList.add("hidden"); Store.track("simulador", { color: nombre }); };
    },


    catalogo() {
      const productos = productosCatalogo();
      const categorias = [...new Set(productos.map(p => p.categoria).filter(Boolean))];
      if (!categorias.includes(filtrosProductos.categoria)) filtrosProductos.categoria = "";
      vista.innerHTML = `<section class="fp-catalog" aria-labelledby="fp-catalog-title">
        <header class="fp-catalog-header">
          <div><p class="fp-kicker">Catálogo Floripaint</p><h1 id="fp-catalog-title">Productos</h1>
          <p class="fp-intro">Pinturas y complementos para tu próximo proyecto.</p></div>
          <span class="fp-catalog-mark" aria-hidden="true">${fpIconos.envase}</span>
        </header>
        <div class="fp-catalog-search">${fpIconos.buscar}
          <input id="fp-query" type="search" autocomplete="off" aria-label="Buscar en Productos" placeholder="Busca por nombre o categoría" value="${esc(filtrosProductos.consulta)}">
        </div>
        <div class="fp-catalog-chips" id="fp-categories" role="group" aria-label="Filtrar por categoría">
          ${["", ...categorias].map(c => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === filtrosProductos.categoria}">${esc(c || "Todos")}</button>`).join("")}
        </div>
        <p class="fp-count" id="fp-count" role="status" aria-live="polite"></p>
        <div class="fp-product-grid" id="lista"></div>
      </section>`;
      const lista = $("#lista");
      const campo = $("#fp-query");
      const chips = $$("#fp-categories button");
      const pintar = () => {
        const palabras = norm(filtrosProductos.consulta).trim().split(/\s+/).filter(Boolean);
        const resultados = productos.filter(p => {
          if (filtrosProductos.categoria && filtrosProductos.categoria !== p.categoria) return false;
          const texto = norm([p.nombre, p.categoria, p.descripcion, Store.fotoProducto(p)?.anterior].filter(Boolean).join(" "));
          return palabras.every(palabra => texto.includes(palabra));
        });
        $("#fp-count").textContent = `${resultados.length} ${resultados.length === 1 ? "producto" : "productos"}`;
        lista.innerHTML = resultados.length ? resultados.map(p => `
          <a class="fp-product-card" href="#producto/${esc(p.id)}">
            ${fotoProductoUI(p)}
            <div class="fp-card-info">
              <span class="fp-card-category">${esc(p.categoria)}</span>
              <h2 class="fp-card-name">${esc(p.nombre)}</h2>
              ${p.soloCatalogo ? '<span class="fp-card-meta">Precio: consultar</span>' :
              `<span class="fp-card-meta">Rinde ${fmt(p.rendimiento)} m²/galón</span>
                <div class="fp-card-prices"><span><strong>${money(p.precioGalon)}</strong> Galón</span><span><strong>${money(p.precioCunete)}</strong> Cuñete</span></div>`}
            </div>
            <span class="fp-card-arrow" aria-hidden="true">${fpIconos.flecha}</span>
          </a>`).join("") : `<div class="fp-empty"><h2>No encontramos productos</h2><p>Prueba con otro nombre o quita los filtros.</p><button type="button" id="fp-reset">Quitar filtros</button></div>`;
        validarFotosProductos(lista);
        const reset = $("#fp-reset");
        if (reset) reset.onclick = () => {
          filtrosProductos.categoria = filtrosProductos.consulta = "";
          campo.value = "";
          actualizarChips();
          pintar();
          campo.focus();
        };
      };
      const actualizarChips = () => chips.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === filtrosProductos.categoria)));
      chips.forEach(b => b.onclick = () => {
        filtrosProductos.categoria = b.dataset.cat;
        actualizarChips();
        pintar();
      });
      campo.oninput = () => { filtrosProductos.consulta = campo.value; pintar(); };
      pintar();
    },

    producto(params, id) {
      const p = productosCatalogo().find(x => x.id === id); if (!p) return Vistas.catalogo();
      const f = p.ficha || {};
      const filas = p.soloCatalogo ? [] : [["Acabado", f.acabado], ["Uso", f.uso], ["Base", f.base], ["Rendimiento", `${p.rendimiento} m² por galón por mano`],
        ["Manos recomendadas", p.manosRecomendadas], ["Secado al tacto", f.secadoTacto], ["Repintado", f.secadoRepinte],
        ["Dilución", f.dilucion], ["Aplicación", f.aplicacion], ["Superficies", f.superficies], ["Lavabilidad", f.lavabilidad]].filter(r => r[1]);
      vista.innerHTML = `<section class="fp-catalog fp-detail" aria-labelledby="fp-detail-title">
        <a href="#catalogo" class="fp-back">${fpIconos.volver} Productos</a>
        <article class="fp-detail-feature">
          ${fotoProductoUI(p, true)}
          <div class="fp-detail-info">
            <span class="fp-kicker">${esc(p.categoria)}</span>
            <h1 id="fp-detail-title">${esc(p.nombre)}</h1>
            ${p.soloCatalogo ?
              `<p class="fp-intro">Consulta el precio, la disponibilidad y los datos técnicos en tu sede.</p>
              <a href="#sedes" class="btn fp-primary">Consultar en sedes ${fpIconos.flecha}</a>` :
              `<p class="fp-intro">${esc(p.descripcion)}</p>
              <div class="fp-detail-prices">
                <div><span>Galón</span><strong>${money(p.precioGalon)}</strong></div>
                <div><span>Cuñete (${esc(D().galonesPorCunete)} gal)</span><strong>${money(p.precioCunete)}</strong></div>
              </div>
              <div class="fp-detail-actions">
                <a class="btn fp-secondary" href="#calculadora?p=${esc(p.id)}">Calcular pintura</a>
                <a class="btn fp-primary" data-wa target="_blank" rel="noopener" href="${waLink(D().empresa.whatsapp, "Hola, quiero cotizar " + p.nombre)}">Cotizar ${fpIconos.flecha}</a>
              </div>`}
          </div>
        </article>
        ${p.soloCatalogo ? "" : `<div class="fp-detail-sections">
          <section class="fp-detail-panel"><h2>Ficha técnica</h2><table class="h">${filas.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>
            ${f.pdf ? `<a class="btn fp-secondary" href="${esc(f.pdf)}" target="_blank" rel="noopener">Descargar ficha técnica (PDF)</a>` : ""}</section>
          <section class="fp-detail-panel"><h2>Disponibilidad por sede</h2><div id="stock" class="list"></div>
            <p class="fp-intro">${D().empresa.inventarioApiUrl ? "Inventario en tiempo real." : "Disponibilidad referencial. Confírmala por WhatsApp."}</p></section>
        </div>`}
      </section>`;
      validarFotosProductos(vista);
      if (p.soloCatalogo) return;
      const panelStock = $("#stock");
      const pintarStock = (stock) => {
        panelStock.innerHTML = D().sedes.map(s => { const st = stockLabel[stock[s.id]] || ["Consultar", ""];
          return `<div><span style="flex:1">${esc(s.nombre)}</span><span class="pill ${st[1]}">${st[0]}</span></div>`; }).join("");
      };
      pintarStock(p.stock || {});
      cargarInventario(p).then(s => { if (s && panelStock.isConnected) pintarStock(s); });
    },

    calculadora(params) {
      const prods = D().productos; const gpc = D().galonesPorCunete;
      vista.innerHTML = `
        <h2>🧮 Calculadora de pintura</h2>
        <div class="card">
          <label for="prod">Producto</label>
          <select id="prod">${prods.map(p => `<option value="${esc(p.id)}" ${params.p === p.id ? "selected" : ""}>${esc(p.nombre)} (${p.rendimiento} m²/gal)</option>`).join("")}</select>
          ${params.color ? `<p class="muted">Color elegido: <b>${esc(params.color)}</b></p>` : ""}
          <div class="tabs" style="margin-top:12px" id="modo"><button class="on" data-m="area">Ya sé los m²</button><button data-m="paredes">Medir paredes</button></div>
          <div id="m-area"><label for="m2">Metros cuadrados a pintar</label><input id="m2" type="number" inputmode="decimal" min="0" placeholder="Ej: 60"></div>
          <div id="m-paredes" class="hidden">
            <div id="paredes"></div>
            <button class="btn sec sm" id="addpared">+ Agregar pared</button>
            <label for="desc">Descontar puertas y ventanas (m²)</label><input id="desc" type="number" inputmode="decimal" value="0" min="0">
          </div>
          <label for="manos">Número de manos</label><input id="manos" type="number" min="1" max="5">
        </div>
        <div class="resultado" id="res"></div>
        <a class="btn wa full" style="margin-top:12px" id="pedir" target="_blank" rel="noopener">Pedir esta cantidad por WhatsApp</a>
        <p class="muted">El rendimiento real varía según la porosidad y el estado de la superficie. Recomendamos aplicar fondo sellador en superficies nuevas.</p>`;
      const paredes = [{ a: 4, h: 2.6 }];
      let modo = "area";
      const pintarParedes = () => {
        $("#paredes").innerHTML = paredes.map((w, i) => `<div class="wallrow"><div><label>Ancho (m)</label><input data-i="${i}" data-k="a" type="number" inputmode="decimal" value="${w.a}"></div>
          <div><label>Alto (m)</label><input data-i="${i}" data-k="h" type="number" inputmode="decimal" value="${w.h}"></div>
          <button class="btn sec sm" data-del="${i}" aria-label="Quitar pared">✕</button></div>`).join("");
        $$("#paredes input").forEach(inp => inp.oninput = () => { paredes[inp.dataset.i][inp.dataset.k] = +inp.value || 0; calc(); });
        $$("#paredes [data-del]").forEach(b => b.onclick = () => { paredes.splice(+b.dataset.del, 1); pintarParedes(); calc(); });
      };
      const calc = () => {
        const p = prods.find(x => x.id === $("#prod").value);
        if (!$("#manos").value || calc.last !== p.id) { $("#manos").value = p.manosRecomendadas; calc.last = p.id; }
        const manos = Math.max(1, +$("#manos").value || 1);
        let m2 = modo === "area" ? (+$("#m2").value || 0) : Math.max(0, paredes.reduce((s, w) => s + w.a * w.h, 0) - (+$("#desc").value || 0));
        const gal = (m2 * manos) / p.rendimiento;
        const galCompra = Math.ceil(gal * 4) / 4;                      // redondeo a cuartos
        const cun = Math.floor(Math.ceil(gal) / gpc); const galSueltos = Math.ceil(gal) - cun * gpc;
        const costoMix = cun * p.precioCunete + galSueltos * p.precioGalon;
        const costoGal = Math.ceil(gal) * p.precioGalon;
        const mejor = galSueltos * p.precioGalon > p.precioCunete ? { c: cun + 1, g: 0 } : { c: cun, g: galSueltos };
        const costo = Math.min(costoMix, (cun + 1) * p.precioCunete);
        const txt = [mejor.c ? `${mejor.c} cuñete${mejor.c > 1 ? "s" : ""}` : "", mejor.g ? `${mejor.g} galón${mejor.g > 1 ? "es" : ""}` : ""].filter(Boolean).join(" + ") || "—";
        $("#res").innerHTML = m2 > 0 ? `
          <div class="muted">${fmt(m2)} m² × ${manos} mano${manos > 1 ? "s" : ""} ÷ ${p.rendimiento} m²/gal</div>
          <div class="big">${fmt(gal, 2)} galones</div>
          <div>Te recomendamos llevar: <b>${txt}</b></div>
          <div class="muted">Costo aproximado: <b>${money(costo)}</b>${costoGal > costo ? ` (ahorras ${money(costoGal - costo)} frente a comprar sólo galones)` : ""}</div>`
          : `<div class="muted">Escribe los metros para ver el resultado.</div>`;
        $("#pedir").href = waLink(D().empresa.whatsapp, `Hola, calculé en la app: ${fmt(m2)} m² con ${p.nombre}${params.color ? " color " + params.color : ""}, ${manos} manos. Necesito ${txt}.`);
        if (m2 > 0) { clearTimeout(calc.t); calc.t = setTimeout(() => Store.track("calculo", { producto: p.id, m2 }), 1500); }
      };
      $$("#modo button").forEach(b => b.onclick = () => { modo = b.dataset.m; $$("#modo button").forEach(x => x.classList.toggle("on", x === b));
        $("#m-area").classList.toggle("hidden", modo !== "area"); $("#m-paredes").classList.toggle("hidden", modo !== "paredes"); calc(); });
      $("#addpared").onclick = () => { paredes.push({ a: 3, h: 2.6 }); pintarParedes(); calc(); };
      ["#prod", "#m2", "#manos", "#desc"].forEach(s => $(s).addEventListener("input", calc));
      $("#pedir").addEventListener("click", () => Store.track("whatsapp", { origen: "calculadora" }));
      pintarParedes(); calc();
    },

    sedes() {
      vista.innerHTML = `<h2>📍 Nuestras sedes</h2><div id="mapa"></div>
        <button class="btn sec full" id="cerca" style="margin-bottom:12px">🧭 Buscar la sede más cercana a mí</button>
        <div id="lista">${D().sedes.map(s => tarjetaSede(s)).join("")}</div>`;
      conLeaflet(() => {
        const m = L.map("mapa"); mapas.push(m);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(m);
        const pts = D().sedes.map(s => { L.marker([s.lat, s.lng]).addTo(m).bindPopup(`<b>${esc(s.nombre)}</b><br>${esc(s.direccion)}<br><a href="#sede/${esc(s.id)}">Ver sede</a>`); return [s.lat, s.lng]; });
        if (pts.length) m.fitBounds(pts, { padding: [30, 30], maxZoom: 14 });
      });
      $("#cerca").onclick = () => {
        if (!navigator.geolocation) return toast("Tu teléfono no permite ubicación");
        navigator.geolocation.getCurrentPosition(pos => {
          const { latitude: la, longitude: lo } = pos.coords;
          const dist = (s) => Math.hypot(s.lat - la, (s.lng - lo) * Math.cos(la * Math.PI / 180)) * 111;
          const orden = [...D().sedes].sort((a, b) => dist(a) - dist(b));
          $("#lista").innerHTML = orden.map(s => tarjetaSede(s, dist(s))).join("");
          if (mapas[0]) mapas[0].setView([orden[0].lat, orden[0].lng], 13);
        }, () => toast("No pudimos obtener tu ubicación"));
      };
    },

    sede(params, id) {
      const s = D().sedes.find(x => x.id === id); if (!s) return Vistas.sedes();
      const dir = `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
      vista.innerHTML = `<a href="#sedes" class="muted">‹ Sedes</a>
        <div class="card"><h2>${esc(s.nombre)}</h2>
          <div><span class="stars">${stars(s.rating || 0)}</span> <b>${s.rating || "–"}</b> <span class="muted">(${s.resenas.length} reseñas)</span></div>
          <p>${esc(s.descripcion)}</p><p class="muted">📍 ${esc(s.direccion)}, ${esc(s.ciudad)}<br>📞 ${esc(s.telefono)}</p>
          <div class="two"><a class="btn" href="${dir}" target="_blank" rel="noopener">🧭 Cómo llegar</a>
          <a class="btn wa" data-wa target="_blank" rel="noopener" href="${waLink(s.whatsapp || D().empresa.whatsapp, "Hola " + s.nombre + ", quisiera información.")}">WhatsApp</a></div>
          ${s.googleBusinessUrl ? `<a class="btn sec full" style="margin-top:10px" href="${esc(s.googleBusinessUrl)}" target="_blank" rel="noopener">Ver perfil en Google</a>` : ""}
        </div>
        <div class="minimap" id="mm"></div>
        <div class="card"><h3>🕒 Horario</h3><table class="h">${s.horario.map(h => `<tr><td>${esc(h.dia)}</td><td>${esc(h.horas)}</td></tr>`).join("")}</table></div>
        ${s.fotos.length ? `<div class="card"><h3>📷 Fotos</h3><div class="fotos">${s.fotos.map(f => `<img src="${esc(f)}" alt="Foto de ${esc(s.nombre)}" loading="lazy">`).join("")}</div></div>` : ""}
        <div class="card"><h3>⭐ Reseñas</h3><div id="resenas">${s.resenas.map(r => `<div style="margin-bottom:10px"><b>${esc(r.autor)}</b> <span class="stars">${stars(r.estrellas)}</span><div>${esc(r.texto)}</div></div>`).join("") || `<p class="muted">Aún no hay reseñas.</p>`}</div>
          ${s.googleBusinessUrl ? `<a class="btn sec full" href="${esc(s.googleBusinessUrl)}" target="_blank" rel="noopener">Escribir una reseña en Google</a>` : ""}</div>`;
      conLeaflet(() => { const m = L.map("mm").setView([s.lat, s.lng], 15); mapas.push(m);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(m); L.marker([s.lat, s.lng]).addTo(m); });
      resenasGoogle(s);
    },

    mayoristas() {
      const may = D().mayoristas; const acceso = sessionStorage.getItem("flori-mayor") === may.codigoAcceso;
      vista.innerHTML = `<h2>🏗️ Canal Mayorista</h2>
        <p class="muted">Exclusivo para ferreterías, distribuidores y contratistas. Tus pedidos van a un equipo y un WhatsApp distintos al de clientes al detal.</p>
        ${acceso ? "" : `<div class="card"><h3>¿Ya eres cliente mayorista?</h3><label for="cod">Código de acceso</label><div class="row"><input id="cod" style="flex:1" placeholder="Código que te dio Floripaint"><button class="btn" id="entrar">Entrar</button></div>
          <p class="muted">¿No tienes código? Llena la solicitud de abajo y te contactamos.</p></div>`}
        <form class="card" id="fm">
          <h3>${acceso ? "Nuevo pedido al mayor" : "Solicitud / pedido mayorista"}</h3>
          <label>Tipo de cliente</label><select name="tipo" required><option>Ferretería</option><option>Contratista</option><option>Distribuidor</option><option>Constructora</option></select>
          <label>Empresa o nombre</label><input name="empresa" required>
          <div class="two"><div><label>RIF / Documento</label><input name="rif" required></div><div><label>Ciudad</label><input name="ciudad" required></div></div>
          <div class="two"><div><label>Persona de contacto</label><input name="contacto" required></div><div><label>Teléfono</label><input name="telefono" type="tel" required></div></div>
          <h3 style="margin-top:16px">Lista de productos ${acceso ? "(precios al mayor)" : ""}</h3>
          <table class="h">${D().productos.map(p => `<tr><td>${esc(p.nombre)}${acceso ? `<br><small class="muted">Gal ${money(p.precioMayorGalon)} · Cuñ ${money(p.precioMayorCunete)}</small>` : ""}</td>
            <td style="width:150px"><div class="two"><input type="number" min="0" placeholder="Cuñ" data-p="${esc(p.id)}" data-t="c" aria-label="Cuñetes"><input type="number" min="0" placeholder="Gal" data-p="${esc(p.id)}" data-t="g" aria-label="Galones"></div></td></tr>`).join("")}</table>
          ${acceso ? `<div class="resultado" style="margin-top:10px" id="tot"></div>` : ""}
          <label>Notas (colores, fechas de entrega…)</label><textarea name="notas"></textarea>
          <button class="btn full" style="margin-top:12px">Enviar pedido al equipo mayorista</button>
          <p class="muted">${esc(may.nota)} Pedido mínimo: ${money(may.pedidoMinimoUSD)}.</p>
        </form>`;
      if (!acceso) $("#entrar").onclick = () => { if ($("#cod").value.trim() === may.codigoAcceso) { sessionStorage.setItem("flori-mayor", may.codigoAcceso); Vistas.mayoristas(); } else toast("Código incorrecto"); };
      const items = () => D().productos.map(p => ({ p, c: +($(`[data-p="${p.id}"][data-t=c]`).value || 0), g: +($(`[data-p="${p.id}"][data-t=g]`).value || 0) })).filter(x => x.c || x.g);
      const total = () => items().reduce((s, x) => s + x.c * x.p.precioMayorCunete + x.g * x.p.precioMayorGalon, 0);
      if (acceso) { const t = () => $("#tot").innerHTML = `Total estimado al mayor: <b>${money(total())}</b>`; $$("[data-p]").forEach(i => i.oninput = t); t(); }
      $("#fm").onsubmit = async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const it = items();
        if (!it.length) return toast("Agrega al menos un producto");
        const ped = { id: Store.uid(), at: Date.now(), ...f, items: it.map(x => ({ id: x.p.id, nombre: x.p.nombre, cunetes: x.c, galones: x.g })), total: acceso ? total() : null, estado: "nuevo", mayorista: acceso };
        try { await Datos.enviarPedido(ped); } catch (err) { return toast("No se pudo registrar el pedido: " + err.message); }
        Store.track("pedido_mayorista", { value: ped.total || 0, currency: "USD" });
        const txt = `PEDIDO MAYORISTA\n${f.tipo}: ${f.empresa} (RIF ${f.rif})\n${f.ciudad} · ${f.contacto} · ${f.telefono}\n\n` +
          it.map(x => `• ${x.p.nombre}: ${x.c} cuñ + ${x.g} gal`).join("\n") + (acceso ? `\n\nTotal estimado: ${money(total())}` : "") + (f.notas ? `\n\nNotas: ${f.notas}` : "");
        vista.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:3rem">✅</div><h2>¡Pedido registrado!</h2>
          <p>Envíalo ahora al equipo mayorista para confirmarlo:</p>
          <a class="btn wa full" target="_blank" rel="noopener" href="${waLink(D().empresa.whatsappMayoristas, txt)}">Enviar por WhatsApp Mayoristas</a>
          <a class="btn sec full" style="margin-top:8px" href="mailto:${esc(D().empresa.emailMayoristas)}?subject=${encodeURIComponent("Pedido mayorista " + f.empresa)}&body=${encodeURIComponent(txt)}">Enviar por correo</a></div>`;
      };
    },

    async perfil() {
      const ruta = location.hash;
      let u;
      try { u = await Datos.me(); } catch {
        if (location.hash !== ruta) return;
        vista.innerHTML = '<div class="card"><h2>👤 Mi perfil</h2><p role="alert">No pudimos cargar tu perfil. No necesitas crear otra cuenta.</p><button class="btn" id="reintentarperfil">Reintentar</button></div>';
        $("#reintentarperfil").onclick = () => Vistas.perfil();
        return;
      }
      if (location.hash !== ruta) return;
      const cloud = Datos.cloud;
      if (!u) {
        const locales = await Datos.localUsers();
        if (location.hash !== ruta) return;
        const errAuth = Datos.tomarErrorAuth();
        vista.innerHTML = `<h2>👤 Mi perfil</h2>
          <div class="card"><p>Crea tu perfil para subir de nivel con tus compras, guardar colores y chatear con vendedores.</p>
          <div class="list">${D().niveles.map(n => `<div><span style="font-size:1.6rem">${n.icono}</span><span style="flex:1"><b>${esc(n.nombre)}</b> <small class="muted">desde ${money(n.minimo)}</small><br><small>${esc(n.beneficio)}</small></span></div>`).join("")}</div></div>
          ${errAuth ? `<div class="card" role="alert">${esc(errAuth)}</div>` : ""}
          ${cloud ? `<div class="card"><h3>Entra o crea tu cuenta</h3>
            <button class="btn oauth full" data-oauth="google">${ICONO_GOOGLE} Continuar con Google</button>
            <p class="muted" style="text-align:center;margin:8px 0 12px">Elige la misma cuenta de Google u otra.</p>
            ${(D().empresa.loginOutlook ?? window.FLORI_DEFAULT.empresa.loginOutlook) ? `<button class="btn oauth full" data-oauth="azure">${ICONO_MS} Continuar con Outlook</button>` : ""}
            <p class="muted" style="text-align:center;margin:10px 0 0">o con tu correo y contraseña</p></div>
          <form class="card" id="ini"><h3>Ya tengo cuenta</h3>
            <label>Correo</label><input name="email" type="email" required autocomplete="email">
            <label>Contraseña</label><input name="password" type="password" required autocomplete="current-password">
            <button class="btn full" style="margin-top:12px">Entrar</button></form>` : ""}
          <form class="card" id="reg"><h3>Crear cuenta</h3>
            <label>Correo ${cloud ? "" : "(opcional)"}</label><input name="email" type="email" ${cloud ? "required" : ""} autocomplete="email">
            ${cloud ? `<label>Contraseña (mínimo 6 caracteres)</label><input name="password" type="password" minlength="6" required autocomplete="new-password">` : ""}
            <p class="muted">Te enviaremos un código de 6 dígitos a tu correo para confirmarlo.</p>
            <button class="btn full">Crear mi cuenta</button>
            <p class="muted" style="text-align:center;margin:10px 0 0"><small>Al crear tu cuenta aceptas la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>.</small></p></form>
          ${locales.length ? `<div class="card"><h3>Entrar con un perfil de este teléfono</h3><div class="list">${locales.map(x => `<a href="#" data-login="${esc(x.id)}"><span class="avatar">${esc((x.nombre || x.email || "?")[0])}</span><span>${esc(x.nombre || x.email || "Perfil")}${userBadge(x)}</span></a>`).join("")}</div></div>` : ""}`;
        $("#reg").onsubmit = async (e) => {
          e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const btn = e.submitter; if (btn) btn.disabled = true;
          try { const r = await Datos.signUp(f);
            if (r.confirmar) return pantallaCodigo(r.email, r.demo);
            Vistas.perfil();
          } catch (err) { toast(err.message || "No se pudo crear la cuenta"); if (btn) btn.disabled = false; }
        };
        const ini = $("#ini"); if (ini) ini.onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
          try { await Datos.signIn(f.email, f.password); if (window.FLORI_MODO === "editor") location.hash = "#admin"; else Vistas.perfil(); }
          catch (err) {
            if (err.sinConfirmar) { try { await Datos.reenviarCodigo(f.email); toast("Te enviamos un código nuevo"); } catch (e2) { toast(e2.message); } return pantallaCodigo(f.email); }
            toast(err.message); } };
        $$("[data-oauth]").forEach(b => b.onclick = async () => { b.disabled = true;
          try { await Datos.signInOAuth(b.dataset.oauth); } catch (err) { toast(err.message); b.disabled = false; } });
        $$("[data-login]").forEach(a => a.onclick = async (e) => { e.preventDefault(); await Datos.useLocal(a.dataset.login); Vistas.perfil(); });
        return;
      }
      if (!u.usuario && u.rol !== "oficial") return pantallaUsuario(u);
      const esOficial = u.rol === "oficial" || u.rol === "admin";
      const nv = Store.nivelDe(u); const prog = nv.siguiente ? Math.min(100, (nv.total - nv.actual.minimo) / (nv.siguiente.minimo - nv.actual.minimo) * 100) : 100;
      const v = u.vendedor;
      vista.innerHTML = `<div class="card row"><span class="avatar">${esc(u.nombre[0])}</span><div style="flex:1"><b>${esc(u.nombre)}</b>${userBadge(u)}${u.usuario && u.usuario !== u.nombre ? ` <small class="muted">@${esc(u.usuario)}</small>` : ""}<div class="muted">${esc(u.telefono || u.email || "")}</div></div><button class="btn sec sm" id="salir">Cerrar sesión</button></div>
        ${esOficial ? `<div class="card">Estás usando una cuenta del <b>equipo ${esc(D().empresa.nombre)}</b>. Responde a tus clientes en 💬 Mensajes y administra todo en ⚙️.</div>` : `
        <div class="card"><div class="nivel"><span class="ic">${nv.actual.icono}</span><div style="flex:1"><div class="muted">Tu nivel</div><h2 style="margin:0">${esc(nv.actual.nombre)}</h2></div><div style="text-align:right"><div class="muted">Compras</div><b>${money(nv.total)}</b></div></div>
          <div class="bar"><i style="width:${prog}%"></i></div>
          <div class="muted">${nv.siguiente ? `Te faltan ${money(nv.siguiente.minimo - nv.total)} para ${nv.siguiente.icono} ${esc(nv.siguiente.nombre)}` : "¡Alcanzaste el nivel máximo!"}</div>
          <p><b>Tu beneficio:</b> ${esc(nv.actual.beneficio)}</p></div>
        <div class="card"><h3>🧾 Mis compras</h3>
          <div class="list">${(u.compras || []).map(c => `<div><span style="flex:1">${new Date(c.at).toLocaleDateString("es")} · Factura ${esc(c.factura)}</span><b>${money(c.monto)}</b> <span class="pill ${c.ok ? "ok" : "pocas"}">${c.ok ? "Validada" : "En revisión"}</span></div>`).join("") || `<p class="muted">Aún no registras compras.</p>`}</div>
          <form id="fc" class="two" style="margin-top:10px"><input name="factura" placeholder="N.º de factura" required><input name="monto" type="number" step="0.01" min="0.01" placeholder="Monto $" required><button class="btn sec" style="grid-column:span 2">Registrar compra para subir de nivel</button></form>
          <p class="muted">Floripaint valida cada factura antes de sumarla a tu nivel.</p></div>`}
        ${esOficial ? "" : `<div class="card"><h3>🪪 Vender productos Floripaint</h3>
          ${!v ? `<p>¿Revendes nuestros productos? Obtén un perfil de <b>vendedor verificado</b> <span class="badge-v">✓</span> para que los clientes confíen en ti.</p><button class="btn full" id="servend">Solicitar verificación</button>`
          : v.estado === "verificado" ? `<p>✅ Eres <b>vendedor verificado</b>. Apareces en el directorio de vendedores.</p>`
          : v.estado === "rechazado" ? `<p>❌ Tu solicitud fue rechazada: ${esc(v.motivo || "documentos ilegibles")}.</p><button class="btn full" id="servend">Enviar de nuevo</button>`
          : `<p>⏳ Tu solicitud está <b>en revisión</b>. Te avisaremos al ser aprobada.</p>`}</div>`}`;
      prepararCierreSesion();
      const fc = $("#fc"); if (fc) fc.onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
        try { await Datos.addCompra(f.factura, f.monto); toast("Compra enviada a revisión"); Vistas.perfil(); } catch (err) { toast(err.message); } };
      const sv = $("#servend"); if (sv) sv.onclick = () => formVendedor();
    },

    async vendedores() {
      const vs = await Datos.vendedoresVerificados();
      vista.innerHTML = `<h2>🪪 Vendedores verificados</h2>
        <p class="muted">Estos vendedores presentaron su documento de identidad y fueron aprobados por Floripaint. Fíjate en la insignia <span class="badge-v">✓</span>.</p>
        <div class="card list">${vs.map(u => `<a href="#" data-chat="${esc(u.id)}" data-n="${esc(u.vendedor.negocio || u.nombre)}"><span class="avatar">${esc(u.nombre[0])}</span><span style="flex:1"><b>${esc(u.vendedor.negocio || u.nombre)}</b>${userBadge(u)}<br><small class="muted">${esc(u.nombre)} · ${esc(u.vendedor.ciudad || "")}</small></span><span>💬</span></a>`).join("") || `<p class="muted">Todavía no hay vendedores verificados.</p>`}</div>
        <a class="btn full" href="#perfil">Quiero ser vendedor verificado</a>`;
      $$("[data-chat]").forEach(a => a.onclick = (e) => { e.preventDefault(); abrirChatCon(a.dataset.chat, a.dataset.n); });
    },

    async mensajes() {
      const u = await Datos.me().catch(() => null);
      if (!u) { vista.innerHTML = `<h2>✉️ Mensajes</h2><div class="card"><p>Crea tu perfil o entra a tu cuenta para chatear con Floripaint y con vendedores verificados.</p><a class="btn full" href="#perfil">Ir a mi perfil</a></div>`; return; }
      const [convs, vends] = await Promise.all([Datos.conversaciones(), Datos.vendedoresVerificados()]);
      const contactos = [{ id: Datos.OFICIAL, nombre: D().empresa.nombre, rol: "oficial" }, ...vends.filter(x => x.id !== u.id)];
      const esEquipo = u.rol === "admin" || u.rol === "oficial";
      vista.innerHTML = `<h2>✉️ Mensajes</h2>
        <div class="card list">${convs.map(c => `<a href="#chat/${esc(c.id)}"><span class="avatar">${esc(c.nombre[0])}</span><span style="flex:1"><b>${esc(c.nombre)}</b>${c.oficial ? ` <span class="badge-of">OFICIAL</span>` : ""}<br><small class="muted">${c.ultimo ? esc(c.ultimo.slice(0, 60)) : "Sin mensajes"}</small></span></a>`).join("") || `<p class="muted">No tienes conversaciones.</p>`}</div>
        ${esEquipo ? "" : `<h3>Nuevo mensaje</h3><div class="card list">${contactos.map(x => `<a href="#" data-chat="${esc(x.id)}" data-n="${esc(x.vendedor?.negocio || x.nombre)}"><span class="avatar">${esc(x.nombre[0])}</span><span>${esc(x.vendedor?.negocio || x.nombre)}${userBadge(x)}</span></a>`).join("")}</div>`}`;
      $$("[data-chat]").forEach(a => a.onclick = (e) => { e.preventDefault(); abrirChatCon(a.dataset.chat, a.dataset.n); });
    },

    async chat(params, id) {
      const u = await Datos.me().catch(() => null); const c = u && await Datos.mensajes(id);
      if (!u || !c) return Vistas.mensajes();
      vista.innerHTML = `<a href="#mensajes" class="muted">‹ Mensajes</a>
        <div class="card row"><span class="avatar">${esc(c.nombre[0])}</span><b>${esc(c.nombre)}</b>${c.oficial ? ` <span class="badge-of">OFICIAL</span>` : ""}</div>
        <div class="chat card" id="chat"></div>
        <form class="sendbar" id="sf"><input id="txt" placeholder="Escribe un mensaje…" autocomplete="off" maxlength="4000"><button class="btn">➤</button></form>
        <p class="muted">Nunca compartas claves ni pagues a perfiles sin la insignia ✓ u OFICIAL.</p>`;
      const pintar = async (datos) => { const cc = datos || await Datos.mensajes(id); const box = $("#chat"); if (!box || !cc) return;
        box.innerHTML = cc.mensajes.map(m => `<div class="msg ${m.mine ? "yo" : ""}">${esc(m.text)}<small>${new Date(m.at).toLocaleString("es", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" })}</small></div>`).join("") || `<p class="muted">Escribe el primer mensaje.</p>`;
        box.scrollTop = 1e9; };
      pintar(c);
      $("#sf").onsubmit = async (e) => { e.preventDefault(); const t = $("#txt").value.trim(); if (!t) return; $("#txt").value = "";
        try { await Datos.enviar(id, t); pintar(); } catch (err) { toast(err.message); } };
      if (Vistas._stop) Vistas._stop();
      Vistas._stop = Datos.escuchar(id, () => { if (location.hash === "#chat/" + id) pintar(); });
    },

    admin(params) { Admin.render(params); }
  };

  /* ---------------- Ayudantes de vistas ---------------- */
  function tarjetaSede(s, km) {
    return `<a class="card" href="#sede/${esc(s.id)}" style="display:block;text-decoration:none;color:inherit">
      <div class="row"><b style="flex:1">${esc(s.nombre)}</b>${km != null ? `<span class="pill">${fmt(km)} km</span>` : ""}</div>
      <div class="muted">${esc(s.direccion)}, ${esc(s.ciudad)}</div>
      <div><span class="stars">${stars(s.rating || 0)}</span> <small>${s.rating || ""}</small> · <small>${esc(s.horario[0] ? s.horario[0].dia + " " + s.horario[0].horas : "")}</small></div></a>`;
  }
  function conLeaflet(fn) { if (window.L) return setTimeout(fn, 0); let n = 0; const t = setInterval(() => { if (window.L || ++n > 50) { clearInterval(t); window.L ? fn() : toast("No se pudo cargar el mapa"); } }, 100); }

  async function cargarInventario(p) {
    const url = D().empresa.inventarioApiUrl; if (!url) return null;
    try { const r = await fetch(url + (url.includes("?") ? "&" : "?") + "producto=" + encodeURIComponent(p.id)); if (r.ok) return await r.json(); } catch (e) {}
    return null;
  }
  async function resenasGoogle(s) {
    const key = D().empresa.googleMapsApiKey; if (!key || !s.googlePlaceId) return;
    try {
      const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(s.googlePlaceId)}?languageCode=es`, { headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews" } });
      const j = await r.json(); if (!j.reviews || !$("#resenas")) return;
      $("#resenas").innerHTML = `<p class="muted">Desde Google · ${j.rating} ★ (${j.userRatingCount} reseñas)</p>` + j.reviews.map(rv => `<div style="margin-bottom:10px"><b>${esc(rv.authorAttribution?.displayName)}</b> <span class="stars">${stars(rv.rating)}</span><div>${esc(rv.text?.text || "")}</div></div>`).join("");
    } catch (e) {}
  }

  async function abrirChatCon(id, nombre) {
    const u = await Datos.me().catch(() => null); if (!u) { toast("Primero crea tu perfil o entra a tu cuenta"); location.hash = "#perfil"; return; }
    if (!id || id === u.id) return;
    try { location.hash = "#chat/" + await Datos.abrirConversacion(id, nombre); } catch (err) { toast(err.message); }
  }


  /* =================================================================== */
  /* Registro: código de 6 dígitos y nombre de usuario                   */
  const ICONO_GOOGLE = `<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
  const ICONO_MS = `<svg width="20" height="20" viewBox="0 0 23 23" aria-hidden="true"><path fill="#F25022" d="M1 1h10v10H1z"/><path fill="#7FBA00" d="M12 1h10v10H12z"/><path fill="#00A4EF" d="M1 12h10v10H1z"/><path fill="#FFB900" d="M12 12h10v10H12z"/></svg>`;

  function pantallaCodigo(email, demo) {
    const N = 6;
    vista.innerHTML = `<div class="card" style="text-align:center"><div style="font-size:3rem">📧</div><h2>Revisa tu correo</h2>
      <p>Escribe el código de ${N} dígitos que enviamos a<br><b>${esc(email || "tu correo")}</b></p>
      <div class="otp" id="otp">${Array.from({ length: N }, (_, i) => `<input inputmode="numeric" pattern="[0-9]*" maxlength="${N}" aria-label="Dígito ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'}>`).join("")}</div>
      <p class="muted" id="otpmsg" role="status">Puedes pegar el código y se comprobará solo. Si ya tienes una cuenta, vuelve a Perfil e inicia sesión.</p>
      <button class="btn sec full" id="pegar" type="button">📋 Pegar código</button>
      <button class="btn sec full" id="reenviar" type="button" style="margin-top:8px">Reenviar código</button>
      <a href="#perfil" class="muted" id="otrocorreo" style="display:block;margin-top:12px">Usar otro correo</a></div>`;
    if (demo) toast(`Modo demo (sin servidor): tu código es ${demo}`);
    const cajas = $$("#otp input"); const msg = $("#otpmsg"); let ocupado = false;
    const llenar = (digitos, desde = 0) => {
      digitos.split("").slice(0, N - desde).forEach((d, i) => { cajas[desde + i].value = d; });
      const sig = cajas.find(c => !c.value); (sig || cajas[N - 1]).focus(); comprobar();
    };
    const comprobar = async () => {
      const codigo = cajas.map(c => c.value).join("");
      if (codigo.length !== N || ocupado) return;
      ocupado = true; msg.textContent = "Comprobando…"; cajas.forEach(c => c.disabled = true);
      try {
        await Datos.verificarCodigo(email, codigo);
        clearInterval(reloj);
        if (msg.isConnected) { toast("✅ Correo confirmado"); Vistas.perfil(); }
      } catch (err) {
        ocupado = false;
        if (!msg.isConnected) return;
        msg.textContent = err.message; cajas.forEach(c => { c.disabled = false; c.value = ""; });
        $("#otp").classList.remove("mal"); void $("#otp").offsetWidth; $("#otp").classList.add("mal"); cajas[0].focus();
      }
    };
    cajas.forEach((c, i) => {
      c.addEventListener("input", () => {
        const d = c.value.replace(/\D/g, "");
        $("#otp").classList.remove("mal");
        if (d.length > 1) { c.value = ""; return llenar(d, d.length >= N ? 0 : i); } // autocompletado del teclado o pegado
        c.value = d; if (d && i < N - 1) cajas[i + 1].focus(); comprobar();
      });
      c.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !c.value && i > 0) { cajas[i - 1].value = ""; cajas[i - 1].focus(); e.preventDefault(); }
        if (e.key === "ArrowLeft" && i > 0) cajas[i - 1].focus();
        if (e.key === "ArrowRight" && i < N - 1) cajas[i + 1].focus();
      });
      c.addEventListener("paste", (e) => {
        const d = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "");
        e.preventDefault(); if (d) llenar(d, d.length >= N ? 0 : i);
      });
      c.addEventListener("focus", () => c.select());
    });
    $("#pegar").onclick = async () => {
      try { const d = (await navigator.clipboard.readText()).replace(/\D/g, ""); if (d.length < N) return toast("No hay un código copiado"); llenar(d.slice(0, N)); }
      catch { toast("Mantén presionada la primera casilla y elige Pegar"); cajas[0].focus(); }
    };
    let espera = 0, reloj;
    const rb = $("#reenviar");
    const contar = () => {
      clearInterval(reloj);
      const final = Date.now() + 60000;
      const tick = () => {
        if (!rb.isConnected) return clearInterval(reloj);
        espera = Math.max(0, Math.ceil((final - Date.now()) / 1000));
        rb.disabled = espera > 0;
        rb.textContent = espera > 0 ? "Reenviar código (" + espera + " s)" : "Reenviar código";
        if (!espera) clearInterval(reloj);
      };
      reloj = setInterval(tick, 1000); tick();
    };
    contar();
    rb.onclick = async () => {
      rb.disabled = true;
      try {
        const r = await Datos.reenviarCodigo(email);
        if (!rb.isConnected) return;
        if (r && r.demo) toast("Modo demo: tu código nuevo es " + r.demo);
        else msg.textContent = "Si el correo aún necesita confirmación, recibirás un código nuevo.";
        contar();
      } catch (err) { if (rb.isConnected) { msg.textContent = err.message; rb.disabled = false; } }
    };
    $("#otrocorreo").onclick = (e) => { e.preventDefault(); clearInterval(reloj); Vistas.perfil(); };
    cajas[0].focus();
  }

  function prepararCierreSesion() {
    const boton = $("#salir");
    boton.onclick = async () => {
      if (boton.disabled) return;
      boton.disabled = true;
      try { await Datos.signOut(); if (boton.isConnected) await Vistas.perfil(); }
      catch { toast("No pudimos cerrar tu sesión. Inténtalo de nuevo."); }
      finally { boton.disabled = false; }
    };
  }

  function pantallaUsuario(u) {
    const sugerido = String(u.nombre || (u.email || "").split("@")[0] || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._]/g, "").slice(0, 20);
    vista.innerHTML = `<form class="card" id="fu"><div style="text-align:center;font-size:3rem">🎨</div><h2 style="text-align:center">Elige tu nombre de usuario</h2>
      <p class="muted" style="text-align:center">Así te verán los vendedores y el equipo ${esc(D().empresa.nombre)} en los mensajes.</p>
      <label>Nombre de usuario</label>
      <div class="usr"><span>@</span><input name="usuario" required minlength="3" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(sugerido)}"></div>
      <small id="usrmsg" class="muted">De 3 a 20 caracteres: letras, números, punto o guion bajo.</small>
      <label>Teléfono</label><input name="telefono" type="tel" required autocomplete="tel" value="${esc(u.telefono || "")}">
      <button class="btn full" style="margin-top:12px">Guardar y continuar</button>
      <button class="btn sec full" id="salir" type="button" style="margin-top:8px">Cerrar sesión</button></form>`;
    prepararCierreSesion();
    const inp = $("#fu [name=usuario]"); const m = $("#usrmsg"); let t, libre = false;
    const revisar = () => {
      inp.value = inp.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, ".").replace(/[^a-z0-9._]/g, "").slice(0, 20); const v = inp.value; libre = false; clearTimeout(t);
      if (v.length < 3) { m.textContent = "De 3 a 20 caracteres: letras, números, punto o guion bajo."; m.className = "muted"; return; }
      m.textContent = "Comprobando…"; m.className = "muted";
      t = setTimeout(async () => { try { libre = await Datos.usuarioDisponible(v); if (inp.value !== v) return;
        m.textContent = libre ? `✓ @${v} está disponible` : `✗ @${v} ya está en uso`; m.className = libre ? "ok-txt" : "mal-txt"; } catch (err) { m.textContent = err.message; } }, 350);
    };
    inp.addEventListener("input", revisar); if (inp.value) revisar();
    $("#fu").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      if (!/^[a-z0-9._]{3,20}$/.test(f.usuario)) return toast("Revisa el nombre de usuario");
      try { await Datos.guardarUsuario(f.usuario, f.telefono); Store.track("registro"); toast(`¡Bienvenido, @${f.usuario}!`); if (window.FLORI_MODO === "editor") location.hash = "#admin"; else Vistas.perfil(); }
      catch (err) { toast(err.message); }
    };
  }

  function formVendedor() {
    vista.innerHTML = `<a href="#perfil" class="muted">‹ Perfil</a><h2>🪪 Verificación de vendedor</h2>
      <div class="card"><b>Requisitos</b><ul class="muted"><li>Documento de identidad vigente (frente y reverso)</li><li>Selfie sosteniendo tu documento</li><li>RIF o registro del negocio (si aplica)</li><li>Teléfono y ciudad donde vendes</li></ul></div>
      <form class="card" id="fv">
        <label>Nombre del negocio</label><input name="negocio" required>
        <div class="two"><div><label>N.º de cédula / documento</label><input name="cedula" required></div><div><label>RIF (opcional)</label><input name="rif"></div></div>
        <label>Ciudad</label><input name="ciudad" required>
        <label>Foto del documento (frente)</label><input type="file" accept="image/*" name="docFrente" required>
        <label>Foto del documento (reverso)</label><input type="file" accept="image/*" name="docReverso" required>
        <label>Selfie con tu documento</label><input type="file" accept="image/*" capture="user" name="selfie" required>
        <label class="row" style="font-weight:400"><input type="checkbox" required style="width:auto"> Declaro que los datos son verdaderos y acepto las condiciones de venta de Floripaint.</label>
        <button class="btn full" style="margin-top:12px">Enviar a revisión</button></form>`;
    $("#fv").onsubmit = async (e) => {
      e.preventDefault(); const fd = new FormData(e.target); const v = {}, fotos = {};
      const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Enviando…";
      for (const k of ["negocio", "cedula", "rif", "ciudad"]) v[k] = fd.get(k);
      for (const k of ["docFrente", "docReverso", "selfie"]) fotos[k] = await fileToDataURL(fd.get(k), Datos.cloud ? 1400 : 600);
      try { await Datos.solicitarVendedor(v, fotos); } catch (err) { btn.disabled = false; btn.textContent = "Enviar a revisión"; return toast(Datos.cloud ? err.message : "Las fotos son muy pesadas, intenta con otras"); }
      toast("Solicitud enviada"); Vistas.perfil();
    };
  }

  /* =================================================================== */
  /* Asistente flotante                                                  */
  const Bot = {
    open(pregunta) {
      $("#asistente").classList.remove("hidden");
      if (!$("#botchat").children.length) this.say("¡Hola! Soy Flori 🎨. Puedo ayudarte a calcular pintura, probar colores, encontrar una sede o hacer pedidos al mayor. ¿Qué necesitas?");
      $("#botchips").innerHTML = ["¿Cuánta pintura necesito?", "Probar un color", "Sede más cercana", "Hablar con un asesor"].map(c => `<button class="chip">${c}</button>`).join("");
      $$("#botchips .chip").forEach(b => b.onclick = () => this.ask(b.textContent));
      if (pregunta) this.ask(pregunta); else $("#botinput").focus();
    },
    close() { $("#asistente").classList.add("hidden"); },
    say(t, extra) { const d = document.createElement("div"); d.className = "msg"; d.textContent = t; if (extra) d.appendChild(extra); $("#botchat").appendChild(d); $("#botchat").scrollTop = 1e9; },
    ask(t) {
      const me = document.createElement("div"); me.className = "msg yo"; me.textContent = t; $("#botchat").appendChild(me);
      const r = Asistente.responder(t); const box = document.createElement("div"); box.className = "chips";
      if (r.ir) { const go = document.createElement("button"); go.className = "chip"; go.textContent = r.ir === "whatsapp" ? "💬 Abrir WhatsApp" : "👉 Ir ahora";
        go.onclick = () => { if (r.ir === "whatsapp") { Store.track("whatsapp", { origen: "asistente" }); window.open(waLink(D().empresa.whatsapp, t), "_blank"); } else { location.hash = "#" + r.ir.replace(":", "/"); this.close(); } }; box.appendChild(go); }
      if (!r.desconocida) {
        const si = document.createElement("button"); si.className = "chip"; si.textContent = "👍"; si.onclick = () => { Asistente.aprender(r.kbIndex, t); si.disabled = no.disabled = true; toast("¡Gracias! Aprendí algo nuevo"); };
        const no = document.createElement("button"); no.className = "chip"; no.textContent = "👎"; no.onclick = () => { Store.addPendiente(t); si.disabled = no.disabled = true; toast("Anotado para mejorar"); };
        box.append(si, no);
      }
      setTimeout(() => this.say(r.texto, box), 250);
    }
  };
  $("#fabbot").onclick = () => Bot.open();
  $("#cerrarbot").onclick = () => Bot.close();
  $("#botform").onsubmit = (e) => { e.preventDefault(); const t = $("#botinput").value.trim(); if (t) { Bot.ask(t); $("#botinput").value = ""; } };
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-wa], #fabwa"); if (a) Store.track("whatsapp", { origen: location.hash || "#inicio" }); });

  /* =================================================================== */
  /* Router                                                              */
  function router() {
    if (window.Flori && window.Flori.Bot) window.Flori.Bot.close();
    mapas.forEach(m => m.remove()); mapas = [];
    const raw = location.hash.slice(1) || "inicio";
    const [ruta, qs] = raw.split("?"); const [name, id] = ruta.split("/");
    const params = Object.fromEntries(new URLSearchParams(qs || ""));
    (Vistas[name] || Vistas.inicio)(params, id && decodeURIComponent(id));
    $$("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + name));
    if (!name.startsWith("chat") && Vistas._stop) { Vistas._stop(); Vistas._stop = null; }
    Datos.hayNoLeidos().then(v => $("#dotmsg").classList.toggle("hidden", !v)).catch(() => {});
    window.scrollTo(0, 0);
  }

  window.Flori = { Bot, Vistas, D, $, $$, esc, toast, money, fmt, waLink, fileToDataURL, aplicarConfig, router, conLeaflet, get mapas() { return mapas; } };
  Store.captureUTM(); aplicarConfig();
  /* Editor: el panel solo muestra #admin (y #perfil para iniciar sesión) */
  if (window.FLORI_MODO === "editor") {
    const soloPanel = () => { const n = (location.hash.slice(1) || "").split(/[/?]/)[0]; if (n !== "admin" && n !== "perfil") { location.replace("#admin"); return true; } };
    soloPanel(); window.addEventListener("hashchange", soloPanel);
  }
  /* Vista previa: se actualiza sola cuando el panel guarda un cambio */
  if (window.FLORI_MODO === "vista") {
    let t;
    const refrescar = () => { clearTimeout(t); t = setTimeout(() => { Store._data = null; aplicarConfig(); router(); }, 150); };
    window.addEventListener("storage", (e) => { if (e.key === "floriapp:data") refrescar(); });
    window.addEventListener("message", (e) => {
      if (e.origin !== location.origin || !e.data || !e.data.flori) return;
      if (e.data.flori === "ir") { if (location.hash === e.data.hash) router(); else location.hash = e.data.hash; }
      if (e.data.flori === "refrescar") refrescar();
    });
  }
  const arrancar = async () => { await Datos.init(); aplicarConfig(); window.addEventListener("hashchange", router); router(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else setTimeout(arrancar, 0);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
