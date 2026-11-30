import test from 'node:test';
import assert from 'node:assert/strict';

const base = new URL('../js/', import.meta.url).href;
const progres = await import(`${base}progres.js?v=20`);

function storageFake(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map
  };
}

// Estat tal com el desa la versió publicada abans dels mons (sense monActiu ni mons).
const ESTAT_ANTIC = {
  versio: 1,
  leitner: { 'put-off': { caixa: 3, vist: '2026-11-20' }, 'give-up': { caixa: 1, vist: '2026-11-21' } },
  preferits: ['put-off'],
  repasEnCurs: { ids: ['put-off', 'give-up'], index: 1, ok: 1, ko: 0, fallats: [], filtre: 'tots' },
  records: [{ punts: 420, encerts: 20, data: '2026-11-21T10:00:00Z' }],
  ultimesInicials: 'ANNA',
  so: false,
  ratxaDies: { ultimDia: '2026-11-21', dies: 4 },
  estadistiques: { partides: 7, encerts: 90, errors: 12 }
};

test('fase 8.1: el progrés desat abans dels mons es conserva sencer (phrasals)', () => {
  const storage = storageFake({ 'phrasalhero:v1': JSON.stringify(ESTAT_ANTIC) });
  const estat = progres.carregaEstat(storage);
  assert.deepEqual(estat.leitner, ESTAT_ANTIC.leitner);
  assert.deepEqual(estat.preferits, ['put-off']);
  assert.deepEqual(estat.repasEnCurs, ESTAT_ANTIC.repasEnCurs);
  assert.deepEqual(estat.records, ESTAT_ANTIC.records);
  assert.deepEqual(estat.estadistiques, ESTAT_ANTIC.estadistiques);
  assert.equal(estat.ultimesInicials, 'ANNA');
  assert.equal(estat.so, false);
  assert.deepEqual(estat.ratxaDies, ESTAT_ANTIC.ratxaDies);
  assert.equal(estat.monActiu, 'phrasals');
  assert.deepEqual(estat.mons.irregulars, progres.estatMonPerDefecte());
  assert.deepEqual(estat.mons.connectors, progres.estatMonPerDefecte());
});

test('fase 8.1: vistaMon de phrasals és el mateix estat', () => {
  const estat = progres.estatPerDefecte();
  assert.equal(progres.vistaMon(estat, 'phrasals'), estat);
  assert.equal(progres.vistaMon(estat), estat);
  assert.equal(progres.vistaMon(estat, 'inventat'), estat);
});

test('fase 8.1: la vista d’un altre món separa el progrés però comparteix so, ratxa i inicials', () => {
  const estat = progres.estatPerDefecte();
  const irr = progres.vistaMon(estat, 'irregulars');

  progres.actualitzaLeitner(irr, 'go', true, '2026-11-30');
  progres.alternaPreferit(irr, 'go');
  progres.desaRepasEnCurs(irr, { ids: ['go'], index: 0, ok: 0, ko: 0, fallats: [], filtre: 'tots' });
  progres.registraPartida(irr, { punts: 100, encerts: 5, errors: 1, fallats: ['be'], dia: '2026-11-30' });

  assert.deepEqual(estat.leitner, {});
  assert.deepEqual(estat.preferits, []);
  assert.equal(estat.repasEnCurs, null);
  assert.deepEqual(estat.records, []);
  assert.equal(estat.estadistiques.partides, 0);

  assert.equal(estat.mons.irregulars.leitner.go.caixa, 2);
  assert.equal(estat.mons.irregulars.leitner.be.caixa, 1);
  assert.deepEqual(estat.mons.irregulars.preferits, ['go']);
  assert.deepEqual(estat.mons.irregulars.repasEnCurs.ids, ['go']);
  assert.equal(estat.mons.irregulars.records[0].punts, 100);
  assert.equal(estat.mons.irregulars.estadistiques.partides, 1);
  assert.deepEqual(estat.mons.connectors, progres.estatMonPerDefecte());

  // Globals compartits.
  assert.deepEqual(estat.ratxaDies, { ultimDia: '2026-11-30', dies: 1 });
  progres.desaSo(irr, false);
  assert.equal(estat.so, false);
  progres.desaInicials(irr, 'MARC');
  assert.equal(estat.ultimesInicials, 'MARC');
});

test('fase 8.1: afegeixRecord reassigna records a dins del món', () => {
  const estat = progres.estatPerDefecte();
  const con = progres.vistaMon(estat, 'connectors');
  for (const punts of [10, 60, 20, 50, 30, 40]) progres.afegeixRecord(con, { punts, encerts: 1, data: 'x' });
  assert.deepEqual(estat.mons.connectors.records.map((r) => r.punts), [60, 50, 40, 30, 20]);
  assert.deepEqual(estat.records, []);
});

test('fase 8.1: el progrés dels mons es desa i es recupera', () => {
  const storage = storageFake();
  const estat = progres.estatPerDefecte();
  progres.canviaMon(estat, 'irregulars');
  progres.actualitzaLeitner(progres.vistaMon(estat), 'go', false, '2026-11-30');
  progres.desaEstat(estat, storage);
  const recuperat = progres.carregaEstat(storage);
  assert.equal(recuperat.monActiu, 'irregulars');
  assert.equal(recuperat.mons.irregulars.leitner.go.caixa, 1);
  assert.equal(progres.vistaMon(recuperat).leitner.go.caixa, 1);
});

test('fase 8.1: canviaMon només accepta mons coneguts', () => {
  const estat = progres.estatPerDefecte();
  assert.equal(progres.canviaMon(estat, 'connectors'), true);
  assert.equal(estat.monActiu, 'connectors');
  assert.equal(progres.canviaMon(estat, 'hacker'), false);
  assert.equal(estat.monActiu, 'connectors');
  assert.deepEqual(progres.MONS, ['phrasals', 'irregulars', 'connectors']);
});

test('fase 8.1: dades de mons corruptes o monActiu desconegut no trenquen la càrrega', () => {
  const storage = storageFake({
    'phrasalhero:v1': JSON.stringify({
      ...ESTAT_ANTIC,
      monActiu: 'xyz',
      mons: { irregulars: { leitner: 'no', preferits: 3, records: null }, connectors: 'res' }
    })
  });
  const estat = progres.carregaEstat(storage);
  assert.equal(estat.monActiu, 'phrasals');
  assert.deepEqual(estat.mons.irregulars, progres.estatMonPerDefecte());
  assert.deepEqual(estat.mons.connectors, progres.estatMonPerDefecte());
  assert.deepEqual(estat.leitner, ESTAT_ANTIC.leitner);
});

test('fase 8.1: esborrar el progrés (Object.assign amb l’estat per defecte) buida tots els mons', () => {
  const estat = progres.estatPerDefecte();
  progres.actualitzaLeitner(progres.vistaMon(estat, 'irregulars'), 'go', true, '2026-11-30');
  progres.canviaMon(estat, 'irregulars');
  Object.assign(estat, progres.estatPerDefecte());
  assert.deepEqual(estat.mons.irregulars.leitner, {});
  assert.equal(estat.monActiu, 'phrasals');
});
