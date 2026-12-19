/**
 * js/app.js
 * Router SPA por hash (13 rutas), suscripción reactiva a store.js,
 * buscador global (Ctrl+K), notificaciones, selector de jugador activo y menú móvil.
 */

import { h, clear, fmtNum, toast, qs, qsa } from './dom.js';
import { avatarCabeza, icono } from './artwork.js';
import {
  getState,
  subscribe,
  cargarDatosReales,
  getActivePlayer,
  setActivePlayer,
  marcarNotificacionLeida,
  marcarTodasLeidas
} from './store.js';
import { renderHome } from './page-home.js';
import { renderPlayers, renderRankings } from './page-players-rankings.js';
import { renderMap, renderWorlds } from './page-map-worlds.js';
import { renderMissions, renderEvents } from './page-missions-events.js';
import {
  renderShop,
  renderWiki,
  renderRules,
  renderAdmin
} from './page-shop-wiki.js';
import {
  esSeccionPublica,
  esProximamente,
  TEXTO_PROXIMAMENTE,
  RUTA_INICIO,
  ANCHO_MENU_MOVIL
} from './config.js';
import {
  hasEnteredSession,
  unlockAndEnterWorld,
  bindAutoResumeOnGesture,
  getAudioState,
  subscribeAudio,
  toggleMusic,
  toggleVoice,
  setMusicVolume,
  setVoiceVolume,
  replayWelcomeVoice,
  playSfx
} from './audio.js';

const ROUTES = [
  {
    pattern: /^\/$/,
    navRoute: '/',
    title: 'Inicio',
    render: (state) => renderHome(state)
  },
  {
    pattern: /^\/jugadores$/,
    navRoute: '/jugadores',
    title: 'Jugadores',
    render: (state) => renderPlayers(state)
  },
  {
    pattern: /^\/jugadores\/([^/]+)$/,
    navRoute: '/jugadores',
    title: 'Perfil de Jugador',
    render: (state, id) => renderPlayers(state, id)
  },
  {
    pattern: /^\/rankings$/,
    navRoute: '/rankings',
    title: 'Rankings',
    render: (state) => renderRankings(state)
  },
  {
    pattern: /^\/mapa$/,
    navRoute: '/mapa',
    title: 'Mapa en vivo',
    render: (state) => renderMap(state)
  },
  {
    pattern: /^\/misiones$/,
    navRoute: '/misiones',
    title: 'Misiones',
    render: (state) => renderMissions(state)
  },
  {
    pattern: /^\/mundos$/,
    navRoute: '/mundos',
    title: 'Estadísticas y Mundos',
    render: (state) => renderWorlds(state)
  },
  {
    pattern: /^\/eventos$/,
    navRoute: '/eventos',
    title: 'Eventos',
    render: (state) => renderEvents(state)
  },
  {
    pattern: /^\/tienda$/,
    navRoute: '/tienda',
    title: 'Tienda',
    render: (state) => renderShop(state)
  },
  {
    pattern: /^\/guias$/,
    navRoute: '/guias',
    title: 'Guías',
    render: (state) => renderWiki(state)
  },
  {
    pattern: /^\/wiki$/,
    navRoute: '/wiki',
    title: 'Wiki',
    render: (state) => renderWiki(state)
  },
  {
    pattern: /^\/reglas$/,
    navRoute: '/reglas',
    title: 'Reglas',
    render: (state) => renderRules(state)
  },
  {
    pattern: /^\/admin$/,
    navRoute: '/admin',
    title: 'Administración',
    render: (state) => renderAdmin(state)
  }
];

function parseHash() {
  const raw = window.location.hash || '#/';
  const clean = raw.startsWith('#') ? raw.slice(1) : raw;
  const path = clean.startsWith('/') ? clean : `/${clean}`;
  return path.length > 1 ? path.replace(/\/+$/, '') : '/';
}

function matchRoute(path) {
  for (const route of ROUTES) {
    const m = path.match(route.pattern);
    if (m) {
      return { route, params: m.slice(1).map((p) => decodeURIComponent(p)) };
    }
  }
  return null;
}

