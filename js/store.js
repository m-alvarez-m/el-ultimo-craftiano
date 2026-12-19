/**
 * js/store.js
 * Estado reactivo en memoria con persistencia opcional en localStorage.
 * Contiene exactamente los 3 jugadores oficiales y los datos de las 9 páginas.
 */

import { playSfx } from './audio.js';
import { validarDatosReales, LIMITE_BYTES, CATEGORIAS_RANKING } from './datos-reales.js';
import { RUTA_DATOS_REALES, ACCIONES_ACTIVAS, TEXTO_PROXIMAMENTE } from './config.js';

const PROXIMAMENTE_RES = { ok: false, reason: `${TEXTO_PROXIMAMENTE}: esta función aún no está disponible.` };

const STORAGE_KEY = 'the_last_craftian_state_v1';

function createInitialState() {
  return {
    activePlayerId: 'Pacman26',

    servidor: {
      nombre: 'THE LAST CRAFTIAN',
      subtitulo: 'Survival Técnico · Fantasía Neón',
      version: '1.21.4',
      ip: 'play.lastcraftian.net',
      estado: 'En línea',
      tps: 20.0,
      pingMs: 18,
      jugadoresOnline: 2,
      maxJugadores: 3,
      diaJuego: 418,
      clima: 'Crepúsculo Estelar',
      seed: '-847291048291'
    },

    jugadores: [
      {
        id: 'Pacman26',
        nombre: 'Pacman26',
        rol: 'Constructor · Minero',
        colores: {
          primary: '#FFBF35',
          secondary: '#36E879',
          cls: 'p-pacman'
        },
        nivel: 84,
        xp: 34250,
        xpMax: 50000,
        puntos: 9450,
        monedas: 2450,
        enLinea: true,
        ultimaConexion: 'En línea ahora',
        bio: 'Arquitecto jefe del reino y minero incansable. Responsable de la Base Principal, el Faro Esmeralda y las principales granjas automáticas de recursos.',
        stats: {
          bloquesMinados: 482194,
          bloquesColocados: 312984,
          diamantes: 421,
          muertes: 18,
          distanciaKm: 1248,
          combatesPvP: 27,
          horasJugadas: 342
        },
        equipo: [
          { nombre: 'Pico de Netherita Solar', tipo: 'Herramienta', rareza: 'Mítico', encantamiento: 'Eficiencia V · Fortuna III' },
          { nombre: 'Espada Filo Esmeralda', tipo: 'Arma', rareza: 'Épico', encantamiento: 'Filo V · Saqueo III' },
          { nombre: 'Pechera del Guardián', tipo: 'Armadura', rareza: 'Épico', encantamiento: 'Protección IV · Irrompibilidad III' },
          { nombre: 'Élitros Dorados', tipo: 'Movilidad', rareza: 'Legendario', encantamiento: 'Reparación · Irrompibilidad III' },
          { nombre: 'Tótem de la Inmortalidad', tipo: 'Reliquia', rareza: 'Raro', encantamiento: 'Vínculo Vital' },
          { nombre: 'Pala Sísmica de Cuarzo', tipo: 'Herramienta', rareza: 'Raro', encantamiento: 'Eficiencia V · Toque de Seda' }
        ],
        construcciones: [
          { nombre: 'Base Principal', dimension: 'Overworld', x: 120, y: 72, z: -85, estado: 'Completa' },
          { nombre: 'Faro Esmeralda', dimension: 'Overworld', x: 148, y: 112, z: -60, estado: 'Activo (Nivel 4)' },
          { nombre: 'Granja de Hierro', dimension: 'Overworld', x: -45, y: 68, z: 210, estado: 'Producción óptima' }
        ],
        logrosDesbloqueados: [
          'logro-arquitecto',
          'logro-corazon-diamante',
          'logro-faro-supremo',
          'logro-primer-portal',
          'logro-cazador-wither',
          'logro-maestro-redstone'
        ]
      },
      {
        id: 'vancorbus',
        nombre: 'vancorbus',
        rol: 'Explorador · Aventurero',
        colores: {
          primary: '#00D9FF',
          secondary: '#2563EB',
          cls: 'p-vancorbus'
        },
        nivel: 71,
        xp: 28900,
        xpMax: 45000,
        puntos: 6800,
        monedas: 1820,
        enLinea: true,
        ultimaConexion: 'En línea ahora',
        bio: 'Cartógrafo y navegante de biomas lejanos. Conectó todas las regiones del servidor mediante la Red de Portales del Nether y el Puerto Cian.',
        stats: {
          bloquesMinados: 294510,
          bloquesColocados: 186420,
          diamantes: 318,
          muertes: 24,
          distanciaKm: 2840,
          combatesPvP: 34,
          horasJugadas: 289
        },
        equipo: [
          { nombre: 'Tridente Corriente Cian', tipo: 'Arma', rareza: 'Legendario', encantamiento: 'Propulsión III · Lealtad III' },
          { nombre: 'Arco Horizonte Azul', tipo: 'Arma', rareza: 'Épico', encantamiento: 'Poder V · Infinidad' },
          { nombre: 'Botas Caminante Glacial', tipo: 'Armadura', rareza: 'Épico', encantamiento: 'Paso Helado II · Caída de Pluma IV' },
          { nombre: 'Élitros Tormenta', tipo: 'Movilidad', rareza: 'Legendario', encantamiento: 'Reparación · Irrompibilidad III' },
          { nombre: 'Brújula Astral', tipo: 'Utilidad', rareza: 'Raro', encantamiento: 'Rastreo de Biomas' },
          { nombre: 'Pico de Cuarzo Abisal', tipo: 'Herramienta', rareza: 'Épico', encantamiento: 'Eficiencia IV · Toque de Seda' }
        ],
        construcciones: [
          { nombre: 'Puerto Cian', dimension: 'Overworld', x: -380, y: 64, z: 140, estado: 'Completa' },
          { nombre: 'Red de Portales', dimension: 'Nether', x: 15, y: 118, z: -12, estado: '6 rutas activas' },
          { nombre: 'Observatorio Norte', dimension: 'Overworld', x: 420, y: 148, z: -390, estado: 'Completa' }
        ],
        logrosDesbloqueados: [
          'logro-cartografo',
          'logro-primer-portal',
          'logro-cazador-wither',
          'logro-senor-mares',
          'logro-explorador-end'
        ]
      },
      {
        id: 'elriddd',
        nombre: 'elriddd',
        rol: 'Logros · Retos',
        colores: {
          primary: '#812BFF',
          secondary: '#E84BFF',
          cls: 'p-elriddd'
        },
        nivel: 64,
        xp: 21400,
        xpMax: 40000,
        puntos: 5420,
        monedas: 1640,
        enLinea: false,
        ultimaConexion: 'Visto hace 2h',
        bio: 'Maestro de encantamientos, cazador de logros imposibles y guardián del End. Lidera las incursiones a fortalezas y retos semanales.',
        stats: {
          bloquesMinados: 218340,
          bloquesColocados: 164890,
          diamantes: 276,
          muertes: 14,
          distanciaKm: 1690,
          combatesPvP: 49,
          horasJugadas: 245
        },
        equipo: [
          { nombre: 'Espada Vacío Púrpura', tipo: 'Arma', rareza: 'Mítico', encantamiento: 'Filo V · Aspecto Ígneo II' },
          { nombre: 'Casco Visión del End', tipo: 'Armadura', rareza: 'Épico', encantamiento: 'Protección IV · Respiración III' },
          { nombre: 'Ballesta Nova Magenta', tipo: 'Arma', rareza: 'Épico', encantamiento: 'Multidisparo · Carga Rápida III' },
          { nombre: 'Grimorio de Encantamientos', tipo: 'Reliquia', rareza: 'Legendario', encantamiento: 'Sabiduría Arcana' },
          { nombre: 'Pico Amatista Veloz', tipo: 'Herramienta', rareza: 'Épico', encantamiento: 'Eficiencia V · Reparación' },
          { nombre: 'Élitros del Dragón', tipo: 'Movilidad', rareza: 'Mítico', encantamiento: 'Reparación · Irrompibilidad III' }
        ],
        construcciones: [
          { nombre: 'Ciudadela del End', dimension: 'The End', x: 95, y: 66, z: -110, estado: 'En expansión' },
          { nombre: 'Templo Púrpura', dimension: 'Overworld', x: -210, y: 82, z: -260, estado: 'Completa' },
          { nombre: 'Torre de Encantamientos', dimension: 'Overworld', x: 64, y: 96, z: 155, estado: 'Nivel 30 activo' }
        ],
        logrosDesbloqueados: [
          'logro-explorador-end',
          'logro-cazador-wither',
          'logro-maestro-encantamientos',
          'logro-duelista-arcano',
          'logro-primer-portal'
        ]
      }
    ],

    actividad7Dias: [
      { dia: 'Lun', minados: 14200, colocados: 9400, combates: 18, muertes: 2 },
      { dia: 'Mar', minados: 18900, colocados: 12100, combates: 24, muertes: 1 },
      { dia: 'Mié', minados: 11500, colocados: 8700, combates: 14, muertes: 3 },
      { dia: 'Jue', minados: 22400, colocados: 15800, combates: 31, muertes: 2 },
      { dia: 'Vie', minados: 26800, colocados: 19200, combates: 29, muertes: 1 },
      { dia: 'Sáb', minados: 34500, colocados: 24900, combates: 46, muertes: 4 },
      { dia: 'Dom', minados: 29100, colocados: 21400, combates: 38, muertes: 2 }
    ],

    rankingsPorCategoria: {
      General: [
        { playerId: 'Pacman26', valor: 9450, etiqueta: '9.450 pts', delta: '+320' },
        { playerId: 'vancorbus', valor: 6800, etiqueta: '6.800 pts', delta: '+210' },
        { playerId: 'elriddd', valor: 5420, etiqueta: '5.420 pts', delta: '+185' }
      ],
      Minería: [
        { playerId: 'Pacman26', valor: 482194, etiqueta: '482.194 bloques', delta: '+12.4K' },
        { playerId: 'vancorbus', valor: 294510, etiqueta: '294.510 bloques', delta: '+7.8K' },
        { playerId: 'elriddd', valor: 218340, etiqueta: '218.340 bloques', delta: '+5.1K' }
      ],
      Construcción: [
        { playerId: 'Pacman26', valor: 312984, etiqueta: '312.984 bloques', delta: '+9.2K' },
        { playerId: 'vancorbus', valor: 186420, etiqueta: '186.420 bloques', delta: '+4.6K' },
        { playerId: 'elriddd', valor: 164890, etiqueta: '164.890 bloques', delta: '+3.9K' }
      ],
      Exploración: [
        { playerId: 'vancorbus', valor: 2840, etiqueta: '2.840 km', delta: '+142 km' },
        { playerId: 'elriddd', valor: 1690, etiqueta: '1.690 km', delta: '+68 km' },
        { playerId: 'Pacman26', valor: 1248, etiqueta: '1.248 km', delta: '+45 km' }
      ],
      Combate: [
        { playerId: 'elriddd', valor: 49, etiqueta: '49 victorias', delta: '+6' },
        { playerId: 'vancorbus', valor: 34, etiqueta: '34 victorias', delta: '+4' },
        { playerId: 'Pacman26', valor: 27, etiqueta: '27 victorias', delta: '+3' }
      ],
      Logros: [
        { playerId: 'Pacman26', valor: 6, etiqueta: '6 / 8 logros', delta: '+1' },
        { playerId: 'vancorbus', valor: 5, etiqueta: '5 / 8 logros', delta: '+1' },
        { playerId: 'elriddd', valor: 5, etiqueta: '5 / 8 logros', delta: '+2' }
      ],
      Coleccionables: [
        { playerId: 'Pacman26', valor: 421, etiqueta: '421 diamantes', delta: '+18' },
        { playerId: 'vancorbus', valor: 318, etiqueta: '318 diamantes', delta: '+11' },
        { playerId: 'elriddd', valor: 276, etiqueta: '276 diamantes', delta: '+9' }
      ]
    },

    mapaMundo: {
      pois: [
        {
          id: 'poi-base-principal',
          nombre: 'Base Principal',
          tipo: 'base',
          x: 120,
          y: 72,
          z: -85,
          mapX: 500,
          mapY: 275,
          autor: 'Pacman26',
          dimension: 'Overworld',
          descripcion: 'Ciudadela central amurallada con almacén automático y sala de trofeos.'
        },
        {
          id: 'poi-faro-esmeralda',
          nombre: 'Faro Esmeralda',
          tipo: 'construccion',
          x: 148,
          y: 112,
          z: -60,
          mapX: 548,
          mapY: 245,
          autor: 'Pacman26',
          dimension: 'Overworld',
          descripcion: 'Faro cuádruple de esmeraldas que otorga Prisa II y Regeneración en toda la capital.'
        },
        {
          id: 'poi-granja-hierro',
          nombre: 'Granja de Hierro',
          tipo: 'granja',
          x: -45,
          y: 68,
          z: 210,
          mapX: 420,
          mapY: 385,
          autor: 'Pacman26',
          dimension: 'Overworld',
          descripcion: 'Complejo de 4 módulos capaz de generar 1.400 lingotes de hierro por hora.'
        },
        {
          id: 'poi-puerto-cian',
          nombre: 'Puerto Cian',
          tipo: 'construccion',
          x: -380,
          y: 64,
          z: 140,
          mapX: 215,
          mapY: 345,
          autor: 'vancorbus',
          dimension: 'Overworld',
          descripcion: 'Muelle oceánico iluminado con linternas marinas y barcos exploradores.'
        },
        {
          id: 'poi-observatorio',
          nombre: 'Observatorio Norte',
          tipo: 'construccion',
          x: 420,
          y: 148,
          z: -390,
          mapX: 740,
          mapY: 118,
          autor: 'vancorbus',
          dimension: 'Overworld',
          descripcion: 'Cúpula astronómica en la cumbre nevada con telescopio y mapa estelar.'
        },
        {
          id: 'poi-portal-central',
          nombre: 'Portal del Nether Central',
          tipo: 'portal',
          x: 92,
          y: 65,
          z: -98,
          mapX: 472,
          mapY: 242,
          autor: 'vancorbus',
          dimension: 'Overworld',
          descripcion: 'Nexo principal de obsidiana llorosa conectado a la Red de Portales.'
        },
        {
          id: 'poi-templo-purpura',
          nombre: 'Templo Púrpura',
          tipo: 'construccion',
          x: -210,
          y: 82,
          z: -260,
          mapX: 305,
          mapY: 165,
          autor: 'elriddd',
          dimension: 'Overworld',
          descripcion: 'Santuario de amatista y bloques de purpur dedicado a reliquias del End.'
        },
        {
          id: 'poi-aldea-cristal',
          nombre: 'Aldea del Valle Cristal',
          tipo: 'aldea',
          x: 290,
          y: 67,
          z: 180,
          mapX: 675,
          mapY: 365,
          autor: 'Pacman26',
          dimension: 'Overworld',
          descripcion: 'Aldea fortificada con 18 aldeanos bibliotecarios y herreros maestros.'
        },
        {
          id: 'poi-mina-profunda',
          nombre: 'Mina Profunda Y-54',
          tipo: 'mina',
          x: -140,
          y: -54,
          z: 35,
          mapX: 360,
          mapY: 295,
          autor: 'Pacman26',
          dimension: 'Overworld',
          descripcion: 'Excavación en pizarra profunda con túneles de 3x3 ricos en diamantes y redstone.'
        },
        {
          id: 'poi-portal-end',
          nombre: 'Fortaleza Portal del End',
          tipo: 'portal',
          x: 680,
          y: 42,
          z: 260,
          mapX: 835,
          mapY: 418,
          autor: 'elriddd',
          dimension: 'Overworld',
          descripcion: 'Acceso asegurado al End con estación de pociones y camas de respaldo.'
        }
      ],
      jugadores: [
        { playerId: 'Pacman26', x: 126, y: 74, z: -82, mapX: 508, mapY: 278, dimension: 'Overworld', actividad: 'Ampliando almacén' },
        { playerId: 'vancorbus', x: -365, y: 66, z: 132, mapX: 226, mapY: 332, dimension: 'Overworld', actividad: 'Cartografiando costa oeste' },
        { playerId: 'elriddd', x: -205, y: 84, z: -255, mapX: 315, mapY: 175, dimension: 'Overworld', actividad: 'Última pos.: Templo Púrpura' }
      ]
    },

    misiones: [
      {
        id: 'mis-diamantes-dia',
        titulo: 'Fiebre del Diamante',
        descripcion: 'Mina 24 menas de diamante en pizarra profunda (Y -54).',
        categoria: 'Diarias',
        progreso: 24,
        meta: 24,
        xp: 650,
        recompensaPuntos: 180,
        recompensaMonedas: 120,
        dificultad: 'Normal',
        completada: true,
        reclamada: false,
        asignadoA: 'Pacman26'
      },
      {
        id: 'mis-patrulla-nocturna',
        titulo: 'Centinela del Crepúsculo',
        descripcion: 'Derrota a 30 mobs hostiles durante la noche sin sufrir muertes.',
        categoria: 'Combate',
        progreso: 22,
        meta: 30,
        xp: 500,
        recompensaPuntos: 150,
        recompensaMonedas: 95,
        dificultad: 'Normal',
        completada: false,
        reclamada: false,
        asignadoA: 'elriddd'
      },
      {
        id: 'mis-torre-faro',
        titulo: 'Arquitecto de Luz',
        descripcion: 'Coloca 1.500 bloques de construcción en la expansión de la Base Principal.',
        categoria: 'Construcción',
        progreso: 1500,
        meta: 1500,
        xp: 900,
        recompensaPuntos: 260,
        recompensaMonedas: 180,
        dificultad: 'Difícil',
        completada: true,
        reclamada: false,
        asignadoA: 'Pacman26'
      },
      {
        id: 'mis-rutas-nether',
        titulo: 'Rutas del Nether',
        descripcion: 'Recorre 15 km en bote sobre hielo azul por la Red de Portales.',
        categoria: 'Exploración',
        progreso: 12,
        meta: 15,
        xp: 750,
        recompensaPuntos: 220,
        recompensaMonedas: 150,
        dificultad: 'Normal',
        completada: false,
        reclamada: false,
        asignadoA: 'vancorbus'
      },
      {
        id: 'mis-semanal-hierro',
        titulo: 'Industria Craftiana',
        descripcion: 'Produce 2.500 lingotes de hierro en la granja cooperativa.',
        categoria: 'Semanales',
        progreso: 2150,
        meta: 2500,
        xp: 1400,
        recompensaPuntos: 400,
        recompensaMonedas: 300,
        dificultad: 'Difícil',
        completada: false,
        reclamada: false,
        asignadoA: 'Pacman26'
      },
      {
        id: 'mis-epica-dragon',
        titulo: 'Caída del Dragón del End',
        descripcion: 'Participa en la expedición y destruye al menos 3 Cristales del End.',
        categoria: 'Épicas',
        progreso: 3,
        meta: 3,
        xp: 2500,
        recompensaPuntos: 750,
        recompensaMonedas: 550,
        dificultad: 'Épica',
        completada: true,
        reclamada: true,
        asignadoA: 'elriddd'
      },
      {
        id: 'mis-mineria-netherita',
        titulo: 'Corazón de Netherita',
        descripcion: 'Encuentra 12 fragmentos de escombros ancestrales en el Nether.',
        categoria: 'Minería',
        progreso: 9,
        meta: 12,
        xp: 1200,
        recompensaPuntos: 340,
        recompensaMonedas: 240,
        dificultad: 'Difícil',
        completada: false,
        reclamada: false,
        asignadoA: 'Pacman26'
      },
      {
        id: 'mis-secreta-amatista',
        titulo: 'Susurro de Amatista',
        descripcion: 'Descubre una geoda oculta bajo el Puerto Cian y toca 7 cristales.',
        categoria: 'Secretas',
        progreso: 7,
        meta: 7,
        xp: 1600,
        recompensaPuntos: 480,
        recompensaMonedas: 360,
        dificultad: 'Secreta',
        completada: true,
        reclamada: false,
        asignadoA: 'vancorbus'
      }
    ],

    logros: {
      catalogo: [
        {
          id: 'logro-arquitecto',
          nombre: 'Gran Arquitecto',
          descripcion: 'Coloca más de 250.000 bloques en el mundo principal.',
          categoria: 'Construcción',
          rareza: 'Legendario',
          puntos: 500,
          icono: 'bloque',
          desbloqueadoPor: ['Pacman26']
        },
        {
          id: 'logro-corazon-diamante',
          nombre: 'Corazón de Diamante',
          descripcion: 'Acumula 400 diamantes extraídos en supervivencia pura.',
          categoria: 'Minería',
          rareza: 'Épico',
          puntos: 350,
          icono: 'diamante',
          desbloqueadoPor: ['Pacman26']
        },
        {
          id: 'logro-faro-supremo',
          nombre: 'Faro Supremo',
          descripcion: 'Activa una pirámide de faro completa de 164 bloques.',
          categoria: 'Construcción',
          rareza: 'Legendario',
          puntos: 450,
          icono: 'rayo',
          desbloqueadoPor: ['Pacman26']
        },
        {
          id: 'logro-primer-portal',
          nombre: 'Viajero Dimensional',
          descripcion: 'Cruza por primera vez un portal encendido hacia el Nether.',
          categoria: 'Exploración',
          rareza: 'Común',
          puntos: 150,
          icono: 'portal',
          desbloqueadoPor: ['Pacman26', 'vancorbus', 'elriddd']
        },
        {
          id: 'logro-cartografo',
          nombre: 'Cartógrafo del Reino',
          descripcion: 'Recorre más de 2.000 km explorando biomas y océanos.',
          categoria: 'Exploración',
          rareza: 'Legendario',
          puntos: 500,
          icono: 'brujula',
          desbloqueadoPor: ['vancorbus']
        },
        {
          id: 'logro-cazador-wither',
          nombre: 'Cazador de Wither',
          descripcion: 'Derrota al Wither Boss en equipo y reclama la estrella.',
          categoria: 'Combate',
          rareza: 'Épico',
          puntos: 400,
          icono: 'calavera',
          desbloqueadoPor: ['Pacman26', 'vancorbus', 'elriddd']
        },
        {
          id: 'logro-explorador-end',
          nombre: 'Conquistador del End',
          descripcion: 'Cruza las islas exteriores del End y obtén unos Élitros.',
          categoria: 'Exploración',
          rareza: 'Épico',
          puntos: 380,
          icono: 'corona',
          desbloqueadoPor: ['vancorbus', 'elriddd']
        },
        {
          id: 'logro-maestro-encantamientos',
          nombre: 'Sabio Arcano',
          descripcion: 'Alcanza el nivel 30 en la Torre de Encantamientos y crea un ítem mítico.',
          categoria: 'Logros',
          rareza: 'Épico',
          puntos: 320,
          icono: 'espada',
          desbloqueadoPor: ['elriddd']
        },
        {
          id: 'logro-maestro-redstone',
          nombre: 'Ingeniero Neón',
          descripcion: 'Automatiza una granja de hierro y almacén con tolvas.',
          categoria: 'Construcción',
          rareza: 'Raro',
          puntos: 280,
          icono: 'pico',
          desbloqueadoPor: ['Pacman26']
        },
        {
          id: 'logro-senor-mares',
          nombre: 'Señor de los Mares',
          descripcion: 'Conquista un monumento oceánico con tridente.',
          categoria: 'Exploración',
          rareza: 'Raro',
          puntos: 260,
          icono: 'escudo',
          desbloqueadoPor: ['vancorbus']
        },
        {
          id: 'logro-duelista-arcano',
          nombre: 'Duelista Imparable',
          descripcion: 'Consigue 45 victorias en combates y retos del servidor.',
          categoria: 'Combate',
          rareza: 'Épico',
          puntos: 350,
          icono: 'espada',
          desbloqueadoPor: ['elriddd']
        }
      ],
      recientes: [
        { logroId: 'logro-faro-supremo', playerId: 'Pacman26', hace: 'Hace 3 horas' },
        { logroId: 'logro-cartografo', playerId: 'vancorbus', hace: 'Ayer' },
        { logroId: 'logro-duelista-arcano', playerId: 'elriddd', hace: 'Hace 2 días' }
      ]
    },

    mundos: [
      {
        id: 'overworld',
        nombre: 'Overworld',
        subtitulo: 'Tierra Central Craftiana',
        descripcion: 'Dimensión principal de clima templado, océanos cian y grandes cordilleras donde se alzan la Base Principal, el Faro Esmeralda y el Puerto Cian.',
        estado: 'Activo · Seguro',
        peligro: 'Moderado',
        color: '#36E879',
        recursos: ['Diamante', 'Esmeralda', 'Hierro', 'Amatista', 'Cobre'],
        construcciones: ['Base Principal', 'Faro Esmeralda', 'Granja de Hierro', 'Puerto Cian', 'Observatorio Norte', 'Templo Púrpura'],
        stats: {
          bloquesExplorados: '4.8M',
          portalesActivos: 4,
          jefesDerrotados: 3,
          biomasDescubiertos: '34 / 42'
        }
      },
      {
        id: 'nether',
        nombre: 'Nether',
        subtitulo: 'Autopista Carmesí',
        descripcion: 'Reino volcánico dominado por lagos de lava, fortalezas antiguas y la Red de Portales sobre hielo azul que conecta todo el servidor en segundos.',
        estado: 'Activo · Hostil',
        peligro: 'Alto',
        color: '#FFBF35',
        recursos: ['Escombros Ancestrales', 'Cuarzo', 'Piedra Luminosa', 'Vara de Blaze', 'Oro'],
        construcciones: ['Red de Portales', 'Búnker de Basalto', 'Granja de Blaze'],
        stats: {
          bloquesExplorados: '1.6M',
          portalesActivos: 6,
          jefesDerrotados: 5,
          biomasDescubiertos: '5 / 5'
        }
      },
      {
        id: 'the-end',
        nombre: 'The End',
        subtitulo: 'Vacío de Obsidiana',
        descripcion: 'Archipiélago flotante suspendido en el vacío púrpura. Hogar de los pilares de obsidiana, las Ciudades del End y la próxima Expedición al End.',
        estado: 'Evento Próximo',
        peligro: 'Extremo',
        color: '#812BFF',
        recursos: ['Perla de Ender', 'Caparazón de Shulker', 'Élitros', 'Aliento de Dragón', 'Purpur'],
        construcciones: ['Ciudadela del End', 'Granja de Enderman', 'Plataforma de Llegada'],
        stats: {
          bloquesExplorados: '920K',
          portalesActivos: 2,
          jefesDerrotados: 2,
          biomasDescubiertos: '4 / 5'
        }
      }
    ],

    eventos: {
      proximos: [
        {
          id: 'evt-expedicion-end',
          titulo: 'Expedición al End',
          fecha: 'Sábado 20 Dic',
          hora: '21:00 CET',
          dimension: 'The End',
          dificultad: 'Épica',
          recompensa: '1.200 pts · Huevo de Dragón + 500 monedas',
          inscritos: ['Pacman26', 'vancorbus'],
          destacado: true,
          descripcion: 'Incursión cooperativa para reanimar y derrotar al Dragón del End, desbloquear nuevas islas exteriores y recolectar Élitros.'
        },
        {
          id: 'evt-defensa-base',
          titulo: 'Defensa de la Base',
          fecha: 'Domingo 21 Dic',
          hora: '19:30 CET',
          dimension: 'Overworld',
          dificultad: 'Difícil',
          recompensa: '750 pts · Estandarte Guardián + 300 monedas',
          inscritos: ['Pacman26', 'elriddd'],
          destacado: false,
          descripcion: 'Oleadas de invasiones saqueadoras de nivel V frente a las murallas de la Base Principal.'
        },
        {
          id: 'evt-reto-construccion',
          titulo: 'Reto de Construcción',
          fecha: 'Miércoles 24 Dic',
          hora: '18:00 CET',
          dimension: 'Overworld',
          dificultad: 'Creativo',
          recompensa: '600 pts · Trofeo Arquitecto + 250 monedas',
          inscritos: ['Pacman26', 'vancorbus', 'elriddd'],
          destacado: false,
          descripcion: 'Construye en 90 minutos un pabellón neón temático junto al Puerto Cian usando solo materiales recolectados.'
        },
        {
          id: 'evt-caceria-wither',
          titulo: 'Cacería de Wither',
          fecha: 'Sábado 27 Dic',
          hora: '22:00 CET',
          dimension: 'Nether',
          dificultad: 'Extrema',
          recompensa: '1.000 pts · Estrella del Nether + 450 monedas',
          inscritos: ['elriddd'],
          destacado: false,
          descripcion: 'Invocación doble de Wither en la cámara de obsidiana profunda bajo la Red de Portales.'
        }
      ],
      pasados: [
        {
          id: 'evt-past-1',
          titulo: 'Inauguración del Faro Esmeralda',
          fecha: '10 Dic',
          ganador: 'Pacman26',
          resumen: 'Se encendió el faro cuádruple tras reunir 164 bloques de esmeralda.'
        },
        {
          id: 'evt-past-2',
          titulo: 'Regata del Puerto Cian',
          fecha: '04 Dic',
          ganador: 'vancorbus',
          resumen: 'Carrera de botes sobre hielo azul a través de 4 biomas conectados.'
        },
        {
          id: 'evt-past-3',
          titulo: 'Torneo Arcano Nocturno',
          fecha: '28 Nov',
          ganador: 'elriddd',
          resumen: 'Duelo táctico con ballestas y pociones en el Templo Púrpura.'
        }
      ],
      calendario: [
        { dia: 18, etiqueta: 'Preparación End', tipo: 'info' },
        { dia: 20, etiqueta: 'Expedición al End', tipo: 'epico' },
        { dia: 21, etiqueta: 'Defensa de la Base', tipo: 'combate' },
        { dia: 24, etiqueta: 'Reto de Construcción', tipo: 'construccion' },
        { dia: 27, etiqueta: 'Cacería de Wither', tipo: 'epico' }
      ]
    },

    tienda: [
      {
        id: 'shop-capa-esmeralda',
        nombre: 'Capa Faro Esmeralda',
        categoria: 'Cosméticos',
        tipo: 'capa',
        color: '#36E879',
        descripcion: 'Capa tejida con destellos verdes y borde dorado del reino.',
        precio: 650,
        rareza: 'Épico',
        comprado: true,
        equipado: true
      },
      {
        id: 'shop-capa-vacio',
        nombre: 'Capa Horizonte Púrpura',
        categoria: 'Cosméticos',
        tipo: 'capa',
        color: '#812BFF',
        descripcion: 'Manto dimensional con runas flotantes de obsidiana.',
        precio: 850,
        rareza: 'Legendario',
        comprado: false,
        equipado: false
      },
      {
        id: 'shop-mascota-zorro',
        nombre: 'Zorro Neón Pixelado',
        categoria: 'Mascotas',
        tipo: 'mascota',
        color: '#FFBF35',
        descripcion: 'Compañero zorro ártico/dorado que te sigue por el Overworld.',
        precio: 950,
        rareza: 'Legendario',
        comprado: false,
        equipado: false
      },
      {
        id: 'shop-mascota-ajolote',
        nombre: 'Ajolote Cian Brillante',
        categoria: 'Mascotas',
        tipo: 'mascota',
        color: '#00D9FF',
        descripcion: 'Pequeño guardián acuático con aura luminiscente azul.',
        precio: 720,
        rareza: 'Épico',
        comprado: true,
        equipado: false
      },
      {
        id: 'shop-efecto-estelar',
        nombre: 'Aura Estelar Cian',
        categoria: 'Efectos',
        tipo: 'particulas',
        color: '#00D9FF',
        descripcion: 'Estela de partículas neón al caminar o volar con élitros.',
        precio: 540,
        rareza: 'Raro',
        comprado: false,
        equipado: false
      },
      {
        id: 'shop-efecto-dragon',
        nombre: 'Chispas del Dragón',
        categoria: 'Efectos',
        tipo: 'particulas',
        color: '#E84BFF',
        descripcion: 'Anillo de partículas magenta al derrotar enemigos o saltar.',
        precio: 780,
        rareza: 'Épico',
        comprado: false,
        equipado: false
      },
      {
        id: 'shop-titulo-craftiano',
        nombre: 'Título: Último Craftiano',
        categoria: 'Títulos',
        tipo: 'titulo',
        color: '#FFBF35',
        descripcion: 'Insignia dorada exclusiva junto a tu nombre en el tabulador.',
        precio: 1100,
        rareza: 'Mítico',
        comprado: false,
        equipado: false
      },
      {
        id: 'shop-utilidad-brujula',
        nombre: 'Brújula de Retorno',
        categoria: 'Utilidades',
        tipo: 'utilidad',
        color: '#36E879',
        descripcion: 'Marca automáticamente tu última base visitada en el mapa.',
        precio: 400,
        rareza: 'Raro',
        comprado: true,
        equipado: true
      }
    ],

    wiki: [
      {
        id: 'wiki-inicio',
        titulo: 'Primeros Pasos en The Last Craftian',
        categoria: 'Inicio',
        autor: 'Pacman26',
        lecturaMin: 3,
        resumen: 'Todo lo necesario para orientarte en la Base Principal, reclamar tu zona y conectarte a la Red de Portales.',
        secciones: [
          {
            subtitulo: 'Llegada a la Base Principal',
            contenido: 'Al entrar al servidor aparecerás en la plaza del Faro Esmeralda (X: 120, Z: -85). Allí encontrarás cofres comunitarios iniciales, mesas de trabajo y el mapa mural.',
            tip: 'Usa /spawn o sigue los faroles cian para volver siempre a la capital.'
          },
          {
            subtitulo: 'Normas de Convivencia',
            contenido: 'Somos un grupo de 3 jugadores cooperativos: Pacman26, vancorbus y elriddd. Respeta los almacenes etiquetados y replanta siempre los árboles cerca de la base.',
            tip: 'Activa las misiones diarias antes de bajar a minar para duplicar tus puntos.'
          }
        ]
      },
      {
        id: 'wiki-construccion',
        titulo: 'Guía de Estilo Neón & Fantasía Medieval',
        categoria: 'Construcción',
        autor: 'Pacman26',
        lecturaMin: 5,
        resumen: 'Paletas recomendadas de piedra negra, prismarina, amatista y faroles del alma para mantener la estética del reino.',
        secciones: [
          {
            subtitulo: 'Paleta de Bloques',
            contenido: 'Combina pizarra profunda pulida con detalles de cobre oxidado, linternas del alma cian y bloques de amatista para iluminar torres y murallas.',
            tip: 'Oculta bloques de luz marina bajo alfombras o losas para iluminación limpia sin antorchas.'
          }
        ]
      },
      {
        id: 'wiki-granjas',
        titulo: 'Granja de Hierro y Aldeanos Eficientes',
        categoria: 'Granjas',
        autor: 'Pacman26',
        lecturaMin: 4,
        resumen: 'Cómo operar la Granja de Hierro del sur y optimizar los intercambios con bibliotecarios.',
        secciones: [
          {
            subtitulo: 'Mantenimiento de Módulos',
            contenido: 'La granja cuenta con 4 cápsulas de aldeanos y un zombi con etiqueta de nombre. No acerques otros aldeanos en un radio de 64 bloques.',
            tip: 'Lleva bloques de hierro al almacén central usando la vía del Nether.'
          }
        ]
      },
      {
        id: 'wiki-redstone',
        titulo: 'Red de Portales y Almacén Automático',
        categoria: 'Redstone',
        autor: 'vancorbus',
        lecturaMin: 6,
        resumen: 'Explicación técnica de los clasificadores de ítems con tolvas y las coordenadas 1:8 en el Nether.',
        secciones: [
          {
            subtitulo: 'Cálculo de Portales',
            contenido: 'Divide las coordenadas X y Z del Overworld entre 8 para ubicar el portal correspondiente en el techo de piedra base del Nether (Y: 118).',
            tip: 'Usa botes sobre hielo azul para viajar a más de 70 bloques por segundo.'
          }
        ]
      },
      {
        id: 'wiki-encantamientos',
        titulo: 'Combinación Óptima de Encantamientos',
        categoria: 'Encantamientos',
        autor: 'elriddd',
        lecturaMin: 5,
        resumen: 'Orden exacto en el yunque para evitar el límite de "Demasiado caro" en herramientas de netherita.',
        secciones: [
          {
            subtitulo: 'Orden en Yunque',
            contenido: 'Combina siempre libros de a pares (árbol binario) antes de aplicarlos al pico o espada. Prioriza Reparación y Eficiencia V.',
            tip: 'La Torre de Encantamientos de elriddd tiene los 15 libreros calibrados para nivel 30.'
          }
        ]
      },
      {
        id: 'wiki-comandos',
        titulo: 'Comandos Útiles del Servidor',
        categoria: 'Comandos',
        autor: 'vancorbus',
        lecturaMin: 2,
        resumen: 'Lista rápida de comandos permitidos para teletransporte a base, coordenadas y estado de TPS.',
        secciones: [
          {
            subtitulo: 'Atajos de Jugador',
            contenido: '/home (regresa a tu cama), /coords (comparte tu ubicación en el chat), /tps (muestra rendimiento del servidor) y /msg <jugador> para mensajes privados.',
            tip: 'Pulsa F3 + G para ver los bordes de chunk al planificar granjas.'
          }
        ]
      },
      {
        id: 'wiki-trucos',
        titulo: 'Trucos de Minería en Capa Y -54',
        categoria: 'Trucos',
        autor: 'elriddd',
        lecturaMin: 3,
        resumen: 'Técnicas de túneles con trampilla (1x1) y uso de pociones de visión nocturna para encontrar diamantes más rápido.',
        secciones: [
          {
            subtitulo: 'Minería 1x1 con Trampilla',
            contenido: 'Coloca una trampilla a la altura de la cabeza y ciérrala para entrar en modo gateo. Así minas 1 bloque en lugar de 2 y expones 4 caras por cada avance.',
            tip: 'Lleva siempre un cubo de agua y un tótem en la mano secundaria.'
          }
        ]
      }
    ],

    reglas: [
      { id: 'reg-1', titulo: 'Respeto entre Craftianos', desc: 'Cero robo de cofres personales o destrucción de construcciones ajenas.' },
      { id: 'reg-2', titulo: 'PvP Consensuado', desc: 'Los duelos PvP solo se realizan en arenas o eventos acordados por los 3 jugadores.' },
      { id: 'reg-3', titulo: 'Granjas Responsables', desc: 'Apaga los relojes de redstone que no estén en uso para mantener el servidor a 20.0 TPS.' },
      { id: 'reg-4', titulo: 'Estética del Reino', desc: 'No dejes árboles flotando ni torres de tierra temporales sin retirar.' }
    ],

    notificaciones: [
      {
        id: 'notif-1',
        titulo: 'Misión completada',
        mensaje: 'Pacman26 completó "Fiebre del Diamante" (+650 XP).',
        tipo: 'success',
        tiempo: 'Hace 5 min',
        leida: false
      },
      {
        id: 'notif-2',
        titulo: 'Evento próximo',
        mensaje: 'Expedición al End comienza este Sábado a las 21:00 CET.',
        tipo: 'info',
        tiempo: 'Hace 35 min',
        leida: false
      },
      {
        id: 'notif-3',
        titulo: 'Nuevo logro desbloqueado',
        mensaje: 'vancorbus obtuvo "Cartógrafo del Reino" (+500 pts).',
        tipo: 'info',
        tiempo: 'Ayer',
        leida: true
      }
    ],
    rey_minero: {
      rey: { id: 'Pacman26', apodo: 'Pacman26', puntos: 1840 },
      tabla: [
        { posicion: 1, id: 'Pacman26', apodo: 'Pacman26', puntos: 1840 },
        { posicion: 2, id: 'vancorbus', apodo: 'vancorbus', puntos: 1290 },
        { posicion: 3, id: 'elriddd', apodo: 'elriddd', puntos: 980 }
      ]
    },
    records: [
      { clave: 'most_deaths_in_day', nombre: 'Más muertes en un día', jugador: { id: 'elriddd', apodo: 'elriddd' }, valor: 9, unidad: 'deaths', valor_texto: '9 muertes', fecha: '2026-12-05' },
      { clave: 'longest_session', nombre: 'Sesión más larga', jugador: { id: 'vancorbus', apodo: 'vancorbus' }, valor: 19500, unidad: 'seconds', valor_texto: '5 h 25 min', fecha: '2026-12-12' },
      { clave: 'most_blocks_broken_in_day', nombre: 'Más bloques rotos en un día', jugador: { id: 'Pacman26', apodo: 'Pacman26' }, valor: 4210, unidad: 'blocks', valor_texto: '4.210 bloques', fecha: '2026-12-14' },
      { clave: 'most_mobs_killed_in_day', nombre: 'Más criaturas derrotadas en un día', jugador: { id: 'elriddd', apodo: 'elriddd' }, valor: 87, unidad: 'mobs', valor_texto: '87 criaturas', fecha: '2026-12-09' },
      { clave: 'first_boss_defeated', nombre: 'Primer jefe derrotado', jugador: { id: 'Pacman26', apodo: 'Pacman26' }, valor: 'ender_dragon', unidad: 'boss', valor_texto: 'Dragón del End', fecha: '2026-12-13' },
      { clave: 'longest_play_streak', nombre: 'Racha de juego más larga', jugador: { id: 'vancorbus', apodo: 'vancorbus' }, valor: 6, unidad: 'days', valor_texto: '6 días', fecha: '2026-12-08', hasta: '2026-12-13' }
    ],
    resumen_dia: {
      fecha: '2026-12-16',
      jugadores: ['Pacman26', 'vancorbus', 'elriddd'],
      entradas: 7,
      salidas: 5,
      muertes: [
        { jugador: 'elriddd', causa: 'Cayó en el vacío del End' },
        { jugador: 'vancorbus', causa: 'Emboscada de esqueletos' }
      ],
      logros: [
        { jugador: 'Pacman26', logro: 'Corazón de Diamante' },
        { jugador: 'vancorbus', logro: 'Cartógrafo del Reino' }
      ],
      frases: [
        'Los tres craftianos exploraron nuevas zonas.',
        'Pacman26 amplió la Base Principal con un faro esmeralda.'
      ]
    },
    tpHistorial: [],
    fuente: { real: false, actualizado: '' }
  };
}

