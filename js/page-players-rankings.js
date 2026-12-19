/**
 * js/page-players-rankings.js
 * Page 02 — Jugadores / Perfiles Detallados (renderPlayers)
 * Page 03 — Rankings / Competencias (renderRankings)
 * Cero innerHTML: todo el DOM y SVG se construye de forma segura.
 */

import { h, clear, fmtNum, fmtCompact, toast } from './dom.js';
import { icono, avatarCabeza, arteDimension } from './artwork.js';
import { createCharacterRig } from './character-rig.js';
import { ACCIONES_ACTIVAS, TEXTO_PROXIMAMENTE } from './config.js';
import { getActivePlayer, solicitarTp, TP_COST_PTS } from './store.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const OFFICIAL_IDS = ['Pacman26', 'vancorbus', 'elriddd'];

const PLAYER_SUBTABS = ['Resumen', 'Estadísticas', 'Inventario', 'Logros', 'Construcciones'];

const RANKING_CATEGORIES = [
  'General',
  'Minería',
  'Construcción',
  'Exploración',
  'Combate',
  'Logros',
  'Coleccionables'
];

const CATEGORY_ICONS = {
  General: 'corona',
  Minería: 'pico',
  Construcción: 'bloque',
  Exploración: 'brujula',
  Combate: 'espada',
  Logros: 'rayo',
  Coleccionables: 'diamante'
};

const RARITY_BADGE = {
  Común: 'badge',
  Raro: 'badge badge--cyan',
  Épico: 'badge badge--purple',
  Legendario: 'badge badge--gold',
  Mítico: 'badge badge--magenta'
};

const RANKING_PREV_POS = {
  General: { Pacman26: 1, vancorbus: 2, elriddd: 3 },
  Minería: { Pacman26: 1, vancorbus: 2, elriddd: 3 },
  Construcción: { Pacman26: 1, vancorbus: 3, elriddd: 2 },
  Exploración: { vancorbus: 2, elriddd: 3, Pacman26: 1 },
  Combate: { elriddd: 2, vancorbus: 2, Pacman26: 1 },
  Logros: { Pacman26: 1, vancorbus: 3, elriddd: 2 },
  Coleccionables: { Pacman26: 1, vancorbus: 2, elriddd: 3 }
};

// Estado de interfaz local para mantener sub-tab / selección entre re-renders
const uiState = {
  playerSubTab: 'Resumen',
  selectedPlayerId: null,
  rankingCategory: 'General',
  h2hLeft: 'Pacman26',
  h2hRight: 'vancorbus'
};

function getOfficialPlayers(state) {
  const list = Array.isArray(state?.jugadores) ? state.jugadores : [];
  return OFFICIAL_IDS.map((id) => list.find((j) => j.id === id)).filter(Boolean);
}

function findPlayer(state, id) {
  const players = getOfficialPlayers(state);
  return players.find((p) => p.id === id) || players[0] || null;
}

function playerThemeKey(playerId) {
  return String(playerId || 'pacman26').toLowerCase();
}

function getGeneralRank(state, playerId) {
  const rows = state?.rankingsPorCategoria?.General || [];
  const idx = rows.findIndex((r) => r.playerId === playerId);
  return idx === -1 ? 1 : idx + 1;
}

function createSvg(tag, attrs = {}, ...kids) {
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

/* ============================================================================
   PAGE 02 — JUGADORES / PERFILES DETALLADOS
   ============================================================================ */

function buildPlayerActivity(state, player) {
  const items = [];
  const recientes = Array.isArray(state?.logros?.recientes) ? state.logros.recientes : [];
  const catalogo = Array.isArray(state?.logros?.catalogo) ? state.logros.catalogo : [];

  for (const rec of recientes) {
    if (rec.playerId !== player.id) continue;
    const ach = catalogo.find((c) => c.id === rec.logroId);
    if (ach) {
      items.push({
        titulo: `Logro: ${ach.nombre}`,
        detalle: `+${ach.puntos} pts · ${ach.categoria}`,
        tiempo: rec.hace,
        icon: ach.icono || 'corona'
      });
    }
  }

  for (const build of player.construcciones || []) {
    items.push({
      titulo: `Proyecto: ${build.nombre}`,
      detalle: `${build.dimension} (${build.x}, ${build.y}, ${build.z}) · ${build.estado}`,
      tiempo: 'Activo',
      icon: 'bloque'
    });
  }

  const notificaciones = Array.isArray(state?.notificaciones) ? state.notificaciones : [];
  for (const n of notificaciones) {
    if (n.mensaje && n.mensaje.includes(player.nombre)) {
      items.push({
        titulo: n.titulo,
        detalle: n.mensaje,
        tiempo: n.tiempo || 'Reciente',
        icon: 'campana'
      });
    }
  }

  if (items.length < 4) {
    items.push({
      titulo: 'Sesión de Supervivencia',
      detalle: `${fmtCompact(player.stats?.bloquesMinados || 0)} bloques minados acumulados · ${player.stats?.horasJugadas || 0}h totales`,
      tiempo: player.ultimaConexion || 'Reciente',
      icon: 'pico'
    });
  }

  return items.slice(0, 5);
}

function renderKeyMetricsCard(player) {
  const st = player.stats || {};
  const metrics = [
    { label: 'Bloques Minados', value: fmtCompact(st.bloquesMinados || 0), icon: 'pico' },
    { label: 'Bloques Colocados', value: fmtCompact(st.bloquesColocados || 0), icon: 'bloque' },
    { label: 'Diamantes', value: fmtNum(st.diamantes || 0), icon: 'diamante' },
    { label: 'Distancia', value: `${fmtNum(st.distanciaKm || 0)} km`, icon: 'brujula' },
    { label: 'Combates PvP', value: fmtNum(st.combatesPvP || 0), icon: 'espada' },
    { label: 'Horas Jugadas', value: `${fmtNum(st.horasJugadas || 0)}h`, icon: 'reloj' }
  ];

  return h(
    'article',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Rendimiento'), h('h3', { class: 'card-title' }, 'Métricas Clave')),
      h('span', { class: 'badge badge--emerald' }, `${fmtNum(st.muertes || 0)} muertes`)
    ),
    h(
      'div',
      { class: 'stats-grid' },
      metrics.map((m) =>
        h(
          'div',
          { class: 'stat-pill' },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--player-accent)', marginBottom: '4px' } },
            icono(m.icon),
            h('span', { class: 'kpi-label' }, m.label)
          ),
          h('strong', { style: { fontSize: '1.15rem', fontWeight: '800' } }, m.value)
        )
      )
    )
  );
}

