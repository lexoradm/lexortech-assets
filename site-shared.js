/*
 * site-shared.js
 * ---------------------------------------------------------------
 * Script compartido por las 5 páginas del sitio (Home, Servicios,
 * Empresa, Proyectos, Blog). Se aloja acá (GitHub + jsDelivr) para
 * que el navegador lo descargue y cachee UNA sola vez, sin importar
 * cuántas de las 5 páginas visite el usuario.
 *
 * Reemplaza al sistema anterior de "pestañas simuladas" (todo el
 * contenido en una sola página, mostrado/ocultado con JS): ahora
 * cada página es una URL real de WordPress, así que gran parte de
 * esa lógica de mostrar/ocultar ya no hace falta.
 */

function closeMobileMenu(){
  var menu = document.getElementById('mbMenu');
  var burger = document.getElementById('burgerBtn');
  if (menu) menu.classList.remove('open-menu');
  if (burger) burger.classList.remove('open-burger');
}

// Determina qué pestaña del menú corresponde a la página actual,
// a partir de la URL real (en vez de un data-page interno).
function getCurrentTab(){
  var path = window.location.pathname.replace(/\/$/, ''); // sin barra final
  // "home" cubre tanto la versión español ("/" o "/index.html") como la
  // versión inglesa ("/en"), que no tiene equivalente a "/servicios", etc.
  if (path === '' || path === '/index.html' || path === '/en') return 'home';
  if (path.indexOf('/servicios') !== -1) return 'servicios';
  if (path.indexOf('/empresa') !== -1) return 'empresa';
  if (path.indexOf('/proyectos') !== -1) return 'proyectos';
  if (path.indexOf('/blog') !== -1) return 'blog';
  return null;
}

function updateUnderline(tab){
  var underline = document.getElementById('currentNavItem');
  if (!underline) return;
  var track = underline.parentElement; // .max-width dentro de .border-bottom
  var link = tab ? document.querySelector('.lg-nav .lg-navlink[data-tab="' + tab + '"]') : null;
  if (!link || link.offsetParent === null){
    underline.style.width = '0px';
    underline.style.left = '-9999px';
    return;
  }
  var linkRect = link.getBoundingClientRect();
  var trackRect = track.getBoundingClientRect();
  underline.style.width = linkRect.width + 'px';
  underline.style.left = (linkRect.left - trackRect.left) + 'px';
}

function markActiveNav(){
  var tab = getCurrentTab();
  document.querySelectorAll('.nav-link[data-tab]').forEach(function(a){
    var active = a.dataset.tab === tab;
    a.classList.toggle('router-link-active', active);
    a.classList.toggle('router-link-exact-active', active);
  });
  updateUnderline(tab);
}

window.addEventListener('resize', markActiveNav);

document.addEventListener('click', function(e){
  var burgerBtn = e.target.closest('#burgerBtn');
  if (burgerBtn){
    document.getElementById('mbMenu').classList.toggle('open-menu');
    burgerBtn.classList.toggle('open-burger');
    return;
  }
  var mbBg = e.target.closest('.mb-menu-bg');
  if (mbBg){
    closeMobileMenu();
  }
});

// ---- Filtros + paginación para Proyectos (contenido estático) ----
var proyectosPagination = { page: 1, pageSize: 9 };

function applyProyectosFilter(scope, isAll, baseKey){
  var items = Array.prototype.slice.call(scope.querySelectorAll('.proyecto'));
  items.forEach(function(item){
    var match = isAll || (baseKey && (
      item.querySelector('.' + baseKey + '-filter-pill') ||
      item.querySelector('.' + baseKey + '-pill')
    ));
    item.dataset.filteredOut = match ? 'false' : 'true';
  });

  var controls = scope.querySelector('.pagination-controls');
  if (!controls) {
    items.forEach(function(item){
      item.style.display = item.dataset.filteredOut === 'true' ? 'none' : '';
    });
    return;
  }
  proyectosPagination.page = 1;
  renderProyectosPage(items, controls);
}

function renderProyectosPage(items, controls){
  var visible = items.filter(function(it){ return it.dataset.filteredOut !== 'true'; });
  var pageSize = proyectosPagination.pageSize;
  var totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  if (proyectosPagination.page > totalPages) proyectosPagination.page = totalPages;
  if (proyectosPagination.page < 1) proyectosPagination.page = 1;
  var start = (proyectosPagination.page - 1) * pageSize;
  var end = start + pageSize;

  visible.forEach(function(item, idx){
    item.style.display = (idx >= start && idx < end) ? '' : 'none';
  });
  items.forEach(function(item){
    if (item.dataset.filteredOut === 'true') item.style.display = 'none';
  });

  var prevBtn = controls.children[0];
  var pageSpan = controls.children[1];
  var nextBtn = controls.children[2];
  pageSpan.textContent = proyectosPagination.page + ' / ' + totalPages;
  prevBtn.disabled = proyectosPagination.page <= 1;
  nextBtn.disabled = proyectosPagination.page >= totalPages;
}

