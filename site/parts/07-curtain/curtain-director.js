(function () {
  'use strict';

  const root = document.getElementById('curtain-call');
  const view3d = document.getElementById('curtain-view');
  const videoEl = document.getElementById('curtain-video');
  const wipeEl = document.getElementById('curtain-body-wipe');
  const aerialEl = document.getElementById('curtain-aerial');
  const skyEl = document.getElementById('curtain-sky');
  const skyImg = skyEl ? skyEl.querySelector('img') : null;
  const finaleCanvas = document.getElementById('curtain-finale-gl');
  const cloudCanvas = document.getElementById('curtain-clouds');
  const headingEl = root ? root.querySelector('.curtain-heading') : null;
  if (!root || !view3d || !wipeEl || !aerialEl || !skyEl || !cloudCanvas) return;

  const ctx = cloudCanvas.getContext('2d');
  const finaleGL = (finaleCanvas && typeof window.createFinaleCloudStage === 'function')
    ? window.createFinaleCloudStage(finaleCanvas)
    : null;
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

  /* ---------- 3D 连续两段运镜轨道（C1 速度连续，匀滑加速无末段暴冲） ---------- */
  // 第一段（0 .. 2350ms）：从更开阔的远景初始机位 (0, 1.44, 10.80, fov 22.8) 沿雄安智慧大道从容缓慢前推 5.24m，
  //                        由道路全景渐次聚焦至挡风玻璃内五位同学清晰笑脸，末尾顺势向右起弧
  // 第二段（2350 .. 3800ms）：按严格 C1 一阶导数连续接管，匀称加速绕向右前翼子板并以平稳高速贴近右侧车门掠过，
  //                          终点精准咬合视频首帧深海湾蓝漆面 (1.40, 0.62, -0.30) 并保持匀速滑入视频
  const PUSH_END_MS = 2350;
  const SKIM_END_MS = 3800;
  const SKIM_S0 = 0.24;
  const C1_SCALE = (SKIM_END_MS - PUSH_END_MS) / (PUSH_END_MS * SKIM_S0);

  const PUSH_CURVE = {
    px: [0.00, 0.00, 0.02, 0.44],
    py: [1.44, 1.34, 1.22, 1.16],
    pz: [10.80, 8.70, 6.52, 5.56],
    lx: [0.00, 0.00, 0.01, 0.05],
    ly: [0.66, 0.76, 0.85, 0.86],
    lz: [0.00, 0.00, 0.02, 0.08],
    fov: [22.8, 22.3, 21.8, 21.6],
  };

  // 终末对位贴近车门纯净海湾蓝漆面（py=0.62 避开门把手正中，与新视频开头满屏漆面+左侧门缝 1:1 咬合）
  const SKIM_END_CTRL = {
    px: [2.48, 1.40],
    py: [0.71, 0.62],
    pz: [1.06, -0.30],
    lx: [0.05, 0.00],
    ly: [0.67, 0.62],
    lz: [0.24, -0.30],
    fov: [24.8, 24.0],
  };

  // 由推进段末端切线自动求取绕行段 P1，确保衔接处位置、方向、速率 100% 连续无顿挫
  const SKIM_CURVE = Object.fromEntries(
    Object.keys(PUSH_CURVE).map((k) => {
      const a = PUSH_CURVE[k];
      const b0 = a[3];
      const b1 = b0 + (a[3] - a[2]) * C1_SCALE;
      const [b2, b3] = SKIM_END_CTRL[k];
      return [k, [b0, b1, b2, b3]];
    })
  );

  function samplePushCamera(progress) {
    const p = clamp01(progress);
    return {
      px: cubicBezier(PUSH_CURVE.px[0], PUSH_CURVE.px[1], PUSH_CURVE.px[2], PUSH_CURVE.px[3], p),
      py: cubicBezier(PUSH_CURVE.py[0], PUSH_CURVE.py[1], PUSH_CURVE.py[2], PUSH_CURVE.py[3], p),
      pz: cubicBezier(PUSH_CURVE.pz[0], PUSH_CURVE.pz[1], PUSH_CURVE.pz[2], PUSH_CURVE.pz[3], p),
      lx: cubicBezier(PUSH_CURVE.lx[0], PUSH_CURVE.lx[1], PUSH_CURVE.lx[2], PUSH_CURVE.lx[3], p),
      ly: cubicBezier(PUSH_CURVE.ly[0], PUSH_CURVE.ly[1], PUSH_CURVE.ly[2], PUSH_CURVE.ly[3], p),
      lz: cubicBezier(PUSH_CURVE.lz[0], PUSH_CURVE.lz[1], PUSH_CURVE.lz[2], PUSH_CURVE.lz[3], p),
      fov: cubicBezier(PUSH_CURVE.fov[0], PUSH_CURVE.fov[1], PUSH_CURVE.fov[2], PUSH_CURVE.fov[3], p),
    };
  }

  function sampleSideSkimCamera(progress) {
    // 末端斜率非零（s'(1) = 1.74，不减速刹车）：从推进余势顺滑加速绕过车头、高速掠过车门
    const p = Math.max(0, progress);
    const s = p <= 1
      ? (SKIM_S0 * p + (1 - SKIM_S0) * p * p)
      : (1 + (2 - SKIM_S0) * (p - 1)); // 融接的最后 100ms 沿同速度继续向车尾微滑，绝不死停
    const ct = Math.min(1, s);
    const extra = Math.max(0, s - 1);
    return {
      px: cubicBezier(SKIM_CURVE.px[0], SKIM_CURVE.px[1], SKIM_CURVE.px[2], SKIM_CURVE.px[3], ct),
      py: cubicBezier(SKIM_CURVE.py[0], SKIM_CURVE.py[1], SKIM_CURVE.py[2], SKIM_CURVE.py[3], ct),
      pz: cubicBezier(SKIM_CURVE.pz[0], SKIM_CURVE.pz[1], SKIM_CURVE.pz[2], SKIM_CURVE.pz[3], ct) - extra * 0.45,
      lx: cubicBezier(SKIM_CURVE.lx[0], SKIM_CURVE.lx[1], SKIM_CURVE.lx[2], SKIM_CURVE.lx[3], ct),
      ly: cubicBezier(SKIM_CURVE.ly[0], SKIM_CURVE.ly[1], SKIM_CURVE.ly[2], SKIM_CURVE.ly[3], ct),
      lz: cubicBezier(SKIM_CURVE.lz[0], SKIM_CURVE.lz[1], SKIM_CURVE.lz[2], SKIM_CURVE.lz[3], ct) - extra * 0.45,
      fov: cubicBezier(SKIM_CURVE.fov[0], SKIM_CURVE.fov[1], SKIM_CURVE.fov[2], SKIM_CURVE.fov[3], ct),
    };
  }

  /* ---------- 视频可用性监听与开场 Blob 预载复用（彻底消除首次打开等待） ---------- */
  let videoAvailable = false;
  let videoBoundSrc = '';
  let videoFallbackRequested = false;

  function markVideoReady() {
    if (!videoEl) return;
    if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
      if (!videoAvailable) {
        videoAvailable = true;
        window.dispatchEvent(new CustomEvent('curtain:video-ready'));
      }
    }
  }

  function applyVideoSrc(url) {
    if (!videoEl || !url || videoBoundSrc === url) return;
    videoBoundSrc = url;
    videoEl.src = url;
    try { videoEl.load(); } catch {}
    markVideoReady();
  }

  window.__curtainVideoReady = () => {
    markVideoReady();
    return videoAvailable;
  };
  window.__bindCurtainVideoBlob = (blobUrl) => {
    if (blobUrl) applyVideoSrc(blobUrl);
  };

  if (videoEl) {
    const rawSrc = videoEl.getAttribute('src') || videoEl.dataset.src || 'assets/video/curtain-flight.mp4';
    videoEl.addEventListener('loadeddata', markVideoReady);
    videoEl.addEventListener('canplay', markVideoReady);
    videoEl.addEventListener('canplaythrough', markVideoReady);
    videoEl.addEventListener('error', () => {
      // 若 blob URL 异常，安全回退一次到原始路径
      if (!videoFallbackRequested && videoBoundSrc && videoBoundSrc !== rawSrc) {
        videoFallbackRequested = true;
        applyVideoSrc(rawSrc);
        return;
      }
      videoAvailable = false;
    });

    // 优先复用外层首屏预加载完成的完整内存 Blob URL（0 重复下载、0 缓冲等待）
    let topWin = null;
    try {
      if (window.top && window.top !== window && window.top.location.origin === window.location.origin) {
        topWin = window.top;
      }
    } catch {}

    if (topWin && topWin.__curtainVideoBlobUrl) {
      applyVideoSrc(topWin.__curtainVideoBlobUrl);
    } else if (topWin && topWin.__curtainVideoPromise && typeof topWin.__curtainVideoPromise.then === 'function') {
      topWin.__curtainVideoPromise.then((blobUrl) => {
        applyVideoSrc(blobUrl || rawSrc);
      }).catch(() => {
        applyVideoSrc(rawSrc);
      });
    } else if (location.protocol !== 'file:' && typeof fetch === 'function') {
      // 独立打开 curtain-call.html 时同样将视频预载入内存 Blob，确保首次播放顺滑无等待
      fetch(rawSrc).then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.blob();
      }).then((blob) => {
        applyVideoSrc(URL.createObjectURL(blob));
      }).catch(() => {
        applyVideoSrc(rawSrc);
      });
    } else {
      applyVideoSrc(rawSrc);
    }
    markVideoReady();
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

  /* ---------- 高空晨光微尘粒子（克制通透，赋予云端尾声轻盈空气纵深） ---------- */
  const airMotes = Array.from({ length: 28 }, (_, i) => {
    // 确定性伪随机分布，避免每次闪烁杂乱，偏重右侧暖阳逆光带
    const s1 = Math.sin(i * 12.9898 + 1.7) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 3.1) * 43758.5453;
    const s3 = Math.sin(i * 39.425 + 5.3) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    return {
      x: 0.08 + r1 * 0.88,
      y: 0.12 + r2 * 0.76,
      vx: 0.0045 + r3 * 0.0075,
      vy: -(0.0032 + r1 * 0.0048),
      size: 1.4 + r3 * 2.5,
      phase: r2 * Math.PI * 2,
      freq: 0.55 + r1 * 0.75,
      alpha: 0.22 + r3 * 0.36,
      warm: r1 > 0.28,
    };
  });

  function createMoteSprite(warm) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    if (warm) {
      grad.addColorStop(0, 'rgba(255, 250, 232, 0.96)');
      grad.addColorStop(0.35, 'rgba(255, 238, 194, 0.52)');
      grad.addColorStop(1, 'rgba(255, 238, 194, 0)');
    } else {
      grad.addColorStop(0, 'rgba(252, 255, 255, 0.92)');
      grad.addColorStop(0.38, 'rgba(218, 240, 248, 0.45)');
      grad.addColorStop(1, 'rgba(218, 240, 248, 0)');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  const moteWarm = createMoteSprite(true);
  const moteCool = createMoteSprite(false);

  let W = 0;
  let H = 0;
  let DPR = 1;

  function resizeCloudCanvas() {
    W = Math.max(1, root.clientWidth || window.innerWidth);
    H = Math.max(1, root.clientHeight || window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    cloudCanvas.width = Math.round(W * DPR);
    cloudCanvas.height = Math.round(H * DPR);
    if (finaleGL) finaleGL.resize(W, H, DPR);
  }
  new ResizeObserver(resizeCloudCanvas).observe(root);
  resizeCloudCanvas();

  /* ---------- 柔和 2.5D 鼠标微视差追踪 ---------- */
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;

  window.addEventListener('pointermove', (ev) => {
    if (!W || !H) return;
    pointerTargetX = clamp01(ev.clientX / W) * 2 - 1;
    pointerTargetY = clamp01(ev.clientY / H) * 2 - 1;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    pointerTargetX = 0;
    pointerTargetY = 0;
  }, { passive: true });

  /* ---------- 运镜状态机 ---------- */
  // 时间节点（相对于大幕撕开瞬间开启推镜的毫秒数 t）：
  // 0 .. 2350ms     : 转场刚撕开即从远景 (10.80m) 沿雄安大道从容缓慢推镜至五人近景，末尾顺势起弧
  // 2350 .. 3800ms  : C1 速度连续匀称加速绕向右前翼子板，平稳高速掠过车门抵达视频对位点
  // 3640ms          : 启动 220ms 柔和融接 + 动态拉平视频前 0.56s 起步速度，消除 3D->视频速度跳变
  // 视频 6.25s 起   : 冲出云海后平滑降低 playbackRate（1.0 -> 0.18）温柔减速滑翔
  // 视频 6.95s 起   : WebGL 永动云海锁定清晰帧并开启 1.85s 超长交叉融接（视频结束前画面已 100% 无痕交棒）
  const WIPE_START_MS = 3540;
  const WIPE_SWAP_MS = 3640;
  const WIPE_END_MS = 3920;
  const VIDEO_FADE_MS = 220;
  // 尾声提前 0.95s 开始让 WebGL 同帧热身淡入（0 错位），至结束前 0.36s（画面已 100% 由 WebGL 覆盖）
  // 锁帧并启动纯 GPU 60fps 光学前飞惯性阻尼滑翔；全程不降低视频 playbackRate，彻底杜绝 24fps 降速掉帧卡顿
  const FINALE_WARMUP_BEFORE_END_SEC = 0.95;
  const FINALE_LOCK_BEFORE_END_SEC = 0.36;
  // 转场大幕在 81%..99% 急速撕开，在最后 360ms（狭缝阶段已结束、大幕拉开大半）提前启动缓慢推镜，消除静态停顿
  const ENTRANCE_LEAD_MS = 360;

  /* ---------- 视频动态速率曲线：仅片头 0..0.56s 提速拉平慢起步，中后段恒定 1.0x 原生满帧绝不卡顿 ---------- */
  function computeVideoPlaybackRate(cur) {
    if (cur < 0.56) {
      return lerp(2.75, 1.0, smoothstep(0.06, 0.56, cur));
    }
    return 1.0;
  }

  let rafId = 0;
  let running = false;
  let seqStartMs = 0;
  let holdStartMs = 0;
  let swapped = false;
  let paused3D = false;
  let usingVideo = false;
  let finaleShown = false;
  let finaleWarmupStartMs = null;
  let finaleCoastStartMs = null;
  let finaleTextureLocked = false;

  function applyReducedMotionState() {
    stopSequence(false);
    if (window.__curtain3D) window.__curtain3D.setPaused(true);
    view3d.style.opacity = '0';
    if (videoEl) {
      videoEl.pause();
      videoEl.style.opacity = '0';
      videoEl.style.transform = '';
    }
    if (finaleCanvas) finaleCanvas.style.opacity = '0';
    if (finaleGL) finaleGL.reset();
    if (headingEl) {
      headingEl.style.setProperty('--px', '0px');
      headingEl.style.setProperty('--py', '0px');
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
    finaleWarmupStartMs = null;
    finaleCoastStartMs = null;
    finaleTextureLocked = false;
    pointerX = 0;
    pointerY = 0;
    root.classList.remove('is-finale');
    view3d.style.opacity = '1';
    view3d.style.visibility = '';
    wipeEl.style.opacity = '0';
    wipeEl.style.transform = 'translate3d(0, 0, 0)';
    if (videoEl) {
      videoEl.pause();
      videoEl.playbackRate = 1;
      try { videoEl.currentTime = 0; } catch {}
      videoEl.style.opacity = '0';
      videoEl.style.transform = '';
    }
    if (finaleCanvas) finaleCanvas.style.opacity = '0';
    if (finaleGL) finaleGL.reset();
    if (headingEl) {
      headingEl.style.setProperty('--px', '0px');
      headingEl.style.setProperty('--py', '0px');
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
    const rawDur = Math.max(0, entranceDurationMs || 0);
    holdStartMs = rawDur > ENTRANCE_LEAD_MS + 100 ? rawDur - ENTRANCE_LEAD_MS : 0;
    running = true;
    rafId = requestAnimationFrame(tick);
  }

  function triggerSwapToVideoOrFallback() {
    if (swapped) return;
    swapped = true;

    markVideoReady();
    if (window.SFX) SFX.play('takeoff');
    if (videoEl && (videoAvailable || videoEl.readyState >= 2)) {
      videoAvailable = true;
      usingVideo = true;
      // 立即设置片头拉平速率（无需依赖 HTTP Range seek，任何服务器下首帧即保持流畅掠门速度）
      videoEl.playbackRate = 2.75;
      try { videoEl.currentTime = 0; } catch {}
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

    // 轻柔的车身同色金属漆流光衔接层：提前判定 videoAvailable，保证进出峰值为连续对称 0 -> 0.48 -> 0 零跳变
    const peak = (usingVideo || videoAvailable) ? 0.48 : 0.96;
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

  /* ---------- 视频尾声高空晨光微尘 + 极柔和近景雾纱（仅在云海永动期轻盈绘制） ---------- */
  function drawFinaleAtmosphere(flowSec, px, py) {
    if (!ctx || !W || !H) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const fadeIn = smoothstep(0.25, 2.0, flowSec);
    if (fadeIn <= 0.002) return;

    // 若设备无 WebGL 降级，补上一层柔和的近景流云丝带
    if (!finaleGL) {
      for (let i = 0; i < ambientWisps.length; i++) {
        const w = ambientWisps[i];
        const xNorm = ((w.x + flowSec * w.speed) % 1.45) - 0.22;
        const cx = xNorm * W + px * 16;
        const cy = w.y * H + Math.sin(flowSec * 0.35 + i * 1.7) * H * 0.008 + py * 8;
        const rw = w.w * W;
        const rh = w.h * H;
        ctx.globalAlpha = clamp01(w.alpha * fadeIn * 0.85);
        ctx.drawImage(w.warm ? puffWarm : puffCool, cx - rw * 0.5, cy - rh * 0.5, rw, rh);
      }
    }

    // 极细高空逆光金白浮尘（慢速斜升，营造万米晴空空气通透感）
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < airMotes.length; i++) {
      const m = airMotes[i];
      const nx = ((m.x + flowSec * m.vx) % 1.08 + 1.08) % 1.08 - 0.04;
      const ny = ((m.y + flowSec * m.vy) % 0.96 + 0.96) % 0.96;
      const swayX = Math.sin(flowSec * 0.45 + m.phase) * 0.008;
      const x = (nx + swayX) * W - px * (10 + m.size * 3.5);
      const y = ny * H - py * (6 + m.size * 2.0);
      const twinkle = 0.52 + 0.48 * Math.sin(flowSec * m.freq + m.phase);
      // 避让位于金色云海正中央的标题核心区（y ≈ 0.57），防止光点遮字
      const dxTitle = (nx - 0.5) * 1.75;
      const dyTitle = (ny - 0.57) * 2.5;
      const titleClear = smoothstep(0.18, 0.52, Math.hypot(dxTitle, dyTitle));
      // 围绕正中旭日 (0.50, 0.285) 逆光更晶莹通透
      const sunDist = Math.hypot((nx - 0.50) * 1.4, ny - 0.285);
      const sunBoost = lerp(1.18, 0.55, smoothstep(0.08, 0.85, sunDist));
      const a = clamp01(m.alpha * twinkle * fadeIn * titleClear * sunBoost);
      if (a < 0.01) continue;
      const r = m.size * (0.9 + 0.2 * twinkle) * 2.2;
      ctx.globalAlpha = a;
      ctx.drawImage(m.warm ? moteWarm : moteCool, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function updateHeadingParallax(flowSec, px, py) {
    if (!headingEl) return;
    const weight = smoothstep(0.2, 2.0, flowSec);
    // 温柔云端微浮 + 反向细微鼠标景深视差
    const autoX = Math.sin(flowSec * 0.24) * 3.2;
    const autoY = Math.cos(flowSec * 0.31) * 2.6;
    const shiftX = (autoX - px * 9.5) * weight;
    const shiftY = (autoY - py * 6.0) * weight;
    headingEl.style.setProperty('--px', shiftX.toFixed(2) + 'px');
    headingEl.style.setProperty('--py', shiftY.toFixed(2) + 'px');
  }

  window.__curtainPaused = false;
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'deck:pause') {
      window.__curtainPaused = true;
      try { videoEl.pause(); } catch (err) {}
    } else if (d.type === 'deck:resume') {
      window.__curtainPaused = false;
      try { if (usingVideo && videoEl.src) videoEl.play(); } catch (err) {}
    }
  });

  function tick(now) {
    if (!running) return;
    if (window.__curtainPaused) { rafId = requestAnimationFrame(tick); return; }
    if (document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    // 丝滑阻尼追踪鼠标视差
    pointerX += (pointerTargetX - pointerX) * 0.055;
    pointerY += (pointerTargetY - pointerY) * 0.055;

    const t = (now - seqStartMs) - holdStartMs;

    /* 1. 前半段 3D 实时运镜：转场拉开即正前方缓慢推镜 -> C1 连续匀滑绕行贴门匀速滑入视频 */
    if (!paused3D && t >= 0 && t <= SKIM_END_MS + 240 && window.__curtain3D) {
      if (t <= PUSH_END_MS) {
        window.__curtain3D.setFlight(samplePushCamera(t / PUSH_END_MS));
      } else {
        const skimP = (t - PUSH_END_MS) / (SKIM_END_MS - PUSH_END_MS);
        window.__curtain3D.setFlight(sampleSideSkimCamera(skimP));
      }
    }

    /* 2. 车身同色光泽衔接与切换触发 */
    if (!swapped && t >= WIPE_SWAP_MS) {
      triggerSwapToVideoOrFallback();
    }
    updateBodyWipe(t);

    /* 3. 后半段：真实视频平滑融接 -> 穿云抵达云海 -> WebGL 实时云海流场永动接管（绝不定格死板） */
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
        const validDur = Number.isFinite(dur) && dur > 1.8;

        // 仅在片头 0..0.56s 拉平起步速度，之后严格恒定 1.0x 满帧解码，杜绝任何低速掉帧卡顿
        if (!videoEl.ended && !videoEl.paused) {
          const targetRate = computeVideoPlaybackRate(cur);
          if (Math.abs(videoEl.playbackRate - targetRate) > 0.015) {
            try { videoEl.playbackRate = targetRate; } catch {}
          }
        }

        // 跃出云海直面正中金色朝阳尾声（距结束 1.62s 即约 6.31s，或已播完）优雅浮现“感谢聆听”
        if (!finaleShown && (videoEl.ended || (validDur && cur >= dur - 1.62))) {
          finaleShown = true;
          root.classList.add('is-finale');
          if (window.SFX) SFX.play('finaleChord');
        }

        // 两阶段纯 GPU 60fps 无缝交棒（彻底消除 24fps 降速卡顿与锁帧急停）：
        // 阶段 A（距结束 0.95s .. 0.36s）：视频 1.0x 满帧播放，WebGL 逐帧同步原画面并平滑淡入至 opacity=1（0 重影）
        // 阶段 B（距结束 0.36s 起）：WebGL 锁帧并暂停底层视频释放解码器，立即以 60fps 光学前飞阻尼 + 2.75x->1.0x
        //                           指数缓降云海流场丝滑承接飞行余速，柔缓滑入永恒巡航
        const inWarmup = finaleTextureLocked || videoEl.ended || (validDur && cur >= dur - FINALE_WARMUP_BEFORE_END_SEC);
        if (inWarmup) {
          if (finaleWarmupStartMs === null) finaleWarmupStartMs = now;
          const warmSec = Math.max(0, (now - finaleWarmupStartMs) / 1000);
          const shouldLock = videoEl.ended || (validDur && cur >= dur - FINALE_LOCK_BEFORE_END_SEC);

          if (finaleGL && finaleCanvas) {
            if (!finaleTextureLocked) {
              if (videoEl.readyState >= 2) {
                finaleGL.captureSource(videoEl);
              } else if (!finaleGL.isReady() && skyImg && skyImg.complete) {
                finaleGL.captureSource(skyImg);
              }
              if (shouldLock && finaleGL.isReady()) {
                finaleTextureLocked = true;
                finaleCoastStartMs = now;
                // WebGL 已 100% 覆盖屏幕，平稳暂停底层视频释放解码开销
                finaleCanvas.style.opacity = '1';
                videoEl.pause();
              }
            }
            if (finaleGL.isReady()) {
              const glOpacity = finaleTextureLocked ? 1 : smoothstep(0, 0.50, warmSec);
              const coastSec = finaleCoastStartMs === null ? 0 : Math.max(0, (now - finaleCoastStartMs) / 1000);
              const auraAct = smoothstep(0, 1.8, warmSec);
              finaleCanvas.style.opacity = glOpacity.toFixed(4);
              finaleGL.render(coastSec, auraAct, pointerX, pointerY);
            }
          } else if (shouldLock) {
            if (finaleCoastStartMs === null) finaleCoastStartMs = now;
            const coastSec = Math.max(0, (now - finaleCoastStartMs) / 1000);
            const breath = 1.03 + 0.012 * Math.sin(coastSec * 0.25);
            const dx = (Math.sin(coastSec * 0.21) * 0.55 - pointerX * 0.7).toFixed(3);
            const dy = (Math.cos(coastSec * 0.18) * 0.40 - pointerY * 0.45).toFixed(3);
            videoEl.style.transform = `translate3d(${dx}%, ${dy}%, 0) scale(${breath.toFixed(4)})`;
          }

          drawFinaleAtmosphere(warmSec, pointerX, pointerY);
          updateHeadingParallax(warmSec, pointerX, pointerY);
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
          skyEl.style.transform = `translate3d(${(-pointerX * 0.6).toFixed(3)}%, ${(sY - pointerY * 0.4).toFixed(3)}%, 0) scale(${sScale.toFixed(4)})`;
          if (idleSec > 0) updateHeadingParallax(idleSec, pointerX, pointerY);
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

  function isParentBooting() {
    try {
      const loader = window.top && window.top !== window && window.top.document.getElementById('bootLoader');
      return Boolean(loader && !loader.classList.contains('is-done'));
    } catch {
      return false;
    }
  }

  window.addEventListener('curtain:entrance', (ev) => {
    window.__curtainPaused = false;
    const dur = ev.detail?.duration || 1850;
    if (root.dataset.status === 'ready') startSequence(dur);
    else pendingEntranceMs = dur;
  });

  window.addEventListener('curtain:active', () => {
    window.__curtainPaused = false;
    // 若直达 #p18 时外层首屏加载遮罩尚未淡出，等 boot:done 再从头起播，避免遮罩后空跑
    if (isParentBooting()) return;
    // 若已由 curtain:entrance 启动了本轮运镜（例如转场结束移除 is-curtain-incoming 再次触发 MutationObserver），绝不重置打断
    if (running) return;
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
    } else if (window.__curtain3D?.isActive() && !isParentBooting()) {
      startSequence(0);
    }
  });

  try {
    if (window.top && window.top !== window && window.top.location.origin === window.location.origin) {
      window.top.addEventListener('boot:done', () => {
        if (root.dataset.status === 'ready' && window.__curtain3D?.isActive() && !running) {
          window.__curtainPaused = false;
          startSequence(0);
        }
      });
    }
  } catch {}

  reduceMotionQuery.addEventListener('change', () => {
    if (root.dataset.status !== 'ready') return;
    if (reduceMotionQuery.matches) applyReducedMotionState();
    else if (window.__curtain3D?.isActive()) startSequence(0);
  });

  if (root.dataset.status === 'ready' && window.__curtain3D?.isActive() && !isParentBooting()) {
    startSequence(0);
  }
})();
