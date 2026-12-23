const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const admin = read("assets/js/admin.js");
const old = "Lengua Extranjera: Inglés";
const current = "Inglés Técnico";

test("5° año conserva el identificador histórico del catálogo", () => {
  const code = admin.match(/function crearIdEspacioCurricular\(anio, nombre\) \{[\s\S]*?\n\}/)[0];
  const id = vm.runInNewContext(code + "\ncrearIdEspacioCurricular");
  assert.equal(id(5, current), "5-lengua-extranjera-ingles");
  assert.equal(id(5, old), "5-lengua-extranjera-ingles");
  assert.equal(id(6, current), "6-ingles-tecnico");
  for (let i = 1; i <= 4; i++) {
    assert.equal(id(i, old), i + "-lengua-extranjera-ingles");
  }
});

test("catálogo e información pública coinciden sin modificar otras materias", () => {
  const planCode = admin.match(/const PLAN_ESTUDIOS_INICIAL = \[[\s\S]*?\n\];/)[0];
  const plan = vm.runInNewContext(planCode + "\nPLAN_ESTUDIOS_INICIAL");
  const publicContext = { window: {} };
  vm.runInNewContext(read("vista-2027/assets/js/curriculum-data.js"), publicContext);
  for (let i = 1; i <= 6; i++) {
    const expected = i <= 4 ? old : current;
    const excluded = i <= 4 ? current : old;
    const actual = plan.filter((item) => item.anio === i);
    const publicItems = publicContext.window.EETP_CURRICULUM.find((item) => item.number === i).items;
    for (const items of [actual.map((item) => item.nombre), Array.from(publicItems, (item) => item.name)]) {
      assert.equal(items.filter((name) => name === expected).length, 1);
      assert.equal(items.includes(excluded), false);
    }
  }
});