function updateSidebarNav(navRoute) {
  for (const link of qsa('.sidebar-nav .nav-item')) {
    const isActive = link.dataset.route === navRoute;
    link.classList.toggle('active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function renderLoading(main, title) {
  clear(main);
  main.appendChild(
    h(
      'section',
      { class: 'page-section' },
      h(
        'div',
        { class: 'card', style: { textAlign: 'center', padding: '40px 20px' } },
        h('div', { class: 'badge badge--cyan', style: { marginBottom: '10px' } }, 'Cargando'),
        h('h1', { class: 'page-title', style: { fontSize: '1.3rem' } }, `Abriendo ${title}...`)
      )
    )
  );
}

function renderErrorState(main, title, message) {
  clear(main);
  main.appendChild(
    h(
      'section',
      { class: 'page-section' },
      h(
        'div',
        { class: 'card', style: { textAlign: 'center', padding: '40px 20px' } },
        h('div', { class: 'badge badge--magenta', style: { marginBottom: '10px' } }, 'Aviso'),
        h('h1', { class: 'page-title', style: { fontSize: '1.35rem', marginBottom: '8px' } }, title),
        h('p', { style: { color: 'var(--text-secondary)', marginBottom: '18px' } }, message),
        h(
          'a',
          { href: '#/', class: 'btn btn-primary' },
          'Volver al inicio'
        )
      )
    )
  );
}

function buildProximamenteBanner() {
  return h(
    'div',
    { class: 'proximamente-banner', role: 'status' },
    h('span', { class: 'badge badge--gold' }, TEXTO_PROXIMAMENTE),
    h(
      'span',
      null,
      'Esta sección es solo un adelanto de diseño: los botones de acción aún no funcionan.'
    )
  );
}

let renderSeq = 0;

async function renderCurrentRoute() {
  const main = qs('#main');
  if (!main) return;

  const seq = ++renderSeq;
  const path = parseHash();
  const matched = matchRoute(path);

  if (!matched) {
    updateSidebarNav('');
    document.title = 'Ruta no encontrada · El Último Craftiano';
    renderErrorState(
      main,
      'Ruta no encontrada',
      `La sección "${path}" no existe en El Último Craftiano.`
    );
    return;
  }

  const { route, params } = matched;
  if (!esSeccionPublica(route.navRoute)) {
    window.location.replace(RUTA_INICIO);
    return;
  }
  updateSidebarNav(route.navRoute);
  document.title = `${route.title} · El Último Craftiano`;

  const state = getState();

  try {
    let viewNode = null;
    if (typeof route.render === 'function') {
      viewNode = route.render(state, ...params);
    } else if (typeof route.load === 'function') {
      renderLoading(main, route.title);
      const renderer = await route.load();
      if (seq !== renderSeq) return;
      if (!renderer) {
        renderErrorState(
          main,
          'Módulo en construcción',
          `La vista "${route.title}" aún no está disponible.`
        );
        return;
      }
      viewNode = renderer(state, ...params);
    }

    if (seq !== renderSeq) return;

    clear(main);
    if (viewNode instanceof Node) {
      if (esProximamente(route.navRoute)) {
        main.appendChild(buildProximamenteBanner());
      }
      main.appendChild(viewNode);
    } else {
      renderErrorState(main, 'Error de renderizado', 'La vista no devolvió contenido válido.');
    }
  } catch (err) {
    if (seq !== renderSeq) return;
    console.error('Error al renderizar ruta:', err);
    renderErrorState(
      main,
      'Error inesperado',
      'Ocurrió un problema al cargar esta sección. Intenta recargar o volver al inicio.'
    );
  }
}

/* ============================================================================
   CHROME: JUGADOR ACTIVO, NOTIFICACIONES Y ESTADO DEL SERVIDOR
   ============================================================================ */
function updateChrome(state) {
  const player = getActivePlayer();
  document.documentElement.dataset.player = player.id.toLowerCase();

  const nameEl = qs('#active-player-name');
  const pointsEl = qs('#active-player-points');
  if (nameEl) nameEl.textContent = player.nombre;
  if (pointsEl) pointsEl.textContent = `${fmtNum(player.puntos)} pts`;

  const onlineEl = qs('#sidebar-online-count');
  const tpsEl = qs('#sidebar-tps');
  if (onlineEl) {
    const onlineCount = state.jugadores.filter((j) => j.enLinea).length;
    onlineEl.textContent = `${onlineCount} / ${state.jugadores.length} en línea`;
  }
  if (tpsEl) {
    tpsEl.textContent = typeof state.servidor.tps === 'number' ? `${state.servidor.tps.toFixed(1)} TPS` : '— TPS';
  }

  const esReal = Boolean(state.fuente && state.fuente.real);
  const demoBadge = qs('#sidebar-demo-badge');
  if (demoBadge) demoBadge.hidden = esReal;
  const footerNote = qs('#footer-data-note');
  if (footerNote) {
    const fecha = state.fuente && state.fuente.actualizado ? state.fuente.actualizado.slice(0, 10) : '';
    footerNote.textContent = esReal
      ? `THE LAST CRAFTIAN · Datos del servidor${fecha ? ` (actualizados ${fecha})` : ''}`
      : 'THE LAST CRAFTIAN · Prototipo Interactivo (Datos de demostración)';
  }

  const unread = state.notificaciones.filter((n) => !n.leida).length;
  const badgeEl = qs('#notif-badge');
  if (badgeEl) {
    badgeEl.textContent = String(unread);
    badgeEl.hidden = unread === 0;
  }

  const notifPanel = qs('#notif-panel');
  if (notifPanel && !notifPanel.hidden) {
    renderNotificationsPanel(state);
  }

  const switcherPanel = qs('#player-switcher-panel');
  if (switcherPanel && !switcherPanel.hidden) {
    renderPlayerSwitcherPanel(state);
  }
}

function renderNotificationsPanel(state) {
  const panel = qs('#notif-panel');
  if (!panel) return;
  clear(panel);

  const list = state.notificaciones || [];
  const header = h(
    'div',
    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' } },
    h('strong', { style: { fontSize: '0.92rem' } }, 'Notificaciones'),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost btn-sm',
        onClick: () => marcarTodasLeidas()
      },
      'Marcar leídas'
    )
  );

  const itemsWrap = h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' } },
    list.length === 0
      ? h('p', { style: { margin: '8px 0', color: 'var(--text-muted)', fontSize: '0.84rem' } }, 'Sin notificaciones.')
      : list.map((n) =>
          h(
            'button',
            {
              type: 'button',
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                textAlign: 'left',
                padding: '9px 10px',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${n.leida ? 'var(--border-subtle)' : 'var(--border-cyan)'}`,
                background: n.leida ? 'rgba(255,255,255,0.02)' : 'rgba(0, 217, 255, 0.08)',
                cursor: 'pointer'
              },
              onClick: () => marcarNotificacionLeida(n.id)
            },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '0.82rem', fontWeight: '700' } },
              h('span', {}, n.titulo),
              h('span', { style: { color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.72rem' } }, n.tiempo)
            ),
            h('span', { style: { fontSize: '0.78rem', color: 'var(--text-secondary)' } }, n.mensaje)
          )
        )
  );

  panel.append(header, itemsWrap);
}

function renderPlayerSwitcherPanel(state) {
  const panel = qs('#player-switcher-panel');
  if (!panel) return;
  clear(panel);

  const active = getActivePlayer();
  panel.appendChild(
    h(
      'div',
      { style: { fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em' } },
      'Cambiar jugador activo'
    )
  );

  const list = h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
    state.jugadores.map((p) => {
      const isCurrent = p.id === active.id;
      return h(
        'button',
        {
          type: 'button',
          role: 'menuitem',
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            width: '100%',
            padding: '8px 10px',
            borderRadius: 'var(--radius-sm)',
            border: `1px solid ${isCurrent ? p.colores.primary : 'var(--border-subtle)'}`,
            background: isCurrent ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
            textAlign: 'left',
            cursor: 'pointer'
          },
          onClick: () => {
            setActivePlayer(p.id);
            closePopovers();
            toast(`Jugador activo: ${p.nombre}`, 'info');
          }
        },
        h('span', { style: { width: '28px', height: '28px', flexShrink: '0' } }, avatarCabeza(p.id)),
        h(
          'span',
          { style: { flex: '1', minWidth: '0' } },
          h('div', { style: { fontWeight: '700', fontSize: '0.86rem' } }, p.nombre),
          h('div', { style: { fontSize: '0.74rem', color: 'var(--text-secondary)' } }, `${p.rol} · Nv. ${p.nivel}`)
        ),
        isCurrent ? h('span', { class: 'badge badge--emerald' }, 'Activo') : null
      );
    })
  );

  panel.appendChild(list);
}

function closePopovers() {
  const audioBtn = qs('#audio-ctrl-btn');
  const audioPanel = qs('#audio-panel');
  const notifBtn = qs('#notif-btn');
  const notifPanel = qs('#notif-panel');
  const playerBtn = qs('#active-player-btn');
  const playerPanel = qs('#player-switcher-panel');

  if (audioPanel) audioPanel.hidden = true;
  if (audioBtn) audioBtn.setAttribute('aria-expanded', 'false');
  if (notifPanel) notifPanel.hidden = true;
  if (notifBtn) notifBtn.setAttribute('aria-expanded', 'false');
  if (playerPanel) playerPanel.hidden = true;
  if (playerBtn) playerBtn.setAttribute('aria-expanded', 'false');
}

/* ============================================================================
   BUSCADOR GLOBAL (CTRL+K)
   ============================================================================ */
function buildSearchIndex(state, query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results = [];

  for (const j of state.jugadores) {
    if (j.nombre.toLowerCase().includes(q) || j.rol.toLowerCase().includes(q)) {
      results.push({
        tipo: 'Jugador',
        titulo: j.nombre,
        sub: `${j.rol} · Nivel ${j.nivel}`,
        hash: `#/jugadores/${encodeURIComponent(j.id)}`
      });
    }
  }

  for (const m of state.misiones) {
    if (m.titulo.toLowerCase().includes(q) || m.descripcion.toLowerCase().includes(q)) {
      results.push({
        tipo: 'Misión',
        titulo: m.titulo,
        sub: `${m.categoria} · +${m.recompensaPuntos} pts`,
        hash: '#/misiones'
      });
    }
  }

  for (const l of state.logros.catalogo) {
    if (l.nombre.toLowerCase().includes(q) || l.descripcion.toLowerCase().includes(q)) {
      results.push({
        tipo: 'Logro',
        titulo: l.nombre,
        sub: `${l.rareza} · +${l.puntos} pts`,
        hash: '#/misiones'
      });
    }
  }

  for (const poi of (esSeccionPublica('/mapa') ? state.mapaMundo.pois : [])) {
    if (poi.nombre.toLowerCase().includes(q) || poi.descripcion.toLowerCase().includes(q)) {
      results.push({
        tipo: 'Mapa POI',
        titulo: poi.nombre,
        sub: `X:${poi.x} Z:${poi.z} · ${poi.autor}`,
        hash: '#/mapa'
      });
    }
  }

  for (const g of state.wiki) {
    if (g.titulo.toLowerCase().includes(q) || g.resumen.toLowerCase().includes(q) || g.categoria.toLowerCase().includes(q)) {
      results.push({
        tipo: 'Wiki',
        titulo: g.titulo,
        sub: `${g.categoria} · ${g.lecturaMin} min`,
        hash: '#/wiki'
      });
    }
  }

  return results.slice(0, 10);
}

