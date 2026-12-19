/**
 * js/page-map-worlds.js
 * Page 04 — Mapa en Vivo (renderMap)
 * Page 06 — Mundos y Estadísticas (renderWorlds)
 * Cero innerHTML: todo el DOM y SVG se construye de forma segura.
 */

import { h, clear, fmtNum, fmtCompact, toast, openModal } from './dom.js';
import { icono, avatarCabeza, arteDimension, mapaMundoSVG } from './artwork.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    el.setAttribute(k, String(v));
  }
  for (const kid of kids) {
    if (kid === null || kid === undefined || kid === false) continue;
    if (Array.isArray(kid)) {
      for (const sub of kid) {
        if (sub instanceof Node) el.appendChild(sub);
      }
    } else if (kid instanceof Node) {
      el.appendChild(kid);
    } else {
      el.appendChild(document.createTextNode(String(kid)));
    }
  }
  return el;
}

const POI_CATEGORIES = [
  { key: 'base', label: 'Base Principal', color: '#FFBF35' },
  { key: 'aldea', label: 'Aldeas', color: '#60A5FA' },
  { key: 'granja', label: 'Granjas', color: '#00D9FF' },
  { key: 'portal', label: 'Portales', color: '#E84BFF' },
  { key: 'construccion', label: 'Construcciones', color: '#36E879' },
  { key: 'mina', label: 'Minas', color: '#F97316' }
];

