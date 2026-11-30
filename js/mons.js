import { NIVELLS, TEMES, comptaPerTema, comptaPerVerb, filtraConjunt } from './dades.js?v=20';
import { generaPreguntaA, generaPreguntaB, generaPreguntaC, generaParelles } from './preguntes.js?v=20';
import {
  generaCompletaFrase, generaEscriuForma, generaParellesIrregulars, generaTriaForma
} from './preguntes-irregulars.js?v=20';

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

export const MONS_APP = {
  phrasals: MON_PHRASALS,
  irregulars: MON_IRREGULARS,
  connectors: {
    id: 'connectors',
    nom: 'Connectors',
    emoji: '🔗',
    disponible: false,
    subtitol: 'Connectors per a la redacció de la PAU ✍️',
    fitxer: 'connectors'
  }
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