function loadState() {
  const base = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return base;

    // Los jugadores no se restauran: pueden venir de data/servidor.json y no deben quedar guardados.
    const officialIds = ['Pacman26', 'vancorbus', 'elriddd'];
    if (officialIds.includes(saved.activePlayerId)) {
      base.activePlayerId = saved.activePlayerId;
    }
    if (Array.isArray(saved.misiones)) base.misiones = saved.misiones;
    if (Array.isArray(saved.tienda)) base.tienda = saved.tienda;
    if (saved.eventos && Array.isArray(saved.eventos.proximos)) {
      base.eventos.proximos = saved.eventos.proximos;
    }
    if (Array.isArray(saved.notificaciones)) base.notificaciones = saved.notificaciones;
    if (Array.isArray(saved.tpHistorial)) base.tpHistorial = saved.tpHistorial;
  } catch {
    // Si localStorage falla o está corrupto, usar estado inicial limpio
  }
  return base;
}

let state = loadState();
const listeners = new Set();

function persist() {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activePlayerId: state.activePlayerId,
        misiones: state.misiones,
        tienda: state.tienda,
        eventos: { proximos: state.eventos.proximos },
        notificaciones: state.notificaciones,
        tpHistorial: state.tpHistorial
      })
    );
  } catch {
    // Ignorar errores de cuota/privacidad
  }
}

