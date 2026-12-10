/* =====================================================================
   Floriapp · Botones flotantes (Flori y WhatsApp)
   Se pueden cerrar arrastrándolos hacia la ✕ que aparece abajo al centro.
   Quedan ocultos hasta que la persona vuelva a abrir la app.
   ===================================================================== */
(function () {
  "use strict";
  var zona = document.getElementById("cerrarfab");
  if (!zona) return;
  var CLAVE = "fabsOcultos";
  var ocultos = [];
  try { ocultos = JSON.parse(sessionStorage.getItem(CLAVE) || "[]"); } catch (e) {}

  function sobreZona(x, y) {
    var r = zona.getBoundingClientRect();
    return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < 64;
  }

  function arrastrable(el, id) {
    if (ocultos.indexOf(id) >= 0) el.classList.add("hidden");
    var x0 = 0, y0 = 0, activo = false, movio = false, pid = null, bloquearClick = 0;

    function soltar() {
      el.classList.remove("arrastrando");
      zona.classList.remove("ver", "encima");
      el.style.transform = "";
    }

    el.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      x0 = e.clientX; y0 = e.clientY; activo = true; movio = false; pid = e.pointerId;
    });
    el.addEventListener("pointermove", function (e) {
      if (!activo || e.pointerId !== pid) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!movio) {
        if (Math.hypot(dx, dy) < 10) return; // un toque normal no cuenta como arrastre
        movio = true;
        try { el.setPointerCapture(pid); } catch (err) {}
        el.classList.add("arrastrando");
        zona.classList.add("ver");
      }
      e.preventDefault();
      el.style.transform = "translate(" + dx + "px," + dy + "px)";
      zona.classList.toggle("encima", sobreZona(e.clientX, e.clientY));
    });
    el.addEventListener("pointerup", function (e) {
      if (!activo) return;
      activo = false;
      if (!movio) return;
      bloquearClick = Date.now();
      var cerrar = sobreZona(e.clientX, e.clientY);
      soltar();
      if (cerrar) {
        el.classList.add("hidden");
        if (ocultos.indexOf(id) < 0) ocultos.push(id);
        try { sessionStorage.setItem(CLAVE, JSON.stringify(ocultos)); } catch (err) {}
      }
    });
    el.addEventListener("pointercancel", function () { activo = false; if (movio) soltar(); });
    // Después de arrastrar, el dedo al soltar no debe abrir el chat ni WhatsApp
    el.addEventListener("click", function (e) {
      if (Date.now() - bloquearClick < 500) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    el.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  [["fabbot", "fabbot"], ["fabwa", "fabwa"]].forEach(function (par) {
    var el = document.getElementById(par[0]);
    if (el) arrastrable(el, par[1]);
  });
})();
