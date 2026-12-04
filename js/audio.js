// ============================================================================
// Web Audio API 即時合成音效系統 (零外部音檔依賴，支援離線與 file:// 直接開啟)
// ============================================================================
(function (global) {
  'use strict';

  let ctx = null;
  let muted = false;

  try {
    if (typeof localStorage !== 'undefined') {
      muted = localStorage.getItem('hs_muted') === '1';
    }
  } catch (_) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, vol, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.14, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  const AudioFX = {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('hs_muted', muted ? '1' : '0');
        }
      } catch (_) {}
      return muted;
    },
    play(name, power) {
      if (muted) return;
      switch (name) {
        case 'draw':
          noiseBurst(0.11, 1800, 0.09, 0);
          tone(420, 680, 0.09, 'triangle', 0.05, 0.01);
          break;
        case 'playMinion':
          tone(130, 52, 0.18, 'sine', 0.22, 0);
          noiseBurst(0.14, 500, 0.14, 0);
          tone(330, 495, 0.14, 'triangle', 0.07, 0.04);
          break;
        case 'spell':
          tone(523, 784, 0.18, 'sine', 0.1, 0);
          tone(659, 1046, 0.22, 'triangle', 0.08, 0.06);
          break;
        case 'attack': {
          const heavy = Math.min(1.6, 0.7 + (power || 3) * 0.12);
          tone(150, 40, 0.2 * heavy, 'sawtooth', 0.18, 0);
          noiseBurst(0.16 * heavy, 650, 0.2, 0);
          break;
        }
        case 'heal':
          tone(523.25, 523.25, 0.16, 'sine', 0.09, 0);
          tone(659.25, 659.25, 0.18, 'sine', 0.09, 0.07);
          tone(783.99, 1046.5, 0.26, 'triangle', 0.1, 0.14);
          break;
        case 'armor':
          tone(280, 190, 0.14, 'square', 0.08, 0);
          noiseBurst(0.1, 2400, 0.12, 0.02);
          break;
        case 'shieldBreak':
          noiseBurst(0.18, 3200, 0.16, 0);
          tone(1200, 380, 0.2, 'triangle', 0.1, 0);
          break;
        case 'freeze':
          tone(1100, 1650, 0.15, 'sine', 0.09, 0);
          noiseBurst(0.12, 3800, 0.08, 0.02);
          break;
        case 'secret':
          tone(392, 415, 0.22, 'triangle', 0.1, 0);
          tone(587, 554, 0.28, 'sine', 0.1, 0.1);
          break;
        case 'turnStart':
          tone(293.66, 293.66, 0.14, 'triangle', 0.12, 0);
          tone(440, 440, 0.28, 'triangle', 0.14, 0.11);
          break;
        case 'victory':
          tone(523.25, 523.25, 0.16, 'triangle', 0.13, 0);
          tone(659.25, 659.25, 0.16, 'triangle', 0.13, 0.14);
          tone(783.99, 783.99, 0.18, 'triangle', 0.13, 0.28);
          tone(1046.5, 1046.5, 0.45, 'triangle', 0.16, 0.44);
          break;
        case 'defeat':
          tone(392, 370, 0.25, 'sawtooth', 0.09, 0);
          tone(349, 311, 0.3, 'sawtooth', 0.09, 0.22);
          tone(293, 220, 0.5, 'sine', 0.12, 0.46);
          break;
        case 'error':
          tone(160, 120, 0.14, 'sawtooth', 0.09, 0);
          break;
        case 'click':
          tone(640, 520, 0.05, 'triangle', 0.06, 0);
          break;
      }
    }
  };

  global.AudioFX = AudioFX;
})(typeof window !== 'undefined' ? window : globalThis);