function setupGlobalSearch() {
  const input = qs('#global-search');
  const box = qs('#search-results');
  if (!input || !box) return;

  const hideResults = () => {
    box.hidden = true;
    clear(box);
  };

  const renderResults = () => {
    const items = buildSearchIndex(getState(), input.value);
    clear(box);
    if (!input.value.trim()) {
      box.hidden = true;
      return;
    }

    if (items.length === 0) {
      box.appendChild(
        h('div', { style: { padding: '10px 12px', fontSize: '0.84rem', color: 'var(--text-muted)' } }, 'Sin resultados.')
      );
      box.hidden = false;
      return;
    }

    for (const item of items) {
      box.appendChild(
        h(
          'button',
          {
            type: 'button',
            role: 'option',
            class: 'search-result-item',
            onClick: () => {
              window.location.hash = item.hash;
              input.value = '';
              hideResults();
            }
          },
          h(
            'span',
            { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '0' } },
            h('strong', { style: { fontSize: '0.86rem' } }, item.titulo),
            h('span', { style: { fontSize: '0.74rem', color: 'var(--text-secondary)' } }, item.sub)
          ),
          h('span', { class: 'badge badge--cyan' }, item.tipo)
        )
      );
    }
    box.hidden = false;
  };

  input.addEventListener('input', renderResults);
  input.addEventListener('focus', () => {
    if (input.value.trim()) renderResults();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      input.focus();
      input.select();
    } else if (e.key === 'Escape' && document.activeElement === input) {
      hideResults();
      input.blur();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
      hideResults();
    }
  });
}

