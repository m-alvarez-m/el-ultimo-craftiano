/**
 * js/page-missions-events.js
 * Page 05 — Misiones y Logros (renderMissions)
 * Page 07 — Eventos, Expediciones y Desafíos (renderEvents)
 * Cero innerHTML: todo el DOM y SVG se construye con helpers seguros.
 */

import { h, fmtNum, toast } from './dom.js';
import { ACCIONES_ACTIVAS } from './config.js';
import { getActivePlayer, reclamarMision, apuntarseEvento } from './store.js';
import { icono, avatarCabeza, arteDragonEnd } from './artwork.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const MISSION_TABS = [
  'Todas',
  'Diarias',
  'Semanales',
  'Épicas',
  'Secretas',
  'Minería',
  'Construcción',
  'Exploración',
  'Combate',
  'Logros'
];

let activeMissionTab = 'Todas';

function difficultyBadgeClass(dificultad) {
  switch (dificultad) {
    case 'Épica':
    case 'Extrema':
      return 'badge--magenta';
    case 'Difícil':
      return 'badge--gold';
    case 'Secreta':
      return 'badge--purple';
    case 'Creativo':
      return 'badge--emerald';
    default:
      return 'badge--cyan';
  }
}

function rarityBadgeClass(rareza) {
  switch (rareza) {
    case 'Legendario':
    case 'Mítico':
      return 'badge--gold';
    case 'Épico':
      return 'badge--magenta';
    case 'Raro':
      return 'badge--cyan';
    default:
      return 'badge--emerald';
  }
}

