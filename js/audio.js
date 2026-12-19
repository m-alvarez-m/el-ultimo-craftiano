/**
 * js/audio.js
 * Sistema global de audio atmosférico: música ambiental continua,
 * voz de bienvenida y efectos de sonido UI (click, hover, achievement).
 * Cero dependencias externas · Web Audio / HTMLAudioElement nativo.
 */

const PREFS_KEY = 'tlc_audio_prefs_v1';

const SOURCES = {
  welcome: 'assets/audio/welcome-voice.mp3',
  click: 'assets/audio/ui-click.wav',
  hover: 'assets/audio/ui-hover.wav',
  achievement: 'assets/audio/achievement-unlock.wav'
};

// Lista de reproducción ambiental (Kevin MacLeod, incompetech.com, CC BY 4.0).
const PLAYLIST = [
  'assets/audio/playlist/fresh-air.mp3',
  'assets/audio/playlist/mesmerize.mp3',
  'assets/audio/playlist/disquiet.mp3',
  'assets/audio/playlist/a-very-brady-special.mp3',
  'assets/audio/playlist/dreams-become-real.mp3',
  'assets/audio/playlist/dreamer.mp3',
  'assets/audio/playlist/water-lily.mp3'
];
const CROSSFADE_SECONDS = 3;
const TICK_MS = 100;
// Fundidos de la bienvenida: la música entra sola cuando la voz se desvanece.
const MUSIC_FADE_IN_SECONDS = 3.5;
const MUSIC_FADE_OUT_SECONDS = 0.8;
const VOICE_FADE_OUT_LEAD_SECONDS = 1.0; // la voz (3.3 s) termina con cola de reverb; la música entra a ~2.3 s, tras decir "Craftiano"
const VOICE_START_DELAY_MS = 220;

function shuffled(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clamp01(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0.5;
  return Math.max(0, Math.min(1, num));
}

function loadPrefs() {
  const defaults = {
    musicEnabled: true,
    voiceEnabled: true,
    musicVolume: 0.42,
    voiceVolume: 0.85
  };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : defaults.musicEnabled,
      voiceEnabled: typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : defaults.voiceEnabled,
      musicVolume: parsed.musicVolume !== undefined ? clamp01(parsed.musicVolume) : defaults.musicVolume,
      voiceVolume: parsed.voiceVolume !== undefined ? clamp01(parsed.voiceVolume) : defaults.voiceVolume
    };
  } catch {
    return defaults;
  }
}

function savePrefs() {
  try {
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        musicEnabled: audioState.musicEnabled,
        voiceEnabled: audioState.voiceEnabled,
        musicVolume: audioState.musicVolume,
        voiceVolume: audioState.voiceVolume
      })
    );
  } catch {
    // Ignorar errores de almacenamiento
  }
}

const initialPrefs = loadPrefs();

const audioState = {
  unlocked: false,
  musicEnabled: initialPrefs.musicEnabled,
  voiceEnabled: initialPrefs.voiceEnabled,
  musicVolume: initialPrefs.musicVolume,
  voiceVolume: initialPrefs.voiceVolume,
  musicPlaying: false,
  voicePlaying: false
};

const listeners = new Set();
let ambientEl = null; // pista actual
let outgoingEl = null; // pista que se desvanece durante el fundido cruzado
let queue = [];
let queueIndex = 0;
let crossfadeStart = 0;
let tickTimer = null;
let voiceEl = null;
let resumeBound = false;

// Ganancia animada de la música (0..1) para los fundidos de bienvenida.
let musicGain = 1;
let gainFrom = 1;
let gainTo = 1;
let gainStart = 0;
let gainDuration = 0;
let gainTimer = null;
let musicFadeInDone = true;

function currentMusicGain() {
  if (gainDuration <= 0) return musicGain;
  const t = Math.min(1, (performance.now() - gainStart) / gainDuration);
  musicGain = gainFrom + (gainTo - gainFrom) * t;
  if (t >= 1) {
    gainDuration = 0;
    if (gainTimer) {
      window.clearInterval(gainTimer);
      gainTimer = null;
    }
  }
  return musicGain;
}

function fadeMusicTo(target, seconds) {
  gainFrom = currentMusicGain();
  gainTo = target;
  gainStart = performance.now();
  gainDuration = Math.max(0, seconds) * 1000;
  if (gainDuration === 0) {
    musicGain = target;
  } else if (!gainTimer) {
    gainTimer = window.setInterval(applyAmbientVolumes, 50);
  }
  applyAmbientVolumes();
}

function startMusicFadeIn() {
  if (musicFadeInDone) return;
  musicFadeInDone = true;
  fadeMusicTo(1, MUSIC_FADE_IN_SECONDS);
}

function getEffectiveMusicVolume() {
  return audioState.musicVolume * currentMusicGain();
}