function notify() {
  persist();
  for (const fn of listeners) {
    try {
      fn(state);
    } catch (err) {
      console.error('Error en suscriptor del store:', err);
    }
  }
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getPlayer(id) {
  return state.jugadores.find((j) => j.id === id) || null;
}

export function getActivePlayer() {
  return getPlayer(state.activePlayerId) || state.jugadores[0];
}

export function setActivePlayer(id) {
  const target = getPlayer(id);
  if (!target) return false;
  state.activePlayerId = target.id;
  notify();
  return true;
}

function pushNotification(titulo, mensaje, tipo = 'info') {
  state.notificaciones.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    titulo,
    mensaje,
    tipo,
    tiempo: 'Ahora mismo',
    leida: false
  });
  if (state.notificaciones.length > 20) {
    state.notificaciones.length = 20;
  }
}

export function reclamarMision(id) {
  if (!ACCIONES_ACTIVAS) return { ...PROXIMAMENTE_RES };
  const mision = state.misiones.find((m) => m.id === id);
  if (!mision) return { ok: false, reason: 'Misión no encontrada.' };
  if (!mision.completada) return { ok: false, reason: 'La misión aún no está completada.' };
  if (mision.reclamada) return { ok: false, reason: 'Recompensa ya reclamada.' };

  const player = getActivePlayer();
  mision.reclamada = true;
  player.xp += mision.xp;
  player.puntos += mision.recompensaPuntos;
  player.monedas += mision.recompensaMonedas || 0;

  while (player.xp >= player.xpMax) {
    player.xp -= player.xpMax;
    player.nivel += 1;
    player.xpMax = Math.round(player.xpMax * 1.1);
  }

  pushNotification(
    'Recompensa reclamada',
    `${player.nombre} recibió +${mision.xp} XP y +${mision.recompensaPuntos} pts por "${mision.titulo}".`,
    'success'
  );
  try {
    playSfx('achievement');
  } catch {
    // Ignorar si audio no está disponible
  }
  notify();
  return { ok: true, mision, player };
}