/* ============================================================================
   MENÚ MÓVIL Y EVENTOS DE INTERFAZ
   ============================================================================ */
function setupMobileSidebar() {
  const sidebar = qs('#sidebar');
  const backdrop = qs('#sidebar-backdrop');
  const openBtn = qs('#menu-btn');
  const closeBtn = qs('#sidebar-close-btn');
  if (!sidebar || !backdrop || !openBtn) return;

  const esMovil = () => window.matchMedia(`(max-width: ${ANCHO_MENU_MOVIL}px)`).matches;

  const setOpen = (open) => {
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  openBtn.addEventListener('click', () => setOpen(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', () => setOpen(false));

  for (const link of qsa('.sidebar-nav .nav-item')) {
    link.addEventListener('click', () => {
      if (esMovil()) setOpen(false);
    });
  }

  // En celular el menu siempre empieza cerrado, aunque en computadora estuviera abierto.
  setOpen(false);
  const mq = window.matchMedia(`(max-width: ${ANCHO_MENU_MOVIL}px)`);
  const alCambiar = () => setOpen(false);
  if (mq.addEventListener) mq.addEventListener('change', alCambiar);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('is-open')) {
      setOpen(false);
    }
  });
}

function setupPopovers() {
  const audioBtn = qs('#audio-ctrl-btn');
  const audioPanel = qs('#audio-panel');
  const notifBtn = qs('#notif-btn');
  const notifPanel = qs('#notif-panel');
  const playerBtn = qs('#active-player-btn');
  const playerPanel = qs('#player-switcher-panel');

  if (audioBtn && audioPanel) {
    audioBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = audioPanel.hidden;
      closePopovers();
      if (willOpen) {
        renderAudioPanel(getAudioState());
        audioPanel.hidden = false;
        audioBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  if (notifBtn && notifPanel) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = notifPanel.hidden;
      closePopovers();
      if (willOpen) {
        renderNotificationsPanel(getState());
        notifPanel.hidden = false;
        notifBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  if (playerBtn && playerPanel) {
    playerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = playerPanel.hidden;
      closePopovers();
      if (willOpen) {
        renderPlayerSwitcherPanel(getState());
        playerPanel.hidden = false;
        playerBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.popover-anchor')) {
      closePopovers();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePopovers();
    }
  });
}

/* ============================================================================
   ENTRANCE OVERLAY & CONTROL GLOBAL DE AUDIO
   ============================================================================ */
function updateAudioButton(audioState) {
  const btn = qs('#audio-ctrl-btn');
  if (!btn) return;
  const isPlaying = Boolean(audioState.musicPlaying || audioState.voicePlaying);
  const isMuted = !audioState.musicEnabled && !audioState.voiceEnabled;
  btn.classList.toggle('is-playing', isPlaying);
  btn.classList.toggle('is-muted', isMuted);
  btn.setAttribute('aria-label', `Control de audio (${audioState.statusText})`);
}

function syncAudioPanelValues(audioState) {
  const panel = qs('#audio-panel');
  if (!panel || panel.hidden) return;

  const statusEl = qs('#audio-status-text', panel);
  if (statusEl) statusEl.textContent = audioState.statusText;

  const musicToggle = qs('#audio-music-toggle', panel);
  if (musicToggle) {
    musicToggle.classList.toggle('is-on', audioState.musicEnabled);
    musicToggle.setAttribute('aria-checked', audioState.musicEnabled ? 'true' : 'false');
  }

  const voiceToggle = qs('#audio-voice-toggle', panel);
  if (voiceToggle) {
    voiceToggle.classList.toggle('is-on', audioState.voiceEnabled);
    voiceToggle.setAttribute('aria-checked', audioState.voiceEnabled ? 'true' : 'false');
  }

  const musicSlider = qs('#audio-music-volume', panel);
  const musicVal = qs('#audio-music-vol-val', panel);
  const musicPct = Math.round(audioState.musicVolume * 100);
  if (musicSlider && document.activeElement !== musicSlider) {
    musicSlider.value = String(musicPct);
  }
  if (musicVal) musicVal.textContent = `${musicPct}%`;

  const voiceSlider = qs('#audio-voice-volume', panel);
  const voiceVal = qs('#audio-voice-vol-val', panel);
  const voicePct = Math.round(audioState.voiceVolume * 100);
  if (voiceSlider && document.activeElement !== voiceSlider) {
    voiceSlider.value = String(voicePct);
  }
  if (voiceVal) voiceVal.textContent = `${voicePct}%`;

  const replayBtn = qs('#audio-replay-voice', panel);
  if (replayBtn) {
    replayBtn.textContent = audioState.voicePlaying ? 'Reproduciendo...' : 'Reproducir bienvenida';
  }
}

function renderAudioPanel(audioState) {
  const panel = qs('#audio-panel');
  if (!panel) return;
  clear(panel);

  const musicPct = Math.round(audioState.musicVolume * 100);
  const voicePct = Math.round(audioState.voiceVolume * 100);

  const header = h(
    'div',
    { class: 'audio-panel-header' },
    h('strong', { class: 'audio-panel-title' }, 'Audio del Reino'),
    h('span', { class: 'badge badge--cyan' }, 'Ambiental')
  );

  const status = h('p', { class: 'audio-panel-status', id: 'audio-status-text' }, audioState.statusText);

  const musicGroup = h(
    'div',
    { class: 'audio-control-group' },
    h(
      'div',
      { class: 'audio-toggle-row' },
      h('span', { class: 'audio-toggle-label' }, 'Música ambiental'),
      h('button', {
        type: 'button',
        id: 'audio-music-toggle',
        role: 'switch',
        'aria-label': 'Activar o silenciar música ambiental',
        'aria-checked': audioState.musicEnabled ? 'true' : 'false',
        class: `audio-switch${audioState.musicEnabled ? ' is-on' : ''}`,
        onClick: () => toggleMusic()
      })
    ),
    h(
      'div',
      { class: 'audio-slider-row' },
      h('input', {
        type: 'range',
        id: 'audio-music-volume',
        class: 'audio-slider',
        min: '0',
        max: '100',
        value: String(musicPct),
        'aria-label': 'Volumen de música ambiental',
        onInput: (e) => setMusicVolume(Number(e.target.value) / 100)
      }),
      h('span', { class: 'audio-vol-val', id: 'audio-music-vol-val' }, `${musicPct}%`)
    )
  );

  const voiceGroup = h(
    'div',
    { class: 'audio-control-group' },
    h(
      'div',
      { class: 'audio-toggle-row' },
      h('span', { class: 'audio-toggle-label' }, 'Voz de bienvenida'),
      h('button', {
        type: 'button',
        id: 'audio-voice-toggle',
        role: 'switch',
        'aria-label': 'Activar o silenciar voz de bienvenida',
        'aria-checked': audioState.voiceEnabled ? 'true' : 'false',
        class: `audio-switch${audioState.voiceEnabled ? ' is-on' : ''}`,
        onClick: () => toggleVoice()
      })
    ),
    h(
      'div',
      { class: 'audio-slider-row' },
      h('input', {
        type: 'range',
        id: 'audio-voice-volume',
        class: 'audio-slider',
        min: '0',
        max: '100',
        value: String(voicePct),
        'aria-label': 'Volumen de voz de bienvenida',
        onInput: (e) => setVoiceVolume(Number(e.target.value) / 100)
      }),
      h('span', { class: 'audio-vol-val', id: 'audio-voice-vol-val' }, `${voicePct}%`)
    )
  );

  const replayBtn = h(
    'button',
    {
      type: 'button',
      id: 'audio-replay-voice',
      class: 'btn btn-secondary btn-sm audio-replay-btn',
      onClick: () => replayWelcomeVoice()
    },
    audioState.voicePlaying ? 'Reproduciendo...' : 'Reproducir bienvenida'
  );

  panel.append(header, status, musicGroup, voiceGroup, replayBtn);
}

function setupAudioControls() {
  subscribeAudio((audioState) => {
    updateAudioButton(audioState);
    syncAudioPanelValues(audioState);
  });
}

function setupEntranceOverlay() {
  const overlay = qs('#entrance-overlay');
  const enterBtn = qs('#enter-world-btn');
  if (!overlay) return;

  if (hasEnteredSession()) {
    overlay.hidden = true;
    bindAutoResumeOnGesture();
    return;
  }

  overlay.hidden = false;
  if (enterBtn) {
    enterBtn.addEventListener('click', () => {
      enterBtn.disabled = true;
      unlockAndEnterWorld();
      overlay.classList.add('is-leaving');
      window.setTimeout(() => {
        overlay.hidden = true;
        overlay.classList.remove('is-leaving');
      }, 520);
    });
  }
}

function setupUiSfx() {
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.closest('#enter-world-btn')) return;
    const trigger = target.closest(
      '.nav-item, .btn, .tab-btn, .filter-pill, .quick-tile, .trio-card, .player-tab, .icon-btn, .active-player-btn, .guide-card'
    );
    if (!trigger) return;
    try {
      playSfx('click');
    } catch {
      // Ignorar si audio no está disponible
    }
  });
}

