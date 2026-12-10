const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const fuente = fs.readFileSync(path.join(__dirname, "../../assets/js/contactos-institucionales.js"), "utf8");
const inicio = fuente.indexOf("function escaparHtmlAgenda_(");
const fin = fuente.indexOf("async function generarAgendaContactosImprimible_", inicio);
assert.ok(inicio >= 0 && fin > inicio);
const { agruparContactosAgenda_, construirHtmlAgenda_, etiquetasImprimiblesAgenda_ } = new Function("window", "URL",
  'function normalizarCorreo(v){return String(v||"").trim().toLowerCase()}\n' +
  fuente.slice(inicio, fin) + "\nreturn {agruparContactosAgenda_,construirHtmlAgenda_,etiquetasImprimiblesAgenda_};"
)({ location: { href: "https://example.org/admin/index.html" } }, URL);
const contacto = (nombre, etiquetas, correo) => ({
  nombreCompleto: nombre, correo: correo || nombre + "@example.org", dni: "12345678", etiquetasContacto: etiquetas
});
const contactos = [
  contacto("Ana", ["PrimeroA"]), contacto("Beto", ["PrimeroB"]),
  contacto("Caro", ["PrimeroA", "PrimeroB"]), contacto("Dani", ["SegundoA"]),
  contacto("Excluido", ["PrimeroA"], "soportetecnico.tec495@gmail.com")
];
const reunion = { esReunion: true, fecha: "2026-12-09", horario: "14:30", lugar: "Sala", motivo: "Reunión" };
const secciones = html => html.match(/<main>[\s\S]*?<\/main>/g) || [];
test("Todos conserva una sola planilla y excluye cuentas técnicas", () => {
  const html = construirHtmlAgenda_(contactos);
  assert.equal(secciones(html).length, 1);
  assert.equal((html.match(/class="fila-persona"/g)||[]).length, 4);
  assert.ok(!html.includes("Excluido"));
});
test("Una etiqueta conserva una sola planilla con sus destinatarios", () => {
  const html = construirHtmlAgenda_(contactos, {...reunion, etiquetas: ["PrimeroA"]});
  assert.equal(secciones(html).length, 1);
  assert.ok(html.includes("Ana@example.org") && html.includes("Caro@example.org"));
  assert.ok(!html.includes("Beto@example.org") && !html.includes("Dani@example.org"));
});
test("Dos etiquetas separadas, docente compartido en ambas", () => {
  const html = construirHtmlAgenda_(contactos, {...reunion, etiquetas: ["PrimeroA","PrimeroB"]});
  const [a,b,...resto] = secciones(html);
  assert.equal(resto.length,0);
  assert.ok(a.includes("Departamento/Curso: PrimeroA") && b.includes("Departamento/Curso: PrimeroB"));
  assert.ok(a.includes("Ana@example.org") && !a.includes("Beto@example.org"));
  assert.ok(b.includes("Beto@example.org") && !b.includes("Ana@example.org"));
  assert.ok([a,b].every(x=>x.includes("Caro@example.org") && !x.includes("Dani@example.org") && !x.includes("Excluido")));
  assert.ok([a,b].every(x=>x.includes("14:30") && x.includes("Sala") && x.includes("CONSTANCIA") && x.includes("ESCUELA")));
  assert.ok(html.includes("@media print{main+main{break-before:page;page-break-before:always}"));
  assert.equal((html.match(/<!doctype html>/g)||[]).length,1);
});
test("Normalización y rechazo de opciones inexistentes", () => {
  assert.equal(agruparContactosAgenda_(contactos,["primeroa"," PrimeroA "]).length,1);
  assert.throws(()=>agruparContactosAgenda_(contactos,["inexistente"]));
});
test("Selección múltiple sin reunión y controles de selección", () => {
  const html = construirHtmlAgenda_(contactos,{esReunion:false,etiquetas:["SegundoA","PrimeroB"]});
  assert.equal(secciones(html).length,2);
  assert.ok(!html.includes("Fecha de reunión:"));
  assert.ok(fuente.includes('casilla.type = "checkbox"') && fuente.includes("setCustomValidity") && fuente.includes("etiquetasMarcadas"));
  assert.ok(!fuente.includes("selectorEtiqueta"));
});

test("Cursos en orden escolar exacto y demás etiquetas alfabéticas al final", () => {
  const esperado = [
    "PrimeroA","PrimeroB","PrimeroC","PrimeroD","PrimeroE",
    "SegundoA","SegundoB","SegundoC","SegundoD",
    "TerceroA","TerceroB","TerceroC",
    "CuartoA","CuartoB","CuartoC",
    "QuintoA","QuintoB","QuintoC",
    "SextoA","SextoB","SextoC",
    "Administracion","Artistica","Concejo","Docentes","Tutores"
  ];
  const mezcladas = [...esperado].reverse();
  assert.deepEqual(etiquetasImprimiblesAgenda_([contacto("Prueba", mezcladas)]), esperado);
});
test("Solo etiquetas presentes; orden escolar sin distinguir mayúsculas", () => {
  const datos = [contacto("Prueba", ["Tutores","cuartoB","PrimeroE","Administracion","PRIMEROE"])];
  assert.deepEqual(etiquetasImprimiblesAgenda_(datos), ["PrimeroE","cuartoB","Administracion","Tutores"]);
});
test("El PDF respeta orden escolar y categorías, sin importar orden de selección", () => {
  const datos = [contacto("Prueba", ["CuartoA","PrimeroB","Tutores","Administracion"])];
  const html = construirHtmlAgenda_(datos, { esReunion:false, etiquetas:["Tutores","CuartoA","Administracion","PrimeroB"] });
  assert.deepEqual(secciones(html).map(x=>x.match(/Departamento\/Curso: ([^<]+)/)[1]), ["PrimeroB","CuartoA","Administracion","Tutores"]);
});
