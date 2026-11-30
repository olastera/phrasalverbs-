// Minijocs del món 🔁 irregulars. Funcions pures: reben les entrades de contingut/irregulars.json.
import { barreja, generaParelles } from './preguntes.js?v=19';

const NOMS_TEMPS = { passat: 'passat', participi: 'participi' };

function triaEntrada(entrades, { aleatori, exclosos = [], id }) {
  if (id) return entrades.find((entry) => entry.id === id) ?? null;
  const disponibles = entrades.filter((entry) => !exclosos.includes(entry.id));
  const pool = disponibles.length > 0 ? disponibles : entrades;
  return pool[Math.floor(aleatori() * pool.length)] ?? null;
}

// Passat o participi a l'atzar (una sola crida a aleatori).
function triaTemps(aleatori) {
  return aleatori() < 0.5 ? 'passat' : 'participi';
}

function distractorsDe(entry, temps) {
  return temps === 'passat' ? entry.distractorsPassat : entry.distractorsParticipi;
}

function opcionsAmb(correcta, distractors, aleatori) {
  return barreja([correcta, ...distractors.slice(0, 3)], aleatori);
}

// Normalitza el que escriu l'alumne: minúscules, sense espais de més ni apòstrofs tipogràfics.
export function normalitzaForma(text) {
  return String(text ?? '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
}

export function esFormaCorrecta(text, formes) {
  const escrit = normalitzaForma(text);
  return escrit !== '' && formes.some((forma) => normalitzaForma(forma) === escrit);
}

// 🎯 Tria la forma: "Passat de bring?" → brought / bringed / bought / bring
export function generaTriaForma(entrades, { aleatori = Math.random, exclosos = [], id } = {}) {
  const entry = triaEntrada(entrades, { aleatori, exclosos, id });
  if (!entry) return null;
  const temps = triaTemps(aleatori);
  const correcta = entry[temps][0];
  return {
    tipus: 'T',
    id: entry.id,
    temps,
    enunciat: [
      { text: `${temps === 'passat' ? 'Passat' : 'Participi'} de ` },
      { text: entry.infinitiu, fort: true, lang: 'en' },
      { text: '?' }
    ],
    opcions: opcionsAmb(correcta, distractorsDe(entry, temps), aleatori),
    correcta,
    correctes: entry[temps]
  };
}

// 🧩 Completa la frase: "We ___ to the beach yesterday. (go)" → went
export function generaCompletaFrase(entrades, { aleatori = Math.random, exclosos = [], id } = {}) {
  const entry = triaEntrada(entrades, { aleatori, exclosos, id });
  if (!entry) return null;
  const temps = triaTemps(aleatori);
  const forat = temps === 'passat' ? entry.foratPassat : entry.foratParticipi;
  const [abans, despres = ''] = forat.split('___');
  const correcta = entry[temps][0];
  return {
    tipus: 'F',
    id: entry.id,
    temps,
    enunciat: [
      { text: abans, lang: 'en' },
      { text: '___', forat: true },
      { text: despres, lang: 'en' },
      { text: ` (${entry.infinitiu})`, lang: 'en', suau: true }
    ],
    traduccio: temps === 'passat' ? entry.traduccioPassat : entry.traduccioParticipi,
    opcions: opcionsAmb(correcta, distractorsDe(entry, temps), aleatori),
    correcta,
    correctes: entry[temps]
  };
}

// ✍️ Escriu-la: "go → ___ → gone" i l'alumne escriu la forma que falta.
export function generaEscriuForma(entrades, { aleatori = Math.random, exclosos = [], id } = {}) {
  const entry = triaEntrada(entrades, { aleatori, exclosos, id });
  if (!entry) return null;
  const temps = triaTemps(aleatori);
  const passat = temps === 'passat' ? null : entry.passat.join('/');
  const participi = temps === 'participi' ? null : entry.participi.join('/');
  const tros = (text) => (text === null ? { text: '___', forat: true } : { text, lang: 'en' });
  return {
    tipus: 'E',
    id: entry.id,
    temps,
    escriu: true,
    enunciat: [
      { text: entry.infinitiu, fort: true, lang: 'en' },
      { text: ' → ' },
      tros(passat),
      { text: ' → ' },
      tros(participi)
    ],
    traduccio: `${entry.significat} · escriu el ${NOMS_TEMPS[temps]}`,
    opcions: [],
    correcta: entry[temps][0],
    correctes: entry[temps]
  };
}

// ⚡ Parelles: infinitiu ↔ participi (reaprofita generaParelles dels phrasals).
export function generaParellesIrregulars(entrades, opcions = {}) {
  const adaptades = entrades.map((entry) => ({
    ...entry,
    significat: entry.participi.join('/'),
    similars: entry.confusions ?? []
  }));
  return generaParelles(adaptades, opcions);
}
