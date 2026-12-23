const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const css = read('assets/css/portales/soporte-2027.css').replace(/\/\*[\s\S]*?\*\//g, '');
const html = read('admin/index.html');

function blocks(source, selector) {
  const result = [];
  let index = 0;
  while ((index = source.indexOf(selector, index)) !== -1) {
    const open = source.indexOf('{', index + selector.length);
    if (source.slice(index + selector.length, open).trim()) {
      index += selector.length;
      continue;
    }
    let depth = 1;
    let end = open + 1;
    for (; end < source.length && depth; end++) {
      if (source[end] === '{') depth++;
      if (source[end] === '}') depth--;
    }
    assert.equal(depth, 0);
    result.push(source.slice(open + 1, end - 1));
    index = end;
  }
  return result;
}

const tablet = blocks(css, '@media (max-width: 980px)').at(-1);
const phone = blocks(css, '@media (max-width: 620px)').at(-1);
const header = '#documentacion-academica > .panel-info > .encabezado-listado';
const actions = '#documentacion-academica .acciones-cabecera-documentacion-admin';

test('Soporte: al apilar la cabecera, no se reserva una altura de 520px', () => {
  assert.match(blocks(css, header + ' > div:first-child')[0], /flex:\s*1 1 520px/);
  assert.match(blocks(tablet, header + ' > div:first-child')[0], /flex:\s*0 1 auto/);
  assert.match(blocks(tablet, header + ' > div:first-child')[0], /width:\s*100%/);
  assert.ok(blocks(css, '@media (max-width: 980px)').some(b => blocks(b, header).some(s => /flex-direction:\s*column/.test(s))));
});

test('Soporte: acciones de igual ancho, una por fila hasta 620px y texto adaptable', () => {
  assert.match(blocks(css, actions).find(b => /width:\s*min\(100%, 440px\)/.test(b)), /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(blocks(phone, actions)[0], /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(blocks(tablet, actions + ' .btn-accion')[0], /white-space:\s*normal/);
  assert.match(blocks(tablet, actions + ' .btn-accion')[0], /overflow-wrap:\s*anywhere/);
});

test('Soporte: resultados con desplazamiento horizontal contenido', () => {
  const table = blocks(tablet, '#documentacion-academica > .panel-info > .tabla-contenedor')[0];
  assert.match(table, /max-width:\s*100%/);
  assert.match(table, /min-width:\s*0/);
  assert.match(table, /overflow-x:\s*auto/);
});

test('Soporte: se mantienen los controles y la referencia al CSS versionado', () => {
  const panel = html.match(/<section\b[^>]*id="documentacion-academica"[\s\S]*?<\/section>/)?.[0];
  assert.ok(panel);
  for (const id of ['btnAbrirCargaDocumentacionAdmin','btnCargarDocumentacionAdmin','panelCargaDocumentacionAdmin','btnCancelarCargaDocumentacionAdmin','btnSubirDocumentoCargaAdmin','filtroCursoDocumentacion','filtroTipoDocumentacion','filtroEspacioDocumentacion','cuerpoTablaDocumentacionAdmin']) {
    assert.ok(panel.includes('id="' + id + '"'), id);
  }
  assert.match(panel, /<div class="tabla-contenedor">\s*<table class="tabla-usuarios tabla-documentacion-academica">/);
  assert.match(html, /soporte-2027\.css\?v=[^"\s]+/);
});
