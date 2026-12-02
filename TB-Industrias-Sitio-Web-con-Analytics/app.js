/* TB Industrias Multiservicios - funciones del sitio
   Menú móvil, enlaces de WhatsApp, cotizador y medición.
   Los datos del negocio (teléfono, dirección, etc.) viven en config.js */
(function () {
  'use strict';

  var C = window.TB_CONFIG || {};
  var editando = /[?&]editar(=|&|$)/.test(location.search);

  function digitos(v) { return String(v || '').replace(/\D/g, ''); }

  function waUrl(texto) {
    return 'https://wa.me/' + digitos(C.whatsapp) + (texto ? '?text=' + encodeURIComponent(texto) : '');
  }

  /* Rellena enlaces y textos con los datos de config.js */
  function aplicarConfig() {
    C = window.TB_CONFIG || C;

    document.querySelectorAll('[data-wa]').forEach(function (a) {
      var texto = a.getAttribute('data-wa') || 'Hola, quiero cotizar uniformes';
      a.setAttribute('href', waUrl(texto));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });

    document.querySelectorAll('[data-tel]').forEach(function (a) {
      a.setAttribute('href', 'tel:+' + digitos(C.whatsapp));
    });

    document.querySelectorAll('[data-cfg]').forEach(function (el) {
      var valor = C[el.getAttribute('data-cfg')] || '';
      el.textContent = valor;
      var caja = el.closest('[data-cfg-caja]');
      if (caja) caja.hidden = !valor;
    });

    document.querySelectorAll('[data-correo]').forEach(function (a) {
      if (C.correo) {
        a.setAttribute('href', 'mailto:' + C.correo);
        a.textContent = C.correo;
      }
      var caja = a.closest('[data-cfg-caja]');
      if (caja) caja.hidden = !C.correo;
    });

    document.querySelectorAll('[data-mapa]').forEach(function (a) {
      if (C.mapaUrl) { a.setAttribute('href', C.mapaUrl); a.hidden = false; }
      else { a.hidden = true; }
    });

    document.querySelectorAll('[data-anio]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  /* Medición: solo se carga fuera del modo edición */
  function evento(nombre, datos) {
    if (typeof window.gtag === 'function') window.gtag('event', nombre, datos || {});
  }
  function pixel(nombre) {
    if (typeof window.fbq === 'function') window.fbq('track', nombre);
  }

  function cargarMedicion() {
    if (editando) return;
    if (C.ga4) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga4);
      s.setAttribute('data-injected', '1');
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', C.ga4);
    }
    if (C.metaPixel) {
      var f = window;
      var n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      var p = document.createElement('script');
      p.async = true;
      p.src = 'https://connect.facebook.net/en_US/fbevents.js';
      p.setAttribute('data-injected', '1');
      document.head.appendChild(p);
      f.fbq('init', C.metaPixel);
      f.fbq('track', 'PageView');
    }
  }

  /* Menú en pantallas pequeñas */
  function iniciarMenu() {
    var btn = document.querySelector('.menu-btn');
    var nav = document.getElementById('nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      var abierto = nav.classList.toggle('abierto');
      btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) nav.classList.remove('abierto');
    });
  }

  /* Cotizador: arma el mensaje y abre WhatsApp */
  function fechaLarga(iso) {
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    var meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return parseInt(p[2], 10) + ' de ' + meses[parseInt(p[1], 10) - 1] + ' de ' + p[0];
  }

  function iniciarCotizador() {
    var form = document.getElementById('cotizador');
    if (!form) return;
    var estado = form.querySelector('.form-estado');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (editando) return;
      var d = new FormData(form);
      function v(k) { return String(d.get(k) || '').trim(); }

      var partes = ['Hola, soy ' + v('nombre') + (v('empresa') ? ' de ' + v('empresa') : '') + '.'];
      partes.push('Quiero cotizar: ' + v('producto') + '.');
      if (v('cantidad')) partes.push('Cantidad aproximada: ' + v('cantidad') + ' piezas.');
      if (v('fecha')) partes.push('Lo necesito para el ' + fechaLarga(v('fecha')) + '.');
      if (v('logo')) partes.push('Logo: ' + v('logo') + '.');
      if (v('notas')) partes.push(v('notas'));

      evento('generate_lead', { formulario: 'cotizador', producto: v('producto') });
      pixel('Lead');
      if (estado) estado.textContent = 'Abriendo WhatsApp con su solicitud…';

      var url = waUrl(partes.join(' '));
      var ventana = window.open(url, '_blank', 'noopener');
      if (!ventana) location.href = url;
    });
  }

  /* Eventos de clic para medir cotizaciones */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a || editando) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf('wa.me') > -1) {
      evento('click_whatsapp', { pagina: location.pathname });
      pixel('Contact');
    } else if (h.indexOf('tel:') === 0) {
      evento('click_llamada', { pagina: location.pathname });
      pixel('Contact');
    }
  });

  function iniciar() {
    aplicarConfig();
    iniciarMenu();
    iniciarCotizador();
    if (editando) {
      var s = document.createElement('script');
      s.src = 'editor.js';
      s.setAttribute('data-injected', '1');
      document.body.appendChild(s);
    } else if ('requestIdleCallback' in window) {
      window.requestIdleCallback(cargarMedicion, { timeout: 2500 });
    } else {
      window.setTimeout(cargarMedicion, 1200);
    }
  }

  window.TBApp = { aplicarConfig: aplicarConfig, waUrl: waUrl };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
