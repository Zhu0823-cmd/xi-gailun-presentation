/* ============================================================
   网页背景特效：等高线地形（源自 源文件/网页背景特效/bg-contour.html）
   抽成站点背景层：canvas#contourField 铺底，z-index 0。
   保留原调参注释：改亮度时四层同乘一个系数，别只动底板。
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('contourField');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MOBILE = window.innerWidth < 760;

  var CFG = {
    step: MOBILE ? 14 : 10,
    levels: MOBILE ? 11 : 15,
    scale: MOBILE ? 280 : 350,
    drift: MOBILE ? 0.06 : 0.09,
    bold: 5,
    blur: 2,
    fps: 30
  };

  var W = 0, H = 0, DPR = 1;
  var gw = 0, gh = 0;
  var field = null;
  var cMin = null, cMax = null;
  var hMin = 0, hMax = 1;
  var paused = false;
  var raf = 0;
  var lastDraw = 0;
  var t0 = performance.now();

  /* ── 噪声 ── */
  function hash(i, j) {
    var n = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf);
    var v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi);
    var c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }
  function fbm(x, y) {
    return 0.65 * noise(x, y) + 0.35 * noise(x * 2.03 + 11.3, y * 2.03 + 7.7);
  }
  function height(x, y) {
    var f = 1 / CFG.scale;
    var qx = fbm(x * f, y * f);
    var qy = fbm(x * f + 5.2, y * f + 1.3);
    return fbm(x * f + 1.7 * qx, y * f + 1.7 * qy);
  }

  function blurInto(src, dst, w, h) {
    for (var j = 0; j < h; j++) {
      for (var i = 0; i < w; i++) {
        var k = j * w + i;
        var xl = i > 0 ? -1 : 0, xr = i < w - 1 ? 1 : 0;
        var yu = j > 0 ? -w : 0, yd = j < h - 1 ? w : 0;
        dst[k] = (src[k] * 4 + src[k + xl] + src[k + xr] + src[k + yu] + src[k + yd] +
          (src[k + xl + yu] + src[k + xr + yu] + src[k + xl + yd] + src[k + xr + yd]) * 0.5) / 10;
      }
    }
  }

  function buildField() {
    gw = Math.ceil(W / CFG.step) + 1;
    gh = Math.ceil(H / CFG.step) + 1;
    field = new Float32Array(gw * gh);
    for (var j = 0; j < gh; j++) {
      for (var i = 0; i < gw; i++) {
        field[j * gw + i] = height(i * CFG.step, j * CFG.step);
      }
    }
    var tmp = new Float32Array(field.length);
    for (var p = 0; p < CFG.blur; p++) {
      blurInto(field, tmp, gw, gh);
      field.set(tmp);
    }
    var lo = Infinity, hi = -Infinity;
    for (var k = 0; k < field.length; k++) {
      if (field[k] < lo) lo = field[k];
      if (field[k] > hi) hi = field[k];
    }
    var span = hi - lo || 1;
    for (var m = 0; m < field.length; m++) field[m] = (field[m] - lo) / span;
    hMin = 0; hMax = 1;

    var cw = gw - 1, chh = gh - 1;
    cMin = new Float32Array(cw * chh);
    cMax = new Float32Array(cw * chh);
    for (var jj = 0; jj < chh; jj++) {
      for (var ii = 0; ii < cw; ii++) {
        var row = jj * gw + ii;
        var va = field[row], vb = field[row + 1];
        var vc = field[row + gw + 1], vd = field[row + gw];
        var mn = va, mx = va;
        if (vb < mn) mn = vb; if (vb > mx) mx = vb;
        if (vc < mn) mn = vc; if (vc > mx) mx = vc;
        if (vd < mn) mn = vd; if (vd > mx) mx = vd;
        cMin[jj * cw + ii] = mn;
        cMax[jj * cw + ii] = mx;
      }
    }
  }

  function trace(level, path) {
    var s = CFG.step;
    var f = field, G = gw;
    var px = [0, 0, 0, 0], py = [0, 0, 0, 0];
    var any = false;
    for (var j = 0; j < gh - 1; j++) {
      var row = j * G;
      var y0 = j * s, y1 = y0 + s;
      for (var i = 0; i < G - 1; i++) {
        var ci = j * (G - 1) + i;
        if (level < cMin[ci] || level > cMax[ci]) continue;
        var va = f[row + i];
        var vb = f[row + i + 1];
        var vc = f[row + G + i + 1];
        var vd = f[row + G + i];
        var x0 = i * s, x1 = x0 + s;
        var n = 0;
        if ((va < level) !== (vb < level)) {
          px[n] = x0 + (x1 - x0) * (level - va) / (vb - va); py[n] = y0; n++;
        }
        if ((vb < level) !== (vc < level)) {
          px[n] = x1; py[n] = y0 + (y1 - y0) * (level - vb) / (vc - vb); n++;
        }
        if ((vd < level) !== (vc < level)) {
          px[n] = x0 + (x1 - x0) * (level - vd) / (vc - vd); py[n] = y1; n++;
        }
        if ((va < level) !== (vd < level)) {
          px[n] = x0; py[n] = y0 + (y1 - y0) * (level - va) / (vd - va); n++;
        }
        if (n === 2) {
          path.moveTo(px[0], py[0]); path.lineTo(px[1], py[1]);
          any = true;
        } else if (n === 4) {
          path.moveTo(px[0], py[0]); path.lineTo(px[1], py[1]);
          path.moveTo(px[2], py[2]); path.lineTo(px[3], py[3]);
          any = true;
        }
      }
    }
    return any;
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildField();
  }

  var COLD = [77, 99, 200];
  var WARM = [224, 122, 95];

  function creamPalette() {
    if (document.documentElement.getAttribute('data-sec') !== 'cream' ||
        document.body.dataset.section !== '06') {
      WARM = [224, 122, 95];
      COLD = [77, 99, 200];
      return false;
    }
    WARM = [166, 62, 18];
    COLD = [13, 122, 108];
    return true;
  }

  function draw(t) {
    creamPalette();
    ctx.clearRect(0, 0, W, H);
    var drift = REDUCED ? 0.35 : t * CFG.drift;
    var step = (hMax - hMin) / CFG.levels;
    var kLo = Math.floor(-drift) - 1;
    var kHi = Math.ceil(CFG.levels - drift) + 1;
    for (var k = kLo; k <= kHi; k++) {
      var level = hMin + (k + drift) * step;
      if (level <= hMin + 0.004 || level >= hMax - 0.004) continue;
      var path = new Path2D();
      if (!trace(level, path)) continue;
      var isBold = (((k % CFG.bold) + CFG.bold) % CFG.bold) === 0;
      ctx.strokeStyle = isBold ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.72)';
      ctx.lineWidth = isBold ? 1.5 : 0.7;
      ctx.stroke(path);
    }
    ctx.globalCompositeOperation = 'source-in';
    var grad = ctx.createLinearGradient(-W * 0.05, -H * 0.15, W * 1.05, H * 1.15);
    grad.addColorStop(0, 'rgb(' + WARM[0] + ',' + WARM[1] + ',' + WARM[2] + ')');
    grad.addColorStop(1, 'rgb(' + COLD[0] + ',' + COLD[1] + ',' + COLD[2] + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (paused || document.hidden) return;
    if (now - lastDraw < 1000 / CFG.fps) return;
    lastDraw = now;
    draw((now - t0) / 1000);
  }

  resize();
  if (REDUCED) {
    draw(0);
  } else {
    raf = requestAnimationFrame(frame);
  }

  var rz = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      resize();
      if (REDUCED) draw(0);
    }, 150);
  });

  window.__contour = {
    pause: function () { paused = true; },
    resume: function () { paused = false; }
  };
})();
