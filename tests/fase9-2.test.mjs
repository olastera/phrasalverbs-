import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = new URL('../js/', import.meta.url).href;
const mons = await import(`${base}mons.js?v=20`);
const diccionari = await import(`${base}diccionari.js?v=20`);
const progres = await import(`${base}progres.js?v=20`);
const repas = await import(`${base}repas.js?v=20`);

const conjunt = JSON.parse(readFileSync(new URL('../contingut/irregulars.json', import.meta.url), 'utf8'));
const dades = conjunt.irregulars;
const go = dades.find((entry) => entry.id === 'go');
const bring = dades.find((entry) => entry.id === 'bring');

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
    querySelectorAll() { return []; },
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

test('fase 9.2: entrades, titol i pronuncia', () => {
  assert.equal(mons.MON_IRREGULARS.entrades(conjunt).length, 120);
  assert.equal(mons.MON_IRREGULARS.titol(go), 'go');
  assert.equal(mons.MON_IRREGULARS.pronuncia(go), 'go, went, gone');
});

test('fase 9.2: formesText', () => {
  assert.equal(mons.formesText(go), 'go · went · gone/been');
});

test('fase 9.2: targeta davant i darrere', () => {
  const targeta = mons.MON_IRREGULARS.targeta(go);
  assert.equal(targeta.davant.titol, 'go');
  assert.equal(targeta.davant.text, 'anar');
  assert.equal(targeta.darrere.significat, 'go · went · gone/been');
  assert.equal(targeta.darrere.etiqueta, mons.PATRONS.ABC);
  assert.match(targeta.darrere.exempleMarcat, /\*\*went\*\*/);
});

test('fase 9.2: filtra per patró, nivell i tots', () => {
  assert.equal(mons.MON_IRREGULARS.filtra(dades, 'patro:AAA', {}).length, 14);
  assert.equal(mons.MON_IRREGULARS.filtra(dades, 'nivell:3', {}).length, 11);
  assert.equal(mons.MON_IRREGULARS.filtra(dades, 'tots', {}).length, 120);
});

test('fase 9.2: grupsFiltres té els tres grups i suma els patrons', () => {
  const grups = mons.MON_IRREGULARS.grupsFiltres(dades, {});
  assert.deepEqual(grups.map((g) => g.titol), ['🎯 Resultats', '🔤 Per patró', '📈 Per nivell']);
  const sumaPatrons = grups[1].opcions.reduce((total, opcio) => total + opcio[2], 0);
  assert.equal(sumaPatrons, 120);
});

test('fase 9.2: cercaEntrades amb el món irregulars', () => {
  assert.equal(diccionari.cercaEntrades(dades, 'went', mons.MON_IRREGULARS)[0].id, 'go');
  assert.equal(diccionari.cercaEntrades(dades, 'comprar', mons.MON_IRREGULARS)[0].id, 'buy');
});

test('fase 9.2: semblants de bring inclou buy', () => {
  assert.ok(mons.MON_IRREGULARS.semblants(bring).includes('buy'));
});

test('fase 9.2: MONS_APP i monPerId', () => {
  assert.equal(mons.MONS_APP.irregulars, mons.MON_IRREGULARS);
  assert.equal(mons.MONS_APP.irregulars.disponible, true); // obert a la fase 9.9
  assert.equal(mons.monPerId('irregulars'), mons.MON_IRREGULARS);
});

test('fase 9.2: iniciaRepas mostra una targeta del món irregulars', () => {
  const documentAnterior = globalThis.document;
  const locationAnterior = globalThis.location;
  const dom = domFake();
  globalThis.document = dom.document;
  globalThis.location = { hash: '#repas' };
  try {
    repas.iniciaRepas({
      estat: progres.estatPerDefecte(),
      phrasals: dades,
      desa() {},
      avisa() {},
      mon: mons.MON_IRREGULARS
    });
    dom.nodes.get('repas-comenca').clica();
    const infinitius = new Set(dades.map((entry) => entry.infinitiu));
    assert.ok(infinitius.has(dom.nodes.get('targeta-phrasal').textContent));
    assert.equal(dom.nodes.get('targeta-pregunta').textContent, '🔁 Quines són les formes?');
  } finally {
    globalThis.document = documentAnterior;
    globalThis.location = locationAnterior;
  }
});
