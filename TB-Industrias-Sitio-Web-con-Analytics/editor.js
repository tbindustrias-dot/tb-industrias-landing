/* TB Industrias Multiservicios - modo de edición
   Se activa abriendo cualquier página con ?editar al final de la dirección
   (o desde editar.html). No envía nada a ningún servidor: al terminar,
   "Descargar cambios" genera un .zip con los archivos para subir a su sitio. */
(function () {
  'use strict';

  var C = window.TB_CONFIG;
  var estado = { sucio: false, blobs: {}, usadas: {} };

  var archivo = (location.pathname.split('/').pop() || 'index.html');
  if (archivo.indexOf('.') < 0) archivo += '.html';

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escAttr(t) { return esc(t).replace(/"/g, '&quot;'); }
  function slug(t) {
    return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'foto';
  }
  function digitos(v) { return String(v || '').replace(/\D/g, ''); }
  function marcarSucio() {
    estado.sucio = true;
    var b = document.querySelector('#tb-ed [data-a="descargar"]');
    if (b) b.textContent = 'Descargar cambios *';
  }

  /* ---------- estilos del editor ---------- */
  var css = document.createElement('style');
  css.setAttribute('data-tbed', '1');
  css.textContent = [
    'body.tbed-on{padding-top:60px}',
    'body.tbed-on .topbar{top:60px}',
    '#tb-ed{position:fixed;top:0;left:0;right:0;z-index:1000;min-height:60px;background:#FF5A1F;color:#1B1D1E;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 16px;font-family:system-ui,Arial,sans-serif;font-size:14px;box-shadow:0 2px 10px rgba(0,0,0,.35)}',
    '#tb-ed strong{font-size:15px;margin-right:4px}',
    '#tb-ed .tbed-hint{flex:1 1 260px;font-size:13px;opacity:.9}',
    '#tb-ed button,#tb-ed select{font:inherit;border:2px solid #1B1D1E;background:#fff;color:#1B1D1E;border-radius:4px;padding:7px 12px;cursor:pointer;font-weight:600}',
    '#tb-ed button:hover{background:#F3F4F1}',
    '#tb-ed .tbed-primario{background:#1B1D1E;color:#fff}',
    '#tb-ed .tbed-primario:hover{background:#000}',
    '.tbed-e{cursor:text}',
    '.tbed-e:hover{outline:2px dashed #FF5A1F;outline-offset:3px}',
    '.tbed-e:focus{outline:2px solid #FF5A1F;outline-offset:3px;background:rgba(255,90,31,.08)}',
    'img[data-img]{cursor:pointer}',
    'img[data-img]:hover{outline:4px solid #FF5A1F;outline-offset:-4px}',
    '#tbed-img-btn,#tbed-list{position:fixed;z-index:999;display:none;font-family:system-ui,Arial,sans-serif;font-size:13px}',
    '#tbed-img-btn button,#tbed-list button{font:inherit;font-weight:600;border:2px solid #1B1D1E;background:#FF5A1F;color:#1B1D1E;border-radius:4px;padding:6px 10px;cursor:pointer}',
    '#tbed-list{gap:6px}',
    '#tbed-list button{background:#fff}',
    '#tbed-list button:hover{background:#FF5A1F}',
    '.tbed-fondo{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:1100;display:flex;align-items:center;justify-content:center;padding:16px}',
    '.tbed-modal{background:#fff;color:#1B1D1E;max-width:620px;width:100%;max-height:92vh;overflow:auto;border-top:8px solid #FF5A1F;padding:26px 28px;font-family:system-ui,Arial,sans-serif;font-size:15px;line-height:1.45}',
    '.tbed-modal h2{font-family:system-ui,Arial,sans-serif;text-transform:none;font-size:20px;margin:0 0 6px;letter-spacing:0}',
    '.tbed-modal p.sub{color:#4B555C;margin:0 0 16px;font-size:14px}',
    '.tbed-modal label{display:block;font-weight:600;margin:14px 0 4px}',
    '.tbed-modal small{display:block;color:#4B555C;font-weight:400;margin-top:3px}',
    '.tbed-modal input,.tbed-modal textarea{width:100%;font:inherit;padding:9px 11px;border:2px solid #B9BFC2;border-radius:3px}',
    '.tbed-modal input:focus,.tbed-modal textarea:focus{outline:3px solid #FF5A1F;outline-offset:0;border-color:#1B1D1E}',
    '.tbed-modal .acciones{display:flex;gap:10px;justify-content:flex-end;margin-top:22px;flex-wrap:wrap}',
    '.tbed-modal button{font:inherit;font-weight:600;border:2px solid #1B1D1E;background:#fff;border-radius:4px;padding:9px 16px;cursor:pointer}',
    '.tbed-modal button.ok{background:#1B1D1E;color:#fff}',
    '.tbed-modal ol{margin:10px 0 0 20px}',
    '.tbed-modal li{margin-bottom:6px}',
    '.tbed-cuenta{float:right;font-weight:400;color:#4B555C}'
  ].join('\n');
  document.head.appendChild(css);
  document.body.classList.add('tbed-on');

  /* ---------- barra superior ---------- */
  var barra = document.createElement('div');
  barra.id = 'tb-ed';
  barra.setAttribute('role', 'region');
  barra.setAttribute('aria-label', 'Barra de edición');
  var opcionesPaginas = (C.paginas || []).map(function (p) {
    return '<option value="' + escAttr(p.archivo) + '"' + (p.archivo === archivo ? ' selected' : '') + '>' + esc(p.nombre) + '</option>';
  }).join('');
  barra.innerHTML =
    '<strong>Modo edición</strong>' +
    '<select aria-label="Página que está editando" data-a="pagina">' + opcionesPaginas + '</select>' +
    '<span class="tbed-hint">Haga clic en un texto para escribir. Haga clic en una foto para cambiarla.</span>' +
    '<button type="button" data-a="seo">Texto para Google</button>' +
    '<button type="button" data-a="ajustes">Datos del negocio</button>' +
    '<button type="button" class="tbed-primario" data-a="descargar">Descargar cambios</button>' +
    '<button type="button" data-a="salir">Salir</button>';
  document.body.appendChild(barra);

  barra.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'seo') abrirSeo();
    if (a === 'ajustes') abrirAjustes();
    if (a === 'descargar') descargar();
    if (a === 'salir') salir();
  });
  barra.querySelector('select').addEventListener('change', function (e) {
    var destino = e.target.value;
    if (estado.sucio && !confirm('Tiene cambios sin descargar en esta página. Si cambia de página se perderán. ¿Continuar?')) {
      e.target.value = archivo;
      return;
    }
    estado.sucio = false;
    location.href = destino + '?editar';
  });

  function salir() {
    if (estado.sucio && !confirm('Tiene cambios sin descargar. Si sale se perderán. ¿Salir de todos modos?')) return;
    estado.sucio = false;
    location.href = location.href.replace(/[?&]editar(=[^&#]*)?/, '').replace(/\?$/, '');
  }

  window.addEventListener('beforeunload', function (e) {
    if (estado.sucio) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- textos editables ---------- */
  function marcarTextos(raiz) {
    (raiz || document).querySelectorAll('[data-e]').forEach(function (el) {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'true');
      el.classList.add('tbed-e');
    });
  }

  /* Los enlaces que contienen texto editable pierden su href mientras se edita,
     para que se pueda escribir dentro de ellos. Se restauran al descargar. */
  function desenlazar() {
    document.querySelectorAll('a').forEach(function (a) {
      var contiene = a.hasAttribute('data-e') || a.querySelector('[data-e]');
      if (!contiene) return;
      var h = a.getAttribute('href');
      if (h) a.setAttribute('data-href', h);
      a.removeAttribute('href');
      a.removeAttribute('target');
    });
  }

  marcarTextos();
  desenlazar();

  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('[data-e]')) marcarSucio();
  });

  document.addEventListener('paste', function (e) {
    var el = e.target.closest && e.target.closest('[data-e]');
    if (!el) return;
    e.preventDefault();
    var t = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    if (el.getAttribute('data-e') !== 'multi') t = t.replace(/\s*\n\s*/g, ' ');
    document.execCommand('insertText', false, t);
  });

  document.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('[data-e]');
    if (!el || e.key !== 'Enter') return;
    e.preventDefault();
    if (el.getAttribute('data-e') === 'multi') document.execCommand('insertLineBreak');
  });

  /* En modo edición los enlaces de la página no navegan */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (a && !e.target.closest('#tb-ed') && !e.target.closest('.tbed-modal')) e.preventDefault();
  }, true);

  document.addEventListener('submit', function (e) { e.preventDefault(); }, true);

  /* ---------- fotos ---------- */
  var botonFoto = document.createElement('div');
  botonFoto.id = 'tbed-img-btn';
  botonFoto.innerHTML = '<button type="button">Cambiar foto</button>';
  document.body.appendChild(botonFoto);
  var fotoActual = null;

  function ubicarBotonFoto(img) {
    var r = img.getBoundingClientRect();
    var top = Math.max(r.top, 68) + 10;
    botonFoto.style.display = 'block';
    botonFoto.style.top = top + 'px';
    botonFoto.style.left = Math.max(r.left + 10, 10) + 'px';
    fotoActual = img;
  }

  document.addEventListener('mouseover', function (e) {
    var img = e.target.closest && e.target.closest('img[data-img]');
    if (img) ubicarBotonFoto(img);
    var item = e.target.closest && e.target.closest('[data-list] > *');
    if (item) ubicarControlesLista(item);
  });
  document.addEventListener('scroll', function () { botonFoto.style.display = 'none'; controlesLista.style.display = 'none'; }, true);
  botonFoto.addEventListener('click', function () { if (fotoActual) cambiarFoto(fotoActual); });
  document.addEventListener('click', function (e) {
    var img = e.target.closest && e.target.closest('img[data-img]');
    if (img) { e.preventDefault(); cambiarFoto(img); }
  }, true);

  function cambiarFoto(img) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      procesarFoto(f, img);
    };
    inp.click();
  }

  function procesarFoto(f, img) {
    var max = parseInt(img.getAttribute('data-maxw') || '1200', 10);
    createImageBitmap(f, { imageOrientation: 'from-image' }).then(function (bmp) {
      var k = Math.min(1, max / bmp.width);
      var w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
      return new Promise(function (ok) {
        cv.toBlob(function (b) {
          if (b && b.type === 'image/webp') ok({ blob: b, ext: 'webp', w: w, h: h });
          else cv.toBlob(function (b2) { ok({ blob: b2, ext: 'jpg', w: w, h: h }); }, 'image/jpeg', 0.85);
        }, 'image/webp', 0.82);
      });
    }).then(function (r) {
      var base = slug(f.name.replace(/\.[^.]+$/, ''));
      var ruta = 'imagenes/' + base + '-' + Date.now().toString(36) + '.' + r.ext;
      estado.blobs[ruta] = r.blob;
      img.src = URL.createObjectURL(r.blob);
      img.setAttribute('data-newsrc', ruta);
      img.setAttribute('width', r.w);
      img.setAttribute('height', r.h);
      img.setAttribute('loading', 'eager');
      var alt = prompt('Describa la foto en una frase corta. Ayuda a Google y a personas con lector de pantalla.\nEjemplo: Camiseta azul con cinta reflectiva naranja', img.getAttribute('alt') || '');
      if (alt !== null) img.setAttribute('alt', alt.trim());
      marcarSucio();
      botonFoto.style.display = 'none';
    }).catch(function () {
      alert('No se pudo leer esa imagen. Pruebe con otra foto en formato JPG o PNG.');
    });
  }

  /* ---------- duplicar y quitar elementos de una lista ---------- */
  var controlesLista = document.createElement('div');
  controlesLista.id = 'tbed-list';
  controlesLista.innerHTML = '<button type="button" data-l="dup">Duplicar</button><button type="button" data-l="del">Quitar</button>';
  document.body.appendChild(controlesLista);
  var itemActual = null;

  function ubicarControlesLista(item) {
    var r = item.getBoundingClientRect();
    controlesLista.style.display = 'flex';
    controlesLista.style.top = Math.max(r.top, 68) + 10 + 'px';
    controlesLista.style.left = Math.max(r.right - 150, 10) + 'px';
    itemActual = item;
  }

  controlesLista.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !itemActual) return;
    var lista = itemActual.parentElement;
    if (b.getAttribute('data-l') === 'dup') {
      var copia = itemActual.cloneNode(true);
      itemActual.after(copia);
      marcarTextos(copia);
      desenlazar();
      marcarSucio();
    } else {
      if (lista.children.length <= 1) { alert('Debe quedar al menos un elemento en esta lista.'); return; }
      if (!confirm('¿Quitar este elemento de la página?')) return;
      itemActual.remove();
      marcarSucio();
    }
    controlesLista.style.display = 'none';
    botonFoto.style.display = 'none';
  });

  /* ---------- ventanas (datos del negocio y texto para Google) ---------- */
  function ventana(titulo, sub, cuerpoHTML, alGuardar, etiquetaOk) {
    var fondo = document.createElement('div');
    fondo.className = 'tbed-fondo';
    fondo.innerHTML =
      '<div class="tbed-modal" role="dialog" aria-modal="true" aria-label="' + escAttr(titulo) + '">' +
      '<h2>' + esc(titulo) + '</h2><p class="sub">' + sub + '</p>' +
      '<form>' + cuerpoHTML +
      '<div class="acciones"><button type="button" data-x="cancelar">' + (alGuardar ? 'Cancelar' : 'Cerrar') + '</button>' +
      (alGuardar ? '<button type="submit" class="ok">' + (etiquetaOk || 'Guardar') + '</button>' : '') +
      '</div></form></div>';
    document.body.appendChild(fondo);
    var form = fondo.querySelector('form');
    function cerrar() { fondo.remove(); }
    fondo.addEventListener('click', function (e) { if (e.target === fondo) cerrar(); });
    form.querySelector('[data-x="cancelar"]').addEventListener('click', cerrar);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (alGuardar) alGuardar(new FormData(form), cerrar);
    });
    var primero = form.querySelector('input,textarea,button.ok');
    if (primero) primero.focus();
    return fondo;
  }

  function campo(nombre, etiqueta, valor, ayuda) {
    return '<label for="tbf-' + nombre + '">' + esc(etiqueta) + (ayuda ? '<small>' + esc(ayuda) + '</small>' : '') + '</label>' +
      '<input id="tbf-' + nombre + '" name="' + nombre + '" value="' + escAttr(valor || '') + '">';
  }

  function abrirAjustes() {
    var html =
      campo('nombreLegal', 'Nombre del negocio (para Google)', C.nombreLegal) +
      campo('whatsapp', 'Número de WhatsApp y llamadas', C.whatsapp, 'Solo números, con código de país. Ejemplo: 50372581874') +
      campo('telefonoMostrar', 'Teléfono como se muestra en la página', C.telefonoMostrar, 'Ejemplo: 7258-1874') +
      campo('direccion', 'Dirección', C.direccion, 'Ejemplo: Av. San Martín 2, Santa Tecla') +
      campo('horario', 'Horario de atención (opcional)', C.horario, 'Ejemplo: Lunes a viernes 8:00 a. m. a 5:00 p. m. Si lo deja vacío, no se muestra.') +
      campo('correo', 'Correo (opcional)', C.correo, 'Si lo deja vacío, no se muestra.') +
      campo('mapaUrl', 'Enlace de su ubicación en Google Maps', C.mapaUrl) +
      campo('sitioUrl', 'Dirección web de su sitio', C.sitioUrl, 'Con https:// y sin barra al final. Cuando tenga dominio propio, cámbiela aquí. Ejemplo: https://tbindustrias.com') +
      campo('ga4', 'ID de Google Analytics (opcional)', C.ga4, 'Empieza con G-. Mide visitas y solicitudes de cotización.') +
      campo('metaPixel', 'ID de Meta Pixel (opcional)', C.metaPixel, 'Déjelo vacío si ya no usa anuncios en Facebook o Instagram.');
    ventana('Datos del negocio',
      'Estos datos se usan en todas las páginas. Al guardar, descargue los cambios de esta página para que el archivo <b>config.js</b> se actualice.',
      html, function (fd, cerrar) {
        ['nombreLegal', 'whatsapp', 'telefonoMostrar', 'direccion', 'horario', 'correo', 'mapaUrl', 'sitioUrl', 'ga4', 'metaPixel'].forEach(function (k) {
          C[k] = String(fd.get(k) || '').trim();
        });
        C.whatsapp = digitos(C.whatsapp);
        C.sitioUrl = C.sitioUrl.replace(/\/+$/, '');
        window.TBApp.aplicarConfig();
        desenlazar();
        marcarSucio();
        cerrar();
      });
  }

  function metaContenido(nombre, atributo) {
    var m = document.querySelector('meta[' + (atributo || 'name') + '="' + nombre + '"]');
    return m ? m.getAttribute('content') || '' : '';
  }
  function ponerMeta(raiz, nombre, valor, atributo) {
    var attr = atributo || 'name';
    var m = raiz.querySelector('meta[' + attr + '="' + nombre + '"]');
    if (!m) {
      m = raiz.ownerDocument.createElement('meta');
      m.setAttribute(attr, nombre);
      raiz.querySelector('head').appendChild(m);
    }
    m.setAttribute('content', valor);
  }

  function abrirSeo() {
    var t = document.title, d = metaContenido('description');
    var html =
      '<label for="tbf-titulo">Título que aparece en Google <span class="tbed-cuenta" id="ct">' + t.length + '/60</span>' +
      '<small>Incluya lo que vende y la ciudad. Lo ideal son 60 caracteres o menos.</small></label>' +
      '<input id="tbf-titulo" name="titulo" value="' + escAttr(t) + '">' +
      '<label for="tbf-desc">Descripción que aparece en Google <span class="tbed-cuenta" id="cd">' + d.length + '/160</span>' +
      '<small>Una o dos frases que inviten a escribirle. Lo ideal son 160 caracteres o menos.</small></label>' +
      '<textarea id="tbf-desc" name="desc" rows="3">' + esc(d) + '</textarea>';
    var f = ventana('Texto para Google (esta página)',
      'Es el título y la descripción que ven las personas cuando esta página aparece en los resultados de Google.',
      html, function (fd, cerrar) {
        document.title = String(fd.get('titulo') || '').trim();
        var m = document.querySelector('meta[name="description"]');
        if (m) m.setAttribute('content', String(fd.get('desc') || '').trim());
        marcarSucio();
        cerrar();
      });
    f.querySelector('#tbf-titulo').addEventListener('input', function (e) { f.querySelector('#ct').textContent = e.target.value.length + '/60'; });
    f.querySelector('#tbf-desc').addEventListener('input', function (e) { f.querySelector('#cd').textContent = e.target.value.length + '/160'; });
  }

  /* ---------- generar los archivos ---------- */
  function limpiarTexto(el, multi) {
    var out = '';
    (function recorrer(n) {
      n.childNodes.forEach(function (c) {
        if (c.nodeType === 3) out += esc(c.nodeValue);
        else if (c.nodeType === 1) {
          var tag = c.tagName;
          if (tag === 'BR') out += '<br>';
          else if (tag === 'DIV' || tag === 'P') { if (out && !/<br>$/.test(out)) out += '<br>'; recorrer(c); }
          else recorrer(c);
        }
      });
    })(el);
    out = out.replace(/(<br>)+$/, '').replace(/ /g, ' ');
    if (!multi) out = out.replace(/<br>/g, ' ');
    return out.replace(/ {2,}/g, ' ').trim();
  }

  function pagina() {
    var clon = document.documentElement.cloneNode(true);
    clon.querySelectorAll('#tb-ed,#tbed-img-btn,#tbed-list,.tbed-fondo,style[data-tbed],[data-injected]').forEach(function (n) { n.remove(); });

    clon.querySelectorAll('[data-e]').forEach(function (el) {
      el.innerHTML = limpiarTexto(el, el.getAttribute('data-e') === 'multi');
      el.removeAttribute('contenteditable');
      el.removeAttribute('spellcheck');
    });

    clon.querySelectorAll('a[data-href]').forEach(function (a) {
      a.setAttribute('href', a.getAttribute('data-href'));
      a.removeAttribute('data-href');
      if (a.hasAttribute('data-wa')) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
    });

    clon.querySelectorAll('img[data-newsrc]').forEach(function (img) {
      img.setAttribute('src', img.getAttribute('data-newsrc'));
      img.removeAttribute('data-newsrc');
    });

    clon.querySelectorAll('[class]').forEach(function (el) {
      var limpio = el.className.split(/\s+/).filter(function (c) { return c && c.indexOf('tbed-') !== 0 && c !== 'abierto'; }).join(' ');
      if (limpio) el.className = limpio; else el.removeAttribute('class');
    });
    clon.querySelectorAll('[aria-expanded]').forEach(function (el) { el.setAttribute('aria-expanded', 'false'); });
    var b = clon.querySelector('body');
    if (b && !b.getAttribute('style')) b.removeAttribute('style');

    actualizarCabecera(clon);
    return '<!DOCTYPE html>\n' + clon.outerHTML + '\n';
  }

  function actualizarCabecera(clon) {
    var base = (C.sitioUrl || '').replace(/\/+$/, '');
    var titulo = (clon.querySelector('title') || {}).textContent || '';
    var m = clon.querySelector('meta[name="description"]');
    var desc = m ? m.getAttribute('content') : '';
    var url = base ? base + '/' + (archivo === 'index.html' ? '' : archivo) : '';

    var canon = clon.querySelector('link[rel="canonical"]');
    if (base) {
      if (!canon) { canon = clon.ownerDocument.createElement('link'); canon.setAttribute('rel', 'canonical'); clon.querySelector('head').appendChild(canon); }
      canon.setAttribute('href', url);
      ponerMeta(clon, 'og:url', url, 'property');
      ponerMeta(clon, 'og:image', base + '/imagenes/og-image.jpg', 'property');
    } else if (canon) { canon.remove(); }
    ponerMeta(clon, 'og:title', titulo, 'property');
    ponerMeta(clon, 'og:description', desc, 'property');

    var partes = String(C.direccion || '').split(',').map(function (s) { return s.trim(); });
    var negocio = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: C.nombreLegal,
      description: C.descripcion,
      telephone: '+' + digitos(C.whatsapp),
      address: {
        '@type': 'PostalAddress',
        streetAddress: partes[0] || '',
        addressLocality: partes[1] || 'Santa Tecla',
        addressRegion: 'La Libertad',
        addressCountry: 'SV'
      },
      areaServed: { '@type': 'Country', name: 'El Salvador' }
    };
    if (base) { negocio.url = base + '/'; negocio.image = base + '/imagenes/og-image.jpg'; }
    if (C.correo) negocio.email = C.correo;
    if (C.mapaUrl) negocio.hasMap = C.mapaUrl;
    escribirLd(clon, 'ld-negocio', negocio);

    var preguntas = [];
    clon.querySelectorAll('[data-faq]').forEach(function (it) {
      var q = it.querySelector('.q'), a = it.querySelector('.a');
      if (q && a) preguntas.push({ '@type': 'Question', name: q.textContent.trim(), acceptedAnswer: { '@type': 'Answer', text: a.textContent.trim() } });
    });
    escribirLd(clon, 'ld-faq', preguntas.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: preguntas } : null);
  }

  function escribirLd(clon, id, datos) {
    var s = clon.querySelector('#' + id);
    if (!datos) { if (s) s.remove(); return; }
    if (!s) {
      s = clon.ownerDocument.createElement('script');
      s.setAttribute('type', 'application/ld+json');
      s.setAttribute('id', id);
      clon.querySelector('head').appendChild(s);
    }
    s.textContent = JSON.stringify(datos);
  }

  function sitemapXml() {
    var base = (C.sitioUrl || '').replace(/\/+$/, '');
    var hoy = new Date().toISOString().slice(0, 10);
    var urls = (C.paginas || []).map(function (p) {
      return '  <url><loc>' + esc(base + '/' + (p.archivo === 'index.html' ? '' : p.archivo)) + '</loc><lastmod>' + hoy + '</lastmod><priority>' + p.prioridad + '</priority></url>';
    }).join('\n');
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n';
  }

  /* ---------- ZIP sin compresión (no requiere librerías) ---------- */
  var tablaCrc = (function () {
    var t = [], c, n, k;
    for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = tablaCrc[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function crearZip(archivos) {
    var enc = new TextEncoder();
    var ahora = new Date();
    var hora = (ahora.getHours() << 11) | (ahora.getMinutes() << 5) | (ahora.getSeconds() >> 1);
    var fecha = ((ahora.getFullYear() - 1980) << 9) | ((ahora.getMonth() + 1) << 5) | ahora.getDate();
    var partes = [], central = [], offset = 0;
    archivos.forEach(function (f) {
      var nombre = enc.encode(f.name), datos = f.data, crc = crc32(datos);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, hora, true); lh.setUint16(12, fecha, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, datos.length, true); lh.setUint32(22, datos.length, true);
      lh.setUint16(26, nombre.length, true); lh.setUint16(28, 0, true);
      partes.push(new Uint8Array(lh.buffer), nombre, datos);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, hora, true); ch.setUint16(14, fecha, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, datos.length, true); ch.setUint32(24, datos.length, true);
      ch.setUint16(28, nombre.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), nombre);
      offset += 30 + nombre.length + datos.length;
    });
    var tamCentral = central.reduce(function (s, p) { return s + p.length; }, 0);
    var fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamCentral, true); fin.setUint32(16, offset, true);
    return new Blob(partes.concat(central, [new Uint8Array(fin.buffer)]), { type: 'application/zip' });
  }

  function descargar() {
    var enc = new TextEncoder();
    var html = pagina();
    var archivos = [
      { name: archivo, data: enc.encode(html) },
      { name: 'config.js', data: enc.encode('window.TB_CONFIG = ' + JSON.stringify(C, null, 2) + ';\n') },
      { name: 'sitemap.xml', data: enc.encode(sitemapXml()) },
      { name: 'robots.txt', data: enc.encode('User-agent: *\nAllow: /\nDisallow: /editar.html\nSitemap: ' + (C.sitioUrl || '').replace(/\/+$/, '') + '/sitemap.xml\n') }
    ];
    var usadas = {};
    document.querySelectorAll('img[data-newsrc]').forEach(function (i) { usadas[i.getAttribute('data-newsrc')] = true; });
    var rutas = Object.keys(estado.blobs).filter(function (r) { return usadas[r]; });
    Promise.all(rutas.map(function (r) {
      return estado.blobs[r].arrayBuffer().then(function (buf) { archivos.push({ name: r, data: new Uint8Array(buf) }); });
    })).then(function () {
      var zip = crearZip(archivos);
      var f = new Date();
      var nombreZip = 'cambios-' + archivo.replace('.html', '') + '-' + f.getFullYear() + String(f.getMonth() + 1).padStart(2, '0') + String(f.getDate()).padStart(2, '0') + '.zip';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(zip);
      a.download = nombreZip;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      estado.sucio = false;
      var b = document.querySelector('#tb-ed [data-a="descargar"]');
      if (b) b.textContent = 'Descargar cambios';
      var lista = archivos.map(function (x) { return '<li><code>' + esc(x.name) + '</code></li>'; }).join('');
      ventana('Cambios descargados',
        'Se descargó el archivo <b>' + esc(nombreZip) + '</b>. Para publicar:',
        '<ol><li>Descomprima el archivo .zip.</li>' +
        '<li>Suba su contenido al sitio, reemplazando los archivos con el mismo nombre (las fotos van dentro de la carpeta <code>imagenes</code>).</li>' +
        '<li>Espere un minuto y recargue la página para ver los cambios.</li></ol>' +
        '<label>Archivos incluidos</label><ul>' + lista + '</ul>', null);
    });
  }
})();
