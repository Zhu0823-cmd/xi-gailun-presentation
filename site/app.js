/* ============================================================
   中国现场 · 整合版放映控制
   只做四件事：等比缩放舞台、翻页、进度轨、交互页懒加载
   ============================================================ */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var app = $('#app');
  var stage = $('#stage');
  var slides = $$('.slide');
  var pages = slides.filter(function (s) { return s.dataset.kind === 'page'; });
  var totalPages = pages.length;
  var totalSec = slides.reduce(function (n, s) { return n + (+s.dataset.sec || 0); }, 0);
  var idx = 0;
  var locked = false;
  var nextTurnAt = 0;

  /* ---------- 舞台缩放 ---------- */
  function fitStage() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    var x = (window.innerWidth - 1920 * s) / 2;
    var y = (window.innerHeight - 1080 * s) / 2;
    stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
    app.style.setProperty('--stage-scale', s);
    // 顶栏/进度轨贴屏幕边，但按同一比例缩放，避免 4K 上太小、小屏上太大
    var ui = Math.max(0.62, Math.min(2.2, s));
    document.documentElement.style.setProperty('--ui', ui);
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }

  /* ---------- 进度轨 ---------- */
  var railBar = $('#railBar');
  slides.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg' + (s.dataset.kind === 'act' ? ' seg--act' : '');
    b.title = (s.dataset.p || '') + ' · ' + (s.dataset.title || '');
    b.setAttribute('aria-label', '跳到 ' + (s.dataset.p || '') + ' ' + (s.dataset.title || ''));
    b.addEventListener('click', function () { go(i, true); });
    railBar.appendChild(b);
  });
  var segs = $$('.seg', railBar);

  var starts = [];
  var acc = 0;
  slides.forEach(function (s) {
    starts.push(acc);
    acc += (+s.dataset.sec || 0);
  });

  var railTotal = $('#railTotal');
  if (railTotal) railTotal.textContent = '/ ' + mmss(totalSec);

  /* ---------- 数据卡数字增长 ---------- */
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function prepareCounters() {
    $$('.ig-stat .v').forEach(function (v) {
      var first = v.firstChild;
      if (!first || first.nodeType !== 3) return;
      var text = first.textContent.trim();
      var m = /^(\d+(?:\.\d+)?)/.exec(text);
      if (!m) return;
      var rest = text.slice(m[1].length);
      // “5–10” 这类区间不动，避免只涨一半
      if (/^[–-]\d/.test(rest)) return;
      var dec = (m[1].split('.')[1] || '').length;
      var span = document.createElement('span');
      span.className = 'num';
      span.dataset.count = m[1];
      span.dataset.dec = dec;
      span.textContent = dec ? (0).toFixed(dec) : '0';
      first.textContent = rest;
      v.insertBefore(span, v.firstChild);
    });
  }

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function runCounters(root) {
    $$('[data-count]', root || document).forEach(function (el) {
      var target = parseFloat(el.dataset.count);
      var dec = +(el.dataset.dec || 0);
      if (el._raf) cancelAnimationFrame(el._raf);
      if (reduced) {
        el.textContent = dec ? target.toFixed(dec) : String(Math.round(target));
        return;
      }
      var t0 = 0;
      var dur = 1100;
      el.textContent = dec ? (0).toFixed(dec) : '0';
      function frame(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var v = target * easeOut(p);
        el.textContent = dec ? v.toFixed(dec) : String(Math.round(v));
        if (p < 1) el._raf = requestAnimationFrame(frame);
        else el.textContent = dec ? target.toFixed(dec) : String(Math.round(target));
      }
      el._raf = requestAnimationFrame(frame);
    });
  }

  prepareCounters();

  /* ---------- 交互页懒加载 + 隐藏其页面目录 ---------- */
  function skinEmbed(frame, src, s) {
    var doc;
    try { doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.head) return;

    // 方向键规则：
    // - Ctrl + ←/→ 随时翻页（各交互页原快捷键不受影响）
    // - 02 到最后一条工位、03 产业链到最后一个图层后，再按 → 自动翻到下一页
    // - 03 拆解 / 04 沙盘 / 07 谢幕本身不用方向键，←/→ 直接翻页
    function atLastStation(d) {
      var btns = d.querySelectorAll('#timeline button');
      if (!btns.length) return false;
      var last = btns[btns.length - 1];
      return last.getAttribute('aria-current') === 'step';
    }
    function atLastLayer(d) {
      var btns = d.querySelectorAll('#layers .layer');
      if (!btns.length) return false;
      return btns[btns.length - 1].getAttribute('aria-pressed') === 'true';
    }
    function navDeck(dir) {
      try {
        if (window.parent && typeof window.parent.__deckNav === 'function') {
          window.parent.__deckNav(dir);
        } else {
          window.parent.postMessage({ deckNav: dir }, '*');
        }
      } catch (err) { /* 跨域时静默 */ }
    }
    function forward(e) {
      var k = e.key;
      if (s.id === 'p18' && !e.ctrlKey && !e.metaKey && !e.altKey && k.toLowerCase() === 'f') {
        e.preventDefault();
        e.stopPropagation();
        toggleFullscreen();
        return;
      }
      if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
      var dir = k === 'ArrowRight' ? 1 : -1;

      if (e.ctrlKey || e.metaKey) {
        e.preventDefault(); e.stopPropagation();
        navDeck(dir);
        return;
      }

      var turn = false;
      if (src.indexOf('02-pipeline') > -1) {
        turn = k === 'ArrowRight' && atLastStation(doc);
      } else if (src.indexOf('03-supply') > -1) {
        turn = k === 'ArrowRight' && atLastLayer(doc);
      } else if (src.indexOf('03-teardown') > -1 || src.indexOf('04-sandbox') > -1 || s.id === 'p18') {
        turn = true;
      }
      if (!turn) return;
      e.preventDefault(); e.stopPropagation();
      navDeck(dir);
    }
    try { frame.contentWindow.addEventListener('keydown', forward, true); } catch (e) {}
    doc.addEventListener('keydown', forward, true);

    // 交互页自身的外框/圆角去掉，并把它真实底色交给整屏背景层，避免出现 16:9 矩形边界
    try {
      var st2 = doc.createElement('style');
      var hide = '';
      if (src.indexOf('02-pipeline') > -1) hide = '.series{display:none!important;} .topbar{justify-content:flex-end;}';
      else if (src.indexOf('03-teardown') > -1 || src.indexOf('03-supply') > -1) hide = 'header.hud{display:none!important;}';
      st2.textContent = hide + 'main.projection{border:0!important;border-radius:0!important;} .deck{border:0!important;border-radius:0!important;box-shadow:none!important;}';
      doc.head.appendChild(st2);

      var cs = doc.defaultView.getComputedStyle(doc.body);
      var bg = cs.backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)') bg = doc.defaultView.getComputedStyle(doc.documentElement).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)') {
        s.dataset.solid = bg;
        if (slides[idx] === s) updateBackdrop(s);
      }
    } catch (err) { /* 跨域时跳过 */ }
  }

  function loadEmbed(s) {
    var wrap = $('[data-embed]', s);
    if (!wrap) return;
    var frame = $('iframe', wrap);
    var src = s.dataset.src;
    if (!frame || !src) return;
    if (frame.dataset.loaded === '1') return;
    frame.dataset.loaded = '1';
    frame.addEventListener('load', function () {
      wrap.classList.add('is-loaded');
      skinEmbed(frame, src, s);
    }, { once: true });
    frame.src = src;
  }

  var pipeline = $('#p3');
  var curtain = $('#p18');
  // Move the empty iframe before assigning src. The warmed document stays mounted thereafter.
  if (curtain) app.append(curtain);
  var pendingPreloads = new Set();
  function preloadEmbeds(s) {
    if (location.protocol === 'file:') return;
    var target = ['p1', 'p2'].includes(s.id) ? pipeline
      : ['p15', 'p16', 'p17'].includes(s.id) ? curtain : null;
    if (!target || pendingPreloads.has(target)) return;
    pendingPreloads.add(target);
    // Start the hidden frame after this slide has updated, without waiting for its model.
    setTimeout(function () { loadEmbed(target); }, 0);
  }

  function reduceCurtainMotion() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    var frame = pipeline && $('iframe', pipeline);
    return !!frame?.contentDocument?.documentElement?.hasAttribute('data-reduced-motion');
  }

  window.addEventListener('message', function (e) {
    if (e.data && e.data.deckNav) go(idx + e.data.deckNav);
  });

  /* ---------- 整屏背景层 ---------- */
  var backdrop = $('#backdrop');
  var contour = $('#contourField');
  function updateBackdrop(s) {
    if (contour) contour.style.display = (s.dataset.bg || s.dataset.solid) ? 'none' : 'block';
    var bg = s.dataset.bg;
    var solid = s.dataset.solid;
    backdrop.className = '';
    if (bg) {
      backdrop.style.backgroundImage = "url('" + bg + "')";
      backdrop.style.backgroundColor = '';
      backdrop.classList.add('is-on');
      if (s.dataset.scrim === 'cover') backdrop.classList.add('is-cover');
    } else if (solid) {
      backdrop.style.backgroundImage = 'none';
      backdrop.style.backgroundColor = solid;
      backdrop.classList.add('is-on');
      backdrop.classList.add('is-solid');
    } else {
      backdrop.style.backgroundImage = 'none';
      backdrop.style.backgroundColor = '';
    }
  }

  /* ---------- 状态 ---------- */
  function updateChrome() {
    var s = slides[idx];
    app.classList.toggle('is-cover', s.id === 'p1');
    app.classList.toggle('is-embed', s.classList.contains('slide--embed'));
    app.classList.toggle('is-curtain', s === curtain);
    var act = s.dataset.act || '';
    document.body.dataset.section = act.indexOf('第三幕') === 0 ? '05' : (act.indexOf('第四幕') === 0 ? '06' : '');
    updateBackdrop(s);
    $('#chromePage').textContent = (s.dataset.kind === 'page')
      ? (s.dataset.p || '') + ' / ' + totalPages
      : '转场';
    var t = $('#railTime');
    if (t) t.textContent = mmss(starts[idx]);
    segs.forEach(function (seg, i) {
      seg.classList.toggle('is-now', i === idx);
      seg.classList.toggle('is-done', i < idx);
    });
  }

  /* ---------- 导航 ---------- */
  var pauseTimer = 0;
  function go(i, direct) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === idx) return;
    if (locked || performance.now() < nextTurnAt) return;
    var previous = slides[idx];
    var s = slides[i];
    var entrance = !direct && previous.id === 'p17' && s === curtain
      ? window.prepareCurtainTransition(app, previous, s, contour, reduceCurtainMotion())
      : null;

    locked = Boolean(entrance);
    if (!locked) nextTurnAt = performance.now() + 380;
    previous.classList.remove('is-active');
    idx = i;
    var arrival = entrance && entrance();
    s.classList.add('is-active');

    if (window.__contour) {
      window.__contour.pause();
      clearTimeout(pauseTimer);
      pauseTimer = setTimeout(function () { window.__contour.resume(); }, 420);
    }

    if (arrival) {
      arrival.then(function () {
        updateChrome();
        locked = false;
      });
    } else {
      updateChrome();
    }
    loadEmbed(s);
    runCounters(s);
    preloadEmbeds(s);

    try {
      history.replaceState(null, '', '#' + s.id);
    } catch (e) { /* file:// 下可能受限 */ }
  }

  /* ---------- 键盘 ---------- */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      var id = slides[idx].id;
      if (id === 'p18' && e.key === 'ArrowLeft') {
        go(idx - 1); e.preventDefault();
      } else if ((id === 'p17' || id === 'p18') && e.key === 'ArrowRight') {
        go(idx + 1); e.preventDefault();
      }
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'PageDown') {
      go(idx + 1); e.preventDefault();
    } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') {
      go(idx - 1); e.preventDefault();
    } else if (k === 'Home') {
      go(0, true); e.preventDefault();
    } else if (k === 'End') {
      go(slides.length - 1, true); e.preventDefault();
    } else if (k === 'f' || k === 'F') {
      toggleFullscreen();
    }
  });

  /* ---------- 滚轮 / 触控 ---------- */
  var wheelLock = 0;
  window.addEventListener('wheel', function (e) {
    var now = Date.now();
    if (now - wheelLock < 700) return;
    if (Math.abs(e.deltaY) < 24) return;
    wheelLock = now;
    go(idx + (e.deltaY > 0 ? 1 : -1));
  }, { passive: true });

  var touchY = 0, touchX = 0;
  window.addEventListener('touchstart', function (e) {
    touchY = e.touches[0].clientY;
    touchX = e.touches[0].clientX;
  }, { passive: true });
  window.addEventListener('touchend', function (e) {
    var dy = e.changedTouches[0].clientY - touchY;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > Math.abs(dy)) return;
    if (Math.abs(dy) > 60) go(idx + (dy < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- 全屏 ---------- */
  function toggleFullscreen() {
    var el = document.documentElement;
    if (!document.fullscreenElement) {
      (el.requestFullscreen || el.webkitRequestFullscreen || function () { }).call(el);
    } else {
      (document.exitFullscreen || document.webkitExitFullscreen || function () { }).call(document);
    }
  }
  var btnFull = $('#btnFull');
  if (btnFull) btnFull.addEventListener('click', toggleFullscreen);

  /* ---------- 主题（?theme=day 等，保留原设计系统的九套配色） ---------- */
  var qs = new URLSearchParams(location.search);
  var theme = qs.get('theme');
  if (theme) document.documentElement.setAttribute('data-theme', theme);
  var sec = qs.get('sec') || 'cream';
  document.documentElement.setAttribute('data-sec', sec);

  // 给 3D 页 iframe 内部用：翻页暗门（Ctrl+←/→）
  window.__deckNav = function (dir) { go(idx + dir); };

  /* ---------- 启动 ---------- */
  // 首页在 HTML 里不预置 is-active：避免直接跳页时 P1 先激活再取消，
  // 留下 0.32s 的过渡残影（无头截图会把它拍下来）。
  var startId = (location.hash || '').replace('#', '').toLowerCase();
  if (startId) {
    var hit = slides.findIndex(function (s) {
      return (s.id || '').toLowerCase() === startId ||
        (s.dataset.p || '').toLowerCase() === startId;
    });
    if (hit > -1) idx = hit;
  }
  slides[idx].classList.add('is-active');
  updateChrome();
  loadEmbed(slides[idx]);
  runCounters(slides[idx]);
  preloadEmbeds(slides[idx]);
  window.addEventListener('hashchange', function () {
    if (curtain && location.hash.toLowerCase() === '#p18') go(slides.indexOf(curtain), true);
  });
})();
