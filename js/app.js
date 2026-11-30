import { carregaConjunt } from './dades.js?v=20';
import { carregaEstat, desaEstat, desaSo, esborraProgres, estatPerDefecte, vistaMon, canviaMon } from './progres.js?v=20';
import { monPerId, opcionsSelector } from './mons.js?v=20';
import { iniciaRepas } from './repas.js?v=20';
import { iniciaDiccionari } from './diccionari.js?v=20';
import { iniciaJoc } from './joc.js?v=20';
import { creaSo } from './so.js?v=20';
import { creaClientRanking, iniciaInicials, iniciaRanking } from './ranking.js?v=20';
import { fixaMon, iniciaAnalitica, registra, registraPantalla } from './analitica.js?v=20';

const PANTALLES = ['inici', 'repas', 'joc', 'gameover', 'inicials', 'ranking', 'diccionari', 'progres'];
const NOMBRE = new Intl.NumberFormat('ca-ES');
iniciaAnalitica(); // abans de la primera pantalla, perquè compti la primera visita
const estat = carregaEstat();
const mon = monPerId(estat.monActiu);
canviaMon(estat, mon.id);
const vista = vistaMon(estat, mon.id);
fixaMon(mon.id);
const so = creaSo({ activat: () => estat.so });
let conjunt = null;
let entrades = [];
let repas = null;
let diccionari = null;
let joc = null;
let modalAccio = null;
const clientRanking = creaClientRanking({ mon: () => mon.id });
const ranking = iniciaRanking({ estat: vista, client: clientRanking });
const inicials = iniciaInicials({
  estat,
  client: clientRanking,
  desa,
  partida: () => joc?.resultat() ?? null,
  navega: (hash) => { location.hash = hash; },
  enDesat: ({ posicioSetmana, posicioSempre }) => {
    registra('ranking_guardat', { posicio_setmana: posicioSetmana });
    ranking.prepara({ periode: 'setmana', posicioSetmana, posicioSempre });
  },
  marcaGuardat: () => joc?.marcaGuardat(),
  avisa
});
let ultimFocus = null;
let tempsAvis;

function node(id) {
  return document.getElementById(id);
}

function desa() {
  desaEstat(estat);
}

function avisa(text) {
  const element = node('aviso');
  element.textContent = text;
  element.classList.add('visible');
  clearTimeout(tempsAvis);
  tempsAvis = setTimeout(() => element.classList.remove('visible'), 2400);
}

function obreModal({ titol, text, confirmar, accio, nomesConfirmar = false }) {
  ultimFocus = document.activeElement;
  node('modal-titol').textContent = titol;
  node('modal-text').textContent = text;
  node('modal-confirma').textContent = confirmar ?? '✅ Entesos';
  node('modal-cancella').hidden = nomesConfirmar;
  modalAccio = accio ?? null;
  node('modal').hidden = false;
  node('modal-confirma').focus();
}

function tancaModal() {
  node('modal').hidden = true;
  modalAccio = null;
  ultimFocus?.focus();
}

function avisProperament(fase) {
  obreModal({
    titol: '🚧 Properament!',
    text: `La pantalla de ${fase} arriba a la següent fase. Mentrestant, entrena't amb les targetes 📚.`,
    confirmar: '👍 Entesos',
    nomesConfirmar: true
  });
}

function renderSo() {
  const boto = node('boto-so');
  boto.textContent = estat.so ? '🔊' : '🔇';
  boto.setAttribute('aria-pressed', String(estat.so));
  boto.setAttribute('aria-label', estat.so ? 'Silenciar el so' : 'Activar el so');
}

function renderSelector() {
  // Si el servidor encara serveix un index.html antic (memòria cau d'Aruba), no ha de petar.
  const contenidor = node('selector-mons');
  contenidor?.replaceChildren(...opcionsSelector(mon.id).map((opcio) => {
    const boto = document.createElement('button');
    boto.type = 'button';
    boto.className = 'boto-mon';
    boto.textContent = opcio.disponible ? opcio.text : `${opcio.text} 🔜`;
    boto.setAttribute('aria-pressed', String(opcio.actiu));
    if (!opcio.disponible) boto.classList.add('mon-aviat');
    boto.addEventListener('click', () => {
      if (!opcio.disponible) {
        avisa('🔜 Aviat! Estem preparant aquest món.');
        return;
      }
      if (opcio.actiu) return;
      canviaMon(estat, opcio.id);
      desa();
      location.reload();
    });
    return boto;
  }));
  for (const [id, text] of [
    ['subtitol-inici', mon.subtitol],
    ['diccionari-pista', mon.pistaDiccionari],
    ['progres-grup-titol', mon.grupProgres.titol]
  ]) {
    const element = node(id);
    if (element) element.textContent = text;
  }
  node('diccionari-cerca')?.setAttribute('aria-label', `Cerca ${mon.nomPlural}`);
}

