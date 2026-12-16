/* =====================================================================
   FLORIAPP · CAPA DE DATOS
   ---------------------------------------------------------------------
   - Sin configurar: todo se guarda en el propio dispositivo (modo demo).
   - Con Supabase configurado (Panel > Empresa, o en js/data.js:
     supabaseUrl y supabaseAnonKey): perfiles, compras, mensajes en
     tiempo real, pedidos, verificación de vendedores, medición y el
     contenido editable se comparten entre todos los teléfonos.
   Las pantallas sólo usan "Datos.*", así que se puede cambiar de
   servidor reescribiendo únicamente este archivo.
   ===================================================================== */
(function () {
  const OFICIAL = "oficial";
  const dataURLtoBlob = async (u) => (await fetch(u)).blob();
  // Mensajes de Supabase Auth en español
  const traducirError = (e) => {
    const m = (e && e.message) || String(e);
    if (/not authorized/i.test(m)) return "El servidor de correo de la app aún no puede escribir a esa dirección. Avísale a Floripaint.";
    if (/rate limit|too many|security purposes/i.test(m)) return "Se enviaron demasiados correos. Espera un momento e inténtalo de nuevo.";
    if (/already registered/i.test(m)) return "Ese correo ya tiene una cuenta. Entra con tu contraseña.";
    if (/password/i.test(m) && /at least|short/i.test(m)) return "La contraseña debe tener al menos 6 caracteres.";
    if (/invalid.*email|email.*invalid/i.test(m)) return "Ese correo no es válido.";
    if (/reservado/i.test(m)) return m;
    return m;
  };

  /* ------------------------------------------------------------------ */
  /* MODO LOCAL (sin servidor)                                           */
  /* ------------------------------------------------------------------ */
  const Local = {
    cloud: false,
    async init() {},
    oficial() {
      const e = Store.data.empresa; let u = Store.users().find(x => x.rol === "oficial");
      if (!u) u = { id: OFICIAL, rol: "oficial", compras: [] };
      u.nombre = e.nombre; u.usuario = e.usuario; Store.upsertUser(u); return u;
    },
    async me() { return Store.currentUser(); },
    async localUsers() { return Store.users().filter(x => x.rol !== "oficial"); },
    async useLocal(id) { Store.login(id); },
    /* Registro: en modo demo el "correo" con el código se simula con un aviso */
    async signUp(f) {
      const codigo = String(Math.floor(100000 + Math.random() * 900000));
      sessionStorage.setItem("floriapp:codigo", JSON.stringify({ email: f.email || "", codigo }));
      return { ok: true, confirmar: true, email: f.email || "", demo: codigo };
    },
    async verificarCodigo(email, codigo) {
      const p = JSON.parse(sessionStorage.getItem("floriapp:codigo") || "null");
      if (!p || p.codigo !== codigo) throw new Error("Código incorrecto o vencido");
      sessionStorage.removeItem("floriapp:codigo");
      const u = Store.upsertUser({ id: Store.uid(), rol: "cliente", nombre: "", usuario: "", telefono: "", email: p.email, compras: [], creado: Date.now() });
      Store.login(u.id);
    },
    async reenviarCodigo(email) { return this.signUp({ email }); },
    async signIn() { throw new Error("Sin servidor configurado"); },
    tomarErrorAuth() { return null; },
    async signInOAuth() { throw new Error("Para entrar con Google u Outlook la app debe estar conectada a Supabase"); },
    async usuarioDisponible(usuario) {
      if (Store.isReservedName(usuario)) return false;
      const me = Store.currentUser();
      return !Store.users().some(x => x.id !== (me && me.id) && (x.usuario || "").toLowerCase() === usuario.toLowerCase());
    },
    async guardarUsuario(usuario, telefono) {
      if (!(await this.usuarioDisponible(usuario))) throw new Error("Ese nombre de usuario ya está en uso");
      const u = Store.currentUser(); u.usuario = usuario; u.nombre = usuario; u.telefono = telefono; Store.upsertUser(u);
    },
    async signOut() { Store.logout(); },
    async actAsOficial() { Store.login(this.oficial().id); },
    async addCompra(factura, monto) { const u = Store.currentUser(); u.compras = u.compras || []; u.compras.push({ id: Store.uid(), factura, monto: +monto, at: Date.now(), ok: false }); Store.upsertUser(u); },
    async solicitarVendedor(v, fotos) { const u = Store.currentUser(); u.vendedor = { ...v, ...fotos, estado: "pendiente", enviado: Date.now() }; Store.upsertUser(u); },
    async vendedoresVerificados() { return Store.users().filter(u => u.vendedor && u.vendedor.estado === "verificado"); },
    /* Mensajería */
    async conversaciones() {
      const me = Store.currentUser(); const us = Store.users();
      return Store.conversations().filter(c => c.members.includes(me.id))
        .sort((a, b) => (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0))
        .map(c => { const o = us.find(x => x.id === c.members.find(m => m !== me.id)) || { nombre: "Usuario" };
          return { id: c.id, nombre: o.nombre, oficial: o.rol === "oficial", verificado: o.vendedor?.estado === "verificado", ultimo: c.messages.at(-1)?.text || "" }; });
    },
    async abrirConversacion(target) {
      const me = Store.currentUser(); const otro = target === OFICIAL ? this.oficial() : Store.users().find(x => x.id === target);
      return Store.getOrCreateConversation(me, otro).id;
    },
    async mensajes(id) {
      const me = Store.currentUser(); const c = Store.conversations().find(x => x.id === id); if (!c) return null;
      const o = Store.users().find(x => x.id === c.members.find(m => m !== me.id)) || { nombre: "Usuario" };
      return { nombre: o.nombre, oficial: o.rol === "oficial", verificado: o.vendedor?.estado === "verificado",
        mensajes: c.messages.map(m => ({ mine: m.from === me.id, text: m.text, at: m.at })) };
    },
    async enviar(id, text) { Store.sendMessage(id, Store.currentUser().id, text); },
    escuchar(id, cb) { const t = setInterval(cb, 3000); return () => clearInterval(t); },
    async hayNoLeidos() { const u = Store.currentUser(); return !!(u && Store.conversations().some(c => c.members.includes(u.id) && c.messages.length && c.messages.at(-1).from !== u.id)); },
    /* Pedidos, medición, asistente */
    async enviarPedido(p) { Store.addPedido(p); },
    evento() {}, pregunta() {},
    /* Panel */
    async esAdmin() { return sessionStorage.getItem("flori-admin") === "1"; },
    async clientes() { return Store.users().filter(u => u.rol !== "oficial").map(u => ({ ...u, compras: (u.compras || []).map((c, j) => ({ ...c, id: c.id || u.id + ":" + j })) })); },
    async compraAccion(userId, compraId, accion, nueva) {
      const u = Store.users().find(x => x.id === userId); u.compras = u.compras || [];
      const j = u.compras.findIndex((c, k) => (c.id || u.id + ":" + k) === compraId);
      if (accion === "validar") u.compras[j].ok = true;
      if (accion === "rechazar") u.compras.splice(j, 1);
      if (accion === "agregar") u.compras.push({ id: Store.uid(), ...nueva, at: Date.now(), ok: true });
      Store.upsertUser(u);
    },
    async solicitudes() { return Store.users().filter(u => u.vendedor).map(u => ({ id: u.id, nombre: u.nombre, telefono: u.telefono, estado: u.vendedor.estado, v: u.vendedor, fotos: [u.vendedor.docFrente, u.vendedor.docReverso, u.vendedor.selfie].filter(Boolean) })); },
    async decidirVendedor(id, estado, motivo) { const u = Store.users().find(x => x.id === id); u.vendedor.estado = estado; u.vendedor.motivo = motivo || ""; Store.upsertUser(u); },
    async pedidos() { return Store.pedidos().map((p, i) => ({ ...p, _i: i })); },
    async atenderPedido(p) { const l = Store.pedidos(); l[p._i].estado = "atendido"; Store.savePedidos(l); },
    async eventos() { return Store.events(); },
    async pendientes() { return Store.pendientes(); },
    async quitarPendiente(q) { Store.savePendientes(Store.pendientes().filter(p => p.q !== q)); },
    async respaldo() {
      const keys = Object.keys(localStorage).filter(k => k.startsWith("floriapp:"));
      return { origen: "dispositivo", tablas: Object.assign({ contenido: Store.data }, Object.fromEntries(keys.map(k => { try { return [k.slice(9), JSON.parse(localStorage.getItem(k))]; } catch (e) { return [k.slice(9), null]; } }))) };
    },
    async guardarContenido() {},
    async publicarAhora() {},
    async subirFoto(file) { return window.Flori.fileToDataURL(file, 900); }
  };

  /* ------------------------------------------------------------------ */
  /* MODO SUPABASE                                                       */
  /* ------------------------------------------------------------------ */
  const Nube = {
    cloud: true, sb: null, _me: undefined,
    async init(url, key) {
      this.sb = window.supabase.createClient(url, key, { auth: { flowType: "pkce", detectSessionInUrl: false } });
      // Canje único y explícito para mostrar fallos al volver del proveedor.
      const regreso = new URL(location.href);
      const q = regreso.searchParams;
      const fragmento = new URLSearchParams(regreso.hash.slice(1));
      const leer = k => q.get(k) || fragmento.get(k);
      if (["code", "error", "error_code", "error_description", "sb_flow_id", "access_token"].some(k => leer(k))) {
        const codigo = q.get("code");
        if (leer("error") || leer("error_code") || leer("error_description")) {
          this.authError = [leer("error"), leer("error_code")].includes("access_denied")
            ? "Cancelaste el acceso o no se autorizó. Puedes intentarlo de nuevo."
            : "El proveedor no pudo autorizar el acceso. Intenta de nuevo o entra con tu correo.";
        } else if (codigo) {
          try {
            const flowId = leer("sb_flow_id");
            const { data, error } = await this.sb.auth.exchangeCodeForSession(codigo, flowId ? { flowId } : undefined);
            if (error || !data?.session) throw error || new Error("Sesión no disponible");
          } catch {
            this.authError = "No se pudo completar el acceso. Vuelve a intentarlo en el mismo navegador en el que lo iniciaste.";
          }
        } else {
          this.authError = "No se recibió una confirmación válida. Vuelve a iniciar el acceso desde FloriApp.";
        }
        ["code", "error", "error_code", "error_description", "state", "sb_flow_id", "access_token", "refresh_token", "provider_token", "provider_refresh_token", "expires_in", "expires_at", "token_type"].forEach(k => q.delete(k));
        regreso.hash = "perfil";
        history.replaceState(history.state, "", regreso);
      }
      // Contenido editable compartido
      const { data } = await this.sb.from("contenido").select("data").eq("id", 1).maybeSingle();
      if (data && data.data) {
        const keep = { supabaseUrl: url, supabaseAnonKey: key };
        Store._data = data.data; Object.assign(Store._data.empresa, keep);
        // Secciones nuevas de la app que el contenido publicado aún no tiene
        Object.entries(window.FLORI_DEFAULT).forEach(([k, v]) => { if (Store._data[k] === undefined) Store._data[k] = JSON.parse(JSON.stringify(v)); });
        Store.saveData();
      }
      this.sb.auth.onAuthStateChange(() => { this._me = undefined; });
    },
    async me() {
      if (this._me !== undefined) return this._me;
      const { data: { session } } = await this.sb.auth.getSession();
      if (!session) return (this._me = null);
      const uid = session.user.id;
      const resultado = await this.sb.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (resultado.error) throw resultado.error;
      let p = resultado.data;
      if (!p) { // primera vez (después de confirmar el correo)
        const md = session.user.user_metadata || {};
        const email = session.user.email || "";
        const sugerido = String(md.full_name || md.name || md.nombre || email.split("@")[0] || "").trim();
        const nombre = sugerido && !Store.isReservedName(sugerido)
          && !sugerido.toLowerCase().replace(/[^a-z0-9]/g, "").includes("floripaint") ? sugerido : "Cliente";
        const r = await this.sb.from("profiles").insert({ id: uid, nombre, telefono: md.telefono || "", email }).select().single();
        if (r.error) throw r.error; p = r.data;
      }
      const { data: compras } = await this.sb.from("compras").select("*").eq("user_id", uid).order("created_at");
      p.compras = (compras || []).map(c => ({ ...c, at: Date.parse(c.created_at), monto: +c.monto }));
      if (p.vendedor) p.vendedor = { ...p.vendedor, estado: p.vendedor_estado };
      return (this._me = p);
    },
    async localUsers() { return []; },
    /* Registro con correo: Supabase envía un código de 6 dígitos (plantilla "Confirm signup" con {{ .Token }}) */
    async signUp(f) {
      const { data, error } = await this.sb.auth.signUp({ email: f.email, password: f.password });
      if (error) throw new Error(traducirError(error));
      // Mantener la respuesta genérica de Supabase para no revelar cuentas existentes.
      this._me = undefined;
      return { ok: true, confirmar: !data.session, email: f.email };
    },
    async verificarCodigo(email, codigo) {
      const { data, error } = await this.sb.auth.verifyOtp({ email, token: codigo, type: "email" });
      if (error || !data?.session) throw new Error("No se pudo confirmar el código. Revisa los dígitos o solicita uno nuevo.");
      this._me = undefined;
    },
    async reenviarCodigo(email) {
      const { error } = await this.sb.auth.resend({ type: "signup", email });
      if (error) throw new Error(traducirError(error)); return { ok: true };
    },
    async signIn(email, password) {
      const { error } = await this.sb.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message)) { const e = new Error("Tu correo aún no está confirmado"); e.sinConfirmar = true; throw e; }
        throw new Error("Correo o contraseña incorrectos");
      }
      this._me = undefined;
    },
    tomarErrorAuth() { const e = this.authError; this.authError = null; return e; },
    async signInOAuth(proveedor) {
      const regreso = new URL("index.html", location.href);
      if (window.FLORI_MODO === "editor") regreso.searchParams.set("modo", "editor");
      const { error } = await this.sb.auth.signInWithOAuth({ provider: proveedor, options: {
        redirectTo: regreso.href,
        scopes: proveedor === "azure" ? "email openid profile" : undefined,
        queryParams: proveedor === "google" ? { prompt: "select_account" } : undefined } });
      if (error) throw new Error(/not enabled|Unsupported provider/i.test(error.message) ? "Este acceso aún no está activado. Avísale a Floripaint." : traducirError(error));
    },
    async usuarioDisponible(usuario) {
      if (Store.isReservedName(usuario)) return false;
      const { data, error } = await this.sb.rpc("usuario_disponible", { u: usuario });
      if (error) throw new Error("No se pudo comprobar el nombre de usuario"); return !!data;
    },
    async guardarUsuario(usuario, telefono) {
      const me = await this.me();
      const { error } = await this.sb.from("profiles").update({ usuario, nombre: usuario, telefono }).eq("id", me.id);
      if (error) throw new Error(error.code === "23505" ? "Ese nombre de usuario ya está en uso" : traducirError(error));
      this._me = undefined;
    },
    async signOut() {
      const { error } = await this.sb.auth.signOut();
      if (error) throw error;
      this._me = null;
    },
    async actAsOficial() {},
    async addCompra(factura, monto) { const me = await this.me(); const { error } = await this.sb.from("compras").insert({ user_id: me.id, factura, monto: +monto }); if (error) throw error; this._me = undefined; },
    async solicitarVendedor(v, fotos) {
      const me = await this.me(); const rutas = {};
      for (const [k, url] of Object.entries(fotos)) {
        const path = `${me.id}/${k}-${Date.now()}.jpg`;
        const { error } = await this.sb.storage.from("documentos").upload(path, await dataURLtoBlob(url), { contentType: "image/jpeg" });
        if (error) throw error; rutas[k] = path;
      }
      const { error } = await this.sb.from("profiles").update({ vendedor: { ...v, ...rutas, enviado: Date.now() } }).eq("id", me.id);
      if (error) throw error; this._me = undefined;
    },
    async vendedoresVerificados() {
      const { data } = await this.sb.from("profiles").select("id,nombre,vendedor,vendedor_estado").eq("vendedor_estado", "verificado");
      return (data || []).map(u => ({ ...u, vendedor: { ...u.vendedor, estado: "verificado" } }));
    },
    /* Mensajería */
    async conversaciones() {
      const me = await this.me();
      const { data } = await this.sb.from("conversations").select("*").order("updated_at", { ascending: false });
      return Promise.all((data || []).map(async c => {
        const { data: m } = await this.sb.from("messages").select("text").eq("conversation_id", c.id).order("created_at", { ascending: false }).limit(1);
        const soyA = c.a === me.id;
        const nombre = c.oficial ? (soyA ? Store.data.empresa.nombre : `${c.a_nombre} → ${Store.data.empresa.nombre}`) : (soyA ? c.b_nombre : c.a_nombre);
        return { id: c.id, nombre, oficial: c.oficial && soyA, verificado: false, ultimo: m && m[0] ? m[0].text : "" };
      }));
    },
    async abrirConversacion(target, nombreDestino) {
      const me = await this.me();
      if (target === OFICIAL) {
        const { data } = await this.sb.from("conversations").select("id").eq("a", me.id).eq("oficial", true).maybeSingle();
        if (data) return data.id;
        const r = await this.sb.from("conversations").insert({ a: me.id, oficial: true, a_nombre: me.nombre }).select("id").single();
        if (r.error) throw r.error; return r.data.id;
      }
      const { data } = await this.sb.from("conversations").select("id").eq("oficial", false)
        .or(`and(a.eq.${me.id},b.eq.${target}),and(a.eq.${target},b.eq.${me.id})`).maybeSingle();
      if (data) return data.id;
      const r = await this.sb.from("conversations").insert({ a: me.id, b: target, a_nombre: me.nombre, b_nombre: nombreDestino || "Vendedor" }).select("id").single();
      if (r.error) throw r.error; return r.data.id;
    },
    async mensajes(id) {
      const me = await this.me();
      const { data: c } = await this.sb.from("conversations").select("*").eq("id", id).maybeSingle(); if (!c) return null;
      const { data: ms } = await this.sb.from("messages").select("*").eq("conversation_id", id).order("created_at");
      const soyA = c.a === me.id;
      return { nombre: c.oficial ? (soyA ? Store.data.empresa.nombre : c.a_nombre) : (soyA ? c.b_nombre : c.a_nombre), oficial: c.oficial && soyA, verificado: false,
        mensajes: (ms || []).map(m => ({ mine: c.oficial && !soyA ? m.from_oficial : m.from_id === me.id, text: m.text, at: Date.parse(m.created_at) })), _conv: c };
    },
    async enviar(id, text) {
      const me = await this.me(); const { data: c } = await this.sb.from("conversations").select("a,oficial").eq("id", id).single();
      const { error } = await this.sb.from("messages").insert({ conversation_id: id, from_id: me.id, from_oficial: c.oficial && c.a !== me.id, text });
      if (error) throw error;
      await this.sb.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", id);
    },
    escuchar(id, cb) {
      const ch = this.sb.channel("conv-" + id).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, cb).subscribe();
      return () => this.sb.removeChannel(ch);
    },
    async hayNoLeidos() { return false; },
    /* Pedidos, medición, asistente */
    async enviarPedido(p) { const { error } = await this.sb.from("pedidos").insert({ datos: p, total: p.total }); if (error) throw error; },
    evento(ev) { this.sb.from("eventos").insert({ name: ev.name, source: ev.source, medium: ev.medium, campaign: ev.campaign, content: ev.content, extra: ev }).then(() => {}); },
    pregunta(q) { this.sb.rpc("anotar_pregunta", { pregunta: q }).then(() => {}); },
    /* Panel */
    async esAdmin() { const me = await this.me().catch(() => null); return !!(me && me.rol === "admin"); },
    async clientes() {
      const { data: us } = await this.sb.from("profiles").select("*").order("created_at", { ascending: false });
      const { data: cs } = await this.sb.from("compras").select("*").order("created_at");
      return (us || []).map(u => ({ ...u, compras: (cs || []).filter(c => c.user_id === u.id).map(c => ({ ...c, monto: +c.monto, at: Date.parse(c.created_at) })) }));
    },
    async compraAccion(userId, compraId, accion, nueva) {
      let r;
      if (accion === "validar") r = await this.sb.from("compras").update({ ok: true }).eq("id", compraId);
      if (accion === "rechazar") r = await this.sb.from("compras").delete().eq("id", compraId);
      if (accion === "agregar") r = await this.sb.from("compras").insert({ user_id: userId, factura: nueva.factura, monto: nueva.monto, ok: true });
      if (r && r.error) throw r.error;
    },
    async solicitudes() {
      const { data } = await this.sb.from("profiles").select("*").not("vendedor", "is", null);
      return Promise.all((data || []).map(async u => {
        const fotos = [];
        for (const k of ["docFrente", "docReverso", "selfie"]) if (u.vendedor[k]) {
          const { data: s } = await this.sb.storage.from("documentos").createSignedUrl(u.vendedor[k], 600); if (s) fotos.push(s.signedUrl);
        }
        return { id: u.id, nombre: u.nombre, telefono: u.telefono, estado: u.vendedor_estado, v: u.vendedor, fotos };
      }));
    },
    async decidirVendedor(id, estado, motivo) {
      const { data: u } = await this.sb.from("profiles").select("vendedor").eq("id", id).single();
      const { error } = await this.sb.from("profiles").update({ vendedor_estado: estado, vendedor: { ...u.vendedor, motivo: motivo || "" } }).eq("id", id);
      if (error) throw error;
    },
    async pedidos() { const { data } = await this.sb.from("pedidos").select("*").order("created_at", { ascending: false }); return (data || []).map(p => ({ ...p.datos, _id: p.id, estado: p.estado })); },
    async atenderPedido(p) { await this.sb.from("pedidos").update({ estado: "atendido" }).eq("id", p._id); },
    async eventos() {
      const { data } = await this.sb.from("eventos").select("name,source,medium,campaign").order("created_at", { ascending: false }).limit(5000);
      return data || [];
    },
    async pendientes() { const { data } = await this.sb.from("asistente_pendientes").select("*").order("veces", { ascending: false }); return data || []; },
    async quitarPendiente(q) { await this.sb.from("asistente_pendientes").delete().eq("q", q); },
    async respaldo() {
      if (!(await this.esAdmin())) throw new Error("Solo una cuenta administradora puede descargar el respaldo");
      const tablas = {};
      for (const t of ["contenido", "profiles", "compras", "conversations", "messages", "pedidos", "eventos", "asistente_pendientes"]) {
        const filas = [];
        for (let desde = 0; ; desde += 1000) {
          const { data, error } = await this.sb.from(t).select("*").range(desde, desde + 999);
          if (error) throw new Error(t + ": " + error.message);
          filas.push(...data); if (data.length < 1000) break;
        }
        tablas[t] = filas;
      }
      return { origen: "supabase", tablas };
    },
    async publicarAhora() {
      if (!(await this.esAdmin())) throw new Error("Tu cuenta todavía no es administradora");
      const { error } = await this.sb.from("contenido").upsert({ id: 1, data: Store.data, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    guardarContenido() {
      clearTimeout(this._t);
      this._t = setTimeout(async () => {
        if (!(await this.esAdmin())) return;
        const { error } = await this.sb.from("contenido").upsert({ id: 1, data: Store.data, updated_at: new Date().toISOString() });
        if (error) window.Flori.toast("No se pudo publicar el cambio: " + error.message);
      }, 800);
    },
    async subirFoto(file) {
      const url = await window.Flori.fileToDataURL(file, 1200);
      const path = `sedes/${Date.now()}.jpg`;
      const { error } = await this.sb.storage.from("fotos").upload(path, await dataURLtoBlob(url), { contentType: "image/jpeg" });
      if (error) throw error;
      return this.sb.storage.from("fotos").getPublicUrl(path).data.publicUrl;
    }
  };

  /* ------------------------------------------------------------------ */
  const Datos = {
    OFICIAL,
    impl: Local,
    get cloud() { return this.impl.cloud; },
    async init() {
      const e = Store.data.empresa;
      if (e.supabaseUrl && e.supabaseAnonKey && window.supabase) {
        try { await Nube.init(e.supabaseUrl, e.supabaseAnonKey); this.impl = Nube; }
        catch (err) { console.warn("Supabase no disponible, usando modo local", err); }
      }
    }
  };
  // Todas las funciones pasan directo a la implementación activa
  Object.keys(Local).forEach(k => { if (typeof Local[k] === "function" && k !== "init") Datos[k] = (...a) => Datos.impl[k](...a); });
  window.Datos = Datos;
})();
