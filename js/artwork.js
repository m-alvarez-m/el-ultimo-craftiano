/**
 * js/artwork.js
 * Ilustraciones SVG, iconos pixel/vectoriales, avatares y mapa topográfico.
 * Todo SVG se construye exclusivamente con document.createElementNS (cero innerHTML).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
let uidCounter = 0;

function uid(prefix = 'svg') {
  uidCounter += 1;
  return `${prefix}-${uidCounter}`;
}

function s(tag, attrs = {}, ...kids) {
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

function rect(x, y, width, height, fill, extra = {}) {
  return s('rect', { x, y, width, height, fill, ...extra });
}

function linearGrad(id, stops, x1 = '0%', y1 = '0%', x2 = '100%', y2 = '100%') {
  return s(
    'linearGradient',
    { id, x1, y1, x2, y2 },
    stops.map(([offset, color, opacity]) =>
      s('stop', {
        offset,
        'stop-color': color,
        ...(opacity !== undefined ? { 'stop-opacity': opacity } : {})
      })
    )
  );
}

function normalizePlayerId(playerId) {
  const norm = String(playerId || '').trim().toLowerCase();
  if (norm === 'pacman26' || norm === 'vancorbus' || norm === 'elriddd') {
    return norm;
  }
  return 'pacman26';
}

function createImg({ src, className, alt, lazy = true }) {
  const img = document.createElement('img');
  img.src = src;
  img.className = className.trim();
  img.alt = alt;
  if (lazy) img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}

/* ============================================================================
   1. LOGO CRAFTIANO
   ============================================================================ */
export function logoCraftiano(cls = '') {
  const gShield = uid('shield');
  const gGold = uid('gold');

  return s(
    'svg',
    {
      viewBox: '0 0 280 56',
      class: `craftian-logo ${cls}`.trim(),
      role: 'img',
      'aria-label': 'El Último Craftiano'
    },
    s(
      'defs',
      {},
      linearGrad(gShield, [
        ['0%', '#162038'],
        ['100%', '#080B16']
      ]),
      linearGrad(gGold, [
        ['0%', '#FFE27A'],
        ['55%', '#FFBF35'],
        ['100%', '#D98A00']
      ])
    ),
    // Emblema hexagonal/escudo voxel
    s('polygon', {
      points: '28,6 48,14 48,34 28,50 8,34 8,14',
      fill: `url(#${gShield})`,
      stroke: '#00D9FF',
      'stroke-width': '2'
    }),
    // Corona dorada dentro del emblema
    s('polygon', {
      points: '16,32 16,20 22,25 28,16 34,25 40,20 40,32',
      fill: `url(#${gGold})`
    }),
    rect(16, 33, 24, 4, '#FFBF35', { rx: '1' }),
    // Destellos cian
    s('polygon', { points: '52,10 54,14 58,16 54,18 52,22 50,18 46,16 50,14', fill: '#00D9FF' }),
    s('circle', { cx: '12', cy: '44', r: '2', fill: '#36E879' }),
    s('circle', { cx: '46', cy: '43', r: '1.8', fill: '#E84BFF' }),
    // Texto estilizado
    s(
      'text',
      {
        x: '64',
        y: '23',
        fill: '#00D9FF',
        'font-size': '10',
        'font-weight': '800',
        'letter-spacing': '2.4',
        'font-family': 'system-ui, -apple-system, Segoe UI, sans-serif'
      },
      'EL ÚLTIMO'
    ),
    s(
      'text',
      {
        x: '64',
        y: '43',
        fill: '#FFFFFF',
        'font-size': '20',
        'font-weight': '900',
        'letter-spacing': '1.2',
        'font-family': 'system-ui, -apple-system, Segoe UI, sans-serif'
      },
      'CRAFTIANO'
    ),
    rect(64, 47, 136, 2.5, '#FFBF35', { rx: '1.2' })
  );
}

/* ============================================================================
   2. ICONOS VECTORIALES / PIXEL (24x24)
   ============================================================================ */
