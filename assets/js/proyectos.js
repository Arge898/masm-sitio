/**
 * Proyectos · Filtros por categoría, recomposición asimétrica y etiqueta que sigue al cursor.
 * Un proyecto puede pertenecer a varias categorías (atributo data-cats).
 * El filtro activo se refleja en la URL: proyectos.html?categoria=iluminacion
 */
(() => {
  'use strict';

  const SHAPES = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const filtersEl = document.querySelector('[data-filters]');
  const worksEl = document.querySelector('[data-works]');
  if (!filtersEl || !worksEl) return;

  const buttons = [...filtersEl.querySelectorAll('[data-filter]')];
  const works = [...worksEl.querySelectorAll('[data-work]')];
  const status = document.querySelector('[data-filter-status]');
  const empty = document.querySelector('[data-works-empty]');
  const reduce = window.MASM?.reduceMotion;
  const valid = new Set(buttons.map((b) => b.dataset.filter));
  let busy = null;

  const matches = (work, filter) => filter === 'todos' || work.dataset.cats.split(' ').includes(filter);

  function layout(filter) {
    let i = 0;
    works.forEach((w) => {
      const show = matches(w, filter);
      w.classList.toggle('is-hidden', !show);
      if (show) w.dataset.shape = SHAPES[i++ % SHAPES.length];
    });
    return i;
  }

  function apply(filter, { animate = true, push = true } = {}) {
    if (!valid.has(filter)) filter = 'todos';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));

    const finish = () => {
      const count = layout(filter);
      const label = buttons.find((b) => b.dataset.filter === filter).firstChild.textContent.trim();
      status.textContent = filter === 'todos'
        ? `Mostrando ${count} proyectos`
        : `Mostrando ${count} ${count === 1 ? 'proyecto' : 'proyectos'} de ${label}`;
      empty.hidden = count > 0;
      if (animate && !reduce) {
        const visible = works.filter((w) => !w.classList.contains('is-hidden'));
        visible.forEach((w) => w.classList.add('is-out'));
        requestAnimationFrame(() => requestAnimationFrame(() => {
          visible.forEach((w, k) => { w.style.transitionDelay = `${Math.min(k, 6) * 70}ms`; w.classList.remove('is-out'); });
          setTimeout(() => visible.forEach((w) => (w.style.transitionDelay = '')), 1200);
        }));
      }
    };

    clearTimeout(busy);
    if (animate && !reduce) {
      works.forEach((w) => { if (!w.classList.contains('is-hidden')) w.classList.add('is-out'); });
      busy = setTimeout(finish, 380);
    } else {
      finish();
    }

    if (push) {
      const url = new URL(location.href);
      filter === 'todos' ? url.searchParams.delete('categoria') : url.searchParams.set('categoria', filter);
      history.replaceState(null, '', url);
    }
  }

  buttons.forEach((b) => b.addEventListener('click', () => {
    apply(b.dataset.filter);
    // Mantener la galería a la vista en pantallas pequeñas
    const top = filtersEl.getBoundingClientRect().top;
    if (top < 0) window.scrollBy({ top: top - 100, behavior: reduce ? 'auto' : 'smooth' });
  }));

  // Navegación con flechas entre filtros
  filtersEl.addEventListener('keydown', (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i < 0 || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    buttons[(i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length].focus();
  });

  /* Correcciones PC, tablet y celular (2026-12-21): en celular los filtros se deslizan; la orilla se desvanece donde hay más y el elegido queda a la vista */
  const edges = () => {
    const max = filtersEl.scrollWidth - filtersEl.clientWidth;
    filtersEl.classList.toggle('hay-antes', filtersEl.scrollLeft > 4);
    filtersEl.classList.toggle('hay-despues', filtersEl.scrollLeft < max - 4);
  };
  const center = (b, smooth) => filtersEl.scrollTo({ left: b.offsetLeft - (filtersEl.clientWidth - b.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  filtersEl.addEventListener('scroll', edges, { passive: true });
  window.addEventListener('resize', edges);
  buttons.forEach((b) => b.addEventListener('click', () => center(b, true)));

  apply(new URLSearchParams(location.search).get('categoria') || 'todos', { animate: false, push: false });
  center(buttons.find((b) => b.getAttribute('aria-pressed') === 'true'), false);
  edges();

  /* ---------- Etiqueta "Ver proyecto" que sigue al cursor ---------- */
  const label = document.querySelector('[data-cursor]');
  if (label && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    worksEl.classList.add('has-cursor');
    let x = 0, y = 0, raf = null;
    const move = () => { label.style.setProperty('--cx', `${x}px`); label.style.setProperty('--cy', `${y}px`); raf = null; };
    worksEl.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      const overMedia = e.target.closest('.work__media');
      label.classList.toggle('is-visible', Boolean(overMedia));
      if (!raf) raf = requestAnimationFrame(move);
    });
    worksEl.addEventListener('pointerleave', () => label.classList.remove('is-visible'));
    window.addEventListener('scroll', () => label.classList.remove('is-visible'), { passive: true });
  }
})();