function renderResum() {
  if (!conjunt) return;
  const dominats = entrades.filter((entry) => vista.leitner[entry.id]?.caixa === 3).length;
  const record = vista.records[0]?.punts ?? 0;
  const dies = estat.ratxaDies.dies ?? 0;
  node('resum-dominats').textContent = `${dominats}/${entrades.length}`;
  node('resum-record').textContent = NOMBRE.format(record);
  node('resum-ratxa').textContent = `${dies} ${dies === 1 ? 'dia' : 'dies'}`;
}

function creaBarra(valor, total, color, clase) {
  const barra = document.createElement('div');
  barra.className = clase;
  const farcit = document.createElement('div');
  farcit.style.width = `${total ? (valor / total) * 100 : 0}%`;
  farcit.style.background = `var(${color})`;
  barra.append(farcit);
  return barra;
}

function renderProgres() {
  if (!conjunt) return;
  const comptes = { nous: 0, caixa1: 0, caixa2: 0, caixa3: 0 };
  // Grups del Progrés segons el món (verb base als phrasals, patró als irregulars).
  const grups = new Map();
  for (const entry of entrades) {
    const caixa = vista.leitner[entry.id]?.caixa ?? 0;
    const clau = caixa === 0 ? 'nous' : `caixa${caixa}`;
    comptes[clau] += 1;
    const valor = mon.grupProgres.valor(entry);
    const grup = grups.get(valor) ?? { valor, quantitat: 0, dominats: 0 };
    grup.quantitat += 1;
    if (caixa === 3) grup.dominats += 1;
    grups.set(valor, grup);
  }
  const ordenats = [...grups.values()]
    .sort((a, b) => b.quantitat - a.quantitat || String(a.valor).localeCompare(String(b.valor), 'ca'));

  const caixes = [
    ['🆕 Nous', comptes.nous, '--cian'],
    ['😵 Caixa 1', comptes.caixa1, '--vermell'],
    ['🤔 Caixa 2', comptes.caixa2, '--groc'],
    ['🧠 Caixa 3 (dominats)', comptes.caixa3, '--verd']
  ];
  node('caixes').replaceChildren(...caixes.map(([etiqueta, quantitat, color]) => {
    const fila = document.createElement('div');
    fila.className = 'caixa';
    const nom = document.createElement('span');
    nom.textContent = etiqueta;
    const numero = document.createElement('span');
    numero.className = 'caixa-num';
    numero.textContent = String(quantitat);
    fila.append(nom, numero, creaBarra(quantitat, entrades.length, color, 'caixa-barra'));
    return fila;
  }));

  node('progres-verbs').replaceChildren(...ordenats.map(({ valor, quantitat, dominats }) => {
    const fila = document.createElement('div');
    fila.className = 'verb';
    const nom = document.createElement('strong');
    nom.textContent = valor;
    const comptatge = document.createElement('span');
    comptatge.textContent = `${dominats}/${quantitat}`;
    fila.append(nom, comptatge, creaBarra(dominats, quantitat, '--verd', 'verb-barra'));
    return fila;
  }));
}

function mostraPantalla() {
  const hash = location.hash.replace('#', '');
  const activa = PANTALLES.includes(hash) ? hash : 'inici';
  for (const id of PANTALLES) node(id).hidden = id !== activa;
  registraPantalla(activa);
  if (activa !== 'joc') joc?.atura();
  if (activa === 'joc') joc?.mostra();
  if (activa === 'progres') renderProgres();
  if (activa === 'repas') repas?.mostra();
  if (activa === 'diccionari') diccionari?.mostra();
  if (activa === 'inicials') inicials.mostra();
  if (activa === 'ranking') ranking.mostra();
  if (activa === 'inici') renderResum();
}

