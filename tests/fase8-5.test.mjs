import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const arrel = new URL('../', import.meta.url);
const base = new URL('../js/', import.meta.url).href;
const llegir = (nom) => readFileSync(new URL(nom, arrel), 'utf8');
const carregaDiccionari = () => import(`${base}diccionari.js?v=21`);
const progres = await import(`${base}progres.js?v=21`);
const { MON_PHRASALS } = await import(`${base}mons.js?v=21`);
const dadesReals = JSON.parse(llegir('contingut/phrasals.json')).phrasals;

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

// Món fals de tres camps: infinitiu, passat i català.
function monTresCamps() {
  return {
    campsCerca: (entry) => [entry.inf, entry.passat, entry.cat],
    titol: (entry) => entry.inf,
    semblants: (entry) => entry.conf
  };
}

const ENTRADES_IRREGULARS = [
  { id: 'go', inf: 'go', passat: 'went', cat: 'anar' },
  { id: 'be', inf: 'be', passat: 'was', cat: 'ser' }
];

test('cercaEntrades amb les 161 entrades reals dona el mateix que cercaPhrasals', async () => {
  const { cercaEntrades, cercaPhrasals } = await carregaDiccionari();
  for (const consulta of ['', 'get', 'up', 'ajornar', 'postpone', 'deures']) {
    assert.deepEqual(
      cercaEntrades(dadesReals, consulta, MON_PHRASALS).map((entry) => entry.id),
      cercaPhrasals(dadesReals, consulta).map((entry) => entry.id)
    );
  }
  assert.deepEqual(
    cercaEntrades(dadesReals, 'get').map((entry) => entry.id),
    cercaPhrasals(dadesReals, 'get').map((entry) => entry.id)
  );
});

test('cercaEntrades ordena pels camps del món: títol, llavors la resta', async () => {
  const { cercaEntrades } = await carregaDiccionari();
  const mon = monTresCamps();
  assert.deepEqual(cercaEntrades(ENTRADES_IRREGULARS, 'went', mon).map((entry) => entry.id), ['go']);
  assert.deepEqual(cercaEntrades(ENTRADES_IRREGULARS, 'ser', mon).map((entry) => entry.id), ['be']);
  assert.deepEqual(cercaEntrades(ENTRADES_IRREGULARS, '', mon).map((entry) => entry.id), ['be', 'go']);
  assert.deepEqual(cercaEntrades(ENTRADES_IRREGULARS, 'g', mon).map((entry) => entry.id), ['go']);
});

test('semblantsDe amb un món fals és simètric com semblants', async () => {
  const { semblantsDe } = await carregaDiccionari();
  const mon = monTresCamps();
  const entrades = [
    { id: 'a', inf: 'z zeta', conf: ['b', 'fantasma', 'a', 'b'] },
    { id: 'b', inf: 'b beta', conf: [] },
    { id: 'c', inf: 'c gamma', conf: ['a'] }
  ];
  assert.deepEqual(semblantsDe(entrades, 'a', mon).map((entry) => entry.id), ['b', 'c']);
  assert.deepEqual(semblantsDe(entrades, 'b', mon).map((entry) => entry.id), ['a']);
  assert.deepEqual(semblantsDe(entrades, 'fantasma', mon), []);
});

async function preparaMonFals() {
  const globals = {
    document: globalThis.document,
    location: globalThis.location,
    speechSynthesis: globalThis.speechSynthesis,
    SpeechSynthesisUtterance: globalThis.SpeechSynthesisUtterance
  };
  const dom = domFake();
  globalThis.document = dom.document;
  globalThis.location = { hash: '#diccionari' };
  const entrades = [
    { id: 'go', inf: 'go', passat: 'went', cat: 'anar', nivell: 1 },
    { id: 'be', inf: 'be', passat: 'was', cat: 'ser', nivell: 2 }
  ];
  const mon = {
    ...monTresCamps(),
    pronuncia: (entry) => entry.inf,
    filtra: (llista) => llista,
    grupsFiltres: (llista) => [
      { titol: '🎯 Resultats', opcions: [['tots', '🌐 Tots', llista.length]] }
    ],
    targeta: (entry) => ({
      darrere: {
        etiqueta: `Tema ${entry.id}`,
        significat: `Significat ${entry.id}`,
        exempleMarcat: `**${entry.inf}** went`,
        traduccio: `Traducció ${entry.id}`
      }
    })
  };
  const parles = [];
  const { iniciaDiccionari } = await carregaDiccionari();
  const diccionari = iniciaDiccionari({
    estat: progres.estatPerDefecte(),
    phrasals: entrades,
    mon,
    desa: () => {},
    avisa: () => {},
    navega: () => {},
    parla: (text) => parles.push(text),
    teVeuAnglesa: () => true,
    aleatori: () => 0.5
  });
  diccionari.mostra();
  return {
    dom, parles,
    neteja() {
      for (const [clau, valor] of Object.entries(globals)) {
        if (valor === undefined) delete globalThis[clau];
        else globalThis[clau] = valor;
      }
    }
  };
}

test('iniciaDiccionari pinta el títol del món i tolera el darrere sense sinònim', async () => {
  const api = await preparaMonFals();
  try {
    const files = api.dom.nodes.get('diccionari-llista').children;
    assert.equal(files.length, 2);
    const titols = files.map((fila) => fills(fila)
      .find((fill) => fill.classList.contains('diccionari-phrasal'))?.textContent);
    assert.deepEqual(titols.slice().sort(), ['be', 'go']);
    const filaBe = files.find((fila) => textDe(fila).includes('Significat be'));
    const fitxaBe = filaBe.children[1];
    assert.ok(files.every((fila) => !textDe(fila.children[1]).includes('≈')));
    assert.match(textDe(fitxaBe), /Significat be/);
    assert.match(textDe(fitxaBe), /Tema be/);
    filaBe.children[0].clica();
    const botoVeu = fills(fitxaBe).find((fill) => fill.tagName === 'BUTTON' && textDe(fill) === '🔊');
    assert.ok(botoVeu);
    botoVeu.clica();
    assert.equal(api.parles[0], 'be');
  } finally {
    api.neteja();
  }
});
