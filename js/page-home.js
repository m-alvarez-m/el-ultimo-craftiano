/**
 * js/page-home.js
 * Page 01 — Inicio / Dashboard Principal de THE LAST CRAFTIAN.
 * Construido 100% con DOM seguro (cero innerHTML) y SVG nativo.
 */

import { h, fmtNum, fmtCompact, toast, openModal } from './dom.js';
import {
  logoCraftiano,
  icono,
  avatarCabeza,
  paisajeHero,
  islaFlotante,
  arteDragonEnd
} from './artwork.js';
import { esSeccionPublica } from './config.js';
import { createEnderDragonLayer } from './ender-dragon-bg.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEMO_SERVER_IP = 'mc.elultimocraftiano.demo';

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

function navigateTo(hash) {
  window.location.hash = hash;
}

function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return fallbackCopy(text);
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return Promise.resolve();
  } catch {
    return Promise.reject(new Error('No se pudo copiar'));
  }
}

/**
 * Convierte puntos [{x, y}] en un path suave Catmull-Rom -> Bézier cúbica.
 */
function catmullRomPath(points, tension = 0.5) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + ((p2.x - p0.x) / 6) * tension * 2;
    const cp1y = p1.y + ((p2.y - p0.y) / 6) * tension * 2;
    const cp2x = p2.x - ((p3.x - p1.x) / 6) * tension * 2;
    const cp2y = p2.y - ((p3.y - p1.y) / 6) * tension * 2;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function openConnectModal(state) {
  const srv = state.servidor || {};
  const onlinePlayers = (state.jugadores || []).filter((j) => j.enLinea).length;
  const maxPlayers = srv.maxJugadores || 3;

  const ipCode = h(
    'code',
    {
      style: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '0.96rem',
        fontWeight: '700',
        color: 'var(--cyan)',
        letterSpacing: '0.02em'
      }
    },
    DEMO_SERVER_IP
  );

  const copyBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-primary btn-sm',
      onClick: () => {
        copyTextSafe(DEMO_SERVER_IP)
          .then(() => toast(`IP copiada: ${DEMO_SERVER_IP}`, 'success'))
          .catch(() => toast(`IP del servidor: ${DEMO_SERVER_IP}`, 'info'));
      }
    },
    'Copiar IP'
  );

  const body = h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          padding: '12px 14px',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(8, 11, 22, 0.72)',
          border: '1px solid var(--border-subtle)'
        }
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('span', { class: 'status-dot status-dot--online', 'aria-hidden': 'true' }),
        h('strong', null, 'EN LÍNEA'),
        h('span', { style: { color: 'var(--text-secondary)', fontSize: '0.84rem' } }, `· ${onlinePlayers}/${maxPlayers} Craftianos`)
      ),
      h('span', { class: 'badge badge--cyan' }, `Java ${srv.version || '—'}`)
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '14px',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(22, 32, 56, 0.85)',
          border: '1px solid rgba(0, 217, 255, 0.34)'
        }
      },
      h('span', { class: 'card-kicker' }, 'Dirección del servidor (Demo)'),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap'
          }
        },
        ipCode,
        copyBtn
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '10px'
        }
      },
      h(
        'div',
        { class: 'stat-pill' },
        h('div', { class: 'kpi-label' }, 'Latencia'),
        h('div', { style: { fontWeight: '800', color: 'var(--emerald)' } }, (typeof srv.pingMs === 'number' ? `${srv.pingMs} ms` : '—'))
      ),
      h(
        'div',
        { class: 'stat-pill' },
        h('div', { class: 'kpi-label' }, 'Rendimiento'),
        h('div', { style: { fontWeight: '800', color: 'var(--cyan)' } }, (typeof srv.tps === 'number' ? `${srv.tps.toFixed(1)} TPS` : '—'))
      ),
      h(
        'div',
        { class: 'stat-pill' },
        h('div', { class: 'kpi-label' }, 'Día del mundo'),
        h('div', { style: { fontWeight: '800', color: 'var(--gold)' } }, `Día ${srv.diaJuego ?? 418}`)
      )
    ),
    h(
      'p',
      { style: { margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' } },
      'Entorno de demostración de THE LAST CRAFTIAN. Copia la dirección ficticia para simular la conexión desde tu cliente Minecraft.'
    )
  );

  openModal('Conectarse al servidor', body);
}