export function comprarItem(id) {
  if (!ACCIONES_ACTIVAS) return { ...PROXIMAMENTE_RES };
  const item = state.tienda.find((it) => it.id === id);
  if (!item) return { ok: false, reason: 'Ítem no encontrado.' };
  if (item.comprado) return { ok: false, reason: 'Este ítem ya forma parte de tu inventario.' };

  const player = getActivePlayer();
  if (player.monedas < item.precio) {
    return {
      ok: false,
      reason: `Monedas insuficientes (necesitas ${item.precio}, tienes ${player.monedas}).`
    };
  }

  player.monedas -= item.precio;
  item.comprado = true;
  pushNotification(
    'Compra realizada',
    `${player.nombre} adquirió "${item.nombre}" por ${item.precio} monedas.`,
    'success'
  );
  try {
    playSfx('achievement');
  } catch {
    // Ignorar si audio no está disponible
  }
  notify();
  return { ok: true, item, player };
}

export function equiparItem(id) {
  if (!ACCIONES_ACTIVAS) return { ...PROXIMAMENTE_RES };
  const item = state.tienda.find((it) => it.id === id);
  if (!item) return { ok: false, reason: 'Ítem no encontrado.' };
  if (!item.comprado) return { ok: false, reason: 'Debes comprar el ítem antes de equiparlo.' };

  const nextState = !item.equipado;
  if (nextState) {
    for (const other of state.tienda) {
      if (other.id !== item.id && other.categoria === item.categoria) {
        other.equipado = false;
      }
    }
  }
  item.equipado = nextState;

  const player = getActivePlayer();
  pushNotification(
    nextState ? 'Ítem equipado' : 'Ítem desequipado',
    `${player.nombre} ${nextState ? 'equipó' : 'desequipó'} "${item.nombre}".`,
    'info'
  );
  notify();
  return { ok: true, item, equipped: nextState };
}

