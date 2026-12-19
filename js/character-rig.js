/**
 * js/character-rig.js
 * Escenario 2.5D interactivo para los renders 3D originales de Nano Banana 3.
 * Animación por requestAnimationFrame desincronizada por personaje, parallax con puntero,
 * pulso heroico al hacer clic, IntersectionObserver y soporte prefers-reduced-motion.
 * Cero dependencias externas.
 */

const CHARACTER_PROFILES = {
  pacman26: {
    id: 'pacman26',
    name: 'Pacman26',
    title: 'Soberano Dorado',
    primary: '#FFBF35',
    secondary: '#36E879',
    glow: 'rgba(255, 191, 53, 0.36)',
    phase: 0.0,
    breathSpeed: 1.85,
    swaySpeed: 0.92,
    sparkCount: 6
  },
  vancorbus: {
    id: 'vancorbus',
    name: 'vancorbus',
    title: 'Explorador Eléctrico',
    primary: '#2563EB',
    secondary: '#00D9FF',
    glow: 'rgba(0, 217, 255, 0.34)',
    phase: 2.1,
    breathSpeed: 1.7,
    swaySpeed: 0.86,
    sparkCount: 6
  },
  elriddd: {
    id: 'elriddd',
    name: 'elriddd',
    title: 'Señor Arcano del End',
    primary: '#812BFF',
    secondary: '#E84BFF',
    glow: 'rgba(232, 75, 255, 0.34)',
    phase: 4.3,
    breathSpeed: 1.5,
    swaySpeed: 0.78,
    sparkCount: 7
  }
};

