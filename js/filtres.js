import { NIVELLS, TEMES, comptaPerTema, comptaPerVerb, filtraConjunt } from './dades.js?v=18';

export function pintaExempleMarcat(desti, exempleMarcat) {
  const trossos = String(exempleMarcat ?? '').split('**');
  desti.replaceChildren(...trossos.map((tros, index) => {
    if (index % 2 === 0) return document.createTextNode(tros);
    const fort = document.createElement('strong');
    fort.textContent = tros;
    return fort;
  }));
}

export const TEXT_XIP_COMENCA = '▶️ Començar';

// Si es passa `alComencar`, el xip triat es converteix en el botó "▶️ Començar"
// i un segon toc sobre el mateix xip crida alComencar(valor).
export function renderFiltres({ contenidor, phrasals, estat, filtre, enCanvi, alComencar }) {
  function creaXip(valor, etiqueta, comptatge) {
    const boto = document.createElement('button');
    boto.type = 'button';
    boto.className = 'xip';
    boto.dataset.filtre = valor;
    boto.dataset.etiqueta = comptatge === undefined ? etiqueta : `${etiqueta} ${comptatge}`;
    boto.setAttribute('aria-pressed', String(valor === filtre));
    boto.textContent = boto.dataset.etiqueta;
    boto.addEventListener('click', () => {
      if (alComencar && boto.classList.contains('xip-comenca')) {
        alComencar(valor);
        return;
      }
      contenidor.querySelectorAll('.xip').forEach((xip) => {
        const triat = xip.dataset.filtre === valor;
        xip.setAttribute('aria-pressed', String(triat));
        if (!alComencar) return;
        xip.classList.toggle('xip-comenca', triat);
        xip.textContent = triat ? TEXT_XIP_COMENCA : xip.dataset.etiqueta;
        if (triat) xip.setAttribute('aria-label', `${xip.dataset.etiqueta}: toca per començar`);
        else xip.removeAttribute('aria-label');
      });
      enCanvi(valor);
    });
    return boto;
  }

  function creaGrup(titol, opcions) {
    const grup = document.createElement('div');
    grup.className = 'grup-filtres';
    const etiqueta = document.createElement('p');
    etiqueta.className = 'grup-titol';
    etiqueta.textContent = titol;
    grup.append(etiqueta, ...opcions.map((opcio) => creaXip(...opcio)));
    return grup;
  }

  const fallatsCount = filtraConjunt(phrasals, 'fallats', estat).length;
  const preferitsCount = filtraConjunt(phrasals, 'favorits', estat).length;
  contenidor.replaceChildren(
    creaGrup('🎯 Resultats', [
      ['tots', '🌐 Tots', phrasals.length],
      ['favorits', '⭐ Els meus', preferitsCount],
      ['fallats', '😵 Els que fallo', fallatsCount]
    ]),
    creaGrup('🔤 Per verb base', comptaPerVerb(phrasals).map((v) => [
      `verb:${v.valor}`, v.valor, v.quantitat
    ])),
    creaGrup('🏷️ Per tema', comptaPerTema(phrasals).map((t) => [
      `tema:${t.valor}`, t.etiqueta, t.quantitat
    ])),
    creaGrup('📈 Per nivell', [1, 2, 3].map((n) => [
      `nivell:${n}`, NIVELLS[n], filtraConjunt(phrasals, `nivell:${n}`, estat).length
    ]))
  );
}