function buildHero(state) {
  const jugadores = state.jugadores || [];
  const onlineCount = jugadores.filter((j) => j.enLinea).length;
  const maxJugadores = state.servidor?.maxJugadores || 3;

  const heroBackdrop = paisajeHero();
  heroBackdrop.setAttribute('aria-hidden', 'true');
  heroBackdrop.style.position = 'absolute';
  heroBackdrop.style.inset = '0';
  heroBackdrop.style.width = '100%';
  heroBackdrop.style.height = '100%';
  heroBackdrop.style.objectFit = 'cover';
  heroBackdrop.style.opacity = '0.26';
  heroBackdrop.style.pointerEvents = 'none';
  heroBackdrop.style.zIndex = '0';

  const dragonLayer = createEnderDragonLayer();

  const heroMain = h(
    'div',
    { class: 'hero-main' },
    h(
      'div',
      { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' } },
      h('span', { class: 'badge badge--purple' }, icono('escudo'), 'Servidor de Supervivencia'),
      h(
        'span',
        { class: 'pill badge--emerald' },
        h('span', { class: 'status-dot status-dot--online', 'aria-hidden': 'true' }),
        `EN LÍNEA · ${onlineCount}/${maxJugadores}`
      )
    ),
    h(
      'div',
      { style: { maxWidth: '240px' } },
      logoCraftiano()
    ),
    h(
      'h1',
      { class: 'hero-title' },
      h('span', { class: 'accent' }, 'EL ÚLTIMO CRAFTIANO')
    ),
    h(
      'p',
      { class: 'hero-desc' },
      'Construye · Explora · Compite · Sobrevive'
    ),
    h(
      'div',
      { class: 'hero-actions' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-primary',
          onClick: () => openConnectModal(state)
        },
        icono('rayo'),
        'Conectarse al servidor'
      ),
      esSeccionPublica('/mapa')
        ? h(
            'button',
            {
              type: 'button',
              class: 'btn btn-secondary',
              onClick: () => navigateTo('#/mapa')
            },
            icono('mapa'),
            'Explorar mapa'
          )
        : null
    )
  );

  const trioCards = jugadores.slice(0, 3).map((player) => {
    const cls = player.colores?.cls || '';
    const avatar = avatarCabeza(player.id);
    avatar.style.width = '52px';
    avatar.style.height = '52px';

    return h(
      'button',
      {
        type: 'button',
        class: `trio-card ${cls}`,
        'aria-label': `Ver perfil de ${player.nombre} (${player.rol})`,
        onClick: () => navigateTo(`#/jugadores/${player.id}`)
      },
      avatar,
      h('span', { class: 'trio-name', style: { color: player.colores?.primary || 'var(--text-primary)' } }, player.nombre),
      h('span', { class: 'trio-role' }, player.rol),
      h(
        'span',
        {
          class: `badge ${player.enLinea ? 'badge--emerald' : ''}`,
          style: { fontSize: '0.68rem', padding: '2px 8px' }
        },
        h('span', {
          class: `status-dot ${player.enLinea ? 'status-dot--online' : 'status-dot--offline'}`,
          'aria-hidden': 'true'
        }),
        player.enLinea ? 'En línea' : 'Desconectado'
      )
    );
  });

  const trioBox = h(
    'aside',
    { class: 'craftians-trio', 'aria-label': 'Los 3 Craftianos' },
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
      h('span', { class: 'card-kicker' }, 'LOS 3 CRAFTIANOS'),
      h('span', { style: { fontSize: '0.75rem', color: 'var(--text-muted)' } }, 'Pulsa para ver perfil')
    ),
    h('div', { class: 'craftians-trio-grid' }, trioCards)
  );

  return h(
    'section',
    { class: 'hero-craftian', 'aria-label': 'Presentación del servidor' },
    heroBackdrop,
    dragonLayer,
    heroMain,
    trioBox
  );
}

function buildServerStatusCard(state) {
  const srv = state.servidor || {};
  const onlineCount = (state.jugadores || []).filter((j) => j.enLinea).length;
  const maxJugadores = srv.maxJugadores || 3;

  const island = islaFlotante();
  island.style.width = '100%';
  island.style.maxWidth = '145px';
  island.style.height = 'auto';

  return h(
    'article',
    { class: 'card-glass bento-span-4 server-island-card', 'aria-label': 'Estado del Servidor' },
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 } },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
        h('span', { class: 'card-kicker' }, 'Estado del Servidor'),
        h(
          'span',
          { class: 'badge badge--emerald' },
          h('span', { class: 'status-dot status-dot--online', 'aria-hidden': 'true' }),
          String(srv.estado || '—').toUpperCase()
        )
      ),
      h('h2', { class: 'card-title' }, srv.nombre || 'THE LAST CRAFTIAN'),
      h(
        'div',
        { style: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' } },
        h(
          'div',
          { class: 'stat-pill' },
          h('div', { class: 'kpi-label' }, 'Conectados'),
          h('div', { style: { fontWeight: '800', color: 'var(--emerald)' } }, `${onlineCount}/${maxJugadores}`)
        ),
        h(
          'div',
          { class: 'stat-pill' },
          h('div', { class: 'kpi-label' }, 'Versión'),
          h('div', { style: { fontWeight: '800', color: 'var(--cyan)' } }, srv.version || '—')
        ),
        h(
          'div',
          { class: 'stat-pill' },
          h('div', { class: 'kpi-label' }, 'Latencia'),
          h('div', { style: { fontWeight: '800', color: 'var(--gold)' } }, (typeof srv.pingMs === 'number' ? `${srv.pingMs} ms` : '—'))
        ),
        h(
          'div',
          { class: 'stat-pill' },
          h('div', { class: 'kpi-label' }, 'Estabilidad'),
          h('div', { style: { fontWeight: '800', color: 'var(--text-primary)' } }, (typeof srv.tps === 'number' ? `${srv.tps.toFixed(1)} TPS` : '—'))
        )
      )
    ),
    h('div', { class: 'floating-island', style: { display: 'grid', placeItems: 'center' } }, island)
  );
}

