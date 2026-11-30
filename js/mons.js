import { NIVELLS, TEMES, comptaPerTema, comptaPerVerb, filtraConjunt } from './dades.js?v=22';
import { generaPreguntaA, generaPreguntaB, generaPreguntaC, generaParelles } from './preguntes.js?v=22';
import {
  generaCompletaFrase, generaEscriuForma, generaParellesIrregulars, generaTriaForma
} from './preguntes-irregulars.js?v=22';
import {
  FUNCIONS, generaCompleta, generaFuncio, generaParellesConnectors, generaSubstitueix
} from './preguntes-connectors.js?v=22';

// Grups de filtres compartits entre mons.
function grupResultats(entrades, estat) {
  return {
    titol: '🎯 Resultats',
    opcions: [
      ['tots', '🌐 Tots', entrades.length],
      ['favorits', '⭐ Els meus', filtraConjunt(entrades, 'favorits', estat).length],
      ['fallats', '😵 Els que fallo', filtraConjunt(entrades, 'fallats', estat).length]
    ]
  };
}

function grupNivells(entrades, estat) {
  return {
    titol: '📈 Per nivell',
    opcions: [1, 2, 3].map((n) => [
      `nivell:${n}`, NIVELLS[n], filtraConjunt(entrades, `nivell:${n}`, estat).length
    ])
  };
}

export const MON_PHRASALS = {
  id: 'phrasals',
  nom: 'Phrasals',
  nomPlural: 'phrasals',
  nomSingular: 'phrasal',
  emoji: '🦸',
  disponible: true,
  subtitol: 'Domina els phrasal verbs per a la PAU 💪',
  pistaDiccionari: 'Cerca per anglès, català o sinònim. Tots els phrasals al teu abast. 🔍',
  grupProgres: { titol: '📖 Progrés per verb base', valor: (e) => e.verb },
  fitxer: 'phrasals',
  entrades: (conjunt) => conjunt?.phrasals ?? [],
  titol: (entry) => entry.phrasal,
  pronuncia: (entry) => entry.phrasal,
  targeta: (entry) => ({
    davant: { pregunta: '🤔 Què vol dir?', titol: entry.phrasal, text: entry.forat },
    darrere: {
      etiqueta: TEMES[entry.tema] ?? entry.tema,
      significat: entry.significat,
      sinonim: entry.sinonim,
      exempleMarcat: entry.exempleMarcat,
      traduccio: entry.traduccio
    }
  }),
  filtra: (entrades, filtre, estat) => filtraConjunt(entrades, filtre, estat),
  grupsFiltres: (entrades, estat = {}) => [
    grupResultats(entrades, estat),
    {
      titol: '🔤 Per verb base',
      opcions: comptaPerVerb(entrades).map((v) => [`verb:${v.valor}`, v.valor, v.quantitat])
    },
    {
      titol: '🏷️ Per tema',
      opcions: comptaPerTema(entrades).map((t) => [`tema:${t.valor}`, t.etiqueta, t.quantitat])
    },
    grupNivells(entrades, estat)
  ],
  campsCerca: (entry) => [entry.phrasal, entry.sinonim, entry.significat, entry.exemple, entry.traduccio],
  semblants: (entry) => entry.similars ?? [],
  joc: {
    generadors: { A: generaPreguntaA, B: generaPreguntaB, C: generaPreguntaC },
    etiquetes: { A: '🤔 Què vol dir?', B: '🧩 Completa la frase', C: '🔁 Substitueix' },
    parelles: generaParelles,
    textBonus: '⚡ Uneix cada phrasal amb el seu significat'
  }
};

// Etiquetes dels patrons de formació del passat i el participi.
export const PATRONS = {
  AAA: '🟰 AAA · cut, cut, cut',
  ABB: '✌️ ABB · buy, bought, bought',
  ABA: '🔄 ABA · come, came, come',
  ABC: '🔀 ABC · go, went, gone'
};

export function formesText(entry) {
  return `${entry.infinitiu} · ${entry.passat.join('/')} · ${entry.participi.join('/')}`;
}

export const MON_IRREGULARS = {
  id: 'irregulars',
  nom: 'Irregulars',
  nomPlural: 'verbs',
  nomSingular: 'verb',
  emoji: '🔁',
  disponible: true,
  subtitol: 'Els verbs irregulars: go, went, gone 💥',
  pistaDiccionari: 'Cerca qualsevol forma (went, gone…) o en català. Tots els verbs al teu abast. 🔍',
  grupProgres: { titol: '🔤 Progrés per patró', valor: (e) => PATRONS[e.patro] ?? e.patro },
  fitxer: 'irregulars',
  entrades: (conjunt) => conjunt?.irregulars ?? [],
  titol: (e) => e.infinitiu,
  pronuncia: (e) => `${e.infinitiu}, ${e.passat[0]}, ${e.participi[0]}`,
  targeta: (e) => ({
    davant: { pregunta: '🔁 Quines són les formes?', titol: e.infinitiu, text: e.significat },
    darrere: {
      etiqueta: PATRONS[e.patro] ?? e.patro,
      significat: formesText(e),
      sinonim: '',
      exempleMarcat: e.exempleMarcatPassat,
      traduccio: e.traduccioPassat
    }
  }),
  filtra: (entrades, filtre, estat) => filtre?.startsWith('patro:')
    ? entrades.filter((e) => e.patro === filtre.slice(6))
    : filtraConjunt(entrades, filtre, estat),
  grupsFiltres: (entrades, estat = {}) => [
    grupResultats(entrades, estat),
    {
      titol: '🔤 Per patró',
      opcions: ['AAA', 'ABB', 'ABA', 'ABC']
        .map((p) => [p, entrades.filter((e) => e.patro === p).length])
        .filter(([, quantitat]) => quantitat > 0)
        .map(([p, quantitat]) => [`patro:${p}`, PATRONS[p], quantitat])
    },
    grupNivells(entrades, estat)
  ],
  campsCerca: (e) => [e.infinitiu, e.passat.join(' '), e.participi.join(' '), e.significat,
    e.exemplePassat, e.exempleParticipi, e.traduccioPassat, e.traduccioParticipi],
  semblants: (e) => e.confusions ?? [],
  // Al diccionari: l'exemple del participi i el consell.
  extres: (e) => [{ exempleMarcat: e.exempleMarcatParticipi, traduccio: e.traduccioParticipi }],
  nota: (e) => e.nota ?? '',
  joc: {
    generadors: { T: generaTriaForma, F: generaCompletaFrase, E: generaEscriuForma },
    etiquetes: { T: '🎯 Tria la forma', F: '🧩 Completa la frase', E: '✍️ Escriu-la' },
    parelles: generaParellesIrregulars,
    textBonus: '⚡ Uneix cada verb amb el seu participi',
    textTria: 'tria el participi'
  }
};