function renderEquipmentCard(player) {
  const equip = Array.isArray(player.equipo) ? player.equipo.slice(0, 6) : [];
  const typeIcons = {
    Herramienta: 'pico',
    Arma: 'espada',
    Armadura: 'escudo',
    Movilidad: 'rayo',
    Reliquia: 'diamante',
    Utilidad: 'brujula'
  };

  return h(
    'article',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Loadout 3×2'), h('h3', { class: 'card-title' }, 'Equipamiento Principal')),
      h('span', { class: 'badge badge--cyan' }, `${equip.length} / 6 ranuras`)
    ),
    h(
      'div',
      { class: 'equipment-grid' },
      equip.map((item) =>
        h(
          'div',
          { class: 'equip-slot' },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' } },
            h('span', { style: { color: 'var(--player-accent)' } }, icono(typeIcons[item.tipo] || 'bloque')),
            h('span', { class: RARITY_BADGE[item.rareza] || 'badge' }, item.rareza)
          ),
          h('strong', { style: { fontSize: '0.86rem', lineHeight: '1.25' } }, item.nombre),
          h('span', { style: { fontSize: '0.74rem', color: 'var(--text-muted)' } }, item.encantamiento)
        )
      )
    )
  );
}

function renderLastBuildCard(player) {
  const builds = Array.isArray(player.construcciones) ? player.construcciones : [];
  const latest = builds[0];

  if (!latest) {
    return h(
      'article',
      { class: 'card last-build-card' },
      h('h3', { class: 'card-title' }, 'Última Construcción'),
      h('p', { style: { color: 'var(--text-muted)' } }, 'Sin construcciones registradas.')
    );
  }

  return h(
    'article',
    { class: 'card last-build-card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Arquitectura'), h('h3', { class: 'card-title' }, 'Última Construcción')),
      h('span', { class: 'badge badge--gold' }, latest.dimension)
    ),
    h('div', { style: { borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-subtle)' } }, arteDimension(latest.dimension)),
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' } },
      h(
        'div',
        {},
        h('strong', { style: { fontSize: '1.05rem', display: 'block' } }, latest.nombre),
        h('span', { style: { fontSize: '0.82rem', color: 'var(--text-muted)' } }, `Coords: X ${latest.x} · Y ${latest.y} · Z ${latest.z}`)
      ),
      h('span', { class: 'badge badge--emerald' }, latest.estado)
    )
  );
}

function renderUnlockedAchievementsCard(state, player) {
  const catalogo = Array.isArray(state?.logros?.catalogo) ? state.logros.catalogo : [];
  const unlockedIds = new Set(player.logrosDesbloqueados || []);
  const unlocked = catalogo.filter((a) => unlockedIds.has(a.id));

  return h(
    'article',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Hazañas'), h('h3', { class: 'card-title' }, 'Logros Desbloqueados')),
      h('span', { class: 'badge badge--purple' }, `${unlocked.length} / ${catalogo.length}`)
    ),
    h(
      'div',
      { class: 'achievements-feed' },
      unlocked.slice(0, 5).map((ach) =>
        h(
          'div',
          { class: 'ach-row' },
          h('span', { style: { color: 'var(--player-accent)', flexShrink: '0' } }, icono(ach.icono || 'corona')),
          h(
            'div',
            { style: { flex: '1', minWidth: '0' } },
            h('strong', { style: { display: 'block', fontSize: '0.88rem' } }, ach.nombre),
            h('span', { style: { fontSize: '0.78rem', color: 'var(--text-muted)' } }, ach.descripcion)
          ),
          h('span', { class: RARITY_BADGE[ach.rareza] || 'badge' }, `+${ach.puntos}`)
        )
      )
    )
  );
}