function getProfile(playerId) {
  const key = String(playerId || 'pacman26').toLowerCase();
  return CHARACTER_PROFILES[key] || CHARACTER_PROFILES.pacman26;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Crea el escenario 2.5D con el render original de Nano Banana 3.
 * @param {string} playerId
 * @param {{ online?: boolean, selected?: boolean, onInteract?: Function }} [options]
 * @returns {HTMLElement}
 */
export function createCharacterRig(playerId, { online = true, selected = false, onInteract } = {}) {
  const profile = getProfile(playerId);

  const stage = document.createElement('div');
  stage.className = 'char-rig-stage';
  if (!online) stage.classList.add('is-offline');
  if (selected) stage.classList.add('is-selected');
  stage.dataset.player = profile.id;
  stage.style.setProperty('--rig-primary', profile.primary);
  stage.style.setProperty('--rig-secondary', profile.secondary);
  stage.style.setProperty('--rig-glow', profile.glow);

  // Contenedor interactivo con perspectiva 2.5D
  const viewport = document.createElement('div');
  viewport.className = 'char-rig-viewport';
  viewport.setAttribute('tabindex', '0');
  viewport.setAttribute('role', 'button');
  viewport.setAttribute(
    'aria-label',
    `Render 3D original de ${profile.name} (${profile.title}), estado: ${online ? 'En línea' : 'Desconectado'}`
  );

  // Halo ambiental trasero
  const aura = document.createElement('div');
  aura.className = 'char-rig-aura';
  aura.setAttribute('aria-hidden', 'true');

  // Partículas atmosféricas sutiles
  const sparks = document.createElement('div');
  sparks.className = 'char-rig-sparks';
  sparks.setAttribute('aria-hidden', 'true');

  const sparkNodes = [];
  for (let i = 0; i < profile.sparkCount; i += 1) {
    const spark = document.createElement('span');
    spark.className = 'char-rig-spark';
    const leftPct = 14 + ((i * 19 + Math.round(profile.phase * 11)) % 72);
    const topPct = 18 + ((i * 23 + Math.round(profile.phase * 7)) % 62);
    const sizePx = i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2.5;
    spark.style.left = `${leftPct}%`;
    spark.style.top = `${topPct}%`;
    spark.style.width = `${sizePx}px`;
    spark.style.height = `${sizePx}px`;
    spark.style.backgroundColor = i % 2 === 0 ? profile.secondary : profile.primary;
    sparks.appendChild(spark);
    sparkNodes.push({
      el: spark,
      speed: 0.75 + (i % 4) * 0.28,
      offset: profile.phase + i * 1.15,
      driftX: (i % 2 === 0 ? 1 : -1) * (3 + (i % 3) * 1.5),
      driftY: 6 + (i % 3) * 3
    });
  }

  // Capa 2.5D animada que envuelve el render original
  const layer = document.createElement('div');
  layer.className = 'char-rig-layer';

  const img = document.createElement('img');
  img.className = 'char-rig-img';
  img.src = `assets/img/${profile.id}-full.jpg`;
  img.alt = `Render 3D original de ${profile.name}`;
  img.decoding = 'async';
  img.draggable = false;

  const sheen = document.createElement('div');
  sheen.className = 'char-rig-sheen';
  sheen.setAttribute('aria-hidden', 'true');

  layer.appendChild(img);
  layer.appendChild(sheen);

  // Anillo de suelo
  const ring = document.createElement('div');
  ring.className = 'char-rig-ring';
  ring.setAttribute('aria-hidden', 'true');

  viewport.appendChild(aura);
  viewport.appendChild(sparks);
  viewport.appendChild(layer);
  viewport.appendChild(ring);

  // Insignia de estado
  const badge = document.createElement('span');
  badge.className = `char-rig-status badge ${online ? 'badge--emerald' : ''}`.trim();
  badge.textContent = online ? 'En línea' : 'Desconectado';

  stage.appendChild(viewport);
  stage.appendChild(badge);

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const state = {
    online: Boolean(online),
    hovered: false,
    targetTiltX: 0,
    targetTiltY: 0,
    tiltX: 0,
    tiltY: 0,
    hoverMix: 0,
    pulseUntil: 0,
    isVisible: true,
    rafId: null,
    lastTs: 0,
    elapsed: 0
  };

  let observer = null;
  let pulseTimer = null;

  function applyStaticPose() {
    layer.style.transform = 'translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg) scaleX(1) scaleY(1)';
    aura.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
    ring.style.transform = 'scaleX(1) scaleY(1)';
    sheen.style.opacity = '0';
    for (let i = 0; i < sparkNodes.length; i += 1) {
      sparkNodes[i].el.style.transform = 'translate3d(0px, 0px, 0px)';
      sparkNodes[i].el.style.opacity = state.online ? '0.45' : '0.18';
    }
  }

  function renderFrame(dt) {
    const motionScale = state.online ? 1.0 : 0.72;
    const speedScale = state.online ? 1.0 : 0.75;
    state.elapsed += dt * speedScale;

    const t = state.elapsed + profile.phase;

    // Respiración suave, cambio de peso y micro-inclinación 2.5D en reposo
    const breathWave = Math.sin(t * profile.breathSpeed);
    const swayWave = Math.sin(t * profile.swaySpeed);

    const breathScaleY = 1 + breathWave * 0.016 * motionScale;
    const breathScaleX = 1 - breathWave * 0.006 * motionScale;
    const weightX = swayWave * 2.4 * motionScale;
    const floatY = -breathWave * 4.2 * motionScale;
    const idleTiltY = swayWave * 2.2 * motionScale;
    const idleTiltX = Math.cos(t * profile.breathSpeed * 0.7) * 1.2 * motionScale;

    // Interpolación de parallax 2.5D con puntero
    const smooth = Math.min(1, dt * 10);
    state.hoverMix = lerp(state.hoverMix, state.hovered ? 1 : 0, smooth);
    state.tiltX = lerp(state.tiltX, state.hovered ? state.targetTiltX : 0, smooth);
    state.tiltY = lerp(state.tiltY, state.hovered ? state.targetTiltY : 0, smooth);

    // Pulso heroico breve al hacer clic (~420ms)
    const now = performance.now();
    let pulseScale = 0;
    if (state.pulseUntil > now) {
      const remaining = (state.pulseUntil - now) / 420;
      pulseScale = Math.sin((1 - remaining) * Math.PI) * 0.032;
    } else if (stage.classList.contains('is-pulsing')) {
      stage.classList.remove('is-pulsing');
    }

    const liftY = floatY - state.hoverMix * 4.5 - pulseScale * 80;
    const rotX = idleTiltX + state.tiltX;
    const rotY = idleTiltY + state.tiltY;
    const finalScaleX = breathScaleX + state.hoverMix * 0.012 + pulseScale;
    const finalScaleY = breathScaleY + state.hoverMix * 0.012 + pulseScale;

    layer.style.transform =
      `translate3d(${weightX.toFixed(2)}px, ${liftY.toFixed(2)}px, ${(state.hoverMix * 12).toFixed(2)}px) ` +
      `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) ` +
      `scaleX(${finalScaleX.toFixed(4)}) scaleY(${finalScaleY.toFixed(4)})`;

    // Halo trasero y anillo de suelo acompañan la respiración
    const auraScale = 1 + breathWave * 0.035 * motionScale + state.hoverMix * 0.06 + pulseScale * 1.4;
    aura.style.transform = `translate3d(${(-weightX * 0.8).toFixed(2)}px, 0px, 0px) scale(${auraScale.toFixed(3)})`;
    ring.style.transform = `scaleX(${(1 + breathWave * 0.025 * motionScale + state.hoverMix * 0.04).toFixed(3)})`;

    // Brillo sutil direccional en hover
    sheen.style.opacity = (state.hoverMix * (state.online ? 0.28 : 0.12) + pulseScale * 3).toFixed(3);
    sheen.style.transform = `translate3d(${(state.tiltY * 2.2).toFixed(1)}px, ${(state.tiltX * -2.2).toFixed(1)}px, 0px)`;

    // Partículas atmosféricas
    for (let i = 0; i < sparkNodes.length; i += 1) {
      const sp = sparkNodes[i];
      const st = state.elapsed * sp.speed + sp.offset;
      const sx = Math.sin(st * 1.1) * sp.driftX * motionScale;
      const sy = Math.cos(st * 0.9) * sp.driftY * motionScale;
      const alpha = (0.28 + 0.38 * (0.5 + 0.5 * Math.sin(st * 1.6))) * (state.online ? 1 : 0.4);
      sp.el.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0px)`;
      sp.el.style.opacity = alpha.toFixed(2);
    }
  }

  function cleanup() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (pulseTimer) {
      clearTimeout(pulseTimer);
      pulseTimer = null;
    }
    if (typeof reducedMotionQuery.removeEventListener === 'function') {
      reducedMotionQuery.removeEventListener('change', onMotionPreferenceChange);
    }
  }

  function tick(ts) {
    if (!stage.isConnected) {
      cleanup();
      return;
    }

    if (!state.isVisible || reducedMotionQuery.matches) {
      state.rafId = null;
      state.lastTs = 0;
      if (reducedMotionQuery.matches) {
        applyStaticPose();
      }
      return;
    }

    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000));
    state.lastTs = ts;

    renderFrame(dt);
    state.rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (reducedMotionQuery.matches) {
      applyStaticPose();
      return;
    }
    if (state.rafId === null && state.isVisible) {
      state.lastTs = 0;
      state.rafId = requestAnimationFrame(tick);
    }
  }

  function onMotionPreferenceChange() {
    if (reducedMotionQuery.matches) {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      applyStaticPose();
    } else {
      startLoop();
    }
  }

  function triggerPulse() {
    state.pulseUntil = performance.now() + 420;
    stage.classList.add('is-pulsing');
    if (pulseTimer) clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      stage.classList.remove('is-pulsing');
    }, 420);

    if (typeof onInteract === 'function') {
      onInteract(profile.id);
    }
    startLoop();
  }

  // Eventos de puntero para parallax 2.5D
  viewport.addEventListener('pointerenter', () => {
    state.hovered = true;
    startLoop();
  });

  viewport.addEventListener('pointermove', (e) => {
    if (reducedMotionQuery.matches) return;
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    state.hovered = true;
    state.targetTiltY = nx * 6.5;
    state.targetTiltX = -ny * 5.0;
  });

  viewport.addEventListener('pointerleave', () => {
    state.hovered = false;
    state.targetTiltX = 0;
    state.targetTiltY = 0;
  });

  viewport.addEventListener('focus', () => {
    state.hovered = true;
    state.targetTiltX = 2.0;
    state.targetTiltY = 0;
    startLoop();
  });

  viewport.addEventListener('blur', () => {
    state.hovered = false;
    state.targetTiltX = 0;
    state.targetTiltY = 0;
  });

  viewport.addEventListener('click', triggerPulse);

  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerPulse();
    }
  });

  // Pausar cuando esté fuera del viewport
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          state.isVisible = entry.isIntersecting;
          if (state.isVisible) {
            startLoop();
          } else if (state.rafId !== null) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
            state.lastTs = 0;
          }
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(stage);
  }

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', onMotionPreferenceChange);
  }

  if (reducedMotionQuery.matches) {
    applyStaticPose();
  } else {
    requestAnimationFrame(() => {
      if (stage.isConnected) startLoop();
    });
  }

  return stage;
}
