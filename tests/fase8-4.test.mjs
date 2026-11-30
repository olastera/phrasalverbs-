import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = new URL('../js/', import.meta.url).href;
const filtres = await import(`${base}filtres.js?v=21`);
const progres = await import(`${base}progres.js?v=21`);
const repas = await import(`${base}repas.js?v=21`);
const dadesReals = JSON.parse(readFileSync(new URL('../contingut/phrasals.json', import.meta.url), 'utf8'));

function fills(node) {
  return (node?.children ?? [])
    .filter((fill) => fill.nodeType !== 3)
    .flatMap((fill) => [fill, ...fills(fill)]);
}

function elementFake(tag = 'div') {
  const classes = new Set();
  return {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    textContent: '',
    set className(valor) {
      classes.clear();
      String(valor).split(/\s+/).filter(Boolean).forEach((classe) => classes.add(classe));
    },
    get className() { return [...classes].join(' '); },
    children: [],
    attributes: {},
    dataset: {},
    style: {},
    hidden: false,
    disabled: false,
    value: '',
    listeners: {},
    classList: {
      add(classe) { classes.add(classe); },
      remove(classe) { classes.delete(classe); },
      contains(classe) { return classes.has(classe); },
      toggle(classe, forcat) {
        const actiu = forcat ?? !classes.has(classe);
        if (actiu) classes.add(classe);
        else classes.delete(classe);
        return actiu;
      }
    },
    addEventListener(tipus, funcio) { (this.listeners[tipus] ??= []).push(funcio); },
    dispara(tipus, esdeveniment = {}) {
      for (const funcio of this.listeners[tipus] ?? []) {
        funcio({ preventDefault() {}, target: this, ...esdeveniment });
      }
    },
    clica() { this.dispara('click'); },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(clau, valor) { this.attributes[clau] = String(valor); },
    getAttribute(clau) { return this.attributes[clau]; },
    removeAttribute(clau) { delete this.attributes[clau]; },
    querySelectorAll(selector) {
      if (selector === '.xip') return fills(this).filter((fill) => fill.classList.contains('xip'));
      return [];
    },
    querySelector() { return null; },
    scrollIntoView(opcions) { this.scroll = opcions; },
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
    addEventListener(tipus, funcio) { (this.listeners ??= {})[tipus] ??= []; this.listeners[tipus].push(funcio); },
    dispara(tipus, esdeveniment = {}) {
      for (const funcio of this.listeners?.[tipus] ?? []) funcio({ preventDefault() {}, ...esdeveniment });
    },
    activeElement: null
  };
  return { nodes, document };
}

function monFals() {
  return {
    filtra: (entrades) => entrades.slice(0, 2),
    grupsFiltres: () => [
      { titol: '🎯 Grup A', opcions: [['tots', '🌐 Tots', 2]] },
      { titol: '🔤 Grup B', opcions: [['verb:go', 'go', 1], ['verb:be', 'be', 1]] }
    ],
    targeta: () => ({
      davant: { pregunta: '🤔 Què vol dir (fals)?', titol: 'GO', text: '___ al mercat' },
      darrere: {
        etiqueta: '🔁 Verb', significat: 'anar', sinonim: 'desplaçar-se',
        exempleMarcat: 'I **go** home.', traduccio: 'Vaig a casa.'
      }
    })
  };
}

const entrades = [
  { id: 'a', phrasal: 'get up', tema: 'quotidia', nivell: 1 },
  { id: 'b', phrasal: 'get on', tema: 'quotidia', nivell: 2 },
  { id: 'c', phrasal: 'look up', tema: 'estudis', nivell: 1 }
];

test('fase 8.4: la targeta surt del món (davant i darrere)', () => {
  const documentAnterior = globalThis.document;
  const locationAnterior = globalThis.location;
  const dom = domFake();
  globalThis.document = dom.document;
  globalThis.location = { hash: '#repas' };
  try {
    repas.iniciaRepas({
      estat: progres.estatPerDefecte(),
      phrasals: entrades,
      desa() {},
      avisa() {},
      mon: monFals()
    });
    dom.nodes.get('repas-comenca').clica();
    assert.equal(dom.nodes.get('targeta-phrasal').textContent, 'GO');
    assert.equal(dom.nodes.get('targeta-significat').textContent, 'anar');
    assert.equal(dom.nodes.get('targeta-pregunta').textContent, '🤔 Què vol dir (fals)?');
  } finally {
    globalThis.document = documentAnterior;
    globalThis.location = locationAnterior;
  }
});

test('fase 8.4: el comptador fa servir mon.filtra', () => {
  const documentAnterior = globalThis.document;
  const locationAnterior = globalThis.location;
  const dom = domFake();
  globalThis.document = dom.document;
  globalThis.location = { hash: '#repas' };
  try {
    const api = repas.iniciaRepas({
      estat: progres.estatPerDefecte(),
      phrasals: entrades,
      desa() {},
      avisa() {},
      mon: monFals()
    });
    api.mostra();
    assert.equal(dom.nodes.get('repas-comptador').textContent, '2');
  } finally {
    globalThis.document = documentAnterior;
    globalThis.location = locationAnterior;
  }
});

test('fase 8.4: renderFiltres crea un grup per cada grup del món', () => {
  const documentAnterior = globalThis.document;
  const dom = domFake();
  globalThis.document = dom.document;
  try {
    const contenidor = dom.document.getElementById('filtres');
    const mon = monFals();
    filtres.renderFiltres({
      contenidor, phrasals: entrades, estat: {}, filtre: 'tots', enCanvi() {}, mon
    });
    const esperat = mon.grupsFiltres();
    assert.equal(contenidor.children.length, esperat.length);
    esperat.forEach((grupEsperat, index) => {
      const grup = contenidor.children[index];
      assert.equal(grup.children[0].textContent, grupEsperat.titol);
      const xips = grup.children.slice(1);
      assert.deepEqual(xips.map((xip) => xip.dataset.filtre), grupEsperat.opcions.map((opcio) => opcio[0]));
      assert.deepEqual(xips.map((xip) => xip.textContent), grupEsperat.opcions.map((opcio) => {
        const [, etiqueta, comptatge] = opcio;
        return comptatge === undefined ? etiqueta : `${etiqueta} ${comptatge}`;
      }));
    });
  } finally {
    globalThis.document = documentAnterior;
  }
});

test('fase 8.4: sense mon, renderFiltres amb les 161 entrades crea 4 grups', () => {
  const documentAnterior = globalThis.document;
  const dom = domFake();
  globalThis.document = dom.document;
  try {
    const contenidor = dom.document.getElementById('filtres');
    filtres.renderFiltres({
      contenidor,
      phrasals: dadesReals.phrasals,
      estat: { preferits: [], leitner: {} },
      filtre: 'tots',
      enCanvi() {}
    });
    assert.equal(contenidor.children.length, 4);
    assert.deepEqual(contenidor.children.map((grup) => grup.children[0].textContent), [
      '🎯 Resultats', '🔤 Per verb base', '🏷️ Per tema', '📈 Per nivell'
    ]);
  } finally {
    globalThis.document = documentAnterior;
  }
});

test('fase 8.4: index.html té la pregunta de la targeta amb id', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="targeta-pregunta"/);
});
