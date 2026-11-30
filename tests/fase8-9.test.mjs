import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const arrel = new URL('../', import.meta.url);
const base = new URL('../js/', import.meta.url).href;
const llegir = (nom) => readFileSync(new URL(nom, arrel), 'utf8');
const mons = await import(`${base}mons.js?v=21`);

function elementFake(tag = 'div') {
  const classes = new Set();
  return {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    textContent: '',
    children: [],
    attributes: {},
    dataset: {},
    style: {},
    hidden: false,
    listeners: {},
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, forca) => {
        const posar = forca ?? !classes.has(c);
        if (posar) classes.add(c);
        else classes.delete(c);
      }
    },
    addEventListener(tipus, funcio) { (this.listeners[tipus] ??= []).push(funcio); },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(clau, valor) { this.attributes[clau] = String(valor); },
    getAttribute(clau) { return this.attributes[clau]; },
    querySelectorAll: () => [],
    querySelector: () => elementFake(),
    focus() {}
  };
}

function domFake() {
  const nodes = new Map();
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, elementFake());
      return nodes.get(id);
    },
    createElement: (tag) => elementFake(tag),
    createTextNode: (text) => ({ nodeType: 3, textContent: text }),
    querySelector: () => elementFake(),
    querySelectorAll: () => [],
    addEventListener() {},
    activeElement: null
  };
  return { nodes, document };
}

test('opcionsSelector retorna els tres mons en ordre, tots disponibles (fase 10.7)', () => {
  const actius = {
    phrasals: [true, false, false], irregulars: [false, true, false],
    connectors: [false, false, true], xyz: [true, false, false]
  };
  for (const [monActiu, esperat] of Object.entries(actius)) {
    const opcions = mons.opcionsSelector(monActiu);
    assert.equal(opcions.length, 3);
    assert.deepEqual(opcions.map((opcio) => opcio.id), ['phrasals', 'irregulars', 'connectors']);
    assert.deepEqual(opcions.map((opcio) => opcio.text), ['🦸 Phrasals', '🔁 Irregulars', '🔗 Connectors']);
    assert.deepEqual(opcions.map((opcio) => opcio.actiu), esperat);
    assert.deepEqual(opcions.map((opcio) => opcio.disponible), [true, true, true]);
  }
});

test('el selector pinta les opcions amb aria-pressed (cap món amb 🔜)', () => {
  const dom = domFake();
  const contenidor = dom.document.getElementById('selector-mons');
  contenidor.replaceChildren(...mons.opcionsSelector('phrasals').map((opcio) => {
    const boto = dom.document.createElement('button');
    boto.type = 'button';
    boto.className = 'boto-mon';
    boto.textContent = opcio.disponible ? opcio.text : `${opcio.text} 🔜`;
    boto.setAttribute('aria-pressed', String(opcio.actiu));
    if (!opcio.disponible) boto.classList.add('mon-aviat');
    return boto;
  }));
  assert.equal(contenidor.children.length, 3);
  assert.deepEqual(
    contenidor.children.map((boto) => boto.textContent),
    ['🦸 Phrasals', '🔁 Irregulars', '🔗 Connectors']
  );
  assert.deepEqual(
    contenidor.children.map((boto) => boto.getAttribute('aria-pressed')),
    ['true', 'false', 'false']
  );
  assert.equal(contenidor.children[0].classList.contains('mon-aviat'), false);
  assert.equal(contenidor.children[1].classList.contains('mon-aviat'), false);
  assert.equal(contenidor.children[2].classList.contains('mon-aviat'), false);
});

test('index.html té el selector de mons i el subtítol amb id', () => {
  const html = llegir('index.html');
  assert.match(html, /id="subtitol-inici"/);
  assert.match(html, /id="selector-mons"[^>]*class="selector-mons"|class="selector-mons"[^>]*id="selector-mons"/);
  assert.match(html, /role="group"/);
  assert.match(html, /aria-label="Tria què vols practicar"/);
});

test('app.js prepara el món desat, passa mon als mòduls i recarrega en canviar-lo', () => {
  const app = llegir('js/app.js');
  assert.match(app, /monPerId/);
  assert.match(app, /opcionsSelector/);
  assert.match(app, /from '\.\/mons\.js\?v=21'/);
  assert.match(app, /vistaMon/);
  assert.match(app, /canviaMon/);
  assert.match(app, /from '\.\/progres\.js\?v=21'/);
  assert.match(app, /fixaMon/);
  assert.match(app, /from '\.\/analitica\.js\?v=21'/);
  assert.match(app, /carregaConjunt\(mon\.fitxer\)/);
  assert.match(app, /iniciaRepas\(\{[\s\S]{0,120}?\bmon\b/);
  assert.match(app, /iniciaDiccionari\(\{[\s\S]{0,160}?\bmon\b/);
  assert.match(app, /iniciaJoc\(\{[\s\S]{0,120}?\bmon\b/);
  assert.match(app, /location\.reload\(\)/);
  assert.doesNotMatch(app, /conjunt\.phrasals/);
});

test('el CSS té estils per al selector i els botons de món', () => {
  const css = llegir('css/estils.css');
  assert.match(css, /\.selector-mons\s*\{[^}]*flex-wrap:\s*wrap/s);
  assert.match(css, /\.boto-mon\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /\.boto-mon\[aria-pressed="true"\]\s*\{/);
  assert.match(css, /\.boto-mon\.mon-aviat\s*\{[^}]*opacity:\s*\.55/s);
});