function syncVolumes() {
  applyAmbientVolumes();
  if (voiceEl) {
    voiceEl.volume = audioState.voiceVolume;
  }
}

function getStatusText() {
  if (!audioState.unlocked && !hasEnteredSession()) {
    return 'Esperando entrada al mundo';
  }
  if (audioState.voicePlaying) {
    return 'Reproduciendo voz de bienvenida...';
  }
  if (audioState.musicEnabled && audioState.musicPlaying) {
    return 'Música ambiental activa';
  }
  if (audioState.musicEnabled && !audioState.musicPlaying) {
    return 'Música lista (pulsa para activar)';
  }
  if (audioState.voiceEnabled) {
    return 'Música silenciada · Voz activa';
  }
  return 'Audio silenciado';
}

export function getAudioState() {
  return {
    ...audioState,
    statusText: getStatusText()
  };
}

function notifyAudio() {
  const snapshot = getAudioState();
  for (const fn of listeners) {
    try {
      fn(snapshot);
    } catch (err) {
      console.error('Error en suscriptor de audio:', err);
    }
  }
}

function applyAmbientVolumes() {
  const base = getEffectiveMusicVolume();
  let fadeIn = 1;
  let fadeOut = 0;
  if (outgoingEl) {
    const t = Math.min(1, (performance.now() - crossfadeStart) / (CROSSFADE_SECONDS * 1000));
    fadeIn = t;
    fadeOut = 1 - t;
  }
  if (ambientEl) ambientEl.volume = clamp01(base * fadeIn);
  if (outgoingEl) outgoingEl.volume = clamp01(base * fadeOut);
}

function nextTrackSrc() {
  if (queueIndex >= queue.length) {
    queue = shuffled(PLAYLIST);
    queueIndex = 0;
  }
  const src = queue[queueIndex];
  queueIndex += 1;
  return src;
}

function createTrackEl(src) {
  const el = new Audio(src);
  el.loop = false;
  el.preload = 'auto';
  el.addEventListener('play', () => {
    if (el !== ambientEl) return;
    audioState.musicPlaying = true;
    notifyAudio();
  });
  el.addEventListener('pause', () => {
    if (el !== ambientEl || el.ended) return;
    audioState.musicPlaying = false;
    notifyAudio();
  });
  el.addEventListener('ended', () => {
    // Pista terminada sin fundido previo (p. ej. pestaña en segundo plano)
    if (el === ambientEl && audioState.musicEnabled) advanceTrack();
  });
  el.addEventListener('error', () => {
    if (el !== ambientEl) return;
    if (audioState.musicEnabled) {
      advanceTrack();
    } else {
      audioState.musicPlaying = false;
      notifyAudio();
    }
  });
  return el;
}

function finishCrossfade() {
  if (outgoingEl) {
    try {
      outgoingEl.pause();
    } catch {
      // Ignorar
    }
    outgoingEl = null;
  }
  applyAmbientVolumes();
}

function advanceTrack() {
  if (outgoingEl) finishCrossfade();
  outgoingEl = ambientEl && !ambientEl.paused ? ambientEl : null;
  ambientEl = createTrackEl(nextTrackSrc());
  crossfadeStart = performance.now();
  ambientEl.volume = outgoingEl ? 0 : getEffectiveMusicVolume();
  ambientEl.play().catch(() => {
    audioState.musicPlaying = false;
    notifyAudio();
  });
  if (!outgoingEl) applyAmbientVolumes();
}

function ambientTick() {
  if (!ambientEl || !audioState.musicEnabled) return;
  if (outgoingEl && performance.now() - crossfadeStart >= CROSSFADE_SECONDS * 1000) {
    finishCrossfade();
  }
  const dur = ambientEl.duration;
  if (!outgoingEl && !ambientEl.paused && Number.isFinite(dur) && dur - ambientEl.currentTime <= CROSSFADE_SECONDS) {
    advanceTrack();
  }
  applyAmbientVolumes();
}

function ensureAmbient() {
  if (!ambientEl) {
    queue = shuffled(PLAYLIST);
    queueIndex = 0;
    ambientEl = createTrackEl(nextTrackSrc());
    ambientEl.volume = getEffectiveMusicVolume();
  }
  if (!tickTimer) {
    tickTimer = window.setInterval(ambientTick, TICK_MS);
  }
  return ambientEl;
}

function pauseAmbient() {
  if (ambientEl) ambientEl.pause();
  if (outgoingEl) finishCrossfade();
  if (tickTimer) {
    window.clearInterval(tickTimer);
    tickTimer = null;
  }
  audioState.musicPlaying = false;
}

