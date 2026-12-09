/* =====================================================================
   FLORIAPP · SIMULADOR DE PARED
   Toca una pared → se selecciona la zona de color parecido (relleno
   inteligente) → se pinta con el color elegido conservando sombras y
   luces de la foto original.
   ===================================================================== */
(function () {
  const Sim = {
    canvas: null, ctx: null, orig: null, w: 0, h: 0,
    layers: [],          // [{mask:Uint8Array, color:'#hex', meanL:number}]
    color: "#00B89E",
    tolerance: 22,
    showOriginal: false,

    mount(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext("2d", { willReadFrequently: true });
      canvas.addEventListener("click", (e) => this.onTap(e));
      this.loadScene();
    },

    /* Habitación de ejemplo dibujada por código (no requiere imágenes) */
    loadScene() {
      const W = 900, H = 640; const c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d");
      // Pared del fondo
      let gr = g.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, "#d9d6cf"); gr.addColorStop(0.5, "#ebe8e1"); gr.addColorStop(1, "#dcd9d2");
      g.fillStyle = gr; g.fillRect(180, 0, 540, 470);
      // Pared izquierda (más oscura)
      g.fillStyle = "#bdb9b1"; g.beginPath(); g.moveTo(0, 0); g.lineTo(180, 0); g.lineTo(180, 470); g.lineTo(0, 640); g.fill();
      // Pared derecha
      g.fillStyle = "#c9c5bd"; g.beginPath(); g.moveTo(720, 0); g.lineTo(W, 0); g.lineTo(W, 640); g.lineTo(720, 470); g.fill();
      // Techo
      g.fillStyle = "#f7f7f5"; g.fillRect(0, 0, W, 14);
      // Piso de madera
      gr = g.createLinearGradient(0, 470, 0, H); gr.addColorStop(0, "#8a5a36"); gr.addColorStop(1, "#5e3b22");
      g.fillStyle = gr; g.beginPath(); g.moveTo(180, 470); g.lineTo(720, 470); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 2;
      for (let i = 1; i < 9; i++) { const x = 180 + i * 60; g.beginPath(); g.moveTo(x, 470); g.lineTo(x + (x - 450) * 0.9, H); g.stroke(); }
      // Zócalo
      g.fillStyle = "#ffffff"; g.fillRect(180, 458, 540, 12);
      // Ventana
      g.fillStyle = "#ffffff"; g.fillRect(470, 90, 190, 210);
      gr = g.createLinearGradient(0, 100, 0, 290); gr.addColorStop(0, "#a9d6f5"); gr.addColorStop(1, "#e3f3fd");
      g.fillStyle = gr; g.fillRect(480, 100, 170, 190);
      g.fillStyle = "#ffffff"; g.fillRect(561, 100, 8, 190); g.fillRect(480, 190, 170, 8);
      // Cuadro
      g.fillStyle = "#3b3b3b"; g.fillRect(240, 110, 150, 110);
      g.fillStyle = "#f2c14e"; g.fillRect(250, 120, 130, 90);
      g.fillStyle = "#e4572e"; g.beginPath(); g.arc(315, 175, 28, 0, Math.PI * 2); g.fill();
      // Sofá
      g.fillStyle = "#2f4858"; this.round(g, 230, 330, 330, 70, 18); g.fill();
      g.fillStyle = "#33658a"; this.round(g, 215, 380, 360, 80, 16); g.fill();
      g.fillStyle = "#2f4858"; this.round(g, 200, 360, 40, 100, 14); g.fill(); this.round(g, 550, 360, 40, 100, 14); g.fill();
      g.fillStyle = "#1d2d38"; g.fillRect(230, 460, 12, 16); g.fillRect(548, 460, 12, 16);
      // Planta
      g.fillStyle = "#b5653d"; g.beginPath(); g.moveTo(640, 420); g.lineTo(700, 420); g.lineTo(690, 480); g.lineTo(650, 480); g.fill();
      g.fillStyle = "#3f7d4f";
      [[670, 380, 30], [645, 395, 22], [695, 395, 22], [670, 350, 22]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
      // Luz suave desde la ventana
      gr = g.createRadialGradient(565, 200, 20, 565, 200, 420);
      gr.addColorStop(0, "rgba(255,255,240,.25)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      this.setImage(c);
    },

    round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },

    loadFile(file) {
      const img = new Image();
      img.onload = () => {
        const max = 1100; const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); this.setImage(c); URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    },

    setImage(src) {
      this.w = this.canvas.width = src.width; this.h = this.canvas.height = src.height;
      this.ctx.drawImage(src, 0, 0); this.orig = this.ctx.getImageData(0, 0, this.w, this.h);
      this.layers = []; this.render();
    },

    onTap(e) {
      const r = this.canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) * this.w / r.width);
      const y = Math.floor((e.clientY - r.top) * this.h / r.height);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      // Si toca una zona ya pintada, sólo cambia su color
      const idx = y * this.w + x;
      for (let i = this.layers.length - 1; i >= 0; i--) {
        if (this.layers[i].mask[idx]) { this.layers[i].color = this.color; this.render(); this.onChange && this.onChange(); return; }
      }
      const mask = this.flood(x, y);
      this.layers.push({ mask: mask.mask, meanL: mask.meanL, color: this.color });
      this.render(); this.onChange && this.onChange();
    },

    flood(sx, sy) {
      const { w, h } = this; const d = this.orig.data; const mask = new Uint8Array(w * h);
      const si = (sy * w + sx) * 4; const sr = d[si], sg = d[si + 1], sb = d[si + 2];
      const tol = this.tolerance; const tol2 = tol * tol * 3;
      const stack = [sx, sy]; let sumL = 0, n = 0;
      while (stack.length) {
        const y = stack.pop(), x = stack.pop();
        let p = y * w + x; if (mask[p]) continue;
        // Recorre la fila hacia la izquierda y derecha (scanline)
        let lx = x; while (lx >= 0 && this.match(d, (y * w + lx) * 4, sr, sg, sb, tol2) && !mask[y * w + lx]) lx--;
        lx++;
        let upOpen = false, downOpen = false;
        for (let cx = lx; cx < w; cx++) {
          p = y * w + cx; const i = p * 4;
          if (mask[p] || !this.match(d, i, sr, sg, sb, tol2)) break;
          mask[p] = 1; n++; sumL += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (y > 0) { const ok = !mask[p - w] && this.match(d, i - w * 4, sr, sg, sb, tol2); if (ok && !upOpen) { stack.push(cx, y - 1); upOpen = true; } else if (!ok) upOpen = false; }
          if (y < h - 1) { const ok = !mask[p + w] && this.match(d, i + w * 4, sr, sg, sb, tol2); if (ok && !downOpen) { stack.push(cx, y + 1); downOpen = true; } else if (!ok) downOpen = false; }
        }
      }
      return { mask, meanL: n ? sumL / n : 128 };
    },
    match(d, i, r, g, b, tol2) { const dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b; return dr * dr + dg * dg + db * db <= tol2; },

    render() {
      if (!this.orig) return;
      if (this.showOriginal || !this.layers.length) { this.ctx.putImageData(this.orig, 0, 0); return; }
      const out = new ImageData(new Uint8ClampedArray(this.orig.data), this.w, this.h);
      const o = out.data, d = this.orig.data;
      this.layers.forEach(L => {
        const c = Sim.hexToRgb(L.color); const m = L.mask; const mean = L.meanL || 128;
        for (let p = 0; p < m.length; p++) {
          if (!m[p]) continue; const i = p * 4;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const k = Math.pow(lum / mean, 1.1);   // conserva luces y sombras
          o[i] = c.r * k; o[i + 1] = c.g * k; o[i + 2] = c.b * k;
        }
      });
      this.ctx.putImageData(out, 0, 0);
    },

    undo() { this.layers.pop(); this.render(); },
    clear() { this.layers = []; this.render(); },
    download() {
      const a = document.createElement("a"); a.download = "mi-pared-floripaint.png";
      a.href = this.canvas.toDataURL("image/png"); a.click();
    },
    hexToRgb(hex) { const n = parseInt(hex.replace("#", ""), 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }; }
  };
  window.Sim = Sim;
})();
