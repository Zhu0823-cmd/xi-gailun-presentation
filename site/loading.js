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

  var TIMEOUT = 35000;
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
    if (done >= total - 0.001 && !completeTimer) {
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
    try { window.dispatchEvent(new CustomEvent('boot:done', { detail: { mode: mode } })); } catch (e) {}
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
    { src: 'parts/02-pipeline/index.html', label: '智能工厂流水线', weight: 4, settle: 450, pollCanvas: 'factory-view' },
    { src: 'parts/03-teardown.html', label: '汽车四层拆解', weight: 4, settle: 450 },
    { src: 'parts/03-supply.html', label: '产业链协同', weight: 3, settle: 350 },
    { src: 'parts/04-sandbox/index.html?direct=1', label: '雄安数字沙盘', weight: 4, settle: 500 }
  ];

  var MEDIA = [
    { url: 'assets/01/p1-bg.mp4', tag: 'video', weight: 2, label: '封面视频' },
    { url: 'assets/audio/bgm.mp3', tag: 'audio', weight: 2, label: '背景音乐' }
  ];

  var CURTAIN_VIDEO_URL = 'parts/07-curtain/assets/video/curtain-flight.mp4';
  var CURTAIN_VIDEO_WEIGHT = 6;
  var CURTAIN_SCENE_WEIGHT = 6;

  /* 总权重 */
  total += imageUrls.length * 1;
  MEDIA.forEach(function (m) { total += m.weight; });
  PARTS.forEach(function (p) { total += p.weight; });
  total += CURTAIN_VIDEO_WEIGHT + CURTAIN_SCENE_WEIGHT;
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

  /* ---------- 封面视频 / 音频 ---------- */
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

  /* ---------- 谢幕视频：开场完整下载为内存 Blob URL，彻底消除首次播放等待 ---------- */
  var curtainVideoDone = false;
  var curtainVideoFailed = false;
  var curtainVideoProgress = 0;

  function setCurtainVideoProgress(ratio) {
    if (curtainVideoDone) return;
    var next = Math.max(curtainVideoProgress, Math.min(CURTAIN_VIDEO_WEIGHT, ratio * CURTAIN_VIDEO_WEIGHT));
    var delta = next - curtainVideoProgress;
    if (delta > 0.05) {
      curtainVideoProgress = next;
      if (!finished) addDone(delta);
    }
  }

  function finishCurtainVideoWeight() {
    if (curtainVideoDone) return;
    curtainVideoDone = true;
    var remain = CURTAIN_VIDEO_WEIGHT - curtainVideoProgress;
    curtainVideoProgress = CURTAIN_VIDEO_WEIGHT;
    if (remain > 0 && !finished) addDone(remain);
  }

  function injectVideoBlobToCurtain(blobUrl) {
    if (!blobUrl) return;
    try {
      var frame = document.querySelector('#p18 iframe');
      var win = frame && frame.contentWindow;
      if (win && typeof win.__bindCurtainVideoBlob === 'function') {
        win.__bindCurtainVideoBlob(blobUrl);
      }
    } catch (e) {}
  }

  function preloadCurtainVideo() {
    var rec = { label: '谢幕穿云视频', start: Math.round(performance.now() - startedAt), done: null, bytes: 0 };
    bootLog.push(rec);
    if (location.protocol === 'file:' || typeof fetch !== 'function') {
      curtainVideoFailed = true;
      finishCurtainVideoWeight();
      return Promise.resolve(null);
    }
    setItem('谢幕穿云视频');
    return fetch(CURTAIN_VIDEO_URL).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var enc = res.headers.get('content-encoding');
      var est = (!enc && Number(res.headers.get('content-length'))) || 8053786;
      if (!res.body || typeof res.body.getReader !== 'function') {
        return res.blob();
      }
      var reader = res.body.getReader();
      var chunks = [];
      var loaded = 0;
      var lastPct = -1;
      function pump() {
        return reader.read().then(function (step) {
          if (step.done) {
            rec.bytes = loaded;
            return new Blob(chunks, { type: 'video/mp4' });
          }
          chunks.push(step.value);
          loaded += step.value.byteLength;
          var ratio = Math.min(0.98, loaded / est);
          setCurtainVideoProgress(ratio);
          var pct = Math.floor(ratio * 100);
          if (!finished && pct >= lastPct + 8) {
            lastPct = pct;
            setItem('谢幕穿云视频 ' + pct + '%');
          }
          return pump();
        });
      }
      return pump();
    }).then(function (blob) {
      var blobUrl = URL.createObjectURL(blob);
      window.__curtainVideoBlobUrl = blobUrl;
      rec.done = Math.round(performance.now() - startedAt);
      injectVideoBlobToCurtain(blobUrl);
      finishCurtainVideoWeight();
      return blobUrl;
    }).catch(function () {
      curtainVideoFailed = true;
      rec.done = Math.round(performance.now() - startedAt);
      finishCurtainVideoWeight();
      return null;
    });
  }
  window.__curtainVideoPromise = preloadCurtainVideo();

  /* ---------- 真实挂载并预热 #p18 谢幕 3D 场景与视频首帧（确保 P16→P17 撕裂转场首次即就绪） ---------- */
  function warmRealCurtain() {
    var rec = { label: '谢幕3D与转场', start: Math.round(performance.now() - startedAt), sceneReady: null, videoReady: null, done: null };
    bootLog.push(rec);
    if (location.protocol === 'file:') {
      addDone(CURTAIN_SCENE_WEIGHT);
      return;
    }
    var settled = false;
    var sceneCredited = false;
    var halfWeight = CURTAIN_SCENE_WEIGHT * 0.7;
    var restWeight = CURTAIN_SCENE_WEIGHT - halfWeight;

    function settleAll() {
      if (settled) return;
      settled = true;
      rec.done = Math.round(performance.now() - startedAt);
      if (finished) return;
      addDone(sceneCredited ? restWeight : CURTAIN_SCENE_WEIGHT);
    }

    // 延迟一个事件循环，确保 app.js 已将 #p18 移至 #app 下并触发真实 iframe 挂载
    setTimeout(function () {
      if (typeof window.__ensureCurtainLoaded === 'function') {
        window.__ensureCurtainLoaded();
      }
      var t0 = Date.now();
      (function poll() {
        if (settled) return;
        var sceneReady = false;
        var videoReady = false;
        try {
          var frame = document.querySelector('#p18 iframe');
          var win = frame && frame.contentWindow;
          var doc = frame && frame.contentDocument;
          if (doc && win) {
            var root = doc.querySelector('#curtain-call');
            sceneReady = Boolean(root && root.dataset.status === 'ready' && typeof win.startCurtainEntrance === 'function');
            if (window.__curtainVideoBlobUrl && typeof win.__bindCurtainVideoBlob === 'function') {
              win.__bindCurtainVideoBlob(window.__curtainVideoBlobUrl);
            }
            videoReady = Boolean(typeof win.__curtainVideoReady === 'function' && win.__curtainVideoReady());
          }
        } catch (e) {}

        if (sceneReady && !sceneCredited) {
          sceneCredited = true;
          rec.sceneReady = Math.round(performance.now() - startedAt);
          if (!finished) {
            addDone(halfWeight);
            if (!videoReady && !curtainVideoFailed) setItem('谢幕视频首帧解码');
          }
        }
        if (videoReady && rec.videoReady === null) {
          rec.videoReady = Math.round(performance.now() - startedAt);
        }

        if ((sceneReady && (videoReady || curtainVideoFailed)) || Date.now() - t0 > 28000) {
          settleAll();
        } else {
          setTimeout(poll, 180);
        }
      })();
    }, 0);
  }
  warmRealCurtain();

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
        if (ready || Date.now() - t0 > 4500) ok();
        else setTimeout(poll, 220);
      })();
    }, { once: true });
    setTimeout(ok, 12000);
  }

  warmNextPart();
})();