function buildGlobalKpis(state) {
  const jugadores = state.jugadores || [];
  const totals = jugadores.reduce(
    (acc, j) => {
      const st = j.stats || {};
      acc.minados += Number(st.bloquesMinados || 0);
      acc.colocados += Number(st.bloquesColocados || 0);
      acc.combates += Number(st.combatesPvP || 0);
      acc.muertes += Number(st.muertes || 0);
      return acc;
    },
    { minados: 0, colocados: 0, combates: 0, muertes: 0 }
  );

  const items = [
    {
      label: 'Bloques minados',
      value: fmtCompact(totals.minados),
      sub: `${fmtNum(totals.minados)} totales`,
      color: 'var(--cyan)',
      icon: 'pico'
    },
    {
      label: 'Bloques colocados',
      value: fmtCompact(totals.colocados),
      sub: `${fmtNum(totals.colocados)} totales`,
      color: 'var(--emerald)',
      icon: 'bloque'
    },
    {
      label: 'Combates PvP',
      value: fmtNum(totals.combates),
      sub: 'Duelos y encuentros',
      color: 'var(--gold)',
      icon: 'espada'
    },
    {
      label: 'Muertes',
      value: fmtNum(totals.muertes),
      sub: 'Supervivencia acumulada',
      color: 'var(--magenta)',
      icon: 'calavera'
    }
  ];

  return h(
    'section',
    { class: 'card bento-span-8', 'aria-label': 'KPIs globales del servidor' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Métricas Globales'),
        h('h2', { class: 'card-title' }, 'Resumen Acumulado del Reino')
      ),
      h('span', { class: 'badge badge--cyan' }, '3 Craftianos')
    ),
    h(
      'div',
      { class: 'kpi-grid' },
      items.map((item) =>
        h(
          'div',
          { class: 'kpi-card' },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: item.color } },
            h('span', { class: 'kpi-label' }, item.label),
            icono(item.icon)
          ),
          h('div', { class: 'kpi-value', style: { color: item.color } }, item.value),
          h('div', { style: { fontSize: '0.72rem', color: 'var(--text-muted)' } }, item.sub)
        )
      )
    )
  );
}