document.addEventListener('click', function(e){
  var pill = e.target.closest('.filter-pill');
  if (!pill) return;
  var track = pill.closest('.filters-track');
  track.querySelectorAll('.filter-pill').forEach(function(p){ p.classList.remove('active-pill'); });
  pill.classList.add('active-pill');
  var isAll = pill.className.indexOf('all-cats-filter-pill') !== -1;
  var baseKey = null;
  pill.classList.forEach(function(c){ if (c.endsWith('-filter-pill') && c !== 'all-cats-filter-pill' && c !== 'filter-pill') baseKey = c.replace('-filter-pill', ''); });
  var scope = track.closest('section') || document;
  applyProyectosFilter(scope, isAll, baseKey);
});

document.addEventListener('click', function(e){
  var btn = e.target.closest('.pagination-controls button');
  if (!btn || btn.disabled) return;
  var controls = btn.closest('.pagination-controls');
  var scope = controls.closest('section') || document;
  var items = Array.prototype.slice.call(scope.querySelectorAll('.proyecto'));
  var isPrev = btn === controls.children[0];
  proyectosPagination.page += isPrev ? -1 : 1;
  renderProyectosPage(items, controls);
});

// ---- Selector de servicios en Home ----
document.addEventListener('click', function(e){
  var servicio = e.target.closest('.servicios-selector-list .servicio');
  if (!servicio) return;
  var list = servicio.closest('.servicios-selector-list');
  list.querySelectorAll('.servicio').forEach(function(s){ s.classList.remove('selected-service'); });
  servicio.classList.add('selected-service');

  var key = servicio.dataset.service;
  if (!key) return;
  var container = list.parentElement.querySelector('.servicio-content-container') || list.nextElementSibling;
  if (!container) return;
  container.querySelectorAll('[data-service-icon]').forEach(function(el){
    el.classList.toggle('servicio-variant-active', el.dataset.serviceIcon === key);
  });
  container.querySelectorAll('[data-service-text]').forEach(function(el){
    el.classList.toggle('servicio-variant-active', el.dataset.serviceText === key);
  });
});

// ---- Selector de idioma ES / EN (botón arriba a la izquierda del header) ----
// Cada página tiene su equivalente real en el otro idioma:
//   ES: /  /servicios  /empresa  /proyectos  /blog
//   EN: /en  /servicios-en  /empresa-en  /proyectos-en  /blog-en
// Los posts del blog son un caso aparte: el slug cambia entre idiomas
// (ej. /es/blog/resistenciasilenciosa  <->  /en/blog/Evitarcapacitarse),
// por eso se mantiene esta tabla de equivalencias. AL PUBLICAR UN POST
// NUEVO (o su versión en el otro idioma) hay que agregar una línea acá.
// Si un post no está en la tabla, el botón lleva al listado del blog
// del otro idioma (nunca a una página rota). Comparación sin distinguir
// mayúsculas/minúsculas.
var LX_PAGE_PATHS = {
  home:      { es: '/',          en: '/en' },
  servicios: { es: '/servicios', en: '/servicios-en' },
  empresa:   { es: '/empresa',   en: '/empresa-en' },
  proyectos: { es: '/proyectos', en: '/proyectos-en' },
  blog:      { es: '/blog',      en: '/blog-en' }
};
var LX_POST_SLUGS = [
  // [ slug en español,        slug en inglés ]
  ['IAInstruccional',          'IAInstruccional'],
  ['divertidovsrelevante',     'Divertidorelevante'],
  ['projectmanagement',        'Proyectosdegranescala'],
  ['freelancevsinhouse',       'Freelancevsinhouse'],
  ['iaenformacion',            'IAenformacioncorporativa'],
  ['resistenciasilenciosa',    'Evitarcapacitarse']
];

function getCurrentLang(){
  var parts = window.location.pathname.split('/').filter(Boolean);
  // Inglés: "/en" (home), "/<pagina>-en" (ej. /empresa-en) o "/en/blog/<slug>" (posts)
  var isEn = parts.indexOf('en') !== -1 || parts.some(function(p){ return /-en$/i.test(p); });
  return isEn ? 'en' : 'es';
}