function getPoiMeta(tipo) {
  return POI_CATEGORIES.find((c) => c.key === tipo) || { key: tipo, label: tipo, color: '#00D9FF' };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function svgToWorldCoords(svgX, svgY) {
  const x = Math.round((svgX - 440) * 1.8);
  const z = Math.round((svgY - 310) * 1.8);
  const y = Math.round(66 + Math.sin(svgX * 0.018) * 14 + Math.cos(svgY * 0.022) * 10);
  return { x, y, z };
}

/* ============================================================================
   PAGE 04 — MAPA EN VIVO
   ============================================================================ */
export function renderMap(state) {
  const mapaData = state?.mapaMundo || { pois: [], jugadores: [] };
  const pois = Array.isArray(mapaData.pois) ? mapaData.pois : [];
  const mapPlayers = Array.isArray(mapaData.jugadores) ? mapaData.jugadores : [];
  const playersById = new Map((state?.jugadores || []).map((p) => [p.id, p]));

  const activeFilters = new Set();
  let zoom = 1;
  let panX = 0;
  let panY = 0;

  let isDragging = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let panStartX = 0;
  let panStartY = 0;
  let dragDistance = 0;
  let selectedPoiId = null;

  const onlineCount = (state?.jugadores || []).filter((p) => p.enLinea).length;

  const zoomBadge = h('span', { class: 'badge badge--cyan mono' }, 'Zoom 100%');
  const visibleBadge = h('span', { class: 'badge badge--emerald' }, `${pois.length} POIs`);
  const coordsBar = h('div', { class: 'map-coords-bar', 'aria-live': 'polite' }, 'X: 120 · Y: 72 · Z: -85');

  const stage = h('div', {
    class: 'map-svg-stage',
    style: {
      width: '100%',
      height: '100%',
      minHeight: '500px',
      transformOrigin: 'center center',
      transition: 'transform 120ms ease-out',
      willChange: 'transform'
    }
  });

  const canvasWrap = h(
    'div',
    {
      class: 'map-canvas-wrap',
      style: { touchAction: 'none' },
      tabindex: '0',
      'aria-label': 'Lienzo interactivo del mapa mundial'
    },
    h(
      'div',
      { class: 'map-layers' },
      h('span', { class: 'badge badge--purple' }, icono('mapa'), 'Overworld · En vivo'),
      visibleBadge,
      zoomBadge
    ),
    h(
      'div',
      { class: 'map-controls' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-secondary btn-sm',
          'aria-label': 'Acercar mapa',
          onClick: () => setZoom(zoom + 0.25)
        },
        '+'
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-secondary btn-sm',
          'aria-label': 'Alejar mapa',
          onClick: () => setZoom(zoom - 0.25)
        },
        '−'
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-secondary btn-sm',
          'aria-label': 'Restablecer vista del mapa',
          onClick: resetView
        },
        'Reset'
      )
    ),
    stage,
    coordsBar
  );

  const poiListContainer = h('div', {
    class: 'map-poi-list',
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      maxHeight: '280px',
      overflowY: 'auto',
      paddingRight: '4px'
    }
  });

  const filterPillsWrap = h('div', {
    class: 'filter-pills',
    style: { display: 'flex', flexWrap: 'wrap', gap: '6px' }
  });

  function applyTransform(smooth = true) {
    const maxPanX = 320 * zoom;
    const maxPanY = 200 * zoom;
    panX = clamp(panX, -maxPanX, maxPanX);
    panY = clamp(panY, -maxPanY, maxPanY);
    stage.style.transition = smooth ? 'transform 160ms ease-out' : 'none';
    stage.style.transform = `translate(${panX.toFixed(1)}px, ${panY.toFixed(1)}px) scale(${zoom.toFixed(2)})`;
    zoomBadge.textContent = `Zoom ${Math.round(zoom * 100)}%`;
  }

  function setZoom(nextZoom) {
    zoom = clamp(Number(nextZoom.toFixed(2)), 0.8, 3.0);
    applyTransform(true);
  }

  function resetView() {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform(true);
  }

  function focusOnMapPoint(mapX, mapY, targetZoom = 1.65) {
    const rect = canvasWrap.getBoundingClientRect();
    const w = rect.width || 700;
    const hPx = rect.height || 500;
    zoom = clamp(targetZoom, 1.0, 3.0);
    // Offset relative to SVG center (500, 280)
    const dx = ((500 - mapX) / 1000) * w;
    const dy = ((280 - mapY) / 560) * hPx;
    panX = dx * zoom;
    panY = dy * zoom;
    applyTransform(true);
  }

  function openPoiModal(poi) {
    const meta = getPoiMeta(poi.tipo);
    const author = playersById.get(poi.autor);

    const body = h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
      h(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' } },
        h('span', { class: 'badge', style: { borderColor: meta.color, color: meta.color } }, meta.label),
        h('span', { class: 'badge badge--cyan' }, poi.dimension || 'Overworld'),
        h('span', { class: 'badge badge--gold mono' }, `X: ${poi.x} · Y: ${poi.y} · Z: ${poi.z}`)
      ),
      h('p', { style: { margin: '0', color: 'var(--text-secondary)', lineHeight: '1.5' } }, poi.descripcion),
      h(
        'div',
        {
          class: 'card',
          style: {
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
          avatarCabeza(poi.autor),
          h(
            'div',
            {},
            h('div', { style: { fontSize: '0.75rem', color: 'var(--text-muted)' } }, 'Autor / Responsable'),
            h(
              'div',
              {
                style: {
                  fontWeight: '800',
                  color: author?.colores?.primary || 'var(--text-primary)'
                }
              },
              poi.autor
            )
          )
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-primary btn-sm',
            onClick: () => {
              focusOnMapPoint(poi.mapX, poi.mapY, 1.85);
              toast(`Mapa centrado en ${poi.nombre}`, 'info');
            }
          },
          icono('brujula'),
          'Centrar mapa'
        )
      )
    );

    openModal(poi.nombre, body);
  }

  function renderSvgMap() {
    clear(stage);
    const svg = mapaMundoSVG(pois, mapPlayers, activeFilters.size > 0 ? activeFilters : null);
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.display = 'block';
    svg.style.minHeight = '500px';

    // Click & keyboard support on pins
    svg.addEventListener('click', (e) => {
      if (dragDistance > 6) return;
      const target = e.target instanceof Element ? e.target : null;
      const pin = target?.closest('.map-pin');
      if (pin) {
        const poiId = pin.getAttribute('data-poi-id');
        const poi = pois.find((p) => p.id === poiId);
        if (poi) {
          selectedPoiId = poi.id;
          focusOnMapPoint(poi.mapX, poi.mapY, Math.max(zoom, 1.6));
          renderPoiList();
          openPoiModal(poi);
        }
        return;
      }

      const marker = target?.closest('.map-player-marker');
      if (marker) {
        const playerId = marker.getAttribute('data-player-id');
        const jp = mapPlayers.find((j) => j.playerId === playerId);
        if (jp) {
          focusOnMapPoint(jp.mapX, jp.mapY, 1.75);
          toast(`${jp.playerId}: ${jp.actividad} (X: ${jp.x}, Z: ${jp.z})`, 'info');
        }
      }
    });

    svg.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target instanceof Element ? e.target : null;
      const pin = target?.closest('.map-pin');
      if (!pin) return;
      e.preventDefault();
      const poiId = pin.getAttribute('data-poi-id');
      const poi = pois.find((p) => p.id === poiId);
      if (poi) {
        selectedPoiId = poi.id;
        focusOnMapPoint(poi.mapX, poi.mapY, Math.max(zoom, 1.6));
        renderPoiList();
        openPoiModal(poi);
      }
    });

    stage.appendChild(svg);
    const countVisible = activeFilters.size === 0 ? pois.length : pois.filter((p) => activeFilters.has(p.tipo)).length;
    visibleBadge.textContent = `${countVisible} POIs`;
  }

  function renderFilterPills() {
    clear(filterPillsWrap);

    const allBtn = h(
      'button',
      {
        type: 'button',
        class: `filter-pill ${activeFilters.size === 0 ? 'active' : ''}`,
        onClick: () => {
          activeFilters.clear();
          renderFilterPills();
          renderSvgMap();
          renderPoiList();
        }
      },
      'Todos'
    );
    filterPillsWrap.appendChild(allBtn);

    for (const cat of POI_CATEGORIES) {
      const isActive = activeFilters.has(cat.key);
      filterPillsWrap.appendChild(
        h(
          'button',
          {
            type: 'button',
            class: `filter-pill ${isActive ? 'active' : ''}`,
            onClick: () => {
              if (activeFilters.has(cat.key)) {
                activeFilters.delete(cat.key);
              } else {
                activeFilters.add(cat.key);
              }
              renderFilterPills();
              renderSvgMap();
              renderPoiList();
            }
          },
          h('span', {
            style: {
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '999px',
              background: isActive ? '#080B16' : cat.color,
              marginRight: '6px'
            }
          }),
          cat.label
        )
      );
    }
  }

  function renderPoiList() {
    clear(poiListContainer);
    const filtered = activeFilters.size === 0 ? pois : pois.filter((p) => activeFilters.has(p.tipo));

    if (filtered.length === 0) {
      poiListContainer.appendChild(
        h('p', { style: { margin: '8px 0', fontSize: '0.84rem', color: 'var(--text-muted)' } }, 'No hay puntos de interés para los filtros seleccionados.')
      );
      return;
    }

    for (const poi of filtered) {
      const meta = getPoiMeta(poi.tipo);
      const isSelected = selectedPoiId === poi.id;
      const item = h(
        'button',
        {
          type: 'button',
          class: 'card',
          style: {
            padding: '10px 12px',
            textAlign: 'left',
            cursor: 'pointer',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            borderColor: isSelected ? meta.color : 'var(--border-subtle)',
            background: isSelected ? 'rgba(0, 217, 255, 0.08)' : 'rgba(16, 24, 43, 0.72)'
          },
          onClick: () => {
            selectedPoiId = poi.id;
            focusOnMapPoint(poi.mapX, poi.mapY, 1.75);
            renderPoiList();
            openPoiModal(poi);
          }
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
          h(
            'span',
            { style: { display: 'inline-flex', alignItems: 'center', gap: '7px', fontWeight: '700', fontSize: '0.86rem', color: 'var(--text-primary)' } },
            h('span', {
              style: {
                width: '9px',
                height: '9px',
                borderRadius: '999px',
                background: meta.color,
                flexShrink: '0'
              }
            }),
            poi.nombre
          ),
          h('span', { class: 'mono', style: { fontSize: '0.72rem', color: 'var(--cyan)' } }, `${poi.x}, ${poi.z}`)
        ),
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--text-muted)' } },
          h('span', {}, meta.label),
          h('span', {}, `Por ${poi.autor}`)
        )
      );
      poiListContainer.appendChild(item);
    }
  }

  // Pointer drag (pan) + live coordinates
  canvasWrap.addEventListener('pointerdown', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('.map-controls') || target?.closest('.map-layers')) return;
    isDragging = true;
    dragDistance = 0;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    panStartX = panX;
    panStartY = panY;
    try {
      canvasWrap.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  });

  canvasWrap.addEventListener('pointermove', (e) => {
    const svg = stage.querySelector('svg');
    if (svg) {
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const relX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        const relY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
        const world = svgToWorldCoords(relX * 1000, relY * 560);
        coordsBar.textContent = `X: ${world.x} · Y: ${world.y} · Z: ${world.z}`;
      }
    }

    if (!isDragging) return;
    const dx = e.clientX - pointerStartX;
    const dy = e.clientY - pointerStartY;
    dragDistance = Math.hypot(dx, dy);
    panX = panStartX + dx;
    panY = panStartY + dy;
    applyTransform(false);
  });

  const stopDrag = (e) => {
    if (!isDragging) return;
    isDragging = false;
    try {
      canvasWrap.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };
  canvasWrap.addEventListener('pointerup', stopDrag);
  canvasWrap.addEventListener('pointercancel', stopDrag);

  canvasWrap.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      setZoom(zoom + delta);
    },
    { passive: false }
  );

  // Sidebar: Online players card
  const playersList = h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
    mapPlayers.map((jp) => {
      const pInfo = playersById.get(jp.playerId);
      const isOnline = pInfo ? pInfo.enLinea : false;
      const accent = pInfo?.colores?.primary || '#00D9FF';
      const head = avatarCabeza(jp.playerId);
      head.style.width = '30px';
      head.style.height = '30px';
      head.style.flexShrink = '0';

      return h(
        'button',
        {
          type: 'button',
          class: 'card',
          style: {
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            textAlign: 'left',
            cursor: 'pointer',
            width: '100%',
            background: 'rgba(16, 24, 43, 0.72)'
          },
          onClick: () => {
            focusOnMapPoint(jp.mapX, jp.mapY, 1.8);
            toast(`Siguiendo a ${jp.playerId} (${jp.x}, ${jp.z})`, 'info');
          }
        },
        head,
        h(
          'div',
          { style: { flex: '1', minWidth: '0' } },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' } },
            h('span', { style: { fontWeight: '800', fontSize: '0.86rem', color: accent } }, jp.playerId),
            h('span', {
              class: `status-dot ${isOnline ? 'status-dot--online' : 'status-dot--offline'}`,
              title: isOnline ? 'En línea' : 'Desconectado'
            })
          ),
          h(
            'div',
            { style: { fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } },
            jp.actividad
          ),
          h('div', { class: 'mono', style: { fontSize: '0.71rem', color: 'var(--cyan)' } }, `X: ${jp.x} · Y: ${jp.y} · Z: ${jp.z}`)
        )
      );
    })
  );

  const sidebar = h(
    'aside',
    { class: 'map-sidebar' },
    h(
      'div',
      { class: 'card-glass' },
      h(
        'div',
        { class: 'card-header' },
        h('h2', { class: 'card-title' }, 'Jugadores en el mapa'),
        h('span', { class: 'badge badge--emerald' }, `${onlineCount} activos`)
      ),
      playersList
    ),
    h(
      'div',
      { class: 'card-glass' },
      h(
        'div',
        { class: 'card-header' },
        h('h2', { class: 'card-title' }, 'Categorías')
      ),
      filterPillsWrap
    ),
    h(
      'div',
      { class: 'card-glass' },
      h(
        'div',
        { class: 'card-header' },
        h('h2', { class: 'card-title' }, 'Puntos de Interés'),
        h('span', { class: 'card-kicker' }, 'Click para detalle')
      ),
      poiListContainer
    )
  );

  renderFilterPills();
  renderSvgMap();
  renderPoiList();
  applyTransform(false);

  return h(
    'section',
    { class: 'page-section', 'aria-labelledby': 'map-page-title' },
    h(
      'header',
      { class: 'page-header' },
      h(
        'div',
        {},
        h('h1', { id: 'map-page-title', class: 'page-title' }, 'Mapa en Vivo'),
        h(
          'p',
          { class: 'page-subtitle' },
          'Arrastra para explorar, usa la rueda o los controles para hacer zoom y haz clic en cualquier marcador.'
        )
      ),
      h(
        'div',
        { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        h('span', { class: 'badge badge--cyan' }, state?.servidor?.diaJuego ? `Día ${state.servidor.diaJuego}` : 'Día —'),
        h('span', { class: 'badge badge--gold mono' }, state?.servidor?.seed ? `Seed ${state.servidor.seed}` : 'Seed —')
      )
    ),
    h('div', { class: 'map-workspace' }, canvasWrap, sidebar)
  );
}

