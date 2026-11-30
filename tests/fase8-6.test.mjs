import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = new URL('../js/', import.meta.url).href;
const carrega = (nom) => import(`${base}${nom}.js?v=22`);
const dadesReals = JSON.parse(readFileSync(new URL('../contingut/phrasals.json', import.meta.url), 'utf8'));
const { iniciaJoc } = await carrega('joc');

function elementFake(tag = 'div') {
  const classes = new Set();
  const element = {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    textContent: '',
    children: [],
    attributes: {},
    dataset: {},
    style: {},
    hidden: false,
    disabled: false,
    listeners: {},
    classList: {
      add: (classe) => classes.add(classe),
      remove: (classe) => classes.delete(classe),
      contains: (classe) => classes.has(classe),
      toggle: (classe, forca) => {
        if (forca ?? !classes.has(classe)) classes.add(classe);
        else classes.delete(classe);
      }
    },
    classes,
    addEventListener(tipus, funcio) { (this.listeners[tipus] ??= []).push(funcio); },
    clica() {
      for (const funcio of this.listeners.click ?? []) funcio({ preventDefault() {}, target: this });
    },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(clau, valor) { this.attributes[clau] = valor; },
    getAttribute(clau) { return this.attributes[clau]; },
    focus() {}
  };
  Object.defineProperty(element, 'className', {
    get() { return [...classes].join(' '); },
    set(valor) {
      classes.clear();
      for (const classe of String(valor).split(/\s+/).filter(Boolean)) classes.add(classe);
    }
  });
  return element;
}

function domFake() {
  const nodes = new Map();
  return {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, elementFake());
      return nodes.get(id);
    },
    createElement: (tag) => elementFake(tag),
    createTextNode: (text) => ({ nodeType: 3, textContent: text })
  };
}

function rellotgeFake() {
  let ara = 0;
  let properId = 1;
  const intervals = new Map();
  const timeouts = [];
  return {
    ara: () => ara,
    cada: (ms, funcio) => {
      const id = properId++;
      intervals.set(id, { ms, funcio, proper: ara + ms });
      return id;
    },
    atura: (id) => intervals.delete(id),
    despres: (ms, funcio) => {
      const id = properId++;
      timeouts.push({ id, funcio });
      return id;
    },
    cancela: (id) => {
      const index = timeouts.findIndex((pendent) => pendent.id === id);
      if (index >= 0) timeouts.splice(index, 1);
    },
    avanca(ms) {
      const fi = ara + ms;
      for (;;) {
        let proper = null;
        for (const [id, interval] of intervals) {
          if (interval.proper <= fi && (!proper || interval.proper < proper.interval.proper)) {
            proper = { id, interval };
          }
        }
        if (!proper) break;
        ara = proper.interval.proper;
        proper.interval.proper += proper.interval.ms;
        proper.interval.funcio();
      }
      ara = fi;
    },
    disparaTimeout(index = 0) { timeouts.splice(index, 1)[0]?.funcio(); },
    pendents: () => timeouts.length,
    intervalsActius: () => intervals.size
  };
}

function entornJoc(opcions = {}) {
  const dom = domFake();
  const rellotge = rellotgeFake();
  const navegat = [];
  const so = { encert: [], error: [], pujada: [], gameOver: [] };
  return {
    dom,
    rellotge,
    navegat,
    so,
    node: (id) => dom.getElementById(id),
    opcions: {
      phrasals: dadesReals.phrasals,
      dom,
      rellotge,
      estat: null,
      navega: (hash) => navegat.push(hash),
      aleatori: () => 0,
      redueixMoviment: () => true,
      so: {
        encert: () => so.encert.push(true),
        error: () => so.error.push(true),
        pujada: () => so.pujada.push(true),
        gameOver: () => so.gameOver.push(true)
      },
      ...opcions
    }
  };
}

