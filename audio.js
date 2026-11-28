/* 夜班保安 · 音频层（Web Audio 合成，无外部音频文件） */
(() => {
const AC = window.AudioContext || window.webkitAudioContext;
let ctx = null, master = null, droneNodes = [], whisperNodes = [], musBoxTimer = null, enabled = true;
function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); } catch (e) { enabled = false; }
}
function now() { return ctx ? ctx.currentTime : 0; }
function noiseBuffer(dur) {
  const len = Math.floor(ctx.sampleRate * dur); const b = ctx.createBuffer(1, len, ctx.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(freq, dur, vol, type, when) {
  if (!enabled) return; init(); if (!ctx) return;
  const t = (when || now()); const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); env(g, t, 0.01, dur, vol);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, filterFreq, when) {
  if (!enabled) return; init(); if (!ctx) return;
  const t = when || now(); const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur);
  const g = ctx.createGain(); env(g, t, 0.005, dur, vol);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 4000;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
const SFX = {
  init,
  ding(creepy) {
    if (!enabled) return; init(); if (!ctx) return;
    const t = now();
    if (creepy) { tone(660, 0.5, 0.12, 'sine', t); tone(655, 0.55, 0.1, 'sine', t + 0.02); }
    else { tone(880, 0.12, 0.1, 'sine', t); tone(1320, 0.18, 0.08, 'sine', t + 0.09); }
  },
  staticBurst(dur, vol) { noise(dur || 0.3, vol || 0.2, 6000); },
  knock(n, gap, vol) {
    if (!enabled) return; init(); if (!ctx) return;
    const t0 = now(); n = n || 3; gap = gap || 0.35; vol = vol || 0.4;
    for (let i = 0; i < n; i++) {
      const t = t0 + i * gap;
      noise(0.09, vol, 900, t); tone(140, 0.12, vol * 0.5, 'sine', t);
    }
  },
  step(vol) { noise(0.12, vol || 0.25, 500); tone(90, 0.1, (vol || 0.25) * 0.4, 'sine'); },
  whisper(dur, vol) {
    if (!enabled) return; init(); if (!ctx) return;
    const t = now(); dur = dur || 1.5; vol = vol || 0.15;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 1.4;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 4.5; const lg = ctx.createGain(); lg.gain.value = 380;
    lfo.connect(lg); lg.connect(bp.frequency);
    const g = ctx.createGain(); env(g, t, 0.3, dur - 0.2, vol);
    src.connect(bp); bp.connect(g); g.connect(master); src.start(t); lfo.start(t); src.stop(t + dur); lfo.stop(t + dur);
  },
  whispers(on, dur) { if (on) { SFX.whisper(dur || 6000 / 1000, 0.1); } },
  droneOn(vol) {
    if (!enabled) return; init(); if (!ctx) return; SFX.droneOff(true);
    const t = now(); vol = vol || 1;
    [55, 55.6, 82.5].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((i === 2 ? 0.018 : 0.035) * vol, t + 2);
      o.connect(g); g.connect(master); o.start(t); droneNodes.push([o, g]);
    });
  },
  droneOff(fast) {
    if (!ctx) return; const t = now();
    droneNodes.forEach(([o, g]) => { try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + (fast ? 0.3 : 1.2)); o.stop(t + (fast ? 0.4 : 1.4)); } catch (e) { } });
    droneNodes = [];
  },
  musicBox(on, vol) {
    if (!on) { clearInterval(musBoxTimer); musBoxTimer = null; return; }
    if (musBoxTimer) return;
    const notes = [1318, 1568, 1760, 1568, 1318, 1175, 1047, 1175];
    let i = 0; vol = vol || 0.05;
    musBoxTimer = setInterval(() => { if (Math.random() < 0.75) tone(notes[i++ % notes.length], 0.6, vol, 'sine'); }, 900 + Math.random() * 600);
  },
  heartbeat(bpm) {
    if (!enabled) return; init(); if (!ctx) return;
    const t = now(); const gap = 60 / (bpm || 80);
    tone(60, 0.14, 0.35, 'sine', t); tone(55, 0.16, 0.28, 'sine', t + 0.22);
    tone(60, 0.14, 0.3, 'sine', t + gap); tone(55, 0.16, 0.24, 'sine', t + gap + 0.22);
  },
  scream() {
    if (!enabled) return; init(); if (!ctx) return;
    const t = now(); const src = ctx.createBufferSource(); src.buffer = noiseBuffer(1.3);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2200, t + 0.15); f.frequency.linearRampToValueAtTime(700, t + 1.1);
    const g = ctx.createGain(); env(g, t, 0.03, 1.2, 0.5);
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
    tone(1200, 0.4, 0.2, 'sawtooth', t);
  },
  heartStop() { SFX.droneOff(true); tone(70, 0.5, 0.4, 'sine'); },
  speak(text, opt) {
    if (!enabled || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
      u.lang = 'zh-CN'; u.rate = (opt && opt.rate) || 0.8; u.pitch = (opt && opt.pitch) || 0.5; u.volume = (opt && opt.volume) || 0.7;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { }
  },
  stopAll() { SFX.droneOff(true); SFX.musicBox(false); try { speechSynthesis.cancel(); } catch (e) { } }
};
window.SFX = SFX;
})();
