/* ============================================================
   全站音效引擎（WebAudio 程序化合成，无外部素材）
   用法：<script src=".../sfx.js"></script>
        SFX.play('whoosh');  SFX.play('riser', {dur:3.5});
   首次用户手势（点击/按键）时自动解锁 AudioContext。
   ============================================================ */
(function () {
  'use strict';
  var ctx = null, master = null, comp = null, noiseBuf = null, wind = null, pad = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain();
    master.gain.value = 0.42;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 24;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    master.connect(comp);
    comp.connect(ctx.destination);
    noiseBuf = makeNoise(2);
    return ctx;
  }

  function makeNoise(sec) {
    var len = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function now() { return ctx.currentTime; }

  /* ---------- 基础构件 ---------- */
  function osc(o) {
    var c = ctx, t = o.at || now();
    var g = c.createGain();
    var a = o.a != null ? o.a : 0.005;
    var d = o.d || 0.2;
    var peak = o.gain != null ? o.gain : 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    var src = c.createOscillator();
    src.type = o.type || 'sine';
    src.frequency.setValueAtTime(o.f, t);
    if (o.f2) src.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + a + d);
    if (o.bendAt) src.frequency.exponentialRampToValueAtTime(Math.max(1, o.f3 || o.f), t + o.bendAt);
    src.connect(g);
    if (o.pan != null && c.createStereoPanner) {
      var p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(master);
    } else g.connect(master);
    src.start(t); src.stop(t + a + d + 0.05);
  }

  function noise(o) {
    var c = ctx, t = o.at || now();
    var src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.Q.value = o.q != null ? o.q : 1;
    if (o.f != null) f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.dur || 0.3));
    var g = c.createGain();
    var dur = o.dur || 0.3;
    var a = o.a != null ? o.a : 0.01;
    var peak = o.gain != null ? o.gain : 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    src.connect(f); f.connect(g);
    if (o.pan != null && c.createStereoPanner) {
      var p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(master);
    } else g.connect(master);
    src.start(t); src.stop(t + a + dur + 0.05);
  }

  /* ---------- 音效库 ---------- */
  var cues = {
    /* UI */
    click: function () {
      noise({ f: 2600, f2: 1200, q: 1.2, dur: 0.045, gain: 0.10 });
      osc({ f: 1400, f2: 900, d: 0.045, gain: 0.05, type: 'triangle' });
    },
    toggle: function () {
      osc({ f: 660, d: 0.07, gain: 0.10, type: 'triangle' });
      osc({ f: 990, d: 0.09, gain: 0.08, type: 'triangle', at: now() + 0.06 });
    },
    ping: function () {
      osc({ f: 1180, d: 0.22, gain: 0.16, type: 'sine' });
      osc({ f: 1770, d: 0.14, gain: 0.06, type: 'sine' });
      noise({ f: 3000, f2: 900, q: 0.8, dur: 0.12, gain: 0.04 });
    },
    chime: function () {
      var t = now();
      [880, 1320, 1760].forEach(function (f, i) {
        osc({ f: f, d: 0.5 - i * 0.1, gain: 0.07 - i * 0.015, type: 'sine', at: t + i * 0.05 });
      });
    },
    whoosh: function (o) {
      var dur = (o && o.dur) || 0.42;
      noise({ type: 'bandpass', f: 260, f2: 1800, q: 0.7, dur: dur, a: 0.05, gain: 0.16 });
      noise({ type: 'bandpass', f: 1800, f2: 420, q: 1.4, dur: dur * 0.8, gain: 0.07, at: now() + dur * 0.25 });
    },
    whooshLong: function () {
      noise({ type: 'bandpass', f: 180, f2: 900, q: 0.5, dur: 1.6, a: 0.35, gain: 0.16 });
      osc({ f: 90, f2: 55, d: 1.2, gain: 0.08, type: 'sine' });
    },
    riser: function (o) {
      var dur = (o && o.dur) || 3.5, t = now();
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.10, t + dur * 0.85);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      var s = ctx.createOscillator(); s.type = 'sawtooth';
      s.frequency.setValueAtTime(50, t);
      s.frequency.exponentialRampToValueAtTime(320, t + dur);
      var f = ctx.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + dur + 0.05);
      noise({ type: 'bandpass', f: 400, f2: 2600, q: 0.6, dur: dur, a: dur * 0.8, gain: 0.05 });
    },
    airy: function () {
      noise({ type: 'lowpass', f: 900, f2: 300, q: 0.4, dur: 1.6, a: 0.5, gain: 0.10 });
    },
    scanWave: function () {
      osc({ f: 150, f2: 52, d: 1.1, gain: 0.16, type: 'sine' });
      noise({ type: 'highpass', f: 2800, f2: 6000, q: 0.7, dur: 1.0, a: 0.06, gain: 0.05 });
    },
    impact: function () {
      osc({ f: 62, f2: 38, d: 0.5, gain: 0.32, type: 'sine' });
      noise({ type: 'lowpass', f: 700, f2: 180, q: 0.6, dur: 0.32, gain: 0.18 });
    },
    splash: function () {
      noise({ type: 'lowpass', f: 5200, f2: 260, q: 0.5, dur: 0.55, gain: 0.20 });
      osc({ f: 200, f2: 70, d: 0.3, gain: 0.10, type: 'sine' });
      for (var i = 0; i < 3; i++) osc({ f: 700 + i * 220, f2: 1200 + i * 300, d: 0.09, gain: 0.04, at: now() + 0.18 + i * 0.07 });
    },
    underwater: function () {
      noise({ type: 'lowpass', f: 420, f2: 180, q: 0.6, dur: 1.6, a: 0.25, gain: 0.13 });
      osc({ f: 46, f2: 38, d: 1.4, gain: 0.10, type: 'sine' });
      for (var i = 0; i < 4; i++) osc({ f: 300 + Math.random() * 500, f2: 700 + Math.random() * 400, d: 0.07, gain: 0.03, at: now() + 0.3 + Math.random() * 0.9 });
    },
    burst: function () {
      osc({ f: 55, f2: 30, d: 0.8, gain: 0.30, type: 'sine' });
      noise({ type: 'highpass', f: 1200, f2: 6000, q: 0.5, dur: 1.1, a: 0.01, gain: 0.14 });
      [1320, 1760, 2640].forEach(function (f, i) { osc({ f: f, d: 1.0 - i * 0.2, gain: 0.04, at: now() + 0.05 + i * 0.04, type: 'sine' }); });
    },
    wipe: function () {
      noise({ type: 'bandpass', f: 2400, f2: 600, q: 0.8, dur: 0.45, a: 0.02, gain: 0.08 });
    },

    /* 机械 / 流水线 */
    mechStart: function () {
      var t = now();
      osc({ f: 42, f2: 78, d: 0.9, gain: 0.20, type: 'sawtooth' });
      noise({ type: 'lowpass', f: 500, f2: 200, q: 0.6, dur: 0.7, gain: 0.12 });
      setTimeout(function () { cues.clunk(); }, 420);
    },
    clunk: function () {
      noise({ type: 'bandpass', f: 420, q: 2.2, dur: 0.08, gain: 0.16 });
      osc({ f: 110, f2: 60, d: 0.12, gain: 0.10, type: 'triangle' });
    },
    weld: function () {
      for (var i = 0; i < 9; i++) {
        noise({ type: 'highpass', f: 3000 + Math.random() * 2500, q: 0.8, dur: 0.05, gain: 0.05, at: now() + i * 0.06 + Math.random() * 0.02 });
      }
      noise({ type: 'bandpass', f: 5200, q: 0.5, dur: 0.55, a: 0.02, gain: 0.04 });
    },
    spray: function () {
      noise({ type: 'highpass', f: 1800, f2: 3200, q: 0.5, dur: 0.8, a: 0.06, gain: 0.09 });
      noise({ type: 'bandpass', f: 700, q: 1.2, dur: 0.8, a: 0.08, gain: 0.05 });
    },
    wrench: function () {
      var t = now();
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.02);
      g.gain.setValueAtTime(0.06, t + 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      var s = ctx.createOscillator(); s.type = 'square'; s.frequency.setValueAtTime(180, t);
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.45);
      setTimeout(function () { cues.clunk(); }, 400);
    },
    scanBeep: function () {
      osc({ f: 900, f2: 1500, d: 0.12, gain: 0.10, type: 'sine' });
      setTimeout(function () { osc({ f: 1800, d: 0.1, gain: 0.07, type: 'sine' }); }, 120);
    },
    check: function () {
      osc({ f: 1320, d: 0.09, gain: 0.09, type: 'sine' });
      osc({ f: 1760, d: 0.16, gain: 0.07, type: 'sine', at: now() + 0.08 });
    },
    engine: function () {
      var t = now();
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      var s = ctx.createOscillator(); s.type = 'sawtooth';
      s.frequency.setValueAtTime(45, t); s.frequency.exponentialRampToValueAtTime(110, t + 1.1);
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1600, t + 1.0);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 1.5);
      noise({ type: 'lowpass', f: 350, f2: 900, q: 0.5, dur: 1.2, a: 0.2, gain: 0.07 });
    },

    /* 拆解层级 */
    layer1: function () { noise({ type: 'bandpass', f: 1800, f2: 500, q: 2.5, dur: 0.3, gain: 0.12 }); osc({ f: 220, f2: 110, d: 0.3, gain: 0.08, type: 'triangle' }); },
    layer2: function () { osc({ f: 70, f2: 180, d: 0.45, gain: 0.14, type: 'sine' }); osc({ f: 140, d: 0.35, gain: 0.05, type: 'triangle' }); },
    layer3: function () { osc({ f: 620, f2: 1240, d: 0.12, gain: 0.08, type: 'square' }); osc({ f: 1480, d: 0.1, gain: 0.05, type: 'sine', at: now() + 0.1 }); },
    layer4: function () { osc({ f: 880, d: 0.14, gain: 0.06, type: 'sine' }); osc({ f: 1320, d: 0.18, gain: 0.05, type: 'sine', at: now() + 0.08 }); },
    explode: function () { whooshLong(); setTimeout(function () { cues.clunk(); }, 300); setTimeout(function () { cues.clunk(); }, 520); },
    assemble: function () { noise({ type: 'bandpass', f: 600, f2: 2400, q: 0.6, dur: 0.5, a: 0.2, gain: 0.10 }); setTimeout(function () { cues.clunk(); }, 420); setTimeout(function () { cues.check(); }, 520); },

    /* 结尾视频 */
    takeoff: function () { riser({ dur: 2.2 }); whooshLong(); },
    finaleChord: function () {
      var t = now();
      [196, 293.66, 392, 587.33].forEach(function (f, i) {
        var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.055, t + 0.4);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
        var s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = f;
        s.connect(g); g.connect(master); s.start(t); s.stop(t + 3.3);
      });
      noise({ type: 'highpass', f: 3200, q: 0.6, dur: 2.4, a: 0.6, gain: 0.03 });
    },
    glitch: function () {
      var t = now();
      for (var i = 0; i < 6; i++) {
        var at = t + i * 0.05;
        osc({ f: 1100 - i * 120, f2: 300 - i * 30, d: 0.035, gain: 0.07, type: 'square', at: at });
        noise({ type: 'highpass', f: 2500, q: 0.7, dur: 0.03, gain: 0.06, at: at });
      }
      osc({ f: 220, f2: 70, d: 0.5, gain: 0.10, type: 'sawtooth', at: t + 0.1 });
    },
    curtain: function () { noise({ type: 'lowpass', f: 900, f2: 260, q: 0.7, dur: 0.9, a: 0.15, gain: 0.12 }); setTimeout(function () { cues.clunk(); }, 520); }
  };

  /* ---------- 持续音床 ---------- */
  function windBedStart() {
    if (wind || !ensure()) return;
    var c = ctx, t = now();
    var src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 0.6;
    var lfo = c.createOscillator(); lfo.frequency.value = 0.13;
    var lfoG = c.createGain(); lfoG.gain.value = 190;
    lfo.connect(lfoG); lfoG.connect(f.frequency);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.085, t + 1.2);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); lfo.start(t);
    wind = { src: src, lfo: lfo, gain: g };
  }
  function windBedStop(sec) {
    if (!wind) return;
    var w = wind; wind = null;
    var t = now(), d = sec || 1.2;
    try {
      w.gain.gain.cancelScheduledValues(t);
      w.gain.gain.setValueAtTime(w.gain.gain.value, t);
      w.gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      w.src.stop(t + d + 0.1); w.lfo.stop(t + d + 0.1);
    } catch (e) {}
  }

  /* 20–30s 环境 / 音乐床（视频用）：暖垫 + 风声 + 缓慢和声 */
  function padBedStart(sec) {
    if (pad || !ensure()) return;
    var c = ctx, t = now();
    var dur = sec || 28;
    var bus = c.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.exponentialRampToValueAtTime(0.10, t + 1.6);
    bus.gain.setValueAtTime(0.10, t + dur - 3.2);
    bus.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    bus.connect(master);

    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.4; lp.connect(bus);

    var notes = [98, 146.83, 196, 246.94];
    notes.forEach(function (f, i) {
      var o = c.createOscillator(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f;
      var det = c.createOscillator(); det.type = 'sine'; det.frequency.value = f * 1.004;
      var g = c.createGain(); g.gain.value = 0.18 / (i + 1);
      o.connect(g); det.connect(g); g.connect(lp);
      o.start(t); det.start(t);
      o.stop(t + dur + 0.2); det.stop(t + dur + 0.2);
    });

    var src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var nf = c.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 500;
    var ng = c.createGain(); ng.gain.value = 0.5;
    src.connect(nf); nf.connect(ng); ng.connect(bus);
    src.start(t); src.stop(t + dur + 0.2);

    pad = { bus: bus, src: src, stopAt: t + dur };
  }
  function padBedStop(sec) {
    if (!pad) return;
    var p = pad; pad = null;
    var t = now(), d = sec || 1.6;
    try {
      p.bus.gain.cancelScheduledValues(t);
      p.bus.gain.setValueAtTime(p.bus.gain.value, t);
      p.bus.gain.exponentialRampToValueAtTime(0.0001, t + d);
      p.src.stop(t + d + 0.1);
    } catch (e) {}
  }

  /* ---------- 对外 API ---------- */
  function play(name, opts) {
    try {
      if (!ensure()) return;
      if (ctx.state === 'suspended') { ctx.resume(); }
      var fn = cues[name];
      if (fn) fn(opts || {});
    } catch (e) { /* 静默失败，不影响演示 */ }
  }

  window.SFX = {
    play: play,
    whoosh: function (o) { play('whoosh', o); },
    windStart: windBedStart,
    windStop: windBedStop,
    padStart: padBedStart,
    padStop: padBedStop
  };

  // 首次手势解锁（点击/按键任一次即可）
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function once() {
      ensure();
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (e2) { window.removeEventListener(e2, once); });
    }, { passive: true });
  });
})();
