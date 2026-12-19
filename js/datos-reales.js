/**
 * js/datos-reales.js
 * Validacion de data/servidor.json. Los datos son externos: se comprueban
 * tipos, rangos y longitudes. Cada bloque se valida por separado; un bloque
 * mal formado se descarta y se conserva la demo de ese bloque.
 * Solo se aceptan los 3 jugadores oficiales. Sin coordenadas, IP ni UUID.
 */

export const JUGADORES_OFICIALES = ['Pacman26', 'vancorbus', 'elriddd'];
export const CATEGORIAS_RANKING = [
  'General',
  'Minería',
  'Construcción',
  'Exploración',
  'Combate',
  'Logros',
  'Coleccionables'
];

const MAX_BYTES = 200 * 1024;
const MAX_LISTA = 20;

const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esNum = (v) => typeof v === 'number' && Number.isFinite(v);
const esId = (v) => typeof v === 'string' && JUGADORES_OFICIALES.includes(v);
const txt = (v, max = 80) => (typeof v === 'string' && v.length <= max ? v : null);
const num = (v, min = 0, max = 1e12) => (esNum(v) && v >= min && v <= max ? v : null);
const fechaIso = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]{0,20})?$/.test(v) ? v : null);

export const LIMITE_BYTES = MAX_BYTES;

function validarJugadores(arr) {
  if (!Array.isArray(arr) || arr.length > 3) return null;
  const out = [];
  const vistos = new Set();
  for (const j of arr) {
    if (!esObj(j) || !esId(j.id) || vistos.has(j.id)) return null;
    vistos.add(j.id);
    const r = { id: j.id };
    for (const k of ['nivel', 'xp', 'xpMax', 'puntos', 'monedas']) {
      if (j[k] !== undefined) {
        const v = num(j[k], 0, 1e9);
        if (v === null) return null;
        r[k] = v;
      }
    }
    if (j.enLinea !== undefined) {
      if (typeof j.enLinea !== 'boolean') return null;
      r.enLinea = j.enLinea;
    }
    for (const [k, max] of [['ultimaConexion', 60], ['rol', 60], ['bio', 400]]) {
      if (j[k] !== undefined) {
        const v = txt(j[k], max);
        if (v === null) return null;
        r[k] = v;
      }
    }
    if (j.stats !== undefined) {
      if (!esObj(j.stats)) return null;
      r.stats = {};
      for (const k of ['bloquesMinados', 'bloquesColocados', 'diamantes', 'muertes', 'distanciaKm', 'combatesPvP', 'horasJugadas']) {
        if (j.stats[k] !== undefined) {
          const v = num(j.stats[k], 0, 1e12);
          if (v === null) return null;
          r.stats[k] = v;
        }
      }
    }
    out.push(r);
  }
  return out;
}

function validarRankings(obj) {
  if (!esObj(obj)) return null;
  const out = {};
  for (const cat of Object.keys(obj)) {
    if (!CATEGORIAS_RANKING.includes(cat)) continue;
    const lista = obj[cat];
    if (!Array.isArray(lista) || lista.length > 3) return null;
    const filas = [];
    const vistos = new Set();
    for (const e of lista) {
      if (!esObj(e) || !esId(e.playerId) || vistos.has(e.playerId)) return null;
      vistos.add(e.playerId);
      const valor = num(e.valor, -1e12, 1e12);
      const etiqueta = txt(e.etiqueta, 40);
      if (valor === null || etiqueta === null) return null;
      const fila = { playerId: e.playerId, valor, etiqueta };
      if (e.delta !== undefined) {
        const d = txt(e.delta, 24);
        if (d === null) return null;
        fila.delta = d;
      }
      filas.push(fila);
    }
    out[cat] = filas;
  }
  return out;
}

function validarEstadisticas(obj) {
  if (!esObj(obj)) return null;
  const out = {};
  const nums = { tps: [0, 20.5], pingMs: [0, 10000], jugadoresOnline: [0, 3], maxJugadores: [0, 3], diaJuego: [0, 1e7] };
  for (const [k, [mn, mx]] of Object.entries(nums)) {
    if (obj[k] !== undefined) {
      const v = num(obj[k], mn, mx);
      if (v === null) return null;
      out[k] = v;
    }
  }
  for (const [k, max] of [['estado', 30], ['clima', 40], ['version', 20]]) {
    if (obj[k] !== undefined) {
      const v = txt(obj[k], max);
      if (v === null) return null;
      out[k] = v;
    }
  }
  return out;
}

