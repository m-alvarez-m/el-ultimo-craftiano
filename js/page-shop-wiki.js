/**
 * js/page-shop-wiki.js
 * Páginas 08 (Tienda), 09 (Guías y Wiki), Reglas del servidor y Panel Admin demo.
 */

import { ACCIONES_ACTIVAS } from './config.js';
import { h, clear, fmtNum, toast, openModal } from './dom.js';
import { icono, arteItemTienda, avatarCabeza } from './artwork.js';
import {
  getActivePlayer,
  comprarItem,
  equiparItem,
  resetDemoState
} from './store.js';

const SHOP_TABS = ['Todos', 'Cosméticos', 'Mascotas', 'Efectos', 'Títulos', 'Utilidades'];
const WIKI_TABS = [
  'Todas',
  'Inicio',
  'Construcción',
  'Granjas',
  'Redstone',
  'Encantamientos',
  'Comandos',
  'Trucos'
];

let activeShopTab = 'Todos';
let activeWikiTab = 'Todas';
let wikiSearchQuery = '';

function getRarityBadgeClass(rareza) {
  switch (rareza) {
    case 'Mítico':
      return 'badge--magenta';
    case 'Legendario':
      return 'badge--gold';
    case 'Épico':
      return 'badge--purple';
    case 'Raro':
      return 'badge--cyan';
    default:
      return 'badge--emerald';
  }
}

function openShopPreviewModal(item, player) {
  const artWrap = h(
    'div',
    {
      class: 'shop-preview',
      style: { height: '160px', marginBottom: '14px' }
    },
    arteItemTienda(item.tipo, item.color)
  );

  const metaRow = h(
    'div',
    { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' } },
    h('span', { class: `badge ${getRarityBadgeClass(item.rareza)}` }, item.rareza),
    h('span', { class: 'badge badge--cyan' }, item.categoria),
    h('span', { class: 'badge badge--gold mono' }, `${fmtNum(item.precio)} monedas`)
  );

  const desc = h(
    'p',
    { style: { margin: '0 0 14px', color: 'var(--text-secondary)' } },
    item.descripcion
  );

  const statusText = item.equipado
    ? 'Estado actual: Equipado en tu perfil.'
    : item.comprado
      ? 'Estado actual: En tu inventario (sin equipar).'
      : `Saldo de ${player.nombre}: ${fmtNum(player.monedas)} monedas.`;

  const statusBox = h(
    'div',
    {
      class: 'card',
      style: { padding: '12px 14px', marginBottom: '16px', fontSize: '0.86rem' }
    },
    statusText
  );

  let modalRef = null;
  const actionBtn = createShopActionButton(item, () => {
    if (modalRef) modalRef.close();
  });

  const footer = h(
    'div',
    { class: 'modal-footer' },
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-secondary',
        onClick: () => modalRef && modalRef.close()
      },
      'Cerrar'
    ),
    actionBtn
  );

  modalRef = openModal(
    `Vista previa · ${item.nombre}`,
    h('div', {}, artWrap, metaRow, desc, statusBox, footer)
  );
}

function createShopActionButton(item, afterAction) {
  if (!item.comprado) {
    return h(
      'button',
      {
        type: 'button',
        class: 'btn btn-gold btn-sm',
        disabled: !ACCIONES_ACTIVAS,
        onClick: () => {
          const res = comprarItem(item.id);
          if (res.ok) {
            toast(`Compraste "${item.nombre}" por ${fmtNum(item.precio)} monedas.`, 'success');
            if (typeof afterAction === 'function') afterAction();
          } else {
            toast(res.reason || 'No se pudo completar la compra.', 'error');
          }
        }
      },
      'Comprar'
    );
  }

  return h(
    'button',
    {
      type: 'button',
      class: item.equipado ? 'btn btn-emerald btn-sm' : 'btn btn-primary btn-sm',
      disabled: !ACCIONES_ACTIVAS,
      onClick: () => {
        const res = equiparItem(item.id);
        if (res.ok) {
          toast(
            res.equipped ? `"${item.nombre}" equipado.` : `"${item.nombre}" desequipado.`,
            'info'
          );
          if (typeof afterAction === 'function') afterAction();
        } else {
          toast(res.reason || 'No se pudo cambiar el estado del ítem.', 'error');
        }
      }
    },
    item.equipado ? 'Equipado' : 'Equipar'
  );
}