function getLangSwitchUrl(target){
  var path = window.location.pathname.replace(/\/$/, '');
  // 1) Post individual: /es/blog/<slug> o /en/blog/<slug>
  var m = path.match(/^\/(es|en)\/blog\/([^\/]+)$/i);
  if (m){
    var from = m[1].toLowerCase() === 'en' ? 1 : 0;
    var to   = target === 'en' ? 1 : 0;
    var slug = m[2].toLowerCase();
    for (var i = 0; i < LX_POST_SLUGS.length; i++){
      if (LX_POST_SLUGS[i][from].toLowerCase() === slug){
        return '/' + target + '/blog/' + LX_POST_SLUGS[i][to];
      }
    }
    return LX_PAGE_PATHS.blog[target]; // sin equivalente conocido: listado del blog
  }
  // 2) Una de las 5 páginas principales
  var tab = getCurrentTab() || 'home';
  return LX_PAGE_PATHS[tab][target];
}

function setupLangSwitcher(){
  var sw = document.querySelector('.lang-switcher');
  if (!sw) return;
  var current = getCurrentLang();
  // Estado visual coherente con la URL real (por si el HTML quedó desfasado).
  sw.classList.toggle('en-active', current === 'en');
  sw.classList.toggle('es-active', current === 'es');
  sw.querySelectorAll('.lang-selector').forEach(function(btn){
    var lang = (btn.textContent || '').trim().toLowerCase();
    btn.classList.toggle('current-lang', lang === current);
    btn.setAttribute('role', 'link');
    btn.setAttribute('tabindex', '0');
    btn.setAttribute('aria-label', lang === 'en' ? 'English' : 'Español');
  });
}

function handleLangSwitch(e){
  var btn = e.target.closest('.lang-switcher .lang-selector');
  if (!btn) return;
  var target = (btn.textContent || '').trim().toLowerCase();
  if (target !== 'es' && target !== 'en') return;
  if (target === getCurrentLang()) return; // ya estás en ese idioma
  e.preventDefault();
  window.location.href = getLangSwitchUrl(target);
}
document.addEventListener('click', handleLangSwitch);
document.addEventListener('keydown', function(e){
  if (e.key === 'Enter' || e.key === ' ') handleLangSwitch(e);
});

// ---- Romper límites verticales del bloque custom HTML (WordPress) ----
function breakVerticalLimits(){
  var el = document.getElementById('app');
  if (!el) return;
  var node = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement){
    node.style.setProperty('margin-top', '0', 'important');
    node.style.setProperty('margin-bottom', '0', 'important');
    node.style.setProperty('padding-top', '0', 'important');
    node.style.setProperty('padding-bottom', '0', 'important');
    node.style.setProperty('min-height', 'auto', 'important');
    node.style.setProperty('height', 'auto', 'important');
    node = node.parentElement;
  }
  document.body.style.setProperty('margin-bottom', '0', 'important');
  document.body.style.setProperty('padding-bottom', '0', 'important');
}

// ---- Menú de puntos lateral (scroll-nav), solo existe en Home ----
(function(){
  var nav = document.getElementById('scrollNav');
  if (!nav) return;
  var dots = Array.prototype.slice.call(nav.querySelectorAll('.dot'));

  dots.forEach(function(dot){
    dot.addEventListener('click', function(){
      var targetId = dot.dataset.scrollTarget;
      var target = document.getElementById(targetId);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  function updateActiveDot(){
    var headerOffset = 60;
    var current = dots[0];
    dots.forEach(function(dot){
      var target = document.getElementById(dot.dataset.scrollTarget);
      if (!target) return;
      var rect = target.getBoundingClientRect();
      if (rect.top - headerOffset <= 0){
        current = dot;
      }
    });
    dots.forEach(function(dot){ dot.classList.toggle('active', dot === current); });
  }

  window.addEventListener('scroll', updateActiveDot, { passive: true });
  window.addEventListener('resize', updateActiveDot);
  updateActiveDot();
})();

function initPage(){
  markActiveNav();
  setupLangSwitcher();
  breakVerticalLimits();
  if (window.AOS) AOS.init({ easing: 'ease', duration: 400, delay: 0 });

  // Inicializar filtro/paginación de Proyectos si están presentes
  var proyectosSection = document.querySelector('.casos-exito-page');
  if (proyectosSection){
    var controls = proyectosSection.querySelector('.pagination-controls');
    var items = Array.prototype.slice.call(proyectosSection.querySelectorAll('.proyecto'));
    if (controls && items.length){
      items.forEach(function(item){ item.dataset.filteredOut = 'false'; });
      renderProyectosPage(items, controls);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPage);
} else {
  initPage();
}
window.addEventListener('load', breakVerticalLimits);