function buildProgressRing(percent = 72) {
  const safePct = Math.max(0, Math.min(100, Number(percent) || 0));
  const size = 128;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safePct / 100);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Progreso general ${safePct}%`);

  const defs = document.createElementNS(SVG_NS, 'defs');
  const grad = document.createElementNS(SVG_NS, 'linearGradient');
  grad.setAttribute('id', 'craftian-ring-grad');
  grad.setAttribute('x1', '0%');
  grad.setAttribute('y1', '0%');
  grad.setAttribute('x2', '100%');
  grad.setAttribute('y2', '100%');

  const stop1 = document.createElementNS(SVG_NS, 'stop');
  stop1.setAttribute('offset', '0%');
  stop1.setAttribute('stop-color', '#00D9FF');

  const stop2 = document.createElementNS(SVG_NS, 'stop');
  stop2.setAttribute('offset', '100%');
  stop2.setAttribute('stop-color', '#36E879');

  grad.appendChild(stop1);
  grad.appendChild(stop2);
  defs.appendChild(grad);
  svg.appendChild(defs);

  const track = document.createElementNS(SVG_NS, 'circle');
  track.setAttribute('cx', String(size / 2));
  track.setAttribute('cy', String(size / 2));
  track.setAttribute('r', String(radius));
  track.setAttribute('fill', 'none');
  track.setAttribute('stroke', 'rgba(255, 255, 255, 0.08)');
  track.setAttribute('stroke-width', String(stroke));
  svg.appendChild(track);

  const arc = document.createElementNS(SVG_NS, 'circle');
  arc.setAttribute('cx', String(size / 2));
  arc.setAttribute('cy', String(size / 2));
  arc.setAttribute('r', String(radius));
  arc.setAttribute('fill', 'none');
  arc.setAttribute('stroke', 'url(#craftian-ring-grad)');
  arc.setAttribute('stroke-width', String(stroke));
  arc.setAttribute('stroke-linecap', 'round');
  arc.setAttribute('stroke-dasharray', String(circumference));
  arc.setAttribute('stroke-dashoffset', String(offset));
  svg.appendChild(arc);

  return h(
    'div',
    { class: 'progress-ring' },
    svg,
    h(
      'div',
      { class: 'progress-ring-label' },
      h('strong', { style: { fontSize: '1.5rem', color: 'var(--text-primary)', lineHeight: '1.1' } }, `${safePct}%`),
      h('span', { style: { fontSize: '0.72rem', color: 'var(--text-secondary)' } }, 'Completado')
    )
  );
}

function renderMissionCard(mision) {
  const pct = mision.meta > 0
    ? Math.min(100, Math.round((mision.progreso / mision.meta) * 100))
    : 0;

  let statusLabel = 'En progreso';
  let statusClass = 'badge--cyan';
  if (mision.reclamada) {
    statusLabel = 'Reclamada';
    statusClass = 'badge--emerald';
  } else if (mision.completada) {
    statusLabel = 'Lista para reclamar';
    statusClass = 'badge--gold';
  }

  let actionBtn;
  if (mision.reclamada) {
    actionBtn = h(
      'button',
      { type: 'button', class: 'btn btn-ghost btn-sm', disabled: true },
      'Recompensa reclamada'
    );
  } else if (mision.completada) {
    actionBtn = h(
      'button',
      {
        type: 'button',
        class: 'btn btn-emerald btn-sm',
        disabled: !ACCIONES_ACTIVAS,
        onClick: () => {
          const res = reclamarMision(mision.id);
          if (res.ok) {
            toast(
              `Recompensa reclamada: +${fmtNum(mision.xp)} XP y +${fmtNum(mision.recompensaPuntos)} pts (${res.player.nombre})`,
              'success'
            );
          } else {
            toast(res.reason || 'No se pudo reclamar la misión.', 'error');
          }
        }
      },
      'Reclamar recompensa'
    );
  } else {
    actionBtn = h(
      'button',
      { type: 'button', class: 'btn btn-secondary btn-sm', disabled: true },
      `En progreso (${pct}%)`
    );
  }

  return h(
    'article',
    { class: `mission-card${mision.reclamada ? ' is-claimed' : ''}` },
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
      h(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          h('span', { class: 'badge' }, mision.categoria),
          h('span', { class: `badge ${difficultyBadgeClass(mision.dificultad)}` }, mision.dificultad)
        ),
        h('span', { class: `badge ${statusClass}` }, statusLabel)
      ),
      h(
        'div',
        {},
        h('h3', { class: 'card-title', style: { marginBottom: '4px' } }, mision.titulo),
        h('p', { style: { margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: '1.45' } }, mision.descripcion)
      )
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' } },
          h('span', {}, `Progreso: ${fmtNum(mision.progreso)} / ${fmtNum(mision.meta)}`),
          h('strong', { style: { color: 'var(--text-primary)' } }, `${pct}%`)
        ),
        h(
          'div',
          { class: 'progress-bar', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' },
          h('div', { class: 'progress-fill', style: { width: `${pct}%` } })
        )
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            paddingTop: '6px',
            borderTop: '1px solid var(--border-subtle)'
          }
        },
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' } },
          h('span', { class: 'badge badge--cyan' }, `+${fmtNum(mision.xp)} XP`),
          h('span', { class: 'badge badge--gold' }, `+${fmtNum(mision.recompensaPuntos)} pts`),
          mision.asignadoA
            ? h(
                'span',
                { class: 'pill', title: `Asignada a ${mision.asignadoA}` },
                avatarCabeza(mision.asignadoA, 'avatar-xs'),
                mision.asignadoA
              )
            : null
        ),
        actionBtn
      )
    )
  );
}

function renderAchievementCard(logro) {
  const unlockedList = Array.isArray(logro.desbloqueadoPor) ? logro.desbloqueadoPor : [];
  return h(
    'article',
    { class: 'mission-card' },
    h(
      'div',
      { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' } },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
        h(
          'div',
          {
            style: {
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              display: 'grid',
              placeItems: 'center',
              background: 'rgba(129, 43, 255, 0.16)',
              border: '1px solid rgba(129, 43, 255, 0.36)',
              flexShrink: '0'
            }
          },
          icono(logro.icono || 'corona')
        ),
        h(
          'div',
          {},
          h('h3', { class: 'card-title', style: { marginBottom: '2px' } }, logro.nombre),
          h('span', { style: { fontSize: '0.78rem', color: 'var(--text-secondary)' } }, logro.categoria)
        )
      ),
      h('span', { class: `badge ${rarityBadgeClass(logro.rareza)}` }, logro.rareza)
    ),
    h('p', { style: { margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: '1.45' } }, logro.descripcion),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          paddingTop: '8px',
          borderTop: '1px solid var(--border-subtle)'
        }
      },
      h('span', { class: 'badge badge--gold' }, `+${fmtNum(logro.puntos)} pts`),
      h(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
        unlockedList.map((pid) =>
          h(
            'span',
            { class: 'pill' },
            avatarCabeza(pid, 'avatar-xs'),
            pid
          )
        )
      )
    )
  );
}

/**
 * Page 05 — Misiones y Logros
 * @param {Object} state
 * @returns {HTMLElement}
 */
export function renderMissions(state) {
  const misiones = Array.isArray(state?.misiones) ? state.misiones : [];
  const jugadores = Array.isArray(state?.jugadores) ? state.jugadores : [];
  const catalogoLogros = Array.isArray(state?.logros?.catalogo) ? state.logros.catalogo : [];
  const recientes = Array.isArray(state?.logros?.recientes) ? state.logros.recientes : [];
  const activePlayer = getActivePlayer();

  const completadasCount = misiones.filter((m) => m.completada).length;
  const reclamadasCount = misiones.filter((m) => m.reclamada).length;

  const gridEl = h('div', { class: 'missions-grid' });

  const fillGrid = (tab) => {
    gridEl.replaceChildren();
    if (tab === 'Logros') {
      if (catalogoLogros.length === 0) {
        gridEl.appendChild(h('p', { class: 'card-glass' }, 'No hay logros registrados todavía.'));
        return;
      }
      for (const logro of catalogoLogros) {
        gridEl.appendChild(renderAchievementCard(logro));
      }
      return;
    }

    const filtered = tab === 'Todas'
      ? misiones
      : misiones.filter((m) => m.categoria === tab);

    if (filtered.length === 0) {
      gridEl.appendChild(
        h(
          'div',
          { class: 'card-glass', style: { gridColumn: '1 / -1' } },
          h('p', { style: { margin: 0, color: 'var(--text-secondary)' } }, `No hay misiones activas en la categoría "${tab}".`)
        )
      );
      return;
    }

    for (const m of filtered) {
      gridEl.appendChild(renderMissionCard(m));
    }
  };

  const tabButtons = MISSION_TABS.map((tab) => {
    const btn = h(
      'button',
      {
        type: 'button',
        class: `tab-btn${activeMissionTab === tab ? ' active' : ''}`,
        role: 'tab',
        'aria-selected': activeMissionTab === tab ? 'true' : 'false',
        onClick: () => {
          activeMissionTab = tab;
          for (const b of tabButtons) {
            const isSel = b.textContent === tab;
            b.classList.toggle('active', isSel);
            b.setAttribute('aria-selected', isSel ? 'true' : 'false');
          }
          fillGrid(tab);
        }
      },
      tab
    );
    return btn;
  });

  fillGrid(activeMissionTab);

  // Panel derecho: Logro Destacado, anillo 72% y medallas/hitos de jugadores
  const featuredCard = h(
    'div',
    {
      class: 'card-glass',
      style: {
        borderColor: 'rgba(255, 191, 53, 0.4)',
        background: 'linear-gradient(155deg, rgba(255, 191, 53, 0.12), rgba(16, 24, 43, 0.85))'
      }
    },
    h('span', { class: 'card-kicker', style: { color: 'var(--gold)' } }, 'Logro Destacado'),
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: '12px', marginTop: '10px' } },
      h(
        'div',
        {
          style: {
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(0, 217, 255, 0.14)',
            border: '1px solid rgba(0, 217, 255, 0.36)',
            flexShrink: '0'
          }
        },
        icono('diamante')
      ),
      h(
        'div',
        {},
        h('h3', { class: 'card-title' }, 'Cazador de Diamantes'),
        h('span', { class: 'badge badge--gold', style: { marginTop: '4px' } }, 'Épico · +500 pts')
      )
    ),
    h(
      'p',
      { style: { margin: '10px 0', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: '1.45' } },
      'Extrae 500 menas de diamante en pizarra profunda sin encantamiento de Toque de Seda.'
    ),
    h(
      'div',
      { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '6px' } },
      h('span', {}, 'Líder: Pacman26'),
      h('strong', { style: { color: 'var(--cyan)' } }, '421 / 500')
    ),
    h(
      'div',
      { class: 'progress-bar' },
      h('div', { class: 'progress-fill', style: { width: '84%' } })
    )
  );

  const ringCard = h(
    'div',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h3', { class: 'card-title' }, 'Progreso General'),
      h('span', { class: 'badge badge--emerald' }, `${completadasCount}/${misiones.length} listas`)
    ),
    buildProgressRing(72),
    h(
      'p',
      { style: { margin: '12px 0 0', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-secondary)' } },
      `Temporada actual: ${reclamadasCount} recompensas reclamadas · Jugador activo: ${activePlayer.nombre}`
    )
  );

  const milestonesCard = h(
    'div',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h3', { class: 'card-title' }, 'Medallas e Hitos'),
      h('span', { class: 'badge badge--purple' }, `${catalogoLogros.length} logros`)
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
      jugadores.map((j) => {
        const count = Array.isArray(j.logrosDesbloqueados) ? j.logrosDesbloqueados.length : 0;
        return h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '8px 10px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-subtle)'
            }
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
            avatarCabeza(j.id, 'avatar-sm'),
            h(
              'div',
              {},
              h('div', { style: { fontWeight: '700', fontSize: '0.88rem' } }, j.nombre),
              h('div', { style: { fontSize: '0.74rem', color: 'var(--text-secondary)' } }, j.rol)
            )
          ),
          h('span', { class: 'badge badge--cyan' }, `${count} medallas`)
        );
      })
    ),
    recientes.length > 0
      ? h(
          'div',
          { style: { marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '6px' } },
          h('span', { class: 'card-kicker' }, 'Desbloqueos recientes'),
          recientes.map((rec) => {
            const logroObj = catalogoLogros.find((l) => l.id === rec.logroId);
            return h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' } },
              h('span', {}, `${rec.playerId}: ${logroObj ? logroObj.nombre : rec.logroId}`),
              h('span', {}, rec.hace)
            );
          })
        )
      : null
  );

  return h(
    'section',
    { class: 'page-section' },
    h(
      'header',
      { class: 'page-header' },
      h(
        'div',
        {},
        h('h1', { class: 'page-title' }, 'Misiones y Logros'),
        h('p', { class: 'page-subtitle' }, 'Completa desafíos diarios, semanales y épicos para ganar XP, puntos y medallas del reino.')
      ),
      h(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
        h('span', { class: 'badge badge--gold' }, `${fmtNum(activePlayer.puntos)} pts`),
        h('span', { class: 'badge badge--cyan' }, `Nivel ${activePlayer.nivel}`)
      )
    ),
    h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Categorías de misiones y logros' }, tabButtons),
    h(
      'div',
      { class: 'missions-layout' },
      gridEl,
      h('aside', { class: 'featured-ach' }, featuredCard, ringCard, milestonesCard)
    )
  );
}

/* ============================================================================
   PAGE 07: EVENTOS, EXPEDICIONES Y DESAFÍOS
   ============================================================================ */

function renderEventJoinButton(evt, activePlayerId) {
  const isJoined = Array.isArray(evt.inscritos) && evt.inscritos.includes(activePlayerId);
  return h(
    'button',
    {
      type: 'button',
      class: isJoined ? 'btn btn-emerald btn-sm' : 'btn btn-purple btn-sm',
      disabled: !ACCIONES_ACTIVAS,
      onClick: () => {
        const res = apuntarseEvento(evt.id);
        if (res.ok) {
          toast(
            res.joined
              ? `Te has apuntado a "${evt.titulo}". ¡Nos vemos en ${evt.dimension}!`
              : `Has cancelado tu participación en "${evt.titulo}".`,
            res.joined ? 'success' : 'warning'
          );
        } else {
          toast(res.reason || 'No se pudo actualizar la inscripción.', 'error');
        }
      }
    },
    isJoined ? 'Inscrito ✓ (Cancelar)' : 'Participar'
  );
}

function buildWeekCalendar(calendario) {
  const calList = Array.isArray(calendario) ? calendario : [];
  const byDay = new Map(calList.map((item) => [item.dia, item]));

  const weekDays = [
    { dia: 18, nombre: 'Jue' },
    { dia: 19, nombre: 'Vie' },
    { dia: 20, nombre: 'Sáb' },
    { dia: 21, nombre: 'Dom' },
    { dia: 22, nombre: 'Lun' },
    { dia: 23, nombre: 'Mar' },
    { dia: 24, nombre: 'Mié' }
  ];

  const extraEvents = calList.filter((item) => !weekDays.some((w) => w.dia === item.dia));

  const grid = h(
    'div',
    { class: 'events-calendar' },
    weekDays.map((wd) => {
      const evt = byDay.get(wd.dia);
      const hasEvt = Boolean(evt);
      return h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '10px',
            minHeight: '88px',
            borderRadius: '10px',
            background: hasEvt ? 'rgba(129, 43, 255, 0.14)' : 'rgba(255, 255, 255, 0.03)',
            border: hasEvt ? '1px solid rgba(232, 75, 255, 0.38)' : '1px solid var(--border-subtle)'
          }
        },
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem' } },
          h('span', { style: { color: 'var(--text-secondary)', fontWeight: '600' } }, wd.nombre),
          h('strong', { style: { color: hasEvt ? 'var(--cyan)' : 'var(--text-primary)' } }, `${wd.dia} Dic`)
        ),
        hasEvt
          ? h(
              'span',
              {
                class: `badge ${evt.tipo === 'epico' ? 'badge--magenta' : evt.tipo === 'combate' ? 'badge--gold' : 'badge--cyan'}`,
                style: { whiteSpace: 'normal', lineHeight: '1.25', fontSize: '0.7rem' }
              },
              evt.etiqueta
            )
          : h('span', { style: { fontSize: '0.72rem', color: 'var(--text-muted)' } }, 'Libre')
      );
    })
  );

  return h(
    'div',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h3', { class: 'card-title' }, 'Calendario de Eventos'),
      h('span', { class: 'badge badge--cyan' }, 'Semana de Diciembre')
    ),
    grid,
    extraEvents.length > 0
      ? h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' } },
          h('span', { style: { fontSize: '0.78rem', color: 'var(--text-secondary)', alignSelf: 'center' } }, 'Próxima semana:'),
          extraEvents.map((ex) =>
            h('span', { class: 'badge badge--magenta' }, `${ex.dia} Dic · ${ex.etiqueta}`)
          )
        )
      : null
  );
}

/**
 * Page 07 — Eventos, Expediciones y Desafíos
 * @param {Object} state
 * @returns {HTMLElement}
 */
export function renderEvents(state) {
  const proximos = Array.isArray(state?.eventos?.proximos) ? state.eventos.proximos : [];
  const pasados = Array.isArray(state?.eventos?.pasados) ? state.eventos.pasados : [];
  const calendario = Array.isArray(state?.eventos?.calendario) ? state.eventos.calendario : [];
  const activePlayer = getActivePlayer();

  const heroEvt = proximos.find((e) => e.destacado) || proximos[0];
  const otherUpcoming = proximos.filter((e) => !heroEvt || e.id !== heroEvt.id);

  const heroSection = heroEvt
    ? h(
        'section',
        { class: 'event-hero' },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' } },
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' } },
              h('span', { class: 'badge badge--magenta' }, 'Evento Destacado'),
              h('span', { class: 'badge badge--cyan' }, `${heroEvt.fecha} · ${heroEvt.hora}`),
              h('span', { class: `badge ${difficultyBadgeClass(heroEvt.dificultad)}` }, heroEvt.dificultad)
            ),
            h('h2', { class: 'page-title', style: { fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)' } }, heroEvt.titulo),
            h('p', { style: { margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: '1.5' } }, heroEvt.descripcion),
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' } },
              h('span', { class: 'badge badge--gold' }, `Recompensa: ${heroEvt.recompensa}`),
              h('span', { class: 'badge badge--purple' }, heroEvt.dimension)
            )
          ),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' } },
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' } },
              h('span', { style: { fontSize: '0.8rem', color: 'var(--text-secondary)' } }, `Inscritos (${heroEvt.inscritos.length}/3):`),
              heroEvt.inscritos.map((pid) =>
                h('span', { class: 'pill' }, avatarCabeza(pid, 'avatar-xs'), pid)
              )
            ),
            renderEventJoinButton(heroEvt, activePlayer.id)
          )
        ),
        h(
          'div',
          { style: { display: 'grid', placeItems: 'center', borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(232, 75, 255, 0.35)' } },
          arteDragonEnd()
        )
      )
    : null;

  const upcomingCard = h(
    'div',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h3', { class: 'card-title' }, 'Próximos Eventos'),
      h('span', { class: 'badge badge--cyan' }, `${otherUpcoming.length} programados`)
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
      otherUpcoming.map((evt) =>
        h(
          'article',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '14px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-subtle)'
            }
          },
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
            h('strong', { style: { fontSize: '0.96rem' } }, evt.titulo),
            h(
              'div',
              { style: { display: 'flex', gap: '6px' } },
              h('span', { class: 'badge' }, evt.dimension),
              h('span', { class: `badge ${difficultyBadgeClass(evt.dificultad)}` }, evt.dificultad)
            )
          ),
          h('p', { style: { margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: '1.4' } }, evt.descripcion),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '0.78rem', color: 'var(--text-secondary)' } },
            h('span', { class: 'badge badge--cyan' }, `${evt.fecha} · ${evt.hora}`),
            h('span', { class: 'badge badge--gold' }, evt.recompensa)
          ),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)' } },
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
              evt.inscritos.map((pid) =>
                h('span', { class: 'pill' }, avatarCabeza(pid, 'avatar-xs'), pid)
              )
            ),
            renderEventJoinButton(evt, activePlayer.id)
          )
        )
      )
    )
  );

  const pastCard = h(
    'div',
    { class: 'card' },
    h(
      'div',
      { class: 'card-header' },
      h('h3', { class: 'card-title' }, 'Eventos Pasados'),
      h('span', { class: 'badge badge--emerald' }, `${pasados.length} completados`)
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
      pasados.map((evt) =>
        h(
          'article',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '14px',
              borderRadius: '12px',
              background: 'rgba(54, 232, 121, 0.05)',
              border: '1px solid rgba(54, 232, 121, 0.25)'
            }
          },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
            h('strong', { style: { fontSize: '0.94rem' } }, evt.titulo),
            h('span', { class: 'badge badge--emerald' }, 'Completado')
          ),
          h('p', { style: { margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: '1.4' } }, evt.resumen),
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-secondary)' } },
            h('span', {}, evt.fecha),
            h(
              'span',
              { class: 'pill' },
              avatarCabeza(evt.ganador, 'avatar-xs'),
              `MVP: ${evt.ganador}`
            )
          )
        )
      )
    )
  );

  return h(
    'section',
    { class: 'page-section' },
    h(
      'header',
      { class: 'page-header' },
      h(
        'div',
        {},
        h('h1', { class: 'page-title' }, 'Eventos, Expediciones y Desafíos'),
        h('p', { class: 'page-subtitle' }, 'Únete a incursiones cooperativas, defensas de base y torneos semanales del servidor.')
      ),
      h('span', { class: 'badge badge--purple' }, `Jugador activo: ${activePlayer.nombre}`)
    ),
    h(
      'div',
      { class: 'events-layout' },
      heroSection,
      h('div', { class: 'events-split' }, upcomingCard, pastCard),
      buildWeekCalendar(calendario)
    )
  );
}