/* ============================================================================
   PAGE 08: TIENDA DE RECOMPENSAS
   ============================================================================ */
export function renderShop(state) {
  const player = getActivePlayer();
  const items = Array.isArray(state.tienda) ? state.tienda : [];
  const filtered =
    activeShopTab === 'Todos'
      ? items
      : items.filter((it) => it.categoria === activeShopTab);

  const root = h('section', { class: 'page-section shop-layout', 'aria-label': 'Tienda de recompensas' });

  const header = h(
    'header',
    { class: 'page-header' },
    h(
      'div',
      {},
      h('span', { class: 'card-kicker' }, 'Page 08 · Recompensas del Reino'),
      h('h1', { class: 'page-title' }, 'Tienda de Recompensas'),
      h(
        'p',
        { class: 'page-subtitle' },
        'Canjea tus monedas y puntos virtuales por cosméticos, mascotas, efectos, títulos y utilidades.'
      )
    )
  );

  const balanceCard = h(
    'div',
    { class: 'shop-balance' },
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
      avatarCabeza(player.id, 'avatar-sm'),
      h(
        'div',
        {},
        h('div', { style: { fontSize: '0.78rem', color: 'var(--text-secondary)' } }, 'Jugador activo'),
        h('div', { style: { fontWeight: '800', fontSize: '1.05rem' } }, player.nombre)
      )
    ),
    h(
      'div',
      { style: { display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' } },
      h(
        'div',
        { style: { textAlign: 'right' } },
        h('div', { style: { fontSize: '0.75rem', color: 'var(--text-secondary)' } }, 'Saldo virtual disponible'),
        h(
          'div',
          { class: 'mono', style: { fontSize: '1.35rem', fontWeight: '900', color: 'var(--gold)' } },
          `${fmtNum(player.monedas)} monedas`
        )
      ),
      h('span', { class: 'badge badge--emerald mono' }, `${fmtNum(player.puntos)} pts totales`)
    )
  );

  const tabsBar = h(
    'div',
    { class: 'tabs', role: 'tablist', 'aria-label': 'Categorías de la tienda' },
    SHOP_TABS.map((tab) =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          class: `tab-btn ${activeShopTab === tab ? 'active' : ''}`,
          'aria-selected': activeShopTab === tab ? 'true' : 'false',
          onClick: () => {
            activeShopTab = tab;
            const main = document.getElementById('main');
            if (main) {
              clear(main);
              main.appendChild(renderShop(state));
            }
          }
        },
        tab
      )
    )
  );

  const grid = h(
    'div',
    { class: 'shop-grid' },
    filtered.length === 0
      ? h('div', { class: 'card' }, 'No hay ítems disponibles en esta categoría.')
      : filtered.map((item) =>
          h(
            'article',
            { class: 'shop-card' },
            h(
              'div',
              {},
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' } },
                h('span', { class: `badge ${getRarityBadgeClass(item.rareza)}` }, item.rareza),
                h('span', { class: 'badge' }, item.categoria)
              ),
              h('div', { class: 'shop-preview' }, arteItemTienda(item.tipo, item.color)),
              h('h2', { class: 'card-title', style: { marginTop: '12px' } }, item.nombre),
              h(
                'p',
                { style: { margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' } },
                item.descripcion
              )
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-subtle)'
                }
              },
              h(
                'span',
                { class: 'mono', style: { fontWeight: '800', color: 'var(--gold)', fontSize: '0.96rem' } },
                `${fmtNum(item.precio)} monedas`
              ),
              h(
                'div',
                { style: { display: 'flex', gap: '8px' } },
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'btn btn-secondary btn-sm',
                    onClick: () => openShopPreviewModal(item, player)
                  },
                  'Vista previa'
                ),
                createShopActionButton(item)
              )
            )
          )
        )
  );

  root.append(header, balanceCard, tabsBar, grid);
  return root;
}

