/*
 * Steam 65 - módulo compartilhado (carregado pela home e por todos os jogos).
 *
 * Expõe o objeto global TS com:
 *   TS.getStats(id)                      -> { best, plays }
 *   TS.finishMatch(id, score, opts)      -> { best, plays, isRecord }
 *   TS.play('nome-do-som')               -> toca um efeito sonoro
 *   TS.mountSoundControls(elemento)      -> botão de som + volume
 */
const TS = (() => {
  'use strict';

  /* ---------- Armazenamento (localStorage) ---------- */

  // Chaves padronizadas: techstudio:settings e techstudio:stats:<idDoJogo>
  const PREFIX = 'techstudio:';
  const DEFAULT_SETTINGS = { soundEnabled: true, volume: 0.6 };

  function readJson(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return null; // dados corrompidos ou localStorage bloqueado
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Modo privado ou cota cheia: o jogo continua funcionando sem salvar.
    }
  }

  const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

  function getSettings() {
    const saved = readJson('settings') || {};
    return {
      soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
      volume: isNumber(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : DEFAULT_SETTINGS.volume,
    };
  }

  function saveSettings(changes) {
    const next = { ...getSettings(), ...changes };
    writeJson('settings', next);
    return next;
  }

  function getStats(gameId) {
    const saved = readJson('stats:' + gameId) || {};
    return {
      best: isNumber(saved.best) && saved.best >= 0 ? saved.best : null,
      plays: isNumber(saved.plays) && saved.plays >= 0 ? Math.floor(saved.plays) : 0,
    };
  }

  /**
   * Registra o fim de uma partida: soma 1 em "partidas" e atualiza o recorde.
   * opts.lowerIsBetter = true quando menor é melhor (ex.: movimentos na memória).
   */
  function finishMatch(gameId, score, opts = {}) {
    const current = getStats(gameId);
    const valid = isNumber(score) && score >= 0;
    let isRecord = false;
    if (valid) {
      if (current.best === null) isRecord = opts.lowerIsBetter ? true : score > 0;
      else isRecord = opts.lowerIsBetter ? score < current.best : score > current.best;
    }
    const next = { best: isRecord ? score : current.best, plays: current.plays + 1 };
    writeJson('stats:' + gameId, next);
    return { ...next, isRecord };
  }

  /* ---------- Áudio (Web Audio API, sem arquivos) ---------- */

  let settings = getSettings();
  let audioCtx = null;
  let master = null;
  let noiseBuffer = null;

  // Cada som é uma sequência de notas. f = frequência, to = frequência final,
  // d = duração (s), t = tipo de onda, v = volume, n = ruído, par = toca junto com a próxima.
  const SOUNDS = {
    click: [{ f: 620, d: 0.05, t: 'square', v: 0.25 }],
    start: [{ f: 440, d: 0.08 }, { f: 660, d: 0.08 }, { f: 880, d: 0.12 }],
    jump: [{ f: 300, to: 700, d: 0.15, t: 'square', v: 0.3 }],
    hit: [{ f: 220, to: 40, d: 0.35, t: 'sawtooth', v: 0.45, par: true }, { n: true, d: 0.3, v: 0.4 }],
    point: [{ f: 880, d: 0.06, t: 'square', v: 0.25 }, { f: 1320, d: 0.1, t: 'square', v: 0.25 }],
    place: [{ f: 520, d: 0.07, t: 'triangle', v: 0.5 }],
    reply: [{ f: 360, d: 0.08, t: 'triangle', v: 0.5 }],
    error: [{ f: 160, d: 0.18, t: 'square', v: 0.3 }],
    flip: [{ f: 700, to: 900, d: 0.06, t: 'triangle', v: 0.45 }],
    match: [{ f: 660, d: 0.08, t: 'triangle', v: 0.5 }, { f: 990, d: 0.14, t: 'triangle', v: 0.5 }],
    mismatch: [{ f: 260, to: 180, d: 0.18, t: 'sawtooth', v: 0.25 }],
    correct: [{ f: 700, d: 0.07, t: 'triangle', v: 0.5 }, { f: 940, d: 0.1, t: 'triangle', v: 0.5 }],
    wrong: [{ f: 200, to: 120, d: 0.25, t: 'sawtooth', v: 0.3 }],
    chomp: [{ f: 260, to: 420, d: 0.05, t: 'square', v: 0.18 }],
    pellet: [{ f: 300, to: 900, d: 0.18, t: 'square', v: 0.3 }],
    eatGhost: [{ f: 500, to: 1200, d: 0.2, t: 'square', v: 0.3 }],
    death: [{ f: 600, to: 120, d: 0.7, t: 'sawtooth', v: 0.4 }],
    win: [
      { f: 523, d: 0.12, t: 'square', v: 0.3 }, { f: 659, d: 0.12, t: 'square', v: 0.3 },
      { f: 784, d: 0.12, t: 'square', v: 0.3 }, { f: 1047, d: 0.35, t: 'square', v: 0.3 },
    ],
    lose: [
      { f: 392, d: 0.2, t: 'sawtooth', v: 0.3 }, { f: 330, d: 0.2, t: 'sawtooth', v: 0.3 },
      { f: 262, d: 0.45, t: 'sawtooth', v: 0.3 },
    ],
    draw: [{ f: 440, d: 0.15, t: 'triangle', v: 0.5 }, { f: 440, d: 0.25, t: 'triangle', v: 0.5 }],
  };

  // O navegador só libera o áudio depois de uma interação do usuário.
  function ensureAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      try {
        audioCtx = new AudioContextClass();
        master = audioCtx.createGain();
        master.gain.value = settings.volume;
        master.connect(audioCtx.destination);
      } catch {
        audioCtx = null;
        return null;
      }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  ['pointerdown', 'keydown', 'touchstart'].forEach((type) =>
    window.addEventListener(type, ensureAudio, { passive: true })
  );

  function playTone(ctx, start, note) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const end = start + note.d;
    osc.type = note.t || 'square';
    osc.frequency.setValueAtTime(note.f, start);
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(note.v || 0.3, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  function playNoise(ctx, start, note) {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = noiseBuffer;
    gain.gain.setValueAtTime(note.v || 0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.d);
    source.connect(gain).connect(master);
    source.start(start);
    source.stop(start + note.d + 0.02);
  }

  function play(name) {
    const notes = SOUNDS[name];
    if (!notes || !settings.soundEnabled || settings.volume <= 0) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    let time = ctx.currentTime + 0.005;
    for (const note of notes) {
      if (note.n) playNoise(ctx, time, note);
      else playTone(ctx, time, note);
      if (!note.par) time += note.d;
    }
  }

  // Música de fundo: arpejo curto, começa após o primeiro toque ou tecla.
  const MELODY = [220, 262, 330, 392, 330, 262, 196, 247];
  let beat = 0;
  setInterval(() => {
    if (document.hidden || !audioCtx || !settings.soundEnabled || !settings.volume) return;
    playTone(audioCtx, audioCtx.currentTime, { f: MELODY[beat++ % MELODY.length], d: 0.3, t: 'triangle', v: 0.08 });
  }, 360);

  function setSoundEnabled(enabled) {
    settings = saveSettings({ soundEnabled: enabled });
  }

  function setVolume(volume) {
    settings = saveSettings({ volume });
    if (master) master.gain.value = settings.volume;
  }

  const ICON_ON =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a9 9 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_OFF =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // Cria o botão de som e o controle de volume dentro do elemento recebido.
  function mountSoundControls(container) {
    if (!container) return;
    container.classList.add('sound-controls');
    container.innerHTML = `
      <button type="button" class="icon-btn" data-role="toggle"></button>
      <input type="range" min="0" max="1" step="0.05" aria-label="Volume dos efeitos sonoros" data-role="volume">`;
    const toggle = container.querySelector('[data-role="toggle"]');
    const slider = container.querySelector('[data-role="volume"]');

    function refresh() {
      toggle.innerHTML = settings.soundEnabled ? ICON_ON : ICON_OFF;
      toggle.setAttribute('aria-pressed', String(settings.soundEnabled));
      toggle.setAttribute('aria-label', settings.soundEnabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros');
      slider.value = settings.volume;
      slider.disabled = !settings.soundEnabled;
    }

    toggle.addEventListener('click', () => {
      setSoundEnabled(!settings.soundEnabled);
      refresh();
      play('click');
    });
    slider.addEventListener('input', () => setVolume(Number(slider.value)));
    slider.addEventListener('change', () => play('click'));
    refresh();
  }

  const tone = (f) => { if (settings.soundEnabled && ensureAudio()) playTone(audioCtx, audioCtx.currentTime, { f, d: 0.35, t: "triangle", v: 0.5 }); };
  return { getStats, finishMatch, play, mountSoundControls, tone };
})();

// Proporção do canvas, usada para ajustar a tela do jogo à altura do aparelho.
document.querySelectorAll('.stage canvas').forEach((c) => c.parentElement.style.setProperty('--r', c.width / c.height));

// Ajusta a tela do jogo ao espaço que sobra, para jogar sem rolar a página.
function fitStage() {
  const canvas = document.querySelector('.stage canvas');
  if (!canvas) return;
  const stage = canvas.parentElement, main = stage.parentElement;
  const used = main.lastElementChild.getBoundingClientRect().bottom - main.firstElementChild.getBoundingClientRect().top
    - stage.offsetHeight + document.querySelector('.topbar').offsetHeight + 24;
  const width = Math.max(220, (window.innerHeight - used) * canvas.width / canvas.height);
  stage.style.maxWidth = `min(100%, ${Math.floor(width)}px)`;
}
window.addEventListener('load', fitStage);
window.addEventListener('resize', fitStage);
