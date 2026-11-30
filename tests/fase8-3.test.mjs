import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base = new URL('../js/', import.meta.url).href;
const mons = await import(`${base}mons.js?v=22`);
const preguntes = await import(`${base}preguntes.js?v=22`);

const conjunt = JSON.parse(await readFile(new URL('../contingut/phrasals.json', import.meta.url), 'utf8'));
const dades = conjunt.phrasals;
const putOff = dades.find((entry) => entry.id === 'put-off');

test('fase 8.3: entrades treu la llista del conjunt i buit si no n’hi ha', () => {
  assert.equal(mons.MON_PHRASALS.entrades({ phrasals: dades }).length, 161);
  assert.deepEqual(mons.MON_PHRASALS.entrades({}), []);
});

test('fase 8.3: titol i pronuncia d’un phrasal', () => {
  assert.equal(mons.MON_PHRASALS.titol(putOff), 'put off');
  assert.equal(mons.MON_PHRASALS.pronuncia(putOff), 'put off');
});

test('fase 8.3: targeta davant i darrere', () => {
  const targeta = mons.MON_PHRASALS.targeta(putOff);
  assert.equal(targeta.davant.titol, 'put off');
  assert.equal(targeta.davant.text, putOff.forat);
  assert.equal(targeta.darrere.etiqueta, '📖 Estudis');
  assert.equal(targeta.darrere.significat, putOff.significat);
});

test('fase 8.3: grupsFiltres replica els grups de filtres.js', () => {
  const grups = mons.MON_PHRASALS.grupsFiltres(dades, {});
  assert.equal(grups.length, 4);
  assert.deepEqual(grups.map((g) => g.titol), [
    '🎯 Resultats', '🔤 Per verb base', '🏷️ Per tema', '📈 Per nivell'
  ]);
  assert.deepEqual(grups[0].opcions[0], ['tots', '🌐 Tots', 161]);
  assert.ok(grups[1].opcions.some((opcio) => opcio[0] === 'verb:get' && opcio[1] === 'get' && opcio[2] === 12));
  const sumaNivells = grups[3].opcions.reduce((total, opcio) => total + opcio[2], 0);
  assert.equal(sumaNivells, 161);
});

test('fase 8.3: filtra per verb', () => {
  assert.equal(mons.MON_PHRASALS.filtra(dades, 'verb:get', {}).length, 12);
});

test('fase 8.3: camps de cerca i semblants', () => {
  assert.equal(mons.MON_PHRASALS.campsCerca(putOff)[0], 'put off');
  assert.deepEqual(mons.MON_PHRASALS.semblants({}), []);
});

test('fase 8.3: generadors del joc i parelles', () => {
  assert.equal(mons.MON_PHRASALS.joc.generadors.A, preguntes.generaPreguntaA);
  assert.equal(mons.MON_PHRASALS.joc.generadors.B, preguntes.generaPreguntaB);
  assert.equal(mons.MON_PHRASALS.joc.generadors.C, preguntes.generaPreguntaC);
  assert.equal(mons.MON_PHRASALS.joc.parelles, preguntes.generaParelles);
});

test('fase 8.3: MONS_APP té els tres mons, tots disponibles (fase 10.7)', () => {
  assert.deepEqual(Object.keys(mons.MONS_APP), ['phrasals', 'irregulars', 'connectors']);
  assert.equal(mons.MONS_APP.phrasals.disponible, true);
  assert.equal(mons.MONS_APP.irregulars.disponible, true); // obert a la fase 9.9
  assert.equal(mons.MONS_APP.connectors.disponible, true);
});

test('fase 8.3: monPerId cau a phrasals si no existeix o no està disponible', () => {
  assert.equal(mons.monPerId('phrasals'), mons.MON_PHRASALS);
  assert.equal(mons.monPerId('irregulars'), mons.MONS_APP.irregulars);
  assert.equal(mons.monPerId('connectors'), mons.MONS_APP.connectors);
  assert.equal(mons.monPerId('xyz'), mons.MON_PHRASALS);
});