/* ============================================================================
   PAGE 09: GUÍAS Y WIKI
   ============================================================================ */
function openWikiArticleModal(guia) {
  const meta = h(
    'div',
    { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' } },
    h('span', { class: 'badge badge--cyan' }, guia.categoria),
    h('span', { class: 'badge badge--purple' }, `Por ${guia.autor}`),
    h('span', { class: 'badge badge--emerald mono' }, `${guia.lecturaMin} min lectura`)
  );

  const summary = h(
    'p',
    { style: { margin: '0 0 16px', color: 'var(--text-secondary)' } },
    guia.resumen
  );

  const sections = h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
    (guia.secciones || []).map((sec) =>
      h(
        'div',
        { class: 'card', style: { padding: '14px' } },
        h('h3', { style: { margin: '0 0 6px', fontSize: '0.98rem', color: 'var(--cyan)' } }, sec.subtitulo),
        h('p', { style: { margin: '0 0 8px', fontSize: '0.9rem', color: 'var(--text-primary)' } }, sec.contenido),
        sec.tip
          ? h(
              'div',
              {
                class: 'badge badge--gold',
                style: { whiteSpace: 'normal', borderRadius: 'var(--radius-sm)', padding: '6px 10px' }
              },
              `Consejo: ${sec.tip}`
            )
          : null
      )
    )
  );

  let modalRef = null;
  const footer = h(
    'div',
    { class: 'modal-footer' },
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-primary',
        onClick: () => modalRef && modalRef.close()
      },
      'Entendido'
    )
  );

  modalRef = openModal(guia.titulo, h('div', {}, meta, summary, sections, footer));
}

function getFilteredGuides(guides) {
  const q = wikiSearchQuery.trim().toLowerCase();
  return guides.filter((g) => {
    const matchTab = activeWikiTab === 'Todas' || g.categoria === activeWikiTab;
    if (!matchTab) return false;
    if (!q) return true;
    const inSections = (g.secciones || []).some(
      (s) =>
        s.subtitulo.toLowerCase().includes(q) ||
        s.contenido.toLowerCase().includes(q)
    );
    return (
      g.titulo.toLowerCase().includes(q) ||
      g.resumen.toLowerCase().includes(q) ||
      g.categoria.toLowerCase().includes(q) ||
      g.autor.toLowerCase().includes(q) ||
      inSections
    );
  });
}

