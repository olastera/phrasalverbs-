import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const arrel = new URL('../', import.meta.url);
const base = new URL('../js/', import.meta.url).href;
const llegir = (nom) => readFileSync(new URL(nom, arrel), 'utf8');
const progres = await import(`${base}progres.js?v=22`);
const { MON_PHRASALS, MON_IRREGULARS } = await import(`${base}mons.js?v=22`);
const { pintaNota } = await import(`${base}filtres.js?v=22`);
const { iniciaDiccionari } = await import(`${base}diccionari.js?v=22`);
const irregulars = JSON.parse(llegir('contingut/irregulars.json')).irregulars;
const phrasals = JSON.parse(llegir('contingut/phrasals.json')).phrasals;

function fills(node) {
  return (node?.children ?? [])
    .filter((fill) => fill.nodeType !== 3)
    .flatMap((fill) => [fill, ...fills(fill)]);
}

function textDe(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.textContent;
  if (!node.children?.length) return node.textContent ?? '';
  return node.children.map(textDe).join('');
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


function ambDom(funcio) {
  const anteriors = { document: globalThis.document, location: globalThis.location };
  const dom = domFake();
  globalThis.document = dom.document;
  globalThis.location = { hash: '#diccionari' };
  try {
    return funcio(dom);
  } finally {
    for (const [clau, valor] of Object.entries(anteriors)) {
      if (valor === undefined) delete globalThis[clau];
      else globalThis[clau] = valor;
    }
  }
}

function obreDiccionari(dom, mon, entrades) {
  const diccionari = iniciaDiccionari({
    estat: progres.estatPerDefecte(), phrasals: entrades, mon,
    desa() {}, avisa() {}, navega() {}, parla() {}, teVeuAnglesa: () => false, aleatori: () => 0.5
  });
  diccionari.mostra();
  return dom.nodes.get('diccionari-llista').children;
}

const filaDe = (files, id) => files.find((fila) => fila.children[0].attributes['data-id'] === id);
const ambClasse = (node, classe) => fills(node).filter((fill) => fill.classList.contains(classe));

test('fase 9.3: pintaNota fa cursiva i ratllat sense innerHTML', () => ambDom(() => {
  const desti = elementFake('span');
  pintaNota(desti, "Compte: s'escriu *paid*, no ~~payed~~.");
  assert.equal(desti.children.length, 5);
  assert.equal(desti.children[1].tagName, 'EM');
  assert.equal(desti.children[1].textContent, 'paid');
  assert.equal(desti.children[3].tagName, 'S');
  assert.equal(desti.children[3].textContent, 'payed');
  assert.equal(textDe(desti), "Compte: s'escriu paid, no payed.");
  pintaNota(desti, '');
  assert.equal(desti.children.length, 0);
}));

test('fase 9.3: el diccionari dels irregulars compta verbs i diu «Cap verb»', () => ambDom((dom) => {
  obreDiccionari(dom, MON_IRREGULARS, irregulars);
  assert.equal(dom.nodes.get('diccionari-compta').textContent, '120 verbs');
  const cerca = dom.nodes.get('diccionari-cerca');
  cerca.value = 'zzzz';
  cerca.dispara('input');
  assert.match(textDe(dom.nodes.get('diccionari-buit')), /🤷 Cap verb amb/);
}));

test('fase 9.3: la fitxa d’un irregular té els dos exemples i el consell', () => ambDom((dom) => {
  const files = obreDiccionari(dom, MON_IRREGULARS, irregulars);
  const go = filaDe(files, 'go');
  go.children[0].clica();
  assert.equal(ambClasse(go.children[1], 'diccionari-exemple').length, 2);
  assert.match(textDe(go.children[1]), /Mum has gone to the supermarket\./);
  assert.match(textDe(go.children[1]), /go · went · gone\/been/);
  const pay = filaDe(files, 'pay');
  const notes = ambClasse(pay.children[1], 'diccionari-nota');
  assert.equal(notes.length, 1);
  assert.match(textDe(notes[0]), /^💡 Compte: s'escriu paid, no payed\.$/);
}));

test('fase 9.3: amb els phrasals el diccionari queda igual (sense notes ni extres)', () => ambDom((dom) => {
  const files = obreDiccionari(dom, MON_PHRASALS, phrasals);
  assert.equal(dom.nodes.get('diccionari-compta').textContent, '161 phrasals');
  assert.ok(files.every((fila) => ambClasse(fila, 'diccionari-nota').length === 0));
  assert.ok(files.every((fila) => ambClasse(fila, 'diccionari-exemple').length === 1));
}));
