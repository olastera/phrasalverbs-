import { MON_PHRASALS } from './mons.js?v=19';

export function pintaExempleMarcat(desti, exempleMarcat) {
  const trossos = String(exempleMarcat ?? '').split('**');
  desti.replaceChildren(...trossos.map((tros, index) => {
    if (index % 2 === 0) return document.createTextNode(tros);
    const fort = document.createElement('strong');
    fort.textContent = tros;
    return fort;
  }));
}

// Consell amb *cursiva* i ~~ratllat~~ (error típic), sense innerHTML.
export function pintaNota(desti, text) {
  const nodes = [];
  const patro = /~~(.+?)~~|\*(.+?)\*/g;
  const font = String(text ?? '');
  let ultim = 0;
  for (const coincidencia of font.matchAll(patro)) {
    if (coincidencia.index > ultim) nodes.push(document.createTextNode(font.slice(ultim, coincidencia.index)));
    const element = document.createElement(coincidencia[1] !== undefined ? 's' : 'em');
    element.textContent = coincidencia[1] ?? coincidencia[2];
    nodes.push(element);
    ultim = coincidencia.index + coincidencia[0].length;
  }
  if (ultim < font.length) nodes.push(document.createTextNode(font.slice(ultim)));
  desti.replaceChildren(...nodes);
}

export const TEXT_XIP_COMENCA = '▶️ Començar';

// Si es passa `alComencar`, el xip triat es converteix en el botó "▶️ Començar"
// i un segon toc sobre el mateix xip crida alComencar(valor).
export function renderFiltres({ contenidor, phrasals, estat, filtre, enCanvi, alComencar, mon = MON_PHRASALS }) {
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

  // Els grups surten del descriptor del món.
  const grups = mon.grupsFiltres(phrasals, estat);
  contenidor.replaceChildren(...grups.map((grup) => creaGrup(grup.titol, grup.opcions)));
}