function renderActivityHistoryCard(state, player) {
  const activity = buildPlayerActivity(state, player);
  return h(
    'article',
    { class: 'card', style: { gridColumn: '1 / -1' } },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Bitácora'), h('h3', { class: 'card-title' }, 'Historial de Actividad')),
      h('span', { class: 'badge badge--cyan' }, player.ultimaConexion)
    ),
    h(
      'div',
      { class: 'news-list' },
      activity.map((item) =>
        h(
          'div',
          { class: 'news-item' },
          h('span', { style: { color: 'var(--player-accent)', flexShrink: '0' } }, icono(item.icon)),
          h(
            'div',
            { style: { flex: '1', minWidth: '0' } },
            h('strong', { style: { display: 'block', fontSize: '0.88rem' } }, item.titulo),
            h('span', { style: { fontSize: '0.8rem', color: 'var(--text-muted)' } }, item.detalle)
          ),
          h('span', { style: { fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' } }, item.tiempo)
        )
      )
    )
  );
}

function renderSubTabContent(state, player, subTab) {
  if (subTab === 'Resumen') {
    return h(
      'div',
      { class: 'player-details-grid' },
      renderKeyMetricsCard(player),
      renderEquipmentCard(player),
      renderLastBuildCard(player),
      renderUnlockedAchievementsCard(state, player),
      renderActivityHistoryCard(state, player)
    );
  }

  if (subTab === 'Estadísticas') {
    const st = player.stats || {};
    const ratioBloquesHora = st.horasJugadas ? Math.round((st.bloquesMinados || 0) / st.horasJugadas) : 0;
    const dias = Array.isArray(state?.actividad7Dias) ? state.actividad7Dias : [];
    const maxMin = Math.max(1, ...dias.map((d) => d.minados || 0));

    return h(
      'div',
      { class: 'player-details-grid' },
      renderKeyMetricsCard(player),
      h(
        'article',
        { class: 'card' },
        h(
          'header',
          { class: 'card-header' },
          h('div', {}, h('span', { class: 'card-kicker' }, 'Eficiencia'), h('h3', { class: 'card-title' }, 'Índices del Jugador')),
          h('span', { class: 'badge badge--gold' }, `${fmtNum(ratioBloquesHora)} bloq/h`)
        ),
        h(
          'div',
          { class: 'achievements-feed' },
          [
            ['Progreso de Nivel', `${fmtNum(player.xp)} / ${fmtNum(player.xpMax)} XP`],
            ['Tasa Minado / Colocado', `${((st.bloquesMinados || 0) / Math.max(1, st.bloquesColocados || 1)).toFixed(2)}x`],
            ['Victorias por Hora', `${(((st.combatesPvP || 0) / Math.max(1, st.horasJugadas || 1)) * 10).toFixed(2)} / 10h`]
          ].map(([k, v]) =>
            h(
              'div',
              { class: 'ach-row', style: { justifyContent: 'space-between', alignItems: 'center' } },
              h('span', { style: { color: 'var(--text-secondary)', fontSize: '0.86rem' } }, k),
              h('strong', { style: { color: 'var(--player-accent)' } }, v)
            )
          )
        )
      ),
      h(
        'article',
        { class: 'card', style: { gridColumn: '1 / -1' } },
        h(
          'header',
          { class: 'card-header' },
          h('div', {}, h('span', { class: 'card-kicker' }, 'Últimos 7 días'), h('h3', { class: 'card-title' }, 'Actividad Semanal del Servidor'))
        ),
        h(
          'div',
          { style: { display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, dias.length)}, minmax(0, 1fr))`, gap: '10px', alignItems: 'end', height: '140px', paddingTop: '12px' } },
          dias.map((d) => {
            const pct = Math.max(10, Math.round(((d.minados || 0) / maxMin) * 100));
            return h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' } },
              h('span', { style: { fontSize: '0.72rem', color: 'var(--text-muted)' } }, fmtCompact(d.minados)),
              h('div', {
                style: {
                  width: '100%',
                  maxWidth: '38px',
                  height: `${pct}%`,
                  borderRadius: '6px 6px 2px 2px',
                  background: 'linear-gradient(180deg, var(--player-accent), var(--player-accent-2))',
                  opacity: '0.9'
                }
              }),
              h('span', { style: { fontSize: '0.76rem', fontWeight: '700' } }, d.dia)
            );
          })
        )
      )
    );
  }

  if (subTab === 'Inventario') {
    const ownedCosmetics = (state?.tienda || []).filter((t) => t.comprado);
    return h(
      'div',
      { class: 'player-details-grid' },
      h('div', { style: { gridColumn: '1 / -1' } }, renderEquipmentCard(player)),
      h(
        'article',
        { class: 'card', style: { gridColumn: '1 / -1' } },
        h(
          'header',
          { class: 'card-header' },
          h('div', {}, h('span', { class: 'card-kicker' }, 'Colección'), h('h3', { class: 'card-title' }, 'Cosméticos y Reliquias Adquiridas')),
          h('span', { class: 'badge badge--emerald' }, `${ownedCosmetics.length} en inventario`)
        ),
        ownedCosmetics.length === 0
          ? h('p', { style: { color: 'var(--text-muted)' } }, 'No hay cosméticos adquiridos todavía.')
          : h(
              'div',
              { class: 'equipment-grid' },
              ownedCosmetics.map((c) =>
                h(
                  'div',
                  { class: 'equip-slot' },
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                    h('span', { class: RARITY_BADGE[c.rareza] || 'badge' }, c.rareza),
                    c.equipado ? h('span', { class: 'badge badge--emerald' }, 'Equipado') : null
                  ),
                  h('strong', { style: { fontSize: '0.88rem' } }, c.nombre),
                  h('span', { style: { fontSize: '0.76rem', color: 'var(--text-muted)' } }, c.categoria)
                )
              )
            )
      )
    );
  }

  if (subTab === 'Logros') {
    const catalogo = Array.isArray(state?.logros?.catalogo) ? state.logros.catalogo : [];
    const unlockedIds = new Set(player.logrosDesbloqueados || []);
    return h(
      'article',
      { class: 'card' },
      h(
        'header',
        { class: 'card-header' },
        h('div', {}, h('span', { class: 'card-kicker' }, 'Catálogo Completo'), h('h3', { class: 'card-title' }, `Logros de ${player.nombre}`)),
        h('span', { class: 'badge badge--purple' }, `${unlockedIds.size} / ${catalogo.length} desbloqueados`)
      ),
      h(
        'div',
        { class: 'player-details-grid' },
        catalogo.map((ach) => {
          const isUnlocked = unlockedIds.has(ach.id);
          return h(
            'div',
            {
              class: 'ach-row',
              style: {
                opacity: isUnlocked ? '1' : '0.48',
                borderColor: isUnlocked ? 'var(--player-accent)' : 'var(--border-subtle)'
              }
            },
            h('span', { style: { color: isUnlocked ? 'var(--player-accent)' : 'var(--text-muted)', flexShrink: '0' } }, icono(ach.icono || 'corona')),
            h(
              'div',
              { style: { flex: '1', minWidth: '0' } },
              h('strong', { style: { display: 'block', fontSize: '0.88rem' } }, ach.nombre),
              h('span', { style: { fontSize: '0.78rem', color: 'var(--text-muted)' } }, ach.descripcion)
            ),
            h('span', { class: isUnlocked ? RARITY_BADGE[ach.rareza] || 'badge' : 'badge' }, isUnlocked ? `+${ach.puntos}` : 'Bloqueado')
          );
        })
      )
    );
  }

  // Construcciones
  const builds = Array.isArray(player.construcciones) ? player.construcciones : [];
  return h(
    'div',
    { class: 'player-details-grid' },
    builds.map((b) =>
      h(
        'article',
        { class: 'card last-build-card' },
        h(
          'header',
          { class: 'card-header' },
          h('div', {}, h('span', { class: 'card-kicker' }, b.dimension), h('h3', { class: 'card-title' }, b.nombre)),
          h('span', { class: 'badge badge--emerald' }, b.estado)
        ),
        h('div', { style: { borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-subtle)' } }, arteDimension(b.dimension)),
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-muted)' } },
          h('span', {}, `Coordenadas: X ${b.x} · Y ${b.y} · Z ${b.z}`),
          h('span', { style: { color: 'var(--player-accent)', fontWeight: '700' } }, player.nombre)
        )
      )
    )
  );
}

/**
 * Page 02 — Jugadores / Perfiles Detallados
 * @param {Object} state
 * @param {string} [selectedId]
 * @returns {HTMLElement}
 */
export function renderPlayers(state, selectedId) {
  const players = getOfficialPlayers(state);
  const initialId = selectedId || uiState.selectedPlayerId || state?.activePlayerId || 'Pacman26';
  uiState.selectedPlayerId = findPlayer(state, initialId)?.id || 'Pacman26';

  const root = h('section', {
    class: 'players-page',
    'data-player': playerThemeKey(uiState.selectedPlayerId),
    style: { display: 'flex', flexDirection: 'column', gap: '20px' }
  });

  const renderView = () => {
    clear(root);
    const player = findPlayer(state, uiState.selectedPlayerId);
    if (!player) return;

    root.setAttribute('data-player', playerThemeKey(player.id));
    const xpPct = Math.min(100, Math.max(0, Math.round(((player.xp || 0) / Math.max(1, player.xpMax || 1)) * 100)));
    const rankNum = getGeneralRank(state, player.id);

    // 1. Selector / Tabs de los 3 jugadores oficiales
    const playerTabs = h(
      'div',
      { class: 'player-tabs', role: 'tablist', 'aria-label': 'Jugadores oficiales' },
      players.map((p) => {
        const isActive = p.id === player.id;
        return h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': isActive ? 'true' : 'false',
            'data-player': playerThemeKey(p.id),
            class: `player-tab ${isActive ? 'active' : ''}`.trim(),
            onClick: () => {
              uiState.selectedPlayerId = p.id;
              renderView();
            }
          },
          h('div', { style: { width: '44px', height: '44px', flexShrink: '0' } }, avatarCabeza(p.id)),
          h(
            'div',
            { style: { flex: '1', minWidth: '0' } },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
              h('strong', { style: { fontSize: '0.98rem', color: 'var(--text-primary)' } }, p.nombre),
              h('span', { class: 'badge', style: { borderColor: 'var(--player-accent)', color: 'var(--player-accent)' } }, `Nv. ${p.nivel}`)
            ),
            h('span', { style: { display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' } }, p.rol),
            h(
              'span',
              {
                style: {
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.72rem',
                  color: p.enLinea ? 'var(--emerald)' : 'var(--text-muted)',
                  marginTop: '4px'
                }
              },
              h('span', {
                style: {
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: p.enLinea ? 'var(--emerald)' : 'var(--text-muted)'
                }
              }),
              p.enLinea ? 'En línea' : p.ultimaConexion
            )
          )
        );
      })
    );

    // 2. Barra de XP animada
    const xpFill = h('div', {
      class: 'progress-fill',
      style: { width: '0%' }
    });
    window.requestAnimationFrame(() => {
      xpFill.style.width = `${xpPct}%`;
    });

    // 3. Sub-tabs del perfil
    const subTabsBar = h(
      'div',
      { class: 'tabs', role: 'tablist', 'aria-label': 'Secciones del perfil' },
      PLAYER_SUBTABS.map((tabName) => {
        const active = uiState.playerSubTab === tabName;
        return h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': active ? 'true' : 'false',
            class: `tab-btn ${active ? 'active' : ''}`.trim(),
            onClick: () => {
              uiState.playerSubTab = tabName;
              renderView();
            }
          },
          tabName
        );
      })
    );

    // 4. Tarjeta Hero del jugador
    const heroCard = h(
      'article',
      { class: 'player-hero-card' },
      h(
        'div',
        { class: 'player-avatar-stage' },
        createCharacterRig(player.id, { online: player.enLinea, selected: true }),
        h(
          'div',
          { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' } },
          h('span', { class: 'badge badge--gold' }, `#${rankNum} General`)
        )
      ),
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px', minWidth: '0' } },
        h(
          'div',
          {},
          h(
            'div',
            { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' } },
            h(
              'div',
              {},
              h('span', { class: 'card-kicker', style: { color: 'var(--player-accent)' } }, player.rol),
              h('h2', { style: { margin: '2px 0 0', fontSize: '1.75rem', fontWeight: '900', letterSpacing: '0.02em' } }, player.nombre)
            ),
            h(
              'div',
              { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
              h('span', { class: 'badge badge--gold' }, `${fmtNum(player.puntos)} pts`),
              h('span', { class: 'badge badge--cyan' }, `${fmtNum(player.monedas)} monedas`)
            )
          ),
          h('p', { style: { margin: '10px 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: '1.5' } }, player.bio)
        ),
        // Nivel y barra de XP animada
        h(
          'div',
          {
            style: {
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(8, 11, 22, 0.58)',
              border: '1px solid var(--border-subtle)'
            }
          },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '0.84rem' } },
            h('strong', { style: { color: 'var(--player-accent)' } }, `Nivel ${player.nivel}`),
            h('span', { style: { color: 'var(--text-muted)' } }, `${fmtNum(player.xp)} / ${fmtNum(player.xpMax)} XP (${xpPct}%)`)
          ),
          h('div', { class: 'progress-bar' }, xpFill)
        ),
        subTabsBar
      )
    );

function renderTpCard(state, viewedPlayer) {
  const activePlayer = getActivePlayer();
  const others = (state.jugadores || []).filter((j) => j.id !== activePlayer.id);
  const ordenados = [
    ...others.filter((j) => j.id === viewedPlayer.id),
    ...others.filter((j) => j.id !== viewedPlayer.id)
  ];
  const historial = Array.isArray(state.tpHistorial) ? state.tpHistorial : [];
  const ultimo = historial[0];
  const puedePagar = activePlayer.puntos >= TP_COST_PTS;

  return h(
    'article',
    { class: 'card tp-request-card', 'aria-label': 'Solicitar Teletransporte' },
    h(
      'header',
      { class: 'card-header' },
      h(
        'div',
        {},
        h('span', { class: 'card-kicker' }, 'Teletransporte del Reino'),
        h('h3', { class: 'card-title' }, 'Pedir TP (/tpa)')
      ),
      h(
        'div',
        { class: 'tp-header-meta' },
        h('span', { class: 'badge badge--gold' }, `Tu saldo: ${fmtNum(activePlayer.puntos)} pts`),
        h('span', { class: 'badge badge--cyan' }, `Costo: ${TP_COST_PTS} pts`),
        ACCIONES_ACTIVAS ? null : h('span', { class: 'badge badge--gold' }, TEXTO_PROXIMAMENTE)
      )
    ),
    h(
      'p',
      { style: { margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-secondary)' } },
      `Solicita teletransporte como ${activePlayer.nombre}. Cada solicitud descuenta ${TP_COST_PTS} pts de tu puntuación.`
    ),
    h(
      'div',
      { class: 'tp-targets-row' },
      ordenados.map((target) => {
        const isViewed = target.id === viewedPlayer.id;
        return h(
          'button',
          {
            type: 'button',
            class: `btn ${isViewed ? 'btn-primary' : 'btn-ghost'} tp-target-btn`,
            disabled: !ACCIONES_ACTIVAS || !puedePagar,
            onClick: () => {
              const res = solicitarTp(target.id, TP_COST_PTS);
              if (res.ok) {
                toast(`TP pedido a ${target.nombre} (-${TP_COST_PTS} pts). Comando: /tpa ${target.id}`, 'success');
              } else {
                toast(res.reason || 'No se pudo solicitar el TP.', 'warning');
              }
            }
          },
          h('span', { class: 'avatar-xs' }, avatarCabeza(target.id)),
          h('span', null, `Pedir TP a ${target.nombre} (-${TP_COST_PTS} pts)`)
        );
      })
    ),
    ultimo
      ? h(
          'div',
          { class: 'tp-cmd-box' },
          h('span', { style: { fontSize: '0.78rem', color: 'var(--text-muted)' } }, 'Último comando generado:'),
          h('code', { class: 'tp-cmd-code' }, ultimo.comando),
          h('span', { class: 'badge badge--emerald' }, `-${ultimo.costo} pts (${ultimo.de} → ${ultimo.a})`)
        )
      : null,
    historial.length
      ? h(
          'ul',
          { class: 'tp-history-list' },
          historial.slice(0, 3).map((item) =>
            h(
              'li',
              null,
              icono('brujula'),
              h('span', null, `${item.de} pidió TP a ${item.a}`),
              h('strong', { style: { color: 'var(--gold)', marginLeft: 'auto' } }, `-${item.costo} pts`)
            )
          )
        )
      : null
  );
}

    root.appendChild(playerTabs);
    root.appendChild(heroCard);
    root.appendChild(renderTpCard(state, player));
    root.appendChild(renderSubTabContent(state, player, uiState.playerSubTab));
  };

  renderView();
  return root;
}

/* ============================================================================
   PAGE 03 — RANKINGS / COMPETENCIAS
   ============================================================================ */

function getPositionDelta(catId, playerId, currentRank) {
  const prevMap = RANKING_PREV_POS[catId] || {};
  const prevRank = prevMap[playerId] || currentRank;
  const diff = prevRank - currentRank;
  if (diff > 0) return { label: `+${diff}`, cls: 'badge badge--emerald' };
  if (diff < 0) return { label: String(diff), cls: 'badge badge--magenta' };
  return { label: '=', cls: 'badge' };
}

function renderPodium(state, rows, catId) {
  const top3 = rows.slice(0, 3);
  return h(
    'section',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, `Categoría ${catId}`), h('h3', { class: 'card-title' }, 'Podio de Campeones')),
      h('span', { class: 'badge badge--gold' }, 'Top 3 Oficial')
    ),
    h(
      'div',
      { class: 'podium-pedestals' },
      top3.map((row, idx) => {
        const rank = idx + 1;
        const player = findPlayer(state, row.playerId);
        if (!player) return null;
        const rankBadgeClass =
          rank === 1 ? 'badge badge--gold' : rank === 2 ? 'badge badge--cyan' : 'badge badge--purple';

        return h(
          'article',
          {
            class: `pedestal-card podium-slot podium-${rank}`,
            'data-player': playerThemeKey(player.id)
          },
          rank === 1
            ? h('div', { style: { color: '#FFBF35', display: 'flex', alignItems: 'center', gap: '4px' } }, icono('corona'), h('strong', { style: { fontSize: '0.78rem' } }, 'LÍDER'))
            : h('span', { class: rankBadgeClass }, `#${rank}`),
          h('div', { style: { width: rank === 1 ? '64px' : '52px', height: rank === 1 ? '64px' : '52px' } }, avatarCabeza(player.id)),
          h('strong', { style: { fontSize: '1.02rem', color: 'var(--text-primary)' } }, player.nombre),
          h('span', { style: { fontSize: '0.76rem', color: 'var(--text-muted)' } }, player.rol),
          h('strong', { style: { fontSize: '1.1rem', color: 'var(--player-accent)' } }, row.etiqueta),
          h('span', { class: 'badge badge--emerald' }, row.delta)
        );
      })
    )
  );
}

