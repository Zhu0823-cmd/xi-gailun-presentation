(function () {
  'use strict';

  const root = document.getElementById('curtain-call');
  const view3d = document.getElementById('curtain-view');
  const videoEl = document.getElementById('curtain-video');
  const wipeEl = document.getElementById('curtain-body-wipe');
  const aerialEl = document.getElementById('curtain-aerial');
  const skyEl = document.getElementById('curtain-sky');
  const cloudCanvas = document.getElementById('curtain-clouds');
  if (!root || !view3d || !wipeEl || !aerialEl || !skyEl || !cloudCanvas) return;

  const ctx = cloudCanvas.getContext('2d');
  const reduceMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const isReviewMode = new URLSearchParams(location.search).has('curtain-review');

  /* ---------- 数学与三次贝塞尔工具 ---------- */
  function clamp01(v) {
    return v <= 0 ? 0 : (v >= 1 ? 1 : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function smoothstep(e0, e1, x) {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  }
  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutCubic(t) {
    t = clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  }
  function easeInCubic(t) {
    t = clamp01(t);
    return t * t * t;
  }
  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  }

  /* ---------- 3D 侧身贴车运镜轨道（起手柔和加速、终点保持高速不刹车，顺滑掠过车门接入视频） ---------- */
  // P0: 车头正前方看五人 -> P1: 绕向右侧车头 -> P2: 贴近右侧车门平行加速 -> P3: 精确对齐视频首帧机位 (1.42, 0.70, -0.25)
  function sampleSideSkimCamera(progress) {
    // 末端斜率非零（不减速刹车）：起手平滑启动，中后段保持流畅高速掠过门缝
    const p = Math.max(0, progress);
    const t = p <= 1
      ? (0.38 * p + 0.62 * p * p)
      : (1 + 1.62 * (p - 1)); // 融接的最后 100ms 沿同速度继续向车尾微滑，绝不死停
    const ct = Math.min(1, t);
    const extra = Math.max(0, t - 1);
    return {
      px: cubicBezier(0.0, 3.05, 1.82, 1.42, ct),
      py: cubicBezier(1.23, 1.04, 0.77, 0.70, ct),
      pz: cubicBezier(7.12, 3.55, 0.78, -0.25, ct) - extra * 0.65,
      lx: cubicBezier(0.0, 0.18, 0.04, 0.0, ct),
      ly: cubicBezier(0.83, 0.81, 0.72, 0.70, ct),
      lz: cubicBezier(0.0, 0.35, 0.25, -0.25, ct) - extra * 0.65,
      fov: cubicBezier(20.7, 26.2, 24.8, 24.0, ct),
    };
  }

  /* ---------- 视频可用性监听（放入 assets/video/curtain-flight.mp4 后自动启用） ---------- */
  let videoAvailable = false;
  if (videoEl) {
    const markReady = () => {
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        videoAvailable = true;
      }
    };
    videoEl.addEventListener('loadeddata', markReady);
    videoEl.addEventListener('canplay', markReady);
    videoEl.addEventListener('error', () => {
      videoAvailable = false;
    });
    markReady();
  }

  /* ---------- 预渲染柔和云团 Sprite（用于未放视频时的兜底穿云及高空微风） ---------- */
  function createCloudPuff(size, warm) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const gctx = c.getContext('2d');
    const half = size / 2;
    const puffs = [
      [0, 0, 0.48, 0.85],
      [-0.22, 0.05, 0.34, 0.65],
      [0.24, 0.04, 0.36, 0.68],
      [-0.08, -0.14, 0.30, 0.55],
      [0.12, -0.12, 0.28, 0.52],
    ];
    for (const [ox, oy, rad, alpha] of puffs) {
      const cx = half + ox * size;
      const cy = half + oy * size;
      const r = rad * size;
      const grad = gctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      if (warm) {
        grad.addColorStop(0, `rgba(255, 250, 238, ${alpha})`);
        grad.addColorStop(0.45, `rgba(246, 242, 232, ${alpha * 0.55})`);
        grad.addColorStop(1, 'rgba(240, 246, 248, 0)');
      } else {
        grad.addColorStop(0, `rgba(252, 254, 255, ${alpha})`);
        grad.addColorStop(0.5, `rgba(232, 243, 247, ${alpha * 0.5})`);
        grad.addColorStop(1, 'rgba(220, 236, 242, 0)');
      }
      gctx.fillStyle = grad;
      gctx.beginPath();
      gctx.arc(cx, cy, r, 0, Math.PI * 2);
      gctx.fill();
    }
    return c;
  }

  const puffCool = createCloudPuff(256, false);
  const puffWarm = createCloudPuff(256, true);

  const transitClouds = [
    { x: 0.14, y: 0.22, s: 0.58, speedY: 0.52, driftX: -0.06, warm: false, phase: 0.0 },
    { x: 0.84, y: 0.26, s: 0.62, speedY: 0.56, driftX: 0.07, warm: true, phase: 0.05 },
    { x: 0.50, y: 0.12, s: 0.78, speedY: 0.62, driftX: 0.02, warm: false, phase: 0.10 },
    { x: 0.28, y: 0.42, s: 0.68, speedY: 0.48, driftX: -0.05, warm: true, phase: 0.16 },
    { x: 0.72, y: 0.38, s: 0.72, speedY: 0.54, driftX: 0.06, warm: false, phase: 0.20 },
    { x: 0.06, y: 0.54, s: 0.66, speedY: 0.44, driftX: -0.04, warm: false, phase: 0.26 },
    { x: 0.94, y: 0.52, s: 0.68, speedY: 0.46, driftX: 0.05, warm: true, phase: 0.28 },
    { x: 0.48, y: 0.36, s: 0.88, speedY: 0.58, driftX: -0.02, warm: true, phase: 0.32 },
  ];

  const ambientWisps = [
    { x: 0.18, y: 0.74, w: 0.52, h: 0.22, speed: 0.0085, alpha: 0.22, warm: true },
    { x: 0.66, y: 0.80, w: 0.58, h: 0.24, speed: 0.0068, alpha: 0.26, warm: true },
    { x: 0.42, y: 0.66, w: 0.46, h: 0.18, speed: 0.0052, alpha: 0.16, warm: false },
    { x: 0.88, y: 0.70, w: 0.48, h: 0.20, speed: 0.0074, alpha: 0.20, warm: true },
  ];

  let W = 0;
  let H = 0;
  let DPR = 1;

  function resizeCloudCanvas() {
    W = Math.max(1, root.clientWidth || window.innerWidth);
    H = Math.max(1, root.clientHeight || window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    cloudCanvas.width = Math.round(W * DPR);
    cloudCanvas.height = Math.round(H * DPR);
  }
  new ResizeObserver(resizeCloudCanvas).observe(root);
  resizeCloudCanvas();

  /* ---------- 运镜状态机 ---------- */
  // 时间节点（相对于“入场结束、正前看到五人”后的毫秒数 t）：
  // 0 .. 850ms      : 正前方短暂清晰看到五位组员
  // 850 .. 2150ms   : 3D 镜头利落转向右侧并贴着车门不减速高速掠过，抵达视频首帧对位点
  // 2030ms          : 顺着高速动势直接起播视频（140ms 极速平滑融接，无刻意停顿），2220ms 暂停 3D 释放 GPU
  const HOLD_END_MS = 850;
  const SKIM_END_MS = 2150;
  const WIPE_START_MS = 1960;
  const WIPE_SWAP_MS = 2030;
  const WIPE_END_MS = 2240;
  const VIDEO_FADE_MS = 140;

  let rafId = 0;
  let running = false;
  let seqStartMs = 0;
  let holdStartMs = 0;
  let swapped = false;
  let paused3D = false;
  let usingVideo = false;
  let finaleShown = false;

  function applyReducedMotionState() {
    stopSequence(false);
    if (window.__curtain3D) window.__curtain3D.setPaused(true);
    view3d.style.opacity = '0';
    if (videoEl) {
      videoEl.pause();
      videoEl.style.opacity = '0';
    }
    wipeEl.style.opacity = '0';
    aerialEl.style.opacity = '0';
    skyEl.style.opacity = '1';
    skyEl.style.transform = 'none';
    root.classList.add('is-finale');
    finaleShown = true;
    if (ctx) ctx.clearRect(0, 0, cloudCanvas.width, cloudCanvas.height);
  }

  function resetVisuals() {
    swapped = false;
    paused3D = false;
    usingVideo = false;
    finaleShown = false;
    root.classList.remove('is-finale');
    view3d.style.opacity = '1';
    view3d.style.visibility = '';
    wipeEl.style.opacity = '0';
    wipeEl.style.transform = 'translate3d(0, 0, 0)';
    if (videoEl) {
      videoEl.pause();
      try { videoEl.currentTime = 0; } catch {}
      videoEl.style.opacity = '0';
    }
    aerialEl.style.opacity = '0';
    aerialEl.style.transform = 'translate3d(0, 4.2%, 0) scale(1.34)';
    skyEl.style.opacity = '0';
    skyEl.style.transform = 'translate3d(0, -2.4%, 0) scale(1.14)';
    if (ctx) ctx.clearRect(0, 0, cloudCanvas.width, cloudCanvas.height);
    if (window.__curtain3D) {
      window.__curtain3D.setFlight(null);
      window.__curtain3D.setPaused(false);
    }
  }

  function stopSequence(resetAll) {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (resetAll) resetVisuals();
  }

  function startSequence(entranceDurationMs) {
    if (isReviewMode) return;
    if (reduceMotionQuery.matches) {
      applyReducedMotionState();
      return;
    }
    stopSequence(true);
    seqStartMs = performance.now();
    holdStartMs = Math.max(0, entranceDurationMs || 0);
    running = true;
    rafId = requestAnimationFrame(tick);
  }

  function triggerSwapToVideoOrFallback() {
    if (swapped) return;
    swapped = true;

    if (videoEl && videoAvailable) {
      usingVideo = true;
      try { videoEl.currentTime = 0.06; } catch {}
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          usingVideo = false;
          videoEl.style.opacity = '0';
          aerialEl.style.opacity = '1';
        });
      }
    } else {
      usingVideo = false;
      aerialEl.style.opacity = '1';
    }
  }

  function updateBodyWipe(t) {
    if (t < WIPE_START_MS || t > WIPE_END_MS) {
      if (wipeEl.style.opacity !== '0') {
        wipeEl.style.opacity = '0';
      }
      return;
    }

    // 轻柔的车身同色金属漆流光衔接层：消除 3D 与实拍视频纹理细微差异，不遮挡对位门缝
    const peak = usingVideo ? 0.42 : 0.96;
    if (t <= WIPE_SWAP_MS) {
      const p = smoothstep(WIPE_START_MS, WIPE_SWAP_MS, t);
      wipeEl.style.opacity = (p * peak).toFixed(4);
      wipeEl.style.transform = `translate3d(${lerp(18, 0, p).toFixed(2)}vw, 0, 0)`;
    } else {
      const p = smoothstep(WIPE_SWAP_MS, WIPE_END_MS, t);
      wipeEl.style.opacity = ((1 - p) * peak).toFixed(4);
      wipeEl.style.transform = `translate3d(${lerp(0, -24, p).toFixed(2)}vw, 0, 0)`;
    }
  }

  function drawFallbackClouds(tSinceSwap, nowSec) {
    if (!ctx || !W || !H) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 穿云阶段（tSinceSwap: 1850ms .. 4950ms）
    const cloudPassRaw = clamp01((tSinceSwap - 1850) / 3100);
    if (cloudPassRaw > 0 && cloudPassRaw < 1) {
      const envelope = smoothstep(0, 0.28, cloudPassRaw) * (1 - smoothstep(0.62, 1.0, cloudPassRaw));
      for (let i = 0; i < transitClouds.length; i++) {
        const c = transitClouds[i];
        const localT = clamp01((cloudPassRaw - c.phase * 0.35) / 0.78);
        if (localT <= 0 || localT >= 1) continue;
        const localAlpha = envelope * Math.sin(localT * Math.PI) * 0.68;
        const cx = (c.x + c.driftX * localT) * W;
        const cy = (c.y - 0.36 + localT * (0.95 + c.speedY * 0.55)) * H;
        const scale = c.s * lerp(0.75, 1.48, localT);
        const rw = W * scale;
        const rh = rw * 0.56;
        ctx.globalAlpha = clamp01(localAlpha);
        ctx.drawImage(c.warm ? puffWarm : puffCool, cx - rw * 0.5, cy - rh * 0.5, rw, rh);
      }
      const sunAlpha = envelope * 0.28;
      if (sunAlpha > 0.005) {
        const sg = ctx.createRadialGradient(W * 0.78, H * 0.36, 0, W * 0.78, H * 0.36, W * 0.65);
        sg.addColorStop(0, `rgba(255, 247, 224, ${sunAlpha.toFixed(4)})`);
        sg.addColorStop(0.45, `rgba(255, 236, 194, ${(sunAlpha * 0.45).toFixed(4)})`);
        sg.addColorStop(1, 'rgba(255, 240, 210, 0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 云海定格后的高空微风薄云呼吸
    const ambientIn = smoothstep(3400, 4800, tSinceSwap);
    if (ambientIn > 0.005) {
      for (let i = 0; i < ambientWisps.length; i++) {
        const w = ambientWisps[i];
        const xNorm = ((w.x + nowSec * w.speed) % 1.45) - 0.22;
        const cx = xNorm * W;
        const cy = w.y * H + Math.sin(nowSec * 0.35 + i * 1.7) * H * 0.008;
        const rw = w.w * W;
        const rh = w.h * H;
        ctx.globalAlpha = clamp01(w.alpha * ambientIn);
        ctx.drawImage(w.warm ? puffWarm : puffCool, cx - rw * 0.5, cy - rh * 0.5, rw, rh);
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!running) return;
    if (document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const t = (now - seqStartMs) - holdStartMs;

    /* 1. 前半段 3D 实时运镜：从车头转向侧面、贴着青绿车门不减速高速掠过并顺势惯性滑入视频 */
    if (!paused3D && t >= HOLD_END_MS && t <= SKIM_END_MS + 140 && window.__curtain3D) {
      const skimP = Math.max(0, (t - HOLD_END_MS) / (SKIM_END_MS - HOLD_END_MS));
      window.__curtain3D.setFlight(sampleSideSkimCamera(skimP));
    }

    /* 2. 车身同色光泽衔接与切换触发 */
    if (!swapped && t >= WIPE_SWAP_MS) {
      triggerSwapToVideoOrFallback();
    }
    updateBodyWipe(t);

    /* 3. 后半段：真实视频平滑融接（0.24s 无缝覆盖同机位 3D 画面，随后暂停 3D 省 GPU） */
    if (swapped) {
      if (usingVideo && videoEl) {
        const fadeP = smoothstep(WIPE_SWAP_MS, WIPE_SWAP_MS + VIDEO_FADE_MS, t);
        videoEl.style.opacity = fadeP.toFixed(4);
        if (!paused3D && t >= WIPE_SWAP_MS + VIDEO_FADE_MS + 60) {
          paused3D = true;
          view3d.style.opacity = '0';
          view3d.style.visibility = 'hidden';
          if (window.__curtain3D) window.__curtain3D.setPaused(true);
        }

        const dur = videoEl.duration;
        const cur = videoEl.currentTime;
        // 在视频穿云进入天空尾声（距结束 1.65s 或已播完）浮现“感谢聆听”并定格最后一帧
        if (!finaleShown && (videoEl.ended || (Number.isFinite(dur) && dur > 1.8 && cur >= dur - 1.65))) {
          finaleShown = true;
          root.classList.add('is-finale');
        }
      } else {
        if (!paused3D) {
          paused3D = true;
          view3d.style.opacity = '0';
          view3d.style.visibility = 'hidden';
          if (window.__curtain3D) window.__curtain3D.setPaused(true);
        }
        const tSwap = t - WIPE_SWAP_MS;
        const aerialOut = 1 - smoothstep(2600, 4400, tSwap);
        aerialEl.style.opacity = aerialOut.toFixed(4);
        const aerialMotion = easeOutCubic(clamp01(tSwap / 4600));
        const aScale = lerp(1.34, 1.14, aerialMotion);
        const aY = lerp(4.2, -4.4, aerialMotion);
        aerialEl.style.transform = `translate3d(0, ${aY.toFixed(3)}%, 0) scale(${aScale.toFixed(4)})`;

        if (tSwap >= 2000) {
          const skyIn = smoothstep(2050, 4450, tSwap);
          skyEl.style.opacity = skyIn.toFixed(4);
          const skyReveal = easeOutCubic(clamp01((tSwap - 2050) / 3400));
          const idleSec = Math.max(0, (tSwap - 4800) / 1000);
          const breathe = 1 + 0.008 * Math.sin(idleSec * 0.28);
          const sScale = lerp(1.14, 1.04, skyReveal) * breathe;
          const sY = lerp(-2.4, 0, skyReveal);
          skyEl.style.transform = `translate3d(0, ${sY.toFixed(3)}%, 0) scale(${sScale.toFixed(4)})`;
        }

        if (!finaleShown && tSwap >= 3800) {
          finaleShown = true;
          root.classList.add('is-finale');
        }

        drawFallbackClouds(tSwap, now / 1000);
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  /* ---------- 与 curtain-webgl.js 生命周期联动 ---------- */
  let pendingEntranceMs = null;

  window.addEventListener('curtain:entrance', (ev) => {
    const dur = ev.detail?.duration || 1850;
    if (root.dataset.status === 'ready') startSequence(dur);
    else pendingEntranceMs = dur;
  });

  window.addEventListener('curtain:active', () => {
    if (running && performance.now() - seqStartMs < 150) return;
    if (root.dataset.status === 'ready') startSequence(0);
  });

  window.addEventListener('curtain:inactive', () => {
    pendingEntranceMs = null;
    stopSequence(true);
  });

  window.addEventListener('curtain:ready', () => {
    if (pendingEntranceMs !== null) {
      const d = pendingEntranceMs;
      pendingEntranceMs = null;
      startSequence(d);
    } else if (window.__curtain3D?.isActive()) {
      startSequence(0);
    }
  });

  reduceMotionQuery.addEventListener('change', () => {
    if (root.dataset.status !== 'ready') return;
    if (reduceMotionQuery.matches) applyReducedMotionState();
    else if (window.__curtain3D?.isActive()) startSequence(0);
  });

  if (root.dataset.status === 'ready' && window.__curtain3D?.isActive()) {
    startSequence(0);
  }
})();
