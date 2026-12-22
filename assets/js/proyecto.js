/**
 * Ficha de proyecto · Visor de imágenes con <dialog> nativo (teclado: ← → Esc).
 */
(() => {
  'use strict';

  const dialog = document.querySelector('[data-lightbox-dialog]');
  const triggers = [...document.querySelectorAll('[data-lightbox]')];
  if (!dialog || !triggers.length || typeof dialog.showModal !== 'function') return;

  const imgEl = dialog.querySelector('[data-lightbox-img]');
  const capEl = dialog.querySelector('[data-lightbox-caption]');
  let index = 0;
  let opener = null;

  const show = (i) => {
    index = (i + triggers.length) % triggers.length;
    const t = triggers[index];
    imgEl.src = t.dataset.lightbox;
    imgEl.alt = t.dataset.caption;
    capEl.textContent = `${t.dataset.caption} · ${index + 1} / ${triggers.length}`;
  };

  triggers.forEach((t, i) => t.addEventListener('click', () => { opener = t; show(i); dialog.showModal(); document.body.classList.add('menu-open'); }));
  dialog.querySelector('[data-lightbox-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-lightbox-prev]').addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-lightbox-next]').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  // Cerrar al hacer clic fuera de la imagen
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.classList.remove('menu-open'); opener?.focus(); });
})();
