/* Floriapp · permite abrir la app sin conexión */
const CACHE = "floriapp-v23";
const FILES = ["./", "index.html", "css/styles.css?v=19", "css/catalogo.css?v=22", "js/data.js", "js/store.js?v=21", "js/simulador.js", "js/asistente.js", "js/datos.js?v=17", "js/productos-fotos.js?v=21", "js/app.js?v=23", "js/admin.js", "js/flotantes.js", "img/productos/tipo-a.png", "img/productos/tipo-b.png", "img/productos/tipo-c.png", "img/productos/florimanto.png", "img/productos/esmalte-brillante.png", "img/flori-flotante.png", "vendor/supabase/supabase.js", "manifest.json", "img/flori.png", "img/logo-encabezado.png", "vendor/fonts/poppins-900-italic-latin.woff2", "img/logo.jpg", "img/mascota-192.png", "img/mascota-512.png", "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); return r; }).catch(() => caches.match(e.request)));
});
