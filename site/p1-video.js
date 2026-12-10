/* P1 背景视频：双层交叉淡化循环
   - 只在 P1（#backdrop.is-video）时播放，离开自动暂停
   - 接近片尾 0.55s 时切到另一层，0.6s 交叉淡化，避免 loop 接缝跳变
   - 自动播放被拦截时，等第一次点击/按键重试
*/
(function () {
  'use strict';
  var bd = document.getElementById('backdrop');
  if (!bd) return;
  var layer = bd.querySelector('.bg-video');
  if (!layer) return;
  var vids = Array.prototype.slice.call(layer.querySelectorAll('video'));
  if (vids.length < 2) return;

  var cur = 0, active = false, crossing = false, retryBound = false;

  var swapTimer = 0, preloadTimer = 0;

  function scheduleSwap() {
    clearTimeout(swapTimer);
    clearTimeout(preloadTimer);
    if (!active) return;
    var v = vids[cur];
    var d = v && v.duration;
    if (!d || !isFinite(d)) { swapTimer = setTimeout(scheduleSwap, 800); return; }
    var delay = Math.max(400, d * 1000 - 650);
    var nextV = vids[1 - cur];
    preloadTimer = setTimeout(function () {
      try { if (nextV.readyState < 3) nextV.load(); } catch (e) {}
    }, Math.max(0, delay - 3500));
    swapTimer = setTimeout(function () { crossfade(); }, delay);
  }

  function bindRetry() {
    if (retryBound) return;
    retryBound = true;
    function kick() {
      retryBound = false;
      window.removeEventListener('pointerdown', kick, true);
      window.removeEventListener('keydown', kick, true);
      if (active) safePlay(vids[cur]);
    }
    window.addEventListener('pointerdown', kick, true);
    window.addEventListener('keydown', kick, true);
  }

  function safePlay(v) {
    if (!v) return;
    var p;
    try { p = v.play(); } catch (e) { bindRetry(); return; }
    if (p && typeof p.catch === 'function') p.catch(bindRetry);
  }

  function crossfade() {
    if (crossing || !active) return;
    var next = 1 - cur;
    var a = vids[cur], b = vids[next];
    if (!b) return;
    crossing = true;
    try { b.currentTime = 0; } catch (e) {}
    if (b.readyState === 0) { try { b.load(); } catch (e) {} }
    b.classList.add('is-on');
    safePlay(b);
    setTimeout(function () {
      a.classList.remove('is-on');
      try { a.pause(); } catch (e) {}
      cur = next;
      crossing = false;
      scheduleSwap();
    }, 520);
  }


  function start() {
    if (active) return;
    active = true;
    vids[cur].classList.add('is-on');
    vids[1 - cur].classList.remove('is-on');
    try { vids[cur].currentTime = 0; } catch (e) {}
    safePlay(vids[cur]);
    try { vids[1 - cur].load(); } catch (e) {}
    scheduleSwap();
  }

  function stop() {
    active = false;
    clearTimeout(swapTimer);
    clearTimeout(preloadTimer);
    vids.forEach(function (v) { try { v.pause(); } catch (e) {} });
  }

  function sync() {
    var on = bd.classList.contains('is-video');
    if (on && !active) start();
    else if (!on && active) stop();
  }

  new MutationObserver(sync).observe(bd, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else sync();
  });
  sync();
})();