function buildActivityChartCard(state) {
  const data = state.actividad7Dias || [];
  const width = 640;
  const height = 230;
  const pad = { top: 20, right: 20, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    1000,
    ...data.map((d) => Math.max(Number(d.minados || 0), Number(d.colocados || 0)))
  );
  const yMax = Math.ceil(maxVal / 5000) * 5000;

  const xFor = (idx) => {
    if (data.length <= 1) return pad.left + plotW / 2;
    return pad.left + (idx / (data.length - 1)) * plotW;
  };
  const yFor = (val) => pad.top + plotH - (val / yMax) * plotH;

  const minadosPts = data.map((d, i) => ({ x: xFor(i), y: yFor(Number(d.minados || 0)), raw: d }));
  const colocadosPts = data.map((d, i) => ({ x: xFor(i), y: yFor(Number(d.colocados || 0)), raw: d }));

  const minadosLine = catmullRomPath(minadosPts, 0.45);
  const colocadosLine = catmullRomPath(colocadosPts, 0.45);

  const baseLineY = pad.top + plotH;
  const areaPath = (pts, linePath) => {
    if (!pts.length) return '';
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} ${baseLineY.toFixed(2)} L ${first.x.toFixed(2)} ${baseLineY.toFixed(2)} Z`;
  };

  const tooltip = h(
    'div',
    {
      role: 'status',
      'aria-live': 'polite',
      style: {
        minHeight: '28px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
        padding: '6px 12px',
        borderRadius: 'var(--radius-sm)',
        background: 'rgba(8, 11, 22, 0.68)',
        border: '1px solid var(--border-subtle)',
        fontSize: '0.78rem',
        color: 'var(--text-secondary)'
      }
    },
    'Pasa el cursor o enfoca un punto para ver el detalle diario.'
  );

  const showPointTooltip = (d) => {
    tooltip.replaceChildren(
      h('strong', { style: { color: 'var(--text-primary)' } }, d.dia),
      h('span', { style: { color: 'var(--cyan)' } }, `Minados: ${fmtNum(d.minados)}`),
      h('span', { style: { color: 'var(--emerald)' } }, `Colocados: ${fmtNum(d.colocados)}`),
      h('span', { style: { color: 'var(--gold)' } }, `Combates: ${fmtNum(d.combates)}`)
    );
  };

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const y = pad.top + plotH * (1 - ratio);
    const val = Math.round(yMax * ratio);
    return svgEl(
      'g',
      {},
      svgEl('line', {
        x1: pad.left,
        y1: y,
        x2: width - pad.right,
        y2: y,
        stroke: 'rgba(255,255,255,0.08)',
        'stroke-dasharray': ratio === 0 ? undefined : '4 4'
      }),
      svgEl(
        'text',
        {
          x: pad.left - 8,
          y: y + 4,
          'text-anchor': 'end',
          fill: '#6E7FA3',
          'font-size': '10',
          'font-weight': '600'
        },
        fmtCompact(val)
      )
    );
  });

  const xLabels = data.map((d, i) =>
    svgEl(
      'text',
      {
        x: xFor(i),
        y: height - 8,
        'text-anchor': 'middle',
        fill: '#A9B7D6',
        'font-size': '11',
        'font-weight': '700'
      },
      d.dia
    )
  );

  const makePointNode = (pt, color, seriesName) => {
    const circle = svgEl(
      'circle',
      {
        cx: pt.x,
        cy: pt.y,
        r: 4.5,
        fill: '#080B16',
        stroke: color,
        'stroke-width': '2.5',
        tabindex: '0',
        role: 'button',
        'aria-label': `${pt.raw.dia} ${seriesName}: ${fmtNum(
          seriesName === 'Minados' ? pt.raw.minados : pt.raw.colocados
        )}`,
        style: 'cursor: pointer; transition: r 140ms ease;'
      },
      svgEl('title', {}, `${pt.raw.dia} · ${seriesName}: ${fmtNum(seriesName === 'Minados' ? pt.raw.minados : pt.raw.colocados)}`)
    );

    const activate = () => {
      circle.setAttribute('r', '6.5');
      showPointTooltip(pt.raw);
    };
    const deactivate = () => {
      circle.setAttribute('r', '4.5');
    };

    circle.addEventListener('mouseenter', activate);
    circle.addEventListener('focus', activate);
    circle.addEventListener('mouseleave', deactivate);
    circle.addEventListener('blur', deactivate);
    return circle;
  };

  const svg = svgEl(
    'svg',
    {
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      'aria-label': 'Gráfica de actividad del servidor en los últimos 7 días',
      style: 'width: 100%; height: auto; display: block; overflow: visible;'
    },
    svgEl(
      'defs',
      {},
      svgEl(
        'linearGradient',
        { id: 'grad-home-minados', x1: '0%', y1: '0%', x2: '0%', y2: '100%' },
        svgEl('stop', { offset: '0%', 'stop-color': '#00D9FF', 'stop-opacity': '0.35' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#00D9FF', 'stop-opacity': '0.01' })
      ),
      svgEl(
        'linearGradient',
        { id: 'grad-home-colocados', x1: '0%', y1: '0%', x2: '0%', y2: '100%' },
        svgEl('stop', { offset: '0%', 'stop-color': '#36E879', 'stop-opacity': '0.26' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#36E879', 'stop-opacity': '0.01' })
      )
    ),
    gridLines,
    xLabels,
    svgEl('path', { d: areaPath(minadosPts, minadosLine), fill: 'url(#grad-home-minados)' }),
    svgEl('path', { d: areaPath(colocadosPts, colocadosLine), fill: 'url(#grad-home-colocados)' }),
    svgEl('path', {
      d: minadosLine,
      fill: 'none',
      stroke: '#00D9FF',
      'stroke-width': '3',
      'stroke-linecap': 'round'
    }),
    svgEl('path', {
      d: colocadosLine,
      fill: 'none',
      stroke: '#36E879',
      'stroke-width': '2.5',
      'stroke-linecap': 'round'
    }),
    minadosPts.map((pt) => makePointNode(pt, '#00D9FF', 'Minados')),
    colocadosPts.map((pt) => makePointNode(pt, '#36E879', 'Colocados'))
  );

  return h(
    'section',
    { class: 'card bento-span-8', 'aria-label': 'Actividad del Servidor' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Actividad del Servidor'),
        h('h2', { class: 'card-title' }, 'Últimos 7 días')
      ),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
        h('span', { class: 'badge badge--cyan' }, '● Minados'),
        h('span', { class: 'badge badge--emerald' }, '● Colocados')
      )
    ),
    svg,
    h('div', { style: { marginTop: '10px' } }, tooltip)
  );
}

function buildRankingCard(state) {
  const general = state.rankingsPorCategoria?.General || [];
  const playersMap = new Map((state.jugadores || []).map((j) => [j.id, j]));

  const podiumItems = general.slice(0, 3).map((entry, idx) => {
    const pos = idx + 1;
    const player = playersMap.get(entry.playerId);
    const avatar = avatarCabeza(entry.playerId);
    avatar.style.width = pos === 1 ? '44px' : '38px';
    avatar.style.height = pos === 1 ? '44px' : '38px';

    return h(
      'button',
      {
        type: 'button',
        class: `podium-slot podium-${pos}`,
        style: { cursor: 'pointer' },
        onClick: () => navigateTo(`#/jugadores/${entry.playerId}`)
      },
      h(
        'span',
        {
          class: `badge ${pos === 1 ? 'badge--gold' : pos === 2 ? 'badge--cyan' : 'badge--magenta'}`,
          style: { fontSize: '0.68rem' }
        },
        `#${pos}`
      ),
      avatar,
      h(
        'strong',
        { style: { fontSize: '0.82rem', color: player?.colores?.primary || 'var(--text-primary)' } },
        entry.playerId
      ),
      h('span', { style: { fontSize: '0.72rem', color: 'var(--text-secondary)' } }, entry.etiqueta)
    );
  });

  const rows = general.map((entry, idx) => {
    const player = playersMap.get(entry.playerId);
    return h(
      'div',
      {
        class: 'ach-row',
        style: { alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px' }
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('strong', { style: { color: 'var(--text-muted)', width: '18px' } }, `${idx + 1}.`),
        h(
          'span',
          { style: { fontWeight: '700', color: player?.colores?.primary || 'var(--text-primary)' } },
          entry.playerId
        )
      ),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('span', { style: { fontSize: '0.8rem', fontWeight: '700' } }, entry.etiqueta),
        h('span', { class: 'badge badge--emerald', style: { fontSize: '0.68rem' } }, entry.delta)
      )
    );
  });

  return h(
    'section',
    { class: 'card bento-span-4', 'aria-label': 'Ranking General' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Clasificación'),
        h('h2', { class: 'card-title' }, 'Ranking General')
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onClick: () => navigateTo('#/rankings')
        },
        'Ver todo'
      )
    ),
    h('div', { class: 'podium' }, podiumItems),
    h('div', { class: 'achievements-feed', style: { marginTop: '12px' } }, rows)
  );
}