async function carregaDades() {
  try {
    conjunt = await carregaConjunt(mon.fitxer);
    entrades = mon.entrades(conjunt);
    if (!Array.isArray(entrades) || entrades.length === 0) {
      throw new Error('Fitxer de dades buit');
    }
    node('error-dades').hidden = true;
    node('boto-retry').hidden = true;
    repas = iniciaRepas({ estat: vista, phrasals: entrades, mon, desa, avisa });
    diccionari = iniciaDiccionari({
      estat: vista,
      phrasals: entrades,
      mon,
      desa,
      avisa,
      navega: (hash) => { location.hash = hash; },
      repas,
      aleatori: Math.random
    });
    joc = iniciaJoc({
      phrasals: entrades,
      mon,
      leitner: () => vista.leitner,
      estat: () => vista,
      desa,
      so,
      demanaToken: () => clientRanking.demanaToken(),
      navega: (hash) => { location.hash = hash; }
    });
    renderResum();
    mostraPantalla();
  } catch (error) {
    console.error(error);
    node('error-dades').hidden = false;
    node('boto-retry').hidden = false;
    avisa('📡 No s’han pogut carregar les targetes.');
  }
}

// L'AudioContext només es pot activar dins d'un gest que compti com a activació de l'usuari.
// Al mòbil, pointerdown NO compta (iPhone): cal pointerup/touchend/click.
for (const tipus of ['pointerup', 'touchend', 'click', 'keydown']) {
  document.addEventListener(tipus, () => so.desperta(), { passive: true });
}

node('boto-so').addEventListener('click', () => {
  desaSo(estat, !estat.so);
  desa();
  so.desperta();
  renderSo();
});

node('resum-inici').addEventListener('click', () => {
  location.hash = '#progres';
});

document.querySelectorAll('[data-ruta]').forEach((boto) => {
  boto.addEventListener('click', () => {
    location.hash = boto.dataset.ruta;
  });
});

document.querySelectorAll('[data-fase]').forEach((boto) => {
  boto.addEventListener('click', () => avisProperament('rànquing'));
});

node('repas-a-jugar').addEventListener('click', () => {
  location.hash = '#joc';
});

node('gameover-repassa').addEventListener('click', () => {
  const ids = joc?.fallats() ?? [];
  if (ids.length === 0) return;
  location.hash = '#repas';
  repas?.comenca(ids, 'fallats');
  repas?.mostra();
});

node('gameover-ranking').addEventListener('click', () => {
  const partida = joc?.resultat();
  if (!partida) {
    avisProperament('rànquing');
    return;
  }
  if (partida.guardat) return;
  const avis = node('gameover-ranking-avis');
  if (!partida.token) {
    const text = '📡 Sense connexió: la puntuació només s’ha guardat al teu dispositiu';
    avis.textContent = text;
    avis.hidden = false;
    avisa(text);
    return;
  }
  avis.textContent = '';
  avis.hidden = true;
  location.hash = '#inicials';
});

node('boto-esborra').addEventListener('click', () => {
  obreModal({
    titol: '🗑️ Esborrar el progrés?',
    text: 'Perdràs els phrasals dominats, els preferits, els rècords i la ratxa. No es pot desfer.',
    confirmar: '🗑️ Sí, esborra-ho',
    accio: () => {
      esborraProgres();
      Object.assign(estat, estatPerDefecte());
      canviaMon(estat, mon.id);
      desa();
      repas?.refresca();
      renderResum();
      renderProgres();
      renderSo();
      avisa('🧹 Progrés esborrat!');
    }
  });
});

node('modal-confirma').addEventListener('click', () => {
  const accio = modalAccio;
  tancaModal();
  accio?.();
});
node('modal-cancella').addEventListener('click', tancaModal);
node('modal').addEventListener('click', (esdeveniment) => {
  if (esdeveniment.target === node('modal')) tancaModal();
});
document.addEventListener('keydown', (esdeveniment) => {
  if (esdeveniment.key === 'Escape' && !node('modal').hidden) tancaModal();
});

node('boto-retry').addEventListener('click', carregaDades);
window.addEventListener('hashchange', mostraPantalla);

function registraServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registre = navigator.serviceWorker.register('sw.js?v=20');
    registre.catch((error) => console.warn('SW no registrat', error));
  } catch (error) {
    console.warn('SW no registrat', error);
  }
}

renderSo();
renderSelector();
mostraPantalla();
carregaDades();
window.addEventListener('load', registraServiceWorker, { once: true });
