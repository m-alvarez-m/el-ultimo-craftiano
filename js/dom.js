/**
 * js/dom.js
 * Helpers DOM seguros (cero innerHTML), formateo numérico, toasts y modales accesibles.
 */

const BOOL_ATTRS = new Set([
  'disabled',
  'checked',
  'hidden',
  'selected',
  'readonly',
  'required',
  'multiple',
  'open'
]);

function isPlainAttrs(val) {
  return (
    val !== null &&
    typeof val === 'object' &&
    !Array.isArray(val) &&
    !(val instanceof Node)
  );
}

function appendChildSafe(parent, child) {
  if (child === null || child === undefined || child === false || child === true) {
    return;
  }
  if (Array.isArray(child)) {
    for (const item of child) {
      appendChildSafe(parent, item);
    }
    return;
  }
  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }
  parent.appendChild(document.createTextNode(String(child)));
}

/**
 * Crea un elemento DOM de forma segura usando createTextNode para todo texto.
 * @param {string} tag
 * @param {Object|Node|string|Array|null} [attrs]
 * @param {...(Node|string|number|Array|null|boolean)} kids
 * @returns {HTMLElement}
 */
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);

  let children = kids;
  if (isPlainAttrs(attrs)) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === null || val === undefined || val === false) continue;

      if (key === 'class' || key === 'className') {
        el.className = Array.isArray(val) ? val.filter(Boolean).join(' ') : String(val);
      } else if (key === 'style') {
        if (typeof val === 'string') {
          el.setAttribute('style', val);
        } else if (typeof val === 'object') {
          for (const [prop, pVal] of Object.entries(val)) {
            if (pVal === null || pVal === undefined) continue;
            if (prop.startsWith('--')) {
              el.style.setProperty(prop, String(pVal));
            } else {
              el.style[prop] = String(pVal);
            }
          }
        }
      } else if (key === 'dataset' && typeof val === 'object') {
        for (const [dKey, dVal] of Object.entries(val)) {
          if (dVal !== null && dVal !== undefined) {
            el.dataset[dKey] = String(dVal);
          }
        }
      } else if (key.startsWith('on') && typeof val === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (BOOL_ATTRS.has(key)) {
        if (val === true) {
          el[key] = true;
          el.setAttribute(key, '');
        }
      } else if (key === 'value') {
        el.value = String(val);
      } else if (key === 'tabIndex' || key === 'tabindex') {
        el.tabIndex = Number(val);
      } else {
        el.setAttribute(key, String(val));
      }
    }
  } else if (attrs !== undefined) {
    children = [attrs, ...kids];
  }

  for (const kid of children) {
    appendChildSafe(el, kid);
  }

  return el;
}

/**
 * Limpia todos los nodos hijos de un elemento de forma segura.
 * @param {Element} el
 */
export function clear(el) {
  if (!el) return;
  el.replaceChildren();
}

/**
 * Formatea un número entero con separadores de miles (es-ES).
 * @param {number} n
 * @returns {string}
 */
export function fmtNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('es-ES').format(num);
}

/**
 * Formatea un número en formato compacto (ej. 482.2K, 1.4M).
 * @param {number} n
 * @returns {string}
 */
export function fmtCompact(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  const abs = Math.abs(num);
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.round(num));
}

function ensureToastRoot() {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = h('div', {
      id: 'toast-root',
      class: 'toast-root',
      'aria-live': 'polite',
      'aria-atomic': 'false'
    });
    document.body.appendChild(root);
  }
  return root;
}

/**
 * Muestra una notificación toast temporal en #toast-root.
 * @param {string} msg
 * @param {'info'|'success'|'warning'|'error'} [tipo='info']
 */
export function toast(msg, tipo = 'info') {
  const root = ensureToastRoot();
  const safeType = ['info', 'success', 'warning', 'error'].includes(tipo) ? tipo : 'info';

  const icons = {
    info: '✦',
    success: '✔',
    warning: '▲',
    error: '✕'
  };

  let removed = false;
  const dismiss = () => {
    if (removed) return;
    removed = true;
    item.classList.add('is-leaving');
    window.setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 220);
  };

  const item = h(
    'div',
    {
      class: `toast toast--${safeType}`,
      role: 'status'
    },
    h('span', { class: 'toast__icon', 'aria-hidden': 'true' }, icons[safeType]),
    h('span', { class: 'toast__msg' }, msg),
    h(
      'button',
      {
        type: 'button',
        class: 'toast__close',
        'aria-label': 'Cerrar notificación',
        onClick: dismiss
      },
      '×'
    )
  );

  root.appendChild(item);
  window.setTimeout(dismiss, 3600);
}

let activeModalClose = null;

/**
 * Abre un modal accesible con soporte de tecla Escape y restauración de foco.
 * @param {string} titulo
 * @param {Node|string|Array} bodyNode
 * @returns {{ close: () => void }}
 */
export function openModal(titulo, bodyNode) {
  if (typeof activeModalClose === 'function') {
    activeModalClose();
  }

  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const titleId = `modal-title-${Date.now()}`;

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    if (overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
    document.body.classList.remove('has-modal');
    activeModalClose = null;
    if (prevFocus && typeof prevFocus.focus === 'function') {
      prevFocus.focus();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const closeBtn = h(
    'button',
    {
      type: 'button',
      class: 'modal__close',
      'aria-label': 'Cerrar ventana',
      onClick: close
    },
    '×'
  );

  const dialog = h(
    'div',
    {
      class: 'modal__dialog',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': titleId,
      onClick: (e) => e.stopPropagation()
    },
    h(
      'header',
      { class: 'modal__header' },
      h('h2', { id: titleId, class: 'modal__title' }, titulo),
      closeBtn
    ),
    h('div', { class: 'modal__body' }, bodyNode)
  );

  const overlay = h(
    'div',
    {
      class: 'modal-backdrop',
      onClick: close
    },
    dialog
  );

  const host = document.getElementById('modal-root') || document.body;
  host.appendChild(overlay);
  document.body.classList.add('has-modal');
  document.addEventListener('keydown', onKeyDown);
  activeModalClose = close;

  window.requestAnimationFrame(() => {
    closeBtn.focus();
  });

  return { close };
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}