export const TP_COST_PTS = 150;

export function solicitarTp(targetId, costo = TP_COST_PTS) {
  if (!ACCIONES_ACTIVAS) return { ...PROXIMAMENTE_RES };
  const player = getActivePlayer();
  const target = getPlayer(targetId);
  if (!player || !target) return { ok: false, reason: 'Jugador no encontrado.' };
  if (player.id === target.id) return { ok: false, reason: 'No puedes pedirte TP a ti mismo.' };
  if (player.puntos < costo) {
    return {
      ok: false,
      reason: `Puntos insuficientes (necesitas ${costo} pts, tienes ${player.puntos} pts).`
    };
  }

  player.puntos -= costo;
  const entry = {
    id: `tp-${Date.now()}`,
    de: player.id,
    a: target.id,
    costo,
    comando: `/tpa ${target.id}`,
    tiempo: 'Justo ahora'
  };
  state.tpHistorial = [entry, ...(state.tpHistorial || [])].slice(0, 8);

  pushNotification(
    'Solicitud de TP enviada',
    `${player.nombre} pidió TP a ${target.nombre} (-${costo} pts).`,
    'info'
  );
  try {
    playSfx('achievement');
  } catch {
    // Ignorar si audio no está disponible
  }
  notify();
  return { ok: true, entry, player, target };
}

