/* =====================================================================
   FLORIAPP · ALMACENAMIENTO
   ---------------------------------------------------------------------
   Por ahora todo se guarda en el propio teléfono (localStorage) para que
   la app funcione sin servidor. Para que usuarios distintos compartan
   mensajes, pedidos y verificaciones en tiempo real, reemplaza las
   funciones de "Backend" de abajo por llamadas a Firebase o Supabase
   (ver README, sección "Conectar un servidor").
   ===================================================================== */
(function () {
  const KEY = "floriapp:";
  const read = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const write = (k, v) => localStorage.setItem(KEY + k, JSON.stringify(v));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // Fotos publicadas para productos existentes; no cambia sus datos técnicos.
  const fotosCatalogo = new Map([
    ["caucho-premium", { anterior: "Caucho Premium Interior/Exterior", nombre: "Galón tipo A", nombresPrevios: ["Galon Tipo A 4.4"], src: "img/productos/tipo-a.png" }],
    ["caucho-economico", { anterior: "Caucho Económico Tipo B", nombre: "Tipo B", src: "img/productos/tipo-b.png" }],
    ["caucho-tipo-c", { anterior: "Caucho Tipo C", nombre: "Tipo C", src: "img/productos/tipo-c.png" }],
    ["impermeabilizante", { anterior: "Impermeabilizante Techos 5 Años", nombre: "Florimanto", src: "img/productos/florimanto.png" }],
    ["esmalte-sintetico", { anterior: "Esmalte Sintético Brillante", nombre: "Esmalte Brillante", src: "img/productos/esmalte-brillante.png" }]
  ]);

  const Store = {
    uid,
    /* ---------- Contenido editable (empresa, sedes, productos…) ---------- */
    get data() {
      if (!this._data) {
        const guardado = read("data", null);
        // Si js/data.js trae una versión más nueva, se usa esa (los datos del servidor se cargan después)
        this._data = guardado && (guardado.version || 1) >= window.FLORI_DEFAULT.version ? guardado : clone(window.FLORI_DEFAULT);
      }
      // Aplica también al contenido de Supabase o guardado en el teléfono.
      for (const p of this._data.productos || []) {
        const foto = fotosCatalogo.get(p.id);
        if (foto && (p.nombre === foto.anterior || foto.nombresPrevios?.includes(p.nombre))) p.nombre = foto.nombre;
      }
      return this._data;
    },
    fotoProducto(p) {
      const foto = fotosCatalogo.get(p.id);
      return foto && p.nombre === foto.nombre ? foto : null;
    },
    /* Todos los colores de todas las cartas (sin repetir) */
    todosColores() {
      const vistos = new Set(); const out = [];
      (this.data.cartas || []).forEach(c => c.colores.forEach(col => { const k = col.nombre + col.hex; if (!vistos.has(k)) { vistos.add(k); out.push({ ...col, carta: c.nombre, cartaId: c.id }); } }));
      return out;
    },
    saveData() { write("data", this._data); if (window.Datos) window.Datos.guardarContenido(); },
    resetData() { localStorage.removeItem(KEY + "data"); this._data = null; },
    importData(json) { this._data = JSON.parse(json); this.saveData(); },
    exportData() { return JSON.stringify(this.data, null, 2); },

    /* ---------- Usuarios (clientes, vendedores, perfil oficial) ---------- */
    users() { return read("users", []); },
    saveUsers(u) { write("users", u); },
    currentUser() {
      const id = read("session", null);
      return id ? this.users().find(u => u.id === id) || null : null;
    },
    login(id) { write("session", id); },
    logout() { localStorage.removeItem(KEY + "session"); },
    upsertUser(user) {
      const list = this.users(); const i = list.findIndex(u => u.id === user.id);
      if (i >= 0) list[i] = user; else list.push(user);
      this.saveUsers(list); return user;
    },
    isReservedName(name) {
      const reserved = this.data.empresa.usuario.toLowerCase().replace(/[^a-z0-9]/g, "");
      return name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(reserved);
    },
    totalCompras(user) { return (user.compras || []).filter(c => c.ok).reduce((s, c) => s + Number(c.monto || 0), 0); },
    nivelDe(user) {
      const total = this.totalCompras(user);
      const niveles = [...this.data.niveles].sort((a, b) => a.minimo - b.minimo);
      let actual = niveles[0], siguiente = null;
      niveles.forEach((n, i) => { if (total >= n.minimo) { actual = n; siguiente = niveles[i + 1] || null; } });
      return { actual, siguiente, total };
    },

    /* ---------- Mensajería ---------- */
    conversations() { return read("convs", []); },
    saveConversations(c) { write("convs", c); },
    getOrCreateConversation(a, b) {
      const convs = this.conversations();
      let c = convs.find(x => x.members.includes(a.id) && x.members.includes(b.id));
      if (!c) {
        c = { id: uid(), members: [a.id, b.id], names: { [a.id]: a.nombre, [b.id]: b.nombre }, messages: [] };
        convs.push(c); this.saveConversations(convs);
      }
      return c;
    },
    sendMessage(convId, fromId, text) {
      const convs = this.conversations(); const c = convs.find(x => x.id === convId);
      if (!c) return; c.messages.push({ from: fromId, text, at: Date.now() });
      this.saveConversations(convs); return c;
    },

    /* ---------- Pedidos mayoristas ---------- */
    pedidos() { return read("pedidos", []); },
    addPedido(p) { const l = this.pedidos(); l.unshift(p); write("pedidos", l); },
    savePedidos(l) { write("pedidos", l); },

    /* ---------- Asistente: preguntas sin respuesta (para aprender) ---------- */
    pendientes() { return read("asist-pend", []); },
    savePendientes(l) { write("asist-pend", l); },
    addPendiente(q) {
      const l = this.pendientes(); const ex = l.find(x => x.q === q);
      if (ex) ex.veces++; else l.unshift({ q, veces: 1, at: Date.now() });
      this.savePendientes(l); if (window.Datos) window.Datos.pregunta(q);
    },

    /* ---------- Medición (UTM + eventos) ---------- */
    attribution() { return read("utm", null); },
    captureUTM() {
      const p = new URLSearchParams(location.search);
      const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
      if (keys.some(k => p.get(k))) {
        const a = {}; keys.forEach(k => a[k] = p.get(k) || ""); a.at = Date.now();
        write("utm", a);
      }
    },
    events() { return read("events", []); },
    track(name, extra) {
      if (window.FLORI_MODO) return; // en el editor y su vista previa no se mide nada
      const a = this.attribution() || {};
      const ev = { name, at: Date.now(), source: a.utm_source || "directo", medium: a.utm_medium || "",
                   campaign: a.utm_campaign || "", content: a.utm_content || "", ...(extra || {}) };
      const l = this.events(); l.push(ev); write("events", l.slice(-2000));
      if (window.Datos) window.Datos.evento(ev);
      /* Envía al píxel de Meta si está configurado */
      const map = { whatsapp: "Contact", pedido_mayorista: "Lead", calculo: "CustomizeProduct",
                    registro: "CompleteRegistration", simulador: "ViewContent", compra: "Purchase" };
      if (window.fbq) {
        if (map[name]) window.fbq("track", map[name], extra || {});
        else window.fbq("trackCustom", name, extra || {});
      }
    }
  };

  window.Store = Store;
})();
