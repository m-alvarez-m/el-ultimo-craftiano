/**
 * js/ender-dragon-bg.js
 * Capa atmosférica de fondo para el Hero: niebla crepuscular y Ender Dragon
 * estilo Minecraft volando lentamente en la distancia.
 */

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Dibuja un bloque/rectángulo centrado o desde esquina con rotación opcional.
 */
function drawVoxel(ctx, x, y, w, h, fill, stroke = null) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, w, h);
  }
}

/**
 * Dibuja un ala articulada estilo Ender Dragon (húmero, antebrazo, falanges y membrana).
 */
function drawArticulatedWing(ctx, opts) {
  const {
    originX,
    originY,
    flapAngle,
    scale,
    isFarWing
  } = opts;

  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(scale, scale);

  if (isFarWing) {
    ctx.globalAlpha *= 0.68;
  }

  // Articulación del hombro -> codo -> muñeca -> punta del ala
  const shoulderFlap = flapAngle;
  const elbowFlap = flapAngle * 1.25 - 0.18;
  const wristFlap = flapAngle * 1.45 - 0.34;

  const shoulder = { x: 0, y: 0 };
  const elbow = {
    x: -14 + Math.cos(shoulderFlap - 1.1) * 26,
    y: Math.sin(shoulderFlap - 1.15) * 34
  };
  const wrist = {
    x: elbow.x - 10 + Math.cos(elbowFlap - 0.85) * 30,
    y: elbow.y + Math.sin(elbowFlap - 0.95) * 36
  };

  // Tres falanges/dedos que sostienen la membrana
  const tipOuter = {
    x: wrist.x - 24 + Math.cos(wristFlap - 0.65) * 28,
    y: wrist.y + Math.sin(wristFlap - 0.75) * 28
  };
  const tipMid = {
    x: wrist.x - 30,
    y: wrist.y + 18 + Math.sin(wristFlap) * 14
  };
  const tipInner = {
    x: elbow.x - 22,
    y: elbow.y + 22 + Math.sin(elbowFlap) * 10
  };
  const bodyAttach = { x: -24, y: 8 };

  // Membrana oscura translúcida
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(wrist.x, wrist.y);
  ctx.lineTo(tipOuter.x, tipOuter.y);
  ctx.quadraticCurveTo(
    (tipOuter.x + tipMid.x) * 0.5 + 4,
    (tipOuter.y + tipMid.y) * 0.5 - 3,
    tipMid.x,
    tipMid.y
  );
  ctx.quadraticCurveTo(
    (tipMid.x + tipInner.x) * 0.5 + 4,
    (tipMid.y + tipInner.y) * 0.5 - 2,
    tipInner.x,
    tipInner.y
  );
  ctx.lineTo(bodyAttach.x, bodyAttach.y);
  ctx.closePath();

  const memGrad = ctx.createLinearGradient(0, elbow.y, tipOuter.x, tipMid.y);
  memGrad.addColorStop(0, isFarWing ? 'rgba(20, 14, 40, 0.42)' : 'rgba(28, 18, 54, 0.52)');
  memGrad.addColorStop(1, 'rgba(66, 28, 130, 0.24)');
  ctx.fillStyle = memGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(129, 43, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Huesos / puntales voxelizados del ala
  const boneColor = isFarWing ? 'rgba(18, 15, 32, 0.85)' : 'rgba(26, 21, 46, 0.94)';
  const drawBone = (a, b, thickness) => {
    ctx.strokeStyle = boneColor;
    ctx.lineWidth = thickness;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  drawBone(shoulder, elbow, 4.2);
  drawBone(elbow, wrist, 3.4);
  drawBone(wrist, tipOuter, 2.2);
  drawBone(wrist, tipMid, 1.8);
  drawBone(elbow, tipInner, 1.8);

  // Nodos articulares tipo bloque
  drawVoxel(ctx, elbow.x - 2.5, elbow.y - 2.5, 5, 5, 'rgba(42, 33, 72, 0.9)');
  drawVoxel(ctx, wrist.x - 2, wrist.y - 2, 4, 4, 'rgba(42, 33, 72, 0.9)');

  ctx.restore();
}

/**
 * Dibuja al Ender Dragon completo (volando de izquierda a derecha).
 */
function drawEnderDragon(ctx, x, y, scale, timeSec) {
  ctx.save();
  ctx.translate(x, y);

  // Planeo sutil y ligera inclinación acorde al movimiento vertical
  const glidePitch = Math.cos(timeSec * 0.65) * 0.035;
  ctx.rotate(glidePitch);
  ctx.scale(scale, scale);

  // Ciclo de aleteo natural (ala lejana ligeramente desfasada para profundidad)
  const nearFlap = Math.sin(timeSec * 2.15) * 0.62;
  const farFlap = Math.sin(timeSec * 2.15 - 0.22) * 0.56 - 0.14;

  // 1. Ala trasera (far wing)
  drawArticulatedWing(ctx, {
    originX: 6,
    originY: -8,
    flapAngle: farFlap,
    scale: 0.92,
    isFarWing: true
  });

  // 2. Cola segmentada con ondulación sinusoidal fluida
  const tailSegments = 8;
  for (let i = tailSegments; i >= 1; i -= 1) {
    const t = i / tailSegments;
    const segX = -22 - i * 10.5;
    const segY = 2 + Math.sin(timeSec * 2.6 - i * 0.55) * (2.2 + i * 0.85);
    const sizeW = 9.5 - t * 4.5;
    const sizeH = 8.5 - t * 4.4;

    drawVoxel(
      ctx,
      segX - sizeW * 0.5,
      segY - sizeH * 0.5,
      sizeW,
      sizeH,
      'rgba(15, 12, 26, 0.94)',
      'rgba(52, 39, 84, 0.35)'
    );

    // Espina dorsal en cada segmento de la cola
    if (i % 2 === 1) {
      drawVoxel(
        ctx,
        segX - 1.5,
        segY - sizeH * 0.5 - 3,
        3,
        3,
        'rgba(62, 46, 98, 0.78)'
      );
    }
  }

  // 3. Torso oscuro de obsidiana (pecho + abdomen en bloques)
  drawVoxel(ctx, -24, -7, 22, 15, 'rgba(13, 11, 23, 0.96)', 'rgba(48, 36, 80, 0.4)');
  drawVoxel(ctx, -4, -9, 24, 18, 'rgba(18, 15, 31, 0.96)', 'rgba(58, 44, 94, 0.42)');
  // Placas dorsales
  drawVoxel(ctx, -16, -11, 6, 4, 'rgba(58, 44, 96, 0.82)');
  drawVoxel(ctx, -4, -13, 7, 4, 'rgba(58, 44, 96, 0.82)');
  drawVoxel(ctx, 8, -13, 6, 4, 'rgba(58, 44, 96, 0.82)');

  // Patas traseras plegadas en vuelo
  drawVoxel(ctx, -20, 7, 6, 8, 'rgba(14, 12, 24, 0.92)');
  drawVoxel(ctx, -25, 13, 7, 3, 'rgba(28, 22, 48, 0.88)');

  // 4. Cuello segmentado (3 vértebras articuladas)
  const neckCount = 3;
  let neckEndX = 20;
  let neckEndY = -3;
  for (let n = 0; n < neckCount; n += 1) {
    const nx = 19 + n * 9.5;
    const ny = -3 - n * 1.6 + Math.sin(timeSec * 2.15 - n * 0.4) * 1.2;
    drawVoxel(ctx, nx, ny - 5, 10, 10, 'rgba(16, 13, 28, 0.96)', 'rgba(54, 41, 88, 0.35)');
    drawVoxel(ctx, nx + 2, ny - 8, 4, 3, 'rgba(64, 48, 104, 0.8)');
    neckEndX = nx + 9;
    neckEndY = ny;
  }

  // 5. Cabeza alargada estilo Minecraft con cuernos y hocico
  ctx.save();
  ctx.translate(neckEndX, neckEndY - 1);
  ctx.rotate(Math.sin(timeSec * 2.15) * 0.04);

  // Cráneo principal
  drawVoxel(ctx, 0, -7, 17, 13, 'rgba(17, 14, 30, 0.98)', 'rgba(62, 46, 102, 0.45)');
  // Hocico superior
  drawVoxel(ctx, 16, -4, 11, 7, 'rgba(22, 18, 38, 0.98)', 'rgba(62, 46, 102, 0.4)');
  // Mandíbula inferior
  drawVoxel(ctx, 14, 3, 11, 3.5, 'rgba(13, 10, 22, 0.96)');
  // Fosas nasales / detalles del hocico
  drawVoxel(ctx, 23, -3, 2.5, 2, 'rgba(58, 44, 96, 0.9)');

  // Cuernos traseros del Ender Dragon
  drawVoxel(ctx, -4, -12, 9, 4, 'rgba(42, 32, 68, 0.92)');
  drawVoxel(ctx, -8, -14, 5, 3, 'rgba(58, 44, 94, 0.86)');

  // Ojo púrpura sutilmente iluminado (#E84BFF / #812BFF)
  const eyeX = 11.5;
  const eyeY = -3;
  const eyeGlow = ctx.createRadialGradient(eyeX + 2, eyeY + 1.5, 0.5, eyeX + 2, eyeY + 1.5, 9);
  eyeGlow.addColorStop(0, 'rgba(232, 75, 255, 0.72)');
  eyeGlow.addColorStop(0.45, 'rgba(129, 43, 255, 0.32)');
  eyeGlow.addColorStop(1, 'rgba(129, 43, 255, 0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(eyeX + 2, eyeY + 1.5, 9, 0, Math.PI * 2);
  ctx.fill();

  drawVoxel(ctx, eyeX, eyeY, 4.2, 2.8, '#E84BFF');
  drawVoxel(ctx, eyeX + 1.2, eyeY + 0.6, 1.8, 1.4, '#F9C6FF');

  ctx.restore();

  // 6. Ala delantera (near wing)
  drawArticulatedWing(ctx, {
    originX: 4,
    originY: -5,
    flapAngle: nearFlap,
    scale: 1,
    isFarWing: false
  });

  ctx.restore();
}

/**
 * Crea la capa de fondo animada del Ender Dragon para el Hero.
 * @returns {HTMLDivElement}
 */
export function createEnderDragonLayer() {
  const layer = document.createElement('div');
  layer.className = 'hero-dragon-layer';
  layer.setAttribute('aria-hidden', 'true');

  const fog = document.createElement('div');
  fog.className = 'hero-dragon-fog';

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-dragon-canvas';

  layer.appendChild(fog);
  layer.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return layer;
  }

  const reducedMotionMql = window.matchMedia
    ? window.matchMedia(REDUCED_MOTION_QUERY)
    : null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let isVisibleInViewport = true;
  let isPageVisible = document.visibilityState !== 'hidden';
  let prefersReducedMotion = Boolean(reducedMotionMql && reducedMotionMql.matches);
  let lastTimestamp = 0;
  let elapsedSec = 0;
  let cleanedUp = false;

  // Duración del cruce completo de izquierda a derecha (segundos)
  const FLIGHT_CYCLE_SEC = 44;
  // Inicio desplazado para que el dragón sea visible suavemente al cargar
  let flightProgress = 0.24;

  function resizeCanvas() {
    if (!layer.isConnected) return;
    const rect = layer.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  function renderFrame(progress, timeSec) {
    if (!width || !height) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const scale = Math.max(0.56, Math.min(0.95, width * 0.00072));
    const margin = 175 * scale;
    const travelSpan = width + margin * 2;
    const dragonX = -margin + progress * travelSpan;
    const baseY = height * 0.27;
    const dragonY = baseY + Math.sin(timeSec * 0.65) * Math.min(14, height * 0.045);

    ctx.save();
    // Prominencia secundaria suave para integrarse con las nubes/montañas
    ctx.globalAlpha = prefersReducedMotion ? 0.36 : 0.46;
    drawEnderDragon(ctx, dragonX, dragonY, scale, timeSec);
    ctx.restore();
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTimestamp = 0;
  }

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;
    stopLoop();
    if (intersectionObserver) {
      intersectionObserver.disconnect();
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', handleResize);
    }
    if (domObserver) {
      domObserver.disconnect();
    }
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    if (reducedMotionMql) {
      if (typeof reducedMotionMql.removeEventListener === 'function') {
        reducedMotionMql.removeEventListener('change', handleReducedMotionChange);
      } else if (typeof reducedMotionMql.removeListener === 'function') {
        reducedMotionMql.removeListener(handleReducedMotionChange);
      }
    }
  }

  function tick(timestamp) {
    if (!layer.isConnected) {
      cleanup();
      return;
    }
    if (!isVisibleInViewport || !isPageVisible || prefersReducedMotion) {
      stopLoop();
      return;
    }

    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }
    const dt = Math.min(0.1, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;

    elapsedSec += dt;
    flightProgress = (flightProgress + dt / FLIGHT_CYCLE_SEC) % 1;

    renderFrame(flightProgress, elapsedSec);
    rafId = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    if (cleanedUp) return;
    if (!layer.isConnected) {
      cleanup();
      return;
    }

    if (prefersReducedMotion) {
      stopLoop();
      renderFrame(0.36, 0.8);
      return;
    }

    if (isVisibleInViewport && isPageVisible) {
      if (rafId === null) {
        lastTimestamp = 0;
        rafId = requestAnimationFrame(tick);
      }
    } else {
      stopLoop();
    }
  }

  function handleResize() {
    resizeCanvas();
    renderFrame(prefersReducedMotion ? 0.36 : flightProgress, prefersReducedMotion ? 0.8 : elapsedSec);
  }

  function handleVisibilityChange() {
    isPageVisible = document.visibilityState !== 'hidden';
    syncPlayback();
  }

  function handleReducedMotionChange(event) {
    prefersReducedMotion = Boolean(event.matches);
    syncPlayback();
  }

  const intersectionObserver = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisibleInViewport = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0.02 }
    )
    : null;

  const resizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => handleResize())
    : null;

  // Observa desconexión del DOM incluso si el loop está pausado
  const domObserver = typeof MutationObserver === 'function'
    ? new MutationObserver(() => {
      if (!layer.isConnected) {
        cleanup();
      }
    })
    : null;

  document.addEventListener('visibilitychange', handleVisibilityChange);
  if (reducedMotionMql) {
    if (typeof reducedMotionMql.addEventListener === 'function') {
      reducedMotionMql.addEventListener('change', handleReducedMotionChange);
    } else if (typeof reducedMotionMql.addListener === 'function') {
      reducedMotionMql.addListener(handleReducedMotionChange);
    }
  }

  if (!resizeObserver) {
    window.addEventListener('resize', handleResize);
  }

  // Inicializa tras inserción en el DOM
  requestAnimationFrame(() => {
    if (!layer.isConnected) {
      cleanup();
      return;
    }
    if (intersectionObserver) {
      intersectionObserver.observe(layer);
    }
    if (resizeObserver) {
      resizeObserver.observe(layer);
    }
    if (domObserver && document.body) {
      domObserver.observe(document.body, { childList: true, subtree: true });
    }
    resizeCanvas();
    syncPlayback();
  });

  return layer;
}
