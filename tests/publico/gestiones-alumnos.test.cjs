const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const html = read("alumnos/index.html");
const adapter = read("assets/js/portales/alumnos-2027.js");
const security = read("assets/js/proteger-portal.js");
const id = "gestiones-alumnos-2027";
const documents = [
  ["Ficha Médica", "https://drive.google.com/file/d/1QAReJpriz_soWRIXkQws2yB5mWMhp0m9/view?usp=drive_link"],
  ["Ficha Adhesión Familiar", "https://drive.google.com/file/d/193aufutUBlVOcAP_9xi4OnEjOJQ8qWKX/view?usp=drive_link"],
  ["Ficha Rematriculación", "https://drive.google.com/file/d/1SuIa4MYpT8exBNDDPa0ugqhUYATPMtjU/view?usp=sharing"],
];
const section = html.match(/<section\b[^>]*id="gestiones-alumnos-2027"[^>]*>[\s\S]*?<\/section>/)?.[0];

test("Gestiones Alumnos: único acceso interno en Recursos, panel y metadatos coherentes", () => {
  const recursos = html.match(/<span>Recursos<\/span\s*>[\s\S]*?<\/div>\s*<\/div>\s*<\/nav>/)?.[0];
  assert.ok(recursos);
  assert.equal((html.match(/href="#gestiones-alumnos-2027"/g) || []).length, 1);
  assert.match(recursos, /href="#gestiones-alumnos-2027"\s+class="nav-item"\s+data-tool="#gestiones-alumnos-2027"/);
  assert.ok(section);
  assert.match(section, /data-portal-panel="gestiones-alumnos-2027"\s+hidden=""/);
  assert.match(adapter, /"gestiones-alumnos-2027":\s*\[\s*"Gestiones Alumnos"/);
  assert.match(html, /src="\.\.\/assets\/js\/portales\/alumnos-2027\.js\?v=gestiones-20261230"/);
});

test("Gestiones Alumnos: las tres tarjetas abren los PDF exactos con aislamiento de la pestaña", () => {
  const links = [...section.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, documents.length);
  for (let i = 0; i < documents.length; i++) {
    const [label, url] = documents[i];
    const [, attrs, body] = links[i];
    assert.ok(attrs.includes('href="' + url + '"'));
    assert.match(attrs, /class="p27-pdf-card"/);
    assert.match(attrs, /target="_blank"/);
    assert.match(attrs, /rel="noopener noreferrer"/);
    assert.ok(attrs.includes('aria-label="Abrir documento: ' + label + '"'));
    assert.ok(body.includes("<h3>" + label + "</h3>"));
    assert.match(body, /fa-file-pdf/);
    assert.match(body, /Documento institucional/);
  }
});

test("Gestiones Alumnos: acceso de todo alumno autorizado, sin restricciones de año ni Cursada Completa", () => {
  assert.match(html, /<body data-sesion-bloqueada="true" data-rol-permitido="ALUMNO"/);
  assert.doesNotMatch(section, /data-(curso|grupo|ciclo|role-hidden)|CURSADA COMPLETA/i);
  const begin = security.indexOf("function ajustarVistaPortalAlumno(");
  const end = security.indexOf("\nfunction mostrarDatosUsuario(", begin);
  assert.ok(begin >= 0 && end > begin);
  const hidden = [];
  const ctx = { normalizarValorComparacion:v=>String(v||"").trim().toUpperCase(), ocultarElementoPortalAlumno:x=>hidden.push(x), console:{log(){}} };
  vm.runInNewContext(security.slice(begin,end) + '\najustarVistaPortalAlumno({situacionRevista:"CURSADA COMPLETA"}, "ALUMNO");',ctx);
  assert.ok(hidden.includes("#horarios"));
  assert.ok(hidden.includes("#mis-docentes-alumno"));
  assert.ok(hidden.includes("#mis-companeros-alumno"));
  assert.ok(hidden.every(s => !s.includes(id)));
  assert.doesNotMatch(adapter, /firebase|firestore|fetch\s*\(/i);
});

test("Gestiones Alumnos: estilo compartido, responsive, contraste y manual de usuario", () => {
  const css = read("assets/css/portales/gestiones-elegantes-2027.css");
  const theme = read("assets/css/portales/tema-portales-2027.css");
  assert.match(html, /gestiones-elegantes-2027\.css\?v=29/);
  assert.match(css, /:is\(body\.portal-docentes-2027 #gestiones-docentes-2027, body\.portal-alumnos-2027 #gestiones-alumnos-2027\) \.p27-pdf-card/);
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 700px\)\s*\{\s*body\.portal-alumnos-2027 #gestiones-alumnos-2027 \.p27-pdf-grid\s*\{\s*grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(theme, /html\[data-public-theme="dark"\] body\.portal-alumnos-2027 #gestiones-alumnos-2027\s*\.p27-pdf-grid \.p27-pdf-card\s*\{/);
  const manual = read("docs/MANUAL_USUARIO_PORTAL_2027.md");
  assert.match(manual, /## Gestiones Alumnos/);
  for (const [label] of documents) assert.ok(manual.includes(label));
});

test("Gestiones Alumnos: navegación real del adaptador, hash, selección de menú y retorno a Inicio", () => {
  const events = {};
  const make = (attrs = {}) => {
    const handlers = {}, classes = new Set();
    return {
      attrs: {...attrs}, dataset: {}, style: {}, hidden: false, textContent: "",
      classList: {
        contains: x => classes.has(x),
        remove: x => classes.delete(x),
        toggle: (x, active) => active ? classes.add(x) : classes.delete(x),
      },
      addEventListener: (e, f) => { handlers[e] = f; },
      emit: e => handlers[e]?.({preventDefault(){}}),
      setAttribute(k, v){ this.attrs[k] = v; },
      getAttribute(k){ return this.attrs[k] ?? null; },
      hasAttribute(k){ return k in this.attrs; },
      querySelector: () => null,
    };
  };
  const panels = ["horarios","mis-docentes-alumno","mis-companeros-alumno","documentacion-academica","examenes","mesas-examen-alumno",id];
  const nodes = Object.fromEntries(["home-panel","view-title","view-description","breadcrumb-role","current-year","sidebar","sidebar-overlay","sidebar-toggle","module-search",...panels].map(n=>[n,make()]));
  for (const name of panels) nodes[name].dataset.portalPanel = name;
  const links = Object.fromEntries(["inicio",...panels].map(name=>[name,make({href:"#"+name})]));
  const document = {
    addEventListener(){},
    querySelector(selector){
      if (selector.startsWith("#legacy-sections [data-portal-panel=")) return nodes[selector.split('"')[1]];
      if (selector.startsWith('#side-nav [href="#')) return links[selector.split('"')[1].slice(1)];
      return nodes[selector.slice(1)] ?? null;
    },
    querySelectorAll(selector){
      if (selector === "#side-nav [data-tool]") return Object.values(links);
      if (selector === "#legacy-sections [data-portal-panel]") return panels.map(p=>nodes[p]);
      return [];
    }
  };
  let hash = "#inicio";
  const location = {get hash(){return hash},set hash(v){hash=v;events.hashchange?.();}};
  const fake = {document,location,history:{replaceState(_,__,v){hash=v}},CSS:{escape:s=>s},MutationObserver:class{observe(){}},window:{addEventListener(e,f){events[e]=f},scrollTo(){}},console};
  vm.runInNewContext(adapter, fake);
  assert.equal(nodes["home-panel"].hidden,false);
  links[id].emit("click");
  assert.equal(hash,"#"+id);
  assert.equal(nodes[id].hidden,false);
  assert.equal(nodes["home-panel"].hidden,true);
  assert.equal(nodes["view-title"].textContent,"Gestiones Alumnos");
  assert.equal(links[id].classList.contains("is-active"),true);
  assert.ok(panels.filter(n=>n!==id).every(n=>nodes[n].hidden));
  assert.equal(nodes["sidebar-toggle"].attrs["aria-expanded"],"false");
  links.inicio.emit("click");
  assert.equal(nodes["home-panel"].hidden,false);
  assert.equal(nodes[id].hidden,true);
  location.hash="#"+id;
  assert.equal(nodes[id].hidden,false);
});

test("Gestiones Alumnos: contraste AA de título y subtítulo en ambos temas y hover", () => {
  const lum = h => h.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
  const contrast = (a,b) => (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const css=read("assets/css/portales/gestiones-elegantes-2027.css");
  const theme=read("assets/css/portales/tema-portales-2027.css");
  assert.match(css, /#gestiones-alumnos-2027 \.p28-doc-subtitle\s*\{\s*color: #405a77/);
  assert.match(theme, /#gestiones-alumnos-2027\s*\.p27-pdf-grid \.p28-doc-subtitle\s*\{\s*color: #c7ddf5/);
  for (const [fg,bg] of [["112b5a","f8fbff"],["112b5a","eaf5ff"],["405a77","f8fbff"],["405a77","eaf5ff"],["e9f4ff","203750"],["e9f4ff","294663"],["c7ddf5","192d46"],["c7ddf5","294663"]]) assert.ok(contrast(fg,bg)>=4.5, fg+"/"+bg);
});