function renderRankingsTable(state, rows, catId) {
  const maxVal = Math.max(1, ...rows.map((r) => r.valor || 0));

  return h(
    'section',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Clasificación Dinámica'), h('h3', { class: 'card-title' }, `Tabla de ${catId}`)),
      h('span', { class: 'badge badge--cyan' }, `${rows.length} jugadores`)
    ),
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'rankings-table' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', {}, 'Pos'),
            h('th', {}, 'Cambio'),
            h('th', {}, 'Jugador'),
            h('th', {}, 'Métrica'),
            h('th', {}, 'Progreso'),
            h('th', {}, 'Variación')
          )
        ),
        h(
          'tbody',
          {},
          rows.map((row, idx) => {
            const rank = idx + 1;
            const player = findPlayer(state, row.playerId);
            if (!player) return null;
            const deltaPos = getPositionDelta(catId, player.id, rank);
            const pct = Math.max(8, Math.round(((row.valor || 0) / maxVal) * 100));

            return h(
              'tr',
              { 'data-player': playerThemeKey(player.id) },
              h('td', {}, h('strong', { style: { color: rank === 1 ? '#FFBF35' : 'var(--text-primary)' } }, `#${rank}`)),
              h('td', {}, h('span', { class: deltaPos.cls }, deltaPos.label)),
              h(
                'td',
                {},
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
                  h('div', { style: { width: '30px', height: '30px', flexShrink: '0' } }, avatarCabeza(player.id)),
                  h(
                    'div',
                    {},
                    h('strong', { style: { display: 'block', fontSize: '0.9rem' } }, player.nombre),
                    h('span', { style: { fontSize: '0.74rem', color: 'var(--text-muted)' } }, `Nv. ${player.nivel} · ${player.rol}`)
                  )
                )
              ),
              h('td', {}, h('strong', { style: { color: 'var(--player-accent)' } }, row.etiqueta)),
              h(
                'td',
                { style: { minWidth: '140px' } },
                h('div', { class: 'progress-bar' }, h('div', { class: 'progress-fill', style: { width: `${pct}%` } }))
              ),
              h('td', {}, h('span', { class: 'badge badge--emerald' }, row.delta))
            );
          })
        )
      )
    )
  );
}

