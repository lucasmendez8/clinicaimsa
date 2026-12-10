/* IMSA — JavaScript común a todo el sitio.
   Se carga en el <head> de cada página. Cada bloque se activa solo si encuentra
   sus elementos en la página, así que un mismo archivo sirve para todas. */

// Marca que hay JS activo. Corre antes de pintar para evitar parpadeos en las animaciones.
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========== Comunes a todas las páginas ========== */

  // Encabezado compacto al bajar
  const cab = $('#cabecera');
  const alBajar = () => cab.toggleAttribute('data-compacto', scrollY > 60);
  addEventListener('scroll', alBajar, { passive: true }); alBajar();

  // Menú móvil
  const btn = $('#abrir-menu'), menu = $('#menu-movil');
  const alternar = (abrir) => {
    menu.hidden = !abrir; btn.setAttribute('aria-expanded', abrir);
    $('.ico-abrir', btn).classList.toggle('hidden', abrir); $('.ico-cerrar', btn).classList.toggle('hidden', !abrir);
    document.documentElement.classList.toggle('overflow-hidden', abrir);
  };
  btn.addEventListener('click', () => alternar(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => alternar(false)));
  matchMedia('(min-width: 72rem)').addEventListener('change', e => e.matches && alternar(false));
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!menu.hidden) { alternar(false); btn.focus(); }
    $$('.con-sub').forEach(s => s.classList.add('cerrado'));
  });
  $$('.con-sub').forEach(s => ['mouseenter', 'focusout'].forEach(ev => s.addEventListener(ev, () => s.classList.remove('cerrado'))));
  $$('.sub a').forEach(a => a.addEventListener('click', () => { a.closest('.con-sub').classList.add('cerrado'); a.blur(); }));

  // Apariciones y subrayados
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.aparece, .subrayado').forEach(el => io.observe(el));

  // Relleno que sigue al cursor
  $$('.foco').forEach(el => el.addEventListener('pointerenter', e => {
    const r = el.getBoundingClientRect(); el.style.setProperty('--x', `${e.clientX - r.left}px`); el.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));

  /* ========== Inicio ========== */

  // Emblema: el punto rojo acompaña al cursor
  const ojo = $('#ojo');
  if (ojo && !quieto) addEventListener('pointermove', e => {
    const r = ojo.ownerSVGElement.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / innerWidth, dy = (e.clientY - r.top - r.height / 2) / innerHeight;
    ojo.style.transform = `translate(${Math.max(-6, Math.min(6, dx * 16))}px, ${Math.max(-6, Math.min(6, dy * 16))}px)`;
  }, { passive: true });

  // Carrusel de profesionales
  const pista = $('#pista');
  if (pista) $$('[data-mover]').forEach(b => b.addEventListener('click', () => pista.scrollBy({ left: +b.dataset.mover * pista.clientWidth * .8, behavior: quieto ? 'auto' : 'smooth' })));

  /* ========== Contacto ========== */

  // Para activar el envío, poner acá la URL del servicio que reciba los mensajes.
  const DESTINO = '';
  const form = $('#form-contacto');
  if (form) {
    const motivo = new URLSearchParams(location.search).get('motivo');
    if (motivo && $(`option[value="${CSS.escape(motivo)}"]`, form)) form.motivo.value = motivo;
    const revisar = c => {
      const ok = c.checkValidity() && (!c.required || c.value.trim() !== '');
      c.setAttribute('aria-invalid', !ok);
      const err = document.getElementById(c.id + '-error'); if (err) err.hidden = ok;
      return ok;
    };
    const campos = $$('input, textarea, select', form);
    campos.forEach(c => c.addEventListener('input', () => c.getAttribute('aria-invalid') === 'true' && revisar(c)));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const malos = campos.filter(c => !revisar(c));
      if (malos.length) return malos[0].focus();
      const aviso = $('#aviso-form'); aviso.hidden = false;
      if (!DESTINO) { aviso.textContent = 'Los datos están completos, pero el mensaje no se envió: este formulario todavía no está conectado. Comunicate por teléfono.'; return; }
      aviso.textContent = 'Enviando…';
      try {
        const r = await fetch(DESTINO, { method: 'POST', body: new FormData(form) });
        if (!r.ok) throw 0;
        form.reset(); aviso.textContent = 'Mensaje enviado. Te vamos a responder a la brevedad.';
      } catch { aviso.textContent = 'No pudimos enviar el mensaje. Probá de nuevo o llamanos por teléfono.'; }
    });
  }

  /* ========== Infraestructura ========== */

  const tabs = $$('[role="tab"]'), recorrer = $('#recorrer');
  if (tabs.length && recorrer) {
    let reloj = null;
    const elegir = (t, foco) => {
      tabs.forEach(x => { const s = x === t; x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !s; });
      const p = document.getElementById(t.getAttribute('aria-controls'));
      if (!quieto) p.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease-out' });
      if (foco) t.focus();
    };
    const parar = () => { clearInterval(reloj); reloj = null; recorrer.querySelector('.texto').textContent = 'Iniciar recorrido'; recorrer.querySelector('.ico-play').classList.remove('hidden'); recorrer.querySelector('.ico-pausa').classList.add('hidden'); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { parar(); elegir(t); if (innerWidth < 1024) document.getElementById(t.getAttribute('aria-controls')).scrollIntoView({ block: 'start' }); });
      t.addEventListener('keydown', e => {
        const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (j === undefined) return; e.preventDefault(); parar(); elegir(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
    // El recorrido sube desde el subsuelo hasta el último piso
    recorrer.addEventListener('click', () => {
      if (reloj) return parar();
      let i = tabs.length - 1; elegir(tabs[i]);
      recorrer.querySelector('.texto').textContent = 'Pausar recorrido'; recorrer.querySelector('.ico-play').classList.add('hidden'); recorrer.querySelector('.ico-pausa').classList.remove('hidden');
      reloj = setInterval(() => { if (i === 0) return parar(); elegir(tabs[--i]); }, 3200);
    });
    const chips = $$('[data-area]');
    chips.forEach(c => c.addEventListener('click', () => {
      chips.forEach(x => x.setAttribute('aria-pressed', x === c));
      $$('[data-de]').forEach(el => el.hidden = c.dataset.area !== 'todos' && el.dataset.de !== c.dataset.area);
    }));
  }

  /* ========== Institucional ========== */

  // Línea de tiempo: la barra de avance crece con el scroll
  const linea = $('#linea'), avance = $('#avance');
  if (linea && avance) {
    const f = () => { const r = linea.getBoundingClientRect(); avance.style.transform = `scaleY(${Math.max(0, Math.min(1, (innerHeight * .65 - r.top) / r.height))})`; };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  }

  /* ========== Noticias ========== */

  const lector = $('#lector');
  if (lector) {
    const cont = $('#contenido-nota');
    const abrir = () => {
      const t = document.getElementById('nota-' + location.hash.slice(1));
      if (!t) { if (lector.open) lector.close(); return; }
      cont.replaceChildren(t.content.cloneNode(true));
      if (!lector.open) lector.showModal();
    };
    addEventListener('hashchange', abrir); abrir();
    lector.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
    $('#cerrar').addEventListener('click', () => lector.close());
    lector.addEventListener('click', e => e.target === lector && lector.close());
    const chips = $$('[data-cat]');
    chips.forEach(c => c.addEventListener('click', () => {
      chips.forEach(x => x.setAttribute('aria-pressed', x === c));
      $$('[data-de]').forEach(el => el.hidden = c.dataset.cat !== 'Todas' && el.dataset.de !== c.dataset.cat);
    }));
  }

  /* ========== Servicios ========== */

  // Índice lateral: marca la sección visible
  const indice = $$('[data-indice]');
  if (indice.length) {
    const arts = indice.map(a => document.getElementById(a.dataset.indice));
    const f = () => {
      let act = 0; arts.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) act = i; });
      indice.forEach((a, i) => {
        i === act ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
        const m = a.querySelector('.marca'); m.style.width = i === act ? '1.75rem' : ''; m.style.background = i === act ? '#e10001' : '';
      });
    };
    addEventListener('scroll', f, { passive: true }); f();
  }

  /* ========== Staff médico ========== */

  const buscar = $('#buscar'), filtroEsp = $('#filtro-esp');
  if (buscar && filtroEsp) {
    const cards = $$('#grilla [data-esp]');
    const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const filtrar = () => {
      let n = 0;
      cards.forEach(c => { const ok = (!filtroEsp.value || c.dataset.esp === filtroEsp.value) && norm(c.dataset.texto).includes(norm(buscar.value)); c.hidden = !ok; c.classList.toggle('hidden', !ok); n += ok; });
      $('#cuenta').textContent = n === 1 ? '1 profesional' : `${n} profesionales`;
      $('#vacio').hidden = n > 0;
    };
    buscar.addEventListener('input', filtrar); filtroEsp.addEventListener('change', filtrar);
    $('#limpiar').addEventListener('click', () => { buscar.value = ''; filtroEsp.value = ''; filtrar(); buscar.focus(); });
    const e = new URLSearchParams(location.search).get('esp');
    if (e && [...filtroEsp.options].some(o => o.value === e)) { filtroEsp.value = e; filtrar(); }
  }
});
