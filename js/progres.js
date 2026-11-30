const CLAU = 'phrasalhero:v1';
const VERSIO = 1;

// Mons de l'app. El progrés dels phrasals viu a l'arrel de l'estat (com abans dels mons,
// perquè el progrés ja desat no s'hagi de migrar); la resta de mons, a estat.mons[mon].
export const MONS = ['phrasals', 'irregulars', 'connectors'];
const CAMPS_MON = ['leitner', 'preferits', 'repasEnCurs', 'records', 'estadistiques'];

export function estatMonPerDefecte() {
  return {
    leitner: {},
    preferits: [],
    repasEnCurs: null,
    records: [],
    estadistiques: { partides: 0, encerts: 0, errors: 0 }
  };
}

export function estatPerDefecte() {
  return {
    versio: VERSIO,
    ...estatMonPerDefecte(),
    ultimesInicials: '',
    so: true,
    ratxaDies: { ultimDia: '', dies: 0 },
    monActiu: 'phrasals',
    mons: { irregulars: estatMonPerDefecte(), connectors: estatMonPerDefecte() }
  };
}

function normalitzaMon(desat) {
  const base = estatMonPerDefecte();
  if (!desat || typeof desat !== 'object') return base;
  return {
    leitner: desat.leitner && typeof desat.leitner === 'object' ? desat.leitner : {},
    preferits: Array.isArray(desat.preferits) ? desat.preferits : [],
    repasEnCurs: desat.repasEnCurs ?? null,
    records: Array.isArray(desat.records) ? desat.records : [],
    estadistiques: { ...base.estadistiques, ...desat.estadistiques }
  };
}

function normalitzaMons(desats) {
  const mons = {};
  for (const mon of MONS) {
    if (mon !== 'phrasals') mons[mon] = normalitzaMon(desats?.[mon]);
  }
  return mons;
}

// Retorna un objecte amb la mateixa forma que l'estat antic (leitner, preferits, records...)
// però apuntant al món indicat. Les funcions d'aquest fitxer i els mòduls (repas, joc,
// diccionari, ranking) hi treballen sense saber de quin món es tracta.
export function vistaMon(estat, mon = estat.monActiu) {
  if (!mon || mon === 'phrasals' || !MONS.includes(mon)) return estat;
  if (!estat.mons || typeof estat.mons !== 'object') estat.mons = normalitzaMons();
  if (!estat.mons[mon]) estat.mons[mon] = estatMonPerDefecte();
  const vista = {};
  for (const camp of CAMPS_MON) {
    Object.defineProperty(vista, camp, {
      enumerable: true,
      get: () => estat.mons[mon][camp],
      set: (valor) => { estat.mons[mon][camp] = valor; }
    });
  }
  for (const camp of ['versio', 'so', 'ratxaDies', 'ultimesInicials', 'monActiu', 'mons']) {
    Object.defineProperty(vista, camp, {
      enumerable: true,
      get: () => estat[camp],
      set: (valor) => { estat[camp] = valor; }
    });
  }
  return vista;
}

export function canviaMon(estat, mon) {
  if (!MONS.includes(mon)) return false;
  estat.monActiu = mon;
  return true;
}

function storageDisponible(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function carregaEstat(storage) {
  const origen = storageDisponible(storage);
  if (!origen) return estatPerDefecte();
  try {
    const desat = origen.getItem(CLAU);
    if (!desat) return estatPerDefecte();
    const parsejat = JSON.parse(desat);
    if (!parsejat || parsejat.versio !== VERSIO) return estatPerDefecte();
    const base = estatPerDefecte();
    return {
      ...base,
      ...parsejat,
      leitner: parsejat.leitner && typeof parsejat.leitner === 'object' ? parsejat.leitner : {},
      preferits: Array.isArray(parsejat.preferits) ? parsejat.preferits : [],
      records: Array.isArray(parsejat.records) ? parsejat.records : [],
      ratxaDies: { ...base.ratxaDies, ...parsejat.ratxaDies },
      estadistiques: { ...base.estadistiques, ...parsejat.estadistiques },
      monActiu: MONS.includes(parsejat.monActiu) ? parsejat.monActiu : 'phrasals',
      mons: normalitzaMons(parsejat.mons)
    };
  } catch {
    return estatPerDefecte();
  }
}

export function desaEstat(estat, storage) {
  const desti = storageDisponible(storage);
  if (!desti) return false;
  try {
    desti.setItem(CLAU, JSON.stringify(estat));
    return true;
  } catch {
    return false;
  }
}

export function esborraProgres(storage) {
  const desti = storageDisponible(storage);
  try {
    desti?.removeItem(CLAU);
  } catch {
    return false;
  }
  return true;
}

export function actualitzaLeitner(estat, id, encert, dia) {
  const anterior = estat.leitner[id];
  estat.leitner[id] = {
    caixa: encert ? (anterior ? Math.min(anterior.caixa + 1, 3) : 2) : 1,
    vist: dia
  };
  return estat;
}

export function alternaPreferit(estat, id) {
  const index = estat.preferits.indexOf(id);
  if (index >= 0) estat.preferits.splice(index, 1);
  else estat.preferits.push(id);
  return estat;
}

export function desaRepasEnCurs(estat, sessio) {
  estat.repasEnCurs = sessio;
  return estat;
}

export function llegeixRepasEnCurs(estat) {
  const sessio = estat.repasEnCurs;
  if (!sessio || !Array.isArray(sessio.ids) || !Number.isInteger(sessio.index)) return null;
  return { ...sessio, fallats: Array.isArray(sessio.fallats) ? sessio.fallats : [] };
}

function diferenciesDies(diaAnterior, diaActual) {
  const a = Date.parse(`${diaAnterior}T00:00:00Z`);
  const b = Date.parse(`${diaActual}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((b - a) / 86400000);
}

export function registraActivitat(estat, dia) {
  const ratxa = estat.ratxaDies;
  const diferencia = ratxa.ultimDia ? diferenciesDies(ratxa.ultimDia, dia) : null;
  if (ratxa.ultimDia === dia) return estat;
  ratxa.dies = diferencia === 1 ? ratxa.dies + 1 : 1;
  ratxa.ultimDia = dia;
  return estat;
}

export function afegeixRecord(estat, resultat) {
  estat.records.push(resultat);
  estat.records.sort((a, b) => b.punts - a.punts);
  estat.records = estat.records.slice(0, 5);
  return estat;
}

function dataLocal() {
  const data = new Date();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function registraPartida(estat, { punts = 0, encerts = 0, errors = 0, fallats = [], data, dia } = {}) {
  const recordAnterior = estat.records.reduce((maxim, registre) => Math.max(maxim, registre?.punts ?? 0), 0);
  const diaPartida = dia ?? dataLocal();
  for (const id of new Set(fallats)) actualitzaLeitner(estat, id, false, diaPartida);
  afegeixRecord(estat, { punts, encerts, data: data ?? new Date().toISOString() });
  estat.estadistiques.partides += 1;
  estat.estadistiques.encerts += encerts;
  estat.estadistiques.errors += errors;
  registraActivitat(estat, diaPartida);
  return { nouRecord: punts > 0 && punts > recordAnterior, recordAnterior };
}

export function desaSo(estat, so) {
  estat.so = Boolean(so);
  return estat;
}

export function desaInicials(estat, inicials) {
  estat.ultimesInicials = inicials;
  return estat;
}
