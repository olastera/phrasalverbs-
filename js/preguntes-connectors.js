// Minijocs del món 🔗 connectors. Funcions pures: reben les entrades de contingut/connectors.json.
// Només es fan servir els distractors revisats a mà de les dades (mai se n'inventen).
import { barreja, generaParelles } from './preguntes.js?v=22';

export const FUNCIONS = {
  addicio: '➕ Addició', contrast: '⚖️ Contrast', causa: '🔍 Causa',
  consequencia: '➡️ Conseqüència', finalitat: '🎯 Finalitat', condicio: '❓ Condició',
  exemple: '💡 Exemple', ordre: '🔢 Ordre', temps: '⏰ Temps', conclusio: '🏁 Conclusió',
  opinio: '🗣️ Opinió', emfasi: '❗ Èmfasi', reformulacio: '🔄 Reformulació',
  comparacio: '🟰 Comparació'
};

function triaEntrada(entrades, { aleatori, exclosos = [], id }) {
  if (id) return entrades.find((entry) => entry.id === id) ?? null;
  const disponibles = entrades.filter((entry) => !exclosos.includes(entry.id));
  const pool = disponibles.length > 0 ? disponibles : entrades;
  return pool[Math.floor(aleatori() * pool.length)] ?? null;
}

// Majúscula inicial quan el forat és a l'inici d'una frase ("However," i no "however,").
export function ambMajuscula(text, inici) {
  return inici && text ? text[0].toUpperCase() + text.slice(1) : text;
}

// Separa un text marcat amb ** en trossos de l'enunciat (els senars, en negreta).
function trossosMarcats(text) {
  return String(text ?? '').split('**').map((tros, index) => (
    index % 2 === 1 ? { text: tros, fort: true, lang: 'en' } : { text: tros, lang: 'en' }
  )).filter((tros) => tros.text !== '');
}

// 🧭 Quina funció té? "however" → ⚖️ Contrast / ➕ Addició / ...
export function generaFuncio(entrades, { aleatori = Math.random, exclosos = [], id } = {}) {
  const entry = triaEntrada(entrades, { aleatori, exclosos, id });
  if (!entry) return null;
  const correcta = FUNCIONS[entry.funcio] ?? entry.funcio;
  const altres = barreja(Object.keys(FUNCIONS).filter((funcio) => funcio !== entry.funcio), aleatori)
    .slice(0, 3)
    .map((funcio) => FUNCIONS[funcio]);
  return {
    tipus: 'A',
    id: entry.id,
    enunciat: [{ text: 'Quina funció té ' }, { text: entry.connector, fort: true, lang: 'en' }, { text: '?' }],
    traduccio: entry.exemple,
    opcions: barreja([correcta, ...altres], aleatori),
    correcta
  };
}

// 🧩 Completa la frase: "___, most students passed." → However / Moreover / ...
export function generaCompleta(entrades, { aleatori = Math.random, exclosos = [], id } = {}) {
  const entry = triaEntrada(entrades, { aleatori, exclosos, id });
  if (!entry) return null;
  const [abans, despres = ''] = entry.forat.split('___');
  const opcions = [entry.connector, ...barreja(entry.distractors, aleatori).slice(0, 3)]
    .map((text) => ambMajuscula(text, entry.iniciFrase));
  return {
    tipus: 'B',
    id: entry.id,
    enunciat: [
      { text: abans, lang: 'en' },
      { text: '___', forat: true },
      { text: despres, lang: 'en' }
    ].filter((tros) => tros.text !== ''),
    traduccio: entry.traduccio,
    opcions: barreja(opcions, aleatori),
    correcta: ambMajuscula(entry.connector, entry.iniciFrase)
  };
}

// 🔁 Substitueix: "Quin connector pot substituir **Moreover**?" → un dels equivalents.
// Sense equivalents, fa una pregunta de Completa.
export function generaSubstitueix(entrades, opcionsGen = {}) {
  const { aleatori = Math.random, exclosos = [], id } = opcionsGen;
  const entry = triaEntrada(entrades, { aleatori, exclosos, id });
  if (!entry) return null;
  if (!entry.equivalents?.length) return generaCompleta(entrades, { ...opcionsGen, aleatori, id: entry.id });
  const equivalent = entry.equivalents[Math.floor(aleatori() * entry.equivalents.length)];
  const opcions = [equivalent, ...barreja(entry.distractors, aleatori).slice(0, 3)]
    .map((text) => ambMajuscula(text, entry.iniciFrase));
  return {
    tipus: 'C',
    id: entry.id,
    enunciat: trossosMarcats(entry.exempleMarcat),
    traduccio: 'Quin connector pot substituir el de la frase?',
    opcions: barreja(opcions, aleatori),
    correcta: ambMajuscula(equivalent, entry.iniciFrase)
  };
}

// ⚡ Parelles: connector ↔ significat. Els equivalents no surten junts a la mateixa ronda.
export function generaParellesConnectors(entrades, opcions = {}) {
  const perConnector = new Map(entrades.map((entry) => [entry.connector.toLowerCase(), entry.id]));
  const adaptades = entrades.map((entry) => ({
    ...entry,
    similars: (entry.equivalents ?? []).map((text) => perConnector.get(text.toLowerCase())).filter(Boolean)
  }));
  return generaParelles(adaptades, opcions);
}