function ocultarSeccionesNoPublicas() {
  for (const link of qsa('.sidebar-nav .nav-item')) {
    if (!esSeccionPublica(link.dataset.route)) link.remove();
  }
}

function setupThemeToggle() {
  const btn = qs('#theme-toggle-btn');
  if (!btn) return;
  const root = document.documentElement;
  const paint = () => {
    const isLight = root.dataset.theme === 'light';
    clear(btn);
    btn.appendChild(icono(isLight ? 'luna' : 'sol'));
    btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
    btn.setAttribute('aria-label', isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
  };
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try {
      window.localStorage.setItem('tlc_theme_v1', next);
    } catch {
      // Ignorar
    }
    paint();
  });
  paint();
}

function initApp() {
  ocultarSeccionesNoPublicas();
  setupThemeToggle();
  setupEntranceOverlay();
  setupMobileSidebar();
  setupPopovers();
  setupAudioControls();
  setupGlobalSearch();
  setupUiSfx();

  window.addEventListener('hashchange', renderCurrentRoute);
  subscribe((nextState) => {
    updateChrome(nextState);
    renderCurrentRoute();
  });

  // Intenta cargar data/servidor.json antes del primer dibujado; si falla, queda la demo.
  cargarDatosReales().then(() => {
    updateChrome(getState());
    renderCurrentRoute();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
