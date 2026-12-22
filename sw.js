/* PWA E.E.T.P. N° 495.
 * Política inicial: caché exclusivamente de una pantalla pública de error de red.
 * No cachear portales, HTML de acceso, scripts, APIs, documentos ni datos de usuario.
 * No activar anticipadamente el worker: esperar el cierre de los clientes anteriores.
 */
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = "eetp495-pwa-offline:" + SCOPE.href + ":";
// Incrementar esta revisión en cada publicación institucional que deba anunciarse.
const CACHE_NAME = CACHE_PREFIX + "v3";
const OFFLINE = new URL("offline.html", SCOPE).href;
const ROUTES = new Set([
  "", "index.html", "login.html",
  ...["admin", "alumnos", "docentes", "docentes-apoyo", "gestion"].flatMap(
    (role) => [role, role + "/", role + "/index.html"]
  ),
  ...["calendario", "escuela", "inscripciones", "novedades", "plan-estudios", "proyectos"]
    .map((page) => "vista-2027/" + page + ".html")
]);

function isInstitutionalNavigation(request) {
  if (request.method !== "GET" || request.mode !== "navigate") return false;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return false;
  return ROUTES.has(url.pathname.slice(SCOPE.pathname.length));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // Offline.html es un recurso estático sin datos ni cookies de usuario.
    const response = await fetch(OFFLINE, {
      cache: "no-store",
      credentials: "omit",
      redirect: "error"
    });
    if (!response.ok || !response.headers.get("Content-Type")?.includes("text/html")) {
      throw new Error("No se pudo preparar la pantalla sin conexión.");
    }
    const cache = await caches.open(CACHE_NAME);
    await cache.put(OFFLINE, response);
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) =>
      name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME
    ).map((name) => caches.delete(name)));
  })());
});

self.addEventListener("fetch", (event) => {
  // El resto de solicitudes sigue su curso normal, incluso Firebase/OAuth,
  // operaciones de escritura, PDF, archivos externos y recursos estáticos.
  if (!isInstitutionalNavigation(event.request)) return;
  event.respondWith((async () => {
    try {
      // Las navegaciones institucionales siempre consultan la red.
      // No se guardan respuestas dinámicas ni se sirven páginas privadas offline.
      return await fetch(event.request, { cache: "no-store" });
    } catch {
      try {
        const cache = await caches.open(CACHE_NAME);
        const offline = await cache.match(OFFLINE);
        if (offline) return offline;
      } catch {
        // Si el almacenamiento no está disponible, no recurrir a datos privados.
      }
      return new Response("Sin conexión. Volvé a intentar cuando tengas Internet.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
