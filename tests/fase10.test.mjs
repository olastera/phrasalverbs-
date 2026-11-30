import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = new URL('../js/', import.meta.url).href;
const carrega = (nom) => import(`${base}${nom}.js?v=22`);
const connectors = JSON.parse(readFileSync(new URL('../contingut/connectors.json', import.meta.url), 'utf8')).connectors;
const { iniciaJoc } = await carrega('joc');
const pc = await carrega('preguntes-connectors');
const mons = await carrega('mons');
const { cercaEntrades, semblantsDe } = await carrega('diccionari');
const { MON_CONNECTORS } = mons;
const perId = (id) => connectors.find((entry) => entry.id === id);
const fix = (valor) => () => valor;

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
    dispara(tipus) { for (const funcio of this.listeners[tipus] ?? []) funcio({ preventDefault() {}, target: this }); },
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
      phrasals: connectors,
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



test('fase 10.1: descriptor dels connectors — targeta, filtres i cerca', () => {
  assert.equal(MON_CONNECTORS.entrades({ connectors }).length, 74);
  const however = perId('however');
  const targeta = MON_CONNECTORS.targeta(however);
  assert.equal(targeta.davant.titol, 'however');
  assert.equal(targeta.davant.text, however.forat);
  assert.equal(targeta.darrere.etiqueta, '⚖️ Contrast · 🎩 Formal');
  assert.equal(targeta.darrere.sinonim, 'nevertheless, nonetheless');
  assert.equal(MON_CONNECTORS.filtra(connectors, 'funcio:contrast', {}).length, 17);
  assert.equal(MON_CONNECTORS.filtra(connectors, 'registre:formal', {}).length, 22);
  assert.equal(MON_CONNECTORS.filtra(connectors, 'nivell:1', {}).length, 22);
  const grups = MON_CONNECTORS.grupsFiltres(connectors, {});
  assert.deepEqual(grups.map((g) => g.titol), ['🎯 Resultats', '🧭 Per funció', '🎩 Per registre', '📈 Per nivell']);
  assert.equal(grups[1].opcions.reduce((total, opcio) => total + opcio[2], 0), 74);
  assert.equal(cercaEntrades(connectors, 'tanmateix', MON_CONNECTORS)[0].id, 'however');
  assert.equal(cercaEntrades(connectors, 'furthermore', MON_CONNECTORS)[0].id, 'furthermore');
});

test('fase 10.2: semblants dels connectors a partir dels equivalents', () => {
  const ids = semblantsDe(connectors, 'moreover', MON_CONNECTORS).map((entry) => entry.id);
  assert.ok(ids.includes('furthermore'));
  assert.ok(ids.includes('in-addition'));
  assert.ok(!ids.includes('moreover'));
});

test('fase 10.3: Quina funció té — 4 funcions diferents, la correcta una vegada', () => {
  for (const entry of connectors) {
    const pregunta = pc.generaFuncio(connectors, { aleatori: fix(0.4), id: entry.id });
    assert.equal(pregunta.correcta, pc.FUNCIONS[entry.funcio]);
    assert.equal(new Set(pregunta.opcions).size, 4);
    assert.equal(pregunta.opcions.filter((opcio) => opcio === pregunta.correcta).length, 1);
  }
});

test('fase 10.4: Completa — distractors revisats i majúscula a l’inici de frase', () => {
  const however = pc.generaCompleta(connectors, { aleatori: fix(0.2), id: 'however' });
  assert.equal(however.correcta, 'However');
  assert.ok(however.opcions.every((opcio) => opcio[0] === opcio[0].toUpperCase()));
  const but = pc.generaCompleta(connectors, { aleatori: fix(0.2), id: 'but' });
  assert.equal(but.correcta, 'but');
  for (const entry of connectors) {
    const pregunta = pc.generaCompleta(connectors, { aleatori: fix(0.7), id: entry.id });
    assert.equal(pregunta.opcions.length, 4);
    const minuscules = pregunta.opcions.map((opcio) => opcio.toLowerCase());
    assert.equal(minuscules.filter((opcio) => opcio === entry.connector.toLowerCase()).length, 1);
    for (const opcio of minuscules) {
      if (opcio === entry.connector.toLowerCase()) continue;
      assert.ok(entry.distractors.map((d) => d.toLowerCase()).includes(opcio), `${entry.id}: ${opcio}`);
    }
  }
});

test('fase 10.5: Substitueix — la correcta és un equivalent; sense equivalents fa Completa', () => {
  for (const entry of connectors) {
    const pregunta = pc.generaSubstitueix(connectors, { aleatori: fix(0.5), id: entry.id });
    if (entry.equivalents.length === 0) {
      assert.equal(pregunta.tipus, 'B');
      continue;
    }
    assert.equal(pregunta.tipus, 'C');
    const equivalents = entry.equivalents.map((e) => e.toLowerCase());
    assert.ok(equivalents.includes(pregunta.correcta.toLowerCase()));
    const correctes = pregunta.opcions.filter((opcio) => equivalents.includes(opcio.toLowerCase()));
    assert.deepEqual(correctes, [pregunta.correcta], `${entry.id}: ${pregunta.opcions}`);
    assert.ok(pregunta.enunciat.some((tros) => tros.fort));
  }
});

test('fase 10.6: Parelles connector ↔ significat sense equivalents a la mateixa ronda', () => {
  for (const valor of [0.1, 0.5, 0.9]) {
    const ronda = pc.generaParellesConnectors(connectors, { aleatori: fix(valor), nivells: [1, 2] });
    assert.equal(ronda.esquerra.length, 5);
    const textos = new Set(ronda.esquerra.map((entry) => entry.connector.toLowerCase()));
    for (const entry of ronda.esquerra) {
      assert.equal(ronda.solucio[entry.id], entry.significat);
      for (const equivalent of entry.equivalents) assert.ok(!textos.has(equivalent.toLowerCase()), entry.id);
    }
  }
});

test('fase 10.3–10.5: al joc, el món connectors pinta l’enunciat i corregeix', () => {
  const entorn = entornJoc({ mon: MON_CONNECTORS, aleatori: fix(0.5) });
  iniciaJoc(entorn.opcions).mostra();
  assert.equal(entorn.node('joc-tipus').textContent, '🧩 Completa la frase');
  const id = entorn.node('joc-pregunta').dataset.id;
  const correcta = pc.ambMajuscula(perId(id).connector, perId(id).iniciFrase);
  const boto = entorn.node('joc-opcions').children.find((b) => b.textContent === correcta);
  assert.ok(boto, `no hi ha ${correcta}`);
  boto.clica();
  assert.ok(boto.classes.has('encert'));
});