function renderHeadToHead(state, onSelectionChange) {
  const players = getOfficialPlayers(state);
  const leftPlayer = findPlayer(state, uiState.h2hLeft);
  const rightPlayer = findPlayer(state, uiState.h2hRight);
  if (!leftPlayer || !rightPlayer) return null;

  const metrics = [
    { label: 'Puntos Totales', a: leftPlayer.puntos || 0, b: rightPlayer.puntos || 0, fmt: fmtNum },
    { label: 'Bloques Minados', a: leftPlayer.stats?.bloquesMinados || 0, b: rightPlayer.stats?.bloquesMinados || 0, fmt: fmtCompact },
    { label: 'Bloques Colocados', a: leftPlayer.stats?.bloquesColocados || 0, b: rightPlayer.stats?.bloquesColocados || 0, fmt: fmtCompact },
    { label: 'Diamantes', a: leftPlayer.stats?.diamantes || 0, b: rightPlayer.stats?.diamantes || 0, fmt: fmtNum },
    { label: 'Distancia (km)', a: leftPlayer.stats?.distanciaKm || 0, b: rightPlayer.stats?.distanciaKm || 0, fmt: fmtNum },
    { label: 'Combates PvP', a: leftPlayer.stats?.combatesPvP || 0, b: rightPlayer.stats?.combatesPvP || 0, fmt: fmtNum }
  ];

  let scoreA = 0;
  let scoreB = 0;
  for (const m of metrics) {
    if (m.a > m.b) scoreA += 1;
    else if (m.b > m.a) scoreB += 1;
  }

  const makeSelect = (currentId, side) =>
    h(
      'select',
      {
        'aria-label': `Seleccionar jugador ${side}`,
        style: {
          padding: '8px 12px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-midnight)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)',
          fontWeight: '700',
          cursor: 'pointer'
        },
        onChange: (e) => {
          if (side === 'izquierdo') uiState.h2hLeft = e.target.value;
          else uiState.h2hRight = e.target.value;
          onSelectionChange();
        }
      },
      players.map((p) =>
        h('option', { value: p.id, selected: p.id === currentId }, p.nombre)
      )
    );

  const renderCorner = (player, side, score) =>
    h(
      'div',
      {
        'data-player': playerThemeKey(player.id),
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          padding: '14px',
          borderRadius: 'var(--radius-lg)',
          background: 'rgba(8, 11, 22, 0.58)',
          border: '1px solid var(--player-accent)'
        }
      },
      makeSelect(player.id, side),
      h('div', { style: { width: '56px', height: '56px' } }, avatarCabeza(player.id)),
      h('strong', { style: { fontSize: '1.05rem' } }, player.nombre),
      h('span', { class: 'badge', style: { borderColor: 'var(--player-accent)', color: 'var(--player-accent)' } }, `${score} victorias`)
    );

  return h(
    'section',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Duelo Directo'), h('h3', { class: 'card-title' }, 'Comparador Head-to-Head')),
      h('span', { class: 'badge badge--purple' }, `${leftPlayer.nombre} ${scoreA} - ${scoreB} ${rightPlayer.nombre}`)
    ),
    h(
      'div',
      { class: 'h2h-comparator' },
      renderCorner(leftPlayer, 'izquierdo', scoreA),
      h(
        'div',
        { style: { textAlign: 'center', padding: '0 8px' } },
        h('span', { style: { fontSize: '1.35rem', fontWeight: '900', color: 'var(--gold)', letterSpacing: '0.08em' } }, 'VS')
      ),
      renderCorner(rightPlayer, 'derecho', scoreB)
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' } },
      metrics.map((m) => {
        const total = Math.max(1, m.a + m.b);
        const pctA = Math.round((m.a / total) * 100);
        const pctB = 100 - pctA;
        return h(
          'div',
          {
            style: {
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(8, 11, 22, 0.45)',
              border: '1px solid var(--border-subtle)'
            }
          },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '6px' } },
            h('strong', { style: { color: m.a >= m.b ? leftPlayer.colores.primary : 'var(--text-secondary)' } }, m.fmt(m.a)),
            h('span', { style: { color: 'var(--text-muted)', fontWeight: '600' } }, m.label),
            h('strong', { style: { color: m.b >= m.a ? rightPlayer.colores.primary : 'var(--text-secondary)' } }, m.fmt(m.b))
          ),
          h(
            'div',
            { style: { display: 'flex', height: '8px', borderRadius: '999px', overflow: 'hidden', gap: '2px', background: 'rgba(255,255,255,0.06)' } },
            h('div', { style: { width: `${pctA}%`, background: leftPlayer.colores.primary } }),
            h('div', { style: { width: `${pctB}%`, background: rightPlayer.colores.primary } })
          )
        );
      })
    )
  );
}

