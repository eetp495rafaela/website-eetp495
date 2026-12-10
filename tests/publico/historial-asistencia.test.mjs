import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filtrarHistorialAsistencia, detalleHistorialAsistencia } from "../../assets/js/historial-asistencia-core.mjs";

const alumno = { id: "a@example.org", correo: "a@example.org", nombreCompleto: "Alumno Actual" };
const homonimo = { id: "b@example.org", correo: "b@example.org", nombreCompleto: "Alumno Actual" };
const reg = (alumnoId, estado, extra = {}) => ({ alumnoId, alumnoNombre: "Alumno Actual", estado, ...extra });
const clase = (id, cursoId, fecha, registros, extra = {}) => ({
  id, cursoId, cursoNombre: cursoId, fecha, registros, estado: "ACTIVA", tipoHorario: "TALLER", cicloLectivo: 2027, ...extra
});
const antes = clase("a","2C","2027-03-15",[reg(alumno.id,"AUSENTE"),reg(homonimo.id,"PRESENTE")],{grupoTaller:"G1"});
const despues = clase("b","2D","2027-04-15",[reg(alumno.id,"PRESENTE"),reg(alumno.id,"PRESENTE")],{grupoTaller:"G2"});
const datos = [antes,despues,antes,clase("c","2D","2027-04-16",[reg(homonimo.id,"AUSENTE")]),
  clase("d","2D","2026-04-16",[reg(alumno.id,"AUSENTE")],{cicloLectivo:2026}),
  clase("e","2D","2027-04-16",[reg(alumno.id,"AUSENTE")],{estado:"ANULADA"}),
  clase("f","2D","2027-04-16",[reg(alumno.id,"AUSENTE")],{tipoHorario:"EDUCACION_FISICA"}),
  clase("g","2D","2027-04-17",[reg(alumno.id,"AUSENTE")],{cicloLectivo:2026})];
const opciones = { cicloLectivo:2027, tipo:"TALLER", desde:"2027-03-01", hasta:"2027-12-20" };
test("Traslado entre divisiones, sin duplicar ni incluir otros alumnos", () => {
  const resultado = filtrarHistorialAsistencia(datos,[alumno],opciones);
  assert.equal(resultado.length,2);
  assert.deepEqual(resultado.flatMap(x=>x.registros.map(r=>r.estado)),["AUSENTE","PRESENTE"]);
  assert.ok(resultado.every(x=>x.registros.length===1 && x.registros[0].alumnoId===alumno.id));
});
test("Detalle conserva curso y grupo original", () => {
  assert.deepEqual(detalleHistorialAsistencia(datos,alumno,opciones).map(x=>x.origen),["2C · G1","2D · G2"]);
});
test("Traslado entre grupos del mismo curso", () => {
  const mismo = {...despues,cursoId:"2C",cursoNombre:"2C"};
  assert.deepEqual(detalleHistorialAsistencia([antes,mismo],alumno,opciones).map(x=>x.origen),["2C · G1","2C · G2"]);
});
test("No altera clases ni nóminas originales", () => {
  const copia = JSON.stringify(datos);
  filtrarHistorialAsistencia(datos,[alumno],opciones);
  assert.equal(JSON.stringify(datos),copia);
});
test("Homónimos separados y nómina vacía", () => {
  assert.equal(filtrarHistorialAsistencia(datos,[homonimo],opciones).length,2);
  assert.equal(filtrarHistorialAsistencia(datos,[],opciones).length,0);
});
test("Período, ciclo, tipo, estado y registros inválidos", () => {
  assert.equal(filtrarHistorialAsistencia(datos,[alumno],{...opciones,desde:"2027-04-01"}).length,1);
  assert.equal(filtrarHistorialAsistencia(datos,[alumno],{...opciones,desde:"2028-01-01"}).length,0);
  assert.equal(filtrarHistorialAsistencia([clase("x","2C","2027-04-01",[reg(alumno.id,"OTRO")])],[alumno],opciones).length,0);
  assert.equal(filtrarHistorialAsistencia([{...antes,cicloLectivo:undefined}],[alumno],opciones).length,1);
});
test("Legado: correo explícito, nunca coincidencia exclusiva de nombre", () => {
  const legado = clase("x","2C","2027-03-01",[{alumnoCorreo:" A@EXAMPLE.ORG ",estado:"TARDE"},{alumnoNombre:alumno.nombreCompleto,estado:"AUSENTE"}]);
  assert.deepEqual(detalleHistorialAsistencia([legado],alumno,opciones).map(x=>x.estado),["TARDE"]);
});
test("No sustituir un ID ajeno o contradictorio por un correo coincidente", () => {
  const datos = [clase("x","2C","2027-03-01",[reg(homonimo.id,"TARDE",{alumnoCorreo:alumno.correo}),reg(alumno.id,"AUSENTE",{estudianteId:homonimo.id})])];
  assert.equal(filtrarHistorialAsistencia(datos,[alumno],opciones).length,0);
});
test("Docente: el núcleo no inventa asistencia de clases no suministradas", () => {
  assert.equal(detalleHistorialAsistencia([despues],alumno,opciones).length,1);
  assert.equal(detalleHistorialAsistencia(datos,alumno,opciones).length,2);
});
test("Integración: tres portales comparten núcleo y conservan consulta autorizada de docentes", () => {
  for (const archivo of ["sira-admin.js","situacion-asistencia-gestion.js","situacion-asistencia-docente.js"]) {
    const fuente = readFileSync(new URL("../../assets/js/"+archivo, import.meta.url),"utf8");
    assert.ok(fuente.includes("const historial = filtrarHistorialAsistencia(asistencias, nomina"));
    assert.ok(fuente.includes("const registros = detalleHistorialAsistencia(asistencias"));
    assert.ok(fuente.includes("Curso / grupo de origen"));
    if (archivo.includes("docente")) {
      assert.ok(fuente.includes('where("docenteCorreo", "==", correoDocente)'));
      assert.ok(fuente.includes('where("docenteTitularCorreo", "==", correoDocente)'));
      assert.ok(fuente.includes("tus clases autorizadas"));
    }
  }
});
