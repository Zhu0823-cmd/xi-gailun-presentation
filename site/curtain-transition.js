(function () {
  'use strict';

  const DURATION = 2650;
  const FADE_DURATION = 280;

  /* ---------- 复制当前背景等高线 Canvas 静态帧（用于 P17 桥接、减动效淡出与大幕极淡暗纹） ---------- */
  function copyContour(surface, contour, opacityScale) {
    if (!contour || !contour.width || !contour.height) return null;
    const area = surface.getBoundingClientRect();
    const source = contour.getBoundingClientRect();
    if (!source.width || !source.height) return null;
    const cs = getComputedStyle(contour);
    const scaleX = contour.width / source.width;
    const scaleY = contour.height / source.height;
    const copy = document.createElement('canvas');
    copy.className = 'curtain-pane-contour';
    copy.width = Math.max(1, Math.round(surface.clientWidth));
    copy.height = Math.max(1, Math.round(surface.clientHeight));
    if (cs.filter && cs.filter !== 'none') copy.style.filter = cs.filter;
    const context = copy.getContext('2d');
    if (!context) return null;
    const baseAlpha = Number(cs.opacity);
    context.globalAlpha = (Number.isFinite(baseAlpha) ? baseAlpha : 1) * (opacityScale ?? 1);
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

  function cloneCanvas(sourceCanvas) {
    if (!sourceCanvas) return null;
    const copy = document.createElement('canvas');
    copy.className = sourceCanvas.className;
    copy.width = sourceCanvas.width;
    copy.height = sourceCanvas.height;
    if (sourceCanvas.style.filter) copy.style.filter = sourceCanvas.style.filter;
    const ctx = copy.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(sourceCanvas, 0, 0);
    return copy;
  }

  /* ---------- 判断颜色是否为深色（便于多主题自动适配边缘阴影与微光） ---------- */
  function isDarkColor(colorStr) {
    const m = colorStr && colorStr.match(/\d+/g);
    if (!m || m.length < 3) return false;
    const lum = (0.299 * Number(m[0]) + 0.587 * Number(m[1]) + 0.114 * Number(m[2])) / 255;
    return lum < 0.45;
  }

  function buildP17Bridge(slide, surface, contour, bgColor) {
    const bridge = document.createElement('div');
    bridge.className = 'curtain-p17-bridge';
    bridge.style.background = bgColor;
    const texture = copyContour(surface, contour, 1);
    if (texture) bridge.append(texture);
    const layout = document.createElement('div');
    layout.className = 'curtain-pane-layout';
    const copy = slide.cloneNode(true);
    copy.removeAttribute('id');
    layout.append(copy);
    bridge.append(layout);
    return bridge;
  }

  /* ---------- 构建与项目色调统一的极简排版画板（逐字多米诺跌落 -> 合拢 -> 巨型放大） ---------- */
  function createBoard(contourPattern) {
    const board = document.createElement('div');
    board.className = 'curtain-board';

    if (contourPattern) {
      const patternCopy = cloneCanvas(contourPattern);
      if (patternCopy) board.append(patternCopy);
    }

    // 三角落极简信息锚点（严格对应参考视频三角落小标）
    const corners = [
      ['tl', '中国现场 · 07'],
      ['bl', '蓝图落笔在雄安'],
      ['br', '路网铺展向未来'],
    ];
    for (const [pos, label] of corners) {
      const box = document.createElement('div');
      box.className = 'curtain-corner curtain-corner--' + pos;
      const span = document.createElement('span');
      span.textContent = label;
      box.append(span);
      board.append(box);
    }

    // 中央主字舞台：「同 绘 雄 安  并 肩 前 行」 -> 中间 6 字逐字跌落 -> 「同」「行」向中合拢 -> 巨型「⁰⁷同行」
    const stage = document.createElement('div');
    stage.className = 'curtain-typo-stage';

    const scaler = document.createElement('div');
    scaler.className = 'curtain-typo-scale';

    const row = document.createElement('div');
    row.className = 'curtain-word-row';

    // 左端锚点字「同」 + 上标「07」
    const leftAnchor = document.createElement('span');
    leftAnchor.className = 'curtain-char-anchor--left';

    const supWrap = document.createElement('span');
    supWrap.className = 'curtain-sup-wrap';
    const sup = document.createElement('span');
    sup.className = 'curtain-sup';
    sup.textContent = '07';
    supWrap.append(sup);
    leftAnchor.append(supWrap);

    const leftMask = document.createElement('span');
    leftMask.className = 'curtain-char-mask';
    const leftChar = document.createElement('span');
    leftChar.className = 'curtain-char curtain-char--keep';
    leftChar.textContent = '同';
    leftMask.append(leftChar);
    leftAnchor.append(leftMask);
    row.append(leftAnchor);

    // 中间 6 个依次向下跌出裁切盒的字
    const dropChars = [
      ['绘', 1, false],
      ['雄', 2, false],
      ['安', 3, false],
      ['并', 4, true],
      ['肩', 5, false],
      ['前', 6, false],
    ];
    for (const [ch, idx, hasGap] of dropChars) {
      const mask = document.createElement('span');
      mask.className = 'curtain-char-mask' + (hasGap ? ' curtain-char-mask--gap' : '');
      const span = document.createElement('span');
      span.className = 'curtain-char curtain-char--drop curtain-char--d' + idx;
      span.textContent = ch;
      mask.append(span);
      row.append(mask);
    }

    // 右端锚点字「行」
    const rightAnchor = document.createElement('span');
    rightAnchor.className = 'curtain-char-anchor--right';
    const rightMask = document.createElement('span');
    rightMask.className = 'curtain-char-mask';
    const rightChar = document.createElement('span');
    rightChar.className = 'curtain-char curtain-char--keep';
    rightChar.textContent = '行';
    rightMask.append(rightChar);
    rightAnchor.append(rightMask);
    row.append(rightAnchor);

    scaler.append(row);
    stage.append(scaler);
    board.append(stage);
    return board;
  }

  /* ---------- 构建三片同步大幕（上、下、中段封条），保证巨型「⁰⁷同行」被水平狭缝真实劈成上下两半 ---------- */
  function buildSplitPane(role, contourPattern) {
    const pane = document.createElement('div');
    pane.className = 'curtain-pane curtain-pane--' + role;
    const clip = document.createElement('div');
    clip.className = 'curtain-pane-clip';
    clip.append(createBoard(contourPattern));
    pane.append(clip);
    return pane;
  }

  /* ---------- 主入口：保持与 app.js 完全一致的接口契约 ---------- */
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

    const bodyStyle = getComputedStyle(document.body);
    const bgColor = bodyStyle.backgroundColor || bodyStyle.getPropertyValue('--page').trim() || '#F4EAD9';
    const inkColor = bodyStyle.getPropertyValue('--text').trim() || '#2A2118';
    const mutedColor = bodyStyle.getPropertyValue('--muted').trim() || '#6B5A48';
    const accentColor = bodyStyle.getPropertyValue('--data').trim() || bodyStyle.getPropertyValue('--accent').trim() || '#0F766E';
    const darkTheme = isDarkColor(bgColor);
    const length = reduceMotion ? FADE_DURATION : DURATION;

    const layer = document.createElement('div');
    layer.className = 'curtain-transition' + (reduceMotion ? ' curtain-transition--fade' : '');
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    layer.style.setProperty('--curtain-duration', length + 'ms');
    layer.style.setProperty('--curtain-bg', bgColor);
    layer.style.setProperty('--curtain-ink', inkColor);
    layer.style.setProperty('--curtain-muted', mutedColor);
    layer.style.setProperty('--curtain-accent', accentColor);
    if (darkTheme) {
      layer.style.setProperty('--curtain-light-glow', 'rgba(126, 220, 236, 0.10)');
      layer.style.setProperty('--curtain-warm-glow', 'rgba(255, 209, 102, 0.08)');
      layer.style.setProperty('--curtain-edge-shadow', 'rgba(0, 0, 0, 0.45)');
    }

    layer.append(buildP17Bridge(from, surface, contour, bgColor));
    if (!reduceMotion) {
      const contourPattern = copyContour(surface, contour, 1);
      layer.append(
        buildSplitPane('top', contourPattern),
        buildSplitPane('bottom', contourPattern),
        buildSplitPane('seal', contourPattern)
      );
    }

    return function start() {
      to.classList.add('is-curtain-incoming');
      surface.append(layer);
      if (!reduceMotion) startEntrance(length);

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

        const timeout = setTimeout(clean, length + 200);
        layer.addEventListener('animationend', event => {
          if (event.target === layer) clean();
        });
      });
    };
  };
})();