export function apuntarseEvento(id) {
  if (!ACCIONES_ACTIVAS) return { ...PROXIMAMENTE_RES };
  const evt = state.eventos.proximos.find((e) => e.id === id);
  if (!evt) return { ok: false, reason: 'Evento no encontrado.' };

  const player = getActivePlayer();
  const idx = evt.inscritos.indexOf(player.id);
  let joined = false;

  if (idx === -1) {
    evt.inscritos.push(player.id);
    joined = true;
    pushNotification(
      'Inscripción confirmada',
      `${player.nombre} se apuntó a "${evt.titulo}".`,
      'success'
    );
  } else {
    evt.inscritos.splice(idx, 1);
    joined = false;
    pushNotification(
      'Inscripción cancelada',
      `${player.nombre} salió de "${evt.titulo}".`,
      'warning'
    );
  }

  notify();
  return { ok: true, evento: evt, joined };
}

export function marcarNotificacionLeida(id) {
  const n = state.notificaciones.find((item) => item.id === id);
  if (!n || n.leida) return;
  n.leida = true;
  notify();
}

export function marcarTodasLeidas() {
  let changed = false;
  for (const n of state.notificaciones) {
    if (!n.leida) {
      n.leida = true;
      changed = true;
    }
  }
  if (changed) notify();
}

