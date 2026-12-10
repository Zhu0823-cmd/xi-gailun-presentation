(function () {
  var btn = document.getElementById('btnP14Video');
  var player = document.getElementById('videoPlayer');
  var video = document.getElementById('videoEl');
  var closeBtn = document.getElementById('videoClose');
  var fallback = document.getElementById('videoFallback');
  if (!btn || !player || !video || !closeBtn) return;

  function pauseBgm() {
    try {
      if (window.__bgm && window.__bgm.audio) window.__bgm.audio.pause();
    } catch (err) {}
  }

  function resumeBgm() {
    try {
      if (window.__bgm && window.__bgm.sync) window.__bgm.sync();
    } catch (err) {}
  }

  function pauseDeckMotion() {
    try { if (window.__contour && window.__contour.pause) window.__contour.pause(); } catch (err) {}
    try {
      Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) {
        if (v !== video) { try { v.pause(); } catch (err) {} }
      });
    } catch (err) {}
  }

  function resumeDeckMotion() {
    try { if (window.__contour && window.__contour.resume) window.__contour.resume(); } catch (err) {}
  }

  function open() {
    player.classList.add('is-open');
    player.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-video-open');
    if (fallback) fallback.hidden = true;
    pauseBgm();
    pauseDeckMotion();
    try { video.currentTime = 0; } catch (err) {}
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
    setTimeout(function () { try { video.focus(); } catch (err) {} }, 60);
  }

  function close() {
    if (!player.classList.contains('is-open')) return;
    video.pause();
    player.classList.remove('is-open');
    player.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-video-open');
    resumeDeckMotion();
    resumeBgm();
    btn.focus();
  }

  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  video.addEventListener('ended', close);
  video.addEventListener('error', function () {
    if (fallback) fallback.hidden = false;
  });

  document.addEventListener('keydown', function (e) {
    if (!player.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }, true);

  player.addEventListener('click', function (e) {
    if (e.target === player) close();
  });
})();