export function icono(nombre, cls = '') {
  const svg = s('svg', {
    viewBox: '0 0 24 24',
    width: '20',
    height: '20',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'square',
    'stroke-linejoin': 'miter',
    class: `craft-icon craft-icon--${nombre} ${cls}`.trim(),
    'aria-hidden': 'true'
  });

  const add = (...nodes) => {
    for (const n of nodes) svg.appendChild(n);
    return svg;
  };

  switch (nombre) {
    case 'inicio':
      return add(
        s('path', { d: 'M3 11L12 3l9 8' }),
        s('path', { d: 'M6 10v10h12V10' }),
        s('path', { d: 'M10 20v-6h4v6' })
      );
    case 'jugadores':
      return add(
        s('rect', { x: '4', y: '4', width: '7', height: '7' }),
        s('rect', { x: '13', y: '6', width: '6', height: '6' }),
        s('path', { d: 'M3 20v-4h9v4' }),
        s('path', { d: 'M14 20v-3h7v3' })
      );
    case 'rankings':
      return add(
        s('rect', { x: '3', y: '12', width: '5', height: '8' }),
        s('rect', { x: '9.5', y: '5', width: '5', height: '15' }),
        s('rect', { x: '16', y: '9', width: '5', height: '11' })
      );
    case 'stats':
      return add(
        s('path', { d: 'M3 20h18' }),
        s('path', { d: 'M5 15l4-5 4 3 6-8' }),
        s('circle', { cx: '19', cy: '5', r: '1.5', fill: 'currentColor' })
      );
    case 'mapa':
      return add(
        s('polygon', { points: '3,6 9,3 15,6 21,3 21,18 15,21 9,18 3,21' }),
        s('path', { d: 'M9 3v15M15 6v15' })
      );
    case 'mundos':
      return add(
        s('circle', { cx: '12', cy: '12', r: '9' }),
        s('path', { d: 'M3 12h18' }),
        s('ellipse', { cx: '12', cy: '12', rx: '4', ry: '9' })
      );
    case 'misiones':
      return add(
        s('rect', { x: '5', y: '3', width: '14', height: '18', rx: '1' }),
        s('path', { d: 'M9 8h6M9 12h6M9 16h4' })
      );
    case 'eventos':
      return add(
        s('rect', { x: '3', y: '5', width: '18', height: '16', rx: '1' }),
        s('path', { d: 'M3 10h18M8 3v4M16 3v4' }),
        s('rect', { x: '11', y: '13', width: '4', height: '4', fill: 'currentColor' })
      );
    case 'tienda':
      return add(
        s('path', { d: 'M4 8h16l-1.5 12h-13L4 8z' }),
        s('path', { d: 'M8 8V6a4 4 0 0 1 8 0v2' })
      );
    case 'reglas':
      return add(
        s('path', { d: 'M6 3h12v18H6z' }),
        s('path', { d: 'M9 8h6M9 12h6M9 16h6' })
      );
    case 'guias':
    case 'wiki':
      return add(
        s('path', { d: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4V4z' }),
        s('path', { d: 'M20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8V4z' })
      );
    case 'admin':
      return add(
        s('circle', { cx: '12', cy: '12', r: '3' }),
        s('path', { d: 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' })
      );
    case 'corona':
      return add(
        s('polygon', { points: '3,17 4,7 9,12 12,5 15,12 20,7 21,17' }),
        s('path', { d: 'M4 20h16' })
      );
    case 'pico':
      return add(
        s('path', { d: 'M5 19L15 9' }),
        s('path', { d: 'M10 4c4 0 8 2 10 6l-3 2c-1.5-2.5-4-4-7-4V4z' })
      );
    case 'bloque':
      return add(
        s('polygon', { points: '12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5' }),
        s('path', { d: 'M12 12l8-4.5M12 12v9M12 12L4 7.5' })
      );
    case 'espada':
      return add(
        s('path', { d: 'M19 5l-9 9' }),
        s('path', { d: 'M15 4h5v5' }),
        s('path', { d: 'M7 11l6 6M5 19l4-4' })
      );
    case 'brujula':
      return add(
        s('circle', { cx: '12', cy: '12', r: '9' }),
        s('polygon', { points: '15,9 13,13 9,15 11,11', fill: 'currentColor' })
      );
    case 'diamante':
      return add(
        s('polygon', { points: '6,4 18,4 22,10 12,20 2,10' }),
        s('path', { d: 'M2 10h20M8 4l4 16 4-16' })
      );
    case 'calavera':
      return add(
        s('path', { d: 'M6 14v-3a6 6 0 1 1 12 0v3l-2 2v3H8v-3l-2-2z' }),
        s('rect', { x: '8.5', y: '10', width: '2.5', height: '2.5', fill: 'currentColor' }),
        s('rect', { x: '13', y: '10', width: '2.5', height: '2.5', fill: 'currentColor' })
      );
    case 'reloj':
      return add(
        s('circle', { cx: '12', cy: '12', r: '9' }),
        s('path', { d: 'M12 7v5l3 3' })
      );
    case 'portal':
      return add(
        s('rect', { x: '5', y: '3', width: '14', height: '18', rx: '2' }),
        s('ellipse', { cx: '12', cy: '12', rx: '3.5', ry: '6' })
      );
    case 'campana':
      return add(
        s('path', { d: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2z' }),
        s('path', { d: 'M10 20a2 2 0 0 0 4 0' })
      );
    case 'buscar':
      return add(
        s('circle', { cx: '10.5', cy: '10.5', r: '6.5' }),
        s('path', { d: 'M15.5 15.5L20 20' })
      );
    case 'rayo':
      return add(s('polygon', { points: '13,2 4,14 11,14 10,22 20,10 13,10' }));
    case 'escudo':
      return add(s('path', { d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z' }));
    case 'sol':
      return add(
        s('circle', { cx: '12', cy: '12', r: '4' }),
        s('path', { d: 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' })
      );
    case 'luna':
      return add(s('path', { d: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z' }));
    default:
      return add(s('rect', { x: '5', y: '5', width: '14', height: '14', rx: '2' }));
  }
}

/* ============================================================================
   3. AVATARES 3D (RETRATO Y CUERPO COMPLETO)
   ============================================================================ */
export function avatarCabeza(playerId, cls = '') {
  const id = normalizePlayerId(playerId);
  return createImg({
    src: `assets/img/${id}-portrait.jpg`,
    className: `avatar-img ${cls || ''}`,
    alt: `Retrato 3D de ${playerId}`
  });
}

export function avatarCuerpo(playerId, cls = '') {
  const id = normalizePlayerId(playerId);
  return createImg({
    src: `assets/img/${id}-full.jpg`,
    className: `character-render ${cls || ''}`,
    alt: `Render 3D de ${playerId}`
  });
}

/* ============================================================================
   4. PAISAJE HERO CREPUSCULAR
   ============================================================================ */
export function paisajeHero(cls = '') {
  return createImg({
    src: 'assets/img/hero-craftian.jpg',
    className: `hero-img ${cls || ''}`,
    alt: 'Paisaje cinemático de El Último Craftiano',
    lazy: false
  });
}

/* ============================================================================
   5. ISLA FLOTANTE (ESTADO DEL SERVIDOR)
   ============================================================================ */
export function islaFlotante(cls = '') {
  return createImg({
    src: 'assets/img/floating-island.jpg',
    className: `island-img ${cls || ''}`,
    alt: 'Isla flotante del servidor'
  });
}

/* ============================================================================
   6. ARTE DRAGÓN DEL END
   ============================================================================ */
export function arteDragonEnd(cls = '') {
  return createImg({
    src: 'assets/img/world-end.jpg',
    className: `end-dragon-img ${cls || ''}`,
    alt: 'Expedición al End'
  });
}

/* ============================================================================
   7. ARTE DE DIMENSIONES (OVERWORLD, NETHER, THE END)
   ============================================================================ */
export function arteDimension(dim, cls = '') {
  const norm = String(dim || '').toLowerCase();
  let file = 'world-overworld.jpg';
  if (norm.includes('nether')) {
    file = 'world-nether.jpg';
  } else if (norm.includes('end')) {
    file = 'world-end.jpg';
  }

  return createImg({
    src: `assets/img/${file}`,
    className: `dimension-img ${cls || ''}`,
    alt: `Ilustración de ${dim || 'Overworld'}`
  });
}

/* ============================================================================
   8. MAPA TOPOGRÁFICO INTERACTIVO DEL MUNDO (1000x560)
   ============================================================================ */
export function mapaMundoSVG(pois = [], jugadores = [], filtros = null) {
  const activeSet =
    filtros instanceof Set
      ? filtros
      : Array.isArray(filtros)
        ? new Set(filtros)
        : null;

  const poiColors = {
    base: '#FFBF35',
    construccion: '#36E879',
    granja: '#00D9FF',
    portal: '#E84BFF',
    aldea: '#60A5FA',
    mina: '#F97316'
  };

  const playerColors = {
    Pacman26: '#FFBF35',
    vancorbus: '#00D9FF',
    elriddd: '#E84BFF'
  };

  const svg = s('svg', {
    viewBox: '0 0 1000 560',
    class: 'world-map-svg',
    role: 'img',
    'aria-label': 'Mapa interactivo de The Last Craftian'
  });

  // Fondo 3D del mapa en vivo
  svg.appendChild(
    s('image', {
      href: 'assets/img/live-map-terrain.jpg',
      x: '0',
      y: '0',
      width: '1000',
      height: '560',
      preserveAspectRatio: 'xMidYMid slice'
    })
  );

  // Cuadrícula de chunks / coordenadas
  const gridGroup = s('g', { stroke: '#1E2D4F', 'stroke-width': '1', opacity: '0.28' });
  for (let gx = 100; gx < 1000; gx += 100) {
    gridGroup.appendChild(s('line', { x1: gx, y1: 0, x2: gx, y2: 560 }));
  }
  for (let gy = 80; gy < 560; gy += 80) {
    gridGroup.appendChild(s('line', { x1: 0, y1: gy, x2: 1000, y2: gy }));
  }
  svg.appendChild(gridGroup);

  // Pines de POIs interactivos
  for (const poi of pois) {
    if (activeSet && activeSet.size > 0 && !activeSet.has(poi.tipo)) continue;
    const color = poiColors[poi.tipo] || '#00D9FF';

    const pin = s(
      'g',
      {
        class: 'map-pin',
        'data-poi-id': poi.id,
        'data-poi-type': poi.tipo,
        tabindex: '0',
        role: 'button',
        'aria-label': `${poi.nombre} (${poi.x}, ${poi.z})`
      },
      s('circle', { cx: poi.mapX, cy: poi.mapY, r: '14', fill: color, opacity: '0.18' }),
      s('circle', {
        cx: poi.mapX,
        cy: poi.mapY,
        r: '7',
        fill: color,
        stroke: '#080B16',
        'stroke-width': '2'
      }),
      s(
        'text',
        {
          x: poi.mapX,
          y: poi.mapY - 13,
          'text-anchor': 'middle',
          fill: '#E2E8F0',
          'font-size': '11',
          'font-weight': '700',
          'font-family': 'system-ui, sans-serif'
        },
        poi.nombre
      )
    );
    svg.appendChild(pin);
  }

  // Marcadores de los 3 jugadores
  for (const jp of jugadores) {
    const color = playerColors[jp.playerId] || '#FFFFFF';
    const marker = s(
      'g',
      {
        class: 'map-player-marker',
        'data-player-id': jp.playerId
      },
      s('circle', {
        cx: jp.mapX,
        cy: jp.mapY,
        r: '16',
        fill: 'none',
        stroke: color,
        'stroke-width': '2',
        'stroke-dasharray': '4 3',
        opacity: '0.85'
      }),
      s('rect', {
        x: jp.mapX - 6,
        y: jp.mapY - 6,
        width: '12',
        height: '12',
        rx: '3',
        fill: color,
        stroke: '#080B16',
        'stroke-width': '2'
      }),
      s(
        'text',
        {
          x: jp.mapX,
          y: jp.mapY + 23,
          'text-anchor': 'middle',
          fill: color,
          'font-size': '11',
          'font-weight': '800',
          'font-family': 'system-ui, sans-serif'
        },
        jp.playerId
      )
    );
    svg.appendChild(marker);
  }

  return svg;
}

/* ============================================================================
   9. ARTE DE ÍTEMS DE TIENDA
   ============================================================================ */
export function arteItemTienda(tipo, color = '#00D9FF') {
  const svg = s('svg', {
    viewBox: '0 0 120 120',
    class: `shop-item-art shop-item-art--${tipo}`,
    'aria-hidden': 'true'
  });

  svg.appendChild(rect(8, 8, 104, 104, '#0D1528', { rx: '16', stroke: color, 'stroke-width': '2', 'stroke-opacity': '0.45' }));

  switch (tipo) {
    case 'capa':
      svg.appendChild(
        s('polygon', {
          points: '40,26 80,26 88,92 60,100 32,92',
          fill: color,
          opacity: '0.9'
        })
      );
      svg.appendChild(s('polygon', { points: '60,42 70,56 60,70 50,56', fill: '#080B16', opacity: '0.6' }));
      svg.appendChild(rect(44, 24, 32, 6, '#FFBF35', { rx: '2' }));
      break;

    case 'mascota':
      // Zorro / mascota pixelada
      svg.appendChild(rect(36, 44, 48, 38, color, { rx: '4' }));
      svg.appendChild(s('polygon', { points: '36,44 46,24 54,44', fill: color }));
      svg.appendChild(s('polygon', { points: '66,44 74,24 84,44', fill: color }));
      svg.appendChild(rect(46, 62, 28, 18, '#F8FAFC', { rx: '2' }));
      svg.appendChild(rect(45, 53, 7, 7, '#080B16'));
      svg.appendChild(rect(68, 53, 7, 7, '#080B16'));
      svg.appendChild(rect(57, 68, 6, 5, '#080B16'));
      break;

    case 'particulas':
      svg.appendChild(s('circle', { cx: '60', cy: '60', r: '26', fill: 'none', stroke: color, 'stroke-width': '3', 'stroke-dasharray': '8 6' }));
      svg.appendChild(s('circle', { cx: '60', cy: '60', r: '12', fill: color, opacity: '0.85' }));
      svg.appendChild(s('circle', { cx: '36', cy: '40', r: '4', fill: '#FFBF35' }));
      svg.appendChild(s('circle', { cx: '84', cy: '42', r: '3.5', fill: '#FFFFFF' }));
      svg.appendChild(s('circle', { cx: '78', cy: '84', r: '4.5', fill: color }));
      break;

    case 'titulo':
      svg.appendChild(rect(22, 42, 76, 36, '#162038', { rx: '6', stroke: color, 'stroke-width': '2.5' }));
      svg.appendChild(s('polygon', { points: '44,36 52,24 60,33 68,24 76,36', fill: '#FFBF35' }));
      svg.appendChild(rect(34, 56, 52, 6, color, { rx: '3' }));
      break;

    case 'utilidad':
    default:
      svg.appendChild(s('circle', { cx: '60', cy: '60', r: '28', fill: '#162038', stroke: color, 'stroke-width': '3' }));
      svg.appendChild(s('polygon', { points: '60,38 68,60 60,82 52,60', fill: color }));
      svg.appendChild(s('circle', { cx: '60', cy: '60', r: '4', fill: '#FFFFFF' }));
      break;
  }

  return svg;
}