const sintetics = [
  { id: 'alpha', phrasal: 'alpha up', verb: 'alpha', significat: 'significat alpha', nivell: 1, similars: [] },
  { id: 'beta', phrasal: 'beta on', verb: 'beta', significat: 'significat beta', nivell: 1, similars: [] },
  { id: 'gamma', phrasal: 'gamma off', verb: 'gamma', significat: 'significat gamma', nivell: 1, similars: [] },
  { id: 'delta', phrasal: 'delta out', verb: 'delta', significat: 'significat delta', nivell: 1, similars: [] }
];

function creaGenFals(comptador) {
  return (phrasals, { id } = {}) => {
    comptador.crides += 1;
    const entry = phrasals.find((candidat) => candidat.id === id) ?? phrasals[0];
    return {
      tipus: 'A',
      id: entry.id,
      phrasal: entry.phrasal,
      opcions: [entry.significat, 'opció falsa 1', 'opció falsa 2', 'opció falsa 3'],
      correcta: entry.significat
    };
  };
}

function monAmb({ titol, generadors, etiquetes }) {
  return {
    titol,
    joc: {
      generadors,
      etiquetes,
      parelles: () => null,
      textBonus: '⚡ text del món'
    }
  };
}

function respostaCorrecta(entorn) {
  const preguntaNode = entorn.node('joc-pregunta');
  const entrada = entorn.opcions.phrasals.find((entry) => entry.id === preguntaNode.dataset.id);
  if (!entrada) return null;
  if (preguntaNode.dataset.tipus === 'B') return entrada.particula;
  if (preguntaNode.dataset.tipus === 'C') return entrada.phrasal;
  return entrada.significat;
}

function clicaResposta(entorn, correcte = true) {
  const valor = respostaCorrecta(entorn);
  const opcionsNodes = entorn.node('joc-opcions').children;
  const index = opcionsNodes.findIndex((boto) => boto.textContent === valor);
  assert.notEqual(index, -1, `No s'ha trobat la resposta correcta: ${valor}`);
  opcionsNodes[correcte ? index : (index === 0 ? 1 : 0)].clica();
}

test('un món amb un sol generador fa servir la seva etiqueta i el seu generador', () => {
  const comptador = { crides: 0 };
  const genFals = creaGenFals(comptador);
  const mon = monAmb({
    titol: (entry) => entry.phrasal,
    generadors: { A: genFals },
    etiquetes: { A: '🎯 Prova' }
  });
  const entorn = entornJoc({ phrasals: sintetics, mon });
  iniciaJoc(entorn.opcions).mostra();
  assert.equal(entorn.node('joc-tipus').textContent, '🎯 Prova');
  assert.ok(comptador.crides > 0, 'El generador del món no s’ha cridat');
  assert.equal(entorn.node('joc-pregunta').dataset.tipus, 'A');
});

test('sense mon, l’aleatori tria A, B i C com abans', () => {
  const esperats = [[0.1, 'A'], [0.5, 'B'], [0.9, 'C']];
  for (const [valor, tipus] of esperats) {
    const entorn = entornJoc({ aleatori: () => valor });
    iniciaJoc(entorn.opcions).mostra();
    assert.equal(entorn.node('joc-pregunta').dataset.tipus, tipus, `Aleatori ${valor}`);
  }
});

test('mon.titol s’usa a la llista de fallats del Game Over', () => {
  const comptador = { crides: 0 };
  const genFals = creaGenFals(comptador);
  const mon = monAmb({
    titol: (entry) => entry.id.toUpperCase(),
    generadors: { A: genFals },
    etiquetes: { A: '🎯 Prova' }
  });
  const entorn = entornJoc({ phrasals: sintetics, mon });
  iniciaJoc(entorn.opcions).mostra();
  const fallats = [];
  for (let i = 0; i < 3; i += 1) {
    fallats.push(entorn.node('joc-pregunta').dataset.id);
    clicaResposta(entorn, false);
    entorn.rellotge.disparaTimeout();
  }
  assert.deepEqual(entorn.navegat, ['#gameover']);
  const llista = entorn.node('gameover-fallats').children;
  const noms = llista.map((fila) => fila.children[0].textContent);
  assert.deepEqual(noms, [...new Set(fallats)].map((id) => id.toUpperCase()));
  assert.ok(noms.every((nom) => nom === nom.toUpperCase()));
});
