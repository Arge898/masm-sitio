/**
 * Home · Lista de servicios con imagen sincronizada y fórmula de eficiencia.
 */
(() => {
  'use strict';

  /* ---------- Servicios: la imagen fija cambia según el servicio activo ---------- */
  const block = document.querySelector('[data-svc]');
  if (block) {
    const items = [...block.querySelectorAll('[data-svc-item]')];
    const frames = [...block.querySelectorAll('[data-svc-frame]')];
    const counter = block.querySelector('[data-svc-current]');
    const desktop = window.matchMedia('(min-width: 900px)');
    let hovering = false;
    let current = items[0]?.dataset.svcItem;

    const activate = (id) => {
      if (!id || id === current) return;
      current = id;
      items.forEach((it, i) => {
        const on = it.dataset.svcItem === id;
        it.classList.toggle('is-active', on);
        if (on && counter) counter.textContent = String(i + 1).padStart(2, '0');
      });
      frames.forEach((f) => f.classList.toggle('is-active', f.dataset.svcFrame === id));
    };

    items.forEach((it) => {
      it.addEventListener('mouseenter', () => { if (desktop.matches) { hovering = true; activate(it.dataset.svcItem); } });
      it.addEventListener('focusin', () => activate(it.dataset.svcItem));
    });
    block.querySelector('.svc__list')?.addEventListener('mouseleave', () => { hovering = false; });

    // Sin cursor sobre la lista, el servicio activo sigue al desplazamiento.
    document.addEventListener('masm:scroll', () => {
      if (!desktop.matches || hovering) return;
      const mid = window.innerHeight * 0.45;
      let best = null, bestDist = Infinity;
      items.forEach((it) => {
        const r = it.getBoundingClientRect();
        const d = Math.abs(r.top + Math.min(r.height, 160) / 2 - mid);
        if (d < bestDist) { bestDist = d; best = it; }
      });
      activate(best?.dataset.svcItem);
    });
  }

  /* ---------- Lo que nos distingue: en celular, cada punto abre su explicación al tocarlo ----------
     En tablet y PC los textos siempre están a la vista, así que ahí no hay botones. */
  const points = [...document.querySelectorAll('.values__item')];
  if (points.length) {
    const phone = window.matchMedia('(max-width: 767.98px)');
    const setup = () => points.forEach((item, i) => {
      const title = item.querySelector('h3'), text = item.querySelector('p');
      let btn = title.querySelector('.values__toggle');
      if (phone.matches && !btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'values__toggle';
        const label = document.createElement('span');
        label.append(...title.childNodes);
        const sign = document.createElement('span');
        sign.className = 'values__sign';
        sign.setAttribute('aria-hidden', 'true');
        btn.append(label, sign);
        title.append(btn);
        text.id = `distingue-${i + 1}`;
        text.hidden = true;
        btn.setAttribute('aria-controls', text.id);
        btn.setAttribute('aria-expanded', 'false');
        btn.addEventListener('click', () => {
          text.hidden = !text.hidden;
          btn.setAttribute('aria-expanded', String(!text.hidden));
        });
      } else if (!phone.matches && btn) {
        title.replaceChildren(...btn.firstElementChild.childNodes);
        text.hidden = false;
      }
    });
    setup();
    phone.addEventListener('change', setup);
  }

  /* ---------- Fórmula: aparición escalonada ---------- */
  const formula = document.querySelector('[data-formula]');
  if (formula) {
    if ('IntersectionObserver' in window && !window.MASM?.reduceMotion) {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { formula.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.4 });
      io.observe(formula);
    } else {
      formula.classList.add('is-in');
    }
  }
})();