function buildServerProgressCard(state) {
  const misiones = state.misiones || [];
  const completedMissions = misiones.filter((m) => m.completada).length;
  const missionsPct = misiones.length ? Math.round((completedMissions / misiones.length) * 100) : 65;

  const bars = [
    { label: 'Construcciones', pct: 84, from: '#FFBF35', to: '#36E879' },
    { label: 'Exploración', pct: 76, from: '#00D9FF', to: '#2563EB' },
    { label: 'Misiones', pct: missionsPct, from: '#36E879', to: '#00D9FF' },
    { label: 'Coleccionables', pct: 71, from: '#812BFF', to: '#E84BFF' }
  ];

  const overallPct = Math.round(bars.reduce((sum, b) => sum + b.pct, 0) / bars.length);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - overallPct / 100);

  const ringSvg = svgEl(
    'svg',
    { width: '128', height: '128', viewBox: '0 0 128 128', 'aria-hidden': 'true' },
    svgEl(
      'defs',
      {},
      svgEl(
        'linearGradient',
        { id: 'home-ring-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
        svgEl('stop', { offset: '0%', 'stop-color': '#00D9FF' }),
        svgEl('stop', { offset: '55%', 'stop-color': '#36E879' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#812BFF' })
      )
    ),
    svgEl('circle', {
      cx: '64',
      cy: '64',
      r: radius,
      fill: 'none',
      stroke: 'rgba(255,255,255,0.08)',
      'stroke-width': '11'
    }),
    svgEl('circle', {
      cx: '64',
      cy: '64',
      r: radius,
      fill: 'none',
      stroke: 'url(#home-ring-grad)',
      'stroke-width': '11',
      'stroke-linecap': 'round',
      'stroke-dasharray': circumference.toFixed(2),
      'stroke-dashoffset': offset.toFixed(2)
    })
  );

  return h(
    'section',
    { class: 'card bento-span-4', 'aria-label': 'Progreso del Servidor' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Objetivos del Reino'),
        h('h2', { class: 'card-title' }, 'Progreso del Servidor')
      ),
      h('span', { class: 'badge badge--purple' }, 'Temporada 1')
    ),
    h(
      'div',
      { class: 'progress-ring', role: 'img', 'aria-label': `Progreso global del servidor ${overallPct}%` },
      ringSvg,
      h(
        'div',
        { class: 'progress-ring-label' },
        h('strong', { style: { fontSize: '1.45rem', fontWeight: '900', color: 'var(--cyan)' } }, `${overallPct}%`),
        h('span', { style: { fontSize: '0.7rem', color: 'var(--text-muted)' } }, 'Completado')
      )
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' } },
      bars.map((b) =>
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: '700' } },
            h('span', null, b.label),
            h('span', { style: { color: 'var(--text-secondary)' } }, `${b.pct}%`)
          ),
          h(
            'div',
            {
              class: 'progress-bar',
              role: 'progressbar',
              'aria-valuenow': b.pct,
              'aria-valuemin': '0',
              'aria-valuemax': '100',
              'aria-label': b.label
            },
            h('div', {
              class: 'progress-fill',
              style: {
                width: `${b.pct}%`,
                background: `linear-gradient(90deg, ${b.from}, ${b.to})`
              }
            })
          )
        )
      )
    )
  );
}

function buildRecentAchievementsCard(state) {
  const catalogo = new Map((state.logros?.catalogo || []).map((l) => [l.id, l]));
  const playersMap = new Map((state.jugadores || []).map((j) => [j.id, j]));
  const recientes = state.logros?.recientes || [];

  const rows = recientes.map((rec) => {
    const logro = catalogo.get(rec.logroId);
    const player = playersMap.get(rec.playerId);
    const badgeCls =
      rec.playerId === 'Pacman26'
        ? 'badge--gold'
        : rec.playerId === 'vancorbus'
          ? 'badge--cyan'
          : 'badge--magenta';

    return h(
      'div',
      { class: 'ach-row' },
      h(
        'div',
        {
          style: {
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            display: 'grid',
            placeItems: 'center',
            flexShrink: '0',
            background: 'rgba(22, 32, 56, 0.9)',
            color: player?.colores?.primary || 'var(--gold)'
          }
        },
        icono(logro?.icono || 'corona')
      ),
      h(
        'div',
        { style: { flex: '1', minWidth: 0 } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
          h('strong', { style: { fontSize: '0.86rem' } }, logro?.nombre || rec.logroId),
          h('span', { class: `badge ${badgeCls}`, style: { fontSize: '0.68rem' } }, rec.playerId)
        ),
        h(
          'p',
          { style: { margin: '2px 0 0', fontSize: '0.76rem', color: 'var(--text-secondary)' } },
          logro?.descripcion || 'Logro desbloqueado en supervivencia.'
        ),
        h('span', { style: { fontSize: '0.7rem', color: 'var(--text-muted)' } }, rec.hace)
      )
    );
  });

  return h(
    'section',
    { class: 'card bento-span-4', 'aria-label': 'Logros Recientes' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Hitos Recientes'),
        h('h2', { class: 'card-title' }, 'Logros Recientes')
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost btn-sm',
          onClick: () => navigateTo('#/misiones')
        },
        'Ver logros'
      )
    ),
    h('div', { class: 'achievements-feed' }, rows)
  );
}