export function renderWiki(state) {
  const guides = Array.isArray(state.wiki) ? state.wiki : [];
  const root = h('section', { class: 'page-section', 'aria-label': 'Guías y Wiki del servidor' });

  const header = h(
    'header',
    { class: 'page-header' },
    h(
      'div',
      {},
      h('span', { class: 'card-kicker' }, 'Page 09 · Base de Conocimiento'),
      h('h1', { class: 'page-title' }, 'Guías y Wiki Craftiana'),
      h(
        'p',
        { class: 'page-subtitle' },
        'Tutoriales de inicio, granjas automáticas, redstone, encantamientos y trucos escritos por los 3 Craftianos.'
      )
    )
  );

  const featuredDefs = [
    {
      titulo: 'Guía de Inicio',
      subtitulo: 'Primeros pasos en la Base Principal y normas.',
      badge: 'Esencial',
      badgeCls: 'badge--emerald',
      guideId: 'wiki-inicio',
      icon: 'inicio'
    },
    {
      titulo: 'Granjas Automáticas',
      subtitulo: 'Producción de hierro y aldeanos optimizados.',
      badge: 'Técnico',
      badgeCls: 'badge--gold',
      guideId: 'wiki-granjas',
      icon: 'bloque'
    },
    {
      titulo: 'Sistemas con Redstone',
      subtitulo: 'Red de portales 1:8 y almacén con tolvas.',
      badge: 'Redstone',
      badgeCls: 'badge--cyan',
      guideId: 'wiki-redstone',
      icon: 'rayo'
    }
  ];

  const featuredGrid = h(
    'div',
    { class: 'worlds-grid' },
    featuredDefs.map((feat) => {
      const target = guides.find((g) => g.id === feat.guideId) || guides[0];
      return h(
        'article',
        {
          class: 'guide-card',
          tabindex: '0',
          role: 'button',
          onClick: () => target && openWikiArticleModal(target),
          onKeydown: (e) => {
            if ((e.key === 'Enter' || e.key === ' ') && target) {
              e.preventDefault();
              openWikiArticleModal(target);
            }
          }
        },
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          h('span', { class: `badge ${feat.badgeCls}` }, feat.badge),
          icono(feat.icon)
        ),
        h('h2', { class: 'card-title', style: { marginTop: '4px' } }, feat.titulo),
        h('p', { style: { margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' } }, feat.subtitulo)
      );
    })
  );

  const listContainer = h('div', { class: 'guides-grid' });
  const countBadge = h('span', { class: 'badge badge--cyan mono' }, '');

  const updateList = () => {
    clear(listContainer);
    const filtered = getFilteredGuides(guides);
    countBadge.textContent = `${filtered.length} artículos`;

    if (filtered.length === 0) {
      listContainer.appendChild(
        h(
          'div',
          { class: 'card', style: { gridColumn: '1 / -1' } },
          'No se encontraron guías que coincidan con tu búsqueda.'
        )
      );
      return;
    }

    for (const guia of filtered) {
      listContainer.appendChild(
        h(
          'article',
          {
            class: 'guide-card',
            tabindex: '0',
            role: 'button',
            onClick: () => openWikiArticleModal(guia),
            onKeydown: (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openWikiArticleModal(guia);
              }
            }
          },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
            h('span', { class: 'badge badge--cyan' }, guia.categoria),
            h('span', { class: 'mono', style: { fontSize: '0.74rem', color: 'var(--text-muted)' } }, `${guia.lecturaMin} min`)
          ),
          h('h3', { class: 'card-title' }, guia.titulo),
          h('p', { style: { margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' } }, guia.resumen),
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '8px', fontSize: '0.78rem', color: 'var(--text-muted)' } },
            h('span', {}, `Autor: ${guia.autor}`),
            h('span', { style: { color: 'var(--cyan)', fontWeight: '700' } }, 'Leer artículo →')
          )
        )
      );
    }
  };

  const searchInput = h('input', {
    type: 'search',
    class: 'search-input',
    value: wikiSearchQuery,
    placeholder: 'Buscar en la Wiki (ej. hierro, portales, yunque, Y -54)...',
    'aria-label': 'Buscar en guías y wiki',
    style: { paddingLeft: '14px', paddingRight: '14px' },
    onInput: (e) => {
      wikiSearchQuery = e.target.value;
      updateList();
    }
  });

  const tabsBar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Categorías de la Wiki' });
  const renderTabs = () => {
    clear(tabsBar);
    for (const tab of WIKI_TABS) {
      tabsBar.appendChild(
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            class: `tab-btn ${activeWikiTab === tab ? 'active' : ''}`,
            'aria-selected': activeWikiTab === tab ? 'true' : 'false',
            onClick: () => {
              activeWikiTab = tab;
              renderTabs();
              updateList();
            }
          },
          tab
        )
      );
    }
  };

  renderTabs();
  updateList();

  const controlsCard = h(
    'div',
    { class: 'card', style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
    h(
      'div',
      { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' } },
      h('h2', { class: 'card-title' }, 'Tutoriales populares'),
      countBadge
    ),
    searchInput,
    tabsBar,
    listContainer
  );

  root.append(header, featuredGrid, controlsCard);
  return root;
}

/* ============================================================================
   REGLAS DEL SERVIDOR
   ============================================================================ */
export function renderRules(state) {
  const reglas = Array.isArray(state.reglas) ? state.reglas : [];
  const root = h('section', { class: 'page-section', 'aria-label': 'Reglas del servidor' });

  const header = h(
    'header',
    { class: 'page-header' },
    h(
      'div',
      {},
      h('span', { class: 'card-kicker' }, 'Normativa SMP'),
      h('h1', { class: 'page-title' }, 'Reglas del Servidor'),
      h(
        'p',
        { class: 'page-subtitle' },
        'Código de convivencia cooperativa para Pacman26, vancorbus y elriddd.'
      )
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-emerald',
        onClick: () => toast('Lectura de las reglas confirmada.', 'success')
      },
      'Acepto las reglas'
    )
  );

  const rulesGrid = h(
    'div',
    { class: 'rules-grid' },
    reglas.map((r, idx) =>
      h(
        'article',
        { class: 'card', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
          h('span', { class: 'badge badge--cyan mono' }, `Regla #0${idx + 1}`),
          icono('escudo')
        ),
        h('h2', { class: 'card-title' }, r.titulo),
        h('p', { style: { margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' } }, r.desc)
      )
    )
  );

  root.append(header, rulesGrid);
  return root;
}

/* ============================================================================
   PANEL DEMO DE ADMINISTRACIÓN
   ============================================================================ */
export function renderAdmin(state) {
  const srv = state.servidor || {};
  const player = getActivePlayer();
  const root = h('section', { class: 'page-section', 'aria-label': 'Panel de administración demo' });

  const header = h(
    'header',
    { class: 'page-header' },
    h(
      'div',
      {},
      h('span', { class: 'card-kicker' }, 'Control del Prototipo'),
      h('h1', { class: 'page-title' }, 'Administración Demo'),
      h(
        'p',
        { class: 'page-subtitle' },
        'Resumen técnico del servidor simulado y utilidades de reinicio de estado en localStorage.'
      )
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-gold',
        onClick: () => {
          resetDemoState();
          toast('Datos demo reiniciados al estado inicial.', 'success');
        }
      },
      'Reiniciar datos demo'
    )
  );

  const statsGrid = h(
    'div',
    { class: 'admin-grid' },
    h(
      'article',
      { class: 'card' },
      h('h2', { class: 'card-title', style: { marginBottom: '12px' } }, 'Estado del Servidor'),
      h(
        'div',
        { style: { display: 'grid', gap: '8px', fontSize: '0.9rem' } },
        h('div', {}, `Nombre: ${srv.nombre || 'THE LAST CRAFTIAN'}`),
        h('div', {}, `Versión: ${srv.version || '—'} · IP: ${srv.ip || 'play.lastcraftian.net'}`),
        h('div', { class: 'mono' }, `Rendimiento: ${srv.tps ?? '—'} TPS · Ping: ${srv.pingMs ?? '—'} ms`),
        h('div', { class: 'mono' }, `Día de juego: ${srv.diaJuego ? '#' + srv.diaJuego : '—'} · Clima: ${srv.clima || '—'}`),
        h('div', { class: 'mono' }, `Semilla: ${srv.seed || '—'}`)
      )
    ),
    h(
      'article',
      { class: 'card' },
      h('h2', { class: 'card-title', style: { marginBottom: '12px' } }, 'Resumen del Sistema'),
      h(
        'div',
        { style: { display: 'grid', gap: '8px', fontSize: '0.9rem' } },
        h('div', {}, `Jugador activo: ${player.nombre} (${fmtNum(player.monedas)} monedas)`),
        h('div', {}, `Jugadores oficiales: ${state.jugadores.map((j) => j.nombre).join(', ')}`),
        h('div', { class: 'mono' }, `Misiones: ${state.misiones.length} · Tienda: ${state.tienda.length} ítems`),
        h('div', { class: 'mono' }, `Eventos próximos: ${state.eventos.proximos.length} · Guías Wiki: ${state.wiki.length}`),
        h('div', { class: 'mono' }, `Notificaciones en bandeja: ${state.notificaciones.length}`)
      )
    )
  );

  root.append(header, statsGrid);
  return root;
}
