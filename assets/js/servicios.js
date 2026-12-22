/**
 * Servicios · Demostración de escenas de iluminación y línea de progreso del proceso.
 */
(() => {
  'use strict';

  /* ---------- Escenas (demostración visual del control de iluminación) ---------- */
  const scene = document.querySelector('[data-scene]');
  if (scene) {
    const power = (v) => Math.round(20 + 0.8 * v); // mismo porcentaje que muestra el regulador (main.js)
    const levelEl = scene.querySelector('[data-scene-level]');
    const buttons = [...scene.querySelectorAll('[data-scene-btn]')];
    let raf;
    let fromButton = false;

    const animateLevel = (to) => {
      cancelAnimationFrame(raf);
      const from = parseInt(levelEl.textContent, 10) || 0;
      if (window.MASM?.reduceMotion) { levelEl.textContent = to; return; }
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - start) / 900);
        levelEl.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const showScene = (value) => {
      if (scene.dataset.scene === value) return;
      scene.dataset.scene = value;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sceneBtn === value)));
    };

    /* La luz es una sola en todo el sitio (ver main.js): cada escena mueve el regulador y el regulador elige la escena
       más parecida, con los mismos límites que los ambientes. */
    const light = { noche: 10, tarde: 35, trabajo: 65, dia: 100 };
    const sceneFor = (v) => (v < 25 ? 'noche' : v < 50 ? 'tarde' : v < 80 ? 'trabajo' : 'dia');
    buttons.forEach((btn) =>
      btn.addEventListener('click', () => {
        const value = btn.dataset.sceneBtn;
        if (scene.dataset.scene === value) return;
        showScene(value);
        animateLevel(power(light[value]));
        fromButton = true; // el número ya se está animando
        window.MASM?.luz?.set(light[value]);
        fromButton = false;
      })
    );
    document.addEventListener('masm:luz', (e) => {
      const value = sceneFor(e.detail);
      showScene(value);
      if (!fromButton) { cancelAnimationFrame(raf); levelEl.textContent = power(e.detail); }
    });
    if (window.MASM?.luz) { showScene(sceneFor(window.MASM.luz.get())); levelEl.textContent = power(window.MASM.luz.get()); }
  }

  /* ---------- Proceso: la línea avanza con el desplazamiento ----------
     Cada círculo se ilumina en piedra cuando la línea lo alcanza y vuelve a su
     estado original cuando la línea se recoge. */
  const process = document.querySelector('[data-process]');
  const line = process?.querySelector('[data-process-line]');
  if (process && line) {
    const track = process.querySelector('.process__track');
    const bar = line.parentElement;
    const steps = [...process.querySelectorAll('.process__step')];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const update = () => {
      const r = track.getBoundingClientRect();
      const vh = window.innerHeight;
      let p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height + vh * 0.2)));
      if (reduced) p = 1;
      line.style.setProperty('--progress', p.toFixed(3));
      /* Posiciones relativas al track: no las altera la animación de entrada de cada paso */
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const horizontal = bar.offsetWidth > bar.offsetHeight;
      const reach = horizontal ? bar.offsetLeft + p * bar.offsetWidth : bar.offsetTop + p * bar.offsetHeight;
      steps.forEach((s) => {
        const dot = horizontal ? s.offsetLeft + 0.35 * rem : s.offsetTop + 0.6 * rem;
        s.classList.toggle('is-lit', p > 0 && reach >= dot);
      });
    };
    document.addEventListener('masm:scroll', update);
    window.addEventListener('resize', update);
    update();
  }

  /* Correcciones PC, tablet y celular (2026-12-21): las marcas también van cerradas en tablet */
  /* ---------- En celular, las listas de cada servicio («Qué resolvemos», «Alcance»…) y las marcas de los catálogos
     van cerradas y se abren al tocar el título (igual que «Lo que nos distingue» en Inicio) ---------- */
  const phone = window.matchMedia('(max-width: 767.98px)');
  const touch = window.matchMedia('(max-width: 1199.98px)'); // celular y tablet
  const foldable = (blocks, titleSel, listSel, toggleClass, idPrefix, mq = phone) => {
    if (!blocks.length) return;
    const setup = () => blocks.forEach((block, i) => {
      const title = block.querySelector(titleSel), list = block.querySelector(listSel);
      const btn = title.querySelector(`.${toggleClass}`);
      if (mq.matches && !btn) {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = toggleClass;
        toggle.append(...title.childNodes);
        title.append(toggle);
        list.id = `${idPrefix}-${i + 1}`;
        list.hidden = true;
        toggle.setAttribute('aria-controls', list.id);
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', () => {
          list.hidden = !list.hidden;
          toggle.setAttribute('aria-expanded', String(!list.hidden));
        });
      } else if (!mq.matches && btn) {
        title.replaceChildren(...btn.childNodes);
        list.hidden = false;
      }
    });
    setup();
    mq.addEventListener('change', setup);
  };
  foldable([...document.querySelectorAll('.catalog-group')], '.catalog-group__title', '.catalog-group__list', 'catalog-group__toggle', 'marcas', touch);
  foldable([...document.querySelectorAll('.svc-list')], '.svc-list__title', 'ul', 'svc-list__toggle', 'lista');
})();