function buildNextEventCard(state) {
  const proximos = state.eventos?.proximos || [];
  const evt = proximos.find((e) => e.destacado) || proximos[0] || {
    titulo: 'Expedición al End',
    fecha: 'Sábado 20 Dic',
    hora: '21:00 CET',
    dimension: 'The End',
    dificultad: 'Épica',
    recompensa: '1.200 pts · Huevo de Dragón',
    inscritos: ['Pacman26', 'vancorbus'],
    descripcion: 'Incursión cooperativa para derrotar al Dragón del End.'
  };

  const dragon = arteDragonEnd();
  dragon.style.width = '110px';
  dragon.style.height = 'auto';
  dragon.style.flexShrink = '0';

  return h(
    'section',
    { class: 'card bento-span-4 next-event-card', 'aria-label': 'Próximo Evento' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker', style: { color: 'var(--magenta)' } }, 'Próximo Evento'),
        h('h2', { class: 'card-title' }, evt.titulo)
      ),
      h('span', { class: 'badge badge--magenta' }, evt.dificultad || 'Épica')
    ),
    h(
      'div',
      { class: 'dragon-banner' },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0 } },
        h(
          'p',
          { style: { margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' } },
          evt.descripcion
        ),
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          h('span', { class: 'badge badge--purple' }, icono('reloj'), `${evt.fecha} · ${evt.hora}`),
          h('span', { class: 'badge badge--cyan' }, evt.dimension)
        )
      ),
      dragon
    ),
    h(
      'div',
      {
        style: {
          marginTop: '14px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap'
        }
      },
      h(
        'span',
        { style: { fontSize: '0.76rem', color: 'var(--gold)', fontWeight: '700' } },
        `Inscritos: ${(evt.inscritos || []).join(', ')}`
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-purple btn-sm',
          onClick: () => navigateTo('#/eventos')
        },
        'Ir al evento'
      )
    )
  );
}

function buildNewsCard(state) {
  const notifs = (state.notificaciones || []).slice(0, 3);
  const pastEvents = (state.eventos?.pasados || []).slice(0, 2);

  const items = [
    ...notifs.map((n) => ({
      titulo: n.titulo,
      detalle: n.mensaje,
      tiempo: n.tiempo,
      badge: n.tipo === 'success' ? 'Actualización' : 'Aviso',
      badgeCls: n.tipo === 'success' ? 'badge--emerald' : 'badge--cyan'
    })),
    ...pastEvents.map((e) => ({
      titulo: e.titulo,
      detalle: `${e.resumen} (Ganador: ${e.ganador})`,
      tiempo: e.fecha,
      badge: 'Crónica',
      badgeCls: 'badge--gold'
    }))
  ].slice(0, 4);

  return h(
    'section',
    { class: 'card bento-span-6', 'aria-label': 'Noticias del Servidor' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Crónicas & Avisos'),
        h('h2', { class: 'card-title' }, 'Noticias del Servidor')
      ),
      h('span', { class: 'badge badge--cyan' }, `${items.length} recientes`)
    ),
    h(
      'div',
      { class: 'news-list' },
      items.map((item) =>
        h(
          'article',
          { class: 'news-item' },
          h(
            'div',
            { style: { flex: '1', minWidth: 0 } },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
              h('strong', { style: { fontSize: '0.86rem' } }, item.titulo),
              h('span', { class: `badge ${item.badgeCls}`, style: { fontSize: '0.68rem' } }, item.badge)
            ),
            h(
              'p',
              { style: { margin: '4px 0 2px', fontSize: '0.78rem', color: 'var(--text-secondary)' } },
              item.detalle
            ),
            h('span', { style: { fontSize: '0.7rem', color: 'var(--text-muted)' } }, item.tiempo)
          )
        )
      )
    )
  );
}