function renderHistoricalChart(state) {
  const days = Array.isArray(state?.actividad7Dias) ? state.actividad7Dias : [];
  const players = getOfficialPlayers(state);
  const w = 720;
  const hChart = 220;
  const padL = 46;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = hChart - padT - padB;

  // Series históricas por jugador derivadas de actividad7Dias y su peso relativo
  const weights = {
    Pacman26: 1.0,
    vancorbus: 0.72,
    elriddd: 0.58
  };

  const series = players.map((p) => {
    const wt = weights[p.id] || 0.7;
    const pts = days.map((d, idx) => {
      const wave = idx % 2 === 0 ? 1.04 : 0.96;
      return Math.round((d.minados || 0) * wt * wave);
    });
    return { player: p, pts };
  });

  const maxY = Math.max(1000, ...series.flatMap((s) => s.pts));
  const svg = createSvg('svg', {
    viewBox: `0 0 ${w} ${hChart}`,
    role: 'img',
    'aria-label': 'Gráfica de rendimiento histórico de los últimos 7 días',
    style: 'width: 100%; height: auto; display: block;'
  });

  // Cuadrícula horizontal
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    const val = Math.round(maxY * (1 - i / 4));
    svg.appendChild(createSvg('line', { x1: padL, y1: y, x2: w - padR, y2: y, stroke: 'rgba(255,255,255,0.08)', 'stroke-width': '1' }));
    svg.appendChild(
      createSvg(
        'text',
        { x: padL - 8, y: y + 4, fill: '#94A3B8', 'font-size': '10', 'text-anchor': 'end', 'font-family': 'system-ui, sans-serif' },
        fmtCompact(val)
      )
    );
  }

  // Etiquetas eje X
  days.forEach((d, idx) => {
    const x = padL + (days.length > 1 ? (plotW * idx) / (days.length - 1) : plotW / 2);
    svg.appendChild(
      createSvg(
        'text',
        { x, y: hChart - 10, fill: '#CBD5E1', 'font-size': '11', 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' },
        d.dia
      )
    );
  });

  // Líneas y puntos por jugador
  for (const sItem of series) {
    const color = sItem.player.colores.primary;
    const coords = sItem.pts.map((val, idx) => {
      const x = padL + (days.length > 1 ? (plotW * idx) / (days.length - 1) : plotW / 2);
      const y = padT + plotH - (val / maxY) * plotH;
      return [x, y, val];
    });

    const pointsAttr = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    svg.appendChild(
      createSvg('polyline', {
        points: pointsAttr,
        fill: 'none',
        stroke: color,
        'stroke-width': '2.8',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );

    for (const [cx, cy, val] of coords) {
      const dot = createSvg('circle', {
        cx: cx.toFixed(1),
        cy: cy.toFixed(1),
        r: '4',
        fill: color,
        stroke: '#080B16',
        'stroke-width': '1.5',
        style: 'cursor: pointer;'
      });
      dot.addEventListener('click', () => {
        toast(`${sItem.player.nombre}: ${fmtNum(val)} pts de rendimiento`, 'info');
      });
      svg.appendChild(dot);
    }
  }

  return h(
    'section',
    { class: 'card' },
    h(
      'header',
      { class: 'card-header' },
      h('div', {}, h('span', { class: 'card-kicker' }, 'Tendencia 7 Días'), h('h3', { class: 'card-title' }, 'Rendimiento Histórico')),
      h(
        'div',
        { style: { display: 'flex', gap: '12px', flexWrap: 'wrap' } },
        players.map((p) =>
          h(
            'span',
            { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: '700' } },
            h('span', { style: { width: '10px', height: '10px', borderRadius: '50%', background: p.colores.primary } }),
            p.nombre
          )
        )
      )
    ),
    svg
  );
}

/**
 * Page 03 — Rankings / Competencias
 * @param {Object} state
 * @param {string} [catId]
 * @returns {HTMLElement}
 */
export function renderRankings(state, catId) {
  const initialCat = RANKING_CATEGORIES.includes(catId) ? catId : uiState.rankingCategory;
  uiState.rankingCategory = initialCat;

  const root = h('section', { class: 'rankings-layout' });

  const renderView = () => {
    clear(root);
    const activeCat = uiState.rankingCategory;
    const rows = state?.rankingsPorCategoria?.[activeCat] || [];

    const filtersBar = h(
      'div',
      { class: 'filter-pills', role: 'tablist', 'aria-label': 'Categorías de ranking' },
      RANKING_CATEGORIES.map((cat) => {
        const isActive = cat === activeCat;
        return h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': isActive ? 'true' : 'false',
            class: `filter-pill ${isActive ? 'active' : ''}`.trim(),
            style: { display: 'inline-flex', alignItems: 'center', gap: '6px' },
            onClick: () => {
              uiState.rankingCategory = cat;
              renderView();
            }
          },
          icono(CATEGORY_ICONS[cat] || 'corona'),
          cat
        );
      })
    );

    root.appendChild(filtersBar);
    root.appendChild(renderPodium(state, rows, activeCat));
    root.appendChild(renderRankingsTable(state, rows, activeCat));
    root.appendChild(renderHeadToHead(state, renderView));
    root.appendChild(renderHistoricalChart(state));
  };

  renderView();
  return root;
}
