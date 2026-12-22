/**
 * MASM · Burbuja de WhatsApp
 * Abre un panel para elegir el motivo del mensaje y abre wa.me con el texto listo.
 * Sin JavaScript, la burbuja enlaza directamente a WhatsApp con el mensaje de cotización.
 */
(() => {
  'use strict';
  const root = document.querySelector('[data-wa]');
  if (!root) return;
  const toggle = root.querySelector('[data-wa-toggle]');
  const panel = root.querySelector('[data-wa-panel]');
  const form = root.querySelector('[data-wa-form]');
  const number = root.dataset.waNumber;

  // Aparece después de la animación de entrada del inicio.
  const delay = document.body.classList.contains('page-home') ? 1000 : 600;
  setTimeout(() => root.classList.add('is-ready'), delay);

  /* Etiqueta «¿Platicamos tu proyecto?»: una sola vez por visita, se oculta sola o al hacer scroll */
  const nudge = root.querySelector('[data-wa-nudge]');
  const KEY = 'masm-wa-nudge';
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (_) {}
  function hideNudge() {
    root.classList.remove('has-nudge');
    window.removeEventListener('scroll', onScroll);
  }
  let startY = 0;
  function onScroll() { if (Math.abs(window.scrollY - startY) > 120 || !isClear()) hideNudge(); }
  /* ¿El lugar de la etiqueta está libre? Revisa que no haya texto, botones ni campos detrás. */
  function isClear(target = nudge) {
    const r = target.getBoundingClientRect();
    if (!r.width) return false;
    const m = 8; // aire alrededor
    const box = { left: r.left - m, right: r.right + m, top: r.top - m, bottom: r.bottom + m };
    const hits = new Set();
    for (let y = box.top; y <= box.bottom; y += 6) {
      for (let x = box.left; x <= box.right; x += 12) document.elementsFromPoint(x, y).forEach((el) => hits.add(el));
    }
    const range = document.createRange();
    for (const el of hits) {
      if (root.contains(el)) continue;
      if (el.matches('.btn, .link-arrow, .icon-arrow, button, input, select, textarea, .wip-badge')) return false;
      for (const icon of el.querySelectorAll(':scope > .icon-arrow')) { // las flechas sueltas también cuentan
        const t = icon.getBoundingClientRect();
        if (t.left < box.right && t.right > box.left && t.top < box.bottom && t.bottom > box.top) return false;
      }
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !node.data.trim()) continue;
        range.selectNodeContents(node);
        for (const t of range.getClientRects()) {
          if (t.left < box.right && t.right > box.left && t.top < box.bottom && t.bottom > box.top) return false;
        }
      }
    }
    return true;
  }
  if (nudge && !seen) {
    let idle = 0;
    const waitForStop = () => { clearTimeout(idle); idle = setTimeout(tryNudge, 350); };
    // Si el lugar está ocupado, lo vuelve a intentar cada vez que la página se detiene.
    const tryNudge = () => {
      if (!panel.hidden || root.classList.contains('is-away') || !isClear()) return;
      window.removeEventListener('scroll', waitForStop);
      try { sessionStorage.setItem(KEY, '1'); } catch (_) {}
      startY = window.scrollY;
      root.classList.add('has-nudge');
      window.addEventListener('scroll', onScroll, { passive: true });
      setTimeout(hideNudge, 7000);
    };
    setTimeout(() => {
      window.addEventListener('scroll', waitForStop, { passive: true });
      tryNudge();
    }, delay + (document.body.classList.contains('page-home') ? 4000 : 2400));
  }
  nudge?.addEventListener('click', () => { hideNudge(); setOpen(true); });

  function setOpen(open, focusBack = true) {
    if (open) root.classList.remove('has-nudge');
    panel.hidden = !open;
    root.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar chat de WhatsApp' : 'Escríbenos por WhatsApp');
    if (open) panel.querySelector('input:checked')?.focus({ preventScroll: true });
    else if (focusBack) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', (e) => {
    e.preventDefault();
    setOpen(panel.hidden);
  });
  root.querySelector('[data-wa-close]').addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) setOpen(false);
  });
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !root.contains(e.target)) setOpen(false, false);
  });

  /* Más discreta junto al formulario de contacto */
  const formArea = document.querySelector('#formulario');
  if (formArea && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      root.classList.toggle('is-quiet', entry.isIntersecting);
      if (entry.isIntersecting) root.classList.remove('has-nudge');
    }, { rootMargin: '0px 0px -25% 0px' }).observe(formArea);
  }

  /* Se sube al llegar al pie de página para no tapar sus enlaces */
  const footerBar = document.querySelector('.site-footer__bottom');
  let raf = 0;
  function updateLift() {
    raf = 0;
    if (!footerBar) return;
    const visible = window.innerHeight - footerBar.getBoundingClientRect().top;
    document.documentElement.style.setProperty('--wa-lift', `${Math.max(0, Math.round(visible))}px`);
  }
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(updateLift); }, { passive: true });
  window.addEventListener('resize', updateLift);
  updateLift();

  /* Celular: se oculta al bajar y vuelve al subir o al llegar al final (ver base.css). Al detenerse la página, solo se
     queda si no tapa textos, flechas ni botones. Correcciones PC, tablet y celular (2026-12-21) */
  const phone = window.matchMedia('(max-width: 767.98px)');
  let rest = 0;
  const yieldSpot = () => {
    clearTimeout(rest);
    rest = setTimeout(() => {
      const nearEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 80;
      if (phone.matches && panel.hidden && !nearEnd && !isClear(toggle)) root.classList.add('is-away');
    }, 180);
  };
  setTimeout(yieldSpot, Math.max(0, delay - 200)); // antes de que aparezca
  window.addEventListener('scroll', yieldSpot, { passive: true });
  window.addEventListener('resize', yieldSpot);
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = Math.max(0, window.scrollY);
    const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 80;
    if (y < 80 || atEnd) root.classList.remove('is-away');
    else if (Math.abs(y - lastY) < 12) return; // ignora los movimientos pequeños del dedo
    else root.classList.toggle('is-away', y > lastY);
    lastY = y;
  }, { passive: true });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const choice = form.querySelector('input[name="wa-motivo"]:checked');
    const detail = form.elements['wa-detalle']?.value.trim() ?? '';
    const text = choice.dataset.text + (detail ? `\n\n${detail}` : '');
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
})();