function validarReyMinero(obj) {
  if (!esObj(obj)) return null;
  const tablaIn = obj.tabla === undefined ? [] : obj.tabla;
  if (!Array.isArray(tablaIn) || tablaIn.length > 3) return null;
  const tabla = [];
  for (const f of tablaIn) {
    if (!esObj(f) || !esId(f.id)) return null;
    const apodo = txt(f.apodo, 40);
    const puntos = num(f.puntos, 0, 1e12);
    const posicion = num(f.posicion, 1, 3);
    if (apodo === null || puntos === null || posicion === null) return null;
    tabla.push({ posicion, id: f.id, apodo, puntos });
  }
  let rey = null;
  if (obj.rey !== undefined && obj.rey !== null) {
    const r = obj.rey;
    if (!esObj(r) || !esId(r.id)) return null;
    const apodo = txt(r.apodo, 40);
    const puntos = num(r.puntos, 0, 1e12);
    if (apodo === null || puntos === null) return null;
    rey = { id: r.id, apodo, puntos };
  }
  return { rey, tabla };
}

function validarRecords(arr) {
  if (!Array.isArray(arr) || arr.length > MAX_LISTA) return null;
  const out = [];
  for (const r of arr) {
    if (!esObj(r) || !esObj(r.jugador) || !esId(r.jugador.id)) return null;
    const clave = txt(r.clave, 40);
    const nombre = txt(r.nombre, 80);
    const apodo = txt(r.jugador.apodo, 40);
    const valorTexto = txt(r.valor_texto, 60);
    const fecha = fechaIso(r.fecha);
    const unidad = txt(r.unidad, 20);
    const valor = esNum(r.valor) ? r.valor : txt(r.valor, 60);
    if ([clave, nombre, apodo, valorTexto, fecha, unidad, valor].some((x) => x === null)) return null;
    const fila = { clave, nombre, jugador: { id: r.jugador.id, apodo }, valor, unidad, valor_texto: valorTexto, fecha };
    if (r.hasta !== undefined) {
      const hasta = fechaIso(r.hasta);
      if (hasta === null) return null;
      fila.hasta = hasta;
    }
    out.push(fila);
  }
  return out;
}

function validarResumenDia(obj) {
  if (!esObj(obj)) return null;
  const out = { jugadores: [], muertes: [], logros: [], frases: [] };
  if (obj.fecha !== undefined) {
    const f = fechaIso(obj.fecha);
    if (f === null) return null;
    out.fecha = f;
  }
  if (obj.jugadores !== undefined) {
    if (!Array.isArray(obj.jugadores) || obj.jugadores.length > 3 || !obj.jugadores.every(esId)) return null;
    out.jugadores = [...obj.jugadores];
  }
  for (const k of ['entradas', 'salidas']) {
    if (obj[k] !== undefined) {
      const v = num(obj[k], 0, 1e6);
      if (v === null) return null;
      out[k] = v;
    }
  }
  if (obj.muertes !== undefined) {
    if (!Array.isArray(obj.muertes) || obj.muertes.length > MAX_LISTA) return null;
    for (const m of obj.muertes) {
      if (!esObj(m) || !esId(m.jugador)) return null;
      const causa = txt(m.causa, 100);
      if (causa === null) return null;
      out.muertes.push({ jugador: m.jugador, causa });
    }
  }
  if (obj.logros !== undefined) {
    if (!Array.isArray(obj.logros) || obj.logros.length > MAX_LISTA) return null;
    for (const l of obj.logros) {
      if (!esObj(l) || !esId(l.jugador)) return null;
      const logro = txt(l.logro, 100);
      if (logro === null) return null;
      out.logros.push({ jugador: l.jugador, logro });
    }
  }
  if (obj.frases !== undefined) {
    if (!Array.isArray(obj.frases) || obj.frases.length > MAX_LISTA) return null;
    for (const f of obj.frases) {
      const t = txt(f, 200);
      if (t === null) return null;
      out.frases.push(t);
    }
  }
  return out;
}

/**
 * Devuelve { bloques, actualizado } con SOLO los bloques validos,
 * o null si el documento no sirve. Un bloque invalido se ignora.
 */
export function validarDatosReales(raw) {
  if (!esObj(raw)) return null;
  const bloques = {};
  const validadores = {
    jugadores: validarJugadores,
    rankings: validarRankings,
    estadisticas: validarEstadisticas,
    rey_minero: validarReyMinero,
    records: validarRecords,
    resumen_dia: validarResumenDia
  };
  for (const [clave, fn] of Object.entries(validadores)) {
    if (raw[clave] === undefined) continue;
    const v = fn(raw[clave]);
    if (v !== null) bloques[clave] = v;
  }
  const actualizado = fechaIso(raw.actualizado);
  if (Object.keys(bloques).length === 0 && !actualizado) return null;
  return { bloques, actualizado: actualizado || '' };
}