function buildQuickAccessCard() {
  const tiles = [
    {
      label: 'Mapa en vivo',
      desc: 'POIs y jugadores',
      route: '#/mapa',
      icon: 'mapa',
      color: 'var(--cyan)'
    },
    {
      label: 'Misiones',
      desc: 'Retos y recompensas',
      route: '#/misiones',
      icon: 'misiones',
      color: 'var(--emerald)'
    },
    {
      label: 'Mundos',
      desc: 'Overworld, Nether, End',
      route: '#/mundos',
      icon: 'mundos',
      color: 'var(--purple)'
    },
    {
      label: 'Tienda',
      desc: 'Cosméticos y rangos',
      route: '#/tienda',
      icon: 'tienda',
      color: 'var(--gold)'
    },
    {
      label: 'Guías',
      desc: 'Wiki y tutoriales',
      route: '#/guias',
      icon: 'guias',
      color: 'var(--magenta)'
    }
  ].filter((t) => esSeccionPublica(t.route.slice(1)));

  return h(
    'section',
    { class: 'card bento-span-6', 'aria-label': 'Accesos Rápidos' },
    h(
      'div',
      { class: 'card-header' },
      h(
        'div',
        null,
        h('span', { class: 'card-kicker' }, 'Navegación Directa'),
        h('h2', { class: 'card-title' }, 'Accesos Rápidos')
      ),
      h('span', { class: 'badge badge--gold' }, `${tiles.length} secciones`)
    ),
    h(
      'div',
      {
        class: 'quick-access-grid',
        style: { gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))' }
      },
      tiles.map((t) =>
        h(
          'button',
          {
            type: 'button',
            class: 'quick-tile',
            onClick: () => navigateTo(t.route)
          },
          h('span', { style: { color: t.color } }, icono(t.icon)),
          h('strong', { style: { fontSize: '0.86rem', color: 'var(--text-primary)' } }, t.label),
          h('span', { style: { fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'left' } }, t.desc)
        )
      )
    )
  );
}

const dfEs = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function fmtFechaEs(isoDate) {
  if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return '';
  const ms = Date.parse(isoDate.slice(0, 10) + 'T12:00:00Z');
  return Number.isNaN(ms) ? '' : dfEs.format(ms);
}

const RECORD_ICON_MAP = {
  most_deaths_in_day: 'calavera',
  longest_session: 'reloj',
  most_blocks_broken_in_day: 'pico',
  most_mobs_killed_in_day: 'espada',
  first_boss_defeated: 'corona',
  longest_play_streak: 'rayo'
};

function buildMinerKingCard(state) {
  const rm = state.rey_minero;
  if (!rm || typeof rm !== 'object' || Array.isArray(rm)) return null;
  const tabla = Array.isArray(rm.tabla) ? rm.tabla : [];
  const hayRey = rm.rey && typeof rm.rey === 'object' && rm.rey.apodo && tabla.length > 0;

  return h(
    'section',
    { class: 'card bento-span-4 tlc-king-panel', 'aria-label': 'Rey Minero' },
    h(
      'div',
      { class: 'card-header' },
      h('div', null, h('span', { class: 'card-kicker' }, 'Minería'), h('h2', { class: 'card-title' }, 'Rey Minero')),
      h('span', { class: 'badge badge--gold' }, 'Puntos de minería')
    ),
    hayRey
      ? [
          h(
            'div',
            { class: 'tlc-king-hero' },
            h('span', { class: 'player-avatar-sm' }, avatarCabeza(rm.rey.id || 'Pacman26')),
            h(
              'div',
              { class: 'tlc-king-info' },
              h('span', { style: { fontSize: '0.75rem', color: 'var(--text-muted)' } }, 'Titular actual'),
              h('a', { href: `#/jugadores/${rm.rey.id}`, class: 'tlc-king-name' }, rm.rey.apodo),
              typeof rm.rey.puntos === 'number'
                ? h('span', { class: 'badge badge--gold' }, `${fmtNum(rm.rey.puntos)} puntos de minería`)
                : null
            )
          ),
          h(
            'div',
            { class: 'tw' },
            h(
              'table',
              { class: 'tlc-mini-table' },
              h(
                'thead',
                null,
                h('tr', null, h('th', { scope: 'col' }, '#'), h('th', { scope: 'col' }, 'Jugador'), h('th', { scope: 'col' }, 'Minería'))
              ),
              h(
                'tbody',
                null,
                tabla.map((row, idx) =>
                  h(
                    'tr',
                    null,
                    h('th', { scope: 'row' }, String(row.posicion ?? idx + 1)),
                    h(
                      'td',
                      null,
                      row.id
                        ? h('a', { href: `#/jugadores/${row.id}`, class: 'tlc-inline-player' }, h('span', { class: 'avatar-xs' }, avatarCabeza(row.id)), row.apodo)
                        : h('span', null, row.apodo || '—')
                    ),
                    h('td', null, typeof row.puntos === 'number' ? `${fmtNum(row.puntos)} pts` : '—')
                  )
                )
              )
            )
          ),
          h(
            'p',
            { class: 'tlc-king-note' },
            'Pesos por mineral (sin Toque de seda): carbón, cobre, cuarzo y oro del Nether 1; hierro, redstone y lapislázuli 2; oro 4; diamante 10; esmeralda 12; restos ancestrales 25. En empate conserva la corona el titular.'
          )
        ]
      : h('div', { class: 'tlc-empty-box' }, icono('corona'), h('p', null, 'Todavía no hay rey'))
  );
}