/* ============================================================================
   PAGE 06 — MUNDOS Y ESTADÍSTICAS
   ============================================================================ */
function normalizeDimKey(idOrName) {
  const norm = String(idOrName || '').toLowerCase();
  if (norm.includes('nether')) return 'nether';
  if (norm.includes('end')) return 'end';
  return 'overworld';
}

function parseBiomesRatio(str) {
  const parts = String(str || '0/1').split('/').map((n) => Number(n.trim()));
  if (parts.length === 2 && parts[1] > 0) {
    return Math.round((parts[0] / parts[1]) * 100);
  }
  return 0;
}

function buildDimensionsChartSVG(mundos) {
  const svg = svgEl('svg', {
    viewBox: '0 0 540 250',
    class: 'dimensions-compare-svg',
    role: 'img',
    'aria-label': 'Gráfica comparativa entre Overworld, Nether y The End',
    style: 'width:100%;height:auto;display:block;'
  });

  const dims = mundos.map((m) => ({
    nombre: m.nombre,
    color: m.color || '#00D9FF',
    portales: Number(m.stats?.portalesActivos || 0),
    jefes: Number(m.stats?.jefesDerrotados || 0),
    construcciones: Array.isArray(m.construcciones) ? m.construcciones.length : 0,
    biomasPct: parseBiomesRatio(m.stats?.biomasDescubiertos)
  }));

  const metrics = [
    { key: 'portales', label: 'Portales', max: 8 },
    { key: 'jefes', label: 'Jefes', max: 6 },
    { key: 'construcciones', label: 'Obras', max: 8 },
    { key: 'biomasPct', label: 'Biomas %', max: 100 }
  ];

  // Grid lines
  for (let i = 0; i <= 4; i++) {
    const y = 30 + i * 42;
    svg.appendChild(svgEl('line', { x1: 42, y1: y, x2: 520, y2: y, stroke: '#1E2D4F', 'stroke-width': '1', 'stroke-dasharray': i === 4 ? 'none' : '3 3' }));
    svg.appendChild(
      svgEl(
        'text',
        { x: 34, y: y + 4, 'text-anchor': 'end', fill: '#64748B', 'font-size': '10', 'font-family': 'system-ui, sans-serif' },
        `${100 - i * 25}%`
      )
    );
  }

  const groupWidth = 112;
  const barWidth = 24;
  const baseBottom = 198;
  const chartHeight = 168;

  metrics.forEach((metric, mIdx) => {
    const gx = 58 + mIdx * groupWidth;
    dims.forEach((dim, dIdx) => {
      const ratio = clamp(dim[metric.key] / metric.max, 0.06, 1);
      const barH = Math.round(ratio * chartHeight);
      const bx = gx + dIdx * (barWidth + 6);
      const by = baseBottom - barH;

      svg.appendChild(
        svgEl('rect', {
          x: bx,
          y: by,
          width: barWidth,
          height: barH,
          rx: 4,
          fill: dim.color,
          opacity: '0.88'
        })
      );

      svg.appendChild(
        svgEl(
          'text',
          {
            x: bx + barWidth / 2,
            y: by - 5,
            'text-anchor': 'middle',
            fill: '#E2E8F0',
            'font-size': '9.5',
            'font-weight': '700',
            'font-family': 'system-ui, sans-serif'
          },
          metric.key === 'biomasPct' ? `${dim[metric.key]}%` : String(dim[metric.key])
        )
      );
    });

    svg.appendChild(
      svgEl(
        'text',
        {
          x: gx + 42,
          y: 218,
          'text-anchor': 'middle',
          fill: '#94A3B8',
          'font-size': '11',
          'font-weight': '700',
          'font-family': 'system-ui, sans-serif'
        },
        metric.label
      )
    );
  });

  // Legend
  dims.forEach((dim, idx) => {
    const lx = 110 + idx * 130;
    svg.appendChild(svgEl('rect', { x: lx, y: 234, width: 10, height: 10, rx: 2, fill: dim.color }));
    svg.appendChild(
      svgEl(
        'text',
        { x: lx + 16, y: 243, fill: '#CBD5E1', 'font-size': '11', 'font-weight': '600', 'font-family': 'system-ui, sans-serif' },
        dim.nombre
      )
    );
  });

  return svg;
}