/**
 * Intenta cargar data/servidor.json. Si existe y es valido, sustituye solo los
 * bloques que traiga (sin cambiar la forma del estado). Si falla, queda la demo.
 * Devuelve true si se aplicaron datos reales.
 */
export async function cargarDatosReales() {
  try {
    const ctl = new AbortController();
    const timer = window.setTimeout(() => ctl.abort(), 4000);
    let texto;
    try {
      const resp = await fetch(RUTA_DATOS_REALES, { cache: 'no-store', signal: ctl.signal });
      if (!resp.ok) return false;
      texto = await resp.text();
    } finally {
      window.clearTimeout(timer);
    }
    if (typeof texto !== 'string' || texto.length > LIMITE_BYTES) return false;
    const valido = validarDatosReales(JSON.parse(texto));
    if (!valido) return false;
    const { bloques, actualizado } = valido;

    // Con datos reales nadie conserva cifras de la demo: se vacian todos y luego se aplica lo que venga.
    for (const j of state.jugadores) {
      for (const k of ['nivel', 'xp', 'xpMax', 'puntos', 'monedas']) j[k] = 0;
      j.enLinea = false;
      j.ultimaConexion = '—';
      j.stats = { bloquesMinados: 0, bloquesColocados: 0, diamantes: 0, muertes: 0, distanciaKm: 0, combatesPvP: 0, horasJugadas: 0 };
      j.equipo = [];
      j.construcciones = [];
      j.logrosDesbloqueados = [];
    }
    if (bloques.jugadores) {
      for (const nuevo of bloques.jugadores) {
        const actual = getPlayer(nuevo.id);
        if (!actual) continue;
        const { stats, id, ...resto } = nuevo;
        Object.assign(actual, resto);
        if (stats) actual.stats = { ...actual.stats, ...stats };
        // El equipo, las construcciones y los logros de la demo son inventados.
        actual.equipo = [];
        actual.construcciones = [];
        actual.logrosDesbloqueados = [];
      }
    }
    if (bloques.rankings) {
      for (const [cat, filas] of Object.entries(bloques.rankings)) {
        state.rankingsPorCategoria[cat] = filas;
      }
    }
    for (const k of ['tps', 'pingMs', 'jugadoresOnline', 'diaJuego', 'estado', 'clima', 'version']) state.servidor[k] = null;
    if (bloques.estadisticas) Object.assign(state.servidor, bloques.estadisticas);
    if (bloques.rey_minero) state.rey_minero = bloques.rey_minero;
    if (bloques.records) state.records = bloques.records;
    if (bloques.resumen_dia) state.resumen_dia = bloques.resumen_dia;
    // Con datos reales, un bloque que no viene NO conserva cifras de la demo:
    // se vacia (los bloques de Inicio se ocultan; lo demas muestra "—" o 0).
    for (const cat of CATEGORIAS_RANKING) {
      if (!bloques.rankings || !bloques.rankings[cat]) state.rankingsPorCategoria[cat] = [];
    }
    state.servidor.seed = null;
    if (!bloques.rey_minero) delete state.rey_minero;
    if (!bloques.records) delete state.records;
    if (!bloques.resumen_dia) delete state.resumen_dia;
    state.fuente = { real: true, actualizado };
    return true;
  } catch {
    return false;
  }
}

export function resetDemoState() {
  state = createInitialState();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar
  }
  notify();
}