function buildRecordsCard(state) {
  const recs = state.records;
  if (!Array.isArray(recs)) return null;

  return h(
    'section',
    { class: 'card bento-span-4 tlc-records-panel', 'aria-label': 'Récords del servidor' },
    h(
      'div',
      { class: 'card-header' },
      h('div', null, h('span', { class: 'card-kicker' }, 'Hitos Históricos'), h('h2', { class: 'card-title' }, 'Récords del servidor')),
      recs.length ? h('span', { class: 'badge badge--cyan' }, `${recs.length} marcas`) : null
    ),
    recs.length
      ? h(
          'ul',
          { class: 'tlc-records-list' },
          recs.map((r) => {
            const f1 = fmtFechaEs(r.fecha);
            const f2 = fmtFechaEs(r.hasta);
            const fechaTxt = f1 && f2 ? `${f1} a ${f2}` : f1;
            const jug = r.jugador;
            return h(
              'li',
              { class: 'tlc-record-item' },
              h('span', { class: 'tlc-record-ic' }, icono(RECORD_ICON_MAP[r.clave] || 'corona')),
              h(
                'div',
                { class: 'tlc-record-body' },
                h('span', { class: 'tlc-record-name' }, r.nombre || r.clave || 'Récord'),
                r.valor_texto ? h('strong', { class: 'tlc-record-val' }, r.valor_texto) : null,
                h(
                  'div',
                  { class: 'tlc-record-meta' },
                  jug && jug.apodo
                    ? jug.id
                      ? h('a', { href: `#/jugadores/${jug.id}`, class: 'tlc-inline-player' }, h('span', { class: 'avatar-xs' }, avatarCabeza(jug.id)), jug.apodo)
                      : h('span', null, jug.apodo)
                    : h('span', { style: { color: 'var(--text-muted)' } }, 'Jugador sin registrar'),
                  fechaTxt ? h('time', { datetime: r.fecha || '' }, fechaTxt) : null
                )
              )
            );
          })
        )
      : h('div', { class: 'tlc-empty-box' }, h('strong', null, 'Sin récords'), h('p', null, 'Aún no se ha batido ninguno'))
  );
}

function buildDaySummaryCard(state) {
  const rd = state.resumen_dia;
  if (!rd || typeof rd !== 'object' || Array.isArray(rd)) return null;
  const jug = Array.isArray(rd.jugadores) ? rd.jugadores : [];
  const muertes = Array.isArray(rd.muertes) ? rd.muertes : [];
  const logros = Array.isArray(rd.logros) ? rd.logros : [];
  const frases = Array.isArray(rd.frases) ? rd.frases : [];
  const fechaTxt = fmtFechaEs(rd.fecha);
  const vacioDia = !jug.length && !muertes.length && !logros.length;

  const kpi = (label, val) =>
    typeof val === 'number'
      ? h('div', { class: 'tlc-day-kpi' }, h('span', null, label), h('strong', null, fmtNum(val)))
      : null;

  return h(
    'section',
    { class: 'card bento-span-4 tlc-day-panel', 'aria-label': 'Resumen del día' },
    h(
      'div',
      { class: 'card-header' },
      h('div', null, h('span', { class: 'card-kicker' }, 'Crónica Diaria'), h('h2', { class: 'card-title' }, 'Resumen del día')),
      fechaTxt ? h('time', { class: 'badge badge--purple', datetime: rd.fecha || '' }, fechaTxt) : null
    ),
    vacioDia
      ? h('div', { class: 'tlc-empty-box' }, h('strong', null, 'Hoy nadie jugó'), fechaTxt ? h('p', null, fechaTxt) : null)
      : [
          h(
            'div',
            { class: 'tlc-day-kpis' },
            kpi('Jugadores', jug.length),
            kpi('Entradas', rd.entradas),
            kpi('Salidas', rd.salidas),
            kpi('Muertes', muertes.length),
            kpi('Logros', logros.length)
          ),
          frases.length ? h('ul', { class: 'tlc-day-phrases' }, frases.map((f) => h('li', null, f))) : null,
          jug.length
            ? h(
                'div',
                { class: 'tlc-day-block' },
                h('h3', { class: 'tlc-day-sub' }, 'Jugadores del día'),
                h('ul', { class: 'tlc-day-tags' }, jug.map((ap) => h('li', null, ap)))
              )
            : null,
          logros.length
            ? h(
                'div',
                { class: 'tlc-day-block' },
                h('h3', { class: 'tlc-day-sub' }, 'Logros obtenidos'),
                h(
                  'ul',
                  { class: 'tlc-day-events' },
                  logros.map((item) =>
                    h('li', null, icono('corona'), h('strong', null, item.jugador || '—'), h('span', null, item.logro || ''))
                  )
                )
              )
            : null,
          muertes.length
            ? h(
                'div',
                { class: 'tlc-day-block' },
                h('h3', { class: 'tlc-day-sub' }, 'Muertes'),
                h(
                  'ul',
                  { class: 'tlc-day-events' },
                  muertes.map((item) =>
                    h('li', null, icono('calavera'), h('strong', null, item.jugador || '—'), h('span', null, item.causa || ''))
                  )
                )
              )
            : null
        ]
  );
}

/**
 * Renderiza Page 01 — Inicio / Dashboard Principal.
 * @param {Object} state
 * @returns {HTMLElement}
 */
export function renderHome(state) {
  return h(
    'div',
    { class: 'page-section' },
    buildHero(state),
    h(
      'div',
      { class: 'bento-home' },
      buildServerStatusCard(state),
      buildGlobalKpis(state),
      buildActivityChartCard(state),
      buildRankingCard(state),
      buildServerProgressCard(state),
      buildRecentAchievementsCard(state),
      buildNextEventCard(state),
      buildNewsCard(state),
      buildMinerKingCard(state),
      buildRecordsCard(state),
      buildDaySummaryCard(state),
      buildQuickAccessCard()
    )
  );
}