function ensureVoice() {
  if (voiceEl) return voiceEl;
  const el = new Audio(SOURCES.welcome);
  el.loop = false;
  el.preload = 'auto';
  el.volume = audioState.voiceVolume;

  const stopVoiceState = () => {
    audioState.voicePlaying = false;
    syncVolumes();
    notifyAudio();
  };

  el.addEventListener('play', () => {
    audioState.voicePlaying = true;
    syncVolumes();
    notifyAudio();
  });
  el.addEventListener('timeupdate', () => {
    if (!audioState.voicePlaying || musicFadeInDone) return;
    const dur = el.duration;
    if (Number.isFinite(dur) && dur - el.currentTime <= VOICE_FADE_OUT_LEAD_SECONDS) {
      startMusicFadeIn();
    }
  });
  const endVoice = () => {
    stopVoiceState();
    startMusicFadeIn();
  };
  el.addEventListener('ended', endVoice);
  el.addEventListener('pause', endVoice);
  el.addEventListener('error', endVoice);

  voiceEl = el;
  return voiceEl;
}

async function startAmbientIfEnabled() {
  if (!audioState.musicEnabled) return;
  try {
    const el = ensureAmbient();
    el.volume = getEffectiveMusicVolume();
    await el.play();
    audioState.unlocked = true;
    audioState.musicPlaying = !el.paused;
    notifyAudio();
  } catch {
    audioState.musicPlaying = false;
    notifyAudio();
  }
}

async function playWelcomeIfEnabled(forceReset = true) {
  if (!audioState.voiceEnabled) {
    startMusicFadeIn();
    return;
  }
  try {
    const el = ensureVoice();
    if (forceReset) {
      el.currentTime = 0;
    }
    el.volume = audioState.voiceVolume;
    await el.play();
    audioState.unlocked = true;
  } catch {
    audioState.voicePlaying = false;
    syncVolumes();
    notifyAudio();
    startMusicFadeIn();
  }
}

export function hasEnteredSession() {
  // La entrada y la voz de bienvenida salen en cada carga de la página.
  return false;
}

export function bindAutoResumeOnGesture() {
  if (resumeBound || !hasEnteredSession()) return;
  resumeBound = true;

  const onFirstGesture = () => {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    audioState.unlocked = true;
    if (audioState.musicEnabled && (!ambientEl || ambientEl.paused)) {
      startAmbientIfEnabled();
    } else {
      notifyAudio();
    }
  };

  window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
  window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
}

export async function unlockAndEnterWorld() {
  audioState.unlocked = true;
  notifyAudio();

  // La música arranca en silencio y solo entra (fundido) cuando la voz se desvanece.
  musicFadeInDone = false;
  fadeMusicTo(0, 0);
  await startAmbientIfEnabled();
  if (audioState.voiceEnabled) {
    window.setTimeout(() => {
      playWelcomeIfEnabled(true);
    }, VOICE_START_DELAY_MS);
  } else {
    startMusicFadeIn();
  }
}

export function toggleMusic() {
  audioState.musicEnabled = !audioState.musicEnabled;
  savePrefs();

  if (audioState.musicEnabled) {
    audioState.unlocked = true;
    startAmbientIfEnabled();
  } else {
    pauseAmbient();
  }

  notifyAudio();
  return audioState.musicEnabled;
}

export function toggleVoice() {
  audioState.voiceEnabled = !audioState.voiceEnabled;
  savePrefs();

  if (!audioState.voiceEnabled && voiceEl && !voiceEl.paused) {
    voiceEl.pause();
    audioState.voicePlaying = false;
    syncVolumes();
  }
  if (!audioState.voiceEnabled) startMusicFadeIn();

  notifyAudio();
  return audioState.voiceEnabled;
}

export function setMusicVolume(value) {
  audioState.musicVolume = clamp01(value);
  savePrefs();
  syncVolumes();
  notifyAudio();
}

export function setVoiceVolume(value) {
  audioState.voiceVolume = clamp01(value);
  savePrefs();
  syncVolumes();
  notifyAudio();
}

export async function replayWelcomeVoice() {
  if (!audioState.voiceEnabled) {
    audioState.voiceEnabled = true;
    savePrefs();
  }
  audioState.unlocked = true;
  // Baja la música con fundido, dice la voz y la música vuelve a subir al final.
  musicFadeInDone = false;
  fadeMusicTo(0, MUSIC_FADE_OUT_SECONDS);
  await new Promise((resolve) => window.setTimeout(resolve, VOICE_START_DELAY_MS + 380));
  await playWelcomeIfEnabled(true);
}

export function subscribeAudio(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  try {
    fn(getAudioState());
  } catch (err) {
    console.error('Error al inicializar suscriptor de audio:', err);
  }
  return () => listeners.delete(fn);
}

export function playSfx(kind = 'click') {
  const src = SOURCES[kind];
  if (!src) return;
  try {
    const sfx = new Audio(src);
    if (kind === 'hover') {
      sfx.volume = 0.18;
    } else if (kind === 'achievement') {
      sfx.volume = 0.52;
    } else {
      sfx.volume = 0.3;
    }
    sfx.play().catch(() => {});
  } catch {
    // Ignorar errores de reproducción en entornos sin audio
  }
}
