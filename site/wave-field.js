/* ============================================================
   点阵波场 · Dot-field wave background
   全屏 Canvas，固定铺底；无鼠标交互。
   近层：三源干涉；远层：只跟 1 号源单波，速度 ×0.62。
   dpr = min(devicePixelRatio, 2)。
   ------------------------------------------------------------
   关于波长 780（交接说明，请保留）：
   源间距 ÷ 波长 ≈ 0.7，干涉纹会退化为大尺度明暗流动，
   画面是“雾”不是“网”。若想要节点分明的干涉网格，
   把波长降到 ≤ 350。不要以为是参数没调好。
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('waveField');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: true });

  /* 低配应急：地址加 ?lite=1；慢机也会自动进入 LITE */
  var LITE = /(?:\?|&)lite=1(?:&|$)/.test(location.search);
  var STILL = /(?:\?|&)still=1(?:&|$)/.test(location.search);
  var autoLite = false;

  /* 主题：current / stage / day / hybrid / paper */
  var themeMatch = /(?:\?|&)theme=([^&]+)/.exec(location.search);
  var THEME_NAME = themeMatch ? decodeURIComponent(themeMatch[1]) : 'night4';
  var THEMES = {
    current: {
      trough: [196, 212, 208], peak: [110, 126, 255],
      glowRGB: '140,170,235', glowMode: 'lighter', glowMul: 1,
      alphaMul: 1, glowRadius: 340
    },
    stage: {
      trough: [190, 210, 225], peak: [135, 155, 255],
      glowRGB: '130,180,255', glowMode: 'lighter', glowMul: 1.8,
      alphaMul: 1.05, glowRadius: 360
    },
    night1: {
      trough: [198, 214, 224], peak: [126, 146, 255],
      glowRGB: '130,170,235', glowMode: 'lighter', glowMul: 1.2,
      alphaMul: 1.05, glowRadius: 340
    },
    night2: {
      trough: [206, 220, 234], peak: [140, 160, 255],
      glowRGB: '140,190,255', glowMode: 'lighter', glowMul: 1.6,
      alphaMul: 1.16, glowRadius: 360
    },
    night3: {
      trough: [216, 229, 242], peak: [152, 172, 255],
      glowRGB: '150,205,255', glowMode: 'lighter', glowMul: 2.0,
      alphaMul: 1.30, glowRadius: 380
    },
    night4: {
      trough: [222, 230, 240], peak: [255, 228, 175],
      glowRGB: '255,205,130', glowMode: 'lighter', glowMul: 1.5,
      alphaMul: 1.18, glowRadius: 350
    },
    day: {
      trough: [82, 102, 128], peak: [26, 52, 128],
      glowRGB: '70,100,180', glowMode: 'source-over', glowMul: 2.0,
      alphaMul: .94, glowRadius: 300
    },
    hybrid: {
      trough: [82, 102, 128], peak: [26, 52, 128],
      glowRGB: '70,100,180', glowMode: 'source-over', glowMul: 2.0,
      alphaMul: .94, glowRadius: 300
    },
    paper: {
      trough: [130, 124, 114], peak: [55, 63, 74],
      glowRGB: '90,90,90', glowMode: 'source-over', glowMul: .35,
      alphaMul: .65, glowRadius: 280
    }
  };
  var THEME = THEMES[THEME_NAME] || THEMES.current;
  document.documentElement.dataset.theme = THEME_NAME;
  if (STILL) document.documentElement.dataset.still = '1';

  var TAU = Math.PI * 2;
  var C = 116;                 // px/s
  var BASE_LAMBDA = 780;
  var EDGE = 90;
  var ALPHA_BASE = 0.132;
  var RADIUS_BASE = 1.3;
  var FAR_SPEED = 0.62;
  var FAR_ALPHA = 0.45;
  var FAR_RADIUS = 0.72;
  var GLOW_RGB = THEME.glowRGB;
  var GLOW_MODE = THEME.glowMode;
  var GLOW_MUL = THEME.glowMul;
  var GLOW_RADIUS = THEME.glowRadius || 340;
  var ALPHA_MUL = THEME.alphaMul || 1;
  var MAX_ALPHA = 0.65;

  var W = 0, H = 0, DPR = 1;
  var near = [];
  var far = [];
  var farEnabled = true;
  var spacing = 15;
  var glowRadius = 340;

  var SOURCE_BASE = [
    [0.30, 0.42],
    [0.70, 0.36],
    [0.52, 0.68]
  ];
  var SOURCE_PHI = [0.35, 2.15, 4.05];
  var SOURCE_MULT = [0.88, 1.00, 1.13];

  /* 1024 长查表：raw^2.2，避免每帧 pow */
  var CRS_LUT = new Float32Array(1024);
  for (var li = 0; li < 1024; li++) {
    CRS_LUT[li] = Math.pow(li / 1023, 2.2);
  }

  /* ±0.5px 确定性抖动：同一 seed 永远一致 */
  function hash2(x, y, seed) {
    var h = Math.imul(x | 0, 374761393) ^
            Math.imul(y | 0, 668265263) ^
            Math.imul(seed | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function smoothstep(a, b, x) {
    if (x <= a) return 0;
    if (x >= b) return 1;
    var t = (x - a) / (b - a);
    return t * t * (3 - 2 * t);
  }

  function vnoise(x, y, seed) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf);
    var v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi, seed);
    var b = hash2(xi + 1, yi, seed);
    var c = hash2(xi, yi + 1, seed);
    var d = hash2(xi + 1, yi + 1, seed);
    return (a * (1 - u) + b * u) * (1 - v) +
           (c * (1 - u) + d * u) * v;
  }

  /* 3 阶 fbm：.55 / .28 / .17 */
  function fbm(x, y) {
    return 0.55 * vnoise(x, y, 17) +
           0.28 * vnoise(x * 2 + 17.3, y * 2 + 9.1, 29) +
           0.17 * vnoise(x * 4 + 31.7, y * 4 + 23.9, 41);
  }

  function colorFor(q) {
    var k = Math.pow(q / 7, 0.8);
    var t = THEME.trough, p = THEME.peak;
    var r = Math.round(t[0] + (p[0] - t[0]) * k);
    var g = Math.round(t[1] + (p[1] - t[1]) * k);
    var b = Math.round(t[2] + (p[2] - t[2]) * k);
    return r + ',' + g + ',' + b;
  }
  var COLORS = [];
  for (var ci = 0; ci <= 7; ci++) COLORS.push(colorFor(ci));
  var STYLE_CACHE = new Array(8 * 256);
  function styleFor(q, aq) {
    var key = q * 256 + aq;
    var st = STYLE_CACHE[key];
    if (!st) {
      st = 'rgba(' + COLORS[q] + ',' + (aq / 200).toFixed(3) + ')';
      STYLE_CACHE[key] = st;
    }
    return st;
  }

  function buildLayer(step, ox, oy, isNear) {
    var pts = [];
    var nx = Math.ceil(W / step) + 1;
    var ny = Math.ceil(H / step) + 1;
    var scale = Math.max(W, H) / 2.6;
    var seed = isNear ? 0x51ed270b : 0x2f6e2b1d;
    for (var iy = 0; iy < ny; iy++) {
      for (var ix = 0; ix < nx; ix++) {
        var gx = ox + ix * step;
        var gy = oy + iy * step;
        var jx = (hash2(ix, iy, seed) - 0.5);
        var jy = (hash2(ix, iy, seed ^ 0x9e3779b9) - 0.5);
        var x = gx + jx;
        var y = gy + jy;
        var cm = smoothstep(0.30, 0.70, fbm(x / scale, y / scale));
        var ef = smoothstep(0, EDGE, Math.min(x, W - x, y, H - y));
        pts.push({
          x: x,
          y: y,
          cm: cm,
          ef: ef,
          spark: isNear && hash2(ix, iy, seed ^ 0x85ebca6b) < 0.015
        });
      }
    }
    return pts;
  }

  function rebuild() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var mobile = W < 900;
    spacing = mobile ? 22 : (LITE ? 22 : 15);
    BASE_LAMBDA = mobile ? 560 : 780;
    glowRadius = mobile ? 260 : (LITE ? 260 : GLOW_RADIUS);
    farEnabled = !mobile && !LITE;

    near = buildLayer(spacing, 0, 0, true);
    far = farEnabled ? buildLayer(spacing * 1.5, spacing * 0.75, spacing * 0.75, false) : [];
  }

  function addPoint(groups, x, y, r, crs, a) {
    if (a <= 0 || r <= 0.05) return;
    var q = Math.round(crs * 7);
    if (q < 0) q = 0; else if (q > 7) q = 7;
    var aq = Math.round(a * 200);
    if (aq <= 0) return;
    if (aq > 200) aq = 200;
    var key = q * 256 + aq;
    var g = groups.get(key);
    if (!g) {
      g = { style: styleFor(q, aq), pts: [] };
      groups.set(key, g);
    }
    g.pts.push(x, y, r);
  }

  function drawGroups(groups) {
    groups.forEach(function (g) {
      var pts = g.pts;
      if (!pts.length) return;
      ctx.fillStyle = g.style;
      ctx.beginPath();
      for (var i = 0; i < pts.length; i += 3) {
        var x = pts[i], y = pts[i + 1], r = pts[i + 2];
        /* 1.3px 级细点用矩形子路径足够接近圆点，避免数万段 arc 的栅格化开销 */
        if (r <= 1.55) {
          ctx.rect(x - r, y - r, r * 2, r * 2);
        } else {
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
      }
      ctx.fill();
    });
  }

  function drawGlows(t) {
    ctx.save();
    ctx.globalCompositeOperation = GLOW_MODE;
    if (GLOW_MUL <= 0) { ctx.restore(); return; }
    for (var i = 0; i < 3; i++) {
      var ang = TAU * t / 60 + SOURCE_PHI[i];
      var sx = (SOURCE_BASE[i][0] + 0.05 * Math.sin(ang)) * W;
      var sy = (SOURCE_BASE[i][1] + 0.05 * Math.cos(TAU * t / 60 * 0.8 + SOURCE_PHI[i])) * H;
      var pulse = 0.5 + 0.5 * Math.sin(TAU * t / 7.5 + i * 2.1);
      var a = (0.026 + 0.020 * pulse) * GLOW_MUL;
      var grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowRadius);
      grad.addColorStop(0, 'rgba(' + GLOW_RGB + ',' + a.toFixed(4) + ')');
      grad.addColorStop(0.5, 'rgba(' + GLOW_RGB + ',' + (a * 0.6).toFixed(4) + ')');
      grad.addColorStop(1, 'rgba(' + GLOW_RGB + ',0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, glowRadius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    drawGlows(t);

    /* 每帧只算 3 个源的位置 */
    var src = [];
    var baseAng = TAU * t / 60;
    for (var si = 0; si < 3; si++) {
      var phi = SOURCE_PHI[si];
      var lam = BASE_LAMBDA * SOURCE_MULT[si];
      var k = TAU / lam;
      src.push({
        x: (SOURCE_BASE[si][0] + 0.05 * Math.sin(baseAng + phi)) * W,
        y: (SOURCE_BASE[si][1] + 0.05 * Math.cos(baseAng * 0.8 + phi)) * H,
        k: k,
        wt: C * t * k,
        lam: lam
      });
    }

    /* 近层：三源干涉 */
    var nearGroups = new Map();
    for (var ni = 0; ni < near.length; ni++) {
      var p = near[ni];
      var acc = 0;
      for (var sj = 0; sj < 3; sj++) {
        var dx = p.x - src[sj].x;
        var dy = p.y - src[sj].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        acc += Math.sin(dist * src[sj].k - src[sj].wt);
      }
      var raw = 0.5 + acc / 6;
      if (raw < 0) raw = 0; else if (raw > 1) raw = 1;
      var crs = CRS_LUT[(raw * 1023) | 0];
      var hot = smoothstep(0.72, 1, raw);
      var a = ALPHA_BASE * ALPHA_MUL * (0.62 + 0.38 * p.cm) *
              (0.52 + 2.20 * crs) * p.ef;
      a *= 1 + hot;
      var r = RADIUS_BASE * (0.85 + 0.70 * crs) * (1 + 0.35 * hot);
      if (p.spark && crs > 0.72) {
        var sp = smoothstep(0.72, 1, crs);
        a *= 1 + 1.2 * sp;
        r *= 1 + 0.5 * sp;
      }
      if (a > MAX_ALPHA) a = MAX_ALPHA;
      addPoint(nearGroups, p.x, p.y, r, crs, a);
    }

    /* 远层：只跟 1 号源单波，速度 ×0.62，不做干涉 */
    var farGroups = new Map();
    if (farEnabled) {
      var k0 = src[0].k;
      var wtFar = C * FAR_SPEED * t * k0;
      for (var fi = 0; fi < far.length; fi++) {
        var fp = far[fi];
        var fdx = fp.x - src[0].x;
        var fdy = fp.y - src[0].y;
        var fd = Math.sqrt(fdx * fdx + fdy * fdy);
        var fr = 0.5 + Math.sin(fd * k0 - wtFar) / 2;
        if (fr < 0) fr = 0; else if (fr > 1) fr = 1;
        var fcrs = CRS_LUT[(fr * 1023) | 0];
        var fa = ALPHA_BASE * ALPHA_MUL * FAR_ALPHA *
                 (0.62 + 0.38 * fp.cm) *
                 (0.52 + 2.20 * fcrs) * fp.ef;
        var frr = RADIUS_BASE * FAR_RADIUS * (0.85 + 0.70 * fcrs);
        if (fa > MAX_ALPHA) fa = MAX_ALPHA;
        addPoint(farGroups, fp.x, fp.y, frr, fcrs, fa);
      }
    }

    drawGroups(farGroups);
    drawGroups(nearGroups);
  }

  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(reduceMQ && reduceMQ.matches);
  var rafId = 0;

  var lastDrawAt = 0;
  var lastFrameAt = 0;
  var slowFrames = 0;
  var slowLevel = 0;

  function fallbackToLite() {
    if (LITE) return;
    LITE = true;
    autoLite = true;
    stop();
    rebuild();
    start();
    try {
      document.dispatchEvent(new CustomEvent('wave:lite', { detail: { auto: true } }));
    } catch (e) { /* 老浏览器忽略 */ }
  }

  function frame(now) {
    rafId = 0;
    if (document.hidden) return;
    /* 正常机 60fps；慢机自动 LITE 后降到 30fps，把 CPU/GPU 留给正文和交互 */
    var interval = LITE ? 33 : 16;
    if (now - lastDrawAt < interval) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    var lag = lastFrameAt ? now - lastFrameAt : 32;
    lastFrameAt = now;
    lastDrawAt = now;
    var t0 = performance.now();
    draw(now / 1000);
    var cost = performance.now() - t0;

    if (!LITE && !autoLite) {
      if (cost > 11 || lag > 23) slowFrames += 2;
      else slowFrames = Math.max(0, slowFrames - 1);
      if (slowFrames > 24) {
        fallbackToLite();
        return;
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    lastDrawAt = 0;
    lastFrameAt = 0;
    if (reduced || STILL) { draw(performance.now() / 1000); return; }
    if (rafId) return;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      stop();
      rebuild();
      start();
    }, 140);
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  if (reduceMQ) {
    var onReduce = function () {
      reduced = reduceMQ.matches;
      stop();
      if (reduced) draw(performance.now() / 1000);
      else start();
    };
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduce);
    else if (reduceMQ.addListener) reduceMQ.addListener(onReduce);
  }

  rebuild();
  start();

  /* 便于验收点数；不提供鼠标交互 */
  window.__waveField = {
    counts: function () {
      return { near: near.length, far: far.length, total: near.length + far.length };
    },
    lite: function () { return LITE; },
    autoLite: function () { return autoLite; },
    pause: stop,
    resume: start,
    redraw: function () { draw(performance.now() / 1000); }
  };
})();
