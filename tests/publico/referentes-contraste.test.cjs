const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"../..");
const css = fs.readFileSync(path.join(root,"assets/css/portal-admin.css"),"utf8");
const html = fs.readFileSync(path.join(root,"admin/index.html"),"utf8");
const luminancia = hex => {
  const rgb = hex.match(/../g).map(v => parseInt(v,16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
};
for (const estado of ["activo","inactivo"]) {
  test(`Referentes: ${estado} conserva colores y contraste AA solo en el modal oscuro`,()=>{
    const base = css.match(new RegExp(String.raw`\.estado-${estado}\s*\{\s*color: #([a-f0-9]{6});\s*background: #([a-f0-9]{6});`, "i"));
    const ajuste = css.match(new RegExp(String.raw`html\[data-public-theme="dark"\] body\.portal-soporte-2027\s*\.swal2-popup\.modal-gestion-referente-admin #estadoAsignacionReferente \.estado\.estado-${estado}\s*\{\s*color: #([a-f0-9]{6}) !important;\s*background: #([a-f0-9]{6}) !important;`, "i"));
    assert.ok(base,"paleta de tabla existente");
    assert.ok(ajuste,"regla específica que prevalece sobre el texto genérico de SweetAlert2");
    assert.deepEqual(ajuste.slice(1),base.slice(1));
    const colores=ajuste.slice(1).map(luminancia);
    assert.ok((Math.max(...colores)+.05)/(Math.min(...colores)+.05)>=4.5);
    assert.match(html,/portal-admin\.css\?v=asignacion-masiva-20261228/);
  });
}
