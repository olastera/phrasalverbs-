import test from 'node:test';
import assert from 'node:assert/strict';

const base = new URL('../js/', import.meta.url).href;
const carrega = (nom) => import(`${base}${nom}.js?v=21`);
const { creaClientRanking } = await carrega('ranking');
const { registra, fixaMon } = await carrega('analitica');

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
    value: '',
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
    clica(esdeveniment = {}) {
      for (const funcio of this.listeners.click ?? []) funcio({ preventDefault() {}, ...esdeveniment });
    },
    escriu() { for (const funcio of this.listeners.input ?? []) funcio({ target: this }); },
    prem(tecla) { for (const funcio of this.listeners.keydown ?? []) funcio({ key: tecla, target: this }); },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(clau, valor) { this.attributes[clau] = valor; },
    getAttribute(clau) { return this.attributes[clau]; },
    focus() { this.ambFocus = true; },
    querySelector: () => elementFake(),
    querySelectorAll: () => []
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

function respostaJson(dades) {
  return { ok: true, status: 200, json: async () => dades };
}

test('sense mon, demanaToken i top envien mon=phrasals; guarda no porta mon', async () => {
  const urls = [];
  const client = creaClientRanking({
    ara: () => 123456789,
    fetchFn: async (url) => {
      urls.push(url);
      return respostaJson({ ok: true, llista: [] });
    }
  });
  await client.demanaToken();
  await client.top('setmana');
  await client.guarda({ token: 't', inicials: 'AB', punts: 10, encerts: 1 });
  assert.equal(urls[0], 'api/ranking.php?accio=inici&mon=phrasals');
  assert.equal(urls[1], 'api/ranking.php?accio=top&periode=setmana&mon=phrasals&t=123456789');
  assert.equal(urls[2], 'api/ranking.php?accio=guardar');
});

test('amb mon: () => irregulars, demanaToken i top envien mon=irregulars', async () => {
  const urls = [];
  const client = creaClientRanking({
    ara: () => 1,
    mon: () => 'irregulars',
    fetchFn: async (url) => {
      urls.push(url);
      return respostaJson({ ok: true, llista: [] });
    }
  });
  await client.demanaToken();
  await client.top('sempre');
  await client.guarda({ token: 't', inicials: 'AB', punts: 10, encerts: 1 });
  assert.equal(urls[0], 'api/ranking.php?accio=inici&mon=irregulars');
  assert.equal(urls[1], 'api/ranking.php?accio=top&periode=sempre&mon=irregulars&t=1');
  assert.equal(urls[2], 'api/ranking.php?accio=guardar');
});

test('registra envia el mon actual i fixaMon el canvia', () => {
  const crides = [];
  const finestra = { gtag: (...args) => crides.push(args) };
  try {
    registra('a', {}, finestra);
    assert.equal(crides.at(-1)[2].mon, 'phrasals');

    fixaMon('connectors');
    registra('b', {}, finestra);
    assert.equal(crides.at(-1)[2].mon, 'connectors');

    fixaMon('');
    registra('c', {}, finestra);
    assert.equal(crides.at(-1)[2].mon, 'connectors');

    registra('x', { mon: 'y' }, finestra);
    assert.equal(crides.at(-1)[2].mon, 'y');
  } finally {
    fixaMon('phrasals');
  }
});
