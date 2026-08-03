/*
 * blog-loader.js
 * ---------------------------------------------------------------
 * Carga automática de posts del Blog de LexorTech desde la REST
 * API nativa de WordPress (no requiere ningún plugin adicional).
 *
 * CÓMO FUNCIONA:
 * Este archivo es independiente del bloque HTML principal del
 * sitio a propósito: si algo en este script fallara, no arrastra
 * con él al resto de la página (header, pestañas, etc.), que
 * seguirán funcionando igual.
 *
 * REQUISITOS EN EL HTML (ver instrucciones aparte):
 * - Debe existir un contenedor <div id="blogFiltersTrack"> con al
 *   menos la píldora "Todas las etiquetas" ya puesta.
 * - Debe existir un contenedor <div id="blogGrid">.
 * - Debe existir <div id="blogPaginationControls"> con la
 *   estructura de 2 botones + un <span> en el medio.
 * - Este archivo debe cargarse con <script src="..."></script>
 *   DESPUÉS del script principal del sitio (el que ya trae el
 *   sistema de pestañas), para que Blog exista como pestaña antes
 *   de intentar llenarla.
 *
 * CONFIGURACIÓN:
 * Antes de subir este archivo a producción, actualizá el valor de
 * BLOG_CONFIG.siteBase más abajo con el dominio final del sitio.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------
  // CONFIGURACIÓN — actualizar acá cuando cambie el dominio
  // ------------------------------------------------------------
  // NOTA: se usa el formato "?rest_route=" en vez del formato
  // "bonito" /wp-json/wp/v2/... porque en este servidor las reglas
  // de reescritura de URLs (rewrite rules) no están andando bien
  // para esa ruta específica (daba 404), algo común en instalaciones
  // dentro de una subcarpeta. El formato ?rest_route= es una forma
  // alternativa, igual de válida, que WordPress siempre entiende sin
  // depender de esas reglas de reescritura.
  var BLOG_CONFIG = {
    siteBase: 'https://learning.lexortech.com/site-0-homelexorsite/',
    postsPerPage: 12
  };

  function buildApiUrl(route, extraParams) {
    var url = BLOG_CONFIG.siteBase + '?rest_route=' + route;
    if (extraParams) url += '&' + extraParams;
    return url;
  }

  // Colores fijos para etiquetas conocidas. Cualquier etiqueta
  // nueva que no esté acá usa el estilo por defecto (borde negro,
  // sin relleno), así que no hace falta tocar este archivo cada
  // vez que se crea una etiqueta nueva en WordPress.
  var TAG_COLOR_MAP = {
    aprendizaje:    { bg: '#5be8ff', text: '#000' },
    tecnologia:     { bg: '#f90',    text: '#000' },
    innovacion:     { bg: '#ac0073', text: '#fff' },
    tutoriales:     { bg: '#230d28', text: '#fff' },
    investigacion:  { bg: '#1b223a', text: '#fff' }
  };
  var DEFAULT_TAG_STYLE = { bg: 'transparent', text: '#000', border: '1px solid #000' };

  var blogPagination = { page: 1, pageSize: BLOG_CONFIG.postsPerPage };

  function tagStyle(slug) {
    return TAG_COLOR_MAP[slug] || DEFAULT_TAG_STYLE;
  }

  function getPostTags(post) {
    if (!post._embedded || !post._embedded['wp:term']) return [];
    var groups = post._embedded['wp:term'];
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].length && groups[i][0].taxonomy === 'post_tag') return groups[i];
    }
    return [];
  }

  function stripHtml(html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    return (tmp.textContent || tmp.innerText || '').trim();
  }

  // Construye una píldora (de filtro o de tarjeta) SIEMPRE con
  // createElement/textContent, nunca con innerHTML + texto con
  // etiquetas HTML embebidas — eso fue justamente lo que rompió la
  // versión anterior al pegarse en WordPress.
  function buildTagPill(name, slug, isFilter) {
    var style = tagStyle(slug);
    var pill = document.createElement('div');
    pill.className = isFilter ? 'filter-pill' : 'post-tag';
    pill.dataset.tagSlug = slug;
    pill.style.backgroundColor = style.bg;
    if (style.border) pill.style.border = style.border;
    var span = document.createElement('span');
    span.textContent = name;
    span.style.color = style.text;
    pill.appendChild(span);
    return pill;
  }

  // Refuerza visualmente cuál filtro está activo (además de la
  // clase .active-pill): como cada píldora ya trae su propio color
  // de fondo puesto por JS, la clase sola no alcanza para notarse.
  // Usamos "outline" (no "box-shadow") porque el contenedor de
  // filtros tiene overflow:auto, que recorta el box-shadow pero
  // nunca el outline.
  function markActiveFilterPill(track, activePill) {
    track.querySelectorAll('.filter-pill').forEach(function (p) {
      p.classList.remove('active-pill');
      p.style.outline = 'none';
      p.style.outlineOffset = '0';
      p.style.transform = 'scale(1)';
    });
    activePill.classList.add('active-pill');
    activePill.style.outline = '3px solid #000';
    activePill.style.outlineOffset = '2px';
    activePill.style.transform = 'scale(1.05)';
  }

  function renderBlogFilters(posts) {
    var track = document.getElementById('blogFiltersTrack');
    if (!track) return;
    var seen = {};
    posts.forEach(function (p) {
      getPostTags(p).forEach(function (t) { seen[t.slug] = t.name; });
    });
    Object.keys(seen).forEach(function (slug) {
      track.appendChild(buildTagPill(seen[slug], slug, true));
    });
  }

  function buildPostCard(post) {
    var tags = getPostTags(post);
    var imgUrl = '';
    if (post._embedded && post._embedded['wp:featuredmedia'] && post._embedded['wp:featuredmedia'][0]) {
      imgUrl = post._embedded['wp:featuredmedia'][0].source_url || '';
    }
    var title = stripHtml(post.title ? post.title.rendered : '');

    // Toda la tarjeta es un único link real al post (imagen, título
    // y texto incluidos), no solo el texto "Leer más".
    var card = document.createElement('a');
    card.className = 'post-card';
    card.href = post.link;

    var imgCont = document.createElement('div');
    imgCont.className = 'post-image-container';
    if (imgUrl) {
      var img = document.createElement('img');
      img.src = imgUrl;
      img.alt = title;
      img.className = 'post-image';
      imgCont.appendChild(img);
    }
    card.appendChild(imgCont);

    var contentDiv = document.createElement('div');
    contentDiv.className = 'post-content';

    var tagsCont = document.createElement('div');
    tagsCont.className = 'tags-cont';
    tags.forEach(function (t) {
      tagsCont.appendChild(buildTagPill(t.name, t.slug, false));
    });
    contentDiv.appendChild(tagsCont);

    var h4 = document.createElement('h4');
    h4.className = 'post-card-title';
    h4.textContent = title;
    contentDiv.appendChild(h4);

    // "Leer más" queda como texto decorativo (ya no es un <a>
    // separado, porque ahora la tarjeta entera ya es el link).
    var readMore = document.createElement('span');
    readMore.className = 'post-card-link';
    var linkSpan = document.createElement('span');
    linkSpan.textContent = 'Leer más';
    readMore.appendChild(linkSpan);
    contentDiv.appendChild(readMore);

    card.appendChild(contentDiv);
    return card;
  }

  function renderBlogPage(items, controls) {
    var visible = items.filter(function (it) { return it.dataset.filteredOut !== 'true'; });
    var pageSize = blogPagination.pageSize;
    var totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
    if (blogPagination.page > totalPages) blogPagination.page = totalPages;
    if (blogPagination.page < 1) blogPagination.page = 1;
    var start = (blogPagination.page - 1) * pageSize;
    var end = start + pageSize;

    visible.forEach(function (item, idx) {
      item.style.display = (idx >= start && idx < end) ? '' : 'none';
    });
    items.forEach(function (item) {
      if (item.dataset.filteredOut === 'true') item.style.display = 'none';
    });

    var prevBtn = controls.children[0];
    var pageSpan = controls.children[1];
    var nextBtn = controls.children[2];
    pageSpan.textContent = blogPagination.page + ' / ' + totalPages;
    prevBtn.disabled = blogPagination.page <= 1;
    nextBtn.disabled = blogPagination.page >= totalPages;
  }

  function renderBlogGrid(posts) {
    var grid = document.getElementById('blogGrid');
    if (!grid) return;
    grid.innerHTML = '';
    posts.forEach(function (post) {
      grid.appendChild(buildPostCard(post));
    });

    var controls = document.getElementById('blogPaginationControls');
    if (!controls) return;
    controls.style.display = '';
    var items = Array.prototype.slice.call(grid.querySelectorAll('.post-card'));
    items.forEach(function (item) { item.dataset.filteredOut = 'false'; });
    blogPagination.page = 1;
    renderBlogPage(items, controls);

    wireUpFilterClicks();
    wireUpPaginationClicks();
  }

  function wireUpFilterClicks() {
    var track = document.getElementById('blogFiltersTrack');
    if (!track || track.dataset.wired === 'true') return;
    track.dataset.wired = 'true';
    track.addEventListener('click', function (e) {
      var pill = e.target.closest('.filter-pill');
      if (!pill) return;

      markActiveFilterPill(track, pill);

      var isAll = pill.classList.contains('all-cats-filter-pill');
      var slug = pill.dataset.tagSlug || null;

      var grid = document.getElementById('blogGrid');
      var controls = document.getElementById('blogPaginationControls');
      if (!grid || !controls) return;

      // Se vuelve a leer la lista completa de tarjetas cada vez
      // (no una referencia guardada de antes), para que "Todas las
      // etiquetas" siempre pueda recuperar el listado completo sin
      // depender de filtros anteriores.
      var items = Array.prototype.slice.call(grid.querySelectorAll('.post-card'));
      items.forEach(function (item) {
        var match = isAll || (slug !== null && !!item.querySelector('[data-tag-slug="' + slug + '"]'));
        item.dataset.filteredOut = match ? 'false' : 'true';
      });
      blogPagination.page = 1;
      renderBlogPage(items, controls);
    });
  }

  function wireUpPaginationClicks() {
    var controls = document.getElementById('blogPaginationControls');
    if (!controls || controls.dataset.wired === 'true') return;
    controls.dataset.wired = 'true';
    controls.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      var grid = document.getElementById('blogGrid');
      var items = Array.prototype.slice.call(grid.querySelectorAll('.post-card'));
      var isPrev = btn === controls.children[0];
      blogPagination.page += isPrev ? -1 : 1;
      renderBlogPage(items, controls);
    });
  }

  function loadBlogPosts() {
    var grid = document.getElementById('blogGrid');
    if (!grid) return; // el contenedor no está en esta página, no hacer nada

    var url = buildApiUrl('/wp/v2/posts', '_embed&per_page=100');
    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (posts) {
        renderBlogFilters(posts);
        renderBlogGrid(posts);
      })
      .catch(function (err) {
        console.error('No se pudieron cargar los posts del blog:', err);
        grid.textContent = '';
        var errMsg = document.createElement('p');
        errMsg.style.padding = '40px 0';
        errMsg.style.textAlign = 'center';
        errMsg.style.color = '#a0a0a0';
        errMsg.textContent = 'No se pudieron cargar los posts en este momento.';
        grid.appendChild(errMsg);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadBlogPosts);
  } else {
    loadBlogPosts();
  }
})();
