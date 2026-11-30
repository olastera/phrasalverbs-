import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const arrel = new URL('../', import.meta.url);
const llegir = (nom) => readFileSync(new URL(nom, arrel), 'utf8');
const mons = await import(new URL('../js/mons.js?v=22', import.meta.url).href);
const phrasals = JSON.parse(llegir('contingut/phrasals.json')).phrasals;
const irregulars = JSON.parse(llegir('contingut/irregulars.json')).irregulars;

test('fase 9.9: el món irregulars està obert', () => {
  assert.equal(mons.MON_IRREGULARS.disponible, true);
  assert.equal(mons.monPerId('irregulars'), mons.MON_IRREGULARS);
});

test('fase 9.9: el Progrés agrupa per verb base o per patró segons el món', () => {
  assert.equal(mons.MON_PHRASALS.grupProgres.valor(phrasals.find((e) => e.id === 'put-off')), 'put');
  assert.equal(mons.MON_IRREGULARS.grupProgres.valor(irregulars.find((e) => e.id === 'go')), mons.PATRONS.ABC);
  for (const mon of [mons.MON_PHRASALS, mons.MON_IRREGULARS]) {
    assert.ok(mon.grupProgres.titol);
    assert.ok(mon.pistaDiccionari && !mon.pistaDiccionari.includes('<'));
  }
});

test('fase 9.9: index.html i app.js adapten els textos al món', () => {
  const html = llegir('index.html');
  assert.match(html, /id="diccionari-pista"/);
  assert.match(html, /id="progres-grup-titol"/);
  const app = llegir('js/app.js');
  assert.match(app, /mon\.pistaDiccionari/);
  assert.match(app, /mon\.grupProgres/);
  assert.doesNotMatch(app, /entry\.verb/);
});
