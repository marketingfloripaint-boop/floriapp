/* =====================================================================
   FLORIAPP · ASISTENTE VIRTUAL
   Funciona sin internet con una base de conocimiento editable.
   Aprende de dos formas:
   1) Las preguntas que no entiende quedan en Panel > Asistente para que
      Floripaint escriba la respuesta (y desde ese momento la sabe).
   2) Cuando un usuario marca 👍 una respuesta, la frase usada se añade
      como nueva forma de preguntar lo mismo.
   ===================================================================== */
(function () {
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]/g, " ").replace(/\s+/g, " ").trim();
  const STOP = new Set("el la los las un una de del y o a en mi me que como por para con es se su al lo le tu yo hay quiero puedo necesito pintura pinturas tienen tiene tienes floripaint usted ustedes hola favor".split(" "));
  const words = (s) => norm(s).split(" ").filter(w => w.length > 2 && !STOP.has(w));

  const Asistente = {
    responder(texto) {
      const kb = Store.data.asistente; const q = norm(texto); const qw = new Set(words(texto));
      let best = null, bestScore = 0;
      kb.forEach((item, idx) => {
        item.preguntas.forEach(p => {
          const pn = norm(p); let score = 0;
          if (q.includes(pn)) score += 3 + pn.split(" ").length;
          const pw = words(p); const hits = pw.filter(w => qw.has(w) || [...qw].some(x => x.startsWith(w.slice(0, 5)))).length;
          if (pw.length) score += (hits / pw.length) * 3;
          if (score > bestScore) { bestScore = score; best = idx; }
        });
      });
      // Búsqueda en productos y colores como respaldo
      if (bestScore < 2) {
        const prod = Store.data.productos.find(p => words(p.nombre).some(w => qw.has(w)));
        if (prod) return { texto: `${prod.nombre}: rinde ${prod.rendimiento} m² por galón por mano. ¿Quieres ver su ficha técnica?`, ir: "producto:" + prod.id, kbIndex: null };
        const col = Store.todosColores().find(c => q.includes(norm(c.nombre)));
        if (col) return { texto: `¡${col.nombre} (${col.carta}) es precioso! Pruébalo en el simulador.`, ir: "simulador?carta=" + col.cartaId + "&c=" + encodeURIComponent(col.hex), kbIndex: null };
        Store.addPendiente(texto.trim());
        return { texto: "Todavía estoy aprendiendo y no tengo esa respuesta. Ya la anoté para que el equipo Floripaint me enseñe. Mientras tanto, ¿te comunico con un asesor por WhatsApp?", ir: "whatsapp", kbIndex: null, desconocida: true };
      }
      return { texto: kb[best].respuesta, ir: kb[best].ir, kbIndex: best };
    },
    aprender(kbIndex, frase) {
      if (kbIndex == null) return; const item = Store.data.asistente[kbIndex];
      const f = norm(frase); if (f && !item.preguntas.map(norm).includes(f)) { item.preguntas.push(f); Store.saveData(); }
    },
    ensenar(pregunta, respuesta, ir) {
      Store.data.asistente.push({ preguntas: [norm(pregunta)], respuesta, ir: ir || "" });
      Store.saveData();
      Store.savePendientes(Store.pendientes().filter(p => p.q !== pregunta));
    }
  };
  window.Asistente = Asistente;
})();