function buildPlayersProgressSVG(jugadores) {
  const svg = svgEl('svg', {
    viewBox: '0 0 540 250',
    class: 'players-progress-svg',
    role: 'img',
    'aria-label': 'Gráfica comparativa de progreso por jugador',
    style: 'width:100%;height:auto;display:block;'
  });

  const rows = [
    { label: 'Nivel', getVal: (j) => j.nivel, max: 100, fmt: (v) => `Nv.${v}` },
    { label: 'Minados', getVal: (j) => j.stats?.bloquesMinados || 0, max: 520000, fmt: fmtCompact },
    { label: 'Colocados', getVal: (j) => j.stats?.bloquesColocados || 0, max: 350000, fmt: fmtCompact },
    { label: 'Distancia', getVal: (j) => j.stats?.distanciaKm || 0, max: 3000, fmt: (v) => `${fmtCompact(v)} km` },
    { label: 'Horas', getVal: (j) => j.stats?.horasJugadas || 0, max: 400, fmt: (v) => `${v}h` }
  ];

  rows.forEach((row, rIdx) => {
    const topY = 18 + rIdx * 41;
    svg.appendChild(
      svgEl(
        'text',
        { x: 6, y: topY + 18, fill: '#CBD5E1', 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif' },
        row.label
      )
    );

    jugadores.forEach((j, jIdx) => {
      const val = row.getVal(j);
      const ratio = clamp(val / row.max, 0.05, 1);
      const barY = topY + jIdx * 10;
      const trackX = 82;
      const trackW = 370;

      svg.appendChild(svgEl('rect', { x: trackX, y: barY, width: trackW, height: 7, rx: 3.5, fill: 'rgba(255,255,255,0.07)' }));
      svg.appendChild(svgEl('rect', { x: trackX, y: barY, width: Math.round(trackW * ratio), height: 7, rx: 3.5, fill: j.colores.primary }));
      svg.appendChild(
        svgEl(
          'text',
          { x: 462, y: barY + 6.5, fill: j.colores.primary, 'font-size': '9.5', 'font-weight': '700', 'font-family': 'system-ui, sans-serif' },
          row.fmt(val)
        )
      );
    });
  });

  // Legend
  jugadores.forEach((j, idx) => {
    const lx = 110 + idx * 130;
    svg.appendChild(svgEl('rect', { x: lx, y: 232, width: 10, height: 10, rx: 2, fill: j.colores.primary }));
    svg.appendChild(
      svgEl(
        'text',
        { x: lx + 16, y: 241, fill: '#E2E8F0', 'font-size': '11', 'font-weight': '700', 'font-family': 'system-ui, sans-serif' },
        j.nombre
      )
    );
  });

  return svg;
}

export function renderWorlds(state) {
  const mundos = Array.isArray(state?.mundos) ? state.mundos : [];
  const jugadores = Array.isArray(state?.jugadores) ? state.jugadores : [];

  // 3 Dimension Cards
  const worldsGrid = h(
    'div',
    { class: 'worlds-grid' },
    mundos.map((mundo) => {
      const dimKey = normalizeDimKey(mundo.id);
      const statusLabel = mundo.estado?.toLowerCase().includes('activo') ? 'Activo' : 'Disponible';
      const statusClass = statusLabel === 'Activo' ? 'badge--emerald' : 'badge--purple';

      const artWrap = h(
        'div',
        { style: { borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-subtle)' } },
        arteDimension(dimKey)
      );

      const playerActivityRows = jugadores.map((j) => {
        const obras = (j.construcciones || []).filter((c) => normalizeDimKey(c.dimension) === dimKey);
        const infoText =
          obras.length > 0
            ? obras.map((o) => o.nombre).join(', ')
            : dimKey === 'nether'
              ? 'Expediciones y minería'
              : dimKey === 'end'
                ? 'Preparando incursión'
                : 'Exploración general';

        const head = avatarCabeza(j.id);
        head.style.width = '24px';
        head.style.height = '24px';
        head.style.flexShrink = '0';

        return h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '6px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(8, 11, 22, 0.55)'
            }
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '8px', minWidth: '0' } },
            head,
            h('span', { style: { fontWeight: '700', fontSize: '0.8rem', color: j.colores.primary } }, j.nombre)
          ),
          h(
            'span',
            {
              style: {
                fontSize: '0.74rem',
                color: 'var(--text-secondary)',
                textAlign: 'right',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }
            },
            infoText
          )
        );
      });

      return h(
        'article',
        { class: `world-card world-card--${dimKey}` },
        artWrap,
        h(
          'div',
          { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' } },
          h(
            'div',
            {},
            h('h2', { style: { margin: '0', fontSize: '1.2rem', fontWeight: '800' } }, mundo.nombre),
            h('div', { style: { fontSize: '0.8rem', color: mundo.color || 'var(--cyan)', fontWeight: '600' } }, mundo.subtitulo)
          ),
          h('span', { class: `badge ${statusClass}` }, statusLabel)
        ),
        h('p', { style: { margin: '0', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.45' } }, mundo.descripcion),
        h(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '8px'
            }
          },
          h('div', { class: 'kpi-card', style: { padding: '10px' } }, h('div', { class: 'kpi-label' }, 'Explorados'), h('div', { style: { fontWeight: '800', fontSize: '1rem' } }, mundo.stats?.bloquesExplorados || '0')),
          h('div', { class: 'kpi-card', style: { padding: '10px' } }, h('div', { class: 'kpi-label' }, 'Biomas'), h('div', { style: { fontWeight: '800', fontSize: '1rem' } }, mundo.stats?.biomasDescubiertos || '0/0')),
          h('div', { class: 'kpi-card', style: { padding: '10px' } }, h('div', { class: 'kpi-label' }, 'Portales'), h('div', { style: { fontWeight: '800', fontSize: '1rem' } }, String(mundo.stats?.portalesActivos || 0))),
          h('div', { class: 'kpi-card', style: { padding: '10px' } }, h('div', { class: 'kpi-label' }, 'Jefes'), h('div', { style: { fontWeight: '800', fontSize: '1rem' } }, String(mundo.stats?.jefesDerrotados || 0)))
        ),
        h(
          'div',
          {},
          h('div', { class: 'card-kicker', style: { marginBottom: '6px' } }, 'Recursos principales'),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
            (mundo.recursos || []).map((rec) => h('span', { class: 'pill' }, rec))
          )
        ),
        h(
          'div',
          {},
          h('div', { class: 'card-kicker', style: { marginBottom: '6px' } }, 'Construcciones destacadas'),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
            (mundo.construcciones || []).map((obra) => h('span', { class: 'badge badge--cyan' }, obra))
          )
        ),
        h(
          'div',
          {},
          h('div', { class: 'card-kicker', style: { marginBottom: '6px' } }, 'Actividad por jugador'),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }, playerActivityRows)
        )
      );
    })
  );

  // Global Statistics (6 KPIs)
  const totalMinados = jugadores.reduce((acc, j) => acc + (j.stats?.bloquesMinados || 0), 0);
  const totalColocados = jugadores.reduce((acc, j) => acc + (j.stats?.bloquesColocados || 0), 0);
  const totalDiamantes = jugadores.reduce((acc, j) => acc + (j.stats?.diamantes || 0), 0);
  const totalDistancia = jugadores.reduce((acc, j) => acc + (j.stats?.distanciaKm || 0), 0);
  const totalHoras = jugadores.reduce((acc, j) => acc + (j.stats?.horasJugadas || 0), 0);
  const totalCombates = jugadores.reduce((acc, j) => acc + (j.stats?.combatesPvP || 0), 0);

  const kpis = [
    { label: 'Bloques Minados', value: fmtNum(totalMinados), badge: 'Minería Global', cls: 'badge--gold' },
    { label: 'Bloques Colocados', value: fmtNum(totalColocados), badge: 'Arquitectura', cls: 'badge--emerald' },
    { label: 'Diamantes Extraídos', value: fmtNum(totalDiamantes), badge: 'Supervivencia', cls: 'badge--cyan' },
    { label: 'Distancia Recorrida', value: `${fmtNum(totalDistancia)} km`, badge: 'Exploración', cls: 'badge--cyan' },
    { label: 'Horas en el Reino', value: `${fmtNum(totalHoras)} h`, badge: '3 Craftianos', cls: 'badge--purple' },
    { label: 'Victorias en Combate', value: fmtNum(totalCombates), badge: 'Desafíos PvP', cls: 'badge--magenta' }
  ];

  const globalStatsSection = h(
    'section',
    { class: 'card-glass' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        {},
        h('span', { class: 'card-kicker' }, 'Métricas Acumuladas'),
        h('h2', { class: 'card-title' }, 'Estadísticas Globales del Servidor')
      ),
      h('span', { class: 'badge badge--emerald' }, '6 KPIs en tiempo real')
    ),
    h(
      'div',
      {
        class: 'kpi-grid',
        style: { gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))' }
      },
      kpis.map((k) =>
        h(
          'div',
          { class: 'kpi-card' },
          h('span', { class: `badge ${k.cls}`, style: { marginBottom: '8px' } }, k.badge),
          h('div', { class: 'kpi-value' }, k.value),
          h('div', { class: 'kpi-label' }, k.label)
        )
      )
    )
  );

  // Comparative SVG Charts
  const chartsSection = h(
    'div',
    { class: 'charts-compare-grid' },
    h(
      'article',
      { class: 'card-glass' },
      h(
        'div',
        { class: 'card-header' },
        h(
          'div',
          {},
          h('span', { class: 'card-kicker' }, 'Análisis Dimensional'),
          h('h2', { class: 'card-title' }, 'Comparativa entre Dimensiones')
        ),
        icono('mundos')
      ),
      buildDimensionsChartSVG(mundos)
    ),
    h(
      'article',
      { class: 'card-glass' },
      h(
        'div',
        { class: 'card-header' },
        h(
          'div',
          {},
          h('span', { class: 'card-kicker' }, 'Rendimiento del Equipo'),
          h('h2', { class: 'card-title' }, 'Progreso por Jugador')
        ),
        icono('stats')
      ),
      buildPlayersProgressSVG(jugadores)
    )
  );

  return h(
    'section',
    { class: 'page-section', 'aria-labelledby': 'worlds-page-title' },
    h(
      'header',
      { class: 'page-header' },
      h(
        'div',
        {},
        h('h1', { id: 'worlds-page-title', class: 'page-title' }, 'Mundos y Estadísticas'),
        h(
          'p',
          { class: 'page-subtitle' },
          'Resumen de las 3 dimensiones activas, recursos clave, construcciones y progreso comparado del equipo.'
        )
      ),
      h(
        'div',
        { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        h('span', { class: 'badge badge--emerald' }, `${mundos.length} Dimensiones`),
        h('span', { class: 'badge badge--gold' }, `${jugadores.length} Craftianos`)
      )
    ),
    worldsGrid,
    globalStatsSection,
    chartsSection
  );
}
