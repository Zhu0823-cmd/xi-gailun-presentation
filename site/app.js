/* ============================================================
   中国现场 · 体系化跃迁 — 放映控制
   无依赖，file:// 可直接运行
   ============================================================ */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var app = $('#app');
  var stage = $('#stage');
  document.addEventListener('wave:lite', function () {
    app.classList.add('is-lowfx');
  });
  var slides = $$('.slide');
  var pages = slides.filter(function (s) { return s.dataset.kind === 'page'; });
  var totalSec = slides.reduce(function (n, s) { return n + (+s.dataset.sec || 0); }, 0);
  var totalPages = pages.length;
  var idx = 0;

  /* ---------- 舞台缩放 ---------- */
  function fitStage() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    var x = (window.innerWidth - 1920 * s) / 2;
    var y = (window.innerHeight - 1080 * s) / 2;
    stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  /* ---------- 小工具 ---------- */
  var toastTimer;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 1900);
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }
  function fmtNum(v, dec) {
    return dec ? v.toFixed(dec) : String(Math.round(v));
  }

  /* ---------- 声音（默认关闭，M 切换） ---------- */
  var soundOn = false;
  var audioCtx = null;
  function tick(freq) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = freq || 660;
      g.gain.value = 0.015;
      o.connect(g); g.connect(audioCtx.destination);
      var t = audioCtx.currentTime;
      g.gain.setValueAtTime(0.015, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.start(t); o.stop(t + 0.1);
    } catch (e) { /* 静默失败 */ }
  }

  /* ---------- 进度轨 ---------- */
  var railBar = $('#railBar');
  slides.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg' + (s.dataset.kind === 'act' ? ' seg--act' : '');
    b.style.flexGrow = '1';
    b.title = (s.dataset.p || '转场') + ' · ' + s.dataset.title;
    b.setAttribute('aria-label', '跳到 ' + (s.dataset.p || '转场') + ' ' + s.dataset.title);
    b.addEventListener('click', function () { go(i); });
    railBar.appendChild(b);
  });
  var segs = $$('.seg', railBar);

  /* ---------- 节目单数据 ---------- */
  var starts = [];
  var acc = 0;
  slides.forEach(function (s) { starts.push(acc); acc += (+s.dataset.sec || 0); });

  /* ---------- 状态更新 ---------- */
  function updateChrome() {
    var s = slides[idx];
    app.classList.toggle('is-cover', s.id === 'p1');
    app.classList.toggle('is-act', s.dataset.kind === 'act');
    var p = s.dataset.p;
    $('#chromePage').textContent = (s.dataset.kind === 'page')
      ? p + ' / ' + totalPages
      : '转场 · ' + (s.id === 'act1' ? '01' : s.id === 'act2' ? '02' : s.id === 'act3' ? '03' : s.id === 'act4' ? '04' : '05');
    segs.forEach(function (seg, i) {
      seg.classList.toggle('is-now', i === idx);
      seg.classList.toggle('is-done', i < idx);
    });
    updateCue();
    updateRundownCurrent();
  }

  /* ---------- 导航 ---------- */
  var lastIdx = -1;
  var wavePauseTimer = 0;
  function go(i, opts) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === idx && lastIdx === i) { return; }
    var prev = slides[idx];
    prev.classList.remove('is-active');
    onLeave(prev);
    idx = i;
    lastIdx = i;
    var s = slides[idx];
    s.classList.add('is-active');
    /* 翻页淡入淡出期间暂停波场，给 DOM 过渡让出 CPU */
    if (window.__waveField) {
      window.__waveField.pause();
      clearTimeout(wavePauseTimer);
      wavePauseTimer = setTimeout(function () { window.__waveField.resume(); }, 460);
    }
    updateChrome();
    tick(idx > i ? 480 : 720);
    if (!(opts && opts.silent)) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// 下部分浏览器不允许 */ }
    }
    onEnter(s);
  }
  function next() { go(idx + 1); }
  function prev() { go(idx - 1); }

  /* ---------- 入场 / 离场 ---------- */
  function onLeave(s) {
    if (s.id === 'p4') { plStopPlay(); clearInterval(plWaitTimer); plWaitTimer = null; }
    if (s.id === 'p12') { trStop(); }
  }
  function onEnter(s) {
    if (s.id === 'p1') {
      s.classList.remove('video-on');
      restartCover(s);
    }
    if (s.id === 'p2') { runCounters(s); }
    if (s.id === 'p3') {
      setP3View('systems', true);
      tdSetExploded(true);
      tdClear();
      tdShow('body');
      clearSolo();
      renderReadout(currentLayer || 1);
    }
    if (s.id === 'p4') { plReset(); }
    if (s.id === 'p12') { trApplyScene(trafficState.scene); trStart(); }
    if (s.id === 'p10') {
      $$('.gate', s).forEach(function (g) { g.classList.remove('is-open'); });
      $('#gateFill').style.width = '0';
      var gn = $('#gateNote');
      gn.textContent = '点击四道门，逐一打开。全部打开，才谈得上量产。';
      gn.classList.remove('is-done');
    }
    if (s.id === 'p13') {
      $$('.dcard', s).forEach(function (c) { c.classList.remove('is-flipped'); });
      runCounters(s);
    }
    if (s.id === 'p19') { playDepart(); }
  }

  /* ---------- P1 封面 ---------- */
  function restartCover() {
    var arts = [$('#coverCar'), $('.cover-beam')];
    arts.forEach(function (el) {
      if (!el || !el.getAnimations) return;
      el.getAnimations().forEach(function (a) { a.cancel(); a.play(); });
    });
  }

  /* ---------- P3 五层解剖 ---------- */
  var LAYERS = {
    1: {
      k: '01 / 材料与车身', c: '#8FA6C4',
      d: '钢铁、铝合金、复合材料，经过冲压、焊装、涂装变成车身。它决定重量、刚性和碰撞安全。',
      conn: '连着：冶金 · 化工 · 装备 · 模具',
      chips: ['高强钢', '铝合金', '一体化压铸', '涂装线']
    },
    2: {
      k: '02 / 能源与动力', c: '#F2B84B',
      d: '电池、电机、电控和热管理共同决定效率与安全。动力形式变了，整车的布置和供应链也跟着变。',
      conn: '连着：锂电材料 · 功率半导体 · 热管理 · 充电',
      chips: ['电芯', '电机', '电控', '热管理']
    },
    3: {
      k: '03 / 电子与感知', c: '#55C7D8',
      d: '芯片、传感器、雷达和线束让车能够感知。电子架构的集中度，决定了功能迭代的速度。',
      conn: '连着：半导体 · 光学 · 连接器 · 通信',
      chips: ['车载芯片', '毫米波雷达', '摄像头', '域控制器']
    },
    4: {
      k: '04 / 软件与 AI', c: '#A78BFA',
      d: '操作系统、座舱、辅助驾驶和 OTA 让车持续更新。软件把一次性的硬件销售，变成长期的服务关系。',
      conn: '连着：软件 · 算力 · 云 · 地图 · 数据',
      chips: ['车载 OS', '智能座舱', '辅助驾驶', 'OTA']
    },
    5: {
      k: '05 / 全生命周期', c: '#65C18C',
      d: '充电、维修、远程诊断、电池回收和数据安全，都发生在车下线之后。它们决定一辆车的真实使用成本。',
      conn: '连着：能源 · 服务 · 循环利用 · 治理',
      chips: ['充电', '远程诊断', '电池回收', '数据安全']
    }
  };
  var currentLayer = 1;
  var solo = false;
  function renderReadout(n) {
    var d = LAYERS[n];
    var ro = $('#layerReadout');
    ro.innerHTML =
      '<p class="lr-kicker" style="color:' + d.c + '">' + d.k + '</p>' +
      '<p class="lr-desc">' + d.d + '</p>' +
      '<p class="lr-conn">' + d.conn + '</p>' +
      '<div class="lr-chips">' + d.chips.map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>';
  }
  function clearSolo() {
    solo = false;
    $$('.iso-layer').forEach(function (el) { el.classList.remove('is-sel', 'is-dim'); });
    $$('.layer-row').forEach(function (el) { el.classList.toggle('is-on', +el.dataset.layer === currentLayer); });
  }
  function selectLayer(n, silent) {
    if (!LAYERS[n]) return;
    if (!silent && solo && n === currentLayer) { clearSolo(); return; }
    solo = true;
    currentLayer = n;
    $$('.iso-layer').forEach(function (el) {
      var on = +el.dataset.layer === n;
      el.classList.toggle('is-sel', on);
      el.classList.toggle('is-dim', !on);
    });
    $$('.layer-row').forEach(function (el) {
      el.classList.toggle('is-on', +el.dataset.layer === n);
    });
    renderReadout(n);
    if (!silent) tick(760);
  }
  $$('.iso-layer').forEach(function (el) {
    el.addEventListener('click', function () { selectLayer(+el.dataset.layer); });
  });
  $$('.layer-row').forEach(function (el) {
    el.addEventListener('click', function () { selectLayer(+el.dataset.layer); });
  });
  selectLayer(1, true);

  /* ---------- P3 两种拆法：七系统 / 五层 ---------- */
  var p3Mode = 'systems';
  var TD_ORDER = ['body', 'cockpit', 'chassis', 'edrive', 'battery', 'adas', 'eea'];
  var TD_DATA = {
    body: {
      tag: '结构', name: '车身与覆盖件',
      parts: '高强钢、铝合金、一体化压铸后底板',
      china: '材料与压铸装备进入全球一线；轻量化设计仍在追赶。',
      ai: '冲压件表面缺陷视觉检测、尺寸公差预测。'
    },
    cockpit: {
      tag: '交互', name: '智能座舱',
      parts: '座舱域控、屏幕、语音与多模态交互',
      china: '应用生态与交互体验领先，高端座舱芯片仍依赖外部。',
      ai: '语音大模型、多模态感知、场景化服务推荐。'
    },
    chassis: {
      tag: '行驶', name: '底盘与悬架',
      parts: '线控制动、空气悬架、后轮转向',
      china: '国产替代加速，高端控制算法仍在追赶。',
      ai: '路面预瞄、预测性维护、线控底盘冗余控制。'
    },
    edrive: {
      tag: '动力', name: '电驱与电控',
      parts: '电机、电控、减速器三合一',
      china: '800V 高压平台量产领先，效率与成本具备优势。',
      ai: 'NVH 声学检测、效率寻优、功率模块寿命预测。'
    },
    battery: {
      tag: '能量', name: '动力电池',
      parts: '电芯、模组、BMS、热管理',
      china: '全球装机份额超过 60%，材料与结构创新活跃。',
      ai: 'SOH 健康度预测、热失控预警、充电策略优化。'
    },
    adas: {
      tag: '感知', name: '智能驾驶',
      parts: '激光雷达、摄像头、毫米波雷达、域控芯片',
      china: '激光雷达与算法处第一梯队，大算力芯片受制于先进制程。',
      ai: 'BEV + Transformer 感知、端到端决策、仿真测试。'
    },
    eea: {
      tag: '神经', name: '电子电气架构',
      parts: '中央计算、区域控制器、线束',
      china: '从分布式 ECU 走向中央计算，OTA 能力成为标配。',
      ai: '整车健康诊断、OTA 灰度发布、功能安全验证。'
    }
  };
  var tdExploded = true;
  var tdActive = null;
  var tdSvg = $('#carSvg');
  var tdBtn = $('#tdExplode');

  function tdShow(group) {
    var d = TD_DATA[group];
    if (!d) return;
    var no = TD_ORDER.indexOf(group) + 1;
    $('#partIndex').textContent = '0' + no + ' / 07 · ' + d.tag;
    $('#partName').textContent = d.name;
    $('#partParts').textContent = d.parts;
    $('#partChina').textContent = d.china;
    $('#partAi').textContent = d.ai;
  }
  function tdClear() {
    tdActive = null;
    if (tdSvg) tdSvg.classList.remove('has-active');
    $$('.td-part').forEach(function (p) { p.classList.remove('is-active'); });
    $$('.td-item').forEach(function (b) { b.classList.remove('is-active'); });
  }
  function tdSetExploded(v) {
    tdExploded = !!v;
    if (tdSvg) tdSvg.classList.toggle('is-exploded', tdExploded);
    if (tdBtn) tdBtn.textContent = tdExploded ? '组装视图' : '拆解视图';
    if (!tdExploded) tdClear();
  }
  function tdSelect(group, auto) {
    if (!TD_DATA[group]) return;
    if (auto && !tdExploded) tdSetExploded(true);
    tdActive = group;
    if (tdSvg) tdSvg.classList.add('has-active');
    $$('.td-part').forEach(function (p) {
      p.classList.toggle('is-active', p.dataset.group === group);
    });
    $$('.td-item').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.group === group);
    });
    tdShow(group);
    tick(720);
  }
  function setP3View(mode, silent) {
    p3Mode = mode;
    $$('.p3-tab').forEach(function (b) {
      var on = b.dataset.p3View === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.p3-view').forEach(function (v) {
      v.classList.toggle('is-on', v.dataset.p3Panel === mode);
    });
    var note = $('#p3TabNote');
    if (note) {
      note.textContent = mode === 'systems'
        ? '先拆系统，再看能力。点击部件，或按 1–7。'
        : '五层能力，对应五个产业面。按 1–5 切层，按 0 看全部。';
    }
    if (mode === 'systems' && !silent) tdSetExploded(true);
  }
  $$('.p3-tab').forEach(function (b) {
    b.addEventListener('click', function () { setP3View(b.dataset.p3View); tick(660); });
  });
  $$('.td-item').forEach(function (b) {
    b.addEventListener('click', function () { tdSelect(b.dataset.group, true); });
  });
  $$('.td-part').forEach(function (p) {
    p.addEventListener('click', function () { tdSelect(p.dataset.group, true); });
  });
  if (tdBtn) tdBtn.addEventListener('click', function () { tdSetExploded(!tdExploded); tick(620); });
  setP3View('systems', true);
  tdSetExploded(true);
  tdShow('body');
  selectLayer(1, true);

  /* ---------- P4 流水线：五道工序 + 压力测试 ---------- */
  var PL_STATIONS = [
    {
      name: '冲压',
      desc: '钢卷开卷、落料、冲压成型，做出车门、翼子板与顶盖。',
      metric: '高速冲压线 12–15 次/分；模具精度决定覆盖件之间的间隙。',
      china: '万吨级压铸机正在替代部分冲压与焊装，把后底板数十个零件合成一件。',
      ai: '冲压件表面缺陷视觉检测、尺寸公差预测。'
    },
    {
      name: '焊装',
      desc: '数百个零件焊成白车身，决定整车的刚性与尺寸精度。',
      metric: '自动化率可达 90% 以上；一辆车有数千个焊点，靠在线测量保证一致性。',
      china: '机器人密度全球领先；高端焊装线仍能见到外资设备的身影。',
      ai: '焊点质量在线判定、焊接参数寻优、车身尺寸偏差预测。'
    },
    {
      name: '涂装',
      desc: '前处理、电泳、中涂、面漆、烘干，决定防腐与外观。',
      metric: '能耗与排放最大的环节；水性漆与干式喷房是降碳重点。',
      china: '新建工厂普遍按绿色工厂标准设计，单位涂装能耗持续下降。',
      ai: '漆面缺陷视觉检测、膜厚预测、烘干炉能耗优化。'
    },
    {
      name: '总装',
      desc: '内饰、底盘合装、电池合装、软件刷写，整车在这里成型。',
      metric: '典型节拍约 60 秒/台；同一条线可混产纯电、插混与增程。',
      china: '柔性混线能力已成为中国工厂的标配，换型时间被大幅压缩。',
      ai: '装配防错、力矩数据追溯、混线排产优化。'
    },
    {
      name: '检测',
      desc: '四轮定位、灯光、淋雨、电检与路试，一车一档。',
      metric: '全流程数据上传；EOL 电检覆盖三电系统与整车功能。',
      china: '检测数据回流研发，问题闭环速度成为新的竞争力。',
      ai: 'EOL 电检异常识别、路试噪声诊断、质量数据闭环。'
    }
  ];

  var plIndex = 0;
  var plPlaying = false;
  var plTimer = null;
  var plFault = false;
  var plWait = 0;
  var plWaitTimer = null;
  var plCar = $('#plCar');
  var plFill = $('#plFill');
  var plStops = $$('.pl-stop');

  function plSetStatus(t, mode) {
    var el = $('#plStatus');
    if (!el) return;
    el.textContent = t;
    el.className = 'pl-status' + (mode ? ' ' + mode : '');
  }
  function plRender(i) {
    plIndex = i;
    var s = PL_STATIONS[i];
    if (!s) return;
    $('#plName').textContent = s.name;
    $('#plDesc').textContent = s.desc;
    $('#plMetric').textContent = s.metric;
    $('#plChina').textContent = s.china;
    $('#plAi').textContent = s.ai;
    $('#plIndex').textContent = '0' + (i + 1) + ' / 05';
    if (plFill) plFill.style.width = (i * 25) + '%';
    if (plCar) {
      plCar.style.left = (9 + i * 20.5) + '%';
      plCar.classList.toggle('is-moving', plPlaying);
      plCar.classList.toggle('is-fault', plFault);
    }
    plStops.forEach(function (b, k) {
      b.classList.toggle('is-active', k === i);
      b.classList.toggle('is-done', k < i);
      b.classList.toggle('is-fault', plFault && k === 2);
    });
  }
  function plStopPlay(label) {
    plPlaying = false;
    clearInterval(plTimer);
    plTimer = null;
    var b = $('#plPlay');
    if (b) b.textContent = label || '播放流程';
    if (plCar) plCar.classList.remove('is-moving');
  }
  function plStartPlay() {
    if (!plStops.length) return;
    if (plPlaying) { plStopPlay('继续播放'); plSetStatus(plFault ? '停线等待' : '已暂停', plFault ? 'is-warn' : ''); return; }
    if (plIndex >= PL_STATIONS.length - 1) plIndex = 0;
    if (plFault) { toast('先恢复供应，再继续演示。'); return; }
    plPlaying = true;
    var b = $('#plPlay');
    if (b) b.textContent = '暂停';
    if (plCar) plCar.classList.add('is-moving');
    plSetStatus('运行中', 'is-run');
    plRender(plIndex);
    clearInterval(plTimer);
    plTimer = setInterval(function () {
      if (plIndex < PL_STATIONS.length - 1) {
        plRender(plIndex + 1);
      } else {
        plStopPlay('重新播放');
        plRender(PL_STATIONS.length - 1);
        plSetStatus('一台车下线', 'is-run');
        toast('检测完成，一台车下线。节拍不是速度，是整条线的承诺。');
      }
    }, 2400);
  }
  function plSelect(i) {
    if (i < 0 || i >= PL_STATIONS.length) return;
    plStopPlay();
    plRender(i);
    plSetStatus(plFault ? '停线等待' : '已暂停', plFault ? 'is-warn' : '');
  }
  function plReset() {
    plPlaying = false;
    plFault = false;
    plWait = 0;
    clearInterval(plTimer); plTimer = null;
    clearInterval(plWaitTimer); plWaitTimer = null;
    var alertEl = $('#plAlert');
    if (alertEl) alertEl.hidden = true;
    var f = $('#plFault'); if (f) f.disabled = false;
    var r = $('#plRecover'); if (r) r.disabled = true;
    var w = $('#plWait'); if (w) w.textContent = '等待 00:00';
    var p = $('#plPlay'); if (p) p.textContent = '播放流程';
    plSetStatus('待机');
    plRender(0);
  }
  function plInjectFault() {
    if (plFault || !plStops.length) return;
    plFault = true;
    plWait = 0;
    plStopPlay('继续播放');
    var alertEl = $('#plAlert');
    if (alertEl) alertEl.hidden = false;
    plSetStatus('停线等待', 'is-warn');
    var f = $('#plFault'); if (f) f.disabled = true;
    var r = $('#plRecover'); if (r) r.disabled = false;
    plRender(plIndex);
    clearInterval(plWaitTimer);
    plWaitTimer = setInterval(function () {
      if (!plFault) return;
      plWait++;
      var w = $('#plWait');
      if (w) w.textContent = '等待 ' + mmss(plWait);
    }, 1000);
  }
  function plRecover() {
    if (!plFault) return;
    plFault = false;
    clearInterval(plWaitTimer); plWaitTimer = null;
    var alertEl = $('#plAlert');
    if (alertEl) alertEl.hidden = true;
    var f = $('#plFault'); if (f) f.disabled = false;
    var r = $('#plRecover'); if (r) r.disabled = true;
    plSetStatus('恢复中', 'is-run');
    plRender(plIndex);
    toast('备份供应接上，缓冲车身在两个节拍内被消化。恢复能力，也是产能的一部分。');
    setTimeout(function () {
      if (!plFault && plPlaying) plSetStatus('运行中', 'is-run');
      else if (!plFault) plSetStatus('已暂停');
    }, 1600);
  }
  plStops.forEach(function (b, i) {
    b.addEventListener('click', function () { plSelect(i); tick(700); });
  });
  if ($('#plPlay')) $('#plPlay').addEventListener('click', plStartPlay);
  if ($('#plPrev')) $('#plPrev').addEventListener('click', function () { plSelect(plIndex - 1); });
  if ($('#plNext')) $('#plNext').addEventListener('click', function () { plSelect(plIndex + 1); });
  if ($('#plFault')) $('#plFault').addEventListener('click', plInjectFault);
  if ($('#plRecover')) $('#plRecover').addEventListener('click', plRecover);
  plRender(0);

  /* ---------- P12 路网沙盘（Canvas 简化仿真） ---------- */
  var trafficCanvas = $('#trafficCanvas');
  var trafficState = {
    running: false, paused: false, raf: 0, lastTs: 0, simTime: 0,
    spawnAcc: 0, scene: 'base', cars: [], passages: [], lastMetric: 0
  };
  var TR_W = 1200, TR_H = 520, TR_DPR = 2;
  var TR_COLS = [140, 440, 740, 1040];
  var TR_ROWS = [120, 270, 420];
  var TR_HALF = 23, TR_LANE = 11, TR_VMAX = 95, TR_KMH = 0.5;
  var TR_BLOCK_A = 4, TR_BLOCK_B = 5;
  var TR_SCENES = {
    base: { spawn: 1.05, target: 26, adaptive: false, incident: false, note: '基准场景：固定配时，中等车流。' },
    peak: { spawn: 0.34, target: 58, adaptive: false, incident: false, note: '早高峰：车流密度上升，平均车速下降，停车占比升高。' },
    incident: { spawn: 0.62, target: 46, adaptive: false, incident: true, note: '事故：一条路段通行能力骤降，拥堵向上游传导。' },
    adaptive: { spawn: 0.34, target: 58, adaptive: true, incident: false, note: '单点优化：每个路口只按自己的排队配时。局部更快，整网可能更堵。' }
  };
  var TR_SIGNALS = [];
  for (var ti = 0; ti < 12; ti++) TR_SIGNALS.push({ phase: ti % 2, until: 5 + (ti * 1.7) % 7 });

  function trNodePos(i) {
    var r = Math.floor(i / 4), c = i % 4;
    return { x: TR_COLS[c], y: TR_ROWS[r], r: r, c: c };
  }
  function trNeighbors(i) {
    var n = trNodePos(i), out = [];
    if (n.c > 0) out.push(i - 1);
    if (n.c < 3) out.push(i + 1);
    if (n.r > 0) out.push(i - 4);
    if (n.r < 2) out.push(i + 4);
    return out;
  }
  function trIsVertical(a, b) { return Math.floor(a / 4) !== Math.floor(b / 4); }
  function trGreen(nodeIdx, vertical) {
    var s = TR_SIGNALS[nodeIdx];
    return vertical ? s.phase === 0 : s.phase === 1;
  }
  function trQueueAt(nodeIdx, vertical) {
    var count = 0;
    for (var k = 0; k < trafficState.cars.length; k++) {
      var c = trafficState.cars[k];
      if (c.to === nodeIdx && c.t > 0.72 && trIsVertical(c.from, c.to) === vertical) count++;
    }
    return count;
  }
  function trUpdateSignals() {
    var adaptive = TR_SCENES[trafficState.scene].adaptive;
    for (var k = 0; k < TR_SIGNALS.length; k++) {
      var s = TR_SIGNALS[k];
      if (trafficState.simTime < s.until) continue;
      if (adaptive) {
        var qv = trQueueAt(k, true), qh = trQueueAt(k, false);
        var diff = qv - qh;
        if (diff > 3) s.phase = 0;
        else if (diff < -3) s.phase = 1;
        s.until = trafficState.simTime + 8 + Math.min(10, Math.abs(diff) * 0.8);
      } else {
        s.phase = 1 - s.phase;
        s.until = trafficState.simTime + 9;
      }
    }
  }
  function trSpawnPoint() {
    var boundary = [];
    for (var k = 0; k < 12; k++) {
      var n = trNodePos(k);
      if (n.c === 0) boundary.push([k, k + 1]);
      if (n.c === 3) boundary.push([k, k - 1]);
      if (n.r === 0) boundary.push([k, k + 4]);
      if (n.r === 2) boundary.push([k, k - 4]);
    }
    return boundary[Math.floor(Math.random() * boundary.length)];
  }
  function trAddCar() {
    var p = trSpawnPoint();
    var len = trIsVertical(p[0], p[1]) ? 150 : 300;
    var bus = Math.random() < 0.08;
    trafficState.cars.push({
      from: p[0], to: p[1], t: 0.02 + Math.random() * 0.16,
      v: TR_VMAX * 0.6, len: len, size: bus ? 32 : 19, width: bus ? 11 : 9,
      bus: bus, alpha: 0, fadeIn: true, fadeOut: false, stopped: false
    });
  }
  function trRemoveCar(idx) { trafficState.cars[idx].fadeOut = true; }
  function trChooseNext(car) {
    var opts = trNeighbors(car.to).filter(function (x) { return x !== car.from; });
    if (!opts.length) opts = [car.from];
    return opts[Math.floor(Math.random() * opts.length)];
  }
  function trUpdateCars(dt) {
    var cfg = TR_SCENES[trafficState.scene];
    for (var k = trafficState.cars.length - 1; k >= 0; k--) {
      var c = trafficState.cars[k];
      if (c.fadeIn) {
        c.alpha = Math.min(1, c.alpha + dt * 2.4);
        if (c.alpha >= 1) c.fadeIn = false;
      }
      if (c.fadeOut) {
        c.alpha -= dt * 2.4;
        if (c.alpha <= 0) { trafficState.cars.splice(k, 1); continue; }
      }
      var a = trNodePos(c.from), b = trNodePos(c.to);
      var dx = b.x - a.x, dy = b.y - a.y;
      var len = Math.hypot(dx, dy);
      c.len = len;
      var desired = TR_VMAX;
      if (cfg.incident && c.from === TR_BLOCK_A && c.to === TR_BLOCK_B) desired = 14;
      for (var j = 0; j < trafficState.cars.length; j++) {
        if (j === k) continue;
        var o = trafficState.cars[j];
        if (o.from === c.from && o.to === c.to && o.t > c.t) {
          var gap = (o.t - c.t) * len - (o.size + c.size) / 2;
          if (gap < 70) desired = Math.min(desired, TR_VMAX * Math.max(0, (gap - 8) / 60));
        }
      }
      var stopT = 1 - 34 / len;
      if (c.t <= stopT && !trGreen(c.to, trIsVertical(c.from, c.to))) {
        var dist = (stopT - c.t) * len;
        if (dist < 80) desired = Math.min(desired, Math.max(0, dist * 1.5 - 6));
      }
      if (desired > c.v) c.v = Math.min(desired, c.v + 150 * dt);
      else c.v = Math.max(desired, c.v - 320 * dt);
      c.t += (c.v * dt) / len;
      c.stopped = c.v < 6;
      if (c.t >= 1) {
        trafficState.passages.push(trafficState.simTime);
        var nextNode = trChooseNext(c);
        c.from = c.to;
        c.to = nextNode;
        c.t = 0;
      }
    }
  }
  function trSpawnIfNeeded(dt) {
    var cfg = TR_SCENES[trafficState.scene];
    trafficState.spawnAcc += dt;
    if (trafficState.spawnAcc >= cfg.spawn && trafficState.cars.length < cfg.target) {
      trafficState.spawnAcc = 0;
      trAddCar();
    }
    if (trafficState.cars.length > cfg.target + 4) trRemoveCar(trafficState.cars.length - 1);
  }
  function trDrawBackground(ctx) {
    ctx.clearRect(0, 0, TR_W, TR_H);
    ctx.strokeStyle = 'rgba(85,199,216,.045)'; ctx.lineWidth = 1;
    for (var x = 0; x <= TR_W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TR_H); ctx.stroke(); }
    for (var y = 0; y <= TR_H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TR_W, y); ctx.stroke(); }
  }
  function trDrawRoads(ctx) {
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#0f1b28'; ctx.lineWidth = TR_HALF * 2;
    TR_ROWS.forEach(function (y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TR_W, y); ctx.stroke(); });
    TR_COLS.forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TR_H); ctx.stroke(); });
    ctx.strokeStyle = '#1b2c3e'; ctx.lineWidth = 1;
    TR_ROWS.forEach(function (y) {
      ctx.beginPath(); ctx.moveTo(0, y - TR_HALF); ctx.lineTo(TR_W, y - TR_HALF); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y + TR_HALF); ctx.lineTo(TR_W, y + TR_HALF); ctx.stroke();
    });
    TR_COLS.forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x - TR_HALF, 0); ctx.lineTo(x - TR_HALF, TR_H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + TR_HALF, 0); ctx.lineTo(x + TR_HALF, TR_H); ctx.stroke();
    });
    ctx.setLineDash([9, 13]); ctx.strokeStyle = 'rgba(155,168,183,.28)';
    TR_ROWS.forEach(function (y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TR_W, y); ctx.stroke(); });
    TR_COLS.forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TR_H); ctx.stroke(); });
    ctx.setLineDash([]);
    for (var k = 0; k < 12; k++) {
      var p = trNodePos(k);
      ctx.fillStyle = '#0a1420'; ctx.fillRect(p.x - TR_HALF, p.y - TR_HALF, TR_HALF * 2, TR_HALF * 2);
      ctx.strokeStyle = '#22364b'; ctx.strokeRect(p.x - TR_HALF + .5, p.y - TR_HALF + .5, TR_HALF * 2 - 1, TR_HALF * 2 - 1);
    }
  }
  function trDrawSignals(ctx) {
    for (var k = 0; k < 12; k++) {
      var p = trNodePos(k);
      var vGreen = TR_SIGNALS[k].phase === 0, hGreen = TR_SIGNALS[k].phase === 1, d = 34;
      ctx.lineWidth = 3;
      ctx.strokeStyle = vGreen ? 'rgba(101,193,140,.85)' : 'rgba(224,108,117,.55)';
      ctx.beginPath(); ctx.moveTo(p.x - 14, p.y - d); ctx.lineTo(p.x + 14, p.y - d); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x - 14, p.y + d); ctx.lineTo(p.x + 14, p.y + d); ctx.stroke();
      ctx.strokeStyle = hGreen ? 'rgba(101,193,140,.85)' : 'rgba(224,108,117,.55)';
      ctx.beginPath(); ctx.moveTo(p.x - d, p.y - 14); ctx.lineTo(p.x - d, p.y + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + d, p.y - 14); ctx.lineTo(p.x + d, p.y + 14); ctx.stroke();
    }
  }
  function trDrawIncident(ctx) {
    if (!TR_SCENES[trafficState.scene].incident) return;
    var a = trNodePos(TR_BLOCK_A), b = trNodePos(TR_BLOCK_B);
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + TR_LANE;
    var pulse = 0.55 + Math.sin(trafficState.simTime * 5) * 0.25;
    ctx.strokeStyle = 'rgba(224,108,117,' + pulse + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - 6, my - 6); ctx.lineTo(mx + 6, my + 6);
    ctx.moveTo(mx + 6, my - 6); ctx.lineTo(mx - 6, my + 6);
    ctx.stroke();
  }
  function trDrawCars(ctx) {
    for (var k = 0; k < trafficState.cars.length; k++) {
      var c = trafficState.cars[k];
      var a = trNodePos(c.from), b = trNodePos(c.to);
      var dx = b.x - a.x, dy = b.y - a.y;
      var len = Math.hypot(dx, dy);
      var px = a.x + dx * c.t, py = a.y + dy * c.t;
      var nx = -dy / len, ny = dx / len;
      var off = TR_LANE * Math.sin(Math.PI * c.t);
      px += nx * off; py += ny * off;
      var ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(ang);
      ctx.globalAlpha = Math.max(0, c.alpha);
      var L = c.size, Wd = c.width;
      ctx.fillStyle = c.bus ? '#55C7D8' : '#F2B84B';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-L / 2, -Wd / 2, L, Wd, 2.5);
      else ctx.rect(-L / 2, -Wd / 2, L, Wd);
      ctx.fill();
      ctx.fillStyle = 'rgba(7,13,22,.55)';
      ctx.fillRect(-L / 2 + 3, -Wd / 2 + 2, 3, Wd - 4);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
  function trUpdateMetrics() {
    var n = trafficState.cars.length, sum = 0, stopped = 0;
    for (var k = 0; k < n; k++) {
      sum += trafficState.cars[k].v;
      if (trafficState.cars[k].v < 8) stopped++;
    }
    var avg = n ? sum / n : 0;
    var cutoff = trafficState.simTime - 30;
    while (trafficState.passages.length && trafficState.passages[0] < cutoff) trafficState.passages.shift();
    var mCars = $('#mCars'), mSpeed = $('#mSpeed'), mStop = $('#mStop'), mFlow = $('#mFlow');
    if (!mCars) return;
    mCars.textContent = n;
    mSpeed.innerHTML = Math.round(avg * TR_KMH) + '<small>km/h</small>';
    mStop.innerHTML = (n ? Math.round(stopped / n * 100) : 0) + '<small>%</small>';
    mFlow.innerHTML = (trafficState.passages.length * 2) + '<small>辆/分</small>';
  }
  function trStep(dt) {
    trafficState.simTime += dt;
    trUpdateSignals();
    trSpawnIfNeeded(dt);
    trUpdateCars(dt);
  }
  function trDraw() {
    if (!trafficCanvas) return;
    var ctx = trafficCanvas.getContext('2d');
    if (trafficCanvas.width !== TR_W * TR_DPR) {
      trafficCanvas.width = TR_W * TR_DPR;
      trafficCanvas.height = TR_H * TR_DPR;
      ctx.setTransform(TR_DPR, 0, 0, TR_DPR, 0, 0);
    }
    trDrawBackground(ctx); trDrawRoads(ctx); trDrawSignals(ctx); trDrawIncident(ctx); trDrawCars(ctx);
  }
  function trLoop(ts) {
    if (!trafficState.running) return;
    if (!trafficState.lastTs) trafficState.lastTs = ts;
    var dt = Math.min(0.05, (ts - trafficState.lastTs) / 1000);
    trafficState.lastTs = ts;
    if (!trafficState.paused) trStep(dt);
    trDraw();
    if (ts - trafficState.lastMetric > 400) {
      trafficState.lastMetric = ts;
      trUpdateMetrics();
    }
    trafficState.raf = requestAnimationFrame(trLoop);
  }
  function trStart() {
    if (!trafficCanvas || trafficState.running) return;
    trafficState.running = true;
    trafficState.lastTs = 0;
    trafficState.raf = requestAnimationFrame(trLoop);
  }
  function trStop() {
    trafficState.running = false;
    cancelAnimationFrame(trafficState.raf);
    trafficState.raf = 0;
  }
  function trApplyScene(name) {
    if (!TR_SCENES[name]) return;
    trafficState.scene = name;
    var cfg = TR_SCENES[name];
    var note = $('#trNote');
    if (note) note.textContent = cfg.note;
    $$('.tr-seg-btn').forEach(function (b) { b.classList.toggle('is-on', b.dataset.scene === name); });
    var guard = 0;
    while (trafficState.cars.length < cfg.target && guard < 80) { trAddCar(); guard++; }
    if (trafficState.cars.length > cfg.target + 6) {
      for (var k = trafficState.cars.length - 1; k >= cfg.target + 6; k--) trRemoveCar(k);
    }
    trafficState.spawnAcc = 0;
  }
  $$('.tr-seg-btn').forEach(function (b) {
    b.addEventListener('click', function () { trApplyScene(b.dataset.scene); tick(620); });
  });
  if ($('#trToggle')) $('#trToggle').addEventListener('click', function () {
    trafficState.paused = !trafficState.paused;
    $('#trToggle').textContent = trafficState.paused ? '继续' : '暂停';
    tick(600);
  });
  if ($('#trReset')) $('#trReset').addEventListener('click', function () {
    trafficState.cars.length = 0;
    trafficState.passages.length = 0;
    trafficState.simTime = 0;
    trafficState.paused = false;
    var btn = $('#trToggle'); if (btn) btn.textContent = '暂停';
    for (var k = 0; k < TR_SIGNALS.length; k++) {
      TR_SIGNALS[k].phase = k % 2;
      TR_SIGNALS[k].until = 5 + (k * 1.7) % 7;
    }
    trApplyScene('base');
    trUpdateMetrics();
    trDraw();
    tick(660);
  });
  if (trafficCanvas) {
    var tctx = trafficCanvas.getContext('2d');
    trafficCanvas.width = TR_W * TR_DPR;
    trafficCanvas.height = TR_H * TR_DPR;
    tctx.setTransform(TR_DPR, 0, 0, TR_DPR, 0, 0);
    trApplyScene('base');
    trUpdateMetrics();
    trDraw();
  }

  /* ---------- P6 四级供应 ---------- */
  var TIERS = {
    1: { k: '链主 / 整车企业', r: '把整车的架构、标准、质量和交付节奏定下来，对最终产品负责。', f: '架构判断失误，或一次召回把整条链拖进停摆。' },
    2: { k: '一级 / 系统供应商', r: '把电池、电驱、座舱、底盘做成可交付的系统，按整车的要求验证。', f: '整车压价挤压研发，或技术路线突变让产线白投。' },
    3: { k: '二级 / 部件与材料', r: '提供电芯、芯片、传感器、结构件和软件模块，是链条里最容易断的一层。', f: '单点断供、良率波动、上游材料涨价。' },
    4: { k: '三级 / 材料与装备', r: '提供钢材、铝材、化工、机床和工业软件，决定整条链的成本与工艺上限。', f: '出口管制、长周期验证、基础能力被卡。' }
  };
  $$('.tier').forEach(function (el) {
    el.addEventListener('click', function () {
      var n = +el.dataset.tier;
      $$('.tier').forEach(function (t) { t.classList.toggle('is-on', t === el); });
      var d = TIERS[n];
      $('#tierReadout').innerHTML =
        '<p class="tr-k">' + d.k + '</p>' +
        '<p class="tr-role">' + d.r + '</p>' +
        '<p class="tr-fear"><span>它最怕</span>' + d.f + '</p>';
      tick(700);
    });
  });

  /* ---------- P8 效率与韧性 ---------- */
  var MODES = {
    lean: {
      status: '当前：单一来源，零缓冲。一次断供，整条链停。',
      warn: true,
      list: ['单一来源，价格最低', '零库存，现金占用最少', '关键件断供 → 整线等待']
    },
    buffer: {
      status: '当前：双源 + 缓冲。断供仍会发生，但链条能接上。',
      warn: false,
      list: ['双源供应，单价略高', '关键件留 2–3 周缓冲', '断供 → 切换备份，交付延后而非停摆']
    }
  };
  $$('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var mode = b.dataset.mode;
      $$('.mode-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      $('#chainDemo').dataset.mode = mode;
      var d = MODES[mode];
      var st = $('#chainStatus');
      st.textContent = d.status;
      st.classList.toggle('is-warn', d.warn);
      $('#modeList').innerHTML = d.list.map(function (t) { return '<li>' + t + '</li>'; }).join('');
      tick(620);
    });
  });

  /* ---------- P10 四道门 ---------- */
  $$('.gate').forEach(function (g) {
    g.addEventListener('click', function () {
      g.classList.toggle('is-open');
      var open = $$('.gate.is-open').length;
      $('#gateFill').style.width = (open * 25) + '%';
      var note = $('#gateNote');
      if (open === 4) {
        note.textContent = '四道门都过了，才谈得上量产。但过闸不等于无风险：边界、责任和运营仍在门外。';
        note.classList.add('is-done');
      } else {
        note.textContent = '已打开 ' + open + ' / 4 道。剩下的门，任何一道关着，都上不了规模。';
        note.classList.remove('is-done');
      }
      tick(720);
    });
  });

  /* ---------- P12 数据卡 ---------- */
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function runCounters(root) {
    $$('[data-count]', root).forEach(function (el) {
      var target = parseFloat(el.dataset.count);
      var dec = +(el.dataset.dec || 0);
      var t0 = null;
      var dur = 1100;
      el.textContent = fmtNum(0, dec);
      function frame(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        el.textContent = fmtNum(target * easeOut(p), dec);
        if (p < 1) requestAnimationFrame(frame);
        else el.textContent = fmtNum(target, dec);
      }
      requestAnimationFrame(frame);
    });
  }
  $$('.dcard').forEach(function (c) {
    c.addEventListener('click', function () { c.classList.toggle('is-flipped'); });
  });

  /* ---------- P13 四个不等于 ---------- */
  $$('.neq-row').forEach(function (r) {
    r.addEventListener('click', function () { r.classList.toggle('is-on'); });
  });

  /* ---------- P14 机制 ---------- */
  $$('.mech').forEach(function (m) {
    m.addEventListener('click', function () {
      var open = m.classList.contains('is-open');
      $$('.mech').forEach(function (x) { x.classList.remove('is-open'); });
      if (!open) m.classList.add('is-open');
      tick(640);
    });
  });

  /* ---------- P18 谢幕 ---------- */
  var depart = $('#depart');
  function playDepart() {
    if (!depart) return;
    depart.classList.remove('is-playing');
    void depart.offsetWidth;
    depart.classList.add('is-playing');
  }
  if ($('#btnDepart')) $('#btnDepart').addEventListener('click', playDepart);

  /* ---------- 浮层 / 节目单 ---------- */
  var rundown = $('#rundown');
  var overlayOpen = false;
  function buildRundown() {
    var list = $('#rundownList');
    list.innerHTML = slides.map(function (s, i) {
      return '<button class="rd-row' + (s.dataset.kind === 'act' ? ' is-act' : '') + '" type="button" data-i="' + i + '">' +
        '<span class="rd-t">' + mmss(starts[i]) + '</span>' +
        '<span class="rd-p">' + (s.dataset.p || '—') + '</span>' +
        '<span class="rd-owner">' + (s.dataset.owner || '') + '</span>' +
        '<span class="rd-title">' + (s.dataset.title || '') + '</span>' +
        '<span class="rd-sec">' + (s.dataset.sec || 0) + 's</span>' +
        '</button>';
    }).join('');
    $$('.rd-row', list).forEach(function (row) {
      row.addEventListener('click', function () {
        go(+row.dataset.i);
        closeOverlay();
      });
    });
  }
  function updateRundownCurrent() {
    $$('.rd-row').forEach(function (row) {
      row.classList.toggle('is-now', +row.dataset.i === idx);
    });
  }
  function updateCue() {
    var s = slides[idx];
    if (!$('#cuePage')) return;
    $('#cuePage').textContent = s.dataset.p || '转场';
    $('#cueTitle').textContent = s.dataset.title || '';
    $('#cueOwner').textContent = s.dataset.owner || '—';
    $('#cueSec').textContent = (s.dataset.sec || 0) + ' 秒';
    $('#cueLine').textContent = s.dataset.cue || '—';
    $('#cueNext').textContent = s.dataset.next || '—';
  }
  function openOverlay(tab) {
    overlayOpen = true;
    rundown.hidden = false;
    clearTimeout(idleTimer);
    app.classList.remove('is-idle');
    switchTab(tab || 'list');
    updateCue();
    updateRundownCurrent();
    var now = $('.rd-row.is-now');
    if (now && now.scrollIntoView) now.scrollIntoView({ block: 'center' });
  }
  function closeOverlay() {
    overlayOpen = false;
    rundown.hidden = true;
    wake();
  }
  function switchTab(name) {
    $$('.ov-tab').forEach(function (t) { t.classList.toggle('is-on', t.dataset.tab === name); });
    $$('.ov-pane').forEach(function (p) { p.classList.toggle('is-on', p.dataset.pane === name); });
  }
  $$('.ov-tab').forEach(function (t) {
    t.addEventListener('click', function () { switchTab(t.dataset.tab); });
  });
  $('#btnRundown').addEventListener('click', function () { openOverlay('list'); });
  $('#btnSources').addEventListener('click', function () { openOverlay('sources'); });
  $('#btnCloseRundown').addEventListener('click', closeOverlay);
  rundown.addEventListener('click', function (e) { if (e.target === rundown) closeOverlay(); });

  /* ---------- 计时器 ---------- */
  var timerTotal = 20 * 60;
  var timerLeft = timerTotal;
  var timerRunning = false;
  var timerId = null;
  function renderTimer() {
    var el = $('#timerValue');
    el.textContent = mmss(timerLeft);
    el.classList.toggle('is-over', timerLeft <= 0);
    var clock = $('#chromeClock');
    if (timerRunning || timerLeft < timerTotal) {
      clock.hidden = false;
      clock.textContent = (timerLeft <= 0 ? '超时 ' : '') + mmss(Math.abs(timerLeft));
      clock.style.color = timerLeft <= 0 ? '#E06C75' : '';
    } else {
      clock.hidden = true;
    }
  }
  function startTimer() {
    if (timerRunning) {
      clearInterval(timerId); timerId = null; timerRunning = false;
      $('#btnTimer').textContent = '继续计时';
      return;
    }
    if (timerLeft <= 0) timerLeft = timerTotal;
    timerRunning = true;
    $('#btnTimer').textContent = '暂停计时';
    timerId = setInterval(function () {
      timerLeft--;
      renderTimer();
      if (timerLeft === 0) {
        clearInterval(timerId); timerId = null; timerRunning = false;
        $('#btnTimer').textContent = '重新计时';
        toast('20 分钟到。该收尾了。');
      }
    }, 1000);
    renderTimer();
  }
  $('#btnTimer').addEventListener('click', startTimer);
  $('#btnTimerReset').addEventListener('click', function () {
    clearInterval(timerId); timerId = null; timerRunning = false;
    timerLeft = timerTotal;
    $('#btnTimer').textContent = '开始计时';
    renderTimer();
  });
  renderTimer();

  /* ---------- 键盘 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (rundown.hidden === false) {
      if (k === 'Escape') { closeOverlay(); e.preventDefault(); }
      return;
    }
    if (k === 'ArrowRight' || k === 'PageDown') { next(); e.preventDefault(); return; }
    if (k === 'ArrowLeft' || k === 'PageUp') { prev(); e.preventDefault(); return; }
    if (k === ' ') {
      e.preventDefault();
      next();
      return;
    }
    if (k === 'Home') { go(0); e.preventDefault(); return; }
    if (k === 'End') { go(slides.length - 1); e.preventDefault(); return; }
    var low = k.toLowerCase();
    if (low === 'o') { openOverlay('list'); e.preventDefault(); return; }
    if (low === 's') { openOverlay('sources'); e.preventDefault(); return; }
    if (low === 'm') {
      soundOn = !soundOn;
      toast(soundOn ? '声音：开（极轻的翻页提示音）' : '声音：已静音');
      return;
    }
    if (low === 'f') {
      if (!document.fullscreenElement) {
        var r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        if (r && r.catch) r.catch(function () { toast('浏览器拒绝了全屏，请按 F11'); });
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      return;
    }
    if (low === 'r' && slides[idx].id === 'p19') { playDepart(); return; }
    if (slides[idx].id === 'p3') {
      if (p3Mode === 'systems') {
        if (k >= '1' && k <= '7') { tdSelect(TD_ORDER[+k - 1], true); return; }
        if (k === '0') { tdClear(); return; }
      } else {
        if (k >= '1' && k <= '5') { selectLayer(+k); return; }
        if (k === '7') { setP3View('systems'); return; }
        if (k === '0') { clearSolo(); return; }
      }
    }
    if (k === 'Escape') { closeOverlay(); }
  });

  /* ---------- 鼠标 / 静场 ---------- */
  var idleTimer = null;
  var idleArmed = false;
  function wake() {
    app.classList.remove('is-idle');
    clearTimeout(idleTimer);
    if (idleArmed && !overlayOpen) {
      idleTimer = setTimeout(function () { app.classList.add('is-idle'); }, 5000);
    }
  }
  ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { idleArmed = true; wake(); }, { passive: true });
  });
  wake();

  /* ---------- 鼠标滚轮 / 点击翻页 ---------- */
  var wheelLock = false;
  window.addEventListener('wheel', function (e) {
    if (!rundown.hidden) return;
    if (e.ctrlKey || e.metaKey) return;
    if (wheelLock) return;
    if (Math.abs(e.deltaY) < 12 && Math.abs(e.deltaX) < 12) return;
    e.preventDefault();
    wheelLock = true;
    setTimeout(function () { wheelLock = false; }, 720);
    if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      if (e.deltaY > 0) next(); else prev();
    } else if (e.deltaX > 0) {
      next();
    } else {
      prev();
    }
  }, { passive: false });

  stage.addEventListener('click', function (e) {
    if (!rundown.hidden) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('button,a,input,select,textarea,canvas')) return;
    if (t.closest('svg') && t.closest('.td-svg')) return;
    if (window.getSelection && String(window.getSelection()).trim()) return;
    next();
  });

  /* ---------- 触屏滑动 ---------- */
  var touchX = null;
  document.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) { if (dx < 0) next(); else prev(); }
    touchX = null;
  }, { passive: true });

  /* ---------- 初始化 ---------- */
  buildRundown();
  // 深链接仅用于检查；翻页后自动清除，刷新回到 P1
  (function initFromHash() {
    var h = (location.hash || '').replace('#', '').toLowerCase();
    slides.forEach(function (s) { s.classList.remove('is-active'); });
    if (!h) { slides[0].classList.add('is-active'); updateChrome(); onEnter(slides[0]); return; }
    var i = slides.findIndex(function (s) { return (s.id || '').toLowerCase() === h || (s.dataset.p || '').toLowerCase() === h; });
    if (i > -1) { idx = i; slides[i].classList.add('is-active'); updateChrome(); onEnter(slides[i]); }
    else { slides[0].classList.add('is-active'); updateChrome(); onEnter(slides[0]); }
  })();

  window.__deck = { go: go, next: next, prev: prev, totalSec: totalSec };
})();
