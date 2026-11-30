import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = new URL('../js/', import.meta.url).href;
const carrega = (nom) => import(`${base}${nom}.js?v=19`);
const irregulars = JSON.parse(readFileSync(new URL('../contingut/irregulars.json', import.meta.url), 'utf8')).irregulars;
const { iniciaJoc } = await carrega('joc');
const pi = await carrega('preguntes-irregulars');
const { MON_IRREGULARS } = await carrega('mons');
const perId = (id) => irregulars.find((entry) => entry.id === id);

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
      phrasals: irregulars,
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


const fix = (valor) => () => valor;

test('fase 9.4: Tria la forma — passat i participi amb 3 distractors que no són correctes', () => {
  const passat = pi.generaTriaForma(irregulars, { aleatori: fix(0.1), id: 'bring' });
  assert.equal(passat.tipus, 'T');
  assert.equal(passat.temps, 'passat');
  assert.equal(passat.correcta, 'brought');
  assert.equal(passat.opcions.length, 4);
  assert.ok(passat.opcions.includes('brought'));
  assert.equal(new Set(passat.opcions).size, 4);
  assert.match(passat.enunciat.map((tros) => tros.text).join(''), /^Passat de bring\?$/);
  const participi = pi.generaTriaForma(irregulars, { aleatori: fix(0.9), id: 'go' });
  assert.equal(participi.temps, 'participi');
  assert.equal(participi.correcta, 'gone');
  assert.deepEqual(participi.correctes, ['gone', 'been']);
  for (const entry of irregulars) {
    for (const valor of [0.1, 0.9]) {
      const pregunta = pi.generaTriaForma(irregulars, { aleatori: fix(valor), id: entry.id });
      const dolentes = pregunta.opcions.filter((opcio) => pregunta.correctes.includes(opcio));
      assert.deepEqual(dolentes, [pregunta.correcta], `${entry.id}: ${pregunta.opcions}`);
    }
  }
});

test('fase 9.4: sense id tria una entrada no exclosa', () => {
  const exclosos = irregulars.slice(1).map((entry) => entry.id);
  assert.equal(pi.generaTriaForma(irregulars, { aleatori: fix(0.3), exclosos }).id, irregulars[0].id);
});

test('fase 9.5: Completa la frase — forat, pista amb l’infinitiu i traducció', () => {
  const pregunta = pi.generaCompletaFrase(irregulars, { aleatori: fix(0.1), id: 'go' });
  assert.equal(pregunta.tipus, 'F');
  assert.equal(pregunta.correcta, 'went');
  const text = pregunta.enunciat.map((tros) => tros.text).join('');
  assert.equal(text, 'We ___ to the beach last Sunday. (go)');
  assert.equal(pregunta.traduccio, perId('go').traduccioPassat);
  const participi = pi.generaCompletaFrase(irregulars, { aleatori: fix(0.9), id: 'eat' });
  assert.equal(participi.correcta, 'eaten');
  assert.match(participi.enunciat.map((tros) => tros.text).join(''), /Have you ever ___ sushi\? \(eat\)/);
});

test('fase 9.6: Escriu-la — accepta totes les formes i normalitza', () => {
  assert.equal(pi.esFormaCorrecta('  Learnt ', ['learnt', 'learned']), true);
  assert.equal(pi.esFormaCorrecta('learned', ['learnt', 'learned']), true);
  assert.equal(pi.esFormaCorrecta('learnd', ['learnt', 'learned']), false);
  assert.equal(pi.esFormaCorrecta('', ['go']), false);
  const pregunta = pi.generaEscriuForma(irregulars, { aleatori: fix(0.9), id: 'go' });
  assert.equal(pregunta.escriu, true);
  assert.deepEqual(pregunta.correctes, ['gone', 'been']);
  assert.equal(pregunta.enunciat.map((tros) => tros.text).join(''), 'go → went → ___');
});

test('fase 9.8: Parelles infinitiu ↔ participi', () => {
  const ronda = pi.generaParellesIrregulars(irregulars, { aleatori: fix(0.3), nivells: [1] });
  assert.equal(ronda.esquerra.length, 5);
  for (const entry of ronda.esquerra) {
    assert.equal(ronda.solucio[entry.id], perId(entry.id).participi.join('/'));
  }
});

test('fase 9.4–9.8: el món irregulars té els tres minijocs i la ronda de parelles', () => {
  assert.deepEqual(Object.keys(MON_IRREGULARS.joc.generadors), ['T', 'F', 'E']);
  assert.equal(MON_IRREGULARS.joc.parelles, pi.generaParellesIrregulars);
});

test('fase 9.7: al joc, Escriu-la mostra el camp, amaga les opcions i corregeix', () => {
  const entorn = entornJoc({ mon: MON_IRREGULARS, aleatori: fix(0.9) });
  iniciaJoc(entorn.opcions).mostra();
  assert.equal(entorn.node('joc-tipus').textContent, '✍️ Escriu-la');
  assert.equal(entorn.node('joc-escriu').hidden, false);
  assert.equal(entorn.node('joc-opcions').hidden, true);
  const id = entorn.node('joc-pregunta').dataset.id;
  entorn.node('joc-escriu-input').value = perId(id).participi.at(-1).toUpperCase();
  entorn.node('joc-escriu').dispara('submit');
  assert.ok(entorn.node('joc-escriu-input').classes.has('encert'));
  assert.equal(entorn.node('joc-punts').textContent !== '0', true);
});

test('fase 9.7: una resposta escrita errònia treu una vida i ensenya la correcta', () => {
  const entorn = entornJoc({ mon: MON_IRREGULARS, aleatori: fix(0.9) });
  iniciaJoc(entorn.opcions).mostra();
  const id = entorn.node('joc-pregunta').dataset.id;
  entorn.node('joc-escriu-input').value = 'xyz';
  entorn.node('joc-escriu').dispara('submit');
  assert.ok(entorn.node('joc-escriu-input').classes.has('erronia'));
  assert.equal(entorn.node('joc-vides').textContent, '❤️❤️💔');
  assert.match(entorn.node('joc-resultat').textContent, new RegExp(perId(id).participi[0]));
});

test('fase 9.7: el rellotge no corre durant els 5 s de marge per escriure', () => {
  const entorn = entornJoc({ mon: MON_IRREGULARS, aleatori: fix(0.9) });
  iniciaJoc(entorn.opcions).mostra();
  entorn.rellotge.avanca(5000);
  assert.equal(entorn.node('joc-temps').textContent, '90');
  entorn.rellotge.avanca(2000);
  assert.equal(entorn.node('joc-temps').textContent, '88');
});

test('fase 9.4: al joc, Tria la forma pinta l’enunciat i les opcions en anglès', () => {
  const entorn = entornJoc({ mon: MON_IRREGULARS, aleatori: fix(0.1) });
  iniciaJoc(entorn.opcions).mostra();
  assert.equal(entorn.node('joc-tipus').textContent, '🎯 Tria la forma');
  assert.equal(entorn.node('joc-escriu').hidden, true);
  assert.equal(entorn.node('joc-opcions').children.length, 4);
  const id = entorn.node('joc-pregunta').dataset.id;
  const boto = entorn.node('joc-opcions').children.find((b) => b.textContent === perId(id).passat[0]);
  assert.ok(boto);
  boto.clica();
  assert.ok(boto.classes.has('encert'));
});