export const REGISTRES = { formal: '🎩 Formal', neutre: '🙂 Neutre', informal: '😎 Informal' };

// Agrupa per un camp en l'ordre de les etiquetes, només els grups que tenen entrades.
function grupPer(entrades, titol, prefix, camp, etiquetes) {
  return {
    titol,
    opcions: Object.keys(etiquetes)
      .map((valor) => [valor, entrades.filter((e) => e[camp] === valor).length])
      .filter(([, quantitat]) => quantitat > 0)
      .map(([valor, quantitat]) => [`${prefix}:${valor}`, etiquetes[valor], quantitat])
  };
}

export const MON_CONNECTORS = {
  id: 'connectors',
  nom: 'Connectors',
  nomPlural: 'connectors',
  nomSingular: 'connector',
  emoji: '🔗',
  disponible: true,
  subtitol: 'Connectors per a la redacció de la PAU ✍️',
  pistaDiccionari: 'Cerca en anglès o en català. Tots els connectors al teu abast. 🔍',
  grupProgres: { titol: '🧭 Progrés per funció', valor: (e) => FUNCIONS[e.funcio] ?? e.funcio },
  fitxer: 'connectors',
  entrades: (conjunt) => conjunt?.connectors ?? [],
  titol: (e) => e.connector,
  pronuncia: (e) => e.connector,
  targeta: (e) => ({
    davant: { pregunta: '🔗 Què vol dir?', titol: e.connector, text: e.forat },
    darrere: {
      etiqueta: `${FUNCIONS[e.funcio] ?? e.funcio} · ${REGISTRES[e.registre] ?? e.registre}`,
      significat: e.significat,
      sinonim: (e.equivalents ?? []).join(', '),
      exempleMarcat: e.exempleMarcat,
      traduccio: e.traduccio
    }
  }),
  filtra: (entrades, filtre, estat) => {
    if (filtre?.startsWith('funcio:')) return entrades.filter((e) => e.funcio === filtre.slice(7));
    if (filtre?.startsWith('registre:')) return entrades.filter((e) => e.registre === filtre.slice(9));
    return filtraConjunt(entrades, filtre, estat);
  },
  grupsFiltres: (entrades, estat = {}) => [
    grupResultats(entrades, estat),
    grupPer(entrades, '🧭 Per funció', 'funcio', 'funcio', FUNCIONS),
    grupPer(entrades, '🎩 Per registre', 'registre', 'registre', REGISTRES),
    grupNivells(entrades, estat)
  ],
  campsCerca: (e) => [e.connector, (e.equivalents ?? []).join(' '), e.significat, e.exemple, e.traduccio],
  // Els equivalents són textos: es busquen els connectors de la llista que diuen el mateix.
  semblants: (e, entrades = []) => {
    const textos = new Set((e.equivalents ?? []).map((text) => text.toLowerCase()));
    return entrades.filter((altre) => textos.has(altre.connector.toLowerCase())).map((altre) => altre.id);
  },
  nota: (e) => e.nota ?? '',
  joc: {
    generadors: { A: generaFuncio, B: generaCompleta, C: generaSubstitueix },
    etiquetes: { A: '🧭 Quina funció té?', B: '🧩 Completa la frase', C: '🔁 Substitueix' },
    parelles: generaParellesConnectors,
    textBonus: '⚡ Uneix cada connector amb el seu significat'
  }
};

export const MONS_APP = {
  phrasals: MON_PHRASALS,
  irregulars: MON_IRREGULARS,
  connectors: MON_CONNECTORS
};

export function monPerId(id) {
  const mon = MONS_APP[id];
  return mon && mon.disponible === true ? mon : MON_PHRASALS;
}

// Opcions del selector d'Inici, en l'ordre de MONS_APP. Si el món desat no està
// disponible, monPerId ja el substitueix per phrasals.
export function opcionsSelector(monActiu) {
  const actiu = monPerId(monActiu).id;
  return Object.values(MONS_APP).map((mon) => ({
    id: mon.id,
    text: `${mon.emoji} ${mon.nom}`,
    actiu: mon.id === actiu,
    disponible: mon.disponible === true
  }));
}
