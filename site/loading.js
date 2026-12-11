/* 首屏预加载：图片 / 首屏与谢幕视频 / BGM / 3D 隐藏 iframe 预热
   全部完成或 20s 超时 / 点击跳过 后进入第一页。 */
(function () {
  'use strict';
  var overlay = document.getElementById('bootLoader');
  var fill = document.getElementById('bootFill');
  var pctEl = document.getElementById('bootPct');
  var itemEl = document.getElementById('bootItem');
  var skipBtn = document.getElementById('bootSkip');
  var warmBox = document.getElementById('bootWarm');
  if (!overlay || !fill || !pctEl) return;

  var TIMEOUT = 20000;
  var total = 0, done = 0;
  var finished = false;
  var startedAt = performance.now();
  var bootLog = [];
  window.__bootLog = bootLog;

  function setProgress() {
    var p = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    fill.style.width = p + '%';
    pctEl.textContent = p + '%';
  }
  function setItem(text) {
    if (itemEl) itemEl.textContent = '正在加载：' + text;
  }
  var completeTimer = 0;
  function addDone(w) {
    done += w;
    setProgress();
    if (done >= total && !completeTimer) {
      completeTimer = setTimeout(function () { finish('done'); }, 450);
    }
  }

  function finish(mode) {
    if (finished) return;
    finished = true;
    window.__bootStats = { done: done, total: total, elapsed: Math.round(performance.now() - startedAt), timeout: done < total };
    overlay.classList.add('is-done');
    document.documentElement.classList.remove('is-booting');
    setTimeout(function () { overlay.remove(); }, 560);
    overlay.setAttribute('aria-busy', 'false');
    if (mode === 'skip' && warmBox) {
      setTimeout(function () { warmBox.innerHTML = ''; }, 200);
    }
  }

  if (skipBtn) skipBtn.addEventListener('click', function () { finish('skip'); });
  setTimeout(function () { finish('timeout'); }, TIMEOUT);

  /* ---------- 任务清单 ---------- */
  var imageUrls = [];
  Array.prototype.forEach.call(document.querySelectorAll('.slide[data-bg]'), function (el) {
    var bg = el.getAttribute('data-bg');
    if (bg) imageUrls.push(bg);
  });
  Array.prototype.forEach.call(document.querySelectorAll('.slide img[src]'), function (el) {
    var src = el.getAttribute('src');
    if (src && !/^data:/.test(src)) imageUrls.push(src);
  });
  imageUrls = imageUrls.filter(function (u, i, arr) { return arr.indexOf(u) === i; });

  var PARTS = [
    { src: 'parts/02-pipeline/index.html', label: '智能工厂流水线', weight: 4, settle: 450, pollCanvas: 'canvas' },
    { src: 'parts/03-teardown.html', label: '汽车四层拆解', weight: 4, settle: 450 },
    { src: 'parts/03-supply.html', label: '产业链协同', weight: 3, settle: 350 },
    { src: 'parts/04-sandbox/index.html?direct=1', label: '雄安数字沙盘', weight: 4, settle: 500 },
    { src: 'parts/07-curtain/curtain-call.html', label: '谢幕穿云', weight: 3, settle: 700 }
  ];

  var MEDIA = [
    { url: 'assets/01/p1-bg.mp4', tag: 'video', weight: 2, label: '封面视频' },
    { url: 'parts/07-curtain/assets/video/curtain-flight.mp4', tag: 'video', weight: 2, label: '谢幕视频' },
    { url: 'assets/audio/bgm.mp3', tag: 'audio', weight: 2, label: '背景音乐' }
  ];

  /* 总权重 */
  total += imageUrls.length * 1;
  MEDIA.forEach(function (m) { total += m.weight; });
  PARTS.forEach(function (p) { total += p.weight; });
  setProgress();

  /* ---------- 图片 ---------- */
  imageUrls.forEach(function (url) {
    var img = new Image();
    img.onload = img.onerror = function () {
      if (finished) return;
      addDone(1);
    };
    img.src = url;
  });

  /* ---------- 视频 / 音频 ---------- */
  function loadMedia(m) {
    setItem(m.label);
    var el = document.createElement(m.tag);
    el.preload = 'auto';
    if (m.tag === 'video') {
      el.muted = true;
      el.playsInline = true;
      el.style.cssText = 'position:fixed;left:-12000px;top:0;width:320px;height:180px;';
    }
    var settled = false;
    function ok() {
      if (settled) return;
      settled = true;
      try { el.removeAttribute('src'); el.load && el.load(); el.remove(); } catch (e) {}
      if (finished) return;
      addDone(m.weight);
    }
    el.addEventListener('canplaythrough', ok, { once: true });
    el.addEventListener('loadeddata', function () {
      setTimeout(ok, m.tag === 'audio' ? 1200 : 1800);
    }, { once: true });
    setTimeout(ok, 6000);
    el.src = m.url;
    if (m.tag === 'audio') el.load();
    (document.body || document.documentElement).appendChild(el);
  }
  MEDIA.forEach(loadMedia);

  /* ---------- 3D 部分：隐藏 iframe 依次预热 ---------- */
  var partIndex = 0, partsRunning = 0, PARTS_CONCURRENCY = 4;
  function warmNextPart() {
    if (finished) return;
    while (partsRunning < PARTS_CONCURRENCY && partIndex < PARTS.length) startWarmPart(PARTS[partIndex++]);
  }
  function startWarmPart(p) {
    partsRunning++;
    var rec = { label: p.label, start: Math.round(performance.now() - startedAt), loaded: null, done: null };
    bootLog.push(rec);
    setItem(p.label);
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.setAttribute('tabindex', '-1');
    f.src = p.src;
    f.style.cssText = 'width:1920px;height:1080px;border:0;display:block;';
    warmBox.appendChild(f);

    var settled = false;
    function ok() {
      if (settled) return;
      settled = true;
      setTimeout(function () {
        try { f.remove(); } catch (e) {}
        partsRunning = Math.max(0, partsRunning - 1);
        if (finished) return;
        rec.done = Math.round(performance.now() - startedAt);
        addDone(p.weight);
        setTimeout(warmNextPart, 220);
      }, p.settle);
    }
    f.addEventListener('load', function () {
      rec.loaded = Math.round(performance.now() - startedAt);
      if (!p.pollCanvas) { ok(); return; }
      /* 流水线：等 GLB 真正就绪 */
      var t0 = Date.now();
      (function poll() {
        if (settled) return;
        var ready = false;
        try {
          var d = f.contentWindow && f.contentWindow.document;
          var c = d && d.getElementById(p.pollCanvas);
          ready = c && c.dataset && c.dataset.modelReady === 'true';
        } catch (e) {}
        if (ready || Date.now() - t0 > 2500) ok();
        else setTimeout(poll, 220);
      })();
    }, { once: true });
    setTimeout(ok, 12000);
  }

  warmNextPart();
})();
