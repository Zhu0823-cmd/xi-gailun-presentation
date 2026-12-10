(() => {
  'use strict';

  const stations = [
  {
    "short": "开场",
    "code": "走进智能工厂",
    "chapter": "雄安样本",
    "title": [
      "从一辆车",
      "看一座未来之城"
    ],
    "conclusion": "借一条流水线，看制造能力怎样形成，也看它如何进入雄安。",
    "keywords": [
      "战略定力",
      "产业体系",
      "绿色发展",
      "雄安样本"
    ],
    "caption": "前方是材料与骨架工位，钢板将从这里进入成形工序。",
    "notes": "现在，屏幕上还没有一辆完整的汽车。我们看到的是一条等待启动的流水线。接下来，车身、能源系统、电子感知系统、座舱和软件将依次完成组装。但我不准备逐个介绍零件，而是借这条流水线讨论：为什么中国能够规模化制造智能汽车？这种能力又为什么与雄安有关？"
  },
  {
    "short": "材料与骨架",
    "code": "材料与骨架",
    "chapter": "战略定力 01/03",
    "title": [
      "规划先行",
      "制度供给"
    ],
    "conclusion": "先把方向和规则定清楚，技术才有落点。",
    "keywords": [],
    "caption": "板材在模具中成形，骨架分组进入夹具，再依次连接、检测。",
    "notes": "第一，是战略定力和制度供给。智能汽车不是某一家企业突然做出的产品。新能源汽车、智能网联、绿色交通和数字基础设施长期被放在国家发展战略中推进，企业才敢持续投入研发，产业链才有时间完成积累。"
  },
  {
    "short": "绿色涂装",
    "code": "绿色涂装",
    "chapter": "战略定力 01/03",
    "title": [
      "数字城市",
      "同步建设"
    ],
    "conclusion": "雄安不是先建满城市再补智能，而是规划与建设同步推进。",
    "keywords": [],
    "caption": "喷涂轨迹沿机盖、溜背车顶、车门和后翼子板变化。",
    "notes": "雄安同样体现了这种长期主义：它不是先把城市建满，再补智能系统，而是坚持数字城市与现实城市同步规划、同步建设。无论是造一辆车，还是建一座城，先把方向和规则定清楚，后面的技术才有落点。"
  },
  {
    "short": "能源合装",
    "code": "能源合装",
    "chapter": "产业体系 02/03",
    "title": [
      "完整产业链",
      "系统竞争"
    ],
    "conclusion": "整车竞争背后，是产业链、供应链和创新链的协同。",
    "keywords": [],
    "caption": "先定位与紧固电池，再装电机、电控、高压线束、充电接口和冷却回路。",
    "notes": "第二，是完整产业体系。屏幕上每一个工位背后，都不只是一个零件。车身连接材料和装备，电池连接能源和化工，传感器连接芯片和算法，座舱连接软件和通信，检测下线连接标准和质量体系。智能汽车的竞争，表面上是整车竞争，实质上是产业链、供应链和创新链的系统竞争。"
  },
  {
    "short": "电子与感知",
    "code": "电子与感知",
    "chapter": "产业体系 02/03",
    "title": [
      "研发转化",
      "场景检验"
    ],
    "conclusion": "工厂解决能不能造出来，雄安检验能不能真正用好。",
    "keywords": [],
    "caption": "摄像头、激光雷达、毫米波雷达和整车线束汇入控制器与芯片。",
    "notes": "雄安承接北京非首都功能，集聚总部、科研机构和创新企业，也是在把研发、转化和应用连接起来。工厂解决“能不能造出来”，雄安这样的城市场景则进一步检验“造出来以后能不能真正用好”。"
  },
  {
    "short": "座舱总装",
    "code": "座舱总装",
    "chapter": "绿色发展 03/03",
    "title": [
      "汽车进入",
      "城市能源系统"
    ],
    "conclusion": "车辆、道路调度与公共交通将被纳入城市整体运行。",
    "keywords": [],
    "caption": "座舱和玻璃先就位，前后灯组点亮后，四条通道同步送轮并紧固，最后检查车门间隙。",
    "notes": "第三，是绿色发展。雄安规划强调绿色低碳，智能汽车也把电动化、轻量化和能源管理结合起来。汽车不再只是消耗能源的交通工具，而开始成为城市能源系统的一部分。未来，车辆什么时候充电、道路如何调度、公共交通如何组织，都可以被纳入城市的整体运行。"
  },
  {
    "short": "激活与检测",
    "code": "激活与检测",
    "chapter": "总结交棒",
    "title": [
      "造出来之后",
      "还要真正智能"
    ],
    "conclusion": "流水线展示中国制造业向高端化、智能化、绿色化升级。",
    "keywords": [],
    "caption": "启动操作系统和座舱，接通融合与数据链路，复核 OTA 状态和整车检测。",
    "notes": "所以，这条流水线展示的不只是机器代替人工。它展示的是中国制造业向高端化、智能化、绿色化升级的过程，也展示了新质生产力如何从政策、产业和技术中生长出来。到这里，汽车已经制造完成。但“造出来”还不等于“智能”。它的眼睛、大脑、心脏和神经系统分别在哪里？接下来，我们把这辆车拆开。"
  }
];

  const references = [
    ['SU7 model by s1657270997, Sketchfab, CC-BY-4.0', 'SU7 三维模型', '工艺演示适配包括灯组分离、独立车轮、车门铰链和材质调整。', 'https://sketchfab.com/3d-models/su7-7296a91633d74c6eb113010e2ed75eda', 'https://creativecommons.org/licenses/by/4.0/'],
    ['国务院办公厅 · 2020-11-02 公布（2020-10-20 印发）', '《新能源汽车产业发展规划（2021—2035 年）》', '2021—2035 年国家产业规划，覆盖技术创新、跨行业产业协作、充换电基础设施及汽车与能源、交通的融合。', 'https://app.www.gov.cn/govdata/gov/202011/02/464401/article.html'],
    ['中共河北省委、河北省人民政府 · 2018-04（河北省文化和旅游厅 2018-04-23 刊载）', '《河北雄安新区规划纲要》', '规划期限至 2035 年。第七章第三节提出起步区两项规划目标：绿色交通出行比例 90%，公共交通占机动化出行比例 80%。第五、八章涉及疏解、创新布局及数字城市建设。', 'https://whly.hebei.gov.cn/c/2018-04-23/557401.html'],
    ['国家数据局 · 2024-12-31', '河北雄安新区数字孪生城市建设案例', '雄安全域的 CIM 平台覆盖 1770 平方公里城市二三维模型。城市综合数据平台当时汇聚公共数据 290.10 亿条，屏幕概写为超百亿条。', 'https://www.nda.gov.cn/sjj/ywpd/szsh/1231/20241231103149442646551_pc.html'],
    ['河北日报 · 2026-10-03（中国雄安官网刊载）', '数字道路巡检记', '雄安新区累计建成 500 余公里数字道路。智慧灯杆配套信号灯、摄像机、雷达、诱导屏等设备总量超过 2 万套，统计单位为设备套数。', 'https://www.xiongan.gov.cn/20261003/ccdd38e81f934bae81bd9faef8f5ea6f/c.html'],
    ['河北日报客户端 · 2026-06-23（环渤海新闻网刊载）', '聚焦新能源和智能网联汽车产业链，京津冀将强化18个产业链“卡点”攻关', '报道引述河北省工信厅，京津冀三地攻关覆盖 18 个产业链“卡点”。另述雄安新区智能网联汽车截至报道时累计测试里程超过 130 万公里。', 'https://news.huanbohainews.com.cn/2026-06/23/content_50532850.html'],
    ['新华网客户端 · 2026-09-28（中国雄安官网刊载）', '雄安新区央企总部加速集聚 科创资源加快落地', '截至报道时，央企在雄安新区累计设立各类机构超过 400 家，统计对象包含各类机构。', 'https://www.xiongan.gov.cn/20260928/3ce216bce1784a16a93833ce093d1408/c.html'],
    ['河北日报 · 2026-10-14（中国雄安官网刊载）', '雄安新区打造自主创新和原始创新重要策源地', '统计范围为雄安新区中关村科技园，口径为自揭牌以来累计落户的科技创新企业，报道时近 400 家。', 'https://www.xiongan.gov.cn/20261014/d9bfcd8bc69549c28bd569938246ca3b/c.html'],
    ['新华社 · 2025（国家发展改革委刊载）', '北京非首都功能疏解标志性项目取得重要进展', '援引国家发展改革委发布的阶段性进展，涉及央企总部入驻、高校项目和公共服务机构建设。', 'https://www.ndrc.gov.cn/fggz/202510/t20251011_1400901_ext.html'],
    ['中国雄安官网 · 2025', '第三届雄安未来之城场景汇新闻发布会实录', '发布会实录，涉及创新团队和企业集聚、科研成果转化以及技术应用场景。道路测试与示范应用另见 2022 年官方报道。', 'https://www.xiongan.gov.cn/20251224/f68a983c81434ea8a30f0c6eb22bc802/c.html', null, [
      ['中国雄安官网 · 2022｜智能网联汽车道路测试与示范应用', 'https://www.xiongan.gov.cn/2022-04/10/c_1211635100.htm'],
    ]],
  ];

  const stationStats = [
    [
      ['road', '500+', '公里', '已建成数字道路', '雄安新区累计 · 2026 年报道'],
      ['lamp', '2 万+', '套', '智慧灯杆相关设备', '雄安新区设备总量 · 2026 年报道'],
    ],
    [],
    [
      ['city', '1770', '平方公里', '全域数字孪生模型', '雄安 CIM 平台 · 2024 年'],
      ['data', '超百亿', '条', '汇聚城市公共数据', '雄安城市综合数据平台 · 2024 年'],
    ],
    [['chain', '18', '个', '京津冀智能网联汽车产业链“卡点”攻关覆盖', '三地产业链 · 2026 年报道']],
    [
      ['office', '超 400', '家', '央企在雄安设立各类机构', '雄安新区累计 · 2026 年报道'],
      ['lab', '近 400', '家', '雄安新区中关村科技园累计落户科技创新企业', '园区累计 · 2026 年报道'],
    ],
    [],
    [['test', '130 万+', '公里', '雄安智能网联汽车累计测试里程', '道路测试 · 2026 年报道']],
  ];

  const infoIcons = {
    3: [['material','材料'],['equipment','装备'],['battery','电池'],['chip','芯片'],['software','软件'],['standard','标准']],
    5: [['bus','公交'],['bike','自行车'],['walk','步行'],['charge','充电']],
    6: [['high','高端化'],['chip','智能化'],['leaf','绿色化']],
  };

  const id = name => document.getElementById(name);
  const projection = id('projection');
  const canvas = id('factory-view');
  const scenes = window.createFactoryScene(canvas);
  const {program,duration,assemblyPoint,timeAtValue,valueAtTime,quintic}=window.factoryAssembly;
  const action = id('action');
  const drawer = id('drawer');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const timelineNav = id('timeline');
  const storyPanel = document.querySelector('.story');
  const menu = id('presentation-menu');
  const params = new URLSearchParams(location.search);
  let stage = 0;
  let travelTarget = null;
  const queued = [];
  let release = false;
  let value = 0;
  let captionOn = false;
  let detailsOn = false;
  let chapterPending = false;
  let reduced = motionPreference.matches;
  let manualReduction = false;
  let effectFrame = 0;
  let effectRunning = false;
  let seeking = false;
  let formerFocus;
  let completed = new Set();
  let arrivalEffect = null;
  let completionSweep = null;
  let storyDirection = 1;
  let storyTimer = 0;

  function clearStoryMotion() {
    clearTimeout(storyTimer);
    storyTimer = 0;
    if (storyPanel) delete storyPanel.dataset.storyState;
  }

  function exitStory(direction) {
    if (!storyPanel || !cuesCanMove()) return;
    clearTimeout(storyTimer);
    storyDirection = direction < 0 ? -1 : 1;
    storyPanel.style.setProperty('--story-dir', String(storyDirection));
    delete storyPanel.dataset.storyState;
    void storyPanel.offsetWidth;
    storyPanel.dataset.storyState = 'exit';
  }

  function enterStory(direction) {
    if (!storyPanel) return;
    clearTimeout(storyTimer);
    if (!cuesCanMove()) {
      delete storyPanel.dataset.storyState;
      return;
    }
    if (direction !== undefined) storyDirection = direction < 0 ? -1 : 1;
    storyPanel.style.setProperty('--story-dir', String(storyDirection));
    delete storyPanel.dataset.storyState;
    void storyPanel.offsetWidth;
    storyPanel.dataset.storyState = 'enter';
    storyTimer = setTimeout(() => {
      if (storyPanel.dataset.storyState === 'enter') delete storyPanel.dataset.storyState;
    }, 860);
  }

  function text(tag, content, className) {
    const node = document.createElement(tag);
    node.textContent = content;
    if (className) node.className = className;
    return node;
  }

  const timeline = stations.map((station, i) => {
    const item = document.createElement('button');
    item.type = 'button';
    const face=text('span','','station-face');
    const mark=text('span','✓','station-check');
    const sweep=text('span','','station-sweep');
    mark.setAttribute('aria-hidden','true');
    sweep.setAttribute('aria-hidden','true');
    face.append(text('span',station.short,'station-name'),mark,sweep);
    item.append(face);
    item.setAttribute('aria-label', station.short);
    item.addEventListener('click', () => go(i,true));
    timelineNav.append(item);
    return item;
  });

  function stopCueEffects() {
    arrivalEffect?.cancel();
    arrivalEffect = null;
    completionSweep?.cancel();
    completionSweep = null;
  }

  function cuesCanMove() {
    return !reduced && !motionPreference.matches && !document.hidden;
  }

  function cueArrival(button) {
    stopCueEffects();
    if (!cuesCanMove()) return;
    const land=button.querySelector('.station-face').animate([
      {transform:'translateY(0)'}, {transform:'translateY(-2px)',offset:.45}, {transform:'translateY(0)'},
    ],{duration:380,easing:'ease-out'});
    arrivalEffect=land;
    land.onfinish=()=>{if(arrivalEffect===land)arrivalEffect=null;};
  }

  function cueCompletion(button) {
    completionSweep?.cancel();
    if (!cuesCanMove()) return;
    const sweep=button.querySelector('.station-sweep').animate([
      {transform:'translateX(-108%)',opacity:0},
      {opacity:.45,offset:.22},
      {transform:'translateX(100%)',opacity:0},
    ],{duration:540,easing:'ease-out'});
    completionSweep=sweep;
    sweep.onfinish=()=>{if (completionSweep===sweep) completionSweep=null;};
  }

  document.addEventListener('visibilitychange',()=>{
    document.documentElement.toggleAttribute('data-page-hidden',document.hidden);
    if(document.hidden)stopCueEffects();
  });

  const completion = [
    '', '骨架复核完成', '清漆成膜', '动力与冷却回路已接通',
    '感知系统标定完成', '座舱、灯组与四轮已合装', '整车检测完成 · 车辆下线',
  ];
  function updateEffect() {
    const done=value>=1;
    const moving=travelTarget!==null;
    const index=navigationIndex();
    const exiting=stage===6&&value>=.77&&!moving&&!seeking;
    const effectiveRelease=release||(stage===6&&value>=.77);
    scenes.set({index:stage,value,reduced,release:effectiveRelease,seeking,playing:effectRunning,details:detailsOn});
    action.style.setProperty('--amount',`${effectRunning||(!done&&value>0)?Math.round(value*100):0}%`);
    projection.dataset.finale=String(exiting&&done);
    projection.dataset.playback=moving?'travel':seeking?'seek':effectRunning?'play':done?'complete':stage>0?'pause':'ready';
    const icon=effectRunning&&!moving?'pause':moving||done||stage===0?'next':'play';
    id('action-icon').setAttribute('href',`#i-${icon}`);
    const label=moving?`前往${stations[travelTarget].short}`:
      seeking?'工序定位中':effectRunning?'暂停演示':done?(stage===6?'进入汽车拆解':`下一站 · ${stations[stage+1].short}`):
      stage===0?'进入流水线':'继续演示';
    const actionLabel=id('action-label');
    if(actionLabel.textContent!==label)actionLabel.textContent=label;
    const hint=stage===0&&!moving?'点击或按空格':moving&&queued.some(item=>item.index!==undefined)?
      `接着前往${stations[index].short}`:'';
    if(id('interaction-hint').textContent!==hint)id('interaction-hint').textContent=hint;
    const process=id('process');
    if(process.textContent!==completion[stage])process.textContent=completion[stage];
    process.hidden=!done||moving;
    id('process-caption').hidden=!captionOn||moving||exiting;

    const finale=exiting&&done;
    if(finale!==showFinale){
      showFinale=finale;
      renderStory();
      const handoff=id('handoff');
      const code=id('station-code');
      handoff.classList.remove('is-handoff-enter');
      code.classList.remove('is-code-pulse');
      if(showFinale&&cuesCanMove()){
        void handoff.offsetWidth;
        handoff.classList.add('is-handoff-enter');
        code.classList.add('is-code-pulse');
        if (window.SFX) SFX.play('engine');
      }
    }

    const controls=id('part-controls');
    controls.hidden=moving||stage===0||value===0||exiting;
    const replay=id('replay-part'), next=id('next-part');
    replay.textContent=index===2?'重演当前步':'重演当前件';
    next.textContent=index===2?'下一步':'下一部件';
    replay.disabled=seeking;
    next.disabled=seeking||!nextSegment(assemblyPoint(stage,value));
  }

  let showFinale=false;
  function infoIcon(name) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    const use=document.createElementNS(ns,'use');
    svg.setAttribute('class','info-icon');
    svg.setAttribute('aria-hidden','true');
    use.setAttribute('href',`#i-${name}`);
    svg.append(use);
    return svg;
  }

  function statCard([icon,value,unit,label,scope]) {
    const card=text('div','','info-card');
    const metric=text('p','','info-metric');
    metric.append(infoIcon(icon),text('strong',value),text('span',unit,'info-unit'));
    card.append(metric,text('p',label,'info-label'),text('p',scope,'info-scope'));
    return card;
  }

  function planTimeline() {
    const card=text('ol','','info-card info-plans');
    const local=text('li','','info-plan');
    const range=text('p','','info-period');
    range.append(text('strong','2018'),infoIcon('next'),text('strong','2035'),text('span','规划期限','info-scope'));
    const localCopy=text('div','');
    localCopy.append(range,text('p','《河北雄安新区规划纲要》','info-label'));
    local.append(infoIcon('file'),localCopy);
    const national=text('li','','info-plan');
    const nationalCopy=text('div','');
    nationalCopy.append(text('strong','2021—2035','info-period'),text('p','《新能源汽车产业发展规划》','info-label'));
    national.append(infoIcon('compass'),nationalCopy);
    card.append(local,national);
    return card;
  }

  function travelTargets() {
    const card=text('section','','info-card info-targets');
    const title=text('p','2018 年规划纲要 · 规划目标','info-scope');
    card.append(title);
    for(const [percent,label] of [[90,'起步区绿色交通出行比例'],[80,'起步区公共交通占机动化出行比例']]){
      const row=text('div','','info-target');
      const rail=text('div','','info-target-rail');
      rail.setAttribute('aria-hidden','true');
      rail.style.setProperty('--target-ratio',`${percent}%`);
      row.append(text('strong',`${percent}%`),text('span',label,'info-label'),rail);
      card.append(row);
    }
    return card;
  }

  function showStationInfo() {
    const panel=id('station-info');
    const items=[];
    if(stationStats[stage].length){
      const grid=text('div','','info-grid');
      grid.dataset.columns=stationStats[stage].length;
      grid.append(...stationStats[stage].map(statCard));
      items.push(grid);
    }
    if(stage===1)items.push(planTimeline());
    if(stage===5)items.push(travelTargets());
    if(infoIcons[stage]){
      const chain=text('ul','',stage===3?'info-icons info-chain':'info-icons');
      for(const [symbol,label] of infoIcons[stage]){
        const item=text('li','');
        item.append(infoIcon(symbol),text('span',label));
        chain.append(item);
      }
      items.push(chain);
    }
    panel.replaceChildren(...items);
  }

  function renderStory() {
    const station=stations[stage];
    id('station-code').textContent=showFinale?'整车下线':station.code;
    id('station-time').textContent=station.chapter;
    id('scene-title').replaceChildren(...station.title.map(part=>text('span',part)));
    id('conclusion').textContent=station.conclusion;
    id('keywords').replaceChildren(...station.keywords.map(word=>text('li',word)));
    id('keywords').hidden=!station.keywords.length;
    id('handoff').hidden=!showFinale;
  }

  function updateStation() {
    const changed=projection.dataset.scene!==String(stage);
    projection.dataset.scene=stage;
    renderStory();
    if(changed)showStationInfo();
    id('process-caption').querySelector('span').textContent=stations[stage].caption;
    timelineNav.style.setProperty('--station-step',stage);
    timeline.forEach((button,i)=>{
      if(i===stage)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    updateEffect();
    updateNavigation();
    if(changed){
      enterStory(storyDirection);
      cueArrival(timeline[stage]);
    }
  }

  function stopEffect() {
    cancelAnimationFrame(effectFrame);
    effectRunning = false;
    seeking = false;
  }

  function navigationIndex() {
    return queued.findLast(item=>item.index!==undefined)?.index ?? travelTarget ?? stage;
  }

  function enqueue(intent) {
    queued.push(intent);
    updateEffect();
    updateNavigation();
    id('announcement').textContent=`已排队 ${queued.length} 项操作。`;
  }

  function drain() {
    while(travelTarget===null&&!seeking&&queued.length){
      const intent=queued.shift();
      if(intent.reset)reset();
      else if(intent.index!==undefined)go(intent.index,intent.moveFocus);
    }
  }

  function updateNavigation() {
    const moving=travelTarget!==null;
    const ready=canvas.dataset.modelReady==='true';
    projection.dataset.moving=String(moving);
    action.disabled=moving||seeking||chapterPending||!ready;
    timeline.forEach((button,i)=>{
      button.disabled=!ready;
      button.dataset.complete=String(completed.has(i));
      button.dataset.target=String(i===travelTarget);
      button.dataset.queued=String(queued.some(intent=>intent.index===i));
    });
  }
  canvas.addEventListener('factory-model-ready',updateNavigation);

  function go(index, moveFocus = false) {
    if (canvas.dataset.modelReady!=='true'||index < 0 || index >= stations.length) return;
    if (travelTarget!==null||seeking) {
      if(index!==navigationIndex())enqueue({index,moveFocus});
      return;
    }
    if (index===stage) return;
    if (window.SFX) SFX.play('whoosh');
    stopEffect();
    exitStory(index > stage ? 1 : -1);
    travelTarget=index;
    updateEffect();
    updateNavigation();
    scenes.travel(index,reduced,() => {
      stage=index;
      release=false;
      value=0;
      travelTarget=null;
      updateStation();
      drain();
      if (travelTarget!==null) return;
      if (moveFocus && !drawer.open) id('scene-title').focus({preventScroll:true});
      // Travel has ended. The runtime renders this arrival before the next assembly frame.
      if (stage!==0) {
        animateEffect();
        id('announcement').textContent=`已到达${stations[stage].short}，${stage===2?'涂装':'组装'}演示已自动开始。按空格暂停。`;
      } else {
        id('announcement').textContent='已回到开场。';
      }
    });
  }

  function reset() {
    if(travelTarget!==null||seeking) {enqueue({index:0,reset:true});return;}
    stopEffect();
    const finish=()=>{
      completed=new Set();
      stage=0;
      travelTarget=null;
      release=false;
      value=0;
      updateStation();
      id('announcement').textContent='已回到开场，工位与组装进度已重置。';
      drain();
    };
    if(stage===0) {finish();return;}
    exitStory(-1);
    travelTarget=0;
    updateEffect();
    updateNavigation();
    scenes.travel(0,reduced,finish);
  }

  function setValue(next) {
    value = Math.max(0, Math.min(1, next));
    updateEffect();
  }

  function complete() {
    effectRunning = false;
    completed.add(stage);
    setValue(1);
    updateNavigation();
    cueCompletion(timeline[stage]);
    if (window.SFX) SFX.play('check');
    id('announcement').textContent = stage === 6 ? '整车检测完成。下一站，拆开这辆车。' : `${stations[stage].short}工序已完成。`;
  }

  function animateEffect(){
    effectRunning=true;
    if (window.SFX) {
      var cueMap = { 1: 'weld', 2: 'spray', 3: 'wrench', 4: 'scanBeep', 5: 'clunk', 6: 'scanBeep' };
      SFX.play(cueMap[stage] || 'clunk');
    }
    release=stage===6;
    const initial=timeAtValue(stage,value);
    const started=performance.now();
    updateEffect();
    const tick=now=>{
      const time=initial+(now-started)/1000;
      if(time>=duration(stage)){complete();return;}
      setValue(valueAtTime(stage,time));
      effectFrame=requestAnimationFrame(tick);
    };
    effectFrame=requestAnimationFrame(tick);
  }

  function nextSegment(point) {
    return program[stage].slice(point.step+1).find(part=>
      part.start>(point.segment?.start??-1)&&(part.id||stage===2||stage===6));
  }

  function seek(segment,play=true) {
    if(!segment||seeking||travelTarget!==null)return;
    stopEffect();
    const initial=value;
    const goal=valueAtTime(stage,segment.start);
    if(Math.abs(initial-goal)<1e-7) {if(play)animateEffect();return;}
    completionSweep?.cancel();
    completionSweep=null;
    seeking=true;
    const started=performance.now();
    const travelSeconds=Math.abs(timeAtValue(stage,goal)-timeAtValue(stage,initial));
    const parkedSeconds=scenes.beginSeek(initial,goal);
    const milliseconds=Math.max(reduced?420:1050,1875*(travelSeconds+parkedSeconds));
    updateEffect();
    updateNavigation();
    const tick=now=>{
      const amount=Math.min(1,(now-started)/milliseconds);
      setValue(initial+(goal-initial)*quintic(amount));
      if(amount<1) {effectFrame=requestAnimationFrame(tick);return;}
      seeking=false;
      updateEffect();
      updateNavigation();
      drain();
      if(play&&travelTarget===null)animateEffect();
    };
    effectFrame=requestAnimationFrame(tick);
  }

  function run() {
    if(action.disabled||menu.open)return;
    if(stage===0) { if (window.SFX) SFX.play('mechStart'); go(1,true);return; }
    if(effectRunning) {
      stopEffect();
      updateEffect();
      id('announcement').textContent='演示已暂停。按空格继续。';
      return;
    }
    if(value>=1){
      if (window.SFX) SFX.play('click');
      if(stage===6)chapter('next');
      else go(stage+1,true);
      return;
    }
    animateEffect();
    id('announcement').textContent='演示已继续。';
  }

  action.addEventListener('click',run);
  function partControl(command) {
    if(travelTarget!==null||seeking||stage===0||value===0||stage===6&&value>=.77)return;
    const point=assemblyPoint(stage,value);
    const current=point.segment?.id||stage===2||stage===6?point.segment:program[stage].slice(0,point.step).findLast(item=>item.id);
    const segment=command==='next-part'?nextSegment(point):current;
    if(segment){
      menu.open=false;
      action.focus({preventScroll:true});
      seek(segment);
    }
  }

  id('replay-part').addEventListener('click',()=>partControl('replay-part'));
  id('next-part').addEventListener('click',()=>partControl('next-part'));

  function openDrawer(title, content) {
    formerFocus = menu.open ? menu.querySelector('summary') : document.activeElement;
    menu.open=false;
    id('drawer-title').textContent = title;
    id('drawer-body').replaceChildren(...content);
    drawer.showModal();
    drawer.scrollTop = 0;
  }

  function showNotes() {
    const station = stations[stage];
    const content = [
      text('p', `${station.code}　${station.chapter}`, 'note-stage'),
      text('p', station.notes),
    ];
    openDrawer('讲者备注', content);
  }

  function showSources() {
    const list = document.createElement('ul');
    for (const [publisher, title, use, url, license, supporting] of references) {
      const item = document.createElement('li');
      const link = text('a', title);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(text('p', publisher), link, text('p', use));
      if(license) {
        const rights=text('a','CC BY 4.0 许可');
        rights.href=license;
        rights.target='_blank';
        rights.rel='noopener noreferrer';
        item.append(rights);
      }
      for (const [label, href] of supporting ?? []) {
        const supportingLink=text('a',label);
        supportingLink.href=href;
        supportingLink.target='_blank';
        supportingLink.rel='noopener noreferrer';
        const line=document.createElement('p');
        line.append(supportingLink);
        item.append(line);
      }
      list.append(item);
    }
    openDrawer('资料来源', [
      text('p', '本模块以 SU7 的外形和拆解页部件位置为参照，车间、设备、装配路线及检测均为教学示意。APEC 段承接上一章讨论。'),
      text('p', '产业数据按下列来源的日期和统计口径列示。'),
      list,
    ]);
  }

  async function chapter(direction) {
    if(chapterPending)return;
    const configured=params.get(direction)??projection.dataset[`${direction}Chapter`];
    const event=new CustomEvent('smart-auto-line:chapter',{
      bubbles:true,cancelable:true,detail:{direction,href:configured||null},
    });
    if(!projection.dispatchEvent(event))return;
    if(configured){
      chapterPending=true;
      updateNavigation();
      try {
        const url=new URL(configured,location.href);
        if(location.protocol==='file:'&&url.protocol==='file:'){location.assign(url.href);return;}
        if(['http:','https:'].includes(url.protocol)&&url.origin===location.origin){
          const response=await fetch(url,{method:'HEAD'});
          if(response.ok){location.assign(url.href);return;}
        }
      }catch{
        // The chapter may live on the presenter's separate deck.
      }
      chapterPending=false;
      updateNavigation();
    }
    if(direction==='next'){
      const handoff=id('handoff');
      handoff.classList.add('handoff-emphasis');
      handoff.focus({preventScroll:true});
      id('announcement').textContent='请切换到汽车拆解爆炸图。';
    }else openDrawer('上一章节 · APEC 报告',[text('p','切换到小组的 APEC 报告页面，即可回顾产业背景。')]);
  }

  window.addEventListener('pageshow',()=>{
    chapterPending=false;
    updateNavigation();
  });

  drawer.addEventListener('close',()=>formerFocus?.focus({preventScroll:true}));
  drawer.addEventListener('click',event=>{
    if(event.target===drawer&&event.clientX<drawer.getBoundingClientRect().left)drawer.close();
  });
  document.addEventListener('click',event=>{
    if(menu.open&&!menu.contains(event.target))menu.open=false;
  });
  id('captions').addEventListener('click',()=>{
    captionOn=!captionOn;
    id('captions').setAttribute('aria-pressed',String(captionOn));
    updateEffect();
  });
  id('details').addEventListener('click',()=>{
    detailsOn=!detailsOn;
    id('details').setAttribute('aria-pressed',String(detailsOn));
    updateEffect();
  });
  id('notes').addEventListener('click',showNotes);
  id('sources').addEventListener('click',showSources);
  id('reset').addEventListener('click',()=>{
    const confirm=text('button','确认重置','confirm-reset');
    confirm.type='button';
    confirm.addEventListener('click',()=>{
      drawer.close();
      reset();
    });
    openDrawer('重置流水线',[text('p','返回开场，并清除本次汇报的工位完成记录。'),confirm]);
  });
  id('previous-chapter').addEventListener('click',()=>chapter('previous'));

  function setMotion() {
    reduced=manualReduction||motionPreference.matches;
    if(!cuesCanMove()){stopCueEffects();clearStoryMotion();}
    id('motion').setAttribute('aria-pressed',String(reduced));
    id('motion').disabled=motionPreference.matches;
    document.documentElement.toggleAttribute('data-reduced-motion',reduced);
    updateEffect();
  }
  id('motion').addEventListener('click',()=>{
    manualReduction=!manualReduction;
    setMotion();
  });
  motionPreference.addEventListener('change',setMotion);

  id('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      openDrawer('全屏显示', [text('p','可使用浏览器菜单中的“全屏”，或在 Windows 上按 F11。')]);
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);
    id('fullscreen').setAttribute('aria-pressed', String(active));
    id('fullscreen').setAttribute('aria-label', active ? '退出全屏' : '全屏');
    id('fullscreen').textContent = active ? '退出全屏' : '全屏';
  });

  document.addEventListener('keydown', event => {
    if(drawer.open||event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
    if(event.key.toLowerCase()==='m'||event.key==='Escape'&&menu.open){
      event.preventDefault();
      menu.open=!menu.open;
      menu.querySelector('summary').focus();
      return;
    }
    if(menu.open)return;
    const index=navigationIndex();
    if (event.key === 'ArrowRight' && index < stations.length-1) {
      event.preventDefault();
      go(index+1, true);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      go(index-1, true);
    } else if (event.code === 'Space' && !event.target.closest('button:not(#action), a, input, textarea, select, summary')) {
      event.preventDefault();
      run();
    }
  });

  /* ---------- 数字故障（Digital Glitch）转场：z-index:0 实景像素级数字故障层 + z-index:1 透明通道 3D 车体抠像 ---------- */
  const glitchCanvas = document.createElement('canvas');
  glitchCanvas.id = 'space-glitch';
  glitchCanvas.className = 'space-glitch';
  glitchCanvas.setAttribute('aria-hidden', 'true');
  if (projection) projection.insertBefore(glitchCanvas, projection.firstChild);
  const glitchCtx = glitchCanvas.getContext('2d');

  // 离屏实景快照（捕获触发瞬间不含车体的纯背景或完整实景，用来做真像素撕裂与 RGB 色道分离）
  const bgSnap = document.createElement('canvas');
  const bgSnapCtx = bgSnap.getContext('2d');
  const cyanLayer = document.createElement('canvas');
  const cyanCtx = cyanLayer.getContext('2d');
  const redLayer = document.createElement('canvas');
  const redCtx = redLayer.getContext('2d');

  const collapse = {
    active: false,
    start: 0,
    items: null,
    sky: null,
    sceneRef: null,
    fog0: null,
    bg0: undefined,
    uiBackup: null,
    uiTimer: 0,
    lastTick: -1,
    captured: false,
  };

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function collectCollapseObjects(scene, carRoot, shadowPlane, dirLight) {
    const items = [];
    const sky = [];
    let idx = 0;
    const carX = carRoot ? carRoot.position.x : 0;
    const carZ = carRoot ? carRoot.position.z : 0;

    function pushItem(obj) {
      const dx = (obj.position?.x || 0) - carX;
      const dz = (obj.position?.z || 0) - carZ;
      items.push({
        obj,
        vis: obj.visible,
        seed: hash01(++idx),
        dist: Math.hypot(dx, dz),
      });
    }

    for (const child of scene.children) {
      if (!child || child === carRoot || child === shadowPlane) continue;
      if (child.isLight || child === dirLight?.target) continue;
      if (child.isMesh && child.material && child.material.isShaderMaterial) {
        sky.push({ obj: child, vis: child.visible });
        continue;
      }
      if (child.children && child.children.length > 1) {
        for (const sub of child.children) {
          if (!sub || sub === carRoot || sub.isLight) continue;
          if (sub.isMesh && sub.material && sub.material.isShaderMaterial) {
            sky.push({ obj: sub, vis: sub.visible });
          } else {
            pushItem(sub);
          }
        }
      } else {
        pushItem(child);
      }
    }
    return { items, sky };
  }

  const GLITCH_CHARS = '01█▓▒░╳/\\#_-';
  function corruptText(str, ratio, seed) {
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === ' ' || ch === '\n') { out += ch; continue; }
      const r = hash01(seed * 97 + i * 13);
      if (r < ratio * 0.4) out += ' ';
      else if (r < ratio) out += GLITCH_CHARS[Math.floor(hash01(seed * 53 + i * 29) * GLITCH_CHARS.length)];
      else out += ch;
    }
    return out;
  }

  function startUiCorruption() {
    const ids = ['scene-title', 'conclusion', 'handoff', 'action-label', 'station-code', 'station-time'];
    collapse.uiBackup = ids.map(elId => {
      const el = id(elId);
      return el ? { el, html: el.innerHTML, text: el.textContent } : null;
    }).filter(Boolean);

    let step = 0;
    clearInterval(collapse.uiTimer);
    collapse.uiTimer = setInterval(() => {
      step++;
      const ratio = Math.min(0.82, 0.18 + step * 0.12);
      for (const item of collapse.uiBackup) {
        item.el.textContent = corruptText(item.text, ratio, step);
      }
      if (step >= 7) clearInterval(collapse.uiTimer);
    }, 65);
  }

  function restoreUiCorruption() {
    clearInterval(collapse.uiTimer);
    collapse.uiTimer = 0;
    if (collapse.uiBackup) {
      for (const item of collapse.uiBackup) {
        item.el.innerHTML = item.html;
      }
      collapse.uiBackup = null;
    }
  }

  // 预生成青色/品红两张单色通道图层，用于真实的 RGB 色道分离数字故障
  function prepareRgbChannels(W, H) {
    cyanLayer.width = W; cyanLayer.height = H;
    redLayer.width = W; redLayer.height = H;

    cyanCtx.clearRect(0, 0, W, H);
    cyanCtx.drawImage(bgSnap, 0, 0, W, H);
    cyanCtx.globalCompositeOperation = 'multiply';
    cyanCtx.fillStyle = '#00e5ff';
    cyanCtx.fillRect(0, 0, W, H);
    cyanCtx.globalCompositeOperation = 'source-over';

    redCtx.clearRect(0, 0, W, H);
    redCtx.drawImage(bgSnap, 0, 0, W, H);
    redCtx.globalCompositeOperation = 'multiply';
    redCtx.fillStyle = '#ff2a5f';
    redCtx.fillRect(0, 0, W, H);
    redCtx.globalCompositeOperation = 'source-over';
  }

  // 在 z-index:0 的 #space-glitch 上渲染真实的“数字故障 + 空间塌陷 + 图二青色透视网格显影”
  function renderDigitalGlitch(t) {
    const W = glitchCanvas.width;
    const H = glitchCanvas.height;
    if (!W || !H || !collapse.captured) return;

    const tick = Math.floor(t * 20); // 20fps 数字信号故障抖动节奏
    const intensity = smoothstep(0.0, 0.32, t);
    const collapseP = smoothstep(0.68, 1.40, t);
    const blackoutP = smoothstep(1.36, 1.48, t);

    glitchCtx.save();
    glitchCtx.fillStyle = '#070a0f';
    glitchCtx.fillRect(0, 0, W, H);

    // 1. 信号闪断帧（短促 1 帧暗黑掉帧感）
    const signalDrop = hash01(tick * 131 + 7) < (0.14 + collapseP * 0.25);

    if (!signalDrop && blackoutP < 0.96) {
      const cx = W * 0.55;
      const cy = H * 0.56;
      const sx = 1 - collapseP * 0.26;
      const sy = 1 - collapseP * 0.62;

      glitchCtx.save();
      glitchCtx.translate(cx, cy);
      glitchCtx.scale(sx, sy);
      glitchCtx.translate(-cx, -cy);

      // 2. 真实 RGB 色道分离（红/青错位重影叠合在真实外景大楼、道路、充电棚上）
      const rgbShift = (4 + intensity * 14 + collapseP * 22) * (hash01(tick * 53) > 0.35 ? 1 : 0.35);
      const jitterY = (hash01(tick * 89) - 0.5) * 6 * intensity;

      glitchCtx.globalAlpha = Math.max(0.08, (1 - collapseP * 0.85));
      glitchCtx.drawImage(bgSnap, 0, jitterY, W, H);

      glitchCtx.globalCompositeOperation = 'screen';
      glitchCtx.globalAlpha = (0.42 + intensity * 0.32) * (1 - collapseP * 0.7);
      glitchCtx.drawImage(cyanLayer, -rgbShift, jitterY, W, H);
      glitchCtx.globalAlpha = (0.34 + intensity * 0.28) * (1 - collapseP * 0.7);
      glitchCtx.drawImage(redLayer, rgbShift, -jitterY * 0.6, W, H);
      glitchCtx.globalCompositeOperation = 'source-over';

      // 3. 精细横向像素切条撕裂（从真实场景切出细条左右剧烈错位，非大块纯色块）
      const sliceCount = Math.floor(16 + intensity * 24);
      for (let i = 0; i < sliceCount; i++) {
        const r1 = hash01(tick * 73 + i * 17);
        const r2 = hash01(tick * 41 + i * 29);
        const r3 = hash01(tick * 97 + i * 11);
        const syPos = Math.floor(r1 * H);
        const sh = Math.max(2, Math.floor((0.004 + r2 * 0.028) * H));
        const dx = (r3 - 0.5) * W * (0.04 + intensity * 0.16 + collapseP * 0.14);
        glitchCtx.globalAlpha = 0.85 * (1 - collapseP * 0.65);
        glitchCtx.drawImage(bgSnap, 0, syPos, W, sh, dx, syPos, W, sh);
        // 偶发带青/红边缘的细撕裂线
        if (r2 > 0.72) {
          glitchCtx.globalCompositeOperation = 'screen';
          glitchCtx.globalAlpha = 0.45 * (1 - collapseP * 0.6);
          glitchCtx.drawImage(r3 > 0.5 ? cyanLayer : redLayer, 0, syPos, W, sh, dx * 1.45, syPos, W, sh);
          glitchCtx.globalCompositeOperation = 'source-over';
        }
      }

      // 4. 精细数字压缩微块错位（小尺寸、高密度像素错位与微噪点，真实数字故障质感）
      const microCount = Math.floor(26 + intensity * 38);
      for (let i = 0; i < microCount; i++) {
        const bx = hash01(tick * 59 + i * 23) * W;
        const by = hash01(tick * 83 + i * 31) * H;
        const bw = (0.008 + hash01(tick * 37 + i * 19) * 0.055) * W;
        const bh = (0.004 + hash01(tick * 67 + i * 43) * 0.018) * H;
        const kind = hash01(tick * 101 + i * 7);
        if (kind < 0.68) {
          const sxPos = Math.max(0, Math.min(W - bw, bx + (hash01(tick * 13 + i * 53) - 0.5) * W * 0.14));
          const syPos = Math.max(0, Math.min(H - bh, by + (hash01(tick * 29 + i * 61) - 0.5) * H * 0.08));
          glitchCtx.globalAlpha = 0.9 * (1 - collapseP * 0.6);
          glitchCtx.drawImage(bgSnap, sxPos, syPos, bw, bh, bx, by, bw, bh);
        } else {
          glitchCtx.fillStyle = kind < 0.84 ? 'rgba(7, 10, 15, 0.85)' : (kind < 0.93 ? 'rgba(95, 211, 230, 0.55)' : 'rgba(255, 59, 107, 0.45)');
          glitchCtx.globalAlpha = (1 - collapseP * 0.5);
          glitchCtx.fillRect(bx, by, bw, bh);
        }
      }
      glitchCtx.restore();
    }

    // 5. 细密数字扫描线与水平信号毛刺线（全程贯穿，强化数字信号故障质感）
    glitchCtx.globalAlpha = 1;
    glitchCtx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = (tick % 2) * 2; y < H; y += 4) {
      glitchCtx.fillRect(0, y, W, 1);
    }
    const lineCount = 8;
    for (let i = 0; i < lineCount; i++) {
      const ly = hash01(tick * 149 + i * 37) * H;
      const lx = hash01(tick * 61 + i * 19) * W * 0.4;
      const lw = (0.25 + hash01(tick * 43 + i * 29) * 0.75) * W;
      glitchCtx.fillStyle = i % 2 === 0 ? 'rgba(95, 211, 230, 0.52)' : 'rgba(255, 59, 107, 0.36)';
      glitchCtx.fillRect(lx, ly, lw, 1.5);
    }

    // 6. 空间塌陷后期：深空暗蓝收拢 + 微弱透视青色网格显影（自然衔接到图二 P4 空间）
    if (collapseP > 0.05) {
      const gridAlpha = smoothstep(0.30, 0.95, collapseP) * (1 - blackoutP * 0.75) * 0.34;
      if (gridAlpha > 0.01) {
        glitchCtx.strokeStyle = `rgba(95, 211, 230, ${gridAlpha.toFixed(2)})`;
        glitchCtx.lineWidth = 1;
        const horizon = H * 0.42;
        for (let i = -6; i <= 6; i++) {
          glitchCtx.beginPath();
          glitchCtx.moveTo(W * 0.5 + i * W * 0.055, horizon);
          glitchCtx.lineTo(W * 0.5 + i * W * 0.24, H);
          glitchCtx.stroke();
        }
        for (let r = 1; r <= 7; r++) {
          const y = horizon + Math.pow(r / 7, 1.7) * (H - horizon);
          glitchCtx.beginPath();
          glitchCtx.moveTo(0, y);
          glitchCtx.lineTo(W, y);
          glitchCtx.stroke();
        }
      }

      const grad = glitchCtx.createRadialGradient(W * 0.55, H * 0.56, W * 0.08, W * 0.55, H * 0.56, W * 0.65);
      grad.addColorStop(0, `rgba(7, 10, 15, ${(collapseP * 0.25).toFixed(2)})`);
      grad.addColorStop(0.7, `rgba(7, 10, 15, ${(collapseP * 0.85).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(7, 10, 15, 0.98)');
      glitchCtx.fillStyle = grad;
      glitchCtx.fillRect(0, 0, W, H);
    }

    if (blackoutP > 0.01) {
      glitchCtx.fillStyle = `rgba(7, 10, 15, ${blackoutP.toFixed(2)})`;
      glitchCtx.fillRect(0, 0, W, H);
    }

    glitchCtx.restore();
  }

  function resetCollapse() {
    collapse.active = false;
    collapse.lastTick = -1;
    collapse.captured = false;
    document.body.classList.remove('is-collapsing');
    glitchCanvas.style.display = 'none';
    glitchCtx.clearRect(0, 0, glitchCanvas.width, glitchCanvas.height);
    if (canvas) canvas.style.opacity = '';
    restoreUiCorruption();
    if (collapse.sceneRef && collapse.bg0 !== undefined) {
      collapse.sceneRef.background = collapse.bg0;
      collapse.bg0 = undefined;
    }
    updateEffect();
  }

  function startCollapse() {
    if (collapse.active) return;
    collapse.active = true;
    collapse.start = performance.now();
    collapse.lastTick = -1;
    collapse.captured = false;
    glitchCanvas.style.display = 'block';
    document.body.classList.add('is-collapsing');
    startUiCorruption();
    const effectiveRelease = release || (stage === 6 && value >= 0.77);
    scenes.set({ index: stage, value, reduced, release: effectiveRelease, seeking, playing: effectRunning, details: false });
  }

  // 整幅画面统一数字故障：不再单独抠车，整帧（含车体与环境）一起 RGB 色散、横向撕裂、空间塌陷切入 P4
  scenes._beforeRender = (scene) => {
    if (!collapse.active) return;
    if (!collapse.sceneRef) {
      collapse.sceneRef = scene;
      collapse.bg0 = scene.background;
    }
  };

  scenes._afterRender = (scene, camera, carRoot, renderer, webglCanvas) => {
    if (!collapse.active || !webglCanvas) return;
    const t = (performance.now() - collapse.start) / 1000;

    if (!collapse.captured) {
      const W = Math.min(1280, webglCanvas.width || 1280);
      const H = Math.max(1, Math.round(W * (webglCanvas.height / Math.max(1, webglCanvas.width))));
      glitchCanvas.width = W;
      glitchCanvas.height = H;
      bgSnap.width = W;
      bgSnap.height = H;
      bgSnapCtx.clearRect(0, 0, W, H);
      bgSnapCtx.drawImage(webglCanvas, 0, 0, W, H);
      prepareRgbChannels(W, H);
      collapse.captured = true;
      if (canvas) canvas.style.opacity = '0';
    }

    renderDigitalGlitch(t);
  };

  window.addEventListener('message', event => {
    if (!event.data) return;
    if (event.data.type === 'pipeline:collapse') startCollapse();
    if (event.data.type === 'pipeline:resetCollapse') resetCollapse();
  });

  updateStation();
  setMotion();
})();
