import { NIVELLS, TEMES, comptaPerTema, comptaPerVerb, filtraConjunt } from './dades.js?v=19';
import { generaPreguntaA, generaPreguntaB, generaPreguntaC, generaParelles } from './preguntes.js?v=19';

export const MON_PHRASALS = {
  id: 'phrasals',
  nom: 'Phrasals',
  emoji: '🦸',
  disponible: true,
  subtitol: 'Domina els phrasal verbs per a la PAU 💪',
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
    {
      titol: '🎯 Resultats',
      opcions: [
        ['tots', '🌐 Tots', entrades.length],
        ['favorits', '⭐ Els meus', filtraConjunt(entrades, 'favorits', estat).length],
        ['fallats', '😵 Els que fallo', filtraConjunt(entrades, 'fallats', estat).length]
      ]
    },
    {
      titol: '🔤 Per verb base',
      opcions: comptaPerVerb(entrades).map((v) => [`verb:${v.valor}`, v.valor, v.quantitat])
    },
    {
      titol: '🏷️ Per tema',
      opcions: comptaPerTema(entrades).map((t) => [`tema:${t.valor}`, t.etiqueta, t.quantitat])
    },
    {
      titol: '📈 Per nivell',
      opcions: [1, 2, 3].map((n) => [
        `nivell:${n}`, NIVELLS[n], filtraConjunt(entrades, `nivell:${n}`, estat).length
      ])
    }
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

export const MONS_APP = {
  phrasals: MON_PHRASALS,
  irregulars: {
    id: 'irregulars',
    nom: 'Irregulars',
    emoji: '🔁',
    disponible: false,
    subtitol: 'Els verbs irregulars: go, went, gone 💥',
    fitxer: 'irregulars'
  },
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
