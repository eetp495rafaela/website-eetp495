const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const cssPath = "assets/css/portales/responsive-pwa-2027.css";
const css = fs.readFileSync(path.join(root, cssPath), "utf8");
const pages = [
  "index.html", "login.html", "docentes/index.html", "docentes-apoyo/index.html",
  "alumnos/index.html", "admin/index.html", "gestion/index.html",
  "vista-2027/calendario.html", "vista-2027/escuela.html",
  "vista-2027/inscripciones.html", "vista-2027/novedades.html",
  "vista-2027/plan-estudios.html", "vista-2027/proyectos.html"
];
for (const page of pages) {
  test(`${page}: carga la capa móvil y conserva las excepciones específicas al final del head`, () => {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const head = html.split("</head>")[0];
    const href = `${page.includes("/") ? "../" : ""}${cssPath}?v=1`;
    assert.equal(head.split(href).length, 2);
    const links = [...head.matchAll(/<link\b[^>]*>/g)].map(x => x[0]).filter(x => /rel=["']stylesheet["']/.test(x));
    const mobileIndex = links.findIndex(link => link.includes(href));
    assert.ok(mobileIndex >= 0, "la capa móvil debe ser una hoja de estilos");
    if (page === "admin/index.html") {
      // La capa de Egresados, aprobada el 26/12, conserva su precedencia específica.
      // Se admiten únicamente las dos excepciones específicas aprobadas.
      assert.equal(links.length - mobileIndex - 1, 2);
      assert.match(links.at(-2), /href="\.\.\/assets\/css\/portales\/preceptoria-asignaciones\.css\?v=[\w.-]+"/);
      assert.ok(fs.existsSync(path.resolve(root, "assets/css/portales/preceptoria-asignaciones.css")));
      assert.match(links.at(-1), /href="\.\.\/assets\/css\/portales\/egresados-admin\.css\?v=[\w.-]+"/);
      assert.ok(fs.existsSync(path.resolve(root, "assets/css/portales/egresados-admin.css")));
    } else {
      assert.equal(mobileIndex, links.length - 1);
    }
    assert.ok(fs.existsSync(path.resolve(root, path.dirname(page), href.split("?")[0])));
    assert.match(head, /name=["']viewport["']/);
    assert.doesNotMatch(head, /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[,"']|$)/i);
  });
}

test("la capa está limitada a móviles y no modifica colores, permisos ni visibilidad", () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(rules, /^\s*@media \(max-width: 770px\) \{/);
  assert.doesNotMatch(rules, /(?:^|[;{])\s*(?:display|visibility|pointer-events|color|background|overflow|opacity)\s*:/m);
  assert.doesNotMatch(rules, /\[hidden\]|\[disabled\]/);
  assert.match(rules, /:not\(table \*\)\s*\{\s*font-size: 16px/);
  assert.match(rules, /min-width: 44px;\s*min-height: 44px;/);
  assert.match(rules, /env\(safe-area-inset-bottom, 0px\)/);
});

test("el ingreso móvil compacto conserva el formulario, el contacto y el escritorio", () => {
  const pathCss = "assets/css/portales/login-movil-pwa-2027.css";
  const mobile = fs.readFileSync(path.join(root, pathCss), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(mobile, /^\s*@media \(max-width: 770px\) \{/);
  const html = fs.readFileSync(path.join(root, "login.html"), "utf8");
  assert.ok(html.includes(pathCss + "?v=1"));
  assert.match(mobile, /\.login-story\s*\{\s*min-height: 0;/);
  assert.match(mobile, /\.login-float\s*\{\s*position: static;/);
  assert.match(mobile, /\.btn-acceso-estudiantes\s*\{\s*white-space: normal;/);
  assert.match(mobile, /\.mensaje-login:empty/);
  assert.match(html, /id="contacto-institucional"/);
  assert.match(html, /id="btnGoogle"/);
  assert.match(html, /id="mantenerSesionPersonal"/);
  for (const page of pages.filter(p => p !== "login.html")) {
    assert.ok(!fs.readFileSync(path.join(root, page), "utf8").includes(pathCss));
  }
});
