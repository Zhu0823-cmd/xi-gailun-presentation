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
    var badge = $('#partBadgeOut');
    if (badge) {
      badge.style.left = (x + 72 * s) + 'px';
      var roomy = y > 40;
      badge.classList.toggle('is-compact', !roomy);
      badge.style.top = (roomy ? (y / 2 - 17 * ui) : 2) + 'px';
    }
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
      clearTimeout(el._ct);
      el._ct = setTimeout(function () {
        if (el._raf) cancelAnimationFrame(el._raf);
        el.textContent = dec ? target.toFixed(dec) : String(Math.round(target));
      }, dur + 250);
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
      /* 03 拆解页的 AI 四段黑幕打开时，方向键留给黑幕翻页 */
      try {
        var aiStory = doc && doc.getElementById('aiStory');
        if (aiStory && aiStory.classList.contains('is-open')) return;
      } catch (err) { /* ignore */ }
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

    // 02 流水线结尾「进入汽车拆解」按钮：拦截默认跳页，触发主舞台翻页与转场
    if (src.indexOf('02-pipeline') > -1 && !doc.__p34Bound) {
      doc.__p34Bound = true;
      var proj = doc.getElementById('projection');
      if (proj) {
        proj.addEventListener('smart-auto-line:chapter', function (ev) {
          var dir = ev && ev.detail && ev.detail.direction;
          if (dir === 'next') {
            ev.preventDefault();
            navDeck(1);
          } else if (dir === 'previous') {
            ev.preventDefault();
            navDeck(-1);
          }
        });
      }
    }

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
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: slides[idx] === s ? 'deck:resume' : 'deck:pause' }, '*');
        }
      } catch (err) { /* ignore */ }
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
  window.__ensureCurtainLoaded = function () {
    if (!curtain || location.protocol === 'file:') return null;
    pendingPreloads.add(curtain);
    loadEmbed(curtain);
    return curtain;
  };

  function reduceCurtainMotion() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    var frame = pipeline && $('iframe', pipeline);
    return !!frame?.contentDocument?.documentElement?.hasAttribute('data-reduced-motion');
  }

  var lastDeckNavAt = 0;
  window.addEventListener('message', function (e) {
    if (!e.data) return;
    if (e.data.deckNav) {
      var nowNav = performance.now();
      if (nowNav - lastDeckNavAt < 600) return;
      lastDeckNavAt = nowNav;
      var step = e.data.deckNav > 1 ? 1 : (e.data.deckNav < -1 ? -1 : e.data.deckNav);
      go(idx + step);
    }
    if (e.data.type === 'teardown:ready') p4Ready = true;
  });

  /* ---------- 整屏背景层 ---------- */
  var backdrop = $('#backdrop');
  var contour = $('#contourField');
  function updateBackdrop(s) {
    if (contour) contour.style.display = (s.dataset.bg || s.dataset.solid) ? 'none' : 'block';
    var bg = s.dataset.bg;
    var solid = s.dataset.solid;
    backdrop.className = '';
    backdrop.classList.toggle('is-video', s.id === 'p1');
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
    if (s.id !== 'p5') sandboxOn = false;
    var deckEl = $('#deck');
    if (deckEl) deckEl.classList.toggle('is-sandbox', sandboxOn);
    var badge = $('#partBadgeOut');
    if (badge) {
      clearTimeout(badgeTimer);
      badge.classList.remove('is-on');
    }
    if (s.id !== 'p5') {
      var p5tag = $('#p5 .part-tag');
      if (p5tag) p5tag.style.opacity = '';
    }
    if (s.id === 'p5') {
      var p5f = $('#p5 iframe');
      if (p5f) { p5f.style.visibility = ''; p5f.style.pointerEvents = ''; }
      var p5tagBack = $('#p5 .part-tag');
      if (p5tagBack) p5tagBack.style.opacity = '';
    }
    segs.forEach(function (seg, i) {
      seg.classList.toggle('is-now', i === idx);
      seg.classList.toggle('is-done', i < idx);
    });
  }

  /* ---------- P3 → P4 专属转场与预加载 ---------- */
  var p3Idx = slides.findIndex(function (s) { return s.id === 'p3'; });
  var p4Idx = slides.findIndex(function (s) { return s.id === 'p4'; });
  var txEl = $('#p34Transition');
  var p4Ready = false;
  var p4PreloadTimer = 0;

  function checkP4Ready() {
    if (p4Ready || p4Idx < 0) return p4Ready;
    var f = $('iframe', slides[p4Idx]);
    try {
      if (f && f.contentWindow && f.contentWindow.__ready) p4Ready = true;
    } catch (e) {}
    return p4Ready;
  }

  function preloadP4Soon() {
    if (p4Idx < 0) return;
    clearTimeout(p4PreloadTimer);
    p4PreloadTimer = setTimeout(function () {
      loadEmbed(slides[p4Idx]);
    }, 650);
  }

  function notifyPipeline(type) {
    if (p3Idx < 0) return;
    var f = $('iframe', slides[p3Idx]);
    if (!f || !f.contentWindow) return;
    try {
      f.contentWindow.postMessage({ type: type }, '*');
    } catch (e) {}
  }

  function notifyTeardownEnter() {
    if (p4Idx < 0) return;
    var f = $('iframe', slides[p4Idx]);
    if (!f || !f.contentWindow) return;
    try {
      f.contentWindow.postMessage({ type: 'teardown:enter' }, '*');
    } catch (e) {}
  }

  var p34 = {
    running: false,
    timers: [],
    target: -1,
    switched: false
  };

  function clearP34Timers() {
    while (p34.timers.length) clearTimeout(p34.timers.pop());
  }

  function p34Later(fn, ms) {
    p34.timers.push(setTimeout(fn, ms));
  }

  function cleanupP34() {
    clearP34Timers();
    if (p3Idx > -1) slides[p3Idx].classList.remove('is-p34-crossfade');
    if (p4Idx > -1) slides[p4Idx].classList.remove('is-p34-crossfade');
    if (txEl) txEl.className = 'p34-tx';
    notifyPipeline('pipeline:resetCollapse');
    p34.running = false;
    p34.switched = false;
    p34.target = -1;
    locked = false;
  }

  function commitSlideSwitch(i, entrance) {
    var previous = slides[idx];
    var s = slides[i];
    previous.classList.remove('is-active');
    idx = i;
    /* 暂停非当前页的 3D iframe（rAF/WebGL 在后台仍会持续渲染，拖慢转场）；
       放在 entrance() 之前确保切入 #p18 时先恢复再启动入场动画，避免首帧被 pause 吃掉 */
    slides.forEach(function (sl) {
      var f = sl.querySelector('iframe');
      if (!f || !f.contentWindow) return;
      try {
        f.contentWindow.postMessage({ type: sl === s ? 'deck:resume' : 'deck:pause' }, '*');
      } catch (err) { /* ignore */ }
    });
    var arrival = entrance && entrance();
    s.classList.add('is-active');
    try { document.dispatchEvent(new CustomEvent('deck:slide', { detail: { id: s.id } })); } catch (err) { /* ignore */ }

    if (window.__contour) {
      window.__contour.pause();
      clearTimeout(pauseTimer);
      pauseTimer = setTimeout(function () {
        /* morph 期间等高线一直暂停，避免和转场抢帧；由 morphDone 负责恢复 */
        if (!morphRunning) window.__contour.resume();
      }, 420);
    }

    if (arrival) {
      arrival.then(function () {
        updateChrome();
        locked = false;
      });
    } else {
      updateChrome();
    }
    if (s.id === 'p5' && p5NeedsReset) {
      clearSandboxMaskNow();
      resetP5Embed();
    } else {
      loadEmbed(s);
    }
    if (previous.id === 'p5' && s.id !== 'p5' && p5NeedsReset && !sandboxDark) {
      scheduleP5BackgroundReset(450);
    }
    runCounters(s);
    preloadEmbeds(s);
    if (s.id === 'p3') preloadP4Soon();

    try {
      history.replaceState(null, '', '#' + s.id);
    } catch (e) { /* file:// 下可能受限 */ }
  }

  function skipP34() {
    if (!p34.running) return;
    clearP34Timers();
    if (!p34.switched && p34.target > -1) {
      p34.switched = true;
      commitSlideSwitch(p34.target);
      if (p34.target === p4Idx) notifyTeardownEnter();
    }
    if (txEl) {
      txEl.classList.remove('is-phase-1', 'is-phase-2', 'is-phase-3');
      txEl.classList.add('is-phase-4');
    }
    p34Later(cleanupP34, 240);
  }

  function runP34Transition(targetIdx, reverse) {
    if (!txEl) { commitSlideSwitch(targetIdx); return; }
    clearP34Timers();
    p34.running = true;
    p34.target = targetIdx;
    if (window.SFX) SFX.play('glitch');
    p34.switched = false;
    locked = true;

    if (!reverse && p4Idx > -1) loadEmbed(slides[p4Idx]);
    try { window.focus(); } catch (e) {}

    txEl.className = 'p34-tx' + (reverse ? ' is-reverse' : '');
    void txEl.offsetWidth;
    txEl.classList.add('is-active', 'is-phase-1');

    if (reverse) {
      notifyPipeline('pipeline:resetCollapse');
      p34Later(function () {
        p34.switched = true;
        commitSlideSwitch(targetIdx);
        txEl.classList.remove('is-phase-1');
        txEl.classList.add('is-phase-4');
      }, 260);
      p34Later(cleanupP34, 580);
      return;
    }

    if (reduced) {
      p34Later(function () {
        p34.switched = true;
        commitSlideSwitch(targetIdx);
        txEl.classList.remove('is-phase-1');
        txEl.classList.add('is-phase-4');
      }, 240);
      p34Later(cleanupP34, 500);
      return;
    }

    // Phase 1 (0 - 650ms): 触发 P3 真实像素级花屏 + UI 乱码 + 3D 环境数字抹除
    notifyPipeline('pipeline:collapse');

    // Phase 2 (650 - 1480ms): 花屏吞噬与外围空间径向塌缩至黑场
    p34Later(function () {
      txEl.classList.remove('is-phase-1');
      txEl.classList.add('is-phase-2');
    }, 650);

    // Phase 3 (1480ms): 塌缩终点 1~2 帧信号断流黑场，底层切入 P4 并以微闪重新锁相显影
    p34Later(function () {
      txEl.classList.remove('is-phase-2');
      txEl.classList.add('is-phase-3');

      var handoffStart = Date.now();
      function tryHandoff() {
        var elapsed = Date.now() - handoffStart;
        if (checkP4Ready() || elapsed >= 800) {
          p34.switched = true;
          commitSlideSwitch(targetIdx);
          notifyTeardownEnter();

          // Phase 4: 短促两帧信号回弹锁定，亮出图二 P4 深空拆解台
          p34Later(function () {
            txEl.classList.remove('is-phase-3');
            txEl.classList.add('is-phase-4');
          }, 110);
          p34Later(cleanupP34, 460);
        } else {
          p34Later(tryHandoff, 50);
        }
      }
      p34Later(tryHandoff, 60);
    }, 1480);
  }

  /* ---------- 05 内部 Morph 转场（P8↔P9、P10↔P11） ---------- */
  var morphOn = new URLSearchParams(location.search).get('morph') !== '0';
  var morphReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var morphRunning = false;
  var morphTimer = 0;

  function morphPair(prev, next) {
    var a = prev.id, b = next.id;
    return (a === 'p7' && b === 'p8') || (a === 'p8' && b === 'p7') ||
      (a === 'p8' && b === 'p9') || (a === 'p9' && b === 'p8') ||
      (a === 'p9' && b === 'p10') || (a === 'p10' && b === 'p9') ||
      (a === 'p10' && b === 'p11') || (a === 'p11' && b === 'p10') ||
      (a === 'p11' && b === 'p12') || (a === 'p12' && b === 'p11') ||
      (a === 'p12' && b === 'p13') || (a === 'p13' && b === 'p12') ||
      (a === 'p13' && b === 'p14') || (a === 'p14' && b === 'p13') ||
      (a === 'p14' && b === 'p15') || (a === 'p15' && b === 'p14') ||
      (a === 'p15' && b === 'p16') || (a === 'p16' && b === 'p15') ||
      (a === 'p16' && b === 'p17') || (a === 'p17' && b === 'p16');
  }

  function morphCan(prev, next) {
    return morphOn && !morphReduce && !morphRunning && morphPair(prev, next);
  }

  function setCountersZero(root) {
    $$('[data-count]', root).forEach(function (el) {
      if (el._raf) cancelAnimationFrame(el._raf);
      clearTimeout(el._ct);
      var dec = +(el.dataset.dec || 0);
      el.textContent = dec ? (0).toFixed(dec) : '0';
    });
  }

  function stageScale() {
    var r = stage.getBoundingClientRect();
    return (r.width / 1920) || 1;
  }

  function clearInline(el) {
    el.style.transform = '';
    el.style.transformOrigin = '';
    el.style.opacity = '';
    el.style.willChange = '';
    el.style.transition = '';
    el.style.visibility = '';
  }

  /* 公共：ghost + 入页显形 + 背景交叉淡化 */
  function morphCtx(prev, next, toIdx, opts) {
    var D = 1200;
    var EASE = 'cubic-bezier(.16,.84,.24,1)';
    var ctx = { D: D, EASE: EASE, S: stageScale(), prev: prev, next: next, ghost: null, bd: null, bdg: null, cleanups: (opts && opts.cleanups) || [] };
    var bd = $('#backdrop');
    var prevHasBg = !!(prev.dataset.bg || prev.dataset.solid);
    var nextHasBg = !!(next.dataset.bg || next.dataset.solid);
    var bdg = null;
    ctx.bd = bd; ctx.bdg = null;
    /* 只在出页有背景时才做背景快照；纸面页不克隆，避免默认 scrim 露出来 */
    if (prevHasBg) {
      bdg = bd.cloneNode(false);
      bdg.setAttribute('aria-hidden', 'true');
      bdg.style.pointerEvents = 'none';
      /* 冻结旧 scrim / filter：跨段切 data-section 后克隆层不能换装 */
      var cs = getComputedStyle(bd);
      if (cs.filter && cs.filter !== 'none') bdg.style.filter = cs.filter;
      var after = getComputedStyle(bd, '::after');
      if (after && after.backgroundImage && after.backgroundImage !== 'none') {
        bdg.classList.add('bd-frozen');
        var scrim = document.createElement('div');
        scrim.className = 'bd-frozen-scrim';
        scrim.style.backgroundImage = after.backgroundImage;
        scrim.style.backgroundSize = 'cover';
        scrim.style.backgroundPosition = 'center';
        bdg.appendChild(scrim);
      }
      document.body.appendChild(bdg);
      ctx.bdg = bdg;
    }

    /* 入页可见、关过渡 */
    next.style.transition = 'none';
    next.style.visibility = 'visible';
    next.style.opacity = '1';
    next.style.transform = 'none';
    next.classList.add('is-active');

    /* ghost 快照 */
    var ghost = prev.cloneNode(true);
    ghost.classList.remove('is-active');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.cssText = 'position:absolute;inset:0;z-index:6;pointer-events:none;opacity:1;visibility:visible;transform:none;transition:none;';
    $('#deck').appendChild(ghost);
    ctx.ghost = ghost;

    /* 出页立即隐藏 */
    prev.classList.remove('is-active');
    prev.style.transition = 'none';
    prev.style.opacity = '0';
    prev.style.visibility = 'hidden';

    if (!opts || opts.ghostFade !== false) {
      ghost.animate([
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(-12px) scale(1.006)' }
      ], { duration: 0.42 * D, delay: 0.02 * D, fill: 'both', easing: EASE });
    }

    /* 背景双层交叉淡化 */
    bd.style.transition = 'none';
    bd.style.opacity = '0';
    if (bdg) {
      bdg.animate([
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(1.045)' }
      ], { duration: 0.6 * D, fill: 'both', easing: EASE });
    }

    idx = toIdx;
    updateChrome();
    setCountersZero(next);

    /* 入页没有背景照片/纯色时，不要让 #backdrop 淡入（默认深色 scrim 会露出来） */
    if (nextHasBg) {
      bd.animate([
        { opacity: 0, transform: 'scale(1.035)' },
        { opacity: 1, transform: 'scale(1)' }
      ], { duration: 0.6 * D, delay: 0.08 * D, fill: 'both', easing: EASE });
    }

    try {
      history.replaceState(null, '', '#' + next.id);
    } catch (e) { /* file:// 下可能受限 */ }

    return ctx;
  }

  function morphDone(ctx) {
    clearTimeout(morphTimer);
    morphTimer = setTimeout(function () {
      if (ctx.ghost && ctx.ghost.parentNode) ctx.ghost.parentNode.removeChild(ctx.ghost);
      if (ctx.bdg && ctx.bdg.parentNode) ctx.bdg.parentNode.removeChild(ctx.bdg);
      /* 先取消背景/等高线上的 fill:both 动画，否则内联样式清掉后动画仍钉住 opacity */
      if (ctx.bd && ctx.bd.getAnimations) ctx.bd.getAnimations().forEach(function (a) { a.cancel(); });
      if (contour) contour.getAnimations().forEach(function (a) { a.cancel(); });
      ctx.cleanups.forEach(function (fn) { try { fn(); } catch (e) { } });
      $$('*', ctx.next).forEach(function (el) {
        if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
        if (el.style) {
          el.style.transform = '';
          el.style.transformOrigin = '';
          el.style.opacity = '';
          el.style.willChange = '';
        }
      });
      $$('[data-morph-h]', ctx.next).forEach(function (el) {
        el.style.height = '';
        el.style.overflow = '';
        el.removeAttribute('data-morph-h');
      });
      clearInline(ctx.next);
      clearInline(ctx.prev);
      ctx.bd.style.transition = '';
      ctx.bd.style.opacity = '';
      ctx.bd.style.transform = '';
      morphRunning = false;
      if (window.__contour) window.__contour.resume();
      locked = false;
      nextTurnAt = performance.now() + 60;
      /* 平滑落定后再跑数字增长，避免和 morph 打架 */
      runCounters(ctx.next);
    }, ctx.D + 100);
  }

  function runMorph(prev, next, toIdx) {
    if (morphRunning) return;
    morphRunning = true;
    locked = true;
    var key = prev.id + '>' + next.id;
    if (key === 'p7>p8' || key === 'p8>p7') runMorph78(prev, next, toIdx);
    else if (key === 'p8>p9' || key === 'p9>p8') runMorph89(prev, next, toIdx);
    else if (key === 'p9>p10' || key === 'p10>p9') runMorph910(prev, next, toIdx);
    else if (key === 'p11>p12' || key === 'p12>p11') runMorph1112(prev, next, toIdx);
    else if (key === 'p12>p13' || key === 'p13>p12') runMorph1213(prev, next, toIdx);
    else if (key === 'p13>p14' || key === 'p14>p13') runMorph1314(prev, next, toIdx);
    else if (key === 'p14>p15' || key === 'p15>p14') runMorph1415(prev, next, toIdx);
    else if (key === 'p15>p16' || key === 'p16>p15') runMorph1516(prev, next, toIdx);
    else if (key === 'p16>p17' || key === 'p17>p16') runMorph1617(prev, next, toIdx);
    else runMorph1011(prev, next, toIdx);
  }

  /* ---------- P16 四个特点 ↔ P17 从一座城看一个国家（2×2 → 3 竖卡） ---------- */
  function runMorph1617(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx, { ghostFade: false });
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;
    var LAYOUT = 'cubic-bezier(.3,.7,.2,1)';
    var forward = prev.id === 'p16';

    ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 0.2 * D, delay: 0.1 * D, fill: 'both', easing: 'linear'
    });

    var fromCards = $$('.ig-cols > .ig-card', ghost);
    var toCards = $$('.ig-cols > .ig-card', next);
    var gr = ghost.getBoundingClientRect();

    $$('.kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    /* 出页前三格：脱离网格，动画到目标竖卡；内容 0–0.5D 淡出 */
    var ghostRects = fromCards.slice(0, 3).map(function (el) { return el.getBoundingClientRect(); });
    fromCards.slice(0, 3).forEach(function (el, i) {
      var r = ghostRects[i];
      el.style.position = 'absolute';
      el.style.margin = '0';
      el.style.zIndex = '2';
      var sp = (el.offsetParent || ghost).getBoundingClientRect();
      el.style.left = ((r.left - sp.left) / S) + 'px';
      el.style.top = ((r.top - sp.top) / S) + 'px';
      el.style.width = (r.width / S) + 'px';
      el.style.height = (r.height / S) + 'px';
    });

    fromCards.slice(0, 3).forEach(function (el, i) {
      var t = toCards[i];
      if (!t) return;
      var tr = t.getBoundingClientRect();
      var tp = (t.offsetParent || next).getBoundingClientRect();
      el.animate([
        { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height },
        {
          left: ((tr.left - tp.left) / S) + 'px',
          top: ((tr.top - tp.top) / S) + 'px',
          width: (tr.width / S) + 'px',
          height: (tr.height / S) + 'px'
        }
      ], { duration: 0.5 * D, fill: 'both', easing: LAYOUT });

      var gBody = el.querySelector('.ig-body');
      if (gBody) gBody.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.12 * D, fill: 'both', easing: 'linear' });
    });

    /* 入页前三张：0–0.64D 透明，0.64–0.8D 换入 */
    toCards.slice(0, 3).forEach(function (t) {
      t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.2 * D, delay: 0.15 * D, fill: 'both', easing: 'linear' });
    });

    if (forward) {
      /* 第 4 格无对应：0–0.3D 淡出 + 下移 */
      var g4 = fromCards[3];
      if (g4) g4.animate([
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(12px)' }
      ], { duration: 0.3 * D, fill: 'both', easing: 'linear' });
    } else {
      /* 反向：P17→P16 的第 4 格新增 */
      var c4 = toCards[3];
      if (c4) c4.animate([
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 0.4 * D, delay: 0.45 * D, fill: 'both', easing: EASE });
    }

    morphDone(ctx);
  }

  /* ---------- P7 封面 ↔ P8 设问 ---------- */
  function runMorph78(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx, { ghostFade: false });
    var D = ctx.D, K = D / 800, EASE = ctx.EASE, ghost = ctx.ghost;
    var forward = prev.id === 'p7';

    /* 两个角标同字：ghost 里立即隐藏，入页保持不淡 */
    $$('.kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    if (forward) {
      /* 出页：h1 → 副标题 → 四个数据卡 */
      var h1 = ghost.querySelector('h1');
      if (h1) h1.animate([
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(-18px)' }
      ], { duration: Math.round(350 * K), fill: 'both', easing: EASE });

      var sub = ghost.querySelector('.ig-sub');
      if (sub) sub.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(300 * K), fill: 'both', easing: EASE });

      $$('.ig-stat', ghost).forEach(function (c, i) {
        c.animate([
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-10px)' }
        ], { duration: Math.round(300 * K), delay: Math.round(i * 30 * K), fill: 'both', easing: EASE });
      });

      /* 入页：kicker 从封面位置（+110）走到 0，全程不淡 */
      var k = next.querySelector('.kicker');
      if (k) k.animate([
        { transform: 'translateY(110px)' },
        { transform: 'translateY(0)' }
      ], { duration: Math.round(800 * K), fill: 'both', easing: EASE });

      /* q → a → n，各延后 60ms */
      ['.q', '.a', '.n'].forEach(function (sel, i) {
        var n = next.querySelector(sel);
        if (!n) return;
        n.animate([
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(450 * K), delay: Math.round((180 + i * 60) * K), fill: 'both', easing: EASE });
      });
    } else {
      /* 反向：设问淡出，封面元素淡入 */
      ['.q', '.a', '.n'].forEach(function (sel, i) {
        var g = ghost.querySelector(sel);
        if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(280 * K), delay: Math.round(i * 30 * K), fill: 'both', easing: EASE });
      });

      var k2 = next.querySelector('.kicker');
      if (k2) k2.animate([
        { transform: 'translateY(-110px)' },
        { transform: 'translateY(0)' }
      ], { duration: Math.round(800 * K), fill: 'both', easing: EASE });

      var h1n = next.querySelector('h1');
      if (h1n) h1n.animate([
        { opacity: 0, transform: 'translateY(-18px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: Math.round(400 * K), delay: Math.round(150 * K), fill: 'both', easing: EASE });

      var subn = next.querySelector('.ig-sub');
      if (subn) subn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(350 * K), delay: Math.round(200 * K), fill: 'both', easing: EASE });

      $$('.ig-stat', next).forEach(function (c, i) {
        c.animate([
          { opacity: 0, transform: 'translateY(-10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(350 * K), delay: Math.round((240 + i * 30) * K), fill: 'both', easing: EASE });
      });
    }

    morphDone(ctx);
  }

  /* ---------- P8 设问 ↔ P9 三层能力 ---------- */
  function runMorph89(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx, { ghostFade: false });
    var D = ctx.D, K = D / 800, EASE = ctx.EASE;
    var ghost = ctx.ghost;
    var forward = prev.id === 'p8';

    /* 两页 kicker 同字：ghost 里隐藏，入页保持静止 */
    $$('.kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    if (forward) {
      /* 出页：q / a / n 上移淡出；a、n 延后 40ms */
      ['.q', '.a', '.n'].forEach(function (sel, i) {
        var g = ghost.querySelector(sel);
        if (!g) return;
        g.animate([
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-10px)' }
        ], { duration: Math.round(300 * K), delay: Math.round((i ? 40 : 0) * K), fill: 'both', easing: EASE });
      });

      /* 入页：h2 → dek → 三张卡 → 页脚 */
      var h2 = next.querySelector('h2');
      if (h2) {
        h2.animate([
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(400 * K), delay: Math.round(150 * K), fill: 'both', easing: EASE });
      }
      var dek = next.querySelector('.dek');
      if (dek) {
        dek.animate([
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(400 * K), delay: Math.round(190 * K), fill: 'both', easing: EASE });
      }
      $$('.ig-card', next).forEach(function (c, i) {
        c.animate([
          { opacity: 0, transform: 'translateY(24px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(450 * K), delay: Math.round((250 + i * 50) * K), fill: 'both', easing: EASE });
      });
      var foot = next.querySelector('.s-foot');
      if (foot) {
        foot.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: Math.round(400 * K), delay: Math.round(400 * K), fill: 'both', easing: EASE
        });
      }
    } else {
      /* 反向：P9 的 h2/dek/卡片/页脚淡出，P8 的 q/a/n 淡入 */
      ['h2', '.dek', '.s-foot'].forEach(function (sel) {
        var g = ghost.querySelector(sel);
        if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(300 * K), fill: 'both', easing: EASE });
      });
      $$('.ig-card', ghost).forEach(function (c, i) {
        c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(300 * K), delay: Math.round(i * 30 * K), fill: 'both', easing: EASE });
      });

      ['.q', '.a', '.n'].forEach(function (sel, i) {
        var n = next.querySelector(sel);
        if (!n) return;
        n.animate([
          { opacity: 0, transform: 'translateY(-10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(300 * K), delay: Math.round((i ? 40 : 0) * K), fill: 'both', easing: EASE });
      });
      var h2n = next.querySelector('h2');
      if (h2n) h2n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(300 * K), delay: Math.round(120 * K), fill: 'both', easing: EASE });
      var dekn = next.querySelector('.dek');
      if (dekn) dekn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(300 * K), delay: Math.round(160 * K), fill: 'both', easing: EASE });
      $$('.ig-card', next).forEach(function (c, i) {
        c.animate([
          { opacity: 0, transform: 'translateY(24px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: Math.round(450 * K), delay: Math.round((220 + i * 50) * K), fill: 'both', easing: EASE });
      });
      var footn = next.querySelector('.s-foot');
      if (footn) footn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(400 * K), delay: Math.round(380 * K), fill: 'both', easing: EASE });
    }

    morphDone(ctx);
  }

  /* ---------- P9 三层能力 ↔ P10 效率（大卡 → 数据卡，ghost 布局动画） ---------- */
  function runMorph910(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx, { ghostFade: false });
    var D = ctx.D, S = ctx.S, EASE = ctx.EASE, ghost = ctx.ghost;
    var LAYOUT = 'cubic-bezier(.3,.7,.2,1)';
    var forward = prev.id === 'p9';

    var fromSel = forward ? '.ig-card' : '.ig-stat';
    var toSel = forward ? '.ig-stat' : '.ig-card';
    var fromEls = $$(fromSel, ghost).slice(0, 3);
    var toEls = $$(toSel, next).slice(0, 3);
    var gr = ghost.getBoundingClientRect();

    /* kicker 同字：ghost 隐藏 */
    $$('.kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    /* 出页卡片脱离网格，绝对定位到当前几何，再动画到目标几何 */
    var fromRects = fromEls.map(function (el) { return el.getBoundingClientRect(); });
    fromEls.forEach(function (el, i) {
      var r = fromRects[i];
      el.style.position = 'absolute';
      el.style.margin = '0';
      el.style.zIndex = '2';
      var sp = (el.offsetParent || ghost).getBoundingClientRect();
      el.style.left = ((r.left - sp.left) / S) + 'px';
      el.style.top = ((r.top - sp.top) / S) + 'px';
      el.style.width = (r.width / S) + 'px';
      el.style.height = (r.height / S) + 'px';
    });

    fromEls.forEach(function (el, i) {
      var t = toEls[i];
      var tr = t ? t.getBoundingClientRect() : null;
      var tp = t ? (t.offsetParent || next).getBoundingClientRect() : null;
      var start = {
        left: parseFloat(el.style.left),
        top: parseFloat(el.style.top),
        width: parseFloat(el.style.width),
        height: parseFloat(el.style.height)
      };
      var end = tr ? {
        left: (tr.left - tp.left) / S,
        top: (tr.top - tp.top) / S,
        width: tr.width / S,
        height: tr.height / S
      } : start;
      el.animate([
        { left: start.left + 'px', top: start.top + 'px', width: start.width + 'px', height: start.height + 'px' },
        { left: end.left + 'px', top: end.top + 'px', width: end.width + 'px', height: end.height + 'px' }
      ], { duration: 0.62 * D, fill: 'both', easing: LAYOUT });

      /* 内容先淡出，避免缩小时文字挤在一起 */
      $$('.ig-en, h3, .ig-list, .v, .k', el).forEach(function (c) {
        if (c.querySelector('*')) return;
        c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, fill: 'both', easing: 'linear' });
      });

      /* 外壳 0.45–0.60D 退场，接到入页数据卡的换入 */
      el.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 0.18 * D, delay: 0.12 * D, fill: 'both', easing: 'linear'
      });
    });

    /* 入页配对元素：0–0.62D 保持透明，0.62–0.8D 交叉换入 */
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 0.25 * D, delay: 0.1 * D, fill: 'both', easing: 'linear'
    });
    toEls.forEach(function (t) {
      t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.15 * D, delay: 0.3 * D, fill: 'both', easing: 'linear' });
    });

    /* 标题区交叉淡化 */
    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
    });

    if (forward) {
      /* P10 新增：第 4 张数据卡 */
      var s4 = $$('.ig-stat', next)[3];
      if (s4) s4.animate([
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 0.4 * D, delay: 0.3 * D, fill: 'both', easing: EASE });

      /* P10 下方两张内容卡 + 照片：0.35D 起错峰淡入 */
      $$('.ig-cols > .ig-card, .ig-cols > figure.ig-photo', next).forEach(function (el, i) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 0.4 * D, delay: 0.35 * D + i * 50, fill: 'both', easing: EASE
        });
      });
    } else {
      /* 反向：P10 的 stat-4 与下方卡片先淡出，P9 三张卡在 0.62D 后换入（已由 toEls 处理） */
      var g4 = $$('.ig-stat', ghost)[3];
      if (g4) g4.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, fill: 'both', easing: 'linear' });
      $$('.ig-cols > .ig-card, .ig-cols > figure.ig-photo', ghost).forEach(function (el, i) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, delay: i * 40, fill: 'both', easing: 'linear' });
      });
    }

    morphDone(ctx);
  }

  /* ---------- P11 治理 ↔ P12 生活（数据卡右→左、照片左→右） ---------- */
  function runMorph1112(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx);
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;

    var pairs = [
      { f: $('.ig-stat:nth-child(1)', prev), t: $('.ig-stat:nth-child(1)', next) },
      { f: $('.ig-stat:nth-child(2)', prev), t: $('.ig-stat:nth-child(2)', next) },
      { f: $('.ig-stat:nth-child(3)', prev), t: $('.ig-stat:nth-child(3)', next) },
      { f: $('.ig-stat:nth-child(4)', prev), t: $('.ig-stat:nth-child(4)', next) },
      { f: $('figure.ig-photo', prev), t: $('figure.ig-photo', next), photo: true }
    ];
    var moves = [];
    pairs.forEach(function (p) {
      if (!p.f || !p.t) return;
      var fr = p.f.getBoundingClientRect();
      var tr = p.t.getBoundingClientRect();
      moves.push({
        el: p.t, photo: !!p.photo,
        dx: (fr.left - tr.left) / S,
        dy: (fr.top - tr.top) / S,
        sx: fr.width / tr.width,
        sy: fr.height / tr.height
      });
    });

    /* 已配对元素交给入页动画，ghost 里隐藏 */
    $$('.ig-stat, figure.ig-photo, .kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    /* 标题区与正文原位交叉淡化 */
    ['h2', '.dek', '.s-foot', '.prose'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    moves.forEach(function (m) {
      m.el.style.transformOrigin = '0 0';
      m.el.style.willChange = 'transform';
      m.el.animate([
        { transform: 'translate(' + m.dx + 'px,' + m.dy + 'px) scale(' + m.sx + ',' + m.sy + ')', opacity: 1 },
        { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }
      ], { duration: 0.8 * D, fill: 'both', easing: EASE });

      if (m.photo) {
        var cap = m.el.querySelector('figcaption');
        if (cap) {
          cap.style.opacity = '0';
          setTimeout(function () {
            cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.2 * D, fill: 'both', easing: 'ease-out' });
          }, 0.65 * D);
        }
      }
    });

    morphDone(ctx);
  }

  /* ---------- P12 生活 ↔ P13 京雄（2×2 → 1×4，照片左 → 右下） ---------- */
  function runMorph1213(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx);
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;
    var forward = prev.id === 'p12';

    var pairs = [
      { f: $('.ig-stat:nth-child(1)', prev), t: $('.ig-stat:nth-child(1)', next) },
      { f: $('.ig-stat:nth-child(2)', prev), t: $('.ig-stat:nth-child(2)', next) },
      { f: $('.ig-stat:nth-child(3)', prev), t: $('.ig-stat:nth-child(3)', next) },
      { f: $('.ig-stat:nth-child(4)', prev), t: $('.ig-stat:nth-child(4)', next) },
      { f: $('figure.ig-photo', prev), t: $('figure.ig-photo', next), photo: true }
    ];
    var moves = [];
    pairs.forEach(function (p) {
      if (!p.f || !p.t) return;
      var fr = p.f.getBoundingClientRect();
      var tr = p.t.getBoundingClientRect();
      moves.push({
        el: p.t, photo: !!p.photo,
        dx: (fr.left - tr.left) / S,
        dy: (fr.top - tr.top) / S,
        sx: fr.width / tr.width,
        sy: fr.height / tr.height
      });
    });

    $$('.ig-stat, figure.ig-photo, .kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    /* 正文：P12 有、P13 没有（反向则反之）——原位交叉淡化 */
    var gp = ghost.querySelector('.prose');
    if (gp) gp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
    var np = next.querySelector('.prose');
    if (np) {
      np.style.opacity = '0';
      np.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
    }

    moves.forEach(function (m) {
      m.el.style.transformOrigin = '0 0';
      m.el.style.willChange = 'transform';
      m.el.animate([
        { transform: 'translate(' + m.dx + 'px,' + m.dy + 'px) scale(' + m.sx + ',' + m.sy + ')', opacity: 1 },
        { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }
      ], { duration: 0.8 * D, fill: 'both', easing: EASE });

      if (m.photo) {
        var cap = m.el.querySelector('figcaption');
        if (cap) {
          cap.style.opacity = '0';
          setTimeout(function () {
            cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.2 * D, fill: 'both', easing: 'ease-out' });
          }, 0.65 * D);
        }
      }
    });

    if (forward) {
      /* P13 新增：两张清单卡 0.3D 起、50ms 错峰 */
      $$('.ig-cols > .ig-card', next).forEach(function (el, i) {
        el.animate([
          { opacity: 0, transform: 'translateY(20px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 0.4 * D, delay: 0.3 * D + i * 50, fill: 'both', easing: EASE });
      });
    } else {
      /* 反向：P13 的两张清单卡淡出 */
      $$('.ig-cols > .ig-card', ghost).forEach(function (el, i) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, delay: i * 40, fill: 'both', easing: 'linear' });
      });
    }

    morphDone(ctx);
  }

  /* ---------- P13 京雄 ↔ P14 国家部署（4→3 数据卡，照片退场、文件卡展开） ---------- */
  function runMorph1314(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx);
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;
    var forward = prev.id === 'p13';

    var fromStats = $$('.ig-stat', prev).slice(0, 3);
    var toStats = $$('.ig-stat', next).slice(0, 3);
    var moves = [];
    for (var i = 0; i < 3; i++) {
      var f = fromStats[i], t = toStats[i];
      if (!f || !t) continue;
      var fr = f.getBoundingClientRect(), tr = t.getBoundingClientRect();
      moves.push({
        el: t,
        dx: (fr.left - tr.left) / S,
        dy: (fr.top - tr.top) / S,
        sx: fr.width / tr.width,
        sy: fr.height / tr.height
      });
    }

    fromStats.forEach(function (el) { el.style.opacity = '0'; });
    $$('.kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    moves.forEach(function (m) {
      m.el.style.transformOrigin = '0 0';
      m.el.style.willChange = 'transform';
      m.el.animate([
        { transform: 'translate(' + m.dx + 'px,' + m.dy + 'px) scale(' + m.sx + ',' + m.sy + ')', opacity: 1 },
        { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }
      ], { duration: 0.8 * D, fill: 'both', easing: EASE });
    });

    if (forward) {
      /* 出页：第 4 张数据卡、照片、两张清单卡依次退出 */
      var g4 = $$('.ig-stat', ghost)[3];
      if (g4) g4.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.25 * D, fill: 'both', easing: 'linear' });

      var gPhoto = ghost.querySelector('figure.ig-photo');
      if (gPhoto) gPhoto.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.35 * D, fill: 'both', easing: 'linear' });

      $$('.ig-cols > .ig-card', ghost).forEach(function (el) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, fill: 'both', easing: 'linear' });
      });

      /* 入页：四张文件卡 0.32D 起、50ms 错峰 */
      $$('.ig-policy .pcard', next).forEach(function (el, idx) {
        el.animate([
          { opacity: 0, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 0.4 * D, delay: 0.32 * D + idx * 50, fill: 'both', easing: EASE });
      });
    } else {
      /* 反向：文件卡退出；第 4 张数据卡、照片、两张清单卡入场 */
      $$('.ig-policy .pcard', ghost).forEach(function (el, idx) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, delay: idx * 40, fill: 'both', easing: 'linear' });
      });

      var n4 = $$('.ig-stat', next)[3];
      if (n4) n4.animate([
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 0.4 * D, delay: 0.3 * D, fill: 'both', easing: EASE });

      var nPhoto = next.querySelector('figure.ig-photo');
      if (nPhoto) {
        nPhoto.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.35 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
        var cap = nPhoto.querySelector('figcaption');
        if (cap) {
          cap.style.opacity = '0';
          setTimeout(function () {
            cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.2 * D, fill: 'both', easing: 'ease-out' });
          }, 0.65 * D);
        }
      }

      $$('.ig-cols > .ig-card', next).forEach(function (el, idx) {
        el.animate([
          { opacity: 0, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 0.4 * D, delay: 0.3 * D + idx * 50, fill: 'both', easing: EASE });
      });
    }

    morphDone(ctx);
  }

  /* ---------- P14 国家部署 ↔ P15 对普通人（05→06 跨段：数据卡长高成生活卡） ---------- */
  function runMorph1415(prev, next, toIdx) {
    var cleanups = [];
    var ctx = morphCtx(prev, next, toIdx, { ghostFade: false, cleanups: cleanups });
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;
    var forward = prev.id === 'p14';
    var LAYOUT = 'cubic-bezier(.3,.7,.2,1)';

    /* 等高线：display 切换改成透明度过渡 */
    var cream = document.documentElement.getAttribute('data-sec') === 'cream';
    var contourTarget = cream ? 0.84 : 1;
    if (contour) {
      cleanups.push(function () {
        contour.style.opacity = '';
        contour.style.display = (next.dataset.bg || next.dataset.solid) ? 'none' : 'block';
      });
      contour.style.display = 'block';
      if (forward) {
        contour.style.opacity = '0';
        contour.animate([{ opacity: 0 }, { opacity: contourTarget }],
          { duration: 0.62 * D, delay: 0.12 * D, fill: 'both', easing: 'linear' });
      } else {
        contour.animate([{ opacity: contourTarget }, { opacity: 0 }],
          { duration: 0.5 * D, fill: 'both', easing: 'linear' });
      }
    }

    /* 背景照片：0.12D 起推近淡出（与纸面 0.12–0.74D 对齐） */
    if (forward && ctx.bdg) {
      ctx.bdg.getAnimations().forEach(function (a) { a.cancel(); });
      ctx.bdg.animate([
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(1.05)' }
      ], { duration: 0.62 * D, delay: 0.12 * D, fill: 'both', easing: EASE });
    }

    /* 06 柔光：真实元素，0→1 */
    var glow = next.querySelector('.sec-glow');
    if (glow) {
      glow.style.opacity = '0';
      glow.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: 0.62 * D, delay: 0.12 * D, fill: 'both', easing: 'linear' });
    }

    /* kicker 原地换字：只做 0.4s 交叉淡化 */
    var gk = ghost.querySelector('.kicker');
    var nk = next.querySelector('.kicker');
    if (gk) gk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.4 * D, fill: 'both', easing: 'linear' });
    if (nk) {
      nk.style.opacity = '0';
      nk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.4 * D, fill: 'both', easing: 'linear' });
    }

    /* 标题区 */
    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    if (forward) {
      /* 出页：数据卡 0.02–0.24D、文件卡 0.02–0.38D 淡出 */
      $$('.ig-stat', ghost).forEach(function (el) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, delay: 0.02 * D, fill: 'both', easing: 'linear' });
      });
      $$('.ig-pcard', ghost).forEach(function (el) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.18 * D, delay: 0 * D, fill: 'both', easing: 'linear' });
      });

      /* 入页：三张生活卡 height 131→559，外壳先实，内容 0.3D 后淡入 */
      var cards = $$('.ig-cols > .ig-card', next);
      if (cards.length) {
        var natural = cards[0].getBoundingClientRect().height / S;
        cards.forEach(function (c) {
          c.setAttribute('data-morph-h', '1');
          c.style.overflow = 'hidden';
          c.style.height = '131px';
        });
        cards.forEach(function (c) {
          c.animate([
            { height: '131px' },
            { height: natural + 'px' }
          ], { duration: 0.5 * D, fill: 'both', easing: LAYOUT });
        });
        $$('.imgslot, .ig-body', next).forEach(function (el, idx) {
          el.style.opacity = '0';
          el.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 0.26 * D, delay: 0.12 * D + idx * 25, fill: 'both', easing: EASE
          });
        });
      }
    } else {
      /* 反向：生活卡收缩回数据卡，文件卡与数据卡入场 */
      var gcards = $$('.ig-cols > .ig-card', ghost);
      gcards.forEach(function (c) {
        c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, fill: 'both', easing: 'linear' });
      });
      $$('.ig-stat', next).forEach(function (el, idx) {
        el.animate([
          { opacity: 0, transform: 'translateY(14px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 0.4 * D, delay: 0.12 * D + idx * 50, fill: 'both', easing: EASE });
      });
      $$('.ig-pcard', next).forEach(function (el, idx) {
        el.animate([
          { opacity: 0, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 0.4 * D, delay: 0.24 * D + idx * 50, fill: 'both', easing: EASE });
      });
    }

    morphDone(ctx);
  }

  /* ---------- P15 三件事 ↔ P16 四个特点（3 竖卡 → 2×2 四格） ---------- */
  function runMorph1516(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx, { ghostFade: false });
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;
    var LAYOUT = 'cubic-bezier(.3,.7,.2,1)';
    var forward = prev.id === 'p15';

    ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 0.2 * D, delay: 0.1 * D, fill: 'both', easing: 'linear'
    });

    var fromCards = $$('.ig-cols > .ig-card', ghost);
    var toCards = $$('.ig-cols > .ig-card', next);
    var gr = ghost.getBoundingClientRect();

    $$('.kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });

    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    /* 出页前三张：脱离网格，动画到目标格；内容 0–0.5D 淡出 */
    var ghostRects = fromCards.slice(0, 3).map(function (el) { return el.getBoundingClientRect(); });
    fromCards.slice(0, 3).forEach(function (el, i) {
      var r = ghostRects[i];
      el.style.position = 'absolute';
      el.style.margin = '0';
      el.style.zIndex = '2';
      var sp = (el.offsetParent || ghost).getBoundingClientRect();
      el.style.left = ((r.left - sp.left) / S) + 'px';
      el.style.top = ((r.top - sp.top) / S) + 'px';
      el.style.width = (r.width / S) + 'px';
      el.style.height = (r.height / S) + 'px';
    });

    fromCards.slice(0, 3).forEach(function (el, i) {
      var t = toCards[i];
      if (!t) return;
      var tr = t.getBoundingClientRect();
      var tp = (t.offsetParent || next).getBoundingClientRect();
      el.animate([
        { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height },
        {
          left: ((tr.left - tp.left) / S) + 'px',
          top: ((tr.top - tp.top) / S) + 'px',
          width: (tr.width / S) + 'px',
          height: (tr.height / S) + 'px'
        }
      ], { duration: 0.5 * D, fill: 'both', easing: LAYOUT });

      var gBody = el.querySelector('.ig-body');
      if (gBody) gBody.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.12 * D, fill: 'both', easing: 'linear' });
    });

    /* 入页前三张：0–0.64D 透明，0.64–0.8D 换入 */
    toCards.slice(0, 3).forEach(function (t) {
      t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.2 * D, delay: 0.15 * D, fill: 'both', easing: 'linear' });
    });

    if (forward) {
      /* 第 4 格新增：0.45D 起淡入 + 上浮 */
      var c4 = toCards[3];
      if (c4) c4.animate([
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 0.4 * D, delay: 0.45 * D, fill: 'both', easing: EASE });
    } else {
      /* 反向：P16 的第 4 格退场 */
      var g4 = fromCards[3];
      if (g4) g4.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.3 * D, fill: 'both', easing: 'linear' });
    }

    morphDone(ctx);
  }

  /* ---------- P10 效率 ↔ P11 治理 ---------- */
  function runMorph1011(prev, next, toIdx) {
    var ctx = morphCtx(prev, next, toIdx);
    var S = ctx.S, D = ctx.D, EASE = ctx.EASE, ghost = ctx.ghost;

    var pairs = [
      { f: $('.ig-stat:nth-child(1)', prev), t: $('.ig-stat:nth-child(1)', next) },
      { f: $('.ig-stat:nth-child(2)', prev), t: $('.ig-stat:nth-child(2)', next) },
      { f: $('.ig-stat:nth-child(3)', prev), t: $('.ig-stat:nth-child(3)', next) },
      { f: $('.ig-stat:nth-child(4)', prev), t: $('.ig-stat:nth-child(4)', next) },
      { f: $('figure.ig-photo', prev), t: $('figure.ig-photo', next), photo: true }
    ];
    var moves = [];
    pairs.forEach(function (p) {
      if (!p.f || !p.t) return;
      var fr = p.f.getBoundingClientRect();
      var tr = p.t.getBoundingClientRect();
      moves.push({
        el: p.t, photo: !!p.photo,
        dx: (fr.left - tr.left) / S,
        dy: (fr.top - tr.top) / S,
        sx: fr.width / tr.width,
        sy: fr.height / tr.height
      });
    });

    /* 已配对元素交给入页动画，ghost 里隐藏 */
    $$('.ig-stat, figure.ig-photo, .kicker', ghost).forEach(function (el) { el.style.opacity = '0'; });
    $$('.ig-card', ghost).forEach(function (c) {
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.25 * D, fill: 'both', easing: 'linear' });
    });

    ['h2', '.dek', '.s-foot'].forEach(function (sel) {
      var g = ghost.querySelector(sel);
      if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 0.22 * D, fill: 'both', easing: 'linear' });
      var n = next.querySelector(sel);
      if (n) {
        n.style.opacity = '0';
        n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 0.42 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
      }
    });

    var prose = next.querySelector('.prose');
    if (prose) {
      prose.style.opacity = '0';
      prose.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.4 * D, delay: 0.3 * D, fill: 'both', easing: EASE });
    }

    moves.forEach(function (m) {
      m.el.style.transformOrigin = '0 0';
      m.el.style.willChange = 'transform';
      m.el.animate([
        { transform: 'translate(' + m.dx + 'px,' + m.dy + 'px) scale(' + m.sx + ',' + m.sy + ')', opacity: 1 },
        { transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }
      ], { duration: 0.8 * D, fill: 'both', easing: EASE });

      if (m.photo) {
        var cap = m.el.querySelector('figcaption');
        if (cap) {
          cap.style.opacity = '0';
          setTimeout(function () {
            cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 0.2 * D, fill: 'both', easing: 'ease-out' });
          }, 0.65 * D);
        }
      }
    });

    morphDone(ctx);
  }

  /* ---------- 导航 ---------- */
  var pauseTimer = 0;
  var badgeTimer = 0;
  var sandboxOn = false;
  function go(i, direct) {
    var vp = document.getElementById('videoPlayer');
    if (vp && vp.classList.contains('is-open')) return;
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (p34.running) {
      if (i === p34.target || i === idx + 1) {
        skipP34();
        return;
      }
      cleanupP34();
    }
    if (i === idx) return;
    if (locked || performance.now() < nextTurnAt) return;

    if (!direct && idx === p3Idx && i === p4Idx) {
      runP34Transition(i, false);
      return;
    }
    if (!direct && idx === p4Idx && i === p3Idx) {
      runP34Transition(i, true);
      return;
    }

    var previous = slides[idx];
    var s = slides[i];
    if (!direct && morphCan(previous, s)) { runMorph(previous, s, i); return; }
    if (!direct && previous.id === 'p17' && s === curtain && window.SFX) SFX.play('curtain');
    var entrance = !direct && previous.id === 'p17' && s === curtain
      ? window.prepareCurtainTransition(app, previous, s, contour, reduceCurtainMotion())
      : null;

    locked = Boolean(entrance);
    if (!locked) nextTurnAt = performance.now() + 380;
    commitSlideSwitch(i, entrance);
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
    if (p34.running && (k === 'ArrowRight' || k === ' ' || k === 'Enter' || k === 'Escape')) {
      skipP34();
      e.preventDefault();
      return;
    }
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


  /* ---------- 沙盘结束：遮罩 → 隐藏 P5 → 落到 P7，并自动复位 P5 防止再次进入黑屏 ---------- */
  var sandboxExiting = false;
  var sandboxDark = false;
  var sandboxMask = null;
  var sandboxDarkFadeTimer = 0;
  var sandboxDarkHideTimer = 0;
  var p5NeedsReset = false;
  var p5ResetTimer = 0;

  function ensureSandboxMask() {
    if (sandboxMask) return sandboxMask;
    sandboxMask = document.createElement('div');
    sandboxMask.id = 'sandboxMask';
    sandboxMask.setAttribute('aria-hidden', 'true');
    sandboxMask.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:radial-gradient(120% 80% at 50% 35%, #ffffff 0%, #f2fcff 48%, #c9edf5 100%);opacity:0;visibility:hidden;pointer-events:none;transition:opacity 1.1s ease;';
    document.body.appendChild(sandboxMask);
    return sandboxMask;
  }

  function clearSandboxMaskNow() {
    clearTimeout(sandboxDarkFadeTimer);
    clearTimeout(sandboxDarkHideTimer);
    sandboxDark = false;
    if (!sandboxMask) return;
    sandboxMask.style.transition = 'none';
    sandboxMask.style.opacity = '0';
    sandboxMask.style.visibility = 'hidden';
    sandboxMask.style.pointerEvents = 'none';
  }

  function resetP5Embed() {
    clearTimeout(p5ResetTimer);
    p5NeedsReset = false;
    sandboxOn = false;
    var p5 = $('#p5');
    if (!p5) return;
    var deckEl = $('#deck');
    if (deckEl) deckEl.classList.remove('is-sandbox');
    if (app) app.classList.remove('is-sandbox');
    var badge = $('#partBadgeOut');
    if (badge) {
      clearTimeout(badgeTimer);
      badge.classList.remove('is-on');
      badge.style.opacity = '';
    }
    var tag = p5.querySelector('.part-tag');
    if (tag) tag.style.opacity = '';

    var wrap = $('[data-embed]', p5);
    if (!wrap) return;
    var oldFrame = $('iframe', wrap);
    var title = (oldFrame && oldFrame.getAttribute('title')) || '产业链协同演示';
    if (oldFrame) {
      try { oldFrame.src = 'about:blank'; } catch (err) {}
      oldFrame.remove();
    }
    wrap.classList.remove('is-loaded');
    var fresh = document.createElement('iframe');
    fresh.title = title;
    wrap.appendChild(fresh);
    loadEmbed(p5);
  }

  function scheduleP5BackgroundReset(delayMs) {
    clearTimeout(p5ResetTimer);
    p5ResetTimer = setTimeout(function () {
      if (!p5NeedsReset) return;
      if (slides[idx] && slides[idx].id === 'p5') return;
      resetP5Embed();
    }, delayMs);
  }

  function enterSandboxDarkToP7() {
    if (sandboxDark) return;
    if (!slides[idx] || slides[idx].id !== 'p5') return;
    var p7Index = slides.findIndex(function (s) { return s.id === 'p7'; });
    if (p7Index < 0) return;

    p5NeedsReset = true;
    sandboxDark = true;
    var mask = ensureSandboxMask();
    mask.style.background = '#000';
    mask.style.transition = 'none';
    mask.style.visibility = 'visible';
    mask.style.opacity = '1';
    mask.style.pointerEvents = 'auto';

    var p5 = $('#p5');
    if (p5) {
      var frame = p5.querySelector('iframe');
      if (frame) {
        frame.style.visibility = 'hidden';
        frame.style.pointerEvents = 'none';
      }
      var tag = p5.querySelector('.part-tag');
      if (tag) tag.style.opacity = '0';
    }
    sandboxOn = false;
    if (app) app.classList.remove('is-sandbox');
    var badge = $('#partBadgeOut');
    if (badge) {
      badge.classList.remove('is-on');
      badge.style.opacity = '0';
    }
    commitSlideSwitch(p7Index);

    clearTimeout(sandboxDarkFadeTimer);
    clearTimeout(sandboxDarkHideTimer);
    sandboxDarkFadeTimer = setTimeout(function () {
      mask.style.transition = 'opacity 1.7s ease';
      requestAnimationFrame(function () { mask.style.opacity = '0'; });
      sandboxDarkHideTimer = setTimeout(function () {
        mask.style.visibility = 'hidden';
        mask.style.pointerEvents = 'none';
        sandboxDark = false;
        scheduleP5BackgroundReset(150);
      }, 1900);
    }, 420);
  }

  function exitSandboxToP7() {
    if (sandboxExiting) return;
    if (!slides[idx] || slides[idx].id !== 'p5') return;
    var p7Index = slides.findIndex(function (s) { return s.id === 'p7'; });
    if (p7Index < 0) return;

    p5NeedsReset = true;
    sandboxExiting = true;
    var p5 = $('#p5');
    if (p5) {
      var frame = p5.querySelector('iframe');
      if (frame) {
        frame.style.visibility = 'hidden';
        frame.style.pointerEvents = 'none';
      }
      var tag = p5.querySelector('.part-tag');
      if (tag) tag.style.opacity = '0';
    }
    sandboxOn = false;
    if (app) app.classList.remove('is-sandbox');
    var badge = $('#partBadgeOut');
    if (badge) {
      badge.classList.remove('is-on');
      badge.style.opacity = '0';
    }
    commitSlideSwitch(p7Index);
    sandboxExiting = false;
    scheduleP5BackgroundReset(450);
  }

  // 供应链页（P5）进入内嵌沙盘：角标切到屏幕顶部并改成「04 第四部分 · 推演场」
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    var badge = $('#partBadgeOut');
    var deckEl = $('#deck');
    if (d.type === 'supply:sandbox-ending') {
      p5NeedsReset = true;
      var p5tEnding = $('#p5 .part-tag');
      if (p5tEnding) p5tEnding.style.opacity = '0';
      if (badge) { clearTimeout(badgeTimer); badge.classList.remove('is-on'); badge.style.opacity = '0'; }
    } else if (d.type === 'supply:sandbox-dark') {
      p5NeedsReset = true;
      enterSandboxDarkToP7();
    } else if (d.type === 'supply:enter-sandbox') {
      p5NeedsReset = true;
      sandboxOn = true;
      if (deckEl) deckEl.classList.add('is-sandbox');
      if (badge) { clearTimeout(badgeTimer); badge.classList.remove('is-on'); }
      var p5t = $('#p5 .part-tag');
      if (p5t) p5t.style.opacity = '0';
    } else if (d.type === 'supply:exit-sandbox') {
      p5NeedsReset = true;
      sandboxOn = false;
      if (deckEl) deckEl.classList.remove('is-sandbox');
      if (badge) { clearTimeout(badgeTimer); badge.classList.remove('is-on'); }
      var p5x = $('#p5 .part-tag');
      if (p5x) p5x.style.opacity = '';
      exitSandboxToP7();
    }
  });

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
  if (curtain && location.protocol !== 'file:') window.__ensureCurtainLoaded();
  if (slides[idx].id === 'p3') preloadP4Soon();
  window.addEventListener('hashchange', function () {
    if (curtain && location.hash.toLowerCase() === '#p18') go(slides.indexOf(curtain), true);
  });
})();
