const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const pages = [
  "admin/index.html",
  "gestion/index.html",
  "docentes/index.html",
  "docentes-apoyo/index.html",
  "alumnos/index.html"
];
const login = read("login.html");
const manualPattern = /href="(assets\/pdfs\/Manual_Usuario_Completo_Portal_EETP495_2027\.pdf\?v=[^"]+)"/;
const loginHref = login.match(manualPattern)?.[1];

test("el login conserva un único acceso versionado al PDF institucional", () => {
  assert.ok(loginHref);
  assert.equal((login.match(new RegExp(manualPattern.source, "g")) || []).length, 1);
  const pdf = fs.readFileSync(path.join(root, loginHref.split("?")[0]));
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
});

for (const page of pages) {
  test(page + ": acceso al mismo manual, encima de Sitio público y fuera de la navegación interna", () => {
    const html = read(page);
    const aside = html.match(/<aside\b[^>]*id="sidebar"[\s\S]*?<\/aside>/)?.[0];
    assert.ok(aside);
    const footer = aside.slice(aside.indexOf('<div class="side-footer">'));
    assert.ok(footer.startsWith('<div class="side-footer">'));
    const links = [...footer.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/g)];
    const manual = links.filter(link => link[2].includes("Manual de Usuario"));
    assert.equal(manual.length, 1);
    assert.equal((html.match(/Manual_Usuario_Completo_Portal_EETP495_2027\.pdf/g) || []).length, 1);
    assert.ok(manual[0][1].includes('href="../' + loginHref + '"'));
    assert.match(manual[0][1], /class="manual-usuario-link"/);
    assert.ok(html.includes('portal-maqueta.css?v=manual-20261224'));
    assert.match(manual[0][1], /target="_blank"/);
    assert.match(manual[0][1], /rel="noopener noreferrer"/);
    assert.match(manual[0][1], /aria-label="Manual de Usuario \(se abre en una nueva pestaña\)"/);
    assert.doesNotMatch(manual[0][1], /data-(tool|vista|original-card)|class="nav-item/);
    const publicLink = links.find(link => link[2].includes("Sitio público"));
    assert.ok(publicLink);
    assert.equal(links.indexOf(manual[0]) + 1, links.indexOf(publicLink));
    for (const base of ["https://example.test/", "https://example.test/website-eetp495/"]) {
      const href = manual[0][1].match(/href="([^"]+)"/)[1];
      assert.equal(new URL(href, new URL(page, base)).href, new URL(loginHref, base).href);
    }
  });
}

test("el enlace tiene área táctil, foco visible y contraste en ambos temas", () => {
  const css = read("vista-2027/assets/css/portal-maqueta.css");
  assert.match(css, /\.side-footer a\.manual-usuario-link\s*\{[^}]*min-height:\s*44px/);
  assert.match(css, /\.side-footer a\.manual-usuario-link:focus-visible\s*\{[^}]*outline:\s*2px solid currentColor/);
  assert.match(css, /html\[data-public-theme="dark"\] \.sidebar \.side-footer a\.manual-usuario-link:is\(:hover, :focus-visible\)\s*\{[^}]*background:\s*#264261;[^}]*color:\s*#fff;/);
  const luminance = (hex) => {
    const s = hex.match(/../g).map(x => parseInt(x, 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
  };
  const contrast = (a, b) => {
    const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (hi + 0.05) / (lo + 0.05);
  };
  for (const [fg, bg] of [["365a7a","ffffff"],["365a7a","f2f7fc"],["aec5dd","101f34"],["ffffff","264261"]]) {
    assert.ok(contrast(fg, bg) >= 4.5, fg + "/" + bg);
  }
});

test("Manual vigente: Documentación Académica, egresos y conectividad coinciden con los recorridos actuales", () => {
  const manual = read("docs/MANUAL_USUARIO_PORTAL_2027.md");
  const docente = read("docentes/index.html");
  const admin = read("admin/index.html");
  const egreso = read("assets/js/cambio-ciclo-estudiantes-admin.js");
  assert.match(manual, /Edición 5\.1 \| 30 de diciembre de 2026/);
  for (const label of ["Subir documentación", "Documentos disponibles", "Ver documentación cargada"]) {
    assert.ok(docente.includes(label), label);
    assert.ok(manual.includes(label), label);
  }
  for (const label of ["Ver Cursada Completa", "Marcar como Egresados", "Ver egresados"]) {
    assert.ok(admin.includes(label), label);
    assert.ok(manual.includes(label), label);
  }
  for (const label of ["Revertir egreso", "Sí, revertir egreso"]) {
    assert.ok(egreso.includes(label), label);
    assert.ok(manual.includes(label), label);
  }
  assert.match(manual, /Solo se permite pasar de EGRESADO a CURSADA COMPLETA \(ACTIVO\), no volver a CURSANDO/);
  assert.match(manual, /Confirmá que no se inició una Baja Global/);
  assert.match(manual, /sus movimientos y vínculos individuales; se conservan los registros oficiales compartidos/);
  assert.match(manual, /El sistema verifica que no queden registros individuales detectables/);
  assert.match(manual, /Todos los portales, incluido Si\.R\.A\., requieren Internet/);
  assert.match(manual, /No hay registro de asistencia sin conexión ni sincronización posterior/);
  assert.doesNotMatch(manual, /Preparar clases de hoy|Sincronizar pendientes|Ver asistencias locales/);
});
