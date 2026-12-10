(function () {
  'use strict';

  var audio = document.getElementById('bgm-track');
  if (!audio) return;

  /* 有背景音乐的页：P1–P2、P7–P18（P18 渐升到峰值后保持） */
  var MUSIC_PAGES = {
    p1: 1, p2: 1,
    p7: 1, p8: 1, p9: 1, p10: 1, p11: 1,
    p12: 1, p13: 1, p14: 1, p15: 1, p16: 1, p17: 1,
    p18: 1
  };

  var LEVEL = 0.24;       /* 背景音量，约 24% */
  var FADE_IN = 900;      /* 进入有音乐页渐起 */
  var FADE_OUT = 900;     /* 离开有音乐页渐收 */

  /* P18 谢幕：07 段渐升到峰值，之后保持峰值到片尾 */
  var CURTAIN_PEAK = 0.50;
  var CURTAIN_RISE_MS = 6000;

  var currentId = null;
  var muted = false;
  var curtainRoot = null;
  var curtainFrame = null;
  var pauseTimer = 0;
  var unlocked = false;
  var desiredLevel = 0.24;
  var loopFading = false;
  var lastTime = 0;

  audio.loop = true;
  audio.volume = 1;

  /* ---------- Web Audio：渐变的增益在音频线程里跑，不受页面 iframe/RAF 卡顿影响 ---------- */
  var AudioCtor = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var gain = null;
  var source = null;
  var useGraph = false;
  var fallbackTimer = 0;

  function initGraph() {
    if (!AudioCtor) return false;
    try {
      ctx = new AudioCtor();
      source = ctx.createMediaElementSource(audio);
      gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(ctx.destination);
      useGraph = true;
      return true;
    } catch (err) {
      useGraph = false;
      return false;
    }
  }

  function fallbackFade(target, duration) {
    /* 极老的浏览器没有 Web Audio 时，退回音量补间 */
    var from = audio.volume;
    var start = performance.now();
    var token = (fallbackFade.token || 0) + 1;
    fallbackFade.token = token;
    clearTimeout(fallbackTimer);

    function tick() {
      if (token !== fallbackFade.token) return;
      var p = Math.min(1, (performance.now() - start) / duration);
      var eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
      if (p < 1) fallbackTimer = setTimeout(tick, 40);
    }
    tick();
  }

  function setLevel(target, duration) {
    var value = Math.max(0, Math.min(1, target));
    if (useGraph && ctx && gain) {
      var now = ctx.currentTime;
      var param = gain.gain;
      try {
        if (typeof param.cancelAndHoldAtTime === 'function') {
          /* 关键：先把正在进行的 ramp 冻结在当前值，再重新排程。
             只用 cancelScheduledValues + param.value 会读到 ramp 的目标值，导致音量瞬间跳变（爆音）。 */
          param.cancelAndHoldAtTime(now);
        } else {
          var held = param.value;
          param.cancelScheduledValues(now);
          param.setValueAtTime(held, now);
        }
        if (duration <= 0) param.setValueAtTime(value, now);
        else param.linearRampToValueAtTime(value, now + duration / 1000);
      } catch (err) {
        audio.volume = value;
      }
      return;
    }
    if (duration <= 0) {
      audio.volume = value;
      return;
    }
    fallbackFade(value, duration);
  }

  function currentLevel() {
    if (useGraph && gain) return gain.gain.value;
    return audio.volume;
  }

  function activeId() {
    var active = document.querySelector('.slide.is-active');
    return active ? active.id : null;
  }

  function hasMusic(id) {
    return Boolean(MUSIC_PAGES[id]);
  }

  function tryPlay() {
    if (!audio.paused) return;
    var promise = audio.play();
    if (promise && promise.catch) {
      promise.catch(function () {
        /* 浏览器自动播放策略拦截：等第一次点击/按键再起 */
      });
    }
  }

  function clearPause() {
    if (pauseTimer) {
      clearTimeout(pauseTimer);
      pauseTimer = 0;
    }
  }

  function pauseAudio() {
    audio.pause();
    /* 不再 suspend AudioContext：反复 suspend/resume 会在部分浏览器产生爆音和起播卡顿。
       仅暂停 media element，上下文保持运行，增益为 0 时本来就没有声音。 */
  }

  function resumeContext() {
    if (ctx && ctx.state === 'suspended') {
      var p = ctx.resume();
      if (p && p.catch) p.catch(function () {});
    }
  }

  function curtainFinaleShown() {
    return Boolean(curtainRoot && curtainRoot.classList.contains('is-finale'));
  }

  function bindCurtain() {
    var frame = document.querySelector('#p18 iframe');
    if (!frame) return;
    if (frame !== curtainFrame) {
      curtainFrame = frame;
      frame.addEventListener('load', attachCurtainRoot);
    }
    attachCurtainRoot();
  }

  function attachCurtainRoot() {
    var root = null;
    try {
      root = curtainFrame && curtainFrame.contentDocument &&
        curtainFrame.contentDocument.querySelector('#curtain-call');
    } catch (err) { return; }
    if (!root || root === curtainRoot) return;
    curtainRoot = root;
  }

  function startCurtain() {
    clearPause();
    resumeContext();
    desiredLevel = CURTAIN_PEAK;
    bindCurtain();
    var wasPaused = audio.paused;
    if (wasPaused) {
      audio.volume = 1;
      setLevel(0, 0);
    }
    tryPlay();
    if (curtainFinaleShown()) {
      setLevel(CURTAIN_PEAK, 600);
      return;
    }
    if (wasPaused || Math.abs(currentLevel() - CURTAIN_PEAK) > 0.02) {
      setLevel(CURTAIN_PEAK, CURTAIN_RISE_MS);
    }
  }

  function startMusic() {
    clearPause();
    resumeContext();
    desiredLevel = LEVEL;
    var wasPaused = audio.paused;
    if (wasPaused) {
      audio.volume = 1;
      setLevel(0, 0);
    }
    tryPlay();
    if (wasPaused || Math.abs(currentLevel() - LEVEL) > 0.02) {
      setLevel(LEVEL, FADE_IN);
    }
  }

  function stopMusic() {
    clearPause();
    setLevel(0, FADE_OUT);
    pauseTimer = setTimeout(function () {
      pauseTimer = 0;
      if (!hasMusic(activeId()) || muted) pauseAudio();
    }, FADE_OUT + 80);
  }

  function sync(force) {
    var id = activeId();
    if (!id) return;
    if (!force && id === currentId) return;
    currentId = id;

    if (hasMusic(id) && !muted) {
      if (id === 'p18') startCurtain();
      else startMusic();
    } else {
      stopMusic();
    }
  }

  /* 循环接缝处理：mp3 循环回绕瞬间容易“啪”一声，先淡出再淡入。 */
  audio.addEventListener('timeupdate', function () {
    var d = audio.duration;
    if (!d || !isFinite(d) || audio.paused) { lastTime = audio.currentTime; return; }
    var t = audio.currentTime;
    if (!loopFading && d - t < 0.35) {
      loopFading = true;
      setLevel(0, 250);
    }
    if (t < lastTime - 0.5) {
      /* 已回绕到开头 */
      loopFading = false;
      if (!muted && hasMusic(activeId())) setLevel(curtainFinaleShown() && activeId() === 'p18' ? CURTAIN_PEAK : desiredLevel, 380);
    }
    lastTime = t;
  });

  /* 第一次真实点击/按键解锁音频并恢复 AudioContext */
  function onGesture() {
    unlocked = true;
    var wasSuspended = ctx && ctx.state === 'suspended';
    if (wasSuspended) setLevel(0, 0);
    resumeContext();
    if (muted) return;

    var id = activeId();
    if (!hasMusic(id)) return;

    /* 已经在目标音量附近时不要重复起播/重排增益，避免切页时的细小卡顿 */
    if (!audio.paused) {
      var lvl = currentLevel();
      if (id === 'p18' ? lvl > 0.02 : lvl > LEVEL - 0.02) return;
    }

    if (id === 'p18') startCurtain();
    else startMusic();
  }

  document.addEventListener('pointerdown', onGesture, true);
  document.addEventListener('keydown', onGesture, true);

  /* M 键开关背景音乐（保持顶栏干净，不加额外按钮） */
  document.addEventListener('keydown', function (event) {
    if ((event.key === 'm' || event.key === 'M') &&
        !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      muted = !muted;
      if (muted) {
        clearPause();
        setLevel(0, 420);
        pauseTimer = setTimeout(function () {
          pauseTimer = 0;
          pauseAudio();
        }, 460);
      } else {
        clearPause();
        resumeContext();
        sync(true);
      }
    }
  }, true);

  /* app.js 每次切页派发 deck:slide，按目标页决定渐起/渐收 */
  document.addEventListener('deck:slide', function (event) {
    if (event.detail && event.detail.id) sync(true);
  });

  /* 兜底：监听 active 页切换 */
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  if (window.MutationObserver) {
    var observer = new MutationObserver(function () {
      var id = activeId();
      if (id && id !== currentId) sync();
    });
    slides.forEach(function (slide) {
      observer.observe(slide, { attributes: true, attributeFilter: ['class'] });
    });
  }

  if (initGraph()) {
    audio.volume = 1;
  } else {
    audio.volume = 0;
  }

  /* 嵌入页的点击/按键也能解锁主页面音频 */
  function bindFrameGestures(frame) {
    if (!frame || frame.__bgmFrameBound) return;
    frame.__bgmFrameBound = true;
    function attach() {
      try {
        var doc = frame.contentDocument;
        if (!doc || doc.__bgmGestureBound) return;
        doc.__bgmGestureBound = true;
        doc.addEventListener('pointerdown', onGesture, true);
        doc.addEventListener('keydown', onGesture, true);
      } catch (err) { /* 跨域时忽略 */ }
    }
    frame.addEventListener('load', attach);
    attach();
  }

  Array.prototype.forEach.call(document.querySelectorAll('iframe'), bindFrameGestures);

  /* 初始页：尝试自动起播；被拦截时等第一次点击/按键 */
  /* 切到后台标签/最小化：立即停，回来按当前页恢复 */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearPause();
      setLevel(0, 120);
      pauseTimer = setTimeout(function () {
        pauseTimer = 0;
        pauseAudio();
      }, 140);
    } else if (!muted && hasMusic(activeId())) {
      resumeContext();
      sync(true);
    }
  });

  bindCurtain();
  sync(true);

  window.__bgm = {
    audio: audio,
    gain: function () { return useGraph && gain ? gain.gain.value : audio.volume; },
    mute: function () { muted = true; setLevel(0, 300); },
    unmute: function () { muted = false; resumeContext(); if (audio.paused) { audio.volume = 1; setLevel(0, 0); } tryPlay(); sync(true); },
    sync: function () { sync(true); },
    state: function () {
      return {
        currentId: currentId,
        active: activeId(),
        muted: muted,
        paused: audio.paused,
        level: +Number(currentLevel()).toFixed(3),
        context: ctx ? ctx.state : null,
        curtainFinale: curtainFinaleShown(),
        graph: useGraph
      };
    }
  };
})();
