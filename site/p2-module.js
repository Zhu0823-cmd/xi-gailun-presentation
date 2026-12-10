(function () {
  'use strict';

  var p2 = document.getElementById('p2');
  var module = document.getElementById('p2-module');
  if (!p2 || !module) return;

  var rows = Array.prototype.slice.call(p2.querySelectorAll('[data-p2-key]'));
  var img = document.getElementById('p2-module-img');
  var cap = document.getElementById('p2-module-cap');
  var idxEl = document.getElementById('p2-module-idx');
  var catEl = document.getElementById('p2-module-cat');
  var titleEl = document.getElementById('p2-module-title');
  var leadEl = document.getElementById('p2-module-lead');
  var bodyEl = document.getElementById('p2-module-body');
  var statsEl = document.getElementById('p2-module-stats');
  var closeBtn = module.querySelector('.p2-module__close');
  var closeEls = Array.prototype.slice.call(module.querySelectorAll('[data-p2-close]'));

  var lastTrigger = null;
  var openKey = null;

  var data = {
    bus: {
      idx: '01 / 03',
      cat: '车',
      title: '车',
      lead: '固定线路上的常态运行',
      body: '不是展台上的演示。901 路 L4 级巴士已投放 22 辆，覆盖 9 条路线、72 个站点；车上没有驾驶员，只有一名安全员，非必要不介入驾驶。',
      stats: [
        ['901 路', '固定线路'],
        ['72 个', '站点'],
        ['22 辆', '已投放']
      ],
      img: 'assets/01/w1-bus.jpg',
      alt: '智能网联巴士',
      cap: '智能网联巴士 · 雄安容东片区'
    },
    road: {
      idx: '02 / 03',
      cat: '路',
      title: '路',
      lead: '杆柱合一，信号跟着车流走',
      body: '路侧一根杆，集中承载照明、信号、感知和通信；数字道路 500+ km，智慧灯杆 3700+ 根，每 40 m 一根。京雄高速还留出 109 km 自动驾驶专用车道。',
      stats: [
        ['500+ km', '数字道路'],
        ['3700+ 根', '智慧灯杆'],
        ['109 km', '京雄专用道']
      ],
      img: 'assets/01/w1-pole.jpg',
      alt: '多功能信息杆柱',
      cap: '多功能信息杆柱 · 雄安容东片区'
    },
    net: {
      idx: '03 / 03',
      cat: '网',
      title: '网',
      lead: '数字城市与现实城市同步生长',
      body: '雄安城市计算中心 2022 年 9 月投运，汇聚 280 亿条城市运行数据；园区占地 45 亩，总建筑面积 3.98 万 m²。把「看见—计算—调度」装进同一个屋檐下。',
      stats: [
        ['280 亿条', '运行数据'],
        ['45 亩', '园区占地'],
        ['3.98 万 m²', '总建筑面积']
      ],
      img: 'assets/01/r-grid.jpg',
      alt: '城市路网',
      cap: '城市路网 · 数字孪生'
    }
  };

  function fill(key) {
    var item = data[key];
    if (!item) return;

    img.src = item.img;
    img.alt = item.alt;
    cap.textContent = item.cap;
    idxEl.textContent = item.idx;
    catEl.textContent = item.cat;
    titleEl.textContent = item.title;
    leadEl.textContent = item.lead;
    bodyEl.textContent = item.body;

    statsEl.textContent = '';
    item.stats.forEach(function (pair) {
      var box = document.createElement('div');
      var value = document.createElement('b');
      var label = document.createElement('span');
      value.textContent = pair[0];
      label.textContent = pair[1];
      box.appendChild(value);
      box.appendChild(label);
      statsEl.appendChild(box);
    });
  }

  function isOpen() {
    return module.classList.contains('is-open');
  }

  function open(key, trigger) {
    if (!data[key]) return;
    fill(key);
    openKey = key;
    lastTrigger = trigger || null;
    module.classList.add('is-open');
    module.setAttribute('aria-hidden', 'false');
    p2.classList.add('is-p2-module-open');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function close(silent) {
    if (!isOpen()) return;
    module.classList.remove('is-open');
    module.setAttribute('aria-hidden', 'true');
    p2.classList.remove('is-p2-module-open');
    openKey = null;
    if (!silent && lastTrigger && p2.classList.contains('is-active')) {
      lastTrigger.focus({ preventScroll: true });
    }
    lastTrigger = null;
  }

  rows.forEach(function (row) {
    row.addEventListener('click', function () {
      open(row.getAttribute('data-p2-key'), row);
    });
    row.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        open(row.getAttribute('data-p2-key'), row);
      }
    });
  });

  closeEls.forEach(function (el) {
    el.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      close(false);
    });
  });

  /* 模块打开时：Esc 关闭；Tab 收在关闭按钮；方向键/空格不触发翻页 */
  document.addEventListener('keydown', function (event) {
    if (!isOpen()) return;
    var key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(false);
      return;
    }
    if (key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      if (closeBtn) closeBtn.focus({ preventScroll: true });
      return;
    }
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar', 'PageDown', 'PageUp', 'Enter'].indexOf(key) > -1) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  /* 模块内滚轮不接管翻页 */
  module.addEventListener('wheel', function (event) {
    event.stopPropagation();
  }, { passive: true });

  /* 切到别的页时立即收起 */
  document.addEventListener('deck:slide', function (event) {
    if (event.detail && event.detail.id !== 'p2') close(true);
  });

  /* 兜底：离开 P2 时收起，回来时保持关闭 */
  new MutationObserver(function () {
    if (!p2.classList.contains('is-active')) close(true);
  }).observe(p2, { attributes: true, attributeFilter: ['class'] });

  /* 初始状态 */
  module.setAttribute('aria-hidden', 'true');
  p2.classList.remove('is-p2-module-open');

  /* 调试/后续扩展用 */
  window.__p2OpenModule = function (key) { open(key, null); };
  window.__p2CloseModule = function () { close(false); };
})();
