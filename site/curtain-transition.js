(function () {
  'use strict';

  const DURATION = 1850;
  const FADE_DURATION = 280;

  // 溶解波前椭圆参数（与 CSS mask-image: ellipse 112% 88% at 50% 44% 严格对齐）
  const WAVE_CX = 0.5;
  const WAVE_CY = 0.44;
  const WAVE_RX = 1.12;
  const WAVE_RY = 0.88;
  const WAVE_START_MS = 160;
  const WAVE_END_MS = 1040;
  const WAVE_MAX_R = 0.88;

  /* ---------- 确定性伪随机 ---------- */
  function createRng(seed) {
    let a = seed >>> 0;
    return function rand() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- 数学与缓动 ---------- */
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
  function easeOutCubic(t) {
    t = clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  }
  function easeInOutCubic(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeInOutSine(t) {
    t = clamp01(t);
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }
  function easeInQuad(t) {
    t = clamp01(t);
    return t * t;
  }

  /* ---------- 椭圆波前半径与时刻映射 ---------- */
  function ellipseNormRadius(x, y, width, height) {
    const dx = (x - width * WAVE_CX) / (width * WAVE_RX);
    const dy = (y - height * WAVE_CY) / (height * WAVE_RY);
    return Math.hypot(dx, dy);
  }

  function waveRadiusAt(elapsed) {
    if (elapsed <= WAVE_START_MS) return 0;
    const p = clamp01((elapsed - WAVE_START_MS) / (WAVE_END_MS - WAVE_START_MS));
    // 先轻柔启程，中段流畅铺展，末段迅速扫清四角
    return WAVE_MAX_R * easeInOutSine(p);
  }

  function waveTimeForRadius(rNorm) {
    const frac = clamp01(rNorm / WAVE_MAX_R);
    // 反解 easeInOutSine: p = acos(1 - 2*frac) / PI
    const p = Math.acos(1 - 2 * frac) / Math.PI;
    return WAVE_START_MS + p * (WAVE_END_MS - WAVE_START_MS);
  }

  /* ---------- 克隆 P17 快照层（整体承载，通过波前遮罩无缝转化为星尘） ---------- */
  function copyContour(surface, contour) {
    if (!contour || !contour.width || !contour.height) return null;
    const area = surface.getBoundingClientRect();
    const source = contour.getBoundingClientRect();
    if (!source.width || !source.height) return null;
    const scaleX = contour.width / source.width;
    const scaleY = contour.height / source.height;
    const copy = document.createElement('canvas');
    copy.className = 'curtain-snapshot-contour';
    copy.width = Math.max(1, Math.round(surface.clientWidth));
    copy.height = Math.max(1, Math.round(surface.clientHeight));
    const context = copy.getContext('2d');
    if (!context) return null;
    context.globalAlpha = Number(getComputedStyle(contour).opacity) || 1;
    context.drawImage(
      contour,
      (area.left - source.left) * scaleX,
      (area.top - source.top) * scaleY,
      area.width * scaleX,
      area.height * scaleY,
      0,
      0,
      copy.width,
      copy.height
    );
    return copy;
  }

  function buildSnapshot(slide, surface, contour, bgColor) {
    const snapshot = document.createElement('div');
    snapshot.className = 'curtain-snapshot';
    snapshot.style.background = bgColor;
    const texture = copyContour(surface, contour);
    if (texture) snapshot.append(texture);
    const copy = slide.cloneNode(true);
    copy.removeAttribute('id');
    const layout = document.createElement('div');
    layout.className = 'curtain-snapshot-layout';
    layout.append(copy);
    snapshot.append(layout);
    return snapshot;
  }

  /* ---------- 离屏高对比星辰 Sprite（适配浅奶油底与浅青道路，晶莹不发灰） ---------- */
  function makeStarSprite(size, core, mid, rim, withCross) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const half = size / 2;

    const g = ctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, core);
    g.addColorStop(0.22, mid);
    g.addColorStop(0.52, rim);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // 精致微弱十字星芒（仅用于少量亮星）
    if (withCross) {
      ctx.save();
      ctx.translate(half, half);
      const drawRay = (len, thick) => {
        const rg = ctx.createLinearGradient(-len, 0, len, 0);
        rg.addColorStop(0, 'rgba(255,255,255,0)');
        rg.addColorStop(0.5, core);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-len, -thick / 2, len * 2, thick);
      };
      drawRay(half * 0.92, Math.max(1.2, size * 0.032));
      ctx.rotate(Math.PI / 2);
      drawRay(half * 0.92, Math.max(1.2, size * 0.032));
      ctx.restore();
    }
    return c;
  }

  function createSprites() {
    return {
      // 金黄星尘 #FFD166（更高饱和与晶莹度，浅底清晰耀眼）
      gold: makeStarSprite(44, 'rgba(255,254,244,1)', 'rgba(255,209,102,0.98)', 'rgba(218,148,28,0.38)', false),
      // 青蓝星尘 #7EDCEC（更高饱和与通透度）
      cyan: makeStarSprite(44, 'rgba(246,254,255,1)', 'rgba(126,220,236,0.98)', 'rgba(28,152,184,0.36)', false),
      // 暖白微光
      warm: makeStarSprite(40, 'rgba(255,254,248,1)', 'rgba(255,238,196,0.94)', 'rgba(214,168,92,0.28)', false),
      // 十字星芒亮星（点缀波前与星河）
      goldStar: makeStarSprite(72, 'rgba(255,254,244,1)', 'rgba(255,209,102,0.92)', 'rgba(214,144,26,0.26)', true),
      cyanStar: makeStarSprite(72, 'rgba(244,254,255,1)', 'rgba(126,220,236,0.90)', 'rgba(26,148,180,0.26)', true),
    };
  }

  /* ---------- 采样 P17 等高线、版面边缘与全屏转化点 ---------- */
  function sampleContourPoints(contour, width, height, rand, targetCount) {
    const pts = [];
    if (contour && contour.width > 0 && contour.height > 0) {
      try {
        const sw = 220;
        const sh = Math.max(80, Math.round(sw * (height / Math.max(1, width))));
        const tmp = document.createElement('canvas');
        tmp.width = sw;
        tmp.height = sh;
        const tctx = tmp.getContext('2d', { willReadFrequently: true });
        if (tctx) {
          tctx.drawImage(contour, 0, 0, sw, sh);
          const data = tctx.getImageData(0, 0, sw, sh).data;
          const candidates = [];
          for (let y = 1; y < sh - 1; y++) {
            for (let x = 1; x < sw - 1; x++) {
              if (data[(y * sw + x) * 4 + 3] > 12) {
                candidates.push([((x + rand()) / sw) * width, ((y + rand()) / sh) * height]);
              }
            }
          }
          if (candidates.length > 0) {
            const step = Math.max(1, candidates.length / targetCount);
            for (let i = 0; i < targetCount; i++) {
              const idx = Math.min(candidates.length - 1, Math.floor((i + rand() * 0.85) * step));
              pts.push(candidates[idx]);
            }
            return pts;
          }
        }
      } catch {
        // 降级
      }
    }
    for (let i = 0; i < targetCount; i++) {
      pts.push([rand() * width, rand() * height]);
    }
    return pts;
  }

  function sampleLayoutPoints(slide, surfaceRect, rand, targetCount) {
    const rects = [];
    const nodes = slide.querySelectorAll('.s-head h2, .s-head .dek, .ig-card, .s-foot');
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      if (r.width > 12 && r.height > 12) {
        rects.push({
          x: r.left - surfaceRect.left,
          y: r.top - surfaceRect.top,
          w: r.width,
          h: r.height,
        });
      }
    }
    const pts = [];
    if (!rects.length) return pts;
    for (let i = 0; i < targetCount; i++) {
      const r = rects[i % rects.length];
      // 70% 沿边框，30% 在卡片内部，让卡片内容真正有“化作星尘”的感觉
      if (rand() < 0.7) {
        const side = Math.floor(rand() * 4);
        const t = rand();
        const j = (rand() - 0.5) * 16;
        if (side === 0) pts.push([r.x + r.w * t, r.y + j]);
        else if (side === 1) pts.push([r.x + r.w * t, r.y + r.h + j]);
        else if (side === 2) pts.push([r.x + j, r.y + r.h * t]);
        else pts.push([r.x + r.w + j, r.y + r.h * t]);
      } else {
        pts.push([r.x + r.w * rand(), r.y + r.h * rand()]);
      }
    }
    return pts;
  }

  /* ---------- 粒子数量自适应（桌面 ~1100，小窗/低核自动缩减） ---------- */
  function computeParticleCount(width, height) {
    const areaRatio = clamp01((width * height) / (1920 * 1080));
    const cores = navigator.hardwareConcurrency || 8;
    const perfFactor = cores <= 4 ? 0.68 : (cores <= 6 ? 0.84 : 1);
    const base = Math.round(lerp(720, 1140, areaRatio) * perfFactor);
    return Math.max(500, Math.min(1200, base));
  }

  /* ---------- 构建三层星辰粒子系统 ---------- */
  function buildStarSystem(slide, surfaceRect, contour, width, height) {
    const rand = createRng(20260718);
    const total = computeParticleCount(width, height);
    const vx = width * WAVE_CX;
    const vy = height * WAVE_CY;
    const minDim = Math.min(width, height);
    const scale = clamp01(minDim / 900) * 0.45 + 0.55;

    // 比例：66% 波前转化星尘 + 24% 星河引路流束 + 10% 两侧晨光微尘
    const morphCount = Math.round(total * 0.66);
    const streamCount = Math.round(total * 0.24);
    const dustCount = total - morphCount - streamCount;

    const contourPts = sampleContourPoints(contour, width, height, rand, Math.round(morphCount * 0.46));
    const layoutPts = sampleLayoutPoints(slide, surfaceRect, rand, Math.round(morphCount * 0.42));
    const fieldPts = [];
    const restCount = morphCount - contourPts.length - layoutPts.length;
    for (let i = 0; i < restCount; i++) {
      fieldPts.push([rand() * width, rand() * height]);
    }
    const morphStarts = [...contourPts, ...layoutPts, ...fieldPts];

    const particles = [];

    // 1. 波前转化星尘：波前扫到哪，哪里的 P17 就剥离成带拖尾的星辰，随星流向道路两侧飞舞消散
    for (let i = 0; i < morphStarts.length; i++) {
      const [sx, sy] = morphStarts[i];
      const rNorm = ellipseNormRadius(sx, sy, width, height);
      // 精准对齐波前到达时刻（±45ms 微错峰）
      const wakeMs = Math.max(120, waveTimeForRadius(rNorm) + (rand() - 0.5) * 90);
      const lifeMs = 540 + rand() * 340;
      const endMs = Math.min(1760, wakeMs + lifeMs);

      const dx = sx - vx;
      const dy = sy - vy;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;
      const side = sx < vx ? -1 : 1;

      // 剥离后的优雅星流轨迹：先顺切线轻盈托起，再流向屏幕左右两侧下方（绝不挡住中央五张脸）
      const swirl = (rand() < 0.5 ? 1 : -1) * (0.28 + rand() * 0.35);
      const lift = height * (0.04 + rand() * 0.09);
      const cx = sx + (nx * 0.5 - ny * swirl) * minDim * (0.10 + rand() * 0.14);
      const cy = sy - lift + (ny * 0.4 + nx * swirl) * minDim * 0.06;

      // 落点向画面左右外侧飘展、轻微下沉，避开中央人脸区
      const ex = sx + side * width * (0.10 + rand() * 0.22) + nx * minDim * 0.08;
      const ey = sy + height * (0.04 + rand() * 0.16);

      const colorRoll = rand();
      const isStar = rand() < 0.14;
      let spriteKey;
      let trailColor;
      if (isStar) {
        spriteKey = colorRoll < 0.56 ? 'goldStar' : 'cyanStar';
        trailColor = colorRoll < 0.56 ? '245,190,66' : '72,202,226';
      } else if (colorRoll < 0.52) {
        spriteKey = 'gold';
        trailColor = '245,190,66';
      } else if (colorRoll < 0.88) {
        spriteKey = 'cyan';
        trailColor = '72,202,226';
      } else {
        spriteKey = 'warm';
        trailColor = '255,238,196';
      }

      particles.push({
        kind: 0, // 波前转化星尘
        sx, sy, cx, cy, ex, ey,
        wakeMs,
        endMs,
        spriteKey,
        trailColor,
        size: (isStar ? (11 + rand() * 10) : (3.4 + rand() * 5.2)) * scale,
        alphaBase: isStar ? (0.86 + rand() * 0.14) : (0.72 + rand() * 0.28),
        phase: rand() * Math.PI * 2,
        prevX: sx,
        prevY: sy,
        hasPrev: false,
      });
    }

    // 2. 星河引路流束：从远方道路消失点沿两条优美透视弧带涌向近处两侧，自然勾勒“路网铺展”，不画硬直线
    const aspect = width / Math.max(1, height);
    const roadHalfSpread = width * (aspect >= 1.55 ? 0.43 : 0.48);

    for (let i = 0; i < streamCount; i++) {
      const side = (i % 2 === 0) ? -1 : 1;
      const laneBand = rand();
      // 82% 分布在左右两条宽柔星河路带，18% 沿中轴远端轻微引流
      const isCenter = laneBand > 0.82;
      const wakeMs = 200 + rand() * 520;
      const endMs = Math.min(1620, wakeMs + 680 + rand() * 340);

      const startJitterX = (rand() - 0.5) * width * 0.025;
      const startJitterY = (rand() - 0.5) * height * 0.02;
      const sx = vx + startJitterX;
      const sy = vy + startJitterY;

      let ex, ey, cx, cy;
      if (isCenter) {
        // 中央远端星流：在车头下方附近即提前消散或分流到两侧，绝不挡脸
        const reach = 0.28 + rand() * 0.52;
        ex = vx + side * width * (0.04 + rand() * 0.10) * reach;
        ey = lerp(vy, height * 1.04, reach);
        cx = vx + (rand() - 0.5) * width * 0.02;
        cy = lerp(vy, ey, 0.48);
      } else {
        // 左右透视星河带：像柔光路沿从远方铺展到画面底角外侧
        const spreadFactor = 0.82 + rand() * 0.36;
        ex = vx + side * roadHalfSpread * spreadFactor;
        ey = height * (0.94 + rand() * 0.14);
        // 微微向外拱起的优雅弧度，比直线更像流动星河
        cx = lerp(sx, ex, 0.42) + side * width * (0.02 + rand() * 0.055);
        cy = lerp(sy, ey, 0.52) - height * (0.015 + rand() * 0.045);
      }

      const isGold = rand() < 0.56;
      const isStar = rand() < 0.16;
      const spriteKey = isStar ? (isGold ? 'goldStar' : 'cyanStar') : (isGold ? 'gold' : 'cyan');
      const trailColor = isGold ? '245,190,66' : '72,202,226';

      particles.push({
        kind: 1, // 星河引路流束
        sx, sy, cx, cy, ex, ey,
        wakeMs,
        endMs,
        spriteKey,
        trailColor,
        size: (isStar ? (10 + rand() * 8.5) : (3.2 + rand() * 4.8)) * scale,
        alphaBase: isStar ? 0.94 : (0.68 + rand() * 0.30),
        phase: rand() * Math.PI * 2,
        prevX: sx,
        prevY: sy,
        hasPrev: false,
      });
    }

    // 3. 两侧晨光微尘：在 1020–1800ms 于画面左右两侧轻缓飘落，烘托温暖尾声，完全避开中央人脸与标题
    for (let i = 0; i < dustCount; i++) {
      const side = (i % 2 === 0) ? -1 : 1;
      // 仅分布在左侧 0..27% 或右侧 73..100%，以及底部 78..98%
      const sx = side < 0
        ? width * (0.03 + rand() * 0.24)
        : width * (0.73 + rand() * 0.24);
      const sy = height * (0.28 + rand() * 0.58);
      const cx = sx + side * width * (0.02 + rand() * 0.05);
      const cy = sy + height * (0.04 + rand() * 0.06);
      const ex = sx + side * width * (0.04 + rand() * 0.09);
      const ey = sy + height * (0.10 + rand() * 0.16);

      const wakeMs = 960 + rand() * 340;
      const endMs = Math.min(1820, wakeMs + 420 + rand() * 240);
      const isGold = rand() < 0.62;

      particles.push({
        kind: 2, // 晨光微尘
        sx, sy, cx, cy, ex, ey,
        wakeMs,
        endMs,
        spriteKey: isGold ? 'gold' : 'cyan',
        trailColor: isGold ? '255,209,102' : '126,220,236',
        size: (2.0 + rand() * 3.2) * scale,
        alphaBase: 0.45 + rand() * 0.32,
        phase: rand() * Math.PI * 2,
        prevX: sx,
        prevY: sy,
        hasPrev: false,
      });
    }

    return { particles, vx, vy };
  }

  /* ---------- 绘制清澈的星光波前环带（衔接 P17 奶油暖色与 P18 日光青色，绝不压黑） ---------- */
  function drawWavefrontGlow(ctx, vx, vy, width, height, elapsed) {
    const rNorm = waveRadiusAt(elapsed);
    if (rNorm <= 0.005 || elapsed > WAVE_END_MS + 220) return;

    const fadeIn = smoothstep(WAVE_START_MS, WAVE_START_MS + 180, elapsed);
    const fadeOut = 1 - smoothstep(WAVE_END_MS - 180, WAVE_END_MS + 200, elapsed);
    const strength = fadeIn * fadeOut;
    if (strength <= 0.005) return;

    ctx.save();
    // 椭圆坐标系缩放，使径向渐变与 CSS mask 椭圆 100% 重合
    ctx.translate(vx, vy);
    const rx = width * WAVE_RX;
    const ry = height * WAVE_RY;
    ctx.scale(1, ry / rx);

    const centerR = rNorm * rx;
    const bandHalf = rx * 0.095;
    const innerR = Math.max(0, centerR - bandHalf);
    const outerR = centerR + bandHalf;

    // 1. 波前锋面柔和金青光带（在溶解边缘泛出晨曦微光）
    const grad = ctx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
    grad.addColorStop(0, 'rgba(126, 220, 236, 0)');
    grad.addColorStop(0.32, `rgba(126, 220, 236, ${(0.18 * strength).toFixed(4)})`);
    grad.addColorStop(0.55, `rgba(255, 226, 152, ${(0.28 * strength).toFixed(4)})`);
    grad.addColorStop(0.76, `rgba(255, 209, 102, ${(0.16 * strength).toFixed(4)})`);
    grad.addColorStop(1, 'rgba(255, 209, 102, 0)');

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 初始唤醒时远方中心一缕克制星辉（200–760ms）
    const coreStrength = smoothstep(140, 360, elapsed) * (1 - smoothstep(560, 860, elapsed));
    if (coreStrength > 0.01) {
      const coreR = rx * (0.10 + 0.08 * coreStrength);
      const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR);
      cg.addColorStop(0, `rgba(255, 250, 234, ${(0.42 * coreStrength).toFixed(4)})`);
      cg.addColorStop(0.45, `rgba(255, 209, 102, ${(0.22 * coreStrength).toFixed(4)})`);
      cg.addColorStop(1, 'rgba(126, 220, 236, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, coreR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* ---------- 主入口（严格保持与 app.js 契约） ---------- */
  window.prepareCurtainTransition = function (surface, from, to, contour, reduceMotion) {
    const frame = to.querySelector('iframe');
    let startEntrance;
    try {
      if (frame.contentDocument?.querySelector('#curtain-call')?.dataset.status !== 'ready') return null;
      startEntrance = frame.contentWindow.startCurtainEntrance;
    } catch {
      return null;
    }
    if (typeof startEntrance !== 'function') return null;

    const bgColor = getComputedStyle(document.body).backgroundColor || '#0D1728';

    const layer = document.createElement('div');
    layer.className = 'curtain-transition' + (reduceMotion ? ' curtain-transition--fade' : '');
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;

    const snapshot = buildSnapshot(from, surface, contour, bgColor);
    layer.append(snapshot);

    // 减动效模式：280ms 柔和淡出，不播放粒子
    if (reduceMotion) {
      layer.style.setProperty('--curtain-duration', FADE_DURATION + 'ms');
      return function start() {
        to.classList.add('is-curtain-incoming');
        surface.append(layer);
        return new Promise(resolve => {
          let done = false;
          const clean = () => {
            if (done) return;
            done = true;
            clearTimeout(timeout);
            layer.remove();
            to.classList.remove('is-curtain-incoming');
            resolve();
          };
          const timeout = setTimeout(clean, FADE_DURATION + 160);
          layer.addEventListener('animationend', event => {
            if (event.target === layer) clean();
          });
        });
      };
    }

    // 正常模式：星尘波前转化 + 星河引路无缝衔接
    const surfaceRect = surface.getBoundingClientRect();
    const width = Math.max(1, Math.round(surfaceRect.width || window.innerWidth));
    const height = Math.max(1, Math.round(surfaceRect.height || window.innerHeight));
    const rawDpr = window.devicePixelRatio || 1;
    const maxPixels = 2560 * 1600 * 1.4;
    const dpr = Math.min(rawDpr, 2, Math.sqrt(maxPixels / (width * height)));

    const canvas = document.createElement('canvas');
    canvas.className = 'curtain-starlight';
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    layer.append(canvas);

    const ctx = canvas.getContext('2d');
    const sprites = createSprites();
    const { particles, vx, vy } = buildStarSystem(from, surfaceRect, contour, width, height);

    return function start() {
      to.classList.add('is-curtain-incoming');
      surface.append(layer);
      startEntrance(DURATION);

      return new Promise(resolve => {
        let rafId = 0;
        let done = false;
        let startTime = 0;
        let maskEnabled = false;

        const clean = () => {
          if (done) return;
          done = true;
          if (rafId) cancelAnimationFrame(rafId);
          clearTimeout(timeout);
          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
          canvas.width = 0;
          canvas.height = 0;
          layer.remove();
          to.classList.remove('is-curtain-incoming');
          resolve();
        };

        const timeout = setTimeout(clean, DURATION + 240);

        const render = (now) => {
          if (done) return;
          if (!startTime) startTime = now;
          const elapsed = now - startTime;
          if (elapsed >= DURATION) {
            clean();
            return;
          }

          /* 1. 更新 P17 快照层的波前溶解遮罩（彻底避免全屏重影与子元素穿透！） */
          if (snapshot.isConnected) {
            if (elapsed <= WAVE_END_MS) {
              const rNorm = waveRadiusAt(elapsed);
              if (rNorm > 0.002) {
                if (!maskEnabled) {
                  snapshot.classList.add('is-dissolving');
                  maskEnabled = true;
                }
                const feather = 0.14;
                const innerPct = Math.max(0, (rNorm - feather * 0.55) * 100);
                const midPct = Math.max(0, (rNorm + feather * 0.05) * 100);
                const outerPct = Math.max(0, (rNorm + feather * 0.65) * 100);
                snapshot.style.setProperty('--wave-inner', innerPct.toFixed(2) + '%');
                snapshot.style.setProperty('--wave-mid', midPct.toFixed(2) + '%');
                snapshot.style.setProperty('--wave-outer', outerPct.toFixed(2) + '%');
              }
              // 末段平滑淡出四角余韵并轻盈前推
              const tailOpacity = 1 - smoothstep(WAVE_END_MS - 180, WAVE_END_MS, elapsed);
              const snapScale = 1 + 0.022 * smoothstep(0, WAVE_END_MS, elapsed);
              snapshot.style.opacity = tailOpacity.toFixed(4);
              snapshot.style.transform = `scale(${snapScale.toFixed(4)})`;
            } else {
              // 彻底从 DOM 移除快照层，避免内部 .slide.is-active { visibility: visible } 穿透
              snapshot.remove();
            }
          }

          /* 2. 清空画布并设置 DPR 矩阵 */
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);

          /* 3. 绘制溶解波前晨光环带 */
          drawWavefrontGlow(ctx, vx, vy, width, height, elapsed);

          /* 4. 绘制三层星辰粒子（带流畅速度拖尾光丝 + 晶莹星核） */
          ctx.lineCap = 'round';
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (elapsed < p.wakeMs || elapsed > p.endMs) continue;

            const rawT = clamp01((elapsed - p.wakeMs) / (p.endMs - p.wakeMs));
            let t;
            if (p.kind === 1) {
              // 星河引路流束：由远及近透视加速（像迎面铺展而来）
              t = 0.35 * rawT + 0.65 * easeInQuad(rawT);
            } else if (p.kind === 0) {
              // 波前转化星尘：轻盈起飞后舒缓飘散
              t = easeOutCubic(rawT);
            } else {
              // 晨光微尘：轻缓沉降
              t = easeInOutCubic(rawT);
            }

            const inv = 1 - t;
            const x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.ex;
            const y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ey;

            // 透明度包络：快速晶莹诞生 -> 稳定流光 -> 柔和消散
            const fadeIn = smoothstep(0, p.kind === 1 ? 0.14 : 0.12, rawT);
            const fadeOut = 1 - smoothstep(p.kind === 1 ? 0.56 : 0.48, 1.0, rawT);
            // 极克制的星辰微闪（不廉价频闪）
            const twinkle = 0.86 + 0.14 * Math.sin(p.phase + rawT * 5.2);
            const alpha = p.alphaBase * fadeIn * fadeOut * twinkle;
            if (alpha <= 0.015) {
              p.prevX = x;
              p.prevY = y;
              p.hasPrev = true;
              continue;
            }

            // 尺寸随透视/生命周期变化
            let size = p.size;
            if (p.kind === 1) {
              size *= lerp(0.45, 1.35, t);
            } else {
              size *= lerp(0.75, 1.08, Math.sin(rawT * Math.PI));
            }

            // 拖尾光丝（连接上一帧与当前帧，拉长 2.4 倍形成柔和星流丝线）
            if (p.hasPrev) {
              const mvx = x - p.prevX;
              const mvy = y - p.prevY;
              const speed = Math.hypot(mvx, mvy);
              if (speed > 0.7 && speed < width * 0.18) {
                const tailMul = p.kind === 1 ? 3.2 : 2.3;
                const tx = x - mvx * tailMul;
                const ty = y - mvy * tailMul;
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = `rgba(${p.trailColor}, ${(alpha * (p.kind === 1 ? 0.62 : 0.45)).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.9, size * 0.28);
                ctx.beginPath();
                ctx.moveTo(tx, ty);
                ctx.lineTo(x, y);
                ctx.stroke();
              }
            }

            // 星核 Sprite
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = clamp01(alpha);
            const sprite = sprites[p.spriteKey];
            ctx.drawImage(sprite, x - size, y - size, size * 2, size * 2);

            p.prevX = x;
            p.prevY = y;
            p.hasPrev = true;
          }

          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
          rafId = requestAnimationFrame(render);
        };

        rafId = requestAnimationFrame(render);
      });
    };
  };
})();
