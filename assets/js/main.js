/**
 * MASM · Comportamiento compartido
 * Encabezado, menú móvil, animaciones al desplazarse, parallax, texto que se enciende y contadores.
 * Sin dependencias. Respeta prefers-reduced-motion.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.MASM = { reduceMotion };

  /* ---------- Luz del sitio ----------
     Una sola luz para la portada, los cierres y las escenas de Servicios › Automatización. Se recuerda mientras la pestaña siga abierta.
     0 = cálida y tenue (2700 K, 20 %) · 100 = blanca e intensa (5000 K, 100 %). Los valores son ilustrativos. */
  const ranges = [...document.querySelectorAll('[data-dimmer-range]')]; // la de la portada y la del cierre
  if (ranges.length) {
    const values = document.querySelectorAll('[data-dimmer-value]');
    const names = document.querySelectorAll('[data-dimmer-name]');
    // Ambientes. Los mismos límites eligen la escena en Servicios › Automatización (ver servicios.js).
    const ambience = (v) => (v < 25 ? 'Descanso' : v < 50 ? 'Reunión' : v < 80 ? 'Trabajo' : 'Luz de día');
    const KEY = 'masm-luz-nivel';
    const START = 35; // posición inicial
    let demo = 0;

    const setLight = (v) => {
      const n = v / 100;
      const kelvin = Math.round((2700 + 2300 * n) / 100) * 100;
      const power = Math.round(20 + 80 * n);
      const name = ambience(v);
      root.style.setProperty('--luz-nivel', n.toFixed(3));
      values.forEach((el) => { el.textContent = `${kelvin} K · ${power} %`; });
      names.forEach((el) => { el.textContent = name; });
      ranges.forEach((r) => {
        r.value = v;
        r.setAttribute('aria-valuetext', `${name}, ${kelvin} kelvin, ${power} % de intensidad`);
      });
    };
    const stopDemo = () => { cancelAnimationFrame(demo); demo = 0; };
    const savedLight = () => {
      let v = null;
      try { v = sessionStorage.getItem(KEY); } catch (_) {}
      return v !== null && +v >= 0 && +v <= 100 ? +v : START;
    };
    // El visitante cambió la luz: se aplica, se recuerda y se avisa a las escenas de Servicios.
    const chooseLight = (v) => {
      stopDemo();
      setLight(v);
      try { sessionStorage.setItem(KEY, String(v)); } catch (_) {}
      document.dispatchEvent(new CustomEvent('masm:luz', { detail: v }));
    };
    window.MASM.luz = { get: savedLight, set: chooseLight };

    if (!document.querySelector('[data-dimmer]')) root.classList.add('con-luz'); // páginas sin portada regulable

    // Al abrir el inicio, la barra sube sola desde el mínimo: así se entiende que se puede mover.
    if (root.classList.contains('primera-carga')) {
      const goal = savedLight();
      setLight(0);
      const run = () => {
        const t0 = performance.now() + 1500, ms = 1900;
        const step = (t) => {
          const k = Math.min(1, Math.max(0, (t - t0) / ms));
          setLight(goal * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
          demo = k < 1 ? requestAnimationFrame(step) : 0;
        };
        demo = requestAnimationFrame(step);
      };
      if (root.classList.contains('hero-ready')) run();
      else {
        const mo = new MutationObserver(() => { if (root.classList.contains('hero-ready')) { mo.disconnect(); run(); } });
        mo.observe(root, { attributes: true, attributeFilter: ['class'] });
      }
    } else setLight(savedLight());

    ranges.forEach((range) => {
      range.addEventListener('pointerdown', stopDemo);
      range.addEventListener('keydown', stopDemo);
      range.addEventListener('input', () => chooseLight(+range.value));
    });

    // Al volver con «Atrás», la página guardada toma la luz más reciente.
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      stopDemo();
      setLight(savedLight());
      document.dispatchEvent(new CustomEvent('masm:luz', { detail: savedLight() }));
    });

    // Cierre: el botón pequeño abre y cierra la barra
    const ctaLight = document.querySelector('[data-cta-light]');
    const ctaBtn = ctaLight?.querySelector('[data-cta-light-btn]');
    ctaBtn?.addEventListener('click', () => {
      const open = ctaBtn.getAttribute('aria-expanded') !== 'true';
      ctaBtn.setAttribute('aria-expanded', String(open));
      ctaLight.querySelector('.cta-light__panel').hidden = !open;
    });
  }

  /* ---------- Encabezado: estado al desplazarse y ocultar al bajar ---------- */
  const header = document.querySelector('[data-header]');
  let lastY = window.scrollY;
  let ticking = false;

  function updateHeader() {
    const y = window.scrollY;
    if (!header) return;
    header.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > 420 && !root.classList.contains('menu-is-open')) header.classList.add('is-hidden');
    else if (goingUp || y < 420) header.classList.remove('is-hidden');
    lastY = y;
  }

  // Si el foco entra al encabezado (teclado), se muestra.
  header?.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  /* ---------- Menú móvil ---------- */
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.menu-toggle__text').textContent = open ? 'Cerrar' : 'Menú';
    root.classList.toggle('menu-is-open', open);
    document.body.classList.toggle('menu-open', open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
      menu.querySelector('a')?.focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-open');
      const done = () => { if (!menu.classList.contains('is-open')) menu.hidden = true; };
      reduceMotion ? done() : setTimeout(done, 750);
    }
  }

  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
    // Mantener el foco dentro del menú abierto
    if (e.key === 'Tab' && root.classList.contains('menu-is-open')) {
      const items = [toggle, ...menu.querySelectorAll('a')];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

  /* ---------- Sin palabras viudas: la última palabra de cada bloque de texto
     viaja unida a la anterior con un espacio de no separación ---------- */
  const SP = /[ \t\n\r\f]+/; // espacios normales (no incluye el de no separación)
  const tied = new WeakSet();
  function lastTextNode(node) {
    for (let c = node.lastChild; c; c = c.previousSibling) {
      if (c.nodeType === Node.TEXT_NODE) { if (c.textContent.trim()) return c; }
      else if (c.nodeType === Node.ELEMENT_NODE && c.tagName !== 'BR' && c.tagName.toLowerCase() !== 'svg') {
        const t = lastTextNode(c);
        if (t) return t;
      }
    }
    return null;
  }
  // En celular, si las dos palabras unidas no caben en el ancho del bloque, se deja el espacio normal
  // para que el texto nunca se salga de la pantalla.
  const isPhone = window.matchMedia('(max-width: 767px)').matches;
  function tieText(t, box) {
    if (!t || t.nodeType !== Node.TEXT_NODE || tied.has(t)) return;
    tied.add(t);
    const before = t.textContent;
    // Justo después de un <br> no se une el espacio inicial: quedaría visible y sangraría el renglón.
    const lead = t.previousSibling && t.previousSibling.nodeName === 'BR' ? before.match(/^[ \t\n\r\f]*/)[0] : '';
    t.textContent = lead + before.slice(lead.length).replace(/[ \t\n\r\f]+([^ \t\n\r\f]+[ \t\n\r\f]*)$/, '\u00a0$1');
    if (!box || t.textContent === before) return;
    const text = t.textContent, nb = text.lastIndexOf('\u00a0');
    const start = Math.max(0, text.slice(0, nb).search(/[^ \t\n\r\f]*$/));
    const range = document.createRange();
    range.setStart(t, start); range.setEnd(t, text.length);
    const cs = getComputedStyle(box);
    const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    // Margen por si la fuente web a\u00fan no carga.
    if (range.getBoundingClientRect().width > avail * 0.92) t.textContent = before;
  }
  /* Tablet (Correcciones PC, tablet y celular (2026-12-21)): los párrafos fluyen solos (ver base.css); las palabras cortas pasan al renglón
     siguiente junto con la que acompañan, para que ninguno termine en «y», «el» o «con». */
  if (window.matchMedia('(min-width: 768px) and (max-width: 1199.98px)').matches) {
    document.querySelectorAll('main p:has(br.lb)').forEach((p) => {
      if (p.clientWidth < 340) return; // en columnas angostas dejaría renglones muy cortos
      const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) n.textContent = n.textContent.replace(/(^|[ \u00a0])(y|e|o|u|a|el|la|los|las|un|una|en|de|del|con|se|te|si|su) (?=\S)/gi, '$1$2\u00a0');
    });
  }
  const tieLastWord = (el) => tieText(lastTextNode(el), el);
  document.querySelectorAll('main :is(p, li, dd, blockquote, figcaption), .site-footer p, .wa-chat p')
    .forEach(tieLastWord);

  /* Títulos: sin palabra huérfana en ningún renglón que termine por fuerza (fin del título, antes de un
     <br> o al final de cada renglón propio, como en el titular del inicio). En títulos las dos últimas
     palabras siempre van unidas; si en una pantalla angosta no caben juntas, el título reduce un poco su letra. */
  const headings = [...document.querySelectorAll('h1, h2, h3, h4')];
  function textBefore(node) {
    for (let c = node.previousSibling; c; c = c.previousSibling) {
      if (c.nodeType === Node.TEXT_NODE) { if (c.textContent.trim()) return c; }
      else if (c.nodeType === Node.ELEMENT_NODE && c.tagName !== 'BR') { const t = lastTextNode(c); if (t) return t; }
      else if (c.tagName === 'BR') return null;
    }
    return node.parentElement && node.parentElement.closest('h1, h2, h3, h4') !== node.parentElement ? textBefore(node.parentElement) : null;
  }
  headings.forEach((h) => {
    tieText(lastTextNode(h));
    h.querySelectorAll('br').forEach((br) => {
      // En la frase de «01 El estudio», un salto que no se muestra en esta pantalla no une palabras.
      if (h.matches('[data-light-text]') && br.dataset.lb && getComputedStyle(br).display === 'none') return;
      tieText(textBefore(br));
    });
    h.querySelectorAll('*').forEach((el) => {
      if (/^(block|inline-block|flex|grid)$/.test(getComputedStyle(el).display)) tieText(lastTextNode(el));
    });
  });
  // En celular, si las dos palabras unidas no caben en el renglón, se separan otra vez
  // (el título conserva su tamaño de letra y queda como antes). Se recalcula al cambiar el tamaño.
  const loosened = [];
  function fitHeading(h) {
    if (!h.getClientRects().length || getComputedStyle(h).whiteSpace === 'nowrap') return;
    // En celular se suelta si no cabe; en tablet y PC solo si de otro modo el título se saldría de su espacio.
    const slack = isPhone ? -1 : 1;
    const cs = getComputedStyle(h);
    // Espacio real: hasta el borde del contenedor (algunos títulos tienen un ancho máximo menor y el texto
    // puede pasarlo a propósito), nunca más allá de la pantalla.
    const parent = h.parentElement, ps = getComputedStyle(parent), pr = parent.getBoundingClientRect();
    const right = Math.min(pr.right - parseFloat(ps.paddingRight), document.documentElement.clientWidth);
    // En celular el título puede llegar hasta el borde del contenedor; en tablet y PC, solo hasta el de su propia caja.
    const avail = isPhone ? right - (h.getBoundingClientRect().left + parseFloat(cs.paddingLeft))
      : h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (avail <= 0) return;
    const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent;
      if (!t.includes('\u00a0') || n.parentElement.closest('.visually-hidden')) continue;
      const re = /[^ \t\n\r\f]*\u00a0[^ \t\n\r\f]*/g;
      const loose = [];
      for (let m = re.exec(t); m; m = re.exec(t)) {
        const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        if (r.getBoundingClientRect().width > avail + slack) loose.push(m.index + m[0].indexOf('\u00a0'));
      }
      if (!loose.length) continue;
      n.textContent = t.split('').map((c, i) => (loose.includes(i) ? ' ' : c)).join('');
      loose.forEach((i) => loosened.push([n, i]));
    }
  }
  function fitHeadings() {
    loosened.splice(0).forEach(([n, i]) => { const t = n.textContent; if (t[i] === ' ') n.textContent = t.slice(0, i) + '\u00a0' + t.slice(i + 1); });
    headings.forEach(fitHeading);
  }
  let fitTimer;
  window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitHeadings, 150); }, { passive: true });
  // El texto que va justo antes de una etiqueta \u00abde ejemplo\u00bb tambi\u00e9n termina un rengl\u00f3n.
  document.querySelectorAll('.demo-tag').forEach((tag) => tieText(tag.previousSibling, tag.parentElement));

  /* ---------- Titulares: dividir en palabras ---------- */
  function splitWords(el) {
    let index = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/([ \t\n\r\f]+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^[ \t\n\r\f]+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w';
            const inner = document.createElement('span');
            inner.textContent = part;
            inner.style.setProperty('--wi', index++);
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add('is-split');
  }
  document.querySelectorAll('[data-split]').forEach(splitWords);

  /* ---------- Aparición al desplazarse ---------- */
  const revealables = document.querySelectorAll('[data-reveal], [data-split]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Texto que se enciende palabra por palabra ---------- */
  const lightTexts = [...document.querySelectorAll('[data-light-text]')].map((el) => {
    // Palabras con su marca de acento: las que están dentro de <span class="hl"> llevan .lw--hl
    const words = [];
    el.childNodes.forEach((node) => {
      if (node.nodeName === 'BR') { words.push({ br: node.className, lb: node.getAttribute('data-lb') }); return; }
      const hl = node.nodeType === Node.ELEMENT_NODE && node.classList.contains('hl');
      node.textContent.split(SP).filter(Boolean).forEach((w) => words.push({ w, hl }));
    });
    const full = document.createElement('span');
    full.className = 'visually-hidden';
    full.textContent = el.textContent.trim().replace(new RegExp(SP.source, 'g'), ' ');
    el.textContent = '';
    el.appendChild(full);
    words.forEach(({ w, hl, br, lb }, i) => {
      if (br !== undefined) { const b = document.createElement('br'); if (br) b.className = br; if (lb) b.setAttribute('data-lb', lb); el.appendChild(b); return; }
      const s = document.createElement('span');
      s.className = hl ? 'lw lw--hl' : 'lw';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return { el, spans: [...el.querySelectorAll('.lw')] };
  });
  fitHeadings();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeadings);

  function updateLightTexts() {
    const vh = window.innerHeight;
    lightTexts.forEach(({ el, spans }) => {
      const r = el.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (vh * 0.82 - r.top) / (r.height + vh * 0.3)));
      const lit = Math.round(progress * spans.length);
      spans.forEach((s, i) => s.classList.toggle('is-lit', i < lit));
    });
  }

  /* ---------- Parallax sutil ---------- */
  const parallax = reduceMotion ? [] : [...document.querySelectorAll('[data-parallax]')];
  function updateParallax() {
    const vh = window.innerHeight;
    parallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const offset = (r.top + r.height / 2 - vh / 2) * -parseFloat(el.dataset.parallax || 0.06);
      el.style.setProperty('--py', `${offset.toFixed(1)}px`);
    });
  }

  /* ---------- Contadores ---------- */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    const cio = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      const start = performance.now();
      const dur = 1400;
      const step = (t) => {
        const p = Math.min(1, (t - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      cio.unobserve(el);
    }), { threshold: 0.6 });
    counters.forEach((c) => { c.textContent = '0'; cio.observe(c); });
  }

  /* ---------- Bucle de desplazamiento ---------- */
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateHeader();
      updateParallax();
      updateLightTexts();
      document.dispatchEvent(new CustomEvent('masm:scroll'));
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Entrada del hero (Home y fichas de proyecto) ---------- */
  const heroMedia = document.querySelector('[data-hero-media] img');
  const markLoaded = () => root.classList.add('hero-ready');
  if (heroMedia) {
    if (heroMedia.complete) requestAnimationFrame(markLoaded);
    else { heroMedia.addEventListener('load', markLoaded, { once: true }); heroMedia.addEventListener('error', markLoaded, { once: true }); setTimeout(markLoaded, 1800); }
  } else {
    markLoaded();
  }
})();
