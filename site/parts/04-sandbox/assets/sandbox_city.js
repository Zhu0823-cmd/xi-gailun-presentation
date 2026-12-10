/* =====================================================================
   「外滩智行」上海外滩三维数字孪生智慧交通沙盘 — 第 4 章（v1：3D 场景骨架）
   - 严格按 bund-twin-traffic/PRD.md 与 design.md 施工图纸搭建
   - 无缝承接开场 NASA 4K 卫星地球 -> 穿云拨雾动画
   - 本章专注验收 3D 场景骨架（零穿模、零闪烁、清晰路网、标志性地标与发光名称标牌）
   - 为第 5 章（射线拾取点击高亮 + 信息面板）与第 6 章（交通模拟 + 告警 + 昼夜）预留标准接口
   ===================================================================== */
window.initCitySandbox = function (ctx) {
  const {
    THREE, scene, camera, renderer, container, labelsLayer,
    DEFAULT_CAM, camState, camTarget, getStage, getActiveFocus, setActiveFocusState
  } = ctx;

  // 第 6 章完全体：正式启用底部 W5 交通控制台与 3D 空间浮空指标层
  const bottomDock = document.querySelector('.bottom-dock');
  if (bottomDock) bottomDock.style.display = '';
  const importGlbBtn = document.getElementById('btn-import-glb');
  if (importGlbBtn) importGlbBtn.style.display = 'none';
  labelsLayer.style.display = 'block';
  labelsLayer.innerHTML = '';

  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 16;

  /* -------------------------------------------------------------------
     1. 深蓝数字孪生天穹 + PMREM 环境反射 + 清晰阴影布光
     ------------------------------------------------------------------- */
  scene.background = new THREE.Color(0x060e1a);
  scene.fog = new THREE.FogExp2(0x071222, 0.00092);
  if (renderer) renderer.toneMappingExposure = 1.28;

  if (renderer && THREE.PMREMGenerator) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    const ec = document.createElement('canvas');
    ec.width = 512; ec.height = 256;
    const eg = ec.getContext('2d');
    const g = eg.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.00, '#040a16');
    g.addColorStop(0.42, '#0f2544');
    g.addColorStop(0.52, '#1f456e');
    g.addColorStop(0.58, '#0b1524');
    g.addColorStop(1.00, '#050a12');
    eg.fillStyle = g; eg.fillRect(0, 0, 512, 256);
    const eTex = new THREE.CanvasTexture(ec);
    envScene.add(new THREE.Mesh(
      new THREE.SphereGeometry(50, 28, 16),
      new THREE.MeshBasicMaterial({ map: eTex, side: THREE.BackSide })
    ));
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    eTex.dispose();
  }

  // 天空渐层穹顶
  const skyC = document.createElement('canvas');
  skyC.width = 64; skyC.height = 256;
  const sg = skyC.getContext('2d');
  const sGrad = sg.createLinearGradient(0, 0, 0, 256);
  sGrad.addColorStop(0.0, '#040914');
  sGrad.addColorStop(0.55, '#0b192e');
  sGrad.addColorStop(0.84, '#1b314d');
  sGrad.addColorStop(1.0, '#060d18');
  sg.fillStyle = sGrad; sg.fillRect(0, 0, 64, 256);
  const skyDomeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(920, 32, 16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyC), side: THREE.BackSide, fog: false, transparent: true, opacity: 1.0 })
  );
  scene.add(skyDomeMesh);

  const hemiLight = new THREE.HemisphereLight(0x649fd6, 0x0e1826, 0.88);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xaad6ff, 1.15);
  sunLight.position.set(165, 210, 115);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 30;
  sunLight.shadow.camera.far = 680;
  const sd = 200;
  sunLight.shadow.camera.left = -sd; sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd; sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const bundWarmLight = new THREE.DirectionalLight(0xffbe73, 0.68);
  bundWarmLight.position.set(-175, 110, -85);
  scene.add(bundWarmLight);

  /* -------------------------------------------------------------------
     2. 程序化高精度道路标线、水波法线与深色科技网格底板贴图
     ------------------------------------------------------------------- */
  // 真实上海陆家嘴/外滩花岗岩广场地砖铺装贴图（彻底告别黑底，与深灰沥青道路和建筑裙楼自然区分、严丝合缝嵌合！）
  function makeGridGroundTex() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    // 哑光高级蓝灰花岗岩广场底色（亮于深灰沥青路面，清晰衬托道路边界与建筑投影）
    g.fillStyle = '#334357';
    g.fillRect(0, 0, 512, 512);
    // 真实错缝花岗岩广场地砖 + 陆家嘴国金风黑白灰条纹拼花肌理（还原实景广场视觉韵律）
    const rows = 16, cols = 8;
    const cw = 512 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      const isLightBand = (r % 4 === 0 || r % 4 === 1);
      for (let col = -1; col <= cols; col++) {
        const base = isLightBand ? 66 : 44;
        const shade = base + ((r * 13 + (col + 2) * 7) % 4) * 4;
        g.fillStyle = `rgb(${shade}, ${shade + 13}, ${shade + 26})`;
        g.fillRect(col * cw + shift + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      }
    }
    // 细微石材接缝线与低饱和广场大格分界线
    g.strokeStyle = 'rgba(20, 30, 44, 0.42)';
    g.lineWidth = 1.5;
    for (let y = 0; y <= 512; y += rh) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.strokeStyle = 'rgba(180, 208, 232, 0.14)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 510, 510);
    g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.anisotropy = maxAniso;
    return tex;
  }

  function makeRoadTex(lanes = 4) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#1b2533';
    g.fillRect(0, 0, 512, 512);
    // 两侧高亮白边线
    g.fillStyle = 'rgba(226,232,240,0.88)';
    g.fillRect(14, 0, 7, 512);
    g.fillRect(491, 0, 7, 512);
    // 中心双黄实线
    g.fillStyle = '#eab308';
    g.fillRect(247, 0, 6, 512);
    g.fillRect(259, 0, 6, 512);
    // 白色虚线车道分隔线 + 实景车道白色导向箭头（直行/左转，还原上海主干道密集标线！）
    g.fillStyle = 'rgba(203,213,225,0.82)';
    const half = Math.max(2, Math.floor(lanes / 2));
    for (let side = 0; side < 2; side++) {
      const x0 = side === 0 ? 22 : 268;
      const laneW = 222 / half;
      for (let l = 1; l < half; l++) {
        const lx = x0 + laneW * l - 2.5;
        for (let y = 18; y < 512; y += 72) g.fillRect(lx, y, 5, 36);
      }
      // 每条车道绘制清晰白色直行/转向导向箭头（严格遵循中国右侧通行：u∈[0.5,1] 右半幅指向前向 +v，u∈[0,0.5] 左半幅指向反向 -v！）
      const dir = side === 0 ? -1 : 1;
      for (let l = 0; l < half; l++) {
        const cx = x0 + laneW * (l + 0.5);
        const cy = 256;
        g.save();
        g.translate(cx, cy);
        if (dir < 0) g.scale(1, -1);
        g.fillStyle = 'rgba(226,232,240,0.78)';
        // 箭杆
        g.fillRect(-3.5, -26, 7, 56);
        // 箭头三角
        g.beginPath();
        g.moveTo(0, -48);
        g.lineTo(-14, -22);
        g.lineTo(14, -22);
        g.closePath();
        g.fill();
        // 内侧车道加画左转分叉
        const isInner = (side === 0 && l === half - 1) || (side === 1 && l === 0);
        if (isInner) {
          g.fillRect(-3.5, -6, 16 * (side === 0 ? 1 : -1), 6);
        }
        g.restore();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    return tex;
  }

  function makeWaterNormalTex() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const img = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = (x / 256) * Math.PI * 2, v = (y / 256) * Math.PI * 2;
        const dx = Math.cos(u * 4 + v * 2) * 0.45 + Math.cos(u * 9 - v * 5) * 0.25;
        const dy = Math.sin(v * 5 + u * 3) * 0.45 + Math.sin(v * 8 - u * 4) * 0.25;
        const idx = (y * 256 + x) * 4;
        img.data[idx] = Math.floor((dx * 0.42 + 0.5) * 255);
        img.data[idx + 1] = Math.floor((dy * 0.42 + 0.5) * 255);
        img.data[idx + 2] = 240; img.data[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 20);
    return tex;
  }

  const waterNormalTex = makeWaterNormalTex();
  const matGround = new THREE.MeshStandardMaterial({ map: makeGridGroundTex(), roughness: 0.84, metalness: 0.08 });
  const matSidewalkStrip = new THREE.MeshStandardMaterial({ color: 0x4b5f78, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide });
  const matAsphaltPlain = new THREE.MeshStandardMaterial({
    color: 0x1b2533, roughness: 0.76, metalness: 0.16, side: THREE.DoubleSide
  });
  const matRoad4 = new THREE.MeshStandardMaterial({ map: makeRoadTex(4), roughness: 0.76, metalness: 0.16, side: THREE.DoubleSide });
  const matRoad6 = new THREE.MeshStandardMaterial({ map: makeRoadTex(6), roughness: 0.76, metalness: 0.16, side: THREE.DoubleSide });
  const matCurb = new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.72, metalness: 0.22 });
  const matWhitePaint = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.16, roughness: 0.5 });
  const matPromenade = new THREE.MeshStandardMaterial({ color: 0x263446, roughness: 0.78, metalness: 0.14 });
  const matSeawall = new THREE.MeshStandardMaterial({ color: 0x2d3c4e, roughness: 0.82, metalness: 0.18 });
  const matPark = new THREE.MeshStandardMaterial({ color: 0x14332a, roughness: 0.88, metalness: 0.04 });
  const matWhiteSteel = new THREE.MeshStandardMaterial({ color: 0xcbe8f8, emissive: 0x22d3ee, emissiveIntensity: 0.16, roughness: 0.28, metalness: 0.58 });
  const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.68 });
  const matGlassRail = new THREE.MeshStandardMaterial({ color: 0x67e8f9, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.52 });
  const matBundStone = new THREE.MeshStandardMaterial({ color: 0x4b4236, emissive: 0xd98a36, emissiveIntensity: 0.28, roughness: 0.65, metalness: 0.15 });
  const matBundTrim = new THREE.MeshStandardMaterial({ color: 0x706250, emissive: 0xe09f4c, emissiveIntensity: 0.22, roughness: 0.6, metalness: 0.18 });
  const matCopper = new THREE.MeshStandardMaterial({ color: 0x1f6b5d, emissive: 0x2dd4bf, emissiveIntensity: 0.22, roughness: 0.36, metalness: 0.52 });
  const matHeroGlass = new THREE.MeshStandardMaterial({ color: 0x1a4366, emissive: 0x22c8e8, emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.78 });
  const matTowerDark = new THREE.MeshStandardMaterial({ color: 0x15283d, emissive: 0x166e94, emissiveIntensity: 0.20, roughness: 0.28, metalness: 0.64 });
  const matPearlPink = new THREE.MeshStandardMaterial({ color: 0xec5a96, emissive: 0xff3b8d, emissiveIntensity: 0.68, roughness: 0.2, metalness: 0.55 });
  const matRoofDark = new THREE.MeshStandardMaterial({ color: 0x101c2b, roughness: 0.78, metalness: 0.18 });

  // 为任意建筑网格叠加数字孪生青蓝全息边线
  function addHoloEdges(mesh, colorHex = 0x38e8ff, opacity = 0.36) {
    mesh.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry, 24),
      new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity })
    ));
  }

  /* -------------------------------------------------------------------
     3. 真实外滩月牙弯 + 陆家嘴嘴尖弯曲黄浦江河道与两岸地形（告别死板垂直矩形！）
     ------------------------------------------------------------------- */
  const W = 320, D = 240;

  // 真实外滩月牙弯西岸 & 陆家嘴半岛凸出东岸曲线函数 (z ∈ [-120, 120])
  function westBankX(z) {
    return -52 + (z / 120) * 14 - Math.cos((z / 120) * Math.PI * 0.5) * 6;
  }
  function eastBankX(z) {
    return 4 + (z / 120) * 10 - Math.sin(((z + 40) / 160) * Math.PI) * 10;
  }
  function bundRoadX(z) {
    return westBankX(z) - 18.0;
  }

  function makeExtrudedPoly(pts2D, yBot, yTop, mat) {
    const sh = new THREE.Shape();
    pts2D.forEach(([x, z], i) => {
      if (i === 0) sh.moveTo(x, -z);
      else sh.lineTo(x, -z);
    });
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: yTop - yBot, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yBot, 0);
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  }

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(W + 4, 8, D + 4),
    new THREE.MeshStandardMaterial({ color: 0x09131f, roughness: 0.85, metalness: 0.25 })
  );
  plinth.position.y = -8.4;
  scene.add(plinth);

  const rimLine = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 4.6, 0.5, D + 4.6)),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
  );
  rimLine.position.y = -4.3;
  scene.add(rimLine);

  const outerGrid = new THREE.GridHelper(960, 64, 0x163854, 0x091522);
  outerGrid.position.y = -12.6;
  scene.add(outerGrid);

  const bankZs = Array.from({ length: 29 }, (_, i) => -120 + (i / 28) * 240);

  // 浦西外滩弯曲陆地
  const westPoly = [[-W / 2, -D / 2], ...bankZs.map(z => [westBankX(z), z]), [-W / 2, D / 2]];
  scene.add(makeExtrudedPoly(westPoly, -4.4, 0.0, matGround));

  // 浦东陆家嘴半岛弯曲陆地
  const eastPoly = [[W / 2, D / 2], ...[...bankZs].reverse().map(z => [eastBankX(z), z]), [W / 2, -D / 2]];
  scene.add(makeExtrudedPoly(eastPoly, -4.4, 0.0, matGround));

  // 下沉弯曲黄浦江河床与动态波纹反光江面（y = -1.65，绝不共面闪烁）
  const riverBed = new THREE.Mesh(new THREE.BoxGeometry(124, 0.6, D - 0.5), new THREE.MeshStandardMaterial({ color: 0x051424, roughness: 0.95 }));
  riverBed.position.set(-24, -4.1, 0);
  scene.add(riverBed);

  const riverWater = new THREE.Mesh(
    new THREE.PlaneGeometry(124, D - 0.5),
    new THREE.MeshStandardMaterial({ color: 0x0a2238, normalMap: waterNormalTex, normalScale: new THREE.Vector2(0.36, 0.36), roughness: 0.14, metalness: 0.72 })
  );
  riverWater.rotation.x = -Math.PI / 2;
  riverWater.position.set(-24, -1.65, 0);
  riverWater.receiveShadow = true;
  scene.add(riverWater);

  // 沿弯曲江岸铺设外滩亲水高台步道 + 浦东滨江公园带 + 发光弯曲护栏（在跨江大桥 z∈[57.2, 70.8] 廊道处精准断开，绝不横切穿模桥头！）
  [[-120, 57.2], [70.8, 120]].forEach(([zA, zB]) => {
    const segZs = Array.from({ length: 17 }, (_, i) => zA + (i / 16) * (zB - zA));
    const promPoly = [...segZs.map(z => [westBankX(z), z]), ...[...segZs].reverse().map(z => [westBankX(z) - 10.2, z])];
    scene.add(makeExtrudedPoly(promPoly, 0.0, 0.72, matPromenade));
    const parkPoly = [...segZs.map(z => [eastBankX(z) + 14.5, z]), ...[...segZs].reverse().map(z => [eastBankX(z), z])];
    scene.add(makeExtrudedPoly(parkPoly, 0.0, 0.32, matPark));
    // 两岸弯曲滨江防汛护栏（同步在桥头两侧收口）
    [
      segZs.map(z => new THREE.Vector3(westBankX(z) - 0.3, 1.15, z)),
      segZs.map(z => new THREE.Vector3(eastBankX(z) + 0.3, 0.85, z))
    ].forEach(pts => {
      const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.18, 6, false);
      scene.add(new THREE.Mesh(railGeo, matWhiteSteel));
    });
  });

  // 陆家嘴中心绿地（严格居中于四条围合主干道与明珠环扶梯净空内部，四面 0 穿模！）
  const centralPark = new THREE.Mesh(new THREE.CylinderGeometry(11.2, 11.6, 0.36, 28), matPark);
  centralPark.scale.set(1.20, 1, 0.86);
  centralPark.position.set(97, 0.18, -47);
  centralPark.receiveShadow = true;
  scene.add(centralPark);
  const parkPond = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32), riverWater.material);
  parkPond.rotation.x = -Math.PI / 2;
  parkPond.position.set(97, 0.38, -47);
  scene.add(parkPond);

  /* -------------------------------------------------------------------
     4. 参照上海真实路网构建有机弯曲主干道 + 图一标准无穿插十字路口（路缘石自动断开 + 干净路口沥青方垫 + 四向斑马线）
     ------------------------------------------------------------------- */
  const N01_X = bundRoadX(2);
  // 全部 14 处交叉口精准清单（用于自动断开路口内的路缘石，并铺设干净无标线穿插的十字路口沥青垫与斑马线！）
  const INTERSECTIONS = [
    // 浦西中山东一路 3 处 T 型路口
    { x: bundRoadX(-52), z: -52, r: 9.2, ang: 0.10, dirs: { n: true, s: true, w: true, e: false } },
    { x: N01_X,          z: 2,   r: 9.6, ang: 0.12, dirs: { n: true, s: true, w: true, e: false } },
    { x: bundRoadX(64),  z: 64,  r: 9.8, ang: 0.14, dirs: { n: true, s: true, w: true, e: true } },
    // 浦西四川中路 3 处十字路口
    { x: bundRoadX(-60) - 48, z: -60, r: 8.2, ang: 0.10, dirs: { n: true, s: true, w: true, e: true } },
    { x: bundRoadX(-4)  - 48, z: -4,  r: 8.4, ang: 0.12, dirs: { n: true, s: true, w: true, e: true } },
    { x: bundRoadX(60)  - 48, z: 60,  r: 8.6, ang: 0.14, dirs: { n: true, s: true, w: true, e: true } },
    // 浦东陆家嘴西路 3 处路口
    { x: 25, z: -72, r: 8.4, ang: -0.05, dirs: { n: true, s: true, e: true, w: false } },
    { x: 21, z: -12, r: 9.0, ang: 0.0,   dirs: { n: true, s: true, e: true, w: false } },
    { x: 31, z: 64,  r: 9.2, ang: 0.12,  dirs: { n: true, s: true, e: true, w: true } },
    // 浦东陆家嘴环路 & 银城中路 5 处十字路口
    { x: 65,  z: -72, r: 8.4, ang: 0.05,  dirs: { n: true, s: true, e: true, w: true } },
    { x: 76,  z: 65,  r: 9.0, ang: 0.10,  dirs: { n: true, s: false, e: true, w: true } },
    { x: 124, z: -62, r: 8.4, ang: -0.10, dirs: { n: true, s: true, e: true, w: true } },
    { x: 122, z: 5,   r: 10.6, ang: -0.22, dirs: { n: true, s: true, e: true, w: true } },
    { x: 118, z: 69,  r: 8.8, ang: -0.05, dirs: { n: true, s: true, e: true, w: true } }
  ];

  function isInsideIntersection(x, z, pad = 0.8) {
    for (let i = 0; i < INTERSECTIONS.length; i++) {
      const it = INTERSECTIONS[i];
      if (Math.hypot(x - it.x, z - it.z) < it.r + pad) return true;
    }
    // 同时在明珠环大环岛内部断开路缘石
    if (Math.hypot(x - 68, z - (-12)) < 26.2) return true;
    return false;
  }

  function addCurvedRoad(ctrlPts, width, lanes = 4, yTop = 0.18) {
    const curve = new THREE.CatmullRomCurve3(ctrlPts);
    const totalLen = curve.getLength();
    const steps = Math.max(20, Math.floor(totalLen / 2.2));
    const sampled = curve.getPoints(steps);

    const pos = [], uvs = [];
    const idxMarked = [], idxPlain = [];
    const curbL = [], curbR = [];
    let cumLen = 0;
    const hw = width * 0.5;
    const inFlags = [];

    for (let i = 0; i <= steps; i++) {
      const p = sampled[i];
      if (i > 0) cumLen += p.distanceTo(sampled[i - 1]);
      const pPrev = sampled[Math.max(0, i - 1)];
      const pNext = sampled[Math.min(steps, i + 1)];
      const tan = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x);

      const lx = p.x - right.x * hw, lz = p.z - right.z * hw;
      const rx = p.x + right.x * hw, rz = p.z + right.z * hw;
      pos.push(lx, yTop, lz, rx, yTop, rz);
      uvs.push(0, cumLen / 18, 1, cumLen / 18);

      curbL.push(new THREE.Vector3(p.x - right.x * (hw + 0.35), yTop + 0.08, p.z - right.z * (hw + 0.35)));
      curbR.push(new THREE.Vector3(p.x + right.x * (hw + 0.35), yTop + 0.08, p.z + right.z * (hw + 0.35)));
    }

    // 真正一体化路口：在道路自身网格上直接分材质组！
    // 路口外用带双黄线/虚线材质，进入交叉口核心自动切换为同色纯沥青材质——零外贴方片、零突兀凸角、零标线打架！
    for (let i = 0; i < steps; i++) {
      const mx = (sampled[i].x + sampled[i + 1].x) * 0.5;
      const mz = (sampled[i].z + sampled[i + 1].z) * 0.5;
      const inside = isInsideIntersection(mx, mz, -1.0);
      inFlags.push(inside);
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      if (inside) idxPlain.push(a, b, c, b, d, c);
      else idxMarked.push(a, b, c, b, d, c);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex([...idxMarked, ...idxPlain]);
    geo.addGroup(0, idxMarked.length, 0);
    geo.addGroup(idxMarked.length, idxPlain.length, 1);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, [lanes >= 6 ? matRoad6 : matRoad4, matAsphaltPlain]);
    mesh.receiveShadow = true;
    scene.add(mesh);

    // 在每条道路驶入/驶出交叉口的精确边界，顺着该道路真实切线方向自动贴合绘制斑马线 + 停止线！
    for (let i = 1; i < steps; i++) {
      if (inFlags[i] !== inFlags[i - 1]) {
        const p = sampled[i];
        // 若位于明珠环环岛内部则不画斑马线
        if (Math.hypot(p.x - 68, p.z - (-12)) < 28) continue;
        const pPrev = sampled[Math.max(0, i - 1)];
        const pNext = sampled[Math.min(steps, i + 1)];
        const tan = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
        const ang = Math.atan2(tan.x, tan.z);
        const dirOut = inFlags[i] ? -1 : 1; // 指向路口外侧
        const zg = new THREE.Group();
        zg.position.set(p.x + tan.x * dirOut * 1.1, yTop + 0.04, p.z + tan.z * dirOut * 1.1);
        zg.rotation.y = ang;
        const zWidth = width - 1.8;
        const nStripes = Math.max(4, Math.floor(zWidth / 1.7));
        const stp = zWidth / nStripes;
        for (let k = 0; k < nStripes; k++) {
          const ox = -zWidth / 2 + stp * (k + 0.5);
          const s = new THREE.Mesh(new THREE.PlaneGeometry(stp * 0.52, 2.2), matWhitePaint);
          s.rotation.x = -Math.PI / 2;
          s.position.set(ox, 0, 0);
          zg.add(s);
        }
        // 外侧白色停止线
        const stop = new THREE.Mesh(new THREE.PlaneGeometry(zWidth * 0.46, 0.30), matWhitePaint);
        stop.rotation.x = -Math.PI / 2;
        stop.position.set(dirOut * zWidth * 0.24, 0, dirOut * 1.75);
        zg.add(stop);
        scene.add(zg);
      }
    }

    // 两侧路缘石 + 紧贴路缘外侧的浅灰花岗岩人行道步道带（在十字路口与环岛处自动断开，与建筑广场零穿模嵌合！）
    [
      { pts: curbL, sideSign: -1 },
      { pts: curbR, sideSign:  1 }
    ].forEach(({ pts: cPts, sideSign }) => {
      let run = [];
      const flush = () => {
        if (run.length >= 2) {
          const cCurve = new THREE.CatmullRomCurve3(run);
          const segN = Math.max(4, run.length * 2);
          const cGeo = new THREE.TubeGeometry(cCurve, segN, 0.34, 4, false);
          cGeo.scale(1, 0.55, 1);
          scene.add(new THREE.Mesh(cGeo, matCurb));

          // 紧贴路缘外侧 2.2 单位宽的浅灰石材人行道带（y = 0.06，自然过渡到建筑花岗岩广场）
          const sPts = cCurve.getPoints(segN);
          const sPos = [], sIdx = [];
          for (let j = 0; j <= segN; j++) {
            const p = sPts[j];
            const prev = sPts[Math.max(0, j - 1)], next = sPts[Math.min(segN, j + 1)];
            const tan = new THREE.Vector3().subVectors(next, prev).normalize();
            const out = new THREE.Vector3(-tan.z * sideSign, 0, tan.x * sideSign);
            sPos.push(p.x, 0.06, p.z, p.x + out.x * 2.1, 0.06, p.z + out.z * 2.1);
          }
          for (let j = 0; j < segN; j++) {
            const a = j * 2, b = a + 1, c = a + 2, d = a + 3;
            sIdx.push(a, b, c, b, d, c);
          }
          const sGeo = new THREE.BufferGeometry();
          sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
          sGeo.setIndex(sIdx);
          sGeo.computeVertexNormals();
          const sMesh = new THREE.Mesh(sGeo, matSidewalkStrip);
          sMesh.receiveShadow = true;
          scene.add(sMesh);
        }
        run = [];
      };
      cPts.forEach(pt => {
        if (isInsideIntersection(pt.x, pt.z, 0.4)) flush();
        else run.push(pt);
      });
      flush();
    });
    return curve;
  }

  // 不再外贴独立方块垫片，路口已 100% 融入道路本体网格实现真正一体性！
  function addCleanJunction() {}

  // ---- 浦西外滩真实弯曲路网（月牙弯中山东一路 + 斜向老上海支干道） ----
  const PATH_ZHONGSHAN = Array.from({ length: 13 }, (_, i) => {
    const z = -118 + (i / 12) * 236;
    return new THREE.Vector3(bundRoadX(z), 0, z);
  });
  const PATH_SICHUAN = Array.from({ length: 11 }, (_, i) => {
    const z = -118 + (i / 10) * 236;
    return new THREE.Vector3(bundRoadX(z) - 48, 0, z);
  });
  const PATH_BEIJING = [new THREE.Vector3(-158, 0, -68), new THREE.Vector3(-118, 0, -60), new THREE.Vector3(bundRoadX(-52), 0, -52)];
  const PATH_NANJING = [new THREE.Vector3(-158, 0, -10), new THREE.Vector3(-116, 0, -4), new THREE.Vector3(bundRoadX(2), 0, 2)];
  const PATH_YANAN   = [new THREE.Vector3(-158, 0, 56),  new THREE.Vector3(-112, 0, 61), new THREE.Vector3(bundRoadX(64), 0, 64)];

  addCurvedRoad(PATH_ZHONGSHAN, 14.5, 6, 0.20);
  addCurvedRoad(PATH_SICHUAN, 10.5, 4, 0.16);
  addCurvedRoad(PATH_BEIJING, 10.5, 4, 0.16);
  addCurvedRoad(PATH_NANJING, 11.5, 4, 0.17);
  addCurvedRoad(PATH_YANAN, 12.5, 4, 0.17);

  // ---- 浦东陆家嘴真实放射+环状路网（斜切世纪大道 + 弯曲陆家嘴环路/西路/丰和路） ----
  const RB = { x: 68, z: -12, rIn: 13.5, rOut: 25.5 };

  const PATH_LJZ_WEST = [
    new THREE.Vector3(28, 0, -118), new THREE.Vector3(25, 0, -66),
    new THREE.Vector3(21, 0, -12),  new THREE.Vector3(24, 0, 36),
    new THREE.Vector3(31, 0, 64),   new THREE.Vector3(40, 0, 118)
  ];
  const PATH_RB_WEST = [new THREE.Vector3(21, 0, -12), new THREE.Vector3(44, 0, -12)];
  const PATH_CENTURY = [new THREE.Vector3(91, 0, -5), new THREE.Vector3(124, 0, 6), new THREE.Vector3(158, 0, 18)];
  const PATH_RING_N  = [new THREE.Vector3(58, 0, -118), new THREE.Vector3(65, 0, -72), new THREE.Vector3(68, 0, -36)];
  const PATH_RING_SE = [
    new THREE.Vector3(68, 0, 12), new THREE.Vector3(68, 0, 44),
    new THREE.Vector3(76, 0, 65), new THREE.Vector3(118, 0, 70), new THREE.Vector3(158, 0, 64)
  ];
  const PATH_DONGTAI  = [new THREE.Vector3(31, 0, 64), new THREE.Vector3(76, 0, 65)];
  const PATH_FENGHE   = [new THREE.Vector3(25, 0, -72), new THREE.Vector3(65, 0, -72), new THREE.Vector3(118, 0, -64), new THREE.Vector3(158, 0, -56)];
  const PATH_YINCHENG = [new THREE.Vector3(128, 0, -118), new THREE.Vector3(124, 0, -58), new THREE.Vector3(122, 0, 5), new THREE.Vector3(118, 0, 69), new THREE.Vector3(126, 0, 118)];

  addCurvedRoad(PATH_LJZ_WEST, 12.5, 4, 0.18);
  addCurvedRoad(PATH_RB_WEST, 13.5, 4, 0.18);
  addCurvedRoad(PATH_CENTURY, 16.5, 6, 0.20);
  addCurvedRoad(PATH_RING_N, 12.5, 4, 0.18);
  addCurvedRoad(PATH_RING_SE, 12.5, 4, 0.18);
  addCurvedRoad(PATH_DONGTAI, 12.5, 4, 0.18);
  addCurvedRoad(PATH_FENGHE, 10.5, 4, 0.16);
  addCurvedRoad(PATH_YINCHENG, 12.0, 4, 0.17);

  // 批量铺设 14 处标准干净十字/T型路口（零路缘石横穿、零双黄线交叉打架！）
  INTERSECTIONS.forEach(addCleanJunction);

  // 明珠环大环岛 + 中心立体花坛 + 零穿模 3D 环形步行天桥
  const rbRoad = new THREE.Mesh(new THREE.RingGeometry(RB.rIn, RB.rOut, 64), matAsphaltPlain);
  rbRoad.rotation.x = -Math.PI / 2; rbRoad.position.set(RB.x, 0.19, RB.z); rbRoad.receiveShadow = true;
  scene.add(rbRoad);
  [17.5, 21.5].forEach(r => {
    for (let i = 0; i < 36; i += 2) {
      const dash = new THREE.Mesh(new THREE.RingGeometry(r - 0.18, r + 0.18, 4, 1, (i / 36) * Math.PI * 2, Math.PI / 18), matWhitePaint);
      dash.rotation.x = -Math.PI / 2; dash.position.set(RB.x, 0.21, RB.z); scene.add(dash);
    }
  });
  const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(RB.rIn, RB.rIn + 0.35, 0.7, 48), matCurb);
  islandBase.position.set(RB.x, 0.35, RB.z); scene.add(islandBase);
  const islandLawn = new THREE.Mesh(new THREE.CylinderGeometry(RB.rIn - 0.8, RB.rIn - 0.5, 0.4, 48), matPark);
  islandLawn.position.set(RB.x, 0.76, RB.z); scene.add(islandLawn);
  // 中心分层景观花坛 + 发光环带（告别单调绿圆盘）
  const flowerRing = new THREE.Mesh(new THREE.RingGeometry(5.0, 7.6, 40), new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  flowerRing.rotation.x = -Math.PI / 2; flowerRing.position.set(RB.x, 0.98, RB.z); scene.add(flowerRing);
  const centerRingLed = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.16, 8, 36), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
  centerRingLed.rotation.x = Math.PI / 2; centerRingLed.position.set(RB.x, 1.15, RB.z); scene.add(centerRingLed);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.8, 6), matWhiteSteel);
    petal.position.set(RB.x + Math.cos(a) * 1.6, 2.1, RB.z + Math.sin(a) * 1.6);
    petal.rotation.z = -Math.cos(a) * 0.42; petal.rotation.x = Math.sin(a) * 0.42;
    scene.add(petal);
  }

  // 陆家嘴明珠环 3D 环形空中步行天桥（人车立体分流：主环桥面 + 透明玻璃护栏 + 4 座带玻璃雨棚的真实斜坡落地扶梯 + 桥面行人）
  const bGroup = new THREE.Group();
  bGroup.position.set(RB.x, 0, RB.z);
  const bR = 26.2, bY = 5.4;
  const dShape = new THREE.Shape();
  dShape.absarc(0, 0, bR + 1.9, 0, Math.PI * 2, false);
  const dHole = new THREE.Path();
  dHole.absarc(0, 0, bR - 1.9, 0, Math.PI * 2, true);
  dShape.holes.push(dHole);
  const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.65, bevelEnabled: false, curveSegments: 56 });
  dGeo.rotateX(Math.PI / 2);
  const dMesh = new THREE.Mesh(dGeo, matWhiteSteel);
  dMesh.position.y = bY; dMesh.castShadow = true; bGroup.add(dMesh);
  [bR - 1.85, bR + 1.85].forEach(r => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.95, 56, 1, true), matGlassRail);
    rail.position.y = bY + 0.5; bGroup.add(rail);
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, bY - 0.3, 12), matWhiteSteel);
    pier.position.set(Math.cos(a) * bR, (bY - 0.3) / 2, Math.sin(a) * bR); bGroup.add(pier);
  }
  // 将原本悬空的 4 个水平突起，改为真实顺着环桥切线落地的人行自动扶梯斜坡 + 透明玻璃雨棚 + 扶梯侧板！
  [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach(a => {
    const esc = new THREE.Group();
    const attachR = bR + 1.9;
    esc.position.set(Math.cos(a) * attachR, 0, Math.sin(a) * attachR);
    esc.rotation.y = -a + Math.PI * 0.5; // 沿天桥外缘切线方向优雅顺滑落地，绝不突兀伸出！
    const runLen = 8.2, slopeLen = Math.hypot(runLen, bY - 0.2), pitch = Math.atan2(bY - 0.2, runLen);
    // 扶梯底板
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, slopeLen), matWhiteSteel);
    ramp.position.set(1.2, (bY - 0.2) * 0.5, runLen * 0.5);
    ramp.rotation.x = pitch; ramp.castShadow = true; esc.add(ramp);
    // 扶梯两侧透明玻璃栏板
    [-1.15, 1.15].forEach(sx => {
      const sideG = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, slopeLen), matGlassRail);
      sideG.position.set(1.2 + sx, (bY - 0.2) * 0.5 + 0.65, runLen * 0.5);
      sideG.rotation.x = pitch; esc.add(sideG);
    });
    // 顶部斜坡玻璃雨棚
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, slopeLen * 0.92), matGlassRail);
    canopy.position.set(1.2, (bY - 0.2) * 0.5 + 2.15, runLen * 0.5);
    canopy.rotation.x = pitch; esc.add(canopy);
    // 落地平台底座
    const landPad = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 2.2), matCurb);
    landPad.position.set(1.2, 0.18, runLen + 0.8); esc.add(landPad);
    bGroup.add(esc);
  });
  // 精细低多边形关节行人 NPC 工厂（头+发型、大衣/西装躯干、通勤背包、独立摆动四肢、雨天透明/彩色雨伞！）
  const pedGeos = {
    head: new THREE.SphereGeometry(0.145, 10, 8),
    hair: new THREE.SphereGeometry(0.156, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.60),
    torso: new THREE.BoxGeometry(0.42, 0.58, 0.24),
    pack: new THREE.BoxGeometry(0.28, 0.36, 0.14),
    leg: new THREE.BoxGeometry(0.14, 0.66, 0.16),
    shoe: new THREE.BoxGeometry(0.15, 0.10, 0.24),
    arm: new THREE.BoxGeometry(0.11, 0.48, 0.12),
    hand: new THREE.SphereGeometry(0.058, 6, 6),
    umbPole: new THREE.CylinderGeometry(0.018, 0.018, 0.96, 6),
    umbDome: new THREE.SphereGeometry(0.64, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.36)
  };
  const pedSkinMats = [0xf1c29b, 0xe8b48a, 0xdca47a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }));
  const pedHairMats = [0x1c1917, 0x2c221e, 0x443227].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  const pedCoatMats = [0x1e3a5f, 0x334155, 0xc8b496, 0x8c3b3b, 0x1f5f5b, 0xdbe4ee, 0x475569, 0x3f4f3c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
  const pedPantMats = [0x1e293b, 0x27272a, 0x334155, 0x44403c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  const pedShoeMat  = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
  const pedPackMat  = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.78 });
  const pedUmbMats  = [
    new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.50, side: THREE.DoubleSide })
  ];

  function buildPedestrianNPC(seed, hasUmbrella = true) {
    const g = new THREE.Group();
    const skinMat = pedSkinMats[seed % pedSkinMats.length];
    const hairMat = pedHairMats[(seed * 3) % pedHairMats.length];
    const coatMat = pedCoatMats[(seed * 5) % pedCoatMats.length];
    const pantMat = pedPantMats[(seed * 7) % pedPantMats.length];

    // 头部 + 发型
    const head = new THREE.Mesh(pedGeos.head, skinMat);
    head.position.y = 1.50; head.castShadow = true; g.add(head);
    const hair = new THREE.Mesh(pedGeos.hair, hairMat);
    hair.position.set(0, 1.52, -0.01); hair.rotation.x = -0.15; g.add(hair);

    // 躯干外套 + 40% 概率配通勤双肩包
    const torso = new THREE.Mesh(pedGeos.torso, coatMat);
    torso.position.y = 1.05; torso.castShadow = true; g.add(torso);
    if (seed % 5 < 2) {
      const pack = new THREE.Mesh(pedGeos.pack, pedPackMat);
      pack.position.set(0, 1.07, -0.18); g.add(pack);
    }

    // 左右腿（髋关节支点 y = 0.74，确保脚底精确落于 y = 0.0 零悬空！）
    function makeLeg(sx) {
      const piv = new THREE.Group();
      piv.position.set(sx, 0.74, 0);
      const leg = new THREE.Mesh(pedGeos.leg, pantMat);
      leg.position.y = -0.34; leg.castShadow = true; piv.add(leg);
      const shoe = new THREE.Mesh(pedGeos.shoe, pedShoeMat);
      shoe.position.set(0, -0.69, 0.04); piv.add(shoe);
      g.add(piv);
      return piv;
    }
    const leftLeg = makeLeg(-0.11);
    const rightLeg = makeLeg(0.11);

    // 左右臂（肩关节支点 y = 1.28）
    function makeArm(sx) {
      const piv = new THREE.Group();
      piv.position.set(sx, 1.28, 0);
      const arm = new THREE.Mesh(pedGeos.arm, coatMat);
      arm.position.y = -0.22; piv.add(arm);
      const hand = new THREE.Mesh(pedGeos.hand, skinMat);
      hand.position.y = -0.47; piv.add(hand);
      g.add(piv);
      return piv;
    }
    const leftArm = makeArm(-0.27);
    const rightArm = makeArm(0.27);

    // 雨天撑伞：右臂微抬握住伞柄，伞面遮覆头顶
    if (hasUmbrella) {
      rightArm.rotation.x = -0.82;
      const umb = new THREE.Group();
      umb.position.set(0, -0.46, 0.02);
      umb.rotation.x = 0.82; // 保持伞杆竖直向上
      const pole = new THREE.Mesh(pedGeos.umbPole, matDarkSteel);
      pole.position.y = 0.48; umb.add(pole);
      const dome = new THREE.Mesh(pedGeos.umbDome, pedUmbMats[seed % pedUmbMats.length]);
      dome.position.y = 0.76; dome.castShadow = true; umb.add(dome);
      rightArm.add(umb);
    }

    g.userData = { leftLeg, rightLeg, leftArm, rightArm, hasUmbrella };
    return g;
  }

  // 天桥上方点缀 10 位撑伞/通勤漫步精细行人（带真实摆臂迈步动画），一眼看懂“人车立体分流空中步行天桥”！
  const bridgePeds = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const p = buildPedestrianNPC(i + 100, i % 3 !== 0);
    p.position.set(Math.cos(a) * bR, bY + 0.22, Math.sin(a) * bR);
    bGroup.add(p);
    bridgePeds.push({ mesh: p, baseAng: a, dir: i % 2 === 0 ? 1 : -1, speed: 0.075 + (i % 3) * 0.015, phase: i * 1.1 });
  }
  scene.add(bGroup);

  // 跨黄浦江双塔折线 H/钻石形斜拉大桥（参照上海南浦大桥/杨浦大桥多角度实景精细建模！）
  // 零斜率 sin²(πt) 平滑纵坡 + 连续一体桥面网格：东西两端 100% 水平切向嵌合两岸路口沥青面，零台阶、零暗缝、零穿模！
  const bx0 = bundRoadX(64) + 6.9, bx1 = 24.9, bLen = bx1 - bx0, bZ = 64;
  function bridgeDeckY(x) {
    const t = Math.max(0, Math.min(1, (x - bx0) / bLen));
    const endFlushY = 0.20 * (1 - t) + 0.18 * t;
    return endFlushY + Math.pow(Math.sin(t * Math.PI), 2) * 6.0;
  }

  const matBridgeConcrete = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, emissive: 0x38bdf8, emissiveIntensity: 0.10, roughness: 0.58, metalness: 0.18 });
  const matBridgeGirder   = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.55 });
  const matBridgeWalk     = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78, metalness: 0.12, side: THREE.DoubleSide });
  const matBridgeYellow   = new THREE.MeshBasicMaterial({ color: 0xeab308, side: THREE.DoubleSide });
  const matBridgeRedSign  = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.65, roughness: 0.3 });
  const matCableCoat      = new THREE.MeshStandardMaterial({ color: 0xe2f1ff, emissive: 0x38bdf8, emissiveIntensity: 0.28, roughness: 0.25, metalness: 0.45 });
  const matPierCap        = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.12 });
  const matBridgeLamp     = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  // 辅助函数：在任意两点 pA -> pB 之间构建精确对齐的 3D 矩形斜柱/斜拉索（彻底杜绝错位与悬空！）
  function addStrutBetween(pA, pB, w, d, mat, isCyl = false) {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    const geo = isCyl
      ? new THREE.CylinderGeometry(w, w, len, 6)
      : new THREE.BoxGeometry(w, len, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pA).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = !isCyl;
    scene.add(m);
    return m;
  }

  // 辅助函数：构建连续平滑一体曲面带（顶面完全贴合 bridgeDeckY(x)，两端零台阶、零折痕！）
  function buildBridgeRibbon(z0, z1, yOffsetFn, mat, steps = 36) {
    const pos = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = bx0 + t * bLen;
      const y = bridgeDeckY(x) + yOffsetFn(t);
      pos.push(x, y, bZ + z0, x, y, bZ + z1);
      if (i < steps) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  }

  // 1) 一体连续顺接沥青行车道（顶面与两岸路口 0.20/0.18 严格同高同色，零斜率切向过渡！）
  scene.add(buildBridgeRibbon(-5.3, 5.3, () => 0.0, matAsphaltPlain, 40));

  // 两侧连续平滑抬高观光人行道（两端平滑收低至 +0.06m 路缘齐平，彻底消除端头凸台与暗缝！）
  [-1, 1].forEach(side => {
    const za = side > 0 ? 5.25 : -6.55;
    const zb = side > 0 ? 6.55 : -5.25;
    const hFn = t => 0.06 + Math.pow(Math.sin(t * Math.PI), 0.7) * 0.24;
    scene.add(buildBridgeRibbon(za, zb, hFn, matBridgeWalk, 36));
    // 人行道内侧立面封边（贴合路面不漏缝）
    const zEdge = side > 0 ? 5.25 : -5.25;
    const wallPos = [], wallIdx = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36, x = bx0 + t * bLen, y = bridgeDeckY(x);
      wallPos.push(x, y, bZ + zEdge, x, y + hFn(t), bZ + zEdge);
      if (i < 36) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; wallIdx.push(a, b, c, b, d, c); }
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
    wGeo.setIndex(wallIdx); wGeo.computeVertexNormals();
    scene.add(new THREE.Mesh(wGeo, matBridgeWalk));
  });

  // 2) 桥下钢箱梁主腹板（仅在过江抬升段 t∈[0.09, 0.91] 平滑渐显，两端渐缩归零，绝不戳破路口路面！）
  const bSegs = 28;
  for (let i = 0; i < bSegs; i++) {
    const t0 = i / bSegs, t1 = (i + 1) / bSegs, tm = (t0 + t1) * 0.5;
    const x0 = bx0 + t0 * bLen, x1 = bx0 + t1 * bLen;
    const y0 = bridgeDeckY(x0), y1 = bridgeDeckY(x1);
    const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
    const sl = Math.hypot(x1 - x0, y1 - y0), pitch = Math.atan2(y1 - y0, x1 - x0);

    // 仅在江面抬升段显示底部厚重钢箱梁（高度随 sin(πt) 平滑收放，两端严丝合缝藏入路基）
    if (tm > 0.08 && tm < 0.92) {
      const gH = Math.sin(tm * Math.PI) * 1.05;
      const girder = new THREE.Mesh(new THREE.BoxGeometry(sl + 0.16, gH, 11.4), matBridgeGirder);
      girder.position.set(mx, my - gH * 0.5 - 0.04, bZ); girder.rotation.z = pitch; girder.castShadow = true; scene.add(girder);
    }

    // 桥面双黄实线 + 车道白虚线（两端略微内缩于路口外缘，保持路口干净清爽）
    if (tm > 0.05 && tm < 0.95) {
      [-0.18, 0.18].forEach(dz => {
        const yl = new THREE.Mesh(new THREE.BoxGeometry(sl + 0.06, 0.03, 0.12), matBridgeYellow);
        yl.position.set(mx, my + 0.025, bZ + dz); yl.rotation.z = pitch; scene.add(yl);
      });
      if (i % 2 === 0) {
        [-2.6, 2.6].forEach(dz => {
          const dl = new THREE.Mesh(new THREE.BoxGeometry(sl * 0.55, 0.03, 0.10), matWhitePaint);
          dl.position.set(mx, my + 0.025, bZ + dz); dl.rotation.z = pitch; scene.add(dl);
        });
      }
    }

    // 外侧双道金属防撞护栏（在两端略微内缩 1 段，避免戳到路口信号灯杆！）
    if (tm > 0.04 && tm < 0.96) {
      [-6.48, 6.48].forEach(dz => {
        const outerRail = new THREE.Mesh(new THREE.BoxGeometry(sl + 0.12, 0.14, 0.16), matBridgeConcrete);
        outerRail.position.set(mx, my + 1.05, bZ + dz); outerRail.rotation.z = pitch; scene.add(outerRail);
        const midRail = new THREE.Mesh(new THREE.BoxGeometry(sl + 0.12, 0.10, 0.12), matBridgeGirder);
        midRail.position.set(mx, my + 0.68, bZ + dz); midRail.rotation.z = pitch; scene.add(midRail);
      });
    }

    // 每隔 4 段设桥面观光路灯（避开最两端桥头）
    if (i >= 3 && i <= bSegs - 4 && i % 4 === 2) {
      [-6.38, 6.38].forEach(dz => {
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6), matDarkSteel);
        lp.position.set(mx, my + 2.0, bZ + dz); scene.add(lp);
        const lb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), matBridgeLamp);
        lb.position.set(mx, my + 3.82, bZ + dz * 0.94); scene.add(lb);
      });
    }
  }

  // 2) 两座标志性上海折线 H/钻石形钢筋混凝土主桥塔（水中防撞承台 + 折线塔柱 + 三道横梁 + 红色桥名牌 + 航空障碍灯 + 空间双索面 128 根 3D 斜拉索）
  const cablePairs = [];
  [-38, -2].forEach(px => {
    const pyDeck = bridgeDeckY(px);
    // 水中椭圆大体积防撞混凝土承台 + 黑色橡胶防撞护舷圈
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 4.4, 16), matPierCap);
    cap.scale.set(1.0, 1.0, 4.8);
    cap.position.set(px, -2.0, bZ); scene.add(cap);
    const fender = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.55, 16), matDarkSteel);
    fender.scale.set(1.0, 1.0, 4.85);
    fender.position.set(px, -1.2, bZ); scene.add(fender);

    // 折线钻石/H 形双塔柱（底部承台 -> 桥面外侧展宽 -> 上部向内收拢 -> 顶部挺拔双塔冠，每个节点 100% 严丝合缝！）
    [-1, 1].forEach(side => {
      const p0 = new THREE.Vector3(px, -0.4,          bZ + side * 6.0);
      const p1 = new THREE.Vector3(px, pyDeck + 1.2,  bZ + side * 6.95);
      const p2 = new THREE.Vector3(px, 26.8,          bZ + side * 2.95);
      const p3 = new THREE.Vector3(px, 35.8,          bZ + side * 2.75);
      addStrutBetween(p0, p1, 2.05, 1.85, matBridgeConcrete);
      addStrutBetween(p1, p2, 1.75, 1.60, matBridgeConcrete);
      addStrutBetween(p2, p3, 1.45, 1.38, matBridgeConcrete);
      // 塔顶检修冠帽 + 红色航空障碍警示灯
      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 1.68), matBridgeConcrete);
      crown.position.set(px, 36.15, bZ + side * 2.75); scene.add(crown);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), matBridgeRedSign);
      beacon.position.set(px, 36.85, bZ + side * 2.75); scene.add(beacon);
    });

    // 三道水平混凝土系梁：下横梁（承托主梁）、中横梁、上横梁（镶嵌经典红色桥名牌！）
    const lowBeam = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.35, 13.8), matBridgeConcrete);
    lowBeam.position.set(px, pyDeck - 1.15, bZ); scene.add(lowBeam);
    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.25, 8.8), matBridgeConcrete);
    midBeam.position.set(px, 18.2, bZ); scene.add(midBeam);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.50, 1.75, 6.4), matBridgeConcrete);
    topBeam.position.set(px, 26.8, bZ); scene.add(topBeam);
    const topCapBeam = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.15, 5.8), matBridgeConcrete);
    topCapBeam.position.set(px, 33.8, bZ); scene.add(topCapBeam);
    // 标志性上横梁双面红色发光桥名铭牌（致敬南浦/杨浦大桥经典红字门牌）
    [-0.80, 0.80].forEach(ox => {
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 4.4), matBridgeRedSign);
      plaque.position.set(px + ox, 26.8, bZ); scene.add(plaque);
    });

    // 空间双索面密集扇形 3D 斜拉索（每塔两侧各 7 组 + 中央竖索，精准锚固在折线塔柱实体中心，零悬空！）
    const offsets = [-22, -19, -16, -13, -10, -7, -4.2, 0, 4.2, 7, 10, 13, 16, 19, 22];
    offsets.forEach(dx => {
      const tx = px + dx, t = (tx - bx0) / bLen;
      if (t <= 0.04 || t >= 0.96) return;
      const ty = bridgeDeckY(tx) + 0.25;
      const anchorY = dx === 0 ? 18.2 : (34.4 - (Math.abs(dx) / 22) * 8.6);
      const legZ = anchorY >= 26.8
        ? (2.95 - ((anchorY - 26.8) / 9.0) * 0.20)
        : (2.95 + ((26.8 - anchorY) / (26.8 - (pyDeck + 1.2))) * 4.0);
      [-1, 1].forEach(side => {
        const pTop = new THREE.Vector3(px, anchorY, bZ + side * legZ);
        const pBot = new THREE.Vector3(tx, ty, bZ + side * 6.38);
        cablePairs.push([pTop, pBot]);
      });
    });
  });

  // 使用 InstancedMesh 批量渲染全部 3D 圆柱斜拉索（立体感强、永不闪烁、零性能损耗！）
  const cabGeo = new THREE.CylinderGeometry(0.068, 0.068, 1, 6);
  const cabMesh = new THREE.InstancedMesh(cabGeo, matCableCoat, cablePairs.length);
  const cabUp = new THREE.Vector3(0, 1, 0);
  const cabDir = new THREE.Vector3();
  const cabQ = new THREE.Quaternion();
  const cabPos = new THREE.Vector3();
  const cabScale = new THREE.Vector3();
  const cabMat4 = new THREE.Matrix4();
  cablePairs.forEach(([pA, pB], i) => {
    cabDir.subVectors(pB, pA);
    const len = cabDir.length();
    cabPos.copy(pA).addScaledVector(cabDir, 0.5);
    cabQ.setFromUnitVectors(cabUp, cabDir.normalize());
    cabScale.set(1, len, 1);
    cabMat4.compose(cabPos, cabQ, cabScale);
    cabMesh.setMatrixAt(i, cabMat4);
  });
  scene.add(cabMesh);

  // 3) 两岸边跨辅助 concrete 桥墩（稳固托举引桥段至河床/护岸，零悬空）
  [bx0 + 7.5, bx1 - 7.5].forEach(ax => {
    const ay = bridgeDeckY(ax);
    [-4.2, 4.2].forEach(dz => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, ay + 3.2, 10), matPierCap);
      pier.position.set(ax, (ay - 3.2) * 0.5, bZ + dz); scene.add(pier);
    });
    const capBeam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 10.6), matBridgeConcrete);
    capBeam.position.set(ax, ay - 0.85, bZ); scene.add(capBeam);
  });

  // 4 座 3D V2X 智慧龙门架（阶段 A 感知层：升级为真实双面 LED 可变情报板 VMS 文字屏 + 路侧 RSU 实时 V2I 通信细光链！）
  function makeVmsTex(title, sub, coordStyle) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#07111e';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = coordStyle ? '#2ee6b8' : '#ff5b5b';
    g.lineWidth = 6;
    g.strokeRect(4, 4, 504, 120);
    g.fillStyle = coordStyle ? '#2ee6b8' : '#ff6b6b';
    g.font = 'bold 34px "Microsoft YaHei", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(title, 256, 44);
    g.fillStyle = coordStyle ? '#bae6fd' : '#fcd34d';
    g.font = 'bold 26px "Microsoft YaHei", sans-serif';
    g.fillText(sub, 256, 92);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = maxAniso;
    return tex;
  }

  const gantryBoards = [];
  const v2xCones = [];
  [
    [bundRoadX(-28), -28, 0.11, 15, '崇文路北段拥堵 · 排队142m', '建议缓行 注意车距', 'V2X绿波已开启 · 推荐45km/h', '120急救优先 请右侧避让'],
    [bundRoadX(32),   32, 0.14, 15, '白洋淀引桥缓行 · 通道饱和', '前方红灯排队 谨慎变道', '跨河生命通道 · 绿波畅通', '公交/急救信号优先联动'],
    [108,            0.5, Math.PI / 2 - 0.33, 17, '海岳大街饱和 · 缓行拥堵', '路口排队较长 建议绕行', '全干道绿波协同 · 零停车', 'V2I路侧感知实时护航'],
    [24,             -40, -0.06, 13, '金芦苇环岛积压 · 车速16km/h', '请依序汇入 注意行人', '智慧诱导畅通 · 泊位充足', '新能源充电站实时引导']
  ].forEach(([gx, gz, ry, span, n1, n2, c1, c2]) => {
    const g = new THREE.Group(); g.position.set(gx, 0, gz); g.rotation.y = ry;
    [-span / 2, span / 2].forEach(dx => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), matDarkSteel);
      col.position.set(dx, 3.6, 0); g.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 0.6, 0.55, 0.55), matDarkSteel);
    beam.position.y = 7.2; g.add(beam);
    const nTex = makeVmsTex(n1, n2, false);
    const cTex = makeVmsTex(c1, c2, true);
    const vmsMat = new THREE.MeshBasicMaterial({ map: nTex });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(span * 0.62, 1.55, 0.28),
      [matDarkSteel, matDarkSteel, matDarkSteel, matDarkSteel, vmsMat, vmsMat]
    );
    board.position.set(0, 7.45, 0.30); g.add(board);
    gantryBoards.push({ mat: vmsMat, nTex, cTex, pos: new THREE.Vector3(gx, 7.5, gz) });

    const cMat = new THREE.MeshBasicMaterial({
      color: 0x2ee6b8, transparent: true, opacity: 0.0,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(span * 0.44, 7.0, 4, 1, true), cMat);
    cone.position.y = 3.5; cone.rotation.y = Math.PI / 4; g.add(cone);
    v2xCones.push(cMat);
    scene.add(g);
  });

  // 阶段 A：路侧 RSU ↔ 重点车辆（120 急救车 / 外滩公交）48m 内实时 V2I 通信细光链（极克制细线，仅协同模式激活）
  function makeV2ILink(hex) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const mat = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    scene.add(line);
    return line;
  }
  const v2iAmbLink = makeV2ILink(0x2ee6b8);
  const v2iBusLink = makeV2ILink(0xfbbf24);

  /* -------------------------------------------------------------------
     5. 严格按 design.md 方位清单构建标志性建筑与核心交通枢纽 + 第 5 章射线拾取与双向联动
     ------------------------------------------------------------------- */
  const NODE_DATA = {
    N01:    { name: '崇文路×雁翎大街口', sub: '容东片区 · 核心信号口', zone: '交通枢纽', m1: ['当前排队', '118', '米'], m2: ['平均等待', '78', '秒'], alarms: 2, dev: [2, 2, 0], cam: { theta: -Math.PI * 0.28, phi: Math.PI * 0.28, radius: 92, tx: -72, ty: 4, tz: 0 }, color: '#ff5b5b' },
    HUB_RB: { name: '启动区金芦苇环岛', sub: '启动区 · 核心环岛枢纽', zone: '交通枢纽', m1: ['入口排队', '142', '米'], m2: ['平均车速', '16', 'km/h'], alarms: 2, dev: [3, 2, 0], cam: { theta: Math.PI * 0.24, phi: Math.PI * 0.28, radius: 108, tx: 68, ty: 6, tz: -12 }, color: '#2ee6b8' },
    HUB_BR: { name: '白洋淀跨河大桥', sub: '白洋淀水系 · 跨河主通道', zone: '跨河廊道', m1: ['跨河流速', '21', 'km/h'], m2: ['通道饱和', '91', '%'], alarms: 1, dev: [2, 1, 0], cam: { theta: Math.PI * 0.16, phi: Math.PI * 0.29, radius: 118, tx: -18, ty: 8, tz: 64 }, color: '#38bdf8' },
    HUB_CF: { name: '跨河大桥坡顶冲突监测点', sub: '白洋淀大桥 · 抛锚盲区预警点', zone: '桥面安全', m1: ['桥面流速', '18', 'km/h'], m2: ['追尾风险', '14', '次/h'], alarms: 1, dev: [2, 1, 0], cam: { theta: Math.PI * 0.14, phi: Math.PI * 0.25, radius: 56, tx: -8, ty: 8, tz: 62 }, color: '#ff4d4f' },
    B6:     { name: '雄安国贸中心主塔', sub: '启动区 · 超高综合体', zone: '核心地标', m1: ['周边饱和', '84', '%'], m2: ['实时人流', '4820', '人'], alarms: 0, dev: [6, 0, 0], cam: { theta: Math.PI * 0.28, phi: Math.PI * 0.30, radius: 132, tx: 96, ty: 38, tz: 26 }, color: '#38e8ff' },
    B7:     { name: '中国华能总部大厦', sub: '启动区 · 央企总部', zone: '央企总部', m1: ['周边饱和', '78', '%'], m2: ['实时人流', '3650', '人'], alarms: 0, dev: [5, 0, 0], cam: { theta: Math.PI * 0.26, phi: Math.PI * 0.30, radius: 122, tx: 142, ty: 34, tz: 24 }, color: '#38e8ff' },
    B5:     { name: '中国中化大厦（金芦苇）', sub: '启动区核心 · 150m 金芦苇塔', zone: '核心地标', m1: ['周边饱和', '88', '%'], m2: ['实时人流', '5120', '人'], alarms: 1, dev: [4, 1, 0], cam: { theta: Math.PI * 0.22, phi: Math.PI * 0.30, radius: 120, tx: 51, ty: 30, tz: -50 }, color: '#fbbf24' },
    B8:     { name: '中国星网总部大楼', sub: '启动区 · 卫星互联网总部', zone: '央企总部', m1: ['周边饱和', '72', '%'], m2: ['实时人流', '3180', '人'], alarms: 0, dev: [5, 0, 0], cam: { theta: Math.PI * 0.24, phi: Math.PI * 0.30, radius: 118, tx: 96, ty: 30, tz: 92 }, color: '#38e8ff' },
    B9:     { name: '雄安商务服务中心', sub: '容东片区 · 充电综合枢纽', zone: '充电枢纽', m1: ['空闲充电桩', '58', '个'], m2: ['实时人流', '4290', '人'], alarms: 0, dev: [6, 0, 0], cam: { theta: Math.PI * 0.24, phi: Math.PI * 0.29, radius: 108, tx: 50, ty: 20, tz: 32 }, color: '#38e8ff' },
    B1:     { name: '雄安市民服务中心', sub: '容东片区 · 政务第一窗口', zone: '政务片区', m1: ['片区人流', '2860', '人'], m2: ['路段车速', '17', 'km/h'], alarms: 0, dev: [3, 0, 0], cam: { theta: -Math.PI * 0.26, phi: Math.PI * 0.29, radius: 96, tx: -96, ty: 12, tz: -30 }, color: '#fbbf24' },
    B2:     { name: '雄安印象展馆', sub: '容东片区 · 城市规划展馆', zone: '文化地标', m1: ['片区人流', '3410', '人'], m2: ['路段车速', '18', 'km/h'], alarms: 1, dev: [2, 1, 0], cam: { theta: -Math.PI * 0.26, phi: Math.PI * 0.29, radius: 96, tx: -96, ty: 14, tz: 22 }, color: '#fbbf24' },
    B3:     { name: '雄安科创中心', sub: '容东片区 · 数字科创基地', zone: '科创片区', m1: ['片区人流', '2140', '人'], m2: ['路段车速', '19', 'km/h'], alarms: 0, dev: [3, 0, 0], cam: { theta: -Math.PI * 0.26, phi: Math.PI * 0.29, radius: 96, tx: -96, ty: 12, tz: 46 }, color: '#fbbf24' }
  };

  const pickableMeshes = [];
  const entityMap = new Map();
  const labelAnchors = [];

  function registerLandmark(id, name, group, labelPos, color) {
    if (!NODE_DATA[id]) return;
    group.userData = { id, name };
    const meshes = [];
    group.traverse(ch => {
      if (ch.isMesh) {
        ch.userData = { id, name, rootGroup: group };
        pickableMeshes.push(ch);
        meshes.push(ch);
      }
    });
    entityMap.set(id, { id, name, group, meshes, labelPos, color });
    labelAnchors.push({ id, name, pos: labelPos, color });
  }

  // 注册明珠环天桥、跨江大桥与外滩南京东路核心路口为可拾取交通枢纽
  registerLandmark('HUB_RB', '启动区金芦苇环岛', bGroup, new THREE.Vector3(68, 18, -12), '#2ee6b8');

  const n01MarkerGroup = new THREE.Group();
  const n01Hit = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 8.5, 1.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, depthWrite: false })
  );
  n01Hit.position.set(N01_X, 0.7, 2);
  n01MarkerGroup.add(n01Hit);
  scene.add(n01MarkerGroup);
  registerLandmark('N01', '崇文路×雁翎大街口', n01MarkerGroup, new THREE.Vector3(N01_X, 12, 2), '#ff5b5b');

  const brHitGroup = new THREE.Group();
  const brHit = new THREE.Mesh(
    new THREE.BoxGeometry(88, 6, 13),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, depthWrite: false })
  );
  brHit.position.set(-18.5, 5.5, 64);
  brHitGroup.add(brHit);
  scene.add(brHitGroup);
  registerLandmark('HUB_BR', '白洋淀跨河大桥', brHitGroup, new THREE.Vector3(-20, 34, 64), '#38bdf8');

  // 浦西外滩万国建筑群精修模型（B1 和平饭店 / B2 上海海关大楼 / B3 汇丰银行旧址 — 严格还原外滩暖金泛光花岗岩立面、古典柱廊、三连拱门、大自鸣钟与绿铜穹顶）
  const bundFacadeTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const bg = c.getContext('2d');
    bg.fillStyle = '#6e5e4b';
    bg.fillRect(0, 0, 512, 512);
    // 水平粗石花岗岩砌缝与腰线
    bg.fillStyle = 'rgba(42,32,22,0.28)';
    for (let y = 0; y < 512; y += 32) bg.fillRect(0, y, 512, 2);
    bg.fillStyle = 'rgba(235,212,175,0.24)';
    for (let y = 0; y < 512; y += 128) bg.fillRect(0, y, 512, 6);
    // 古典拱形与矩形多格窗阵（含外滩夜景暖黄室内灯光）
    const cols = 7, rows = 6;
    const cw = 512 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = col * cw + cw / 2, wy = r * rh + 14;
        const ww = cw * 0.46, wh = rh * 0.62;
        const lit = ((r * 7 + col * 3) % 5) < 3;
        bg.fillStyle = lit ? '#ffda94' : '#252d38';
        bg.fillRect(cx - ww / 2, wy + ww * 0.25, ww, wh - ww * 0.25);
        bg.beginPath();
        bg.arc(cx, wy + ww * 0.25, ww / 2, Math.PI, 0);
        bg.fill();
        // 精致石材窗套与十字窗棂
        bg.strokeStyle = '#c4ae8c';
        bg.lineWidth = 2.5;
        bg.strokeRect(cx - ww / 2, wy + ww * 0.25, ww, wh - ww * 0.25);
        bg.beginPath();
        bg.moveTo(cx, wy); bg.lineTo(cx, wy + wh);
        bg.moveTo(cx - ww / 2, wy + wh * 0.55); bg.lineTo(cx + ww / 2, wy + wh * 0.55);
        bg.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    return tex;
  })();

  const matBundWallRich = new THREE.MeshStandardMaterial({
    map: bundFacadeTex, color: 0xc2ab8e, emissive: 0xd98a36, emissiveIntensity: 0.30,
    roughness: 0.64, metalness: 0.14
  });
  const matBundBase = new THREE.MeshStandardMaterial({
    color: 0x4f453a, emissive: 0x8f5d24, emissiveIntensity: 0.18, roughness: 0.78, metalness: 0.12
  });
  const matBundWarmArch = new THREE.MeshStandardMaterial({
    color: 0xffebb8, emissive: 0xffb347, emissiveIntensity: 0.72, roughness: 0.25
  });
  const matBundCopperRich = new THREE.MeshStandardMaterial({
    color: 0x267565, emissive: 0x2dd4bf, emissiveIntensity: 0.22, roughness: 0.36, metalness: 0.55
  });
  const matBundGoldRib = new THREE.MeshStandardMaterial({
    color: 0xe8c78a, emissive: 0xd99b38, emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.65
  });

  function addBundBldg(id, name, x, z, w, d, h, roofType) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // 1. 底层粗石花岗岩基座 + 主体古典墙面（干净深色屋顶分离）
    const baseH = 3.6;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, baseH, d + 0.8), matBundBase);
    base.position.y = baseH / 2; base.castShadow = true; base.receiveShadow = true; g.add(base);

    const bodyH = h - baseH;
    const main = new THREE.Mesh(
      new THREE.BoxGeometry(w, bodyH, d),
      [matBundWallRich, matBundWallRich, matRoofDark, matRoofDark, matBundWallRich, matBundWallRich]
    );
    main.position.y = baseH + bodyH / 2; main.castShadow = true; main.receiveShadow = true;
    g.add(main);

    // 2. 水平石材腰线 + 经典齿状挑檐 + 屋顶石质女儿墙栏杆
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.55, d + 1.1), matBundTrim);
    belt.position.y = baseH + 0.15; g.add(belt);
    const corn = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 0.85, d + 1.5), matBundTrim);
    corn.position.y = h + 0.25; corn.castShadow = true; g.add(corn);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.0, d + 0.5), matBundTrim);
    parapet.position.y = h + 1.0; g.add(parapet);

    // 3. 临江东立面（朝向中山东一路）立体古典壁柱阵列
    const colN = Math.max(4, Math.floor(d / 3.8));
    for (let i = 0; i <= colN; i++) {
      const cz = -d / 2 + (d / colN) * i;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, bodyH, 0.65), matBundTrim);
      pil.position.set(w / 2 + 0.18, baseH + bodyH / 2, cz);
      pil.castShadow = true; g.add(pil);
    }

    // 4. 三大历史地标专属真迹精修构件！
    if (roofType === 'pyramid') {
      // 【和平饭店·沙逊大厦】Art Deco 阶梯退台塔座 + 陡峭墨绿铜金字塔顶 + 4道鎏金脊肋 + 暖光老虎窗 + 塔尖
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 7.6), matBundGoldRib);
      canopy.position.set(w / 2 + 1.0, 3.2, 0); g.add(canopy);
      const entryGlow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.7, 6.2), matBundWarmArch);
      entryGlow.position.set(w / 2 + 0.35, 1.45, 0); g.add(entryGlow);

      // 屋顶 Art Deco 两级退台塔座
      const attic1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 3.2, d * 0.68), matBundWallRich);
      attic1.position.y = h + 2.6; attic1.castShadow = true; g.add(attic1);
      const atticCorn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.55, d * 0.72), matBundTrim);
      atticCorn.position.y = h + 4.3; g.add(atticCorn);
      const attic2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 2.0, d * 0.54), matBundTrim);
      attic2.position.y = h + 5.5; g.add(attic2);

      // 标志性 19 米陡峭绿铜金字塔顶
      const pyrR = Math.min(w, d) * 0.38, pyrH = 9.4;
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(pyrR, pyrH, 4), matBundCopperRich);
      pyr.rotation.y = Math.PI / 4; pyr.position.y = h + 6.5 + pyrH / 2; pyr.castShadow = true; g.add(pyr);
      // 4 道鎏金屋脊斜肋 + 4 面暖光老虎窗
      for (let k = 0; k < 4; k++) {
        const a = k * (Math.PI / 2) + Math.PI / 4;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, Math.hypot(pyrR, pyrH), 6), matBundGoldRib);
        rib.position.set(Math.cos(a) * pyrR * 0.5, h + 6.5 + pyrH * 0.5, Math.sin(a) * pyrR * 0.5);
        rib.rotation.z = Math.cos(a) * Math.atan2(pyrR, pyrH);
        rib.rotation.x = -Math.sin(a) * Math.atan2(pyrR, pyrH);
        g.add(rib);

        const da = k * (Math.PI / 2);
        const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.5), matBundWarmArch);
        dormer.position.set(Math.cos(da) * pyrR * 0.48, h + 8.6, Math.sin(da) * pyrR * 0.48);
        g.add(dormer);
      }
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 3.6, 8), matBundGoldRib);
      finial.position.y = h + 6.5 + pyrH + 1.6; g.add(finial);

    } else if (roofType === 'clock') {
      // 【上海海关大楼】临江四根巨型多立克柱廊 + 古典三角山花 + 四级大自鸣钟楼（4面带时针分针发光钟盘 + 钟亭 + 绿铜尖顶）
      // 1) 东立面古希腊神庙式门廊：4 根通高多立克石柱 + 三角山花
      const porticoBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.8, 10.6), matBundWarmArch);
      porticoBack.position.set(w / 2 + 0.36, 4.8, 0); g.add(porticoBack); // 避开基座东面 w/2+0.55 彻底消除共面闪烁！
      [-4.2, -1.4, 1.4, 4.2].forEach(cz => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 9.2, 14), matBundTrim);
        col.position.set(w / 2 + 1.65, 5.0, cz); col.castShadow = true; g.add(col);
      });
      const entab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 11.4), matBundTrim);
      entab.position.set(w / 2 + 1.1, 10.1, 0); g.add(entab);
      const pedi = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.4, 3), matBundTrim);
      pedi.rotation.z = Math.PI / 2; pedi.rotation.x = Math.PI / 2; pedi.scale.set(1, 0.45, 1);
      pedi.position.set(w / 2 + 1.1, 11.5, 0); g.add(pedi);

      // 2) 四级大自鸣钟楼（位于东侧中轴，极具辨识度！）
      const tx = w * 0.20;
      const tShaft = new THREE.Mesh(new THREE.BoxGeometry(7.6, 9.5, 7.6), matBundWallRich);
      tShaft.position.set(tx, h + 5.2, 0); tShaft.castShadow = true; g.add(tShaft);
      const tBelt = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.65, 8.3), matBundTrim);
      tBelt.position.set(tx, h + 10.1, 0); g.add(tBelt);

      // 钟楼表盘室 + 四面暖金发光大钟面（含 08:15 实体指针！）
      const tClockBox = new THREE.Mesh(new THREE.BoxGeometry(7.0, 6.2, 7.0), matBundTrim);
      tClockBox.position.set(tx, h + 13.5, 0); tClockBox.castShadow = true; g.add(tClockBox);
      const clkFaceMat = new THREE.MeshBasicMaterial({ color: 0xfff4cf });
      const handMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]].forEach(([dx, dz, ry]) => {
        const fg = new THREE.Group();
        fg.position.set(tx + dx * 3.58, h + 13.5, dz * 3.58);
        fg.rotation.y = ry;
        fg.add(new THREE.Mesh(new THREE.CircleGeometry(2.35, 28), clkFaceMat));
        const rim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.14, 8, 28), matBundGoldRib);
        fg.add(rim);
        // 实体时针（指向 8 点）与分针（指向 3 点 = 08:15 早高峰！）
        const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.08), handMat);
        hHand.position.set(-0.48, -0.28, 0.06); hHand.rotation.z = Math.PI * 0.68; fg.add(hHand);
        const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.08), handMat);
        mHand.position.set(0.85, 0.0, 0.08); mHand.rotation.z = -Math.PI / 2; fg.add(mHand);
        g.add(fg);
      });

      // 镂空发光钟亭 + 绿铜尖顶与旗杆
      const belfryCore = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 3.6, 8), matBundWarmArch);
      belfryCore.position.set(tx, h + 18.4, 0); g.add(belfryCore);
      for (let k = 0; k < 4; k++) {
        const a = k * (Math.PI / 2) + Math.PI / 4;
        const bp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 0.65), matBundTrim);
        bp.position.set(tx + Math.cos(a) * 2.5, h + 18.4, Math.sin(a) * 2.5); g.add(bp);
      }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6.2, 4), matBundCopperRich);
      spire.rotation.y = Math.PI / 4; spire.position.set(tx, h + 23.3, 0); spire.castShadow = true; g.add(spire);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 3.5, 8), matBundGoldRib);
      pole.position.set(tx, h + 27.8, 0); g.add(pole);

    } else if (roofType === 'dome') {
      // 【汇丰银行旧址·浦发银行】底层三连暖金大拱门 + 六根科林斯双柱廊 + 12柱环绕神庙鼓座 + 8道立体铜肋绿铜大穹顶 + 采光亭
      // 1) 底层三连暖金拱门入口
      [-4.2, 0, 4.2].forEach(az => {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.9, 2.6), matBundWarmArch);
        arch.position.set(w / 2 + 0.35, 1.65, az); g.add(arch);
      });
      // 2) 中段临江六根科林斯古典石柱廊
      [-5.6, -3.4, -1.2, 1.2, 3.4, 5.6].forEach(cz => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, bodyH - 0.8, 12), matBundTrim);
        col.position.set(w / 2 + 1.05, baseH + bodyH / 2, cz); col.castShadow = true; g.add(col);
      });
      // 3) 屋顶方形基台 + 12 柱环绕古希腊神庙式鼓座
      const pedSq = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.0, 11.6), matBundTrim);
      pedSq.position.y = h + 2.0; g.add(pedSq);
      const drumInner = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 3.4, 24), matBundWarmArch);
      drumInner.position.y = h + 4.7; g.add(drumInner);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const dCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.5, 10), matBundTrim);
        dCol.position.set(Math.cos(a) * 5.25, h + 4.7, Math.sin(a) * 5.25); g.add(dCol);
      }
      const drumRing = new THREE.Mesh(new THREE.CylinderGeometry(5.65, 5.65, 0.65, 28), matBundTrim);
      drumRing.position.y = h + 6.65; g.add(drumRing);

      // 4) 带 8 道立体铜肋的经典半圆氧化绿铜大穹顶 + 顶部采光亭与尖顶
      const domeR = 5.3;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(domeR, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), matBundCopperRich);
      dome.position.y = h + 6.9; dome.castShadow = true; g.add(dome);
      for (let k = 0; k < 4; k++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(domeR + 0.08, 0.12, 6, 28, Math.PI), matBundGoldRib);
        rib.position.y = h + 6.9; rib.rotation.y = k * (Math.PI / 4);
        g.add(rib);
      }
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 2.2, 12), matBundWarmArch);
      lantern.position.y = h + 6.9 + domeR + 0.8; g.add(lantern);
      const lCap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.8, 12), matBundCopperRich);
      lCap.position.y = h + 6.9 + domeR + 2.7; g.add(lCap);
    }

    scene.add(g);
    if (name) {
      const labelY = roofType === 'clock' ? (h + 31) : (roofType === 'pyramid' ? (h + 22) : (roofType === 'dome' ? (h + 20) : (h + 10)));
      registerLandmark(id, name, g, new THREE.Vector3(x, labelY, z), '#fbbf24');
    }
  }
  addBundBldg('B4N', '', bundRoadX(-96) - 24, -96, 22, 20, 16, 'flat');
  addBundBldg('B4M', '', bundRoadX(-72) - 23, -72, 20, 15, 15, 'flat');
  addBundBldg('B1', '雄安市民服务中心', bundRoadX(-30) - 24, -30, 22, 22, 20, 'pyramid');
  addBundBldg('B2', '雄安印象展馆', bundRoadX(22) - 24, 22, 22, 20, 18.5, 'clock');
  addBundBldg('B3', '雄安科创中心', bundRoadX(46) - 24, 46, 22, 17, 17, 'dome');
  addBundBldg('B4S', '', bundRoadX(92) - 24, 92, 22, 24, 16, 'flat');

  // 雄安新区核心地标：中国中化大厦「金芦苇」精修模型 (B5 — 严格还原雄安启动区标志性“金芦苇”八棱收分编织网状塔身：
  // 八边形花岗岩退台基座 + 6 级收分玻璃幕墙塔身 + 16 根向上收分香槟金外露肋柱与编织环箍 + 8 瓣镂空金芦苇莲瓣塔冠与夜景暖金光核！)
  (() => {
    const g = new THREE.Group();
    g.position.set(46, 0, -48);

    // 专属“金芦苇”香槟金×青蓝玻璃幕墙高精度贴图
    const rc = document.createElement('canvas');
    rc.width = 256; rc.height = 512;
    const rg = rc.getContext('2d');
    rg.fillStyle = '#14304a';
    rg.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 512; y += 16) {
      rg.fillStyle = (y % 64 === 0) ? 'rgba(251,191,36,0.55)' : 'rgba(56,189,248,0.18)';
      rg.fillRect(0, y, 256, 3);
      for (let x = 6; x < 256; x += 24) {
        if ((x + y) % 48 === 6) {
          rg.fillStyle = 'rgba(254,240,188,0.65)';
          rg.fillRect(x, y + 5, 14, 8);
        }
      }
    }
    const reedTex = new THREE.CanvasTexture(rc);
    reedTex.wrapS = THREE.RepeatWrapping; reedTex.wrapT = THREE.RepeatWrapping;
    reedTex.anisotropy = maxAniso;

    const matReedGlass = new THREE.MeshStandardMaterial({
      map: reedTex, color: 0xbae6fd, emissive: 0x1e4068, emissiveIntensity: 0.35,
      roughness: 0.16, metalness: 0.72
    });
    const matReedGold = new THREE.MeshStandardMaterial({
      color: 0xe6be7a, emissive: 0xb47824, emissiveIntensity: 0.32,
      roughness: 0.28, metalness: 0.78
    });
    const matReedGlow = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });

    // 1. 两级八边形花岗岩退台基座 + 通透迎宾大堂
    const pod1 = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.2, 1.2, 8), matPromenade);
    pod1.position.y = 0.6; pod1.receiveShadow = true; g.add(pod1);
    const pod2 = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.0, 1.4, 8), matReedGold);
    pod2.position.y = 1.9; g.add(pod2);
    const lobby = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.1, 3.2, 8), matReedGlass);
    lobby.position.y = 4.2; lobby.castShadow = true; g.add(lobby);

    // 2. 6 级逐层向内收分的八边形玻璃幕墙主塔体（勾勒“金芦苇”修长优雅曲线！）
    const tiers = [
      { y0: 5.8,  h: 13.0, rB: 6.9, rT: 6.3 },
      { y0: 18.8, h: 12.5, rB: 6.2, rT: 5.6 },
      { y0: 31.3, h: 12.0, rB: 5.5, rT: 4.9 },
      { y0: 43.3, h: 11.5, rB: 4.8, rT: 4.2 },
      { y0: 54.8, h: 10.5, rB: 4.1, rT: 3.5 },
      { y0: 65.3, h: 9.0,  rB: 3.4, rT: 2.8 }
    ];
    tiers.forEach(tr => {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(tr.rT, tr.rB, tr.h, 8), matReedGlass);
      seg.position.y = tr.y0 + tr.h * 0.5;
      seg.castShadow = true; seg.receiveShadow = true;
      g.add(seg);
      // 每级退台镶嵌香槟金结构环箍与暖金细灯带
      const band = new THREE.Mesh(new THREE.CylinderGeometry(tr.rT + 0.24, tr.rT + 0.28, 0.65, 8), matReedGold);
      band.position.y = tr.y0 + tr.h; g.add(band);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(tr.rT + 0.27, tr.rT + 0.27, 0.16, 8), matReedGlow);
      glow.position.y = tr.y0 + tr.h - 0.22; g.add(glow);
    });

    // 3. 标志性 16 根向上收分“金芦苇”外露结构肋柱（从底座 r=7.2 优雅收束至塔冠 r=3.0）
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const pBot = new THREE.Vector3(Math.cos(a) * 7.25, 3.0, Math.sin(a) * 7.25);
      const pTop = new THREE.Vector3(Math.cos(a) * 3.05, 74.5, Math.sin(a) * 3.05);
      const dir = new THREE.Vector3().subVectors(pTop, pBot);
      const len = dir.length();
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, len, 0.36), matReedGold);
      rib.position.copy(pBot).addScaledVector(dir, 0.5);
      rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      rib.castShadow = true;
      g.add(rib);
    }

    // 4. 8 瓣镂空向上绽放的“金芦苇”莲瓣塔冠 + 内部暖金夜景光核 + 顶部避雷针与航空红灯
    const crownCore = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.55, 8.5, 8), matReedGlow);
    crownCore.position.y = 78.2; g.add(crownCore);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(1.55, 11.2, 0.26), matReedGold);
      petal.position.set(Math.cos(a) * 2.75, 79.4, Math.sin(a) * 2.75);
      petal.rotation.order = 'YXZ'; // 先绕 Y 轴径向朝外，再绕局部 X 轴对称外展，确保 8 瓣塔冠完全笔直对称！
      petal.rotation.y = -a + Math.PI * 0.5;
      petal.rotation.x = 0.10;
      g.add(petal);
    }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.42, 7.5, 8), matReedGold);
    spire.position.y = 85.8; g.add(spire);
    const apexBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff2d55 })
    );
    apexBeacon.position.y = 89.8; g.add(apexBeacon);

    scene.add(g);
    registerLandmark('B5', '中国中化大厦（金芦苇）', g, new THREE.Vector3(46, 94, -48), '#fbbf24');
  })();

  // 上海中心大厦精修模型 (B6 — 严格还原 Gensler 632m 真迹：连续平滑120°螺旋圆角三角双层幕墙 + 标志性螺旋V形凹槽 + 9道空中花园发光环 + 斜切塔冠)
  (() => {
    const g = new THREE.Group();
    g.position.set(96, 0, 35);

    // 专属上海中心双层玻璃幕墙贴图（细密竖向幕墙龙骨 + 9道明亮空中花园中庭层 + 零星暖白灯光）
    const stC = document.createElement('canvas');
    stC.width = 512; stC.height = 1024;
    const sg = stC.getContext('2d');
    sg.fillStyle = '#0e2840';
    sg.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < 1024; y += 14) {
      for (let x = 0; x < 512; x += 16) {
        const rnd = (Math.sin(y * 0.37 + x * 0.29) + 1) * 0.5;
        sg.fillStyle = rnd > 0.80 ? '#d8f3ff' : (rnd > 0.65 ? '#ffe7b8' : (rnd > 0.35 ? '#1b4f75' : '#123654'));
        sg.fillRect(x + 2, y + 2, 12, 10);
      }
      sg.fillStyle = '#4c7ea3';
      sg.fillRect(0, y, 512, 2);
    }
    // 9 道标志性空中花园/避难层明亮横带
    for (let z = 1; z <= 8; z++) {
      const zy = Math.floor((z / 9) * 1024);
      sg.fillStyle = 'rgba(140,232,255,0.65)';
      sg.fillRect(0, zy - 6, 512, 12);
    }
    const stTex = new THREE.CanvasTexture(stC);
    stTex.wrapS = THREE.RepeatWrapping; stTex.wrapT = THREE.ClampToEdgeWrapping;
    stTex.anisotropy = maxAniso;

    const matStOuter = new THREE.MeshStandardMaterial({
      map: stTex, color: 0x8cd9ff, emissive: 0x1b8db8, emissiveIntensity: 0.42,
      roughness: 0.14, metalness: 0.78, transparent: true, opacity: 0.90, side: THREE.DoubleSide
    });
    const matStFin = new THREE.MeshStandardMaterial({
      color: 0xdbeeff, emissive: 0x67f3ff, emissiveIntensity: 0.38, roughness: 0.22, metalness: 0.65
    });

    // 多层流线曲线玻璃裙楼基座
    const pod1 = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 12.0, 3.2, 32), matTowerDark);
    pod1.position.y = 1.6; pod1.castShadow = true; pod1.receiveShadow = true; g.add(pod1);
    const pod2 = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.8, 3.4, 32), matHeroGlass);
    pod2.position.y = 4.9; g.add(pod2);
    const podRim = new THREE.Mesh(new THREE.TorusGeometry(10.4, 0.22, 8, 36), matStFin);
    podRim.rotation.x = Math.PI / 2; podRim.position.y = 6.5; g.add(podRim);

    // 内部圆筒核心筒（透过双层幕墙隐约可见核心结构）
    const core = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.8, 92, 20), matTowerDark);
    core.position.y = 52; g.add(core);

    // 连续平滑放样（Loft）生成真正的 120° 螺旋圆角三角形 + 标志性 V 形凹槽 + 斜切塔冠！
    const RINGS = 40, SEGS = 48;
    const totalH = 98.0, baseY = 6.2;
    const pos = [], uvs = [], indices = [];
    const notchPts = [], crownRimPts = [];

    function profileRadius(ang) {
      // 圆角三角形（吉他拨片造型）+ 在 ang=0 处内凹一道标志性 V 形螺旋风槽
      const tri = 1.0 + 0.15 * Math.cos(3 * ang);
      const d = Math.atan2(Math.sin(ang), Math.cos(ang));
      const notch = Math.abs(d) < 0.26 ? (1.0 - 0.19 * Math.cos((d / 0.26) * Math.PI * 0.5)) : 1.0;
      return tri * notch;
    }

    for (let iy = 0; iy <= RINGS; iy++) {
      const t = iy / RINGS;
      const twist = t * (Math.PI * 2 / 3); // 真实上海中心 120° 螺旋扭转
      const rScale = 9.0 * (1.0 - t * 0.44);
      for (let ix = 0; ix <= SEGS; ix++) {
        const u = ix / SEGS;
        const aLocal = u * Math.PI * 2;
        const r = rScale * profileRadius(aLocal);
        const aWorld = aLocal + twist;
        const px = Math.cos(aWorld) * r;
        const pz = Math.sin(aWorld) * r;
        // 顶部经典斜切开放塔冠（沿顶部一侧优雅倾斜收尾）
        const crownSlope = t > 0.88 ? ((t - 0.88) / 0.12) * Math.cos(aLocal - 0.8) * 3.8 : 0;
        const py = baseY + t * totalH + crownSlope;
        pos.push(px, py, pz);
        uvs.push(u * 2.0, t);
        if (ix === 0) notchPts.push(new THREE.Vector3(px * 1.02, py, pz * 1.02));
        if (iy === RINGS) crownRimPts.push(new THREE.Vector3(px, py + 0.15, pz));
      }
    }
    const stride = SEGS + 1;
    for (let iy = 0; iy < RINGS; iy++) {
      for (let ix = 0; ix < SEGS; ix++) {
        const a = iy * stride + ix, b = a + 1, c = a + stride, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const loftGeo = new THREE.BufferGeometry();
    loftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    loftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    loftGeo.setIndex(indices);
    loftGeo.computeVertexNormals();
    const loftMesh = new THREE.Mesh(loftGeo, matStOuter);
    loftMesh.castShadow = true; loftMesh.receiveShadow = true;
    g.add(loftMesh);

    // 标志性螺旋 V 形槽发光导流灯带 + 顶部斜切塔冠青白 LED 轮廓光环
    const matStLed = new THREE.LineBasicMaterial({ color: 0x9ef6ff });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(notchPts), matStLed));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(crownRimPts), matStLed));

    // 8 道螺旋外挂钢构空中花园腰带环
    for (let k = 1; k <= 8; k++) {
      const t = k / 9;
      const twist = t * (Math.PI * 2 / 3);
      const rScale = 9.08 * (1.0 - t * 0.44);
      const ringPts = [];
      for (let ix = 0; ix <= SEGS; ix++) {
        const aLocal = (ix / SEGS) * Math.PI * 2;
        const r = rScale * profileRadius(aLocal);
        ringPts.push(new THREE.Vector3(Math.cos(aLocal + twist) * r, baseY + t * totalH, Math.sin(aLocal + twist) * r));
      }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), matStLed));
    }

    scene.add(g);
    registerLandmark('B6', '雄安国贸中心主塔', g, new THREE.Vector3(96, 110, 26), '#38e8ff');
  })();

  // 上海环球金融中心精修模型 (B7 — 严格还原 KPF 492m 真迹：底部方形向顶部平滑斜切双弧刀锋体 + 标志性倒梯形风洞镂空 + 97F/100F 双层悬空透明观光天桥)
  (() => {
    const g = new THREE.Group();
    g.position.set(142, 0, 40);

    // 专属 KPF 蓝银斜交网格幕墙高精度贴图
    const swC = document.createElement('canvas');
    swC.width = 512; swC.height = 1024;
    const wg = swC.getContext('2d');
    wg.fillStyle = '#0d2338';
    wg.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < 1024; y += 16) {
      for (let x = 0; x < 512; x += 20) {
        const rnd = (Math.sin(y * 0.25 + x * 0.41) + 1) * 0.5;
        wg.fillStyle = rnd > 0.78 ? '#d0ecff' : (rnd > 0.62 ? '#ffdfa8' : (rnd > 0.3 ? '#1c4c73' : '#12334f'));
        wg.fillRect(x + 2, y + 2, 16, 12);
      }
      wg.fillStyle = '#507da3';
      wg.fillRect(0, y, 512, 2);
    }
    // KPF 标志性巨型斜交结构支撑暗线
    wg.strokeStyle = 'rgba(148,216,255,0.28)';
    wg.lineWidth = 4;
    for (let y = 0; y < 1024; y += 160) {
      wg.beginPath(); wg.moveTo(0, y); wg.lineTo(512, y + 160); wg.stroke();
      wg.beginPath(); wg.moveTo(512, y); wg.lineTo(0, y + 160); wg.stroke();
    }
    const swTex = new THREE.CanvasTexture(swC);
    swTex.wrapS = THREE.RepeatWrapping; swTex.wrapT = THREE.ClampToEdgeWrapping;
    swTex.anisotropy = maxAniso;

    const matSwGlass = new THREE.MeshStandardMaterial({
      map: swTex, color: 0x7ac7f0, emissive: 0x16648f, emissiveIntensity: 0.34,
      roughness: 0.14, metalness: 0.80, side: THREE.DoubleSide
    });
    const matSwSteel = new THREE.MeshStandardMaterial({
      color: 0xdbeafe, emissive: 0x38bdf8, emissiveIntensity: 0.24, roughness: 0.24, metalness: 0.72
    });
    const matSwBridge = new THREE.MeshStandardMaterial({
      color: 0xe0f7ff, emissive: 0x67f3ff, emissiveIntensity: 0.65,
      roughness: 0.10, metalness: 0.45, transparent: true, opacity: 0.82
    });

    // 阶梯石材与玻璃迎宾裙楼
    const pod1 = new THREE.Mesh(new THREE.BoxGeometry(16.4, 3.0, 16.4), matTowerDark);
    pod1.position.y = 1.5; pod1.castShadow = true; pod1.receiveShadow = true; g.add(pod1);
    const pod2 = new THREE.Mesh(new THREE.BoxGeometry(14.8, 3.0, 14.8), matSwGlass);
    pod2.position.y = 4.5; g.add(pod2);

    // 连续平滑斜切放样主体（从 6.0 升至 70.0：x 保持宽阔刀面，z 沿双弧线收窄成经典楔形！）
    function buildSwfcLoft(y0, y1, rx0, rz0, rx1, rz1, segsY = 20) {
      const p = [], uv = [], idx = [];
      for (let i = 0; i <= segsY; i++) {
        const t = i / segsY;
        const y = y0 + (y1 - y0) * t;
        const rx = rx0 + (rx1 - rx0) * Math.pow(t, 1.15);
        const rz = rz0 + (rz1 - rz0) * Math.pow(t, 1.35);
        const corners = [[-rx, -rz], [rx, -rz], [rx, rz], [-rx, rz], [-rx, -rz]];
        corners.forEach(([cx, cz], k) => {
          p.push(cx, y, cz);
          uv.push(k * 0.5, t);
        });
      }
      for (let i = 0; i < segsY; i++) {
        for (let k = 0; k < 4; k++) {
          const a = i * 5 + k, b = a + 1, c = a + 5, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    }

    const bodyMesh = new THREE.Mesh(buildSwfcLoft(6.0, 69.0, 6.8, 6.8, 5.9, 2.55, 22), matSwGlass);
    bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
    addHoloEdges(bodyMesh, 0x67f3ff, 0.36);
    g.add(bodyMesh);

    // 顶部经典“倒梯形风洞镂空”左右倾斜翼柱（下宽上窄外部轮廓 + 内侧倒梯形开口！）
    function buildSideWing(sign) {
      const p = [], uv = [], idx = [];
      const yB = 69.0, yT = 83.5;
      // 底部截面与顶部截面（保留斜切连续性）
      const xOutB = sign * 5.9, xInB = sign * 2.55, rzB = 2.55;
      const xOutT = sign * 5.5, xInT = sign * 3.15, rzT = 2.05;
      const bot = [[Math.min(xOutB, xInB), -rzB], [Math.max(xOutB, xInB), -rzB], [Math.max(xOutB, xInB), rzB], [Math.min(xOutB, xInB), rzB]];
      const top = [[Math.min(xOutT, xInT), -rzT], [Math.max(xOutT, xInT), -rzT], [Math.max(xOutT, xInT), rzT], [Math.min(xOutT, xInT), rzT]];
      for (let k = 0; k < 5; k++) {
        const kk = k % 4;
        p.push(bot[kk][0], yB, bot[kk][1]); uv.push(k * 0.3, 0);
        p.push(top[kk][0], yT, top[kk][1]); uv.push(k * 0.3, 1);
      }
      for (let k = 0; k < 4; k++) {
        const a = k * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, matSwGlass);
      m.castShadow = true;
      addHoloEdges(m, 0x9ef6ff, 0.52);
      return m;
    }
    g.add(buildSideWing(-1), buildSideWing(1));

    // 顶部横梁（100F 474m 高空透明观光天桥）+ 97F 下层悬空玻璃观光桥 + 风洞内圈高亮冰蓝 LED 灯带
    const topBridge = new THREE.Mesh(new THREE.BoxGeometry(11.0, 2.8, 4.1), matSwSteel);
    topBridge.position.y = 84.9; topBridge.castShadow = true; addHoloEdges(topBridge, 0x9ef6ff, 0.65); g.add(topBridge);
    const skywalk100 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.35, 3.6), matSwBridge);
    skywalk100.position.y = 83.2; g.add(skywalk100);
    const skywalk97 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 2.8), matSwBridge);
    skywalk97.position.y = 78.6; g.add(skywalk97);

    // 倒梯形风洞内圈发光轮廓线（夜景辨识度拉满！）
    const portalPts = [
      new THREE.Vector3(-2.55, 69.1, 2.55), new THREE.Vector3(2.55, 69.1, 2.55),
      new THREE.Vector3(3.15, 83.4, 2.05), new THREE.Vector3(-3.15, 83.4, 2.05),
      new THREE.Vector3(-2.55, 69.1, 2.55)
    ];
    const portalMat = new THREE.LineBasicMaterial({ color: 0xa5f3fc });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(portalPts), portalMat));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(portalPts.map(v => new THREE.Vector3(v.x, v.y, -v.z))), portalMat));

    scene.add(g);
    registerLandmark('B7', '中国华能总部大厦', g, new THREE.Vector3(142, 92, 24), '#38e8ff');
  })();

  // 金茂大厦精修模型 (B8 — 严格还原 SOM 420.5m 新中式宝塔真迹：十字折角立面 + 12级1/8几何递进退台 + 银灰铝合金飞檐肋条 + 88F发光宝塔塔冠与镂空塔尖)
  (() => {
    const g = new THREE.Group();
    g.position.set(96, 0, 92);

    // 专属金茂大厦银灰金属格栅+深蓝反射玻璃幕墙贴图
    const jmC = document.createElement('canvas');
    jmC.width = 512; jmC.height = 512;
    const jg = jmC.getContext('2d');
    jg.fillStyle = '#142c44';
    jg.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 20) {
      for (let x = 0; x < 512; x += 16) {
        const rnd = (Math.sin(y * 0.43 + x * 0.19) + 1) * 0.5;
        jg.fillStyle = rnd > 0.76 ? '#ffe4b5' : (rnd > 0.45 ? '#265378' : '#183754');
        jg.fillRect(x + 3, y + 4, 10, 13);
      }
      // 经典金茂水平银色铝合金百叶格栅线
      jg.fillStyle = '#9bb8d3';
      jg.fillRect(0, y, 512, 4);
    }
    // 竖向银色不锈钢肋条
    jg.fillStyle = '#c4d8ea';
    for (let x = 0; x < 512; x += 64) jg.fillRect(x, 0, 6, 512);
    const jmTex = new THREE.CanvasTexture(jmC);
    jmTex.wrapS = THREE.RepeatWrapping; jmTex.wrapT = THREE.RepeatWrapping;
    jmTex.anisotropy = maxAniso;

    const matJmWall = new THREE.MeshStandardMaterial({
      map: jmTex, color: 0xa8d4f0, emissive: 0x1e5c82, emissiveIntensity: 0.32,
      roughness: 0.22, metalness: 0.76
    });
    const matJmSilver = new THREE.MeshStandardMaterial({
      color: 0xdde9f5, emissive: 0x7dd3fc, emissiveIntensity: 0.22,
      roughness: 0.24, metalness: 0.78
    });
    const matJmCrownGlow = new THREE.MeshStandardMaterial({
      color: 0xfff3d1, emissive: 0xffcc70, emissiveIntensity: 0.75,
      roughness: 0.20, metalness: 0.45
    });

    // 金茂裙楼（多层石材与玻璃中庭商业基座）
    const pod1 = new THREE.Mesh(new THREE.BoxGeometry(17.6, 3.2, 15.6), matTowerDark);
    pod1.position.y = 1.6; pod1.castShadow = true; pod1.receiveShadow = true; g.add(pod1);
    const pod2 = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.4, 13.8), matJmWall);
    pod2.position.y = 4.4; g.add(pod2);

    // 标志性“十字折角宝塔”11 级递进退台（严格还原金茂每级由主体+十字外凸银肋+挑檐组成的经典宝塔韵律！）
    let y = 5.6;
    const tiers = [
      { w: 11.4, h: 11.5 }, { w: 10.6, h: 10.0 }, { w: 9.8, h: 8.8 },
      { w: 9.0, h: 7.8 },   { w: 8.2, h: 6.8 },   { w: 7.4, h: 6.0 },
      { w: 6.6, h: 5.2 },   { w: 5.8, h: 4.5 },   { w: 5.0, h: 3.9 },
      { w: 4.2, h: 3.4 },   { w: 3.4, h: 3.0 }
    ];
    tiers.forEach((tier, idx) => {
      const { w, h } = tier;
      // 1) 主体退台方塔
      const coreBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), matJmWall);
      coreBox.position.y = y + h / 2; coreBox.castShadow = true; coreBox.receiveShadow = true;
      g.add(coreBox);
      // 2) 四面十字外凸银色铝合金包边立柱（造就金茂独一无二的宝塔折角立体阴影！）
      const crossW = w * 0.54, crossOut = w + 0.72;
      const wingX = new THREE.Mesh(new THREE.BoxGeometry(crossOut, h, crossW), matJmWall);
      wingX.position.y = y + h / 2; g.add(wingX);
      const wingZ = new THREE.Mesh(new THREE.BoxGeometry(crossW, h, crossOut), matJmWall);
      wingZ.position.y = y + h / 2; g.add(wingZ);
      // 3) 每级顶部标志性银色金属飞檐收边（越往上越暖亮呼应金茂夜景灯效）
      const eaveMat = idx >= 8 ? matJmCrownGlow : matJmSilver;
      const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.36, w + 0.55), eaveMat);
      eave.position.y = y + h; g.add(eave);
      y += h;
    });

    // 88F 经典暖金发光宝塔灯笼塔冠 + 4 根镂空收敛钢骨尖顶 + 塔尖红灯
    const crown1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 2.6), matJmCrownGlow);
    crown1.position.y = y + 1.4; g.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.8), matJmCrownGlow);
    crown2.position.y = y + 3.9; g.add(crown2);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.88, 12.0, 4), matJmSilver);
    spire.rotation.y = Math.PI / 4; spire.position.y = y + 11.0; g.add(spire);
    const jmBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
    jmBeacon.position.y = y + 17.1; g.add(jmBeacon);

    scene.add(g);
    registerLandmark('B8', '中国星网总部大楼', g, new THREE.Vector3(96, y + 21, 92), '#38e8ff');
  })();

  // 国金中心 IFC 双子塔精修模型 (B9 — 严格参照西萨·佩里真迹：钻石八边形切面双塔 + 斜切发光塔冠 + 三层奢华裙楼 + 浦东 Apple Store 圆柱玻璃亭)
  (() => {
    const g = new THREE.Group();
    g.position.set(50, 0, 32);

    // 专属 IFC Low-E 玻璃幕墙高精度贴图（横向层间铝板 + 竖向分格 + 零星暖白办公灯）
    const ifcC = document.createElement('canvas');
    ifcC.width = 512; ifcC.height = 512;
    const ig = ifcC.getContext('2d');
    ig.fillStyle = '#0f273d';
    ig.fillRect(0, 0, 512, 512);
    const cols = 10, rows = 18;
    const cw = 512 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const rnd = (Math.sin(r * 19.3 + c * 7.1) + 1) * 0.5;
        ig.fillStyle = rnd > 0.78 ? '#cfeaff' : (rnd > 0.62 ? '#ffe5b4' : (rnd > 0.35 ? '#1b4a6e' : '#133552'));
        ig.fillRect(c * cw + 4, r * rh + 5, cw - 8, rh - 10);
        // 玻璃幕墙上方冷白反光条
        ig.fillStyle = 'rgba(186,230,253,0.16)';
        ig.fillRect(c * cw + 4, r * rh + 5, cw - 8, (rh - 10) * 0.35);
      }
      // 精致香槟银层间横向铝板腰线
      ig.fillStyle = '#5c82a3';
      ig.fillRect(0, r * rh, 512, 4);
    }
    const ifcTex = new THREE.CanvasTexture(ifcC);
    ifcTex.wrapS = THREE.RepeatWrapping; ifcTex.wrapT = THREE.RepeatWrapping;
    ifcTex.repeat.set(1, 2.2);
    ifcTex.anisotropy = maxAniso;

    const matIfcGlass = new THREE.MeshStandardMaterial({
      map: ifcTex, color: 0x8ad0f5, emissive: 0x1e6b94, emissiveIntensity: 0.36,
      roughness: 0.14, metalness: 0.78
    });
    const matIfcFin = new THREE.MeshStandardMaterial({
      color: 0xd8e6f2, emissive: 0x38bdf8, emissiveIntensity: 0.16,
      roughness: 0.25, metalness: 0.72
    });
    const matIfcStone = new THREE.MeshStandardMaterial({
      color: 0x6b6359, emissive: 0xc29860, emissiveIntensity: 0.16,
      roughness: 0.58, metalness: 0.18
    });
    const matIfcRetailGlow = new THREE.MeshStandardMaterial({
      color: 0xffe4b5, emissive: 0xffb85c, emissiveIntensity: 0.52,
      roughness: 0.22, metalness: 0.35
    });
    const matCrownLed = new THREE.MeshBasicMaterial({ color: 0x9ef6ff });

    // 1. 三层流线退台商业裙楼（IFC Mall：底层暖金奢华橱窗 + 香槟石材挑檐 + 屋顶天窗与绿植露台）
    const podBase = new THREE.Mesh(new THREE.BoxGeometry(17.6, 2.6, 24.4), matIfcStone);
    podBase.position.y = 1.3; podBase.castShadow = true; podBase.receiveShadow = true; g.add(podBase);
    // 一层通透暖光奢侈品橱窗玻璃带
    const retailGlass = new THREE.Mesh(new THREE.BoxGeometry(17.9, 1.5, 23.6), matIfcRetailGlow);
    retailGlass.position.y = 1.15; g.add(retailGlass);
    // 二层退台石材裙房 + 水平装饰线脚
    const podMid = new THREE.Mesh(new THREE.BoxGeometry(16.2, 2.4, 22.8), matIfcStone);
    podMid.position.y = 3.8; podMid.castShadow = true; podMid.receiveShadow = true; g.add(podMid);
    const podCornice = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.36, 23.4), matIfcFin);
    podCornice.position.y = 5.05; g.add(podCornice);
    // 三层屋顶商业中庭玻璃采光穹顶 + 屋顶花园绿带
    const podTop = new THREE.Mesh(new THREE.BoxGeometry(14.8, 1.3, 21.0), matTowerDark);
    podTop.position.y = 5.7; g.add(podTop);
    const skylight = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.42, roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.78 })
    );
    skylight.position.set(1.8, 6.7, 0); g.add(skylight);
    // 裙房屋顶绿化露台
    [-1, 1].forEach(sz => {
      const terrace = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 6.2), matPark);
      terrace.position.set(-6.4, 6.45, sz * 6.5); g.add(terrace);
    });

    // 2. 标志性浦东 Apple Store 全玻璃圆柱亭（位于国金北西侧下沉广场入口，内含发光旋转玻璃梯！）
    const appleGroup = new THREE.Group();
    appleGroup.position.set(-5.6, 0, -10.8);
    const appleBase = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.85, 0.4, 28), matIfcStone);
    appleBase.position.y = 0.2; appleGroup.add(appleBase);
    const appleGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.35, 3.4, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: 0x7dd3fc, emissiveIntensity: 0.38, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
    );
    appleGlass.position.y = 2.1; appleGroup.add(appleGlass);
    const appleRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.42, 0.18, 28), matIfcFin);
    appleRoof.position.y = 3.88; appleGroup.add(appleRoof);
    // 玻璃亭内标志性螺旋玻璃梯 + 暖白中庭光核
    const appleCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 3.2, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff8e7, transparent: true, opacity: 0.82 })
    );
    appleCore.position.y = 2.0; appleGroup.add(appleCore);
    for (let s = 0; s < 10; s++) {
      const a = s * 0.65;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.42), matIfcFin);
      step.position.set(Math.cos(a) * 1.15, 0.55 + s * 0.30, Math.sin(a) * 1.15);
      step.rotation.y = -a; appleGroup.add(step);
    }
    g.add(appleGroup);

    // 3. 构建西萨·佩里经典“钻石切面”双子塔（八边形切角平面 + 竖向金属立挺 + 水平腰线 + 阶梯斜切发光钻石塔冠）
    function makeDiamondShape(rx, rz, cut) {
      const sh = new THREE.Shape();
      sh.moveTo(-rx + cut, -rz);
      sh.lineTo(rx - cut, -rz);
      sh.lineTo(rx, -rz + cut);
      sh.lineTo(rx, rz - cut);
      sh.lineTo(rx - cut, rz);
      sh.lineTo(-rx + cut, rz);
      sh.lineTo(-rx, rz - cut);
      sh.lineTo(-rx, -rz + cut);
      sh.closePath();
      return sh;
    }

    function buildIfcDiamondTower(offsetX, offsetZ, bodyH, rx, rz, crownTiltSign) {
      const tg = new THREE.Group();
      tg.position.set(offsetX, 6.2, offsetZ);

      // 主塔身：切角钻石八边形拉伸（干净玻璃幕墙 + 顶部收口）
      const mainShape = makeDiamondShape(rx, rz, 1.35);
      const mainGeo = new THREE.ExtrudeGeometry(mainShape, { depth: bodyH, bevelEnabled: false, steps: 1 });
      mainGeo.rotateX(-Math.PI / 2);
      const mainMesh = new THREE.Mesh(mainGeo, matIfcGlass);
      mainMesh.castShadow = true; mainMesh.receiveShadow = true;
      addHoloEdges(mainMesh, 0x67f3ff, 0.34);
      tg.add(mainMesh);

      // 8 根标志性竖向银色铝合金立挺（沿钻石切面八个折角直通塔冠！）
      const corners = [
        [-rx + 1.35, -rz], [rx - 1.35, -rz], [rx, -rz + 1.35], [rx, rz - 1.35],
        [rx - 1.35, rz], [-rx + 1.35, rz], [-rx, rz - 1.35], [-rx, -rz + 1.35]
      ];
      corners.forEach(([cx, cz]) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, bodyH + 0.4, 0.24), matIfcFin);
        fin.position.set(cx, bodyH / 2, cz);
        tg.add(fin);
      });

      // 水平避难层/设备层收分金属腰带（每 11 单位一道，增强真实超高层比例尺！）
      for (let hy = 11; hy < bodyH - 3; hy += 11) {
        const bandGeo = new THREE.ExtrudeGeometry(makeDiamondShape(rx + 0.14, rz + 0.14, 1.38), { depth: 0.42, bevelEnabled: false });
        bandGeo.rotateX(-Math.PI / 2);
        const band = new THREE.Mesh(bandGeo, matIfcFin);
        band.position.y = hy;
        tg.add(band);
      }

      // 标志性多层收分“钻石切割”塔冠（4 层渐进收分 + 斜向切割感 + 顶部线性 LED 轮廓灯）
      let cy = bodyH;
      const crownTiers = [
        { s: 0.90, h: 3.4, shiftZ: crownTiltSign * 0.28 },
        { s: 0.76, h: 3.0, shiftZ: crownTiltSign * 0.55 },
        { s: 0.58, h: 2.5, shiftZ: crownTiltSign * 0.78 },
        { s: 0.38, h: 1.8, shiftZ: crownTiltSign * 0.95 }
      ];
      crownTiers.forEach((tier, idx) => {
        const cShape = makeDiamondShape(rx * tier.s, rz * tier.s, 1.15 * tier.s);
        const cGeo = new THREE.ExtrudeGeometry(cShape, { depth: tier.h, bevelEnabled: false });
        cGeo.rotateX(-Math.PI / 2);
        const cMesh = new THREE.Mesh(cGeo, idx % 2 === 0 ? matIfcGlass : matIfcFin);
        cMesh.position.set(0, cy, tier.shiftZ);
        cMesh.castShadow = true;
        addHoloEdges(cMesh, 0x9ef6ff, 0.58);
        tg.add(cMesh);

        // 塔冠每级边缘夜景线性发光轮廓条
        const ledPts = cShape.getPoints().map(p => new THREE.Vector3(p.x, cy + tier.h + 0.06, -p.y + tier.shiftZ));
        ledPts.push(ledPts[0].clone());
        tg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ledPts), matCrownLed));
        cy += tier.h;
      });

      g.add(tg);
    }

    // 北塔（略高，260m 比例，塔冠微向南呼应） & 南塔（250m 比例，塔冠微向北呼应）
    buildIfcDiamondTower(1.2, -5.8, 41.5, 4.7, 4.3, 1);
    buildIfcDiamondTower(0.8,  5.8, 37.5, 4.5, 4.2, -1);

    scene.add(g);
    registerLandmark('B9', '雄安商务服务中心', g, new THREE.Vector3(50, 62, 32), '#38e8ff');
  })();

  // 周边 12 栋建筑全面精修重构 (B10 — 彻底告别黑漆漆的素色方盒，融合上海陆家嘴与老外滩 6 大真实建筑风格！)
  function makeArchTex(bgHex, winA, winB, frameHex, isBrick = false) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = bgHex; g.fillRect(0, 0, 256, 512);
    const cols = isBrick ? 6 : 8, rows = isBrick ? 10 : 16;
    const cw = 256 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const rnd = (Math.sin(r * 17.1 + col * 11.3) + 1) * 0.5;
        g.fillStyle = rnd > 0.72 ? winA : (rnd > 0.35 ? winB : '#142638');
        g.fillRect(col * cw + 4, r * rh + 5, cw - 8, rh - 10);
      }
      g.fillStyle = frameHex; g.fillRect(0, r * rh, 256, isBrick ? 4 : 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    return tex;
  }

  const matArchBlue = new THREE.MeshStandardMaterial({ map: makeArchTex('#122a42', '#d2f0ff', '#255c85', '#689cc2'), color: 0x9ad4f5, emissive: 0x165e85, emissiveIntensity: 0.30, roughness: 0.18, metalness: 0.72 });
  const matArchGold = new THREE.MeshStandardMaterial({ map: makeArchTex('#302618', '#ffebb0', '#7a5c32', '#c9a366'), color: 0xf2d399, emissive: 0xc2852a, emissiveIntensity: 0.34, roughness: 0.22, metalness: 0.65 });
  const matArchSilver = new THREE.MeshStandardMaterial({ map: makeArchTex('#1c2d3e', '#e2f2ff', '#3c6282', '#9ab8d1'), color: 0xc5dced, emissive: 0x1d5b7d, emissiveIntensity: 0.24, roughness: 0.24, metalness: 0.68 });
  const matArchBrick = new THREE.MeshStandardMaterial({ map: makeArchTex('#5c342b', '#ffdf9e', '#3d2420', '#b89f82', true), color: 0xc28a7a, emissive: 0xa85832, emissiveIntensity: 0.24, roughness: 0.68, metalness: 0.12 });
  const matArchDeco = new THREE.MeshStandardMaterial({ map: makeArchTex('#594f42', '#ffe5a8', '#332e28', '#cbb89d', true), color: 0xd1bfa4, emissive: 0xb87c32, emissiveIntensity: 0.26, roughness: 0.62, metalness: 0.16 });
  const matArchTrim = new THREE.MeshStandardMaterial({ color: 0xd5e4f0, emissive: 0x38bdf8, emissiveIntensity: 0.18, roughness: 0.28, metalness: 0.65 });
  const matArchGoldTrim = new THREE.MeshStandardMaterial({ color: 0xf5d693, emissive: 0xe6a135, emissiveIntensity: 0.45, roughness: 0.26, metalness: 0.62 });

  function addStyledBuilding(x, z, w, d, h, style) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    if (style === 'boc') {
      // 风格 A：上海中银大厦风格（冷蓝玻璃 + 柱廊裙楼 + 斜切玻璃塔冠 + 顶沿发光环）
      const pod = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 4.5, d + 1.8), matTowerDark);
      pod.position.y = 2.25; pod.castShadow = true; g.add(pod);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 4.5, d), [matArchBlue, matArchBlue, matRoofDark, matRoofDark, matArchBlue, matArchBlue]);
      body.position.y = 4.5 + (h - 4.5) / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
      // 竖向银色幕墙肋条
      for (let rx = -w / 2 + 2.5; rx < w / 2; rx += 3.8) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, h - 4.5, d + 0.35), matArchTrim);
        rib.position.set(rx, 4.5 + (h - 4.5) / 2, 0); g.add(rib);
      }
      // 斜切钻石塔冠
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.22, Math.min(w, d) * 0.62, 6.2, 4), matArchBlue);
      crown.rotation.y = Math.PI / 4; crown.position.y = h + 3.1; crown.castShadow = true;
      addHoloEdges(crown, 0x7df9ff, 0.55); g.add(crown);

    } else if (style === 'aurora') {
      // 风格 B：震旦国际大楼风格（暖金玻璃幕墙 + 水平鎏金光带 + 屋顶方框发光冠）
      const pod = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 5.0, d + 1.6), matBundBase);
      pod.position.y = 2.5; pod.castShadow = true; g.add(pod);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 5.0, d), [matArchGold, matArchGold, matRoofDark, matRoofDark, matArchGold, matArchGold]);
      body.position.y = 5.0 + (h - 5.0) / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
      [h * 0.45, h * 0.78, h].forEach(hy => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5), matArchGoldTrim);
        band.position.y = hy; g.add(band);
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 3.2, d * 0.82), matArchGoldTrim);
      frame.position.y = h + 1.6; g.add(frame);

    } else if (style === 'sail') {
      // 风格 C：花旗/交银金融大厦风格（弧形圆柱玻璃立面 + 金属立挺 + 屋顶停机坪与双天线）
      const r = Math.min(w, d) * 0.54;
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.4, r + 1.6, 4.5, 24), matTowerDark);
      pod.position.y = 2.25; g.add(pod);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, h - 4.5, 24), matArchSilver);
      cyl.position.y = 4.5 + (h - 4.5) / 2; cyl.castShadow = true; cyl.receiveShadow = true; g.add(cyl);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, h - 4.5, 0.55), matArchTrim);
        fin.position.set(Math.cos(a) * r, 4.5 + (h - 4.5) / 2, Math.sin(a) * r);
        fin.rotation.y = -a; g.add(fin);
      }
      const heli = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, 0.18, 6, 24), matArchTrim);
      heli.rotation.x = Math.PI / 2; heli.position.y = h + 0.25; g.add(heli);
      [-1.8, 1.8].forEach(dx => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 7.5, 8), matArchTrim);
        ant.position.set(dx, h + 3.75, 0); g.add(ant);
      });

    } else if (style === 'terrace') {
      // 风格 D：太平金融/阶梯生态露台现代写字楼（三级不对称退台 + 空中花园绿植露台 + 铝百叶遮阳）
      const h1 = h * 0.45, h2 = h * 0.32, h3 = h * 0.23;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(w, h1, d), [matArchSilver, matArchSilver, matRoofDark, matRoofDark, matArchSilver, matArchSilver]);
      b1.position.y = h1 / 2; b1.castShadow = true; g.add(b1);
      const garden1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.45, d * 0.92), matPark);
      garden1.position.y = h1 + 0.22; g.add(garden1);

      const b2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, h2, d * 0.80), [matArchBlue, matArchBlue, matRoofDark, matRoofDark, matArchBlue, matArchBlue]);
      b2.position.set(-w * 0.08, h1 + h2 / 2, -d * 0.06); b2.castShadow = true; g.add(b2);
      const garden2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.42, d * 0.72), matPark);
      garden2.position.set(-w * 0.08, h1 + h2 + 0.2, -d * 0.06); g.add(garden2);

      const b3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h3, d * 0.58), [matArchSilver, matArchSilver, matRoofDark, matRoofDark, matArchSilver, matArchSilver]);
      b3.position.set(-w * 0.14, h1 + h2 + h3 / 2, -d * 0.12); b3.castShadow = true; g.add(b3);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.45, d * 0.61), matArchTrim);
      cap.position.set(-w * 0.14, h + 0.22, -d * 0.12); g.add(cap);

    } else if (style === 'brick') {
      // 风格 E：浦西老上海红砖洋行/礼查饭店风格（花岗岩基座 + 红砖拱窗立面 + 深青孟莎坡屋顶与老虎窗）
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 3.2, d + 0.7), matBundBase);
      base.position.y = 1.6; g.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 3.2, d), [matArchBrick, matArchBrick, matRoofDark, matRoofDark, matArchBrick, matArchBrick]);
      body.position.y = 3.2 + (h - 3.2) / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const corn = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.65, d + 1.1), matBundTrim);
      corn.position.y = h + 0.25; g.add(corn);
      // 欧式孟莎四坡屋顶
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.36, Math.min(w, d) * 0.68, 4.2, 4), matBundCopperRich);
      roof.rotation.y = Math.PI / 4; roof.position.y = h + 2.6; roof.castShadow = true; g.add(roof);

    } else {
      // 风格 F：老上海 Art Deco 装饰艺术派地标（百老汇大厦/外滩中心风格：阶梯蛋糕退台 + 暖金顶部灯笼）
      const h1 = h * 0.56, h2 = h * 0.26, h3 = h * 0.18;
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(w, h1, d), [matArchDeco, matArchDeco, matRoofDark, matRoofDark, matArchDeco, matArchDeco]);
      t1.position.y = h1 / 2; t1.castShadow = true; g.add(t1);
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, h2, d * 0.74), [matArchDeco, matArchDeco, matRoofDark, matRoofDark, matArchDeco, matArchDeco]);
      t2.position.y = h1 + h2 / 2; t2.castShadow = true; g.add(t2);
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, h3, d * 0.48), [matArchDeco, matArchDeco, matRoofDark, matRoofDark, matArchDeco, matArchDeco]);
      t3.position.y = h1 + h2 + h3 / 2; g.add(t3);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(w * 0.30, 2.4, d * 0.30), matArchGoldTrim);
      lantern.position.y = h + 1.2; g.add(lantern);
    }

    scene.add(g);
  }

  // 12 栋周边风格化精修建筑（浦西老上海红砖/Art Deco + 浦东中银/震旦/帆船/生态退台，严格净空于所有弯曲道路！）
  [
    // 浦西外滩二线历史风貌街区
    [-144, -96, 18, 22, 19, 'brick'],
    [-144, -34, 18, 24, 24, 'deco'],
    [-144,  24, 18, 24, 21, 'brick'],
    [-144,  92, 18, 24, 26, 'deco'],
    // 浦东陆家嘴外围现代金融天际线
    [ 44, -96, 14, 18, 36, 'boc'],
    [ 52,  96, 14, 20, 40, 'aurora'],
    [ 92, -96, 20, 18, 44, 'terrace'],
    [144, -94, 17, 19, 42, 'sail'],
    [144, -30, 17, 20, 48, 'boc'],
    [144,  96, 17, 20, 46, 'aurora'],
    [ 76,  96, 12, 18, 30, 'terrace'],
    [104, -18, 13, 13, 32, 'sail']
  ].forEach(([x, z, w, d, h, style]) => addStyledBuilding(x, z, w, d, h, style));

  // 4 款真实上海代表树种精修模型（法国梧桐、银杏、雪松、香樟 — 彻底告别单调棒棒糖圆球！）
  const treePts = [];
  for (let z = -108; z <= 108; z += 14) {
    if (Math.abs(z + 52) > 9 && Math.abs(z - 2) > 9 && Math.abs(z - 64) > 10) {
      treePts.push([westBankX(z) - 9.0, z]);
      if (Math.abs(z - 42) > 9.5) treePts.push([bundRoadX(z) - 9.5, z]); // 避让外滩·中山东一路智慧公交站台，绝不穿树！
    }
    if (Math.abs(z - 64) > 10) treePts.push([eastBankX(z) + 9.0, z]);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const tx = 97 + Math.cos(a) * 10.6, tz = -47 + Math.sin(a) * 7.4;
    if (Math.hypot(tx - RB.x, tz - RB.z) > 36.0) treePts.push([tx, tz]);
  }

  const matBarkDark   = new THREE.MeshStandardMaterial({ color: 0x4a3528, roughness: 0.92 });
  const matBarkPlane  = new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.88 });
  const matLeafPlaneA = new THREE.MeshStandardMaterial({ color: 0x266b4c, roughness: 0.84 });
  const matLeafPlaneB = new THREE.MeshStandardMaterial({ color: 0x35875f, roughness: 0.82 });
  const matLeafGinkgo = new THREE.MeshStandardMaterial({ color: 0xd99b26, emissive: 0x854d0e, emissiveIntensity: 0.18, roughness: 0.80 });
  const matLeafPineA  = new THREE.MeshStandardMaterial({ color: 0x164a38, roughness: 0.88 });
  const matLeafPineB  = new THREE.MeshStandardMaterial({ color: 0x1f614a, roughness: 0.86 });
  const matLeafCamph  = new THREE.MeshStandardMaterial({ color: 0x1e5c44, roughness: 0.84 });

  const geoClump = new THREE.DodecahedronGeometry(1.0, 1);

  function buildShanghaiTree(typeIdx) {
    const g = new THREE.Group();
    if (typeIdx === 0) {
      // 树种 1：上海法国梧桐（主干 + 3 根分叉枝干 + 5 团宽阔伞形双色树冠）
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 2.2, 7), matBarkPlane);
      tr.position.y = 1.1; tr.castShadow = true; g.add(tr);
      for (let b = 0; b < 3; b++) {
        const a = (b / 3) * Math.PI * 2 + 0.4;
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.3, 6), matBarkPlane);
        br.position.set(Math.cos(a) * 0.42, 2.35, Math.sin(a) * 0.42);
        br.rotation.z = -Math.cos(a) * 0.55; br.rotation.x = Math.sin(a) * 0.55; g.add(br);
        const cl = new THREE.Mesh(geoClump, b % 2 === 0 ? matLeafPlaneA : matLeafPlaneB);
        cl.position.set(Math.cos(a) * 0.95, 3.05, Math.sin(a) * 0.95);
        cl.scale.set(1.08, 0.78, 1.08); cl.castShadow = true; g.add(cl);
      }
      const topC = new THREE.Mesh(geoClump, matLeafPlaneB);
      topC.position.set(0, 3.55, 0); topC.scale.set(1.25, 0.82, 1.25); topC.castShadow = true; g.add(topC);
    } else if (typeIdx === 1) {
      // 树种 2：上海滨江银杏树（修长直干 + 阶梯金黄色扇叶层次树冠）
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 2.5, 7), matBarkDark);
      tr.position.y = 1.25; tr.castShadow = true; g.add(tr);
      [[0, 2.5, 0, 1.15, 0.85], [0.45, 3.15, 0.3, 0.88, 0.80], [-0.42, 3.2, -0.25, 0.85, 0.78], [0, 3.95, 0, 0.72, 0.85]].forEach(([cx, cy, cz, sr, sy]) => {
        const cl = new THREE.Mesh(geoClump, matLeafGinkgo);
        cl.position.set(cx, cy, cz); cl.scale.set(sr, sy, sr); cl.castShadow = true; g.add(cl);
      });
    } else if (typeIdx === 2) {
      // 树种 3：雪松 / 塔柏（挺拔深色树干 + 4 层错落叠翠针叶塔冠）
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.6, 7), matBarkDark);
      tr.position.y = 0.8; tr.castShadow = true; g.add(tr);
      [[1.9, 1.55, 1.45, 0], [2.75, 1.25, 1.35, 1], [3.55, 0.95, 1.25, 0], [4.25, 0.62, 1.10, 1]].forEach(([cy, r, h, m]) => {
        const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), m ? matLeafPineB : matLeafPineA);
        tier.position.y = cy; tier.rotation.y = cy; tier.castShadow = true; g.add(tier);
      });
    } else {
      // 树种 4：上海香樟树（粗壮树干 + 4 团饱满常绿球形大树冠）
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.34, 2.0, 7), matBarkDark);
      tr.position.y = 1.0; tr.castShadow = true; g.add(tr);
      [[-0.55, 2.55, 0.35, 1.12], [0.58, 2.50, -0.32, 1.08], [0.15, 2.65, 0.55, 0.98], [0, 3.30, 0, 1.18]].forEach(([cx, cy, cz, s], k) => {
        const cl = new THREE.Mesh(geoClump, k % 2 === 0 ? matLeafCamph : matLeafPlaneA);
        cl.position.set(cx, cy, cz); cl.scale.set(s, s * 0.88, s); cl.castShadow = true; g.add(cl);
      });
    }
    return g;
  }

  treePts.forEach(([tx, tz], i) => {
    // 4 种树自然混植（法国梧桐、银杏、雪松、香樟），赋予随机旋转与高低变化
    const typeIdx = (i * 3 + Math.floor(Math.abs(tx + tz))) % 4;
    const tMesh = buildShanghaiTree(typeIdx);
    const sc = 0.84 + ((i * 37) % 10) * 0.04;
    tMesh.position.set(tx, 0, tz);
    tMesh.rotation.y = (i * 1.7) % (Math.PI * 2);
    tMesh.scale.setScalar(sc);
    scene.add(tMesh);
  });

  /* -------------------------------------------------------------------
     5.8 真实上海 CBD 城市家具与广场景观细节（彻底告别空旷广场，严格数学避让零穿模！）
     包含：地铁2号线玻璃出入口、智慧公交候车亭、花岗岩景观花坛+坐凳、现代雕塑水景池、
           新能源充电桩群、5G 智慧多功能综合灯杆
     ------------------------------------------------------------------- */
  const matPlazaStone = new THREE.MeshStandardMaterial({ color: 0x8d9bab, roughness: 0.72, metalness: 0.12 });
  const matHedge      = new THREE.MeshStandardMaterial({ color: 0x1e5c42, roughness: 0.88 });
  const matBenchWood  = new THREE.MeshStandardMaterial({ color: 0x8c5e3c, roughness: 0.78 });
  const matSculptSteel = new THREE.MeshStandardMaterial({ color: 0xe2eef8, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.88 });
  const matMetroGreen = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const matScreenGlow = new THREE.MeshBasicMaterial({ color: 0x38e8ff });
  const matLampHead   = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  // 1) 上海地铁 2 号线斜坡玻璃出入口（全玻璃雨棚 + 标志性 2 号线绿色发光顶牌 + 下行阶梯）
  function addMetroEntrance(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 6.2), matPlazaStone);
    base.position.y = 0.15; g.add(base);
    // 两侧玻璃挡墙 + 倾斜玻璃屋顶
    [-1.55, 1.55].forEach(sx => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 5.4), matGlassRail);
      wall.position.set(sx, 1.35, 0); g.add(wall);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 5.8), matGlassRail);
    roof.position.set(0, 2.65, 0); roof.rotation.x = -0.14; g.add(roof);
    // 地铁 2 号线标志性翠绿发光门楣 + 入口深色下行梯口
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.42, 0.24), matMetroGreen);
    fascia.position.set(0, 2.88, 2.78); g.add(fascia);
    const stairHole = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 4.4), matDarkSteel);
    stairHole.position.set(0, 0.26, -0.3); g.add(stairHole);
    scene.add(g);
  }
  addMetroEntrance(38, -22, Math.PI * 0.15);   // 陆家嘴站北西出口（靠近明珠环与东方明珠）
  addMetroEntrance(82, 20, -Math.PI * 0.25);   // 陆家嘴站东出口（靠近上海中心前广场，避让明珠环）
  addMetroEntrance(-108, -22, Math.PI * 0.45); // 南京东路外滩出口（远离南京路车道与海关大楼）

  // 2) 上海现代玻璃智慧公交候车亭（悬挑玻璃顶 + 电子到站信息发光屏 + 候车木长椅）
  function addBusShelter(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    [-2.0, 2.0].forEach(sx => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 2.6, 8), matDarkSteel);
      post.position.set(sx, 1.3, -0.65); g.add(post);
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 1.65), matGlassRail);
    canopy.position.set(0, 2.62, 0); g.add(canopy);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.85, 0.08), matGlassRail);
    backGlass.position.set(0, 1.45, -0.65); g.add(backGlass);
    // 竖立电子公交到站智慧屏幕
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 0.24), matDarkSteel);
    kiosk.position.set(1.9, 1.15, -0.4); g.add(kiosk);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.25), matScreenGlow);
    screen.position.set(1.9, 1.35, -0.27); g.add(screen);
    // 候车防腐木坐凳
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.48), matBenchWood);
    bench.position.set(-0.4, 0.55, -0.25); g.add(bench);
    scene.add(g);
  }
  // 2B) 上海外滩/四川中路精修多角度「海派智慧公交站台」（参照上海 71 路/外滩风貌区实景：
  //     花岗岩站台基座 + 黄色无障碍盲道 + 路侧黄色港湾公交标线 + 古铜深灰流线悬挑雨棚 + 高透玻璃顶/背板 +
  //     顶部太阳能板与夜景洗墙灯 + 55寸黄金分割实时到站电子屏 + 双面发光站名牌 + 防腐木长椅 + 分类垃圾箱）
  const BUS_STATION_BOXES = [];
  const BUS_STOPS = [];
  function makeBusScreenTex(stationName, routeLine, subLine) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 420;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#071322'; ctx.fillRect(0, 0, 256, 420);
    // 顶部站名栏
    ctx.fillStyle = '#0f2942'; ctx.fillRect(0, 0, 256, 66);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(0, 62, 256, 4);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 22px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(stationName, 128, 42);
    // 线路号与实时到站预测（黄金分割信息区）
    ctx.fillStyle = '#1e3a5f'; ctx.fillRect(16, 84, 224, 96);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 28px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(routeLine, 28, 124);
    ctx.fillStyle = '#2ee6b8'; ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    ctx.fillText('即将进站 · TSP优先', 28, 160);
    // 线路站序示意条
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(34, 228); ctx.lineTo(222, 228); ctx.stroke();
    [34, 96, 160, 222].forEach((px, k) => {
      ctx.fillStyle = k === 1 ? '#f59e0b' : '#e2e8f0';
      ctx.beginPath(); ctx.arc(px, 228, k === 1 ? 8 : 5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#cbd5e1'; ctx.font = '14px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('易宁街  崇文路  雁翎街  临淀路', 128, 260);
    // 底部两网融合换乘提示
    ctx.fillStyle = '#0d2238'; ctx.fillRect(16, 290, 224, 108);
    ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
    ctx.fillText('雄安智慧公交 · 实时预报', 128, 324);
    ctx.fillStyle = '#94a3b8'; ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText(subLine, 128, 356);
    ctx.fillText('NFC 碰一下 · 语音导乘', 128, 382);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }
  function makeBusNameTex(stationName) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#141c28'; ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(0, 0, 14, 96);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 38px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(stationName, 266, 62);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }
  function makeBusBayTex() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 512, 192);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10;
    ctx.setLineDash([28, 16]);
    ctx.strokeRect(10, 10, 492, 172);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.font = 'bold 54px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BUS  公交停靠站', 256, 114);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }
  const busBayTex = makeBusBayTex();
  const matBronzeFrame = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.38, metalness: 0.72 });
  const matStationRoof = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.42, metalness: 0.65 });
  const matSolarPanel  = new THREE.MeshStandardMaterial({ color: 0x102542, roughness: 0.18, metalness: 0.82 });
  const matTactile     = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.75 });
  const matSoffitLed   = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });

  function addSmartBusStation(cfg) {
    const { x, z, rotY, name, shortName, routeLine, subLine, bayOffsetZ, stopX, stopZ } = cfg;
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;

    // 1. 花岗岩微抬升站台基座 + 前端黄色无障碍盲道（+z 为面向车道一侧）
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 2.25), matPlazaStone);
    base.position.set(0, 0.07, 0.05); base.receiveShadow = true; g.add(base);
    const tactile = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.03, 0.22), matTactile);
    tactile.position.set(0, 0.15, 0.98); g.add(tactile);

    // 2. 三根古铜深灰主立柱（沿后侧 -0.82 排布，为前部留出无障碍候车廊道）
    [-3.6, 0.0, 3.6].forEach(px => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.95, 0.22), matBronzeFrame);
      col.position.set(px, 1.55, -0.82); col.castShadow = true; g.add(col);
      // 悬挑斜撑梁
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 2.15), matBronzeFrame);
      arm.position.set(px, 2.90, 0.10); g.add(arm);
    });

    // 3. 流线海派古铜檐口悬挑雨棚 + 高透玻璃采光顶 + 顶部隐蔽太阳能板 + 底部暖白 LED 洗墙灯带
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.24, 2.35), matStationRoof);
    fascia.position.set(0, 3.04, 0.12); fascia.castShadow = true; g.add(fascia);
    const bronzeTrim = new THREE.Mesh(new THREE.BoxGeometry(9.16, 0.07, 2.40), matBronzeFrame);
    bronzeTrim.position.set(0, 2.94, 0.12); g.add(bronzeTrim);
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.06, 1.45), matGlassRail);
    skylight.position.set(0, 3.17, 0.18); g.add(skylight);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 0.62), matSolarPanel);
    solar.position.set(-1.6, 3.19, -0.58); g.add(solar);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.04, 0.12), matSoffitLed);
    ledStrip.position.set(0, 2.90, 0.55); g.add(ledStrip);

    // 4. 后侧高透钢化玻璃防风背板 + 双面发光城市海报灯箱
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.05, 0.06), matGlassRail);
    backGlass.position.set(-0.9, 1.58, -0.78); g.add(backGlass);
    const adBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.15, 0.24), matBronzeFrame);
    adBox.position.set(-2.95, 1.55, -0.68); g.add(adBox);
    const adGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
    [-0.13, 0.13].forEach(az => {
      const adFace = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.85), adGlowMat);
      adFace.position.set(-2.95, 1.55, -0.68 + az);
      if (az < 0) adFace.rotation.y = Math.PI;
      g.add(adFace);
    });

    // 5. 55寸智慧公交实时到站电子屏立柜（黄金分割排版 + 双面可见）
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.38, 0.28), matBronzeFrame);
    kiosk.position.set(2.95, 1.32, -0.58); kiosk.castShadow = true; g.add(kiosk);
    const scrMat = new THREE.MeshBasicMaterial({ map: makeBusScreenTex(name, routeLine, subLine) });
    const scrF = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.62), scrMat);
    scrF.position.set(2.95, 1.44, -0.43); g.add(scrF);
    const scrB = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.62), scrMat);
    scrB.position.set(2.95, 1.44, -0.73); scrB.rotation.y = Math.PI; g.add(scrB);

    // 6. 顶置双面发光站名灯箱牌
    const signBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 0.18), matBronzeFrame);
    signBox.position.set(0.2, 3.38, 0.95); g.add(signBox);
    const nameMat = new THREE.MeshBasicMaterial({ map: makeBusNameTex(name) });
    const signF = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 0.42), nameMat);
    signF.position.set(0.2, 3.38, 1.05); g.add(signF);
    const signB = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 0.42), nameMat);
    signB.position.set(0.2, 3.38, 0.85); signB.rotation.y = Math.PI; g.add(signB);

    // 7. 人体工学防腐木候车长椅（多条木板 + 古铜扶手）+ 分类垃圾箱
    const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.10, 0.52), matBronzeFrame);
    seatFrame.position.set(0.05, 0.54, -0.34); g.add(seatFrame);
    [-0.14, 0.0, 0.14].forEach(sz => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.06, 0.11), matBenchWood);
      slat.position.set(0.05, 0.62, -0.34 + sz); g.add(slat);
    });
    [-1.4, 0.05, 1.5].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.42), matBronzeFrame);
      leg.position.set(lx, 0.34, -0.34); g.add(leg);
    });
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.86, 0.42), matStationRoof);
    bin.position.set(-4.05, 0.56, -0.45); g.add(bin);

    // 8. 路侧沥青路面黄色港湾公交停靠标线（与站台齐平贴地）
    const bay = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 3.2),
      new THREE.MeshBasicMaterial({ map: busBayTex, transparent: true, depthWrite: false })
    );
    bay.rotation.x = -Math.PI / 2;
    bay.position.set(0, 0.22, bayOffsetZ || 4.8);
    g.add(bay);

    // 9. 候车与上下客动态乘客（2 名候车上客 + 2 名下车离站，公交进站停靠时真实迈步上下车！）
    const boarders = [
      { mesh: buildPedestrianNPC(101 + BUS_STOPS.length * 7, true),  homeX: -0.9, homeZ: 0.72 },
      { mesh: buildPedestrianNPC(103 + BUS_STOPS.length * 7, false), homeX:  1.1, homeZ: 0.72 }
    ];
    boarders.forEach(b => {
      b.mesh.position.set(b.homeX, 0.14, b.homeZ);
      b.mesh.rotation.y = 0; // 面向车道方向候车
      g.add(b.mesh);
    });
    const alighters = [
      { mesh: buildPedestrianNPC(115 + BUS_STOPS.length * 7, true),  sideDir: -1, laneX: -0.5 },
      { mesh: buildPedestrianNPC(118 + BUS_STOPS.length * 7, false), sideDir:  1, laneX:  0.7 }
    ];
    alighters.forEach(a => {
      a.mesh.visible = false;
      a.mesh.position.set(a.laneX, 0.14, 3.0);
      g.add(a.mesh);
    });

    scene.add(g);
    // 注册实体防穿模包围盒（供行人系统严格绕行，绝不穿站台背板/立柱/长椅！）
    BUS_STATION_BOXES.push({ cx: x, cz: z, cos: Math.cos(rotY), sin: Math.sin(rotY), hw: 4.75, hd: 1.25 });
    BUS_STOPS.push({ name, shortName, pos: new THREE.Vector3(stopX, 0.5, stopZ), boarders, alighters, needsReset: false });
  }

  // 站台 1：容东·市民中心站（位于雄安印象/科创中心前 z=42，避开 z=32 龙门架，左转过桥前停靠！）
  addSmartBusStation({
    x: bundRoadX(42) - 10.2, z: 42, rotY: Math.PI * 0.5 + 0.14,
    name: '容东·市民中心站', shortName: '容东站',
    routeLine: '雄安 901 路', subLine: '经白洋淀大桥直达启动区',
    bayOffsetZ: 5.1, stopX: bundRoadX(42) - 4.7, stopZ: 42
  });
  // 站台 2：启动区·临淀路站（启动区临淀路东侧人行道 z=26，过桥后沿水系北向停靠！）
  addSmartBusStation({
    x: 32.0, z: 26, rotY: -Math.PI * 0.5 + 0.08,
    name: '启动区·临淀路站', shortName: '临淀站',
    routeLine: '雄安 901 路', subLine: '智慧绿波 · TSP 公交信号优先',
    bayOffsetZ: 5.2, stopX: 25.8, stopZ: 26
  });
  addBusShelter(106, -10.5, -0.32);
  addBusShelter(88, 76, Math.PI);

  // 3) 写字楼前花岗岩模纹花坛 + 灌木绿篱 + 镶边坐凳（填补建筑前广场空旷感）
  function addPlazaPlanter(x, z, w, d, rotY = 0, withTree = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.58, d), matPlazaStone);
    wall.position.y = 0.29; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(w - 0.55, 0.46, d - 0.55), matHedge);
    hedge.position.y = 0.68; hedge.castShadow = true; g.add(hedge);
    // 两侧防腐木休憩坐凳条
    [-d / 2 - 0.22, d / 2 + 0.22].forEach(sz => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.12, 0.36), matBenchWood);
      seat.position.set(0, 0.48, sz); g.add(seat);
    });
    if (withTree) {
      const tr = buildShanghaiTree(Math.abs(Math.floor(x + z)) % 4);
      tr.scale.setScalar(0.75); tr.position.y = 0.6; g.add(tr);
    }
    scene.add(g);
  }
  // 精准安放在各写字楼前广场与宽阔街角空地（已校核零道路/建筑碰撞）
  [
    [136, -14, 6.5, 3.2, -0.32, true],
    [144, -20, 5.5, 3.0, -0.32, false],
    [136,  24, 6.2, 3.0, -0.30, true],
    [ 84,  52, 6.0, 2.8,  0.10, true],
    [108,  52, 6.0, 2.8,  0.00, false],
    [ 44,  52, 5.8, 2.8,  0.05, true],
    [136,  80, 6.2, 3.0,  0.00, true],
    [ 64,  84, 5.5, 2.8,  0.00, false],
    [-106, 26, 5.8, 2.8,  0.12, true],
    [-114, -44, 5.8, 2.8, 0.10, true],
    [-102, 78, 6.4, 3.0,  0.12, true],
    [-106, -84, 6.0, 2.8, 0.10, false]
  ].forEach(p => addPlazaPlanter(...p));

  // 4) 陆家嘴 CBD 现代艺术雕塑水景喷泉池（镜面不锈钢莫比乌斯环雕塑 + 发光水池）
  function addArtFountain(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.55, 28), matPlazaStone);
    rim.position.y = 0.28; rim.receiveShadow = true; g.add(rim);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(3.1, 28), new THREE.MeshStandardMaterial({ color: 0x165e8c, emissive: 0x0ea5e9, emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.6 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.57; g.add(pool);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.24, 12, 32), matSculptSteel);
    ring1.position.y = 2.15; ring1.rotation.y = 0.4; ring1.castShadow = true; g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.18, 10, 28), matSculptSteel);
    ring2.position.y = 2.15; ring2.rotation.set(0.6, -0.7, 0.3); g.add(ring2);
    scene.add(g);
  }
  addArtFountain(106, 36);  // 上海中心与环球金融中心之间的艺术水景广场（远离银城中路）
  addArtFountain(36, 12);   // 国金中心西北前广场水景雕塑
  addArtFountain(-96, 86);  // 外滩南侧广场艺术水景（远离四川中路）

  // 5) 新能源智慧充电桩群（落地在两处充电诱导枢纽，与 W5 诱导飞线完美呼应！）
  function addChargingBay(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 4.2), matAsphaltPlain);
    pad.position.y = 0.09; g.add(pad);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.16, 3.6), matGlassRail);
    canopy.position.set(0, 2.75, 0); g.add(canopy);
    [-2.8, 0, 2.8].forEach(cx => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), matDarkSteel);
      col.position.set(cx, 1.35, -1.3); g.add(col);
      // 充电桩本体 + 翠绿发光状态条
      const chg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.45, 0.32), matWhiteSteel);
      chg.position.set(cx + 0.5, 0.8, -1.1); g.add(chg);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.35), matMetroGreen);
      led.position.set(cx + 0.5, 0.85, -1.1); g.add(led);
    });
    scene.add(g);
  }
  addChargingBay(-122, 72, 0.14); // 浦西外滩南侧智慧充电站
  addChargingBay(56, 50, 0);      // 陆家嘴国金中心南侧智慧充电站

  // 6) 上海 5G 智慧多功能综合路灯杆（沿主干道人行道布设，自动避开所有路口！）
  const smartLampCoords = [];
  for (let z = -102; z <= 102; z += 22) {
    const bx = bundRoadX(z);
    if (!isInsideIntersection(bx - 8.8, z, 2.5)) smartLampCoords.push([bx - 8.8, z, 1]);
    if (!isInsideIntersection(bx + 8.6, z, 2.5)) smartLampCoords.push([bx + 8.6, z, -1]);
  }
  [PATH_LJZ_WEST, PATH_CENTURY, PATH_RING_SE, PATH_YINCHENG].forEach(path => {
    const pts = new THREE.CatmullRomCurve3(path).getPoints(7);
    pts.forEach((p, idx) => {
      if (idx === 0 || idx === pts.length - 1) return;
      const nxt = pts[idx + 1], tan = new THREE.Vector3().subVectors(nxt, p).normalize();
      const lx = p.x - tan.z * 8.2, lz = p.z + tan.x * 8.2;
      if (!isInsideIntersection(lx, lz, 3.0)) smartLampCoords.push([lx, lz, 1]);
    });
  });
  const sPoleGeo = new THREE.CylinderGeometry(0.09, 0.14, 5.4, 6);
  const sBulbGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const sPoles = new THREE.InstancedMesh(sPoleGeo, matDarkSteel, smartLampCoords.length);
  const sBulbs = new THREE.InstancedMesh(sBulbGeo, matLampHead, smartLampCoords.length);
  const sDum = new THREE.Object3D();
  smartLampCoords.forEach(([lx, lz], i) => {
    sDum.position.set(lx, 2.7, lz); sDum.scale.set(1, 1, 1); sDum.rotation.set(0, 0, 0); sDum.updateMatrix();
    sPoles.setMatrixAt(i, sDum.matrix);
    sDum.position.set(lx, 5.45, lz); sDum.updateMatrix();
    sBulbs.setMatrixAt(i, sDum.matrix);
  });
  scene.add(sPoles, sBulbs);

  // 7) 陆家嘴实景写字楼大堂悬挑肋条玻璃雨棚 + 底层商业发光橱窗（还原 Tiffany/国金悬挑玻璃顶与暖光石材柱廊）
  const matTiffanyGlow = new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x2dd4bf, emissiveIntensity: 0.75, roughness: 0.22 });
  const matWarmShopGlow = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.65, roughness: 0.25 });
  const matWarmStone = new THREE.MeshStandardMaterial({ color: 0xc2b29f, emissive: 0xd97706, emissiveIntensity: 0.14, roughness: 0.55 });
  function addPorteCochere(x, z, rotY, style = 'glass') {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    // 底层商业发光橱窗背墙
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 0.45),
      style === 'tiffany' ? matTiffanyGlow : matWarmShopGlow
    );
    shop.position.set(0, 1.4, -1.6); g.add(shop);
    // 顶部品牌深灰/暖石门楣
    const header = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.52, 0.6), style === 'warm' ? matWarmStone : matDarkSteel);
    header.position.set(0, 3.05, -1.52); g.add(header);
    // 悬挑肋条玻璃/暖石雨棚（向前伸出 3.2m，下设双排细柱）
    const roofMat = style === 'warm' ? matWarmStone : matGlassRail;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 3.4), roofMat);
    canopy.position.set(0, 3.15, 0.1); canopy.castShadow = true; g.add(canopy);
    // 雨棚金属纵肋条（还原实景照玻璃顶棚的清晰钢构肌理）
    for (let rx = -2.4; rx <= 2.45; rx += 0.8) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 3.36), matDarkSteel);
      rib.position.set(rx, 3.22, 0.1); g.add(rib);
    }
    // 门前立柱
    [-2.2, 2.2].forEach(cx => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), style === 'warm' ? matWarmStone : matWhiteSteel);
      col.position.set(cx, 1.55, 1.45); g.add(col);
    });
    scene.add(g);
  }
  // 紧贴核心写字楼裙楼迎街面布设（与裙楼嵌合，远离车道与已设广场设施）
  addPorteCochere(43, 18, -Math.PI * 0.5, 'tiffany');   // 国金中心西侧旗舰橱窗与玻璃雨棚
  addPorteCochere(86, 28, -Math.PI * 0.72, 'warm');     // 上海中心西北大堂暖石柱廊雨棚
  addPorteCochere(108, 18, -Math.PI * 0.72, 'tiffany'); // 环球金融中心西南侧玻璃雨棚（远离银城中路）
  addPorteCochere(132, -26, Math.PI * 0.30, 'warm');    // 金茂大厦东南大堂暖光雨棚
  addPorteCochere(148, -4, -Math.PI * 0.5, 'tiffany');  // 陆家嘴东翼商业裙楼发光门头

  // 8) 写字楼侧翼地下车库坡道入口（低矮石材挡墙 + 下行暗色坡道 + 发光限高门架）
  function addGarageRamp(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 6.0), matAsphaltPlain);
    ramp.position.set(0, 0.10, 0); g.add(ramp);
    [-1.5, 1.5].forEach(sx => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 6.0), matPlazaStone);
      wall.position.set(sx, 0.42, 0); g.add(wall);
    });
    // 限高入口龙门 + 翠绿入口指示灯条
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.28, 0.28), matDarkSteel);
    beam.position.set(0, 2.05, 2.7); g.add(beam);
    const led = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.32), matMetroGreen);
    led.position.set(0, 2.05, 2.7); g.add(led);
    [-1.5, 1.5].forEach(sx => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.0, 0.22), matDarkSteel);
      p.position.set(sx, 1.0, 2.7); g.add(p);
    });
    scene.add(g);
  }
  addGarageRamp(106, 40, Math.PI * 0.15);   // 上海中心南侧地库坡道
  addGarageRamp(144, 36, -Math.PI * 0.20);  // 环球金融中心东侧商办地库坡道（彻底移出世纪大道斑马线！）
  addGarageRamp(-112, 14, Math.PI * 0.45);  // 外滩商办区地下车库入口

  // 9) 主干道中央金属隔离护栏（沿中山东一路、世纪大道、陆家嘴西路中线铺设，自动在所有路口断开！）
  const medianSegs = [];
  [PATH_ZHONGSHAN, PATH_CENTURY, PATH_LJZ_WEST].forEach(path => {
    const c = new THREE.CatmullRomCurve3(path);
    const n = Math.floor(c.getLength() / 3.2);
    const pts = c.getPoints(n);
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], nxt = pts[i + 1];
      if (isInsideIntersection(p.x, p.z, 2.4)) continue;
      const ang = Math.atan2(nxt.x - p.x, nxt.z - p.z);
      medianSegs.push([p.x, p.z, ang]);
    }
  });
  const medGeo = new THREE.BoxGeometry(0.16, 0.62, 2.8);
  const medMesh = new THREE.InstancedMesh(medGeo, matWhiteSteel, medianSegs.length);
  medianSegs.forEach(([mx, mz, ang], i) => {
    sDum.position.set(mx, 0.50, mz); sDum.rotation.set(0, ang, 0); sDum.scale.set(1, 1, 1); sDum.updateMatrix();
    medMesh.setMatrixAt(i, sDum.matrix);
  });
  scene.add(medMesh);

  // 10) 路口人行道圆弧防撞石柱群（逐个对全部 13 条弯曲道路做精确净空检测，100% 落在人行道外缘，绝不落入斑马线或机动车道！）
  const allCoreRoadSpecs = [
    [PATH_ZHONGSHAN, 14.5], [PATH_SICHUAN, 10.5], [PATH_BEIJING, 10.5], [PATH_NANJING, 11.5], [PATH_YANAN, 12.5],
    [PATH_LJZ_WEST, 12.5], [PATH_RB_WEST, 13.5], [PATH_CENTURY, 16.5], [PATH_RING_N, 12.5],
    [PATH_RING_SE, 12.5], [PATH_DONGTAI, 12.5], [PATH_FENGHE, 10.5], [PATH_YINCHENG, 12.0]
  ].map(([pts, w]) => ({ pts: new THREE.CatmullRomCurve3(pts).getPoints(28), hw: w * 0.5 }));

  function isOnRoadAsphalt(px, pz, margin = 1.25) {
    for (let r = 0; r < allCoreRoadSpecs.length; r++) {
      const { pts, hw } = allCoreRoadSpecs[r];
      const limit = hw + margin;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i].x, az = pts[i].z, bx = pts[i + 1].x, bz = pts[i + 1].z;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
        if (Math.hypot(px - (ax + t * dx), pz - (az + t * dz)) < limit) return true;
      }
    }
    return false;
  }

  const bollardPts = [];
  INTERSECTIONS.forEach(it => {
    const rOut = it.r + 3.2;
    for (let k = 0; k < 4; k++) {
      const baseAng = it.ang + Math.PI * 0.25 + k * Math.PI * 0.5;
      [-0.12, 0, 0.12].forEach(da => {
        const bx = it.x + Math.cos(baseAng + da) * rOut;
        const bz = it.z + Math.sin(baseAng + da) * rOut;
        if (bx > westBankX(bz) - 2.5 && bx < eastBankX(bz) + 2.5) return; // 不落入江面
        if (isInsideIntersection(bx, bz, 1.2)) return;                     // 不落入路口核心区
        if (isOnRoadAsphalt(bx, bz, 1.35)) return;                         // 严格禁止落入任何车道、斑马线或路缘石上！
        bollardPts.push([bx, bz]);
      });
    }
  });
  const bolGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.68, 8);
  const bolMesh = new THREE.InstancedMesh(bolGeo, matPlazaStone, bollardPts.length);
  bollardPts.forEach(([bx, bz], i) => {
    sDum.position.set(bx, 0.34, bz); sDum.rotation.set(0, 0, 0); sDum.scale.set(1, 1, 1); sDum.updateMatrix();
    bolMesh.setMatrixAt(i, sDum.matrix);
  });
  scene.add(bolMesh);

  /* -------------------------------------------------------------------
     5.9 外围城市远景延展区（LOD 低精背景城市基底 + 延伸黄浦江 + 简版路网 + 400+ 低多边形远景建筑群）
     目的：填满外围空旷网格，营造无边大上海都市天际线氛围，同时保持中央 320×240 核心展示区为视觉与交互焦点，
          不改变任何镜头缩放/平移边界，使用 InstancedMesh 确保 60FPS 零掉帧！
     ------------------------------------------------------------------- */
  function westBankXExt(z) {
    if (z < -120) return westBankX(-120) + Math.sin((z + 120) / 180) * 28;
    if (z >  120) return westBankX(120)  + Math.sin((z - 120) / 180) * 24;
    return westBankX(z);
  }
  function eastBankXExt(z) {
    if (z < -120) return eastBankX(-120) + Math.sin((z + 120) / 180) * 28;
    if (z >  120) return eastBankX(120)  + Math.sin((z - 120) / 180) * 24;
    return eastBankX(z);
  }

  const EXT_X = 470, EXT_Z = 380;
  const matOuterLand = new THREE.MeshStandardMaterial({ color: 0x1e2e42, roughness: 0.90, metalness: 0.06 });
  const matOuterRoad = new THREE.MeshStandardMaterial({ color: 0x16202e, roughness: 0.86, metalness: 0.10 });
  const matOuterBridge = new THREE.MeshStandardMaterial({ color: 0x2a3b4e, roughness: 0.72, metalness: 0.25 });

  // 外围延伸主干道低精沥青贴图（与核心区同色系深灰沥青 + 柔和淡双黄线，边界过渡丝滑自然！）
  function makeOuterRoadTex() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#1b2533';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(203,213,225,0.38)';
    g.fillRect(8, 0, 4, 256); g.fillRect(244, 0, 4, 256);
    g.fillStyle = 'rgba(234,179,8,0.55)';
    g.fillRect(123, 0, 3, 256); g.fillRect(130, 0, 3, 256);
    g.fillStyle = 'rgba(203,213,225,0.32)';
    for (let y = 12; y < 256; y += 56) { g.fillRect(64, y, 3, 26); g.fillRect(189, y, 3, 26); }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAniso;
    return tex;
  }
  const matOuterExtRoad = new THREE.MeshStandardMaterial({ map: makeOuterRoadTex(), roughness: 0.82, metalness: 0.12, side: THREE.DoubleSide });

  // 1) 外围连续延伸两岸陆地（yTop = -0.02，几乎与核心展示台 0.0 完全齐平，彻底消除边界断崖！）
  const extBankZs = Array.from({ length: 49 }, (_, i) => -EXT_Z + (i / 48) * (EXT_Z * 2));
  const extWestPoly = [[-EXT_X, -EXT_Z], ...extBankZs.map(z => [westBankXExt(z), z]), [-EXT_X, EXT_Z]];
  const extEastPoly = [[EXT_X, EXT_Z], ...[...extBankZs].reverse().map(z => [eastBankXExt(z), z]), [EXT_X, -EXT_Z]];
  scene.add(makeExtrudedPoly(extWestPoly, -4.6, -0.02, matOuterLand));
  scene.add(makeExtrudedPoly(extEastPoly, -4.6, -0.02, matOuterLand));

  // 2) 南北延伸黄浦江河道（共享动态法线波纹材质，直通远方天际线）
  [[-EXT_Z, -118], [118, EXT_Z]].forEach(([z0, z1]) => {
    const zs = Array.from({ length: 15 }, (_, i) => z0 + (i / 14) * (z1 - z0));
    const poly = [
      ...zs.map(z => [westBankXExt(z) - 2, z]),
      ...[...zs].reverse().map(z => [eastBankXExt(z) + 2, z])
    ];
    const extRiver = makeExtrudedPoly(poly, -4.2, -1.72, riverWater.material);
    extRiver.receiveShadow = false;
    scene.add(extRiver);
  });

  // 3) 核心区全部 15 条边界道路无缝顺延出界直通天际线（彻底消除核心边界道路被截断的问题！）
  const extRoadPolylines = [];
  function addOuterExtRoad(ctrlPts, width, yStart = 0.17) {
    const curve = new THREE.CatmullRomCurve3(ctrlPts);
    const totalLen = curve.getLength();
    const steps = Math.max(16, Math.floor(totalLen / 8));
    const pts = curve.getPoints(steps);
    extRoadPolylines.push({ pts, hw: width * 0.5 });

    const pos = [], uvs = [], idx = [];
    let cum = 0;
    const hw = width * 0.5;
    for (let i = 0; i <= steps; i++) {
      const p = pts[i];
      if (i > 0) cum += p.distanceTo(pts[i - 1]);
      const pPrev = pts[Math.max(0, i - 1)];
      const pNext = pts[Math.min(steps, i + 1)];
      const tan = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x);
      // 前 18m 从核心路面精确高程 yStart 平滑顺接到外围地面 0.08，零台阶、零折痕！
      const blend = Math.min(1, cum / 18);
      const y = yStart * (1 - blend) + 0.08 * blend;
      pos.push(p.x - right.x * hw, y, p.z - right.z * hw, p.x + right.x * hw, y, p.z + right.z * hw);
      uvs.push(0, cum / 18, 1, cum / 18);
      if (i < steps) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matOuterExtRoad);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // 北向延伸（5 条主干道从 z=-116 无缝延伸至 z=-380）
  addOuterExtRoad(Array.from({ length: 8 }, (_, i) => { const z = -116 - (i / 7) * 264; return new THREE.Vector3(westBankXExt(z) - 18.0, 0, z); }), 14.5, 0.20);
  addOuterExtRoad(Array.from({ length: 8 }, (_, i) => { const z = -116 - (i / 7) * 264; return new THREE.Vector3(westBankXExt(z) - 66.0, 0, z); }), 10.5, 0.16);
  addOuterExtRoad(Array.from({ length: 8 }, (_, i) => { const z = -116 - (i / 7) * 264; return new THREE.Vector3(eastBankXExt(z) + 24.0, 0, z); }), 12.5, 0.18);
  addOuterExtRoad([new THREE.Vector3(58, 0, -116), new THREE.Vector3(52, 0, -240), new THREE.Vector3(44, 0, -380)], 12.5, 0.18);
  addOuterExtRoad([new THREE.Vector3(128, 0, -116), new THREE.Vector3(132, 0, -240), new THREE.Vector3(138, 0, -380)], 12.0, 0.17);
  // 南向延伸（4 条主干道从 z=+116 无缝延伸至 z=+380）
  addOuterExtRoad(Array.from({ length: 8 }, (_, i) => { const z = 116 + (i / 7) * 264; return new THREE.Vector3(westBankXExt(z) - 18.0, 0, z); }), 14.5, 0.20);
  addOuterExtRoad(Array.from({ length: 8 }, (_, i) => { const z = 116 + (i / 7) * 264; return new THREE.Vector3(westBankXExt(z) - 66.0, 0, z); }), 10.5, 0.16);
  addOuterExtRoad(Array.from({ length: 8 }, (_, i) => { const z = 116 + (i / 7) * 264; return new THREE.Vector3(eastBankXExt(z) + 26.0, 0, z); }), 12.5, 0.18);
  addOuterExtRoad([new THREE.Vector3(126, 0, 116), new THREE.Vector3(130, 0, 240), new THREE.Vector3(136, 0, 380)], 12.0, 0.17);
  // 西向延伸（3 条浦西东西干道从 x=-156 沿原斜角延伸至 x=-470）
  addOuterExtRoad([new THREE.Vector3(-156, 0, -68), new THREE.Vector3(-310, 0, -88), new THREE.Vector3(-470, 0, -108)], 10.5, 0.16);
  addOuterExtRoad([new THREE.Vector3(-156, 0, -10), new THREE.Vector3(-310, 0, -24), new THREE.Vector3(-470, 0, -38)], 11.5, 0.17);
  addOuterExtRoad([new THREE.Vector3(-156, 0, 56),  new THREE.Vector3(-310, 0, 44),  new THREE.Vector3(-470, 0, 32)],  12.5, 0.17);
  // 东向延伸（3 条浦东干道含斜向世纪大道从 x=+156 沿原斜角延伸至 x=+470）
  addOuterExtRoad([new THREE.Vector3(156, 0, -56), new THREE.Vector3(310, 0, -38), new THREE.Vector3(470, 0, -20)], 10.5, 0.16);
  addOuterExtRoad([new THREE.Vector3(156, 0, 18),  new THREE.Vector3(310, 0, 72),  new THREE.Vector3(470, 0, 128)], 16.5, 0.20);
  addOuterExtRoad([new THREE.Vector3(156, 0, 64),  new THREE.Vector3(310, 0, 50),  new THREE.Vector3(470, 0, 36)],  12.5, 0.18);

  // 外围辅助横向/纵向联络骨架网（位于延伸主干道之下 y = 0.03，与延伸干道交织成完整大上海路网）
  const outerRoadXs = [-400, -330, -260, -195, 195, 260, 330, 400];
  const outerRoadZs = [-315, -245, -180, 180, 245, 315];
  outerRoadXs.forEach(rx => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.06, EXT_Z * 2), matOuterRoad);
    seg.position.set(rx, 0.01, 0);
    scene.add(seg);
  });
  outerRoadZs.forEach(rz => {
    const wEnd = westBankXExt(rz) - 3;
    const eStart = eastBankXExt(rz) + 3;
    const wLen = wEnd - (-EXT_X);
    if (wLen > 20) {
      const mW = new THREE.Mesh(new THREE.BoxGeometry(wLen, 0.06, 9.5), matOuterRoad);
      mW.position.set(-EXT_X + wLen * 0.5, 0.01, rz);
      scene.add(mW);
    }
    const eLen = EXT_X - eStart;
    if (eLen > 20) {
      const mE = new THREE.Mesh(new THREE.BoxGeometry(eLen, 0.06, 9.5), matOuterRoad);
      mE.position.set(eStart + eLen * 0.5, 0.01, rz);
      scene.add(mE);
    }
    // 远端南北各架 1 座简版跨江大桥（北侧杨浦方向、南侧南浦方向）
    if (Math.abs(rz) === 245) {
      const span = eStart - wEnd + 14;
      const midX = (wEnd + eStart) * 0.5;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 1.4, 10.5), matOuterBridge);
      deck.position.set(midX, 3.8, rz);
      scene.add(deck);
      [-span * 0.24, span * 0.24].forEach(ox => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.2, 26, 2.2), matOuterBridge);
        pylon.position.set(midX + ox, 13, rz);
        scene.add(pylon);
      });
    }
  });

  // 辅助：检测某外围建筑中心是否落在任意延伸主干道上（确保 0 建筑压路！）
  function hitsExtRoad(px, pz) {
    for (let r = 0; r < extRoadPolylines.length; r++) {
      const { pts, hw } = extRoadPolylines[r];
      const pad = hw + 8.5;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i].x, az = pts[i].z, bx = pts[i + 1].x, bz = pts[i + 1].z;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
        const dist = Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
        if (dist < pad) return true;
      }
    }
    return false;
  }

  // 4) 外围 5 款雄安新区特色建筑群（参照雄安真实建筑风貌：容东新中式坡顶、启动区退台玻璃总部、
  //    雄安商务朱红飞檐综合体、雄安图书馆“简牍”竖格栅馆、雄安体育中心“山水印章”圆润展馆；全 InstancedMesh 保持 60fps！）
  function makeXACtxTex(bg, winA, winB, accent, verticalRibs = false) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 128, 256);
    if (verticalRibs) {
      for (let x = 0; x < 128; x += 12) {
        g.fillStyle = accent; g.fillRect(x, 0, 3, 256);
        for (let y = 12; y < 248; y += 22) {
          g.fillStyle = ((x + y) % 3 === 0) ? winA : winB;
          g.fillRect(x + 4, y, 7, 13);
        }
      }
    } else {
      for (let y = 10; y < 248; y += 20) {
        g.fillStyle = accent; g.fillRect(0, y - 3, 128, 2);
        for (let x = 8; x < 120; x += 16) {
          const r = (x * 7 + y * 13) % 11;
          if (r < 7) {
            g.fillStyle = r < 4 ? winA : winB;
            g.fillRect(x, y, 10, 11);
          }
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // 5 款雄安代表性建筑材质 + 屋檐/退台点缀材质
  const matXARongdong = new THREE.MeshStandardMaterial({ map: makeXACtxTex('#3b4654', '#ffe4a8', '#93c5fd', 'rgba(214,195,165,0.35)'), roughness: 0.68, metalness: 0.22 });
  const matXATerrace  = new THREE.MeshStandardMaterial({ map: makeXACtxTex('#1c3550', '#7dd3fc', '#fef08a', 'rgba(56,189,248,0.35)'), roughness: 0.34, metalness: 0.62 });
  const matXABizRed   = new THREE.MeshStandardMaterial({ map: makeXACtxTex('#5c3436', '#fde68a', '#bae6fd', 'rgba(220,160,120,0.35)'), roughness: 0.62, metalness: 0.28 });
  const matXALibrary  = new THREE.MeshStandardMaterial({ map: makeXACtxTex('#2b3b4c', '#fef3c7', '#7dd3fc', 'rgba(230,190,122,0.58)', true), roughness: 0.45, metalness: 0.48 });
  const matXASports   = new THREE.MeshStandardMaterial({ map: makeXACtxTex('#243c54', '#5eead4', '#fef08a', 'rgba(186,230,253,0.45)'), roughness: 0.32, metalness: 0.58 });
  const matXASlateRoof = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.72, metalness: 0.32 });
  const matXAGoldTrim  = new THREE.MeshStandardMaterial({ color: 0xd6b06b, emissive: 0x8a6420, emissiveIntensity: 0.28, roughness: 0.38, metalness: 0.65 });
  const matXACyanRing  = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x1e6091, emissiveIntensity: 0.42, roughness: 0.25, metalness: 0.55 });

  // 5 个分桶对应 5 款雄安特色建筑原型
  const xaBuckets = [[], [], [], [], []];

  // 确定性伪随机函数，保证每次刷新天际线稳定美观
  function ctxRand(seed) {
    const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  }

  let cSeed = 1;
  for (let gx = -442; gx <= 442; gx += 26) {
    for (let gz = -356; gz <= 356; gz += 26) {
      cSeed++;
      const jx = (ctxRand(cSeed * 3.1) - 0.5) * 7;
      const jz = (ctxRand(cSeed * 5.7) - 0.5) * 7;
      const bx = gx + jx, bz = gz + jz;

      // 严格避开中央 320×240 核心展示区（留 14m 缓冲带，绝不遮挡或侵入核心建筑！）
      if (Math.abs(bx) < 174 && Math.abs(bz) < 134) continue;
      // 严格避开延伸白洋淀水系河道与两岸滨水留白
      if (bx > westBankXExt(bz) - 18 && bx < eastBankXExt(bz) + 18) continue;
      // 严格避开全部 15 条无缝延伸主干道与外围骨架干道
      if (hitsExtRoad(bx, bz)) continue;
      if (outerRoadXs.some(rx => Math.abs(bx - rx) < 11.5)) continue;
      if (outerRoadZs.some(rz => Math.abs(bz - rz) < 11.5)) continue;
      // 偶发空地作为街区公园/绿地透气感
      if (ctxRand(cSeed * 7.3) < 0.12) continue;

      // 距离核心区越远，建筑高度越平滑衰减，托举中央启动区与容东核心天际线
      const dxCore = Math.max(0, Math.abs(bx) - 165);
      const dzCore = Math.max(0, Math.abs(bz) - 125);
      const distCore = Math.hypot(dxCore, dzCore);
      const falloff = Math.max(0.28, 1 - distCore / 330);

      const isStartup = bx > 0;
      const baseH = (isStartup ? 14 : 11) + ctxRand(cSeed * 11.3) * (isStartup ? 34 : 22);
      const h = Math.max(7.5, baseH * falloff);
      const w = 11 + ctxRand(cSeed * 13.7) * 8;
      const d = 11 + ctxRand(cSeed * 17.9) * 8;
      const rot = (ctxRand(cSeed * 19.1) > 0.85) ? (Math.PI * 0.25) : 0;

      // 按片区特征自然分配 5 款雄安建筑：容东西侧多新中式坡顶/商务朱红/简牍馆，启动区东侧多退台玻璃总部/简牍馆/山水印章圆馆
      const rv = ctxRand(cSeed * 23.3);
      let typeIdx;
      if (isStartup) {
        typeIdx = rv < 0.34 ? 1 : (rv < 0.56 ? 3 : (rv < 0.74 ? 4 : (rv < 0.88 ? 2 : 0)));
      } else {
        typeIdx = rv < 0.36 ? 0 : (rv < 0.60 ? 2 : (rv < 0.78 ? 3 : (rv < 0.90 ? 1 : 4)));
      }
      xaBuckets[typeIdx].push({ x: bx, z: bz, w, h, d, rot });
    }
  }

  const ctxBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const ctxHipRoofGeo = new THREE.ConeGeometry(0.76, 1, 4); ctxHipRoofGeo.rotateY(Math.PI * 0.25);
  const ctxCylGeo = new THREE.CylinderGeometry(0.5, 0.54, 1, 12);
  const ctxRingGeo = new THREE.CylinderGeometry(0.62, 0.56, 1, 12);

  // 原型 0：容东「新中式坡顶公建/住宅」（米灰窗光主楼 + 深灰四坡飞檐大屋顶 + 金边檐口）
  if (xaBuckets[0].length) {
    const list = xaBuckets[0];
    const bodyIM = new THREE.InstancedMesh(ctxBoxGeo, matXARongdong, list.length);
    const roofIM = new THREE.InstancedMesh(ctxHipRoofGeo, matXASlateRoof, list.length);
    const eaveIM = new THREE.InstancedMesh(ctxBoxGeo, matXAGoldTrim, list.length);
    list.forEach((b, i) => {
      const bh = b.h * 0.78, rh = Math.max(2.6, b.h * 0.24);
      sDum.position.set(b.x, bh * 0.5 - 0.02, b.z); sDum.rotation.set(0, b.rot, 0); sDum.scale.set(b.w, bh, b.d); sDum.updateMatrix();
      bodyIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, bh + 0.22, b.z); sDum.scale.set(b.w * 1.12, 0.55, b.d * 1.12); sDum.updateMatrix();
      eaveIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, bh + rh * 0.5 + 0.45, b.z); sDum.scale.set(b.w * 1.10, rh, b.d * 1.10); sDum.updateMatrix();
      roofIM.setMatrixAt(i, sDum.matrix);
    });
    scene.add(bodyIM, eaveIM, roofIM);
  }
  // 原型 1：启动区「退台生态总部塔楼」（宽大裙楼 + 收分玻璃主塔 + 顶部青蓝光冠）
  if (xaBuckets[1].length) {
    const list = xaBuckets[1];
    const lowIM = new THREE.InstancedMesh(ctxBoxGeo, matXATerrace, list.length);
    const topIM = new THREE.InstancedMesh(ctxBoxGeo, matXATerrace, list.length);
    const capIM = new THREE.InstancedMesh(ctxBoxGeo, matXACyanRing, list.length);
    list.forEach((b, i) => {
      const h1 = b.h * 0.42, h2 = b.h * 0.58;
      sDum.position.set(b.x, h1 * 0.5 - 0.02, b.z); sDum.rotation.set(0, b.rot, 0); sDum.scale.set(b.w * 1.08, h1, b.d * 1.08); sDum.updateMatrix();
      lowIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, h1 + h2 * 0.5 - 0.02, b.z); sDum.scale.set(b.w * 0.74, h2, b.d * 0.74); sDum.updateMatrix();
      topIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, b.h + 0.35, b.z); sDum.scale.set(b.w * 0.78, 0.85, b.d * 0.78); sDum.updateMatrix();
      capIM.setMatrixAt(i, sDum.matrix);
    });
    scene.add(lowIM, topIM, capIM);
  }
  // 原型 2：雄安商务「朱红飞檐综合体」（朱红窗光裙楼 + 现代玻璃上塔 + 深灰悬挑飞檐）
  if (xaBuckets[2].length) {
    const list = xaBuckets[2];
    const baseIM = new THREE.InstancedMesh(ctxBoxGeo, matXABizRed, list.length);
    const eaveIM = new THREE.InstancedMesh(ctxBoxGeo, matXASlateRoof, list.length);
    const upIM   = new THREE.InstancedMesh(ctxBoxGeo, matXARongdong, list.length);
    list.forEach((b, i) => {
      const h1 = Math.max(4.5, b.h * 0.48), h2 = b.h * 0.52;
      sDum.position.set(b.x, h1 * 0.5 - 0.02, b.z); sDum.rotation.set(0, b.rot, 0); sDum.scale.set(b.w * 1.12, h1, b.d * 1.12); sDum.updateMatrix();
      baseIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, h1 + 0.35, b.z); sDum.scale.set(b.w * 1.24, 0.72, b.d * 1.24); sDum.updateMatrix();
      eaveIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, h1 + 0.65 + h2 * 0.5, b.z); sDum.scale.set(b.w * 0.78, h2, b.d * 0.78); sDum.updateMatrix();
      upIM.setMatrixAt(i, sDum.matrix);
    });
    scene.add(baseIM, eaveIM, upIM);
  }
  // 原型 3：雄安图书馆「简牍竖格栅文化建筑」（宽幅简牍竖向金肋体量 + 顶部暖金屋檐框）
  if (xaBuckets[3].length) {
    const list = xaBuckets[3];
    const bodyIM = new THREE.InstancedMesh(ctxBoxGeo, matXALibrary, list.length);
    const roofIM = new THREE.InstancedMesh(ctxBoxGeo, matXAGoldTrim, list.length);
    list.forEach((b, i) => {
      const hL = Math.min(20, b.h * 0.86);
      sDum.position.set(b.x, hL * 0.5 - 0.02, b.z); sDum.rotation.set(0, b.rot, 0); sDum.scale.set(b.w * 1.18, hL, b.d * 0.96); sDum.updateMatrix();
      bodyIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, hL + 0.42, b.z); sDum.scale.set(b.w * 1.26, 0.85, b.d * 1.04); sDum.updateMatrix();
      roofIM.setMatrixAt(i, sDum.matrix);
    });
    scene.add(bodyIM, roofIM);
  }
  // 原型 4：雄安体育/科创「山水印章圆润展馆」（十二边形玻璃圆塔 + 悬挑水波飞檐冠环）
  if (xaBuckets[4].length) {
    const list = xaBuckets[4];
    const cylIM = new THREE.InstancedMesh(ctxCylGeo, matXASports, list.length);
    const crownIM = new THREE.InstancedMesh(ctxRingGeo, matXACyanRing, list.length);
    list.forEach((b, i) => {
      const diam = Math.min(b.w, b.d) * 1.08;
      const hC = b.h * 0.92;
      sDum.position.set(b.x, hC * 0.5 - 0.02, b.z); sDum.rotation.set(0, b.rot, 0); sDum.scale.set(diam, hC, diam); sDum.updateMatrix();
      cylIM.setMatrixAt(i, sDum.matrix);
      sDum.position.set(b.x, hC + 0.65, b.z); sDum.scale.set(diam * 1.08, 1.35, diam * 1.08); sDum.updateMatrix();
      crownIM.setMatrixAt(i, sDum.matrix);
    });
    scene.add(cylIM, crownIM);
  }

  /* -------------------------------------------------------------------
     6. 第 5 章核心交互：射线拾取高亮、平滑聚焦、按需轻量详情卡与左侧双向联动列表
     ------------------------------------------------------------------- */
  const raycaster = new THREE.Raycaster();
  const mouseNDC = new THREE.Vector2();
  let selectedId = null;
  let hoveredId = null;

  // 选中高亮青蓝材质 + 地面脉冲选中环（独立材质，绝不污染其他建筑！）
  const matSelectHighlight = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.55
  });
  const matHoverHighlight = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.5
  });
  const origMatMap = new WeakMap();

  const selectHalo = new THREE.Mesh(
    new THREE.RingGeometry(11.8, 12.7, 48),
    new THREE.MeshBasicMaterial({ color: 0x22e6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
  );
  selectHalo.rotation.x = -Math.PI / 2;
  selectHalo.visible = false;
  scene.add(selectHalo);

  function restoreEntityMat(id) {
    const ent = entityMap.get(id);
    if (!ent) return;
    ent.meshes.forEach(m => {
      if (origMatMap.has(m)) m.material = origMatMap.get(m);
    });
  }

  function applyEntityMat(id, mat) {
    const ent = entityMap.get(id);
    if (!ent) return;
    ent.meshes.forEach(m => {
      if (!origMatMap.has(m)) origMatMap.set(m, m.material);
      if (m.material && m.material.opacity === 0) return; // 保持透明碰撞盒隐身
      m.material = mat;
    });
  }

  // 渲染可点击发光地标/枢纽空间标牌
  const labelEls = labelAnchors.map(item => {
    const el = document.createElement('button');
    el.type = 'button';
    el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:4px 10px;border-radius:999px;background:rgba(8,18,32,0.78);backdrop-filter:blur(8px);border:1px solid rgba(56,189,248,0.42);color:#f1f5f9;font-size:12px;font-weight:500;white-space:nowrap;pointer-events:auto;cursor:pointer;display:flex;align-items:center;gap:6px;box-shadow:0 4px 14px rgba(0,0,0,0.45);transition:border-color 0.2s,transform 0.2s,background 0.2s;';
    el.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:${item.color};box-shadow:0 0 8px ${item.color};display:inline-block;"></span><span>${item.name}</span>`;
    el.onclick = (e) => { e.stopPropagation(); selectEntity(item.id); };
    labelsLayer.appendChild(el);
    return { id: item.id, el, pos: item.pos };
  });

  // 右侧按需滑出轻量信息面板（平时隐藏，宽度 276px <= 屏幕 22%，绝不遮挡画面）
  const oldDetail = document.getElementById('ch5-detail-panel');
  if (oldDetail) oldDetail.remove();
  const detailPanel = document.createElement('aside');
  detailPanel.id = 'ch5-detail-panel';
  detailPanel.style.cssText = 'position:fixed;top:92px;right:20px;width:276px;z-index:28;padding:14px 16px;border-radius:14px;background:rgba(8,18,32,0.86);backdrop-filter:blur(14px);border:1px solid rgba(56,189,248,0.42);color:#f1f5f9;box-shadow:0 12px 32px rgba(0,0,0,0.52);transform:translateX(320px);opacity:0;transition:transform 0.35s cubic-bezier(0.22,1,0.36,1),opacity 0.28s;pointer-events:auto;display:none;';
  document.body.appendChild(detailPanel);

  // 左侧极简可折叠节点目录（仅在进入沙盘后显示，支持一键收起，与 3D 场景/详情面板三向联动）
  const oldList = document.getElementById('ch5-node-list');
  if (oldList) oldList.remove();
  const nodeListPanel = document.createElement('aside');
  nodeListPanel.id = 'ch5-node-list';
  nodeListPanel.style.cssText = 'position:fixed;top:128px;left:20px;width:214px;z-index:26;border-radius:14px;background:rgba(8,18,32,0.78);backdrop-filter:blur(12px);border:1px solid rgba(148,163,184,0.26);color:#e2e8f0;box-shadow:0 10px 28px rgba(0,0,0,0.45);overflow:hidden;display:none;pointer-events:auto;';
  let listCollapsed = false;
  nodeListPanel.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-bottom:1px solid rgba(148,163,184,0.18);font-size:12px;font-weight:600;color:#7dd3fc;">
      <span>雄安孪生节点目录</span>
      <button id="ch5-list-toggle" type="button" style="border:none;background:rgba(56,189,248,0.16);color:#bae6fd;border-radius:6px;padding:2px 7px;font-size:11px;cursor:pointer;">收起</button>
    </div>
    <div id="ch5-list-body" style="max-height:360px;overflow-y:auto;padding:6px;"></div>`;
  document.body.appendChild(nodeListPanel);

  const listBody = nodeListPanel.querySelector('#ch5-list-body');
  const listToggle = nodeListPanel.querySelector('#ch5-list-toggle');
  listToggle.onclick = () => {
    if (window.SFX) SFX.play('toggle');
    listCollapsed = !listCollapsed;
    listBody.style.display = listCollapsed ? 'none' : 'block';
    listToggle.textContent = listCollapsed ? '展开' : '收起';
  };

  const listRowMap = new Map();
  Object.keys(NODE_DATA).forEach(id => {
    const d = NODE_DATA[id];
    const row = document.createElement('button');
    row.type = 'button';
    row.style.cssText = 'width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;margin-bottom:3px;border:1px solid transparent;border-radius:8px;background:transparent;color:#e2e8f0;font-size:12px;cursor:pointer;text-align:left;transition:background 0.2s,border-color 0.2s;';
    const dotColor = d.alarms > 0 ? '#ff5b5b' : '#2ee6b8';
    row.innerHTML = `
      <span style="display:flex;align-items:center;gap:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
        <i style="width:7px;height:7px;border-radius:50%;flex-shrink:0;background:${dotColor};box-shadow:0 0 7px ${dotColor};display:inline-block;"></i>
        <span style="overflow:hidden;text-overflow:ellipsis;">${d.name}</span>
      </span>
      <span style="font-size:10px;color:#94a3b8;flex-shrink:0;">${d.zone}</span>`;
    row.onclick = () => { if (window.SFX) SFX.play('ping'); selectEntity(id); };
    listBody.appendChild(row);
    listRowMap.set(id, row);
  });

  function renderDetailPanel(id) {
    const d = NODE_DATA[id];
    if (!d) return;
    const alarmColor = d.alarms > 0 ? '#ff5b5b' : '#2ee6b8';
    detailPanel.innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:12px;">
        <div>
          <div style="font-size:15px;font-weight:700;color:#ffffff;">${d.name}</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${d.sub}</div>
        </div>
        <button id="ch5-close-detail" type="button" style="border:none;background:rgba(148,163,184,0.18);color:#cbd5e1;width:24px;height:24px;border-radius:50%;cursor:pointer;font-size:14px;line-height:24px;">×</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;">
        <div style="padding:8px 6px;border-radius:10px;background:rgba(15,29,48,0.85);border:1px solid rgba(148,163,184,0.18);text-align:center;">
          <div style="font-size:10px;color:#94a3b8;">${d.m1[0]}</div>
          <div style="font-size:16px;font-weight:700;color:#38bdf8;margin-top:3px;">${d.m1[1]}</div>
          <div style="font-size:10px;color:#64748b;">${d.m1[2]}</div>
        </div>
        <div style="padding:8px 6px;border-radius:10px;background:rgba(15,29,48,0.85);border:1px solid rgba(148,163,184,0.18);text-align:center;">
          <div style="font-size:10px;color:#94a3b8;">${d.m2[0]}</div>
          <div style="font-size:16px;font-weight:700;color:#e2e8f0;margin-top:3px;">${d.m2[1]}</div>
          <div style="font-size:10px;color:#64748b;">${d.m2[2]}</div>
        </div>
        <div style="padding:8px 6px;border-radius:10px;background:rgba(15,29,48,0.85);border:1px solid ${d.alarms > 0 ? 'rgba(255,91,91,0.45)' : 'rgba(148,163,184,0.18)'};text-align:center;">
          <div style="font-size:10px;color:#94a3b8;">当前告警</div>
          <div style="font-size:16px;font-weight:700;color:${alarmColor};margin-top:3px;">${d.alarms}</div>
          <div style="font-size:10px;color:#64748b;">条</div>
        </div>
      </div>
      <div style="font-size:11px;color:#cbd5e1;padding:7px 10px;border-radius:8px;background:rgba(15,29,48,0.68);border:1px solid rgba(148,163,184,0.16);margin-bottom:8px;">
        关联设施：正常 <strong style="color:#2ee6b8;">${d.dev[0]}</strong> 台 / 告警 <strong style="color:${alarmColor};">${d.dev[1]}</strong> 台 / 离线 <strong>${d.dev[2]}</strong> 台
      </div>
      <div style="font-size:10px;color:#64748b;">※ 教学模拟参数，不是真实城市统计</div>`;
    detailPanel.style.display = 'block';
    requestAnimationFrame(() => {
      detailPanel.style.transform = 'translateX(0)';
      detailPanel.style.opacity = '1';
    });
    detailPanel.querySelector('#ch5-close-detail').onclick = () => clearSelection();
  }

  function updateSyncHighlights() {
    listRowMap.forEach((row, id) => {
      const active = id === selectedId;
      row.style.background = active ? 'rgba(34,211,238,0.22)' : 'transparent';
      row.style.borderColor = active ? 'rgba(34,211,238,0.65)' : 'transparent';
    });
    labelEls.forEach(item => {
      const active = item.id === selectedId;
      item.el.style.borderColor = active ? '#22e6ff' : 'rgba(56,189,248,0.42)';
      item.el.style.background = active ? 'rgba(6,78,99,0.88)' : 'rgba(8,18,32,0.78)';
    });
  }

  function clearSelection(resetCam = false) {
    if (selectedId) restoreEntityMat(selectedId);
    selectedId = null;
    selectHalo.visible = false;
    detailPanel.style.transform = 'translateX(320px)';
    detailPanel.style.opacity = '0';
    updateSyncHighlights();
    if (resetCam) Object.assign(camTarget, DEFAULT_CAM);
  }

  function selectEntity(id) {
    if (!NODE_DATA[id]) return;
    if (selectedId && selectedId !== id) restoreEntityMat(selectedId);
    selectedId = id;
    applyEntityMat(id, matSelectHighlight);
    const d = NODE_DATA[id];
    if (d.cam) {
      selectHalo.position.set(d.cam.tx, 0.24, d.cam.tz);
      selectHalo.visible = true;
      Object.assign(camTarget, d.cam);
    }
    renderDetailPanel(id);
    updateSyncHighlights();
  }

  function raycastAt(clientX, clientY) {
    const rect = container.getBoundingClientRect();
    mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObjects(pickableMeshes, false);
    return hits.length > 0 ? hits[0].object.userData.id : null;
  }

  container.addEventListener('pointermove', (e) => {
    if (!getStage || getStage() !== 'sandbox') return;
    const hitId = raycastAt(e.clientX, e.clientY);
    if (hitId !== hoveredId) {
      if (hoveredId && hoveredId !== selectedId) restoreEntityMat(hoveredId);
      hoveredId = hitId;
      if (hoveredId && hoveredId !== selectedId) applyEntityMat(hoveredId, matHoverHighlight);
      container.style.cursor = hoveredId ? 'pointer' : 'grab';
    }
  });

  function handleSandboxClick(clientX, clientY) {
    const hitId = raycastAt(clientX, clientY);
    if (hitId) selectEntity(hitId);
    else clearSelection(false);
  }

  /* -------------------------------------------------------------------
     7. 第 6 章进阶完全体：三维旋转告警圆锥 + 道路热力血脉 + 车流/120急救/公交/行人 + 5项浮空指标 + 昼夜平滑过渡
     ------------------------------------------------------------------- */
  // 7.1 三维红色倒置旋转圆锥告警标记 + 地面扩散雷达波纹（手册第 ⑧ 个提示词，可点击联动！）
  const ALARM_NODE_POS = {
    N01:    { pos: new THREE.Vector3(-72, 16, 0), groundY: 0.35 },
    HUB_RB: { pos: new THREE.Vector3(68, 22, -12), groundY: 0.95 },
    HUB_BR: { pos: new THREE.Vector3(-18, 24, 64), groundY: 6.6 },
    B2:     { pos: new THREE.Vector3(-96, 42, 22), groundY: 0.45 }
  };
  const alarmMarkers = [];
  const matAlarmCone = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2d55, emissiveIntensity: 0.85, roughness: 0.25 });
  Object.keys(ALARM_NODE_POS).forEach((id, idx) => {
    const cfg = ALARM_NODE_POS[id];
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.8, 4), matAlarmCone);
    cone.rotation.x = Math.PI; // 尖端朝下指向告警目标
    cone.position.copy(cfg.pos);
    cone.userData = { id, name: NODE_DATA[id].name };
    pickableMeshes.push(cone); // 点击告警圆锥直接高亮聚焦并打开信息面板！
    g.add(cone);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.6, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(cfg.pos.x, cfg.groundY, cfg.pos.z);
    g.add(ring);

    scene.add(g);
    alarmMarkers.push({ id, group: g, cone, ring, ringMat, baseY: cfg.pos.y, phase: idx * 1.4 });
  });

  // 7.2 道路“城市血脉”方向性流动光带（常态红橙拥堵 <-> 协同翡翠青绿波高速流）
  function makeFlowTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 225, 0);
    grad.addColorStop(0.0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.42)');
    grad.addColorStop(0.88, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 16, 225, 32);
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(150, 25, 62, 14);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(6, 1);
    return tex;
  }
  const roadFlowTex = makeFlowTex();
  const arcFlowTex = makeFlowTex(); arcFlowTex.repeat.set(2, 1);

  const arterialFlowMat = new THREE.MeshBasicMaterial({
    map: roadFlowTex, color: 0xff3b30, transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  function addFlowRibbon(pts, radius = 1.25, mat = arterialFlowMat) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 64, radius, 5, false);
    geo.scale(1, 0.08, 1);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.30;
    scene.add(mesh);
    return mesh;
  }
  // 铺设弯曲中山东一路、斜切世纪大道、弯曲陆家嘴西路与陆家嘴环路动态热力光脉
  addFlowRibbon(PATH_ZHONGSHAN, 1.6);
  addFlowRibbon(PATH_RB_WEST, 1.3);
  addFlowRibbon(PATH_CENTURY, 1.8);
  addFlowRibbon(PATH_LJZ_WEST, 1.2);
  addFlowRibbon(PATH_RING_SE, 1.25);
  addFlowRibbon(PATH_DONGTAI, 1.2);

  // 7.3 智慧停车/充电诱导飞线（3D 抛物线流光 + 全息目标枢纽光柱，协同模式下激活）
  const guidanceArcMats = [];
  function addGuidanceArc(p0, p1, h = 30) {
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5); mid.y += h;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const mat = new THREE.MeshBasicMaterial({
      map: arcFlowTex, color: 0x2ee6b8, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.42, 6, false), mat));
    guidanceArcMats.push(mat);
  }
  addGuidanceArc(new THREE.Vector3(-72, 1, 0), new THREE.Vector3(-124, 1, 64), 26);   // 外滩南侧地下枢纽
  addGuidanceArc(new THREE.Vector3(68, 1, -12), new THREE.Vector3(50, 1, 32), 28);    // 国金中心充电枢纽

  // 全城数字孪生雷达扫描波（切换至「开启协同」触发扩散光环）
  const scanWaveMat = new THREE.MeshBasicMaterial({
    color: 0x2ee6b8, transparent: true, opacity: 0.0, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const scanWave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 64), scanWaveMat);
  scanWave.rotation.x = -Math.PI / 2; scanWave.position.set(0, 1.2, 0);
  scene.add(scanWave);
  let scanProgress = 2.0;

  // 7.4 精确车道路线与关键交通个体（120 跨江急救车 + 外滩骨干公交 + 90 辆早高峰私家车 + 32 雨中行人）
  function bridgeY(x) {
    if (x < bx0 || x > bx1) return 0.45;
    return bridgeDeckY(x) + 0.25;
  }
  function samplePoly(pts, t) {
    let total = 0; const segs = [];
    for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); segs.push(l); total += l; }
    let dist = ((t % 1) + 1) % 1 * total;
    for (let i = 0; i < segs.length; i++) {
      if (dist <= segs[i] || i === segs.length - 1) {
        const f = segs[i] > 0.001 ? dist / segs[i] : 0;
        return { pos: new THREE.Vector3().lerpVectors(pts[i], pts[i + 1], f), dir: new THREE.Vector3().subVectors(pts[i + 1], pts[i]).normalize() };
      }
      dist -= segs[i];
    }
    return { pos: pts[0].clone(), dir: new THREE.Vector3(1, 0, 0) };
  }

  // 120 急救车真实跨区救护走廊（内侧应急快车道靠右行驶！平滑左转上桥 + 明珠环东侧顺向入环，绝不横切对向车流！）
  const AMB_PTS = [
    ...Array.from({ length: 11 }, (_, i) => {
      const z = -156 + (i / 10) * 214.0; // 至 z = 58，平滑过渡左转上跨江大桥
      const rx = z < -120 ? (westBankXExt(z) - 18.0) : bundRoadX(z);
      return new THREE.Vector3(rx - 2.15, 0.5, z); // 中山东一路南向内侧车道（距中央护栏 >1.0m，距外侧让行车 >1.5m）
    }),
    new THREE.Vector3(bundRoadX(63) - 1.0, 0.5, 63.5),
    new THREE.Vector3(bundRoadX(66) + 2.6, 0.5, 66.5),
    ...Array.from({ length: 13 }, (_, i) => { const x = bx0 + (i / 12) * bLen; return new THREE.Vector3(x, bridgeY(x) + 0.12, 66.8); }),
    new THREE.Vector3(31, 0.5, 66.8), new THREE.Vector3(75.0, 0.5, 66.8), new THREE.Vector3(70.5, 0.5, 44), new THREE.Vector3(70.5, 0.5, 14),
    new THREE.Vector3(71.5, 0.5, 8.8),
    // 明珠环东侧顺向切入内环快车道（r = 16.8，a = 1.32 → 0.22，彻底避开西侧南行出口车道！）
    ...Array.from({ length: 8 }, (_, i) => { const a = 1.32 - (i / 7) * (1.32 - 0.22); return new THREE.Vector3(RB.x + Math.cos(a) * 16.8, 0.5, RB.z + Math.sin(a) * 16.8); }),
    // 世纪大道东南向内侧应急车道（向西南偏移 2.4m，距中央护栏 >1.2m，距外侧让行车 >1.5m）
    new THREE.Vector3(90.2, 0.5, -2.7), new THREE.Vector3(123.2, 0.5, 8.3), new THREE.Vector3(157.2, 0.5, 20.3), new THREE.Vector3(205.2, 0.5, 37.3)
  ];
  const ambStats = { runTimer: 0, normalLast: null, coordLast: null, status: '行驶中', hadStop: false };
  // 外滩滨江跨江智慧公交走廊（从北京东路西边界驶入 → 右转中山东一路南下 → 停靠【站台1：外滩·中山东一路站】 → 左转过跨江大桥 → 左转沿浦东滨江陆家嘴西路北上 → 停靠【站台2：陆家嘴滨江站】 → 驶出北边界！）
  const BUS_PTS = new THREE.CatmullRomCurve3([
    // 1) 从北京东路西侧外围边界驶入（右侧东行车道）
    new THREE.Vector3(-158, 0.5, -65.6),
    new THREE.Vector3(-118, 0.5, -57.6),
    new THREE.Vector3(bundRoadX(-52) - 11.0, 0.5, -50.2),
    // 2) 右转进入中山东一路南向外侧公交专用道（-4.7m，经过站台 1）
    new THREE.Vector3(bundRoadX(-44) - 4.7, 0.5, -44),
    new THREE.Vector3(bundRoadX(-12) - 4.7, 0.5, -12),
    new THREE.Vector3(bundRoadX(18)  - 4.7, 0.5,  18),
    new THREE.Vector3(bundRoadX(42)  - 4.7, 0.5,  42), // 站台 1：外滩·中山东一路站
    new THREE.Vector3(bundRoadX(56)  - 4.7, 0.5,  56),
    // 3) 平滑左转驶上跨江大桥东行
    new THREE.Vector3(bundRoadX(63) - 1.0, 0.5, 63.5),
    new THREE.Vector3(bundRoadX(66) + 2.6, 0.5, 66.5),
    ...Array.from({ length: 11 }, (_, i) => { const x = bx0 + (i / 10) * bLen; return new THREE.Vector3(x, bridgeY(x) + 0.12, 66.8); }),
    // 4) 下桥后平滑左转沿浦东滨江陆家嘴西路北上（右侧北行车道，经过站台 2 直出北边界！）
    new THREE.Vector3(29.8, 0.5, 62.0),
    new THREE.Vector3(28.5, 0.5, 48.0),
    new THREE.Vector3(26.8, 0.5, 36.0),
    new THREE.Vector3(25.8, 0.5, 26.0), // 站台 2：陆家嘴滨江站
    new THREE.Vector3(24.0, 0.5,  6.0),
    new THREE.Vector3(23.6, 0.5, -12.0),
    new THREE.Vector3(25.2, 0.5, -40.0),
    new THREE.Vector3(27.6, 0.5, -66.0),
    new THREE.Vector3(30.5, 0.5, -118.0)
  ]).getPoints(120);
  const busStats = { legTimer: 0, legActive: false, normalLast: null, coordLast: null };

  // 上海 120 急救车精修 3D 模型（参照奔驰斯宾特/大通 V80 真实 120 救护车多视角照片：流线车头、倾斜风挡、高顶医疗舱、4 轮毂、红蓝双色交替爆闪长排警灯、车身红蓝腰线、四面红十字与 120 标识）
  const ambulance = (() => {
    const g = new THREE.Group();
    const matAmbWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xdbeafe, emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.25 });
    const matAmbGlass = new THREE.MeshStandardMaterial({ color: 0x0f1f30, roughness: 0.12, metalness: 0.82 });
    const matAmbRed   = new THREE.MeshStandardMaterial({ color: 0xef233c, emissive: 0xd90429, emissiveIntensity: 0.32, roughness: 0.35 });
    const matAmbBlue  = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.25, roughness: 0.35 });
    const matAmbDark  = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.35 });
    const matAmbRim   = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });

    // 1. 车身主医疗方舱（高顶后舱，z ∈ [-2.45, +0.95]）
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.62, 3.40), matAmbWhite);
    cabin.position.set(0, 1.18, -0.75); cabin.castShadow = true; g.add(cabin);
    // 高顶流线导流顶盖 + 车顶医疗空调机箱
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 3.10), matAmbWhite);
    roofCap.position.set(0, 2.08, -0.78); g.add(roofCap);
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.05), matAmbWhite);
    acPod.position.set(0, 2.26, -1.25); g.add(acPod);

    // 2. 驾驶室与流线前机舱盖（z ∈ [+0.95, +2.48]，明显区分车头与医疗舱！）
    const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.92, 0.85), matAmbWhite);
    cabUpper.position.set(0, 1.46, 1.32); cabUpper.castShadow = true; g.add(cabUpper);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.72, 1.12), matAmbWhite);
    hood.position.set(0, 0.78, 1.92); hood.castShadow = true; g.add(hood);
    // 倾斜深色前挡风玻璃 + 驾驶室侧窗 + 左右后视镜
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 0.14), matAmbGlass);
    windshield.position.set(0, 1.44, 1.76); windshield.rotation.x = -0.46; g.add(windshield);
    [-1.04, 1.04].forEach(sx => {
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.76), matAmbGlass);
      sideWin.position.set(sx, 1.44, 1.34); g.add(sideWin);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.14), matAmbDark);
      mirror.position.set(sx + Math.sign(sx) * 0.14, 1.30, 1.66); g.add(mirror);
    });
    // 前进气格栅 + 前后深色保险杠 + 发光前大灯与后红尾灯
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.08), matAmbDark);
    grille.position.set(0, 0.76, 2.49); g.add(grille);
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.26, 0.22), matAmbDark);
    fBumper.position.set(0, 0.44, 2.46); g.add(fBumper);
    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.28, 0.26), matAmbDark);
    rBumper.position.set(0, 0.44, -2.48); g.add(rBumper);
    [-0.76, 0.76].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.10), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      hl.position.set(lx, 0.82, 2.49); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.10), new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
      tl.position.set(lx * 1.18, 0.96, -2.47); g.add(tl);
    });
    // 后双开医疗门中缝与后玻璃窗
    const rearWinL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.08), matAmbGlass);
    rearWinL.position.set(-0.46, 1.54, -2.46); g.add(rearWinL);
    const rearWinR = rearWinL.clone(); rearWinR.position.x = 0.46; g.add(rearWinR);

    // 3. 4 只立体橡胶轮胎 + 银色铝合金轮毂
    const tireGeo = new THREE.CylinderGeometry(0.40, 0.40, 0.28, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.30, 12);
    rimGeo.rotateZ(Math.PI / 2);
    [[-1.04, 1.55], [1.04, 1.55], [-1.04, -1.42], [1.04, -1.42]].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(tireGeo, matAmbDark);
      tire.position.set(wx, 0.40, wz); g.add(tire);
      const rim = new THREE.Mesh(rimGeo, matAmbRim);
      rim.position.set(wx, 0.40, wz); g.add(rim);
    });

    // 4. 上海 120 经典红蓝双色反光腰线 + 立体红十字（车身两侧 + 车顶俯视 + 前引擎盖）
    const redBelt = new THREE.Mesh(new THREE.BoxGeometry(2.23, 0.22, 3.44), matAmbRed);
    redBelt.position.set(0, 0.92, -0.75); g.add(redBelt);
    const blueBelt = new THREE.Mesh(new THREE.BoxGeometry(2.23, 0.14, 3.44), matAmbBlue);
    blueBelt.position.set(0, 0.72, -0.75); g.add(blueBelt);

    function addRedCross(x, y, z, scale, rotX, rotY) {
      const cg = new THREE.Group();
      cg.position.set(x, y, z); cg.rotation.set(rotX, rotY, 0);
      cg.add(new THREE.Mesh(new THREE.BoxGeometry(0.75 * scale, 0.24 * scale, 0.06), matAmbRed));
      cg.add(new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.75 * scale, 0.06), matAmbRed));
      g.add(cg);
    }
    addRedCross(-1.11, 1.48, -0.65, 1.05, 0, -Math.PI / 2); // 左侧红十字
    addRedCross( 1.11, 1.48, -0.65, 1.05, 0,  Math.PI / 2); // 右侧红十字
    addRedCross( 0.00, 2.21, -0.08, 1.25, -Math.PI / 2, 0); // 车顶红十字（俯视清晰辨认！）
    addRedCross( 0.00, 1.16,  1.95, 0.62, -Math.PI / 2, 0); // 引擎盖红十字

    // 5. 车顶流线型红蓝双色交替爆闪长排警灯 + 尾部双角警示灯
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.42), matAmbDark);
    barBase.position.set(0, 2.02, 1.24); g.add(barBase);
    const sirenLMat = new THREE.MeshBasicMaterial({ color: 0xff2d55 });
    const sirenRMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const sirenL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.36), sirenLMat);
    sirenL.position.set(-0.38, 2.16, 1.24); g.add(sirenL);
    const sirenR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.36), sirenRMat);
    sirenR.position.set( 0.38, 2.16, 1.24); g.add(sirenR);
    // 尾部双角警灯
    [-0.86, 0.86].forEach((rx, k) => {
      const rb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), k === 0 ? sirenLMat : sirenRMat);
      rb.position.set(rx, 2.10, -2.35); g.add(rb);
    });

    // 地面动态识别光环 + 竖直全息信标光柱
    const halo = new THREE.Mesh(new THREE.RingGeometry(2.9, 4.1, 32), new THREE.MeshBasicMaterial({ color: 0xff4d4f, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.22; g.add(halo);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.0, 13, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4d4f, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 7.4; g.add(beam);

    scene.add(g);
    return { group: g, sirenLMat, sirenRMat, halo, beam, t: 0.04, curRate: 0.024, dispSpeed: 24 };
  })();

  // 上海外滩新能源骨干公交精修 3D 模型（参照上海申沃纯电城市大巴多视角外观：全景前风挡 + 顶部发光 LED 路线牌 + 贯通式侧窗与上下客双车门 + 大巴长臂后视镜 + 车顶电池包/空调罩 + 4 只大巴轮胎轮毂）
  const bus = (() => {
    const g = new THREE.Group();
    const matBusGold  = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.30, roughness: 0.28, metalness: 0.25 });
    const matBusWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0xdbeafe, emissiveIntensity: 0.18, roughness: 0.26, metalness: 0.22 });
    const matBusGlass = new THREE.MeshStandardMaterial({ color: 0x0f1f30, emissive: 0xffd27d, emissiveIntensity: 0.14, roughness: 0.10, metalness: 0.80 });
    const matBusDark  = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.35 });
    const matBusRim   = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.80 });
    const matLedRoute = new THREE.MeshBasicMaterial({ color: 0xffd166 });

    // 1. 低地板大巴主车身（下层琥珀金涂装 + 上层珍珠白顶眉，长 7.4、宽 2.32）
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.92, 7.36), matBusGold);
    lowerBody.position.set(0, 0.82, 0); lowerBody.castShadow = true; g.add(lowerBody);
    const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(2.30, 1.02, 7.30), matBusWhite);
    upperFrame.position.set(0, 1.76, 0); upperFrame.castShadow = true; g.add(upperFrame);
    // 车顶弧形白顶 + 标志性新能源车顶电池包整流罩 + 顶置空调机组
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 7.0), matBusWhite);
    roofCap.position.set(0, 2.34, 0); g.add(roofCap);
    const evBatteryPod = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 2.65), matBusWhite);
    evBatteryPod.position.set(0, 2.52, 0.85); g.add(evBatteryPod);
    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 1.75), matBusDark);
    acUnit.position.set(0, 2.50, -1.65); g.add(acUnit);

    // 2. 全景深色前挡风玻璃 + 顶部发光琥珀色 LED 电子路线牌 + 左右长臂大巴后视镜
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.06, 0.12), matBusGlass);
    frontGlass.position.set(0, 1.66, 3.66); frontGlass.rotation.x = -0.08; g.add(frontGlass);
    const routeSign = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.22, 0.08), matLedRoute);
    routeSign.position.set(0, 2.08, 3.68); g.add(routeSign);
    [-1.18, 1.18].forEach(sx => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.42), matBusDark);
      arm.position.set(sx + Math.sign(sx) * 0.12, 1.85, 3.74); g.add(arm);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.12), matBusDark);
      mir.position.set(sx + Math.sign(sx) * 0.24, 1.68, 3.92); g.add(mir);
    });

    // 3. 两侧贯通式全景乘客车窗 + 竖向窗柱 + 右侧前后双开门玻璃
    [-1.17, 1.17].forEach(sx => {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 6.75), matBusGlass);
      sideGlass.position.set(sx, 1.72, -0.05); g.add(sideGlass);
      // 竖向车窗立柱分格
      for (let wz = -2.6; wz <= 2.6; wz += 1.3) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.12), matBusDark);
        mullion.position.set(sx, 1.72, wz); g.add(mullion);
      }
    });
    // 右侧上/下客双开门竖向玻璃门框（延伸至低地板踏步）
    [2.35, -0.35].forEach(dz => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.62, 0.92), matBusGlass);
      door.position.set(1.17, 1.32, dz); g.add(door);
    });

    // 4. 前后深色保险杠、LED 前大灯、车顶示廓灯与后部竖条红尾灯 + 后风挡
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.30, 0.20), matBusDark);
    fBump.position.set(0, 0.48, 3.68); g.add(fBump);
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.30, 0.20), matBusDark);
    rBump.position.set(0, 0.48, -3.68); g.add(rBump);
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.78, 0.10), matBusGlass);
    rearGlass.position.set(0, 1.74, -3.66); g.add(rearGlass);
    [-0.84, 0.84].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.20, 0.10), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      hl.position.set(lx, 0.80, 3.70); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.68, 0.10), new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
      tl.position.set(lx * 1.15, 1.05, -3.70); g.add(tl);
      const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.10), matLedRoute);
      topMark.position.set(lx * 1.12, 2.24, 3.67); g.add(topMark);
    });

    // 5. 4 只大巴专用大尺寸橡胶轮胎 + 银色铝合金轮毂
    const bTireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 16);
    bTireGeo.rotateZ(Math.PI / 2);
    const bRimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.34, 12);
    bRimGeo.rotateZ(Math.PI / 2);
    [[-1.12, 2.15], [1.12, 2.15], [-1.12, -2.05], [1.12, -2.05]].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(bTireGeo, matBusDark);
      tire.position.set(wx, 0.46, wz); g.add(tire);
      const rim = new THREE.Mesh(bRimGeo, matBusRim);
      rim.position.set(wx, 0.46, wz); g.add(rim);
    });

    const halo = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.6, 32), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.22; g.add(halo);
    scene.add(g);
    return { group: g, halo, t: 0.18 };
  })();

  // 90 辆早高峰私家车（精确沿真实弯曲主干道车道行驶，绝不偏离弯道！）
  function offsetPath(ctrlPts, off, reverse = false) {
    const c = new THREE.CatmullRomCurve3(ctrlPts);
    const pts = c.getPoints(24);
    const out = pts.map((p, i) => {
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(24, i + 1)];
      const t = new THREE.Vector3().subVectors(next, prev).normalize();
      return new THREE.Vector3(p.x - t.z * off, 0.48, p.z + t.x * off);
    });
    return reverse ? out.reverse() : out;
  }
  // 南京东路 T 型路口真实大半径转弯车道（严格位于沥青路面内侧绝不压转角路缘石，且与中山东一路直行车道错开 2.4m 平行行驶，绝不并排卡死！）
  const LANE_NJ_TO_BUND_S = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-158, 0.48, -7.8), new THREE.Vector3(-116, 0.48, -1.8),
    new THREE.Vector3(N01_X - 11.0, 0.48, 3.2), new THREE.Vector3(N01_X - 5.4, 0.48, 6.0),
    new THREE.Vector3(bundRoadX(18) - 5.0, 0.48, 18), new THREE.Vector3(bundRoadX(64) - 5.0, 0.48, 64),
    new THREE.Vector3(bundRoadX(118) - 5.0, 0.48, 118)
  ]).getPoints(36);
  const LANE_BUND_S_TO_NJ_W = new THREE.CatmullRomCurve3([
    new THREE.Vector3(bundRoadX(-118) - 5.0, 0.48, -118), new THREE.Vector3(bundRoadX(-52) - 5.0, 0.48, -52),
    new THREE.Vector3(bundRoadX(-14) - 5.0, 0.48, -14), new THREE.Vector3(N01_X - 5.6, 0.48, -3.2),
    new THREE.Vector3(N01_X - 11.5, 0.48, -2.2), new THREE.Vector3(-116, 0.48, -6.2),
    new THREE.Vector3(-158, 0.48, -12.2)
  ]).getPoints(36);

  // 明珠环 4 条真实“外围边界→驶入环岛→逆时针绕行→驶出至另一外围边界”贯通走廊（彻底消灭原地转圈与边缘凭空出现/消失！）
  // 严格遵循真实环岛车道规则：内侧 r=19.6 供 3/4 绕行主车流，外侧 r=22.8 供第一出口右转车流，最内侧 r=16.8 留给 120 急救车，三环互不干扰！
  function buildRbArc(r, aStart, aEnd, steps) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = aStart + (aEnd - aStart) * (i / steps);
      pts.push(new THREE.Vector3(RB.x + Math.cos(a) * r, 0.48, RB.z + Math.sin(a) * r));
    }
    return pts;
  }
  const resampleLane = (pts, n = 56) => new THREE.CatmullRomCurve3(pts).getPoints(n);
  // 1) 陆家嘴环路北边界南下 → 明珠环逆时针 3/4 圈(r=19.6) → 世纪大道内侧东行出东边界（直通银城中路出口红绿灯！）
  const LANE_RB_N_TO_CENTURY = resampleLane([
    ...offsetPath(PATH_RING_N, 2.5, false),
    ...buildRbArc(19.6, -1.78, -5.85, 22),
    ...offsetPath(PATH_CENTURY, 2.4, false)
  ], 64);
  // 2) 陆家嘴环路东南边界北上 → 明珠环逆时针外环右转(r=22.8) → 世纪大道外侧东行出东边界
  const LANE_RB_S_TO_CENTURY = resampleLane([
    ...offsetPath(PATH_RING_SE, -2.5, true),
    ...buildRbArc(22.8, 1.34, 0.52, 8),
    ...offsetPath(PATH_CENTURY, 5.0, false)
  ], 64);
  // 3) 世纪大道东边界内侧西行 → 明珠环逆时针 3/4 圈(r=19.6) → 陆家嘴环路东南出东边界
  const LANE_RB_CENTURY_TO_S = resampleLane([
    ...offsetPath(PATH_CENTURY, -2.4, true),
    ...buildRbArc(19.6, 0.06, -4.54, 22),
    ...offsetPath(PATH_RING_SE, 2.5, false)
  ], 64);
  // 4) 世纪大道东边界外侧西行 → 明珠环逆时针外环右转(r=22.8) → 陆家嘴环路北出北边界
  const LANE_RB_CENTURY_TO_N = resampleLane([
    ...offsetPath(PATH_CENTURY, -5.0, true),
    ...buildRbArc(22.8, 0.02, -1.38, 10),
    ...offsetPath(PATH_RING_N, -2.5, true)
  ], 56);

  // 5) 浦西↔浦东双向跨江大桥私家车贯通走廊（让两岸社会车流经跨江斜拉大桥真实双向流通，精确贴合 sin²(πt) 桥面纵坡！）
  const LANE_BRIDGE_EB = [
    ...offsetPath(PATH_YANAN, 2.8, false),
    ...Array.from({ length: 15 }, (_, i) => {
      const x = bx0 + (i / 14) * bLen;
      return new THREE.Vector3(x, bridgeDeckY(x) + 0.28, 66.8);
    }),
    new THREE.Vector3(31, 0.48, 66.8),
    new THREE.Vector3(76, 0.48, 67.5),
    new THREE.Vector3(118, 0.48, 72.5),
    new THREE.Vector3(158, 0.48, 66.5)
  ];
  const LANE_BRIDGE_WB = [
    new THREE.Vector3(158, 0.48, 61.5),
    new THREE.Vector3(118, 0.48, 67.5),
    new THREE.Vector3(76, 0.48, 62.5),
    new THREE.Vector3(31, 0.48, 61.2),
    ...Array.from({ length: 15 }, (_, i) => {
      const x = bx1 - (i / 14) * bLen;
      return new THREE.Vector3(x, bridgeDeckY(x) + 0.28, 60.3);
    }),
    ...offsetPath(PATH_YANAN, -2.8, true)
  ];

  // 每条车道绑定精确的“最大安全靠边距离 maxPull”（严格约束在白实边线以内，绝不压线、绝不上路缘石！）
  const CAR_LANES = [
    offsetPath(PATH_ZHONGSHAN, 2.6, false),
    offsetPath(PATH_ZHONGSHAN, -2.6, true),
    offsetPath(PATH_SICHUAN, 2.2, false),
    LANE_NJ_TO_BUND_S,
    LANE_BUND_S_TO_NJ_W,
    offsetPath(PATH_LJZ_WEST, 2.5, false),
    offsetPath(PATH_LJZ_WEST, -2.5, true),
    LANE_RB_N_TO_CENTURY,
    LANE_RB_S_TO_CENTURY,
    LANE_RB_CENTURY_TO_S,
    LANE_RB_CENTURY_TO_N,
    offsetPath(PATH_YINCHENG, 2.4, false),
    LANE_BRIDGE_EB,
    LANE_BRIDGE_WB
  ];
  const LANE_MAX_PULL = [2.3, 2.3, 1.3, 1.5, 1.5, 1.7, 1.7, 1.6, 1.4, 1.6, 1.4, 1.6, 1.6, 1.6];
  // 15 款真实上海街头精修 3D 车型库（随机诞生于 90 辆早高峰车流中，共享轮胎/玻璃几何体确保 60fps 流畅！）
  const cars = [];
  const matVehGlass = new THREE.MeshStandardMaterial({ color: 0x0f1f30, roughness: 0.12, metalness: 0.82 });
  const matVehTire  = new THREE.MeshStandardMaterial({ color: 0x18202c, roughness: 0.82, metalness: 0.25 });
  const matVehRim   = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.80 });
  const matHead     = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const matHeadBar  = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });
  const matTail     = new THREE.MeshBasicMaterial({ color: 0xff2d55 });
  const matTaxiSign = new THREE.MeshBasicMaterial({ color: 0xffeb3b });

  const vTireGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.20, 12); vTireGeo.rotateZ(Math.PI / 2);
  const vRimGeo  = new THREE.CylinderGeometry(0.15, 0.15, 0.22, 8);  vRimGeo.rotateZ(Math.PI / 2);

  // 15 款真实车型规格表（类型、名称、涂装色、长宽高、座舱比例与专属细节）
  const VEHICLE_CATALOG = [
    { id: 'taxi',    name: '雄安智慧出租车',     type: 'sedan',  color: 0x2dd4bf, l: 3.15, w: 1.42, h: 0.52, ch: 0.44, cl: 1.55, taxi: true },
    { id: 'model3',  name: 'Tesla Model 3',      type: 'coupe',  color: 0xf1f5f9, l: 3.22, w: 1.46, h: 0.48, ch: 0.40, cl: 1.68 },
    { id: 'su7',     name: 'Xiaomi SU7',         type: 'sport',  color: 0x38bdf8, l: 3.35, w: 1.52, h: 0.44, ch: 0.36, cl: 1.62, spoiler: true },
    { id: 'bydhan',  name: 'BYD 汉 EV',          type: 'sedan',  color: 0xdc2626, l: 3.35, w: 1.48, h: 0.48, ch: 0.40, cl: 1.72, tailBar: true },
    { id: 'nioes6',  name: '蔚来 NIO ES6',       type: 'suv',    color: 0xcbd5e1, l: 3.30, w: 1.54, h: 0.60, ch: 0.52, cl: 2.05, lidar: true },
    { id: 'lil9',    name: '理想 L9 旗舰SUV',    type: 'suv',    color: 0x94a3b8, l: 3.60, w: 1.60, h: 0.64, ch: 0.56, cl: 2.38, haloBar: true },
    { id: 'benzs',   name: '奔驰 S 级商务轿车',  type: 'sedan',  color: 0x1e293b, l: 3.55, w: 1.50, h: 0.48, ch: 0.42, cl: 1.85 },
    { id: 'p911',    name: '保时捷 911 超跑',    type: 'sport',  color: 0xfacc15, l: 3.10, w: 1.52, h: 0.38, ch: 0.34, cl: 1.38, spoiler: true },
    { id: 'gl8',     name: '别克 GL8 商务MPV',   type: 'mpv',    color: 0xd6c3a5, l: 3.72, w: 1.56, h: 0.62, ch: 0.60, cl: 2.75 },
    { id: 'zeekr01', name: '极氪 001 猎装轿跑',  type: 'coupe',  color: 0x475569, l: 3.38, w: 1.54, h: 0.48, ch: 0.42, cl: 1.98, tailBar: true },
    { id: 'tank300', name: '坦克 300 硬派越野',  type: 'offroad',color: 0xf97316, l: 3.25, w: 1.56, h: 0.66, ch: 0.58, cl: 1.98, spare: true },
    { id: 'miniev',  name: '五菱宏光 Mini EV',   type: 'mini',   color: 0xf472b6, l: 2.18, w: 1.26, h: 0.54, ch: 0.50, cl: 1.48 },
    { id: 'bmwx5',   name: '宝马 X5 豪华SUV',    type: 'suv',    color: 0x1d3557, l: 3.42, w: 1.56, h: 0.60, ch: 0.52, cl: 2.15 },
    { id: 'f150',    name: '福特 F-150 猛禽皮卡',type: 'pickup', color: 0xb0bec5, l: 3.78, w: 1.58, h: 0.60, ch: 0.52, cl: 1.45 },
    { id: 'evvan',   name: '新能源城配厢式货车', type: 'van',    color: 0xe2e8f0, l: 3.75, w: 1.56, h: 0.55, ch: 0.92, cl: 2.55 }
  ];
  const vehBodyMats = VEHICLE_CATALOG.map(v => new THREE.MeshStandardMaterial({
    color: v.color, roughness: v.type === 'sport' ? 0.20 : 0.30, metalness: 0.55
  }));

  function buildVehicleMesh(specIdx) {
    const v = VEHICLE_CATALOG[specIdx];
    const bMat = vehBodyMats[specIdx];
    const g = new THREE.Group();
    const wheelY = 0.28;

    // 1. 4 只立体轮胎 + 银色轮毂
    const wx = v.w * 0.48, wz = v.l * 0.31;
    [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]].forEach(([x, z]) => {
      const t = new THREE.Mesh(vTireGeo, matVehTire); t.position.set(x, wheelY, z); g.add(t);
      const r = new THREE.Mesh(vRimGeo, matVehRim);   r.position.set(x, wheelY, z); g.add(r);
    });

    // 2. 下车身底盘主壳体
    const baseY = wheelY + v.h * 0.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(v.w, v.h, v.l), bMat);
    body.position.y = baseY; g.add(body);

    // 3. 按车型差异化构建上座舱、倾斜前后风挡与专属外观特征！
    if (v.type === 'van') {
      // 新能源城配厢式货车：蓝白驾驶室 + 独立高位白色物流方厢
      const cab = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.94, 0.72, 1.05), matArchBlue);
      cab.position.set(0, baseY + v.h * 0.5 + 0.34, v.l * 0.32); g.add(cab);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.84, 0.48, 0.08), matVehGlass);
      ws.position.set(0, baseY + v.h * 0.5 + 0.38, v.l * 0.46); ws.rotation.x = -0.22; g.add(ws);
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(v.w * 1.02, 1.08, v.l * 0.66), bMat);
      cargo.position.set(0, baseY + v.h * 0.5 + 0.50, -v.l * 0.16); g.add(cargo);
    } else if (v.type === 'pickup') {
      // 皮卡：双排前驾驶室 + 后部凹陷开放式货斗
      const cab = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.90, v.ch, v.cl), bMat);
      cab.position.set(0, baseY + v.h * 0.5 + v.ch * 0.48, 0.25); g.add(cab);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.82, v.ch * 0.82, 0.08), matVehGlass);
      ws.position.set(0, baseY + v.h * 0.5 + v.ch * 0.46, 0.25 + v.cl * 0.51); ws.rotation.x = -0.35; g.add(ws);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.84, 0.14, v.l * 0.36), matVehTire);
      bed.position.set(0, baseY + v.h * 0.45, -v.l * 0.28); g.add(bed);
    } else {
      // 轿车 / 溜背轿跑 / 超跑 / SUV / MPV / 越野 / 微车
      const cabZ = (v.type === 'mpv' || v.type === 'suv' || v.type === 'offroad' || v.type === 'mini') ? -0.14 : -0.18;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.86, v.ch, v.cl), bMat);
      cab.position.set(0, baseY + v.h * 0.5 + v.ch * 0.46, cabZ); g.add(cab);
      // 环绕式深色车窗玻璃带（前风挡 + 侧窗 + 后风挡）
      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.88, v.ch * 0.72, v.cl * 0.94), matVehGlass);
      glassBand.position.set(0, baseY + v.h * 0.5 + v.ch * 0.44, cabZ); g.add(glassBand);
      // 倾斜前风挡
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.80, v.ch * 0.86, 0.08), matVehGlass);
      fWin.position.set(0, baseY + v.h * 0.5 + v.ch * 0.42, cabZ + v.cl * 0.50);
      fWin.rotation.x = v.type === 'sport' ? -0.58 : -0.38; g.add(fWin);
      // 专属车型细节识别件
      const roofY = baseY + v.h * 0.5 + v.ch;
      if (v.taxi) {
        // 上海出租车发光 TAXI 顶灯
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.22), matTaxiSign);
        sign.position.set(0, roofY + 0.08, cabZ + 0.1); g.add(sign);
      }
      if (v.spoiler) {
        // 轿跑/超跑运动后尾翼
        const wing = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.94, 0.08, 0.26), matVehTire);
        wing.position.set(0, baseY + v.h * 0.5 + 0.18, -v.l * 0.44); g.add(wing);
      }
      if (v.lidar) {
        // 蔚来车顶激光雷达瞭望塔
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.24), matVehTire);
        pod.position.set(0, roofY + 0.04, cabZ + v.cl * 0.36); g.add(pod);
      }
      if (v.spare) {
        // 坦克 300 车尾外挂备胎
        const sp = new THREE.Mesh(vTireGeo, matVehTire);
        sp.rotation.set(Math.PI / 2, 0, 0);
        sp.position.set(0, baseY + 0.16, -v.l * 0.52); g.add(sp);
      }
    }

    // 4. 前大灯（理想 L9 用标志性星环贯穿灯带，其余用双 LED 大灯）+ 尾灯（贯穿尾灯或双尾灯）
    if (v.haloBar) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.90, 0.12, 0.08), matHeadBar);
      bar.position.set(0, baseY + 0.10, v.l * 0.505); g.add(bar);
    } else {
      [-v.w * 0.34, v.w * 0.34].forEach(lx => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.08), matHead);
        hl.position.set(lx, baseY + 0.04, v.l * 0.505); g.add(hl);
      });
    }
    if (v.tailBar) {
      const tbar = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.90, 0.12, 0.08), matTail);
      tbar.position.set(0, baseY + 0.08, -v.l * 0.505); g.add(tbar);
    } else {
      [-v.w * 0.34, v.w * 0.34].forEach(lx => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), matTail);
        tl.position.set(lx, baseY + 0.06, -v.l * 0.505); g.add(tl);
      });
    }
    // 5. 阶段 C：右侧琥珀色避让转向灯（仅协同模式向右靠边礼让 120 急救车时闪烁，不动车体模型！）
    const turnMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    const turnGroup = new THREE.Group();
    const trF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), turnMat);
    trF.position.set(-v.w * 0.51, baseY + 0.08,  v.l * 0.42); turnGroup.add(trF);
    const trR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), turnMat);
    trR.position.set(-v.w * 0.51, baseY + 0.08, -v.l * 0.42); turnGroup.add(trR);
    turnGroup.visible = false;
    g.add(turnGroup);
    g.userData.turnGroup = turnGroup;
    return g;
  }

  for (let i = 0; i < 105; i++) {
    const laneIdx = i % CAR_LANES.length;
    const laneRank = Math.floor(i / CAR_LANES.length);
    const lane = CAR_LANES[laneIdx];
    const specIdx = Math.floor(Math.random() * VEHICLE_CATALOG.length);
    const g = buildVehicleMesh(specIdx);
    const initT = (laneRank / 7.5 + laneIdx * 0.067) % 1;
    const s0 = samplePoly(lane, initT);
    g.position.copy(s0.pos);
    g.lookAt(s0.pos.clone().add(s0.dir));
    scene.add(g);
    const spd = 0.045 + (i % 5) * 0.008;
    cars.push({ group: g, lane, laneIdx, maxPull: LANE_MAX_PULL[laneIdx] || 1.5, t: initT, speed: spd, curRate: spd * 0.72, lastDir: s0.dir.clone(), pullOver: 0 });
  }

  // -------------------------------------------------------------------
  // 7.4B 全城行人轨迹仿真系统（严格贴合人行道与广场景观带 + 仅在信号灯斑马线过街，绝不乱穿马路、绝不穿建筑！）
  // -------------------------------------------------------------------
  const PX_NODES = {
    // 街区 1：和平饭店北侧人行道（严守所有外滩历史建筑外缘 + 精准对齐北京路北/西斑马线，零穿建筑！）
    SW_N:    { x: bundRoadX(-88) - 8.2,   y: 0.02, z: -88 },
    BJ_N:    { x: bundRoadX(-72) - 8.2,   y: 0.02, z: -72, dwell: true },
    PEACE_N: { x: bundRoadX(-62.3) - 8.2, y: 0.02, z: -62.3, dwell: true },
    BJ_NW:   { x: bundRoadX(-52) - 10.3,  y: 0.02, z: -61.5 },
    // 街区 2：和平饭店南至海关大楼北（严格绕开和平饭店南墙 z=-19 与南京路地铁口玻璃亭，零穿建筑！）
    BJ_SW:   { x: bundRoadX(-52) - 10.3,  y: 0.02, z: -43.8 },
    PEACE_S: { x: bundRoadX(-43.8) - 7.8, y: 0.02, z: -43.8 },
    BUS1:    { x: bundRoadX(-15.5) - 8.0, y: 0.02, z: -15.5, dwell: true },
    M3:      { x: -102.5,                 y: 0.02, z: -15.5, dwell: true },
    CUST_N:  { x: bundRoadX(-9.0) - 8.0,  y: 0.02, z: -9.0 },
    NJ_NW:   { x: bundRoadX(2) - 10.7,    y: 0.02, z: -8.5 },
    // 街区 3：海关南至汇丰银行（新增 CUST_NE 直角转角节点，严格沿海关大楼北/东外侧人行道绕行，零穿海关大楼！）
    NJ_SW:   { x: bundRoadX(2) - 10.7,    y: 0.02, z: 9.2 },
    NJ_S:    { x: -108,                   y: 0.02, z: 9.2, dwell: true },
    CUST_NE: { x: bundRoadX(9.2) - 7.8,   y: 0.02, z: 9.2 },
    CUST_S:  { x: bundRoadX(12.7) - 7.8,  y: 0.02, z: 12.7, dwell: true },
    BUS2:    { x: bundRoadX(42) - 8.1,    y: 0.02, z: 42,   dwell: true },
    HSBC_N:  { x: bundRoadX(50) - 8.1,    y: 0.02, z: 50,   dwell: true },
    // 外滩亲水高台步道（严格在跨江大桥以北，与两条斑马线完全正交对齐！）
    PR_N1:   { x: westBankX(-88) - 5.0,   y: 0.72, z: -88 },
    PR_N2:   { x: westBankX(-62.3) - 5.0, y: 0.72, z: -62.3 },
    PR_MID:  { x: westBankX(12.7) - 5.0,  y: 0.72, z: 12.7, dwell: true },
    PR_S1:   { x: westBankX(44) - 5.0,    y: 0.72, z: 44 }
  };
  const PX_EDGES = [
    // 纯人行道边（0 接触机动车道、0 穿任何建筑！）
    ['SW_N','BJ_N'], ['BJ_N','PEACE_N'], ['PEACE_N','BJ_NW'],
    ['BJ_SW','PEACE_S'], ['PEACE_S','BUS1'], ['BUS1','M3'], ['BUS1','CUST_N'], ['CUST_N','NJ_NW'],
    ['NJ_SW','CUST_NE'], ['CUST_NE','CUST_S'], ['NJ_SW','NJ_S'], ['CUST_S','BUS2'], ['BUS2','HSBC_N'],
    ['PR_N1','PR_N2'], ['PR_N2','PR_MID'], ['PR_MID','PR_S1'],
    // 仅在 4 处标准路口斑马线正中直行过街（100% 踩在白色斑马线上，绝不斜穿路口！）
    ['BJ_NW','BJ_SW', true],   // 北京东路西臂斑马线（x = -88.8）
    ['NJ_NW','NJ_SW', true],   // 南京东路西臂斑马线（x = -78.4）
    ['PEACE_N','PR_N2', true], // 中山东一路北京路口北臂斑马线（z = -62.3）
    ['CUST_S','PR_MID', true]  // 中山东一路南京路口南臂斑马线（z = +12.7）
  ];

  const PD_NODES = {
    // 浦东滨江绿道带（RIV_S0 对齐陆家嘴西路南臂斑马线 z = -1.9）
    RIV_N:   { x: 14,   y: 0.32, z: -56 },
    RIV_M:   { x: 13.5, y: 0.32, z: -14, dwell: true },
    RIV_S0:  { x: 13.5, y: 0.32, z: -1.9 },
    RIV_S:   { x: 15,   y: 0.32, z: 34 },
    // 街区 A：东方明珠西南与地铁 2 号线北西口广场（M1 严格在地铁口外侧广场，零穿地铁亭！）
    PEARL_W: { x: 31.5, y: 0.02, z: -56 },
    M1:      { x: 32.2, y: 0.02, z: -22, dwell: true },
    SW_NW:   { x: 31.1, y: 0.02, z: -21.5 },
    // 街区 B：国金中心 IFC 外围广场（严格沿 IFC 西/南外缘绕行，绝不穿进 IFC 裙房！）
    SW_SW:   { x: 30.8, y: 0.02, z: -1.9 },
    IFC_NW:  { x: 32.8, y: 0.02, z: 4 },
    IFC_W:   { x: 33.2, y: 0.02, z: 18,  dwell: true },
    SW_S1:   { x: 33.2, y: 0.02, z: 46.5 },
    SW_S1B:  { x: 48.0, y: 0.02, z: 49.5, dwell: true },
    SW_S2:   { x: 61.5, y: 0.02, z: 54.9, dwell: true },
    // 街区 C：上海中心外围广场（严格沿上海中心西/南/东外缘绕行，绝不穿进上海中心与地铁东口！）
    M2:      { x: 76.5, y: 0.02, z: 22,  dwell: true },
    TOWER:   { x: 78.5, y: 0.02, z: 43.0, dwell: true },
    SW_S3:   { x: 80.5, y: 0.02, z: 54.9 },
    SW_S4:   { x: 112.5, y: 0.02, z: 52.0, dwell: true },
    SWFC:    { x: 112.5, y: 0.02, z: 38.0, dwell: true },
    YC_SW:   { x: 112.5, y: 0.02, z: 16.7 },
    // 街区 D：金茂与东翼写字楼广场（YC_SE / SW_E1 严格在环球金融中心西侧 128m 外，零穿 SWFC！）
    JM:      { x: 134,   y: 0.02, z: -26, dwell: true },
    SW_E2:   { x: 136,   y: 0.02, z: -6 },
    B106:    { x: 146,   y: 0.02, z: -4,  dwell: true },
    YC_SE:   { x: 127.8, y: 0.02, z: 16.7 },
    SW_E1:   { x: 127.8, y: 0.02, z: 40.5, dwell: true }
  };
  const PD_EDGES = [
    // 纯人行道与广场边（0 接触机动车道、0 穿任何建筑！）
    ['RIV_N','RIV_M'], ['RIV_M','RIV_S0'], ['RIV_S0','RIV_S'],
    ['PEARL_W','M1'], ['M1','SW_NW'],
    ['SW_SW','IFC_NW'], ['IFC_NW','IFC_W'], ['IFC_W','SW_S1'], ['SW_S1','SW_S1B'], ['SW_S1B','SW_S2'],
    ['M2','TOWER'], ['TOWER','SW_S3'], ['SW_S3','SW_S4'], ['SW_S4','SWFC'], ['SWFC','YC_SW'],
    ['JM','SW_E2'], ['SW_E2','B106'], ['YC_SE','SW_E1'],
    // 仅在 4 处标准路口斑马线正中直行过街（100% 踩在白色斑马线上，绝不斜穿或横穿十字路口！）
    ['RIV_S0','SW_SW', true],  // 陆家嘴西路南臂斑马线（z = -1.9）
    ['SW_NW','SW_SW', true],   // 明珠环西引道东臂斑马线（x = 31.1）
    ['SW_S2','SW_S3', true],   // 陆家嘴环路南段北臂斑马线（z = 54.9）
    ['YC_SW','YC_SE', true]    // 银城中路世纪大道南臂斑马线（z = 16.7）
  ];

  function buildPedGraph(nodes, edges) {
    const adj = {};
    Object.keys(nodes).forEach(k => { adj[k] = []; });
    edges.forEach(([a, b, isCross = false]) => {
      adj[a].push({ to: b, isCross });
      adj[b].push({ to: a, isCross });
    });
    const keys = Object.keys(nodes);
    const dwellKeys = keys.filter(k => nodes[k].dwell);
    return { nodes, adj, keys, dwellKeys };
  }
  const pxGraph = buildPedGraph(PX_NODES, PX_EDGES);
  const pdGraph = buildPedGraph(PD_NODES, PD_EDGES);

  // BFS 最短路径路由规划器（从当前节点到目标 OD 终点）
  function planPedRoute(graph, startKey, endKey) {
    if (startKey === endKey) return [startKey];
    const q = [[startKey]], vis = new Set([startKey]);
    while (q.length) {
      const path = q.shift();
      const cur = path[path.length - 1];
      const nexts = graph.adj[cur] || [];
      for (let i = 0; i < nexts.length; i++) {
        const nb = nexts[i].to;
        if (nb === endKey) return [...path, nb];
        if (!vis.has(nb)) { vis.add(nb); q.push([...path, nb]); }
      }
    }
    return [startKey];
  }

  function isCrossEdge(graph, a, b) {
    const list = graph.adj[a] || [];
    for (let i = 0; i < list.length; i++) if (list[i].to === b) return list[i].isCross;
    return false;
  }

  // 生成 56 位全城真实 OD 轨迹仿真行人（26 位浦西外滩 + 30 位浦东陆家嘴 CBD）
  const peds = [];
  for (let i = 0; i < 56; i++) {
    const isPudong = i >= 26;
    const graph = isPudong ? pdGraph : pxGraph;
    const m = buildPedestrianNPC(i + 1, (i % 3) !== 0);
    const isCfShuttle = i >= 52;
    const startKey = isCfShuttle ? (i % 2 === 0 ? 'RIV_M' : 'SW_SW') : graph.keys[(i * 7) % graph.keys.length];
    const destKey  = isCfShuttle ? (i % 2 === 0 ? 'IFC_W' : 'RIV_M') : graph.dwellKeys[(i * 5 + 3) % graph.dwellKeys.length];
    let route = planPedRoute(graph, startKey, destKey);
    if (route.length < 2) route = planPedRoute(graph, startKey, graph.keys[(i * 11 + 2) % graph.keys.length]);
    const n0 = graph.nodes[route[0]];
    const laneOff = ((i % 5) - 2) * 0.42; // 均匀错开人行道横向站位，避免等灯行人重影叠在一起
    m.position.set(n0.x + laneOff, n0.y, n0.z);
    scene.add(m);
    peds.push({
      mesh: m, graph, route, segIdx: 0, segT: (i * 0.17) % 0.85,
      speed: 2.3 + (i % 6) * 0.28, // 真实通勤步行速度
      laneOff, dwellTimer: 0, waitPhase: i * 0.7,
      impatient: (i % 4) === 0     // 常态模式下约 25% 赶时间行人偶发抢行，呼应“人车冲突”指标
    });
  }

  // 真实 3D 交通信号灯系统（彻底移除路中央圆球！主干道 9 处采用“四角悬臂式”，次干道 3 处采用“四角坐桩立柱式”，南北/东西正交红黄绿三色联动！）
  const matSigPole = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 });
  const matSigBox  = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.45 });
  const matSigBase = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.4 });
  const sigNodes = [];

  function makeThreeLightGroup(horizontal) {
    const lg = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 1.95 : 0.62, horizontal ? 0.62 : 1.95, 0.44),
      matSigBox
    );
    lg.add(box);
    const rMat = new THREE.MeshBasicMaterial({ color: 0xff2d55 });
    const yMat = new THREE.MeshBasicMaterial({ color: 0x332200 });
    const gMat = new THREE.MeshBasicMaterial({ color: 0x062b22 });
    const lensGeo = new THREE.CircleGeometry(0.19, 12);
    const offs = [-0.56, 0, 0.56];
    [rMat, yMat, gMat].forEach((m, k) => {
      const lens = new THREE.Mesh(lensGeo, m);
      if (horizontal) lens.position.set(offs[k], 0, 0.24);
      else lens.position.set(0, -offs[k], 0.24);
      lg.add(lens);
      // 背面也加一组弱灯面，360°视角均清晰可见
      const back = new THREE.Mesh(lensGeo, m);
      back.rotation.y = Math.PI;
      if (horizontal) back.position.set(offs[k], 0, -0.24);
      else back.position.set(0, -offs[k], -0.24);
      lg.add(back);
    });
    return { group: lg, rMat, yMat, gMat };
  }

  // 在所有主要路口部署：索引 3, 5, 6 采用“坐桩立柱式”（3 处），其余 9 处主干道全部采用“四角悬臂式”！
  const POST_STYLE_INDICES = new Set([3, 5, 6]);
  INTERSECTIONS.forEach((it, idx) => {
    if (idx === 9 || idx === 11) return; // 保留 12 处核心路口（9 悬臂 + 3 坐桩）
    const isPostStyle = POST_STYLE_INDICES.has(idx);
    const jg = new THREE.Group();
    jg.position.set(it.x, 0, it.z);
    jg.rotation.y = it.ang || 0;

    const cOff = it.r * 0.88;
    const nsLights = [], ewLights = [];
    // 四角标准布点：[cx, cz, 朝向角 rotY, 所属相位组]
    const corners = [
      [-cOff, -cOff, 0,            'ns'],
      [ cOff,  cOff, Math.PI,      'ns'],
      [ cOff, -cOff, -Math.PI / 2, 'ew'],
      [-cOff,  cOff,  Math.PI / 2, 'ew']
    ];

    corners.forEach(([cx, cz, ry, axis]) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = ry;

      if (isPostStyle) {
        // 类型 B：四角坐桩立柱式信号灯（法兰底座 + 短粗立柱 + 竖排红黄绿三色灯箱）
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.45, 10), matSigBase);
        base.position.y = 0.22; cg.add(base);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.4, 8), matSigPole);
        pole.position.y = 1.9; cg.add(pole);
        const head = makeThreeLightGroup(false);
        head.group.position.set(0, 3.85, 0);
        cg.add(head.group);
        (axis === 'ns' ? nsLights : ewLights).push(head);
      } else {
        // 类型 A：四角悬臂式信号灯（高立柱 + 悬挑横臂 + 横排红黄绿三色灯箱，现实大路口最常见！）
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.35, 10), matSigBase);
        base.position.y = 0.18; cg.add(base);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 5.2, 8), matSigPole);
        pole.position.y = 2.6; cg.add(pole);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.8, 8), matSigPole);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(1.85, 4.95, 0); cg.add(arm);
        const head = makeThreeLightGroup(true);
        head.group.position.set(2.6, 4.95, 0);
        cg.add(head.group);
        (axis === 'ns' ? nsLights : ewLights).push(head);
      }
      jg.add(cg);
    });

    // 阶段 B：路口白色停止线处极克制贴地「相位呼吸细光条」（宽 0.28m，红/绿/急救绿波高亮青脉冲，俯视一眼看懂全城绿波带！）
    const nsBarMat = new THREE.MeshBasicMaterial({ color: 0x2ee6b8, transparent: true, opacity: 0.45 });
    const ewBarMat = new THREE.MeshBasicMaterial({ color: 0xff4d4f, transparent: true, opacity: 0.45 });
    const barDist = it.r + 2.65;
    if (it.dirs.n) { const b = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.04, 0.28), nsBarMat); b.position.set(0, 0.23, -barDist); jg.add(b); }
    if (it.dirs.s) { const b = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.04, 0.28), nsBarMat); b.position.set(0, 0.23,  barDist); jg.add(b); }
    if (it.dirs.w) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 8.4), ewBarMat); b.position.set(-barDist, 0.23, 0); jg.add(b); }
    if (it.dirs.e) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 8.4), ewBarMat); b.position.set( barDist, 0.23, 0); jg.add(b); }

    scene.add(jg);
    sigNodes.push({
      pos: new THREE.Vector3(it.x, 3, it.z), r: it.r,
      nsState: 'g', ewState: 'r', nsLights, ewLights,
      nsBarMat, ewBarMat, wasPreempted: false, pulseTimer: 0
    });
  });

  // 阶段 B：120 急救车 → 上游 88m 被抢行路口「0.85s 细青色 V2I 绿波触发微弧脉冲」对象池（极克制，闪后即隐）
  const v2iArcs = Array.from({ length: 3 }, () => {
    const pts = Array.from({ length: 17 }, () => new THREE.Vector3());
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0x2ee6b8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    scene.add(line);
    return { line, mat, life: 0, p0: new THREE.Vector3(), p1: new THREE.Vector3() };
  });
  function triggerV2IArc(fromPos, toPos) {
    const slot = v2iArcs.find(a => a.life <= 0) || v2iArcs[0];
    slot.p0.copy(fromPos); slot.p0.y += 2.6;
    slot.p1.copy(toPos);   slot.p1.y = 5.4;
    slot.life = 0.85;
    slot.line.visible = true;
  }

  // 阶段 C：4 处核心过街斑马线「智慧发光地砖警示边条」（协同模式下有行人过街时柔和亮起提示来车礼让）
  const smartCrossStrips = [
    { x: bundRoadX(-62.3), z: -62.3, w: 14.2, rotY: 0.10 },
    { x: bundRoadX(12.7),  z: 12.7,  w: 14.2, rotY: 0.12 },
    { x: 21.6, z: -1.9, w: 12.2, rotY: 0.0 },
    { x: 71.0, z: 54.9, w: 12.2, rotY: 0.05 }
  ].map(sc => {
    const mat = new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    const g = new THREE.Group();
    g.position.set(sc.x, 0.23, sc.z); g.rotation.y = sc.rotY;
    [-1.45, 1.45].forEach(dz => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(sc.w, 0.04, 0.16), mat);
      strip.position.z = dz; g.add(strip);
    });
    scene.add(g);
    return { x: sc.x, z: sc.z, mat };
  });

  // 1,200 条早高峰斜雨丝（轻量化高帧率）
  // 阶段 5（方案 B）：跨江大桥坡顶盲区突发抛锚现场（西向北半幅外侧车道 x = -12.0, z = 59.9，绝不干扰东向 120 急救车与公交车！）
  // 常态：雨天爬坡盲区，后方西行来车冲至抛锚车后才猛然急刹并触发红色追尾风险圈、缓行挤过；
  // 协同：V2X 毫秒级识别，桥面提前 30m 亮起青色动态借道引导光带，来车提前平滑并入内侧车道安全高速绕行！
  const STALL_X = -12.0, STALL_Z = 59.9, STALL_Y = bridgeDeckY(STALL_X) + 0.28;
  const stallCar = buildVehicleMesh(4); // 银灰 SUV 抛锚故障车（车体零修改，仅附加双闪灯与三角警示牌）
  stallCar.position.set(STALL_X, STALL_Y, STALL_Z);
  const stallSlope = Math.atan2(bridgeDeckY(STALL_X - 2) - bridgeDeckY(STALL_X + 2), 4);
  stallCar.rotation.set(0, -Math.PI * 0.5, -stallSlope);
  // 四只同步爆闪琥珀色双闪警示灯
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
  const hazardGroup = new THREE.Group();
  [[-0.78, 1.52], [0.78, 1.52], [-0.78, -1.52], [0.78, -1.52]].forEach(([hx, hz]) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.18), hazardMat);
    hl.position.set(hx, 0.72, hz); hazardGroup.add(hl);
  });
  stallCar.add(hazardGroup);
  scene.add(stallCar);

  // 故障车后方 4.2m 红色反光三角警示牌
  const triX = STALL_X + 4.2, triY = bridgeDeckY(triX) + 0.20;
  const triCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.76, 3),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  triCone.position.set(triX, triY + 0.38, STALL_Z);
  triCone.rotation.y = Math.PI * 0.5;
  scene.add(triCone);

  // 协同模式专属：桥面 30m V2X 动态借道绕行引导光带（沿桥面坡度贴地铺设，提前引导西行车流从 z=60.3 平滑并入内侧 z=62.5 绕行！）
  const cfGuideMat = new THREE.MeshBasicMaterial({ color: 0x2ee6b8, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const cfGuideSegs = [];
  for (let g = 0; g < 16; g++) {
    const u = g / 15; // 0 = 上游 x=+18 (z=60.3), 1 = 下游 x=-16 (z=62.5)
    const gx = 18 - u * 34;
    const shift = Math.max(0, Math.min(1, (18 - gx) / 22));
    const gz = 60.3 + (3 * shift * shift - 2 * shift * shift * shift) * 2.25;
    const gy = bridgeDeckY(gx) + 0.24;
    const nextGx = gx - 1.5;
    const nextShift = Math.max(0, Math.min(1, (18 - nextGx) / 22));
    const nextGz = 60.3 + (3 * nextShift * nextShift - 2 * nextShift * nextShift * nextShift) * 2.25;
    const nextGy = bridgeDeckY(nextGx) + 0.24;
    const chevron = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.52), cfGuideMat);
    chevron.position.set(gx, gy, gz);
    chevron.lookAt(nextGx, nextGy, nextGz);
    chevron.rotateX(Math.PI * 0.5);
    scene.add(chevron);
    cfGuideSegs.push(chevron);
  }

  const cfHit = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 8.5, 1.5, 16),
    new THREE.MeshBasicMaterial({ color: 0xff4d4f, transparent: true, opacity: 0.0, depthWrite: false })
  );
  cfHit.position.set(STALL_X + 3, STALL_Y + 0.5, 61.2);
  scene.add(cfHit);
  registerLandmark('HUB_CF', '跨河大桥坡顶冲突监测点', cfHit, new THREE.Vector3(STALL_X + 2, STALL_Y + 9, 61.2), '#ff4d4f');

  const cfWarnMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, side: THREE.DoubleSide, transparent: true, opacity: 0.0, depthWrite: false });
  const cfWarnRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.3, 32), cfWarnMat);
  cfWarnRing.rotation.x = -Math.PI / 2;
  cfWarnRing.position.set(STALL_X + 4.5, bridgeDeckY(STALL_X + 4.5) + 0.28, STALL_Z + 0.4);
  scene.add(cfWarnRing);
  const cfStats = { conflicts: 0, yields: 0, warnFlash: 0, cooldown: 0 };

  const RAIN_N = 1200;
  const rainPos = new Float32Array(RAIN_N * 6);
  for (let i = 0; i < RAIN_N; i++) {
    const rx = (Math.random() - 0.5) * 350, ry = Math.random() * 130, rz = (Math.random() - 0.5) * 260;
    rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.5; rainPos[i * 6 + 4] = ry - 3.4; rainPos[i * 6 + 5] = rz + 0.25;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMesh = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22 }));
  scene.add(rainMesh);

  // 7.5 五项 W5 核心浮空空间指标胶囊（替代常驻大侧栏，点击直接飞镜聚焦 / 实时跟随！）
  const W5_METRICS = [
    { key: 'wait', title: '平均等待时间', unit: '秒', normal: 78, coord: 31, delta: '-60%', color: '#38bdf8', getPos: () => new THREE.Vector3(-72, 22, 0), nodeId: 'N01' },
    { key: 'queue', title: '环岛排队长度', unit: '米', normal: 142, coord: 48, delta: '-66%', color: '#ffb86c', getPos: () => new THREE.Vector3(68, 28, -12), nodeId: 'HUB_RB' },
    { key: 'ambulance', title: '120 急救通行', unit: '分', dec: 1, normal: 8.4, coord: 3.2, delta: '-62%', color: '#ff5b5b', getPos: () => ambulance.group.position.clone().add(new THREE.Vector3(0, 12, 0)), follow: 'ambulance' },
    { key: 'bus', title: '公交准点率', unit: '%', normal: 64, coord: 93, delta: '+29%', color: '#f59e0b', getPos: () => bus.group.position.clone().add(new THREE.Vector3(0, 11, 0)), follow: 'bus' },
    { key: 'conflict', title: '桥面冲突事件', unit: '次/h', normal: 14, coord: 2, delta: '-86%', color: '#ff4d4f', getPos: () => new THREE.Vector3(STALL_X + 2, STALL_Y + 13, 61.2), nodeId: 'HUB_CF' }
  ];
  const metricVals = {};
  W5_METRICS.forEach(mc => {
    metricVals[mc.key] = mc.normal;
    const el = document.createElement('button');
    el.type = 'button';
    el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:6px 11px;border-radius:12px;background:rgba(8,18,32,0.82);backdrop-filter:blur(10px);border:1px solid rgba(255,91,91,0.45);color:#f8fafc;cursor:pointer;pointer-events:auto;text-align:left;box-shadow:0 6px 20px rgba(0,0,0,0.48);min-width:126px;transition:border-color 0.25s;';
    const ambExtra = mc.key === 'ambulance' ? `
      <div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.22);font-size:10px;line-height:1.45;color:#cbd5e1;font-variant-numeric:tabular-nums;">
        <div style="display:flex;justify-content:space-between;gap:8px;">
          <span>时速 <strong class="amb-spd" style="color:#fff;">24 km/h</strong></span>
          <span class="amb-st" style="color:#fbbf24;">常态行驶</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:1px;">
          <span>过境 <strong class="amb-live" style="color:#fff;">0.0s</strong> · 避红灯 <b class="amb-sav" style="color:#2ee6b8;">0</b>次</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:1px;color:#94a3b8;">
          <span>常态 <b class="amb-n" style="color:#fca5a5;">~55.0s</b></span>
          <span>协同 <b class="amb-c" style="color:#2ee6b8;">~17.9s</b></span>
        </div>
      </div>` : (mc.key === 'bus' ? `
      <div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.22);font-size:10px;line-height:1.45;color:#cbd5e1;font-variant-numeric:tabular-nums;">
        <div style="display:flex;justify-content:space-between;gap:8px;">
          <span>时速 <strong class="bus-spd" style="color:#fff;">22 km/h</strong></span>
          <span class="bus-st" style="color:#fbbf24;">常态缓行</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:1px;">
          <span>站间计时 <strong class="bus-leg" style="color:#fff;">0.0s</strong></span>
          <span style="color:#94a3b8;">容东→启动区</span>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:1px;color:#94a3b8;">
          <span>常态 <b class="bus-n" style="color:#fca5a5;">~32.0s</b></span>
          <span>协同 <b class="bus-c" style="color:#2ee6b8;">~14.5s</b></span>
        </div>
      </div>` : (mc.key === 'wait' ? `
      <div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.22);font-size:10px;line-height:1.4;color:#cbd5e1;display:flex;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums;">
        <span class="wait-st" style="color:#fca5a5;">固定配时·支路空放</span>
        <span>排队 <strong class="wait-q" style="color:#fff;">0</strong> 辆</span>
      </div>` : (mc.key === 'queue' ? `
      <div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.22);font-size:10px;line-height:1.4;color:#cbd5e1;display:flex;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums;">
        <span class="queue-st" style="color:#fca5a5;">出口受阻·环岛回堵</span>
        <span>环内 <strong class="queue-n" style="color:#fff;">0</strong> 辆</span>
      </div>` : (mc.key === 'conflict' ? `
      <div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.22);font-size:10px;line-height:1.4;color:#cbd5e1;display:flex;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums;">
        <span class="cf-st" style="color:#fca5a5;">雨天急刹·抢行风险</span>
        <span class="cf-lbl">险情 <strong class="cf-n" style="color:#fff;">0</strong> 次</span>
      </div>` : ''))));
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;color:#cbd5e1;margin-bottom:2px;">
        <span style="display:flex;align-items:center;gap:5px;"><i style="width:7px;height:7px;border-radius:50%;background:${mc.color};box-shadow:0 0 8px ${mc.color};display:inline-block;"></i>${mc.title}</span>
        <span class="mc-tag" style="font-size:10px;padding:1px 5px;border-radius:999px;background:rgba(255,91,91,0.22);color:#fca5a5;">常态</span>
      </div>
      <div style="display:flex;align-items:baseline;gap:4px;">
        <strong class="mc-v" style="font-size:16px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums;">${mc.normal}</strong>
        <span style="font-size:11px;color:#94a3b8;">${mc.unit}</span>
        <span class="mc-d" style="margin-left:auto;font-size:11px;font-weight:600;color:#2ee6b8;display:none;">${mc.delta}</span>
      </div>${ambExtra}`;
    el.onclick = (e) => { e.stopPropagation(); setFocus(mc.key); };
    labelsLayer.appendChild(el);
    mc.el = el; mc.vEl = el.querySelector('.mc-v'); mc.tagEl = el.querySelector('.mc-tag'); mc.dEl = el.querySelector('.mc-d');
    if (mc.key === 'ambulance') {
      mc.ambSpdEl = el.querySelector('.amb-spd');
      mc.ambLiveEl = el.querySelector('.amb-live');
      mc.ambSavEl = el.querySelector('.amb-sav');
      mc.ambStEl = el.querySelector('.amb-st');
      mc.ambNEl = el.querySelector('.amb-n');
      mc.ambCEl = el.querySelector('.amb-c');
    } else if (mc.key === 'bus') {
      mc.busSpdEl = el.querySelector('.bus-spd');
      mc.busStEl = el.querySelector('.bus-st');
      mc.busLegEl = el.querySelector('.bus-leg');
      mc.busNEl = el.querySelector('.bus-n');
      mc.busCEl = el.querySelector('.bus-c');
    } else if (mc.key === 'wait') {
      mc.waitStEl = el.querySelector('.wait-st');
      mc.waitQEl = el.querySelector('.wait-q');
    } else if (mc.key === 'queue') {
      mc.queueStEl = el.querySelector('.queue-st');
      mc.queueNEl = el.querySelector('.queue-n');
    } else if (mc.key === 'conflict') {
      mc.cfStEl = el.querySelector('.cf-st');
      mc.cfLblEl = el.querySelector('.cf-lbl');
      mc.cfNEl = el.querySelector('.cf-n');
    }
  });

  // 阶段 D：顶部极简「智慧交通四层闭环时序激活条」（仅开启协同后展示，2.4s 内按 感知→控制→执行→成效 依次点亮，零遮挡！）
  const oldLoopBar = document.getElementById('v2x-loop-bar');
  if (oldLoopBar) oldLoopBar.remove();
  const loopBar = document.createElement('div');
  loopBar.id = 'v2x-loop-bar';
  loopBar.style.cssText = 'position:fixed;top:74px;left:50%;transform:translateX(-50%);z-index:11;display:none;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(7,17,30,0.78);backdrop-filter:blur(10px);border:1px solid rgba(46,230,184,0.35);font-size:11px;color:#94a3b8;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,0.4);';
  loopBar.innerHTML = ['① 全域感知', '② 绿波联控', '③ 车路协同', '④ 民生效能'].map((t, k) =>
    `<span class="loop-step" data-k="${k}" style="padding:2px 8px;border-radius:999px;transition:all 0.35s;opacity:0.45;">${t}</span>`
  ).join('<span style="opacity:0.35;">→</span>');
  document.body.appendChild(loopBar);
  const loopSteps = Array.from(loopBar.querySelectorAll('.loop-step'));
  let coordActivatedAt = -10;
  ambStats.savedReds = 0;

  // 7.6 顶部栏增加「昼 / 夜」平滑切换按钮（手册第 ⑨ 个提示词：1 秒丝滑过渡！）
  let isDayTarget = false;
  let dayMix = 0.0; // 0 = 数字孪生夜景, 1 = 清透晴昼
  const oldDayBtn = document.getElementById('btn-day-night');
  if (oldDayBtn) oldDayBtn.remove();
  const topTools = document.querySelector('.top-right-tools');
  if (topTools) {
    const dnBtn = document.createElement('button');
    dnBtn.id = 'btn-day-night';
    dnBtn.className = 'icon-btn';
    dnBtn.textContent = '切换白天';
    dnBtn.title = '平滑切换数字孪生夜景 / 清透晴昼模式';
    dnBtn.onclick = () => {
      if (window.SFX) SFX.play('toggle');
      isDayTarget = !isDayTarget;
      dnBtn.textContent = isDayTarget ? '切换夜景' : '切换白天';
    };
    topTools.insertBefore(dnBtn, document.getElementById('btn-replay-intro'));
  }

  const colBgNight = new THREE.Color(0x060e1a), colBgDay = new THREE.Color(0x5b95c9);
  const colFogNight = new THREE.Color(0x071222), colFogDay = new THREE.Color(0x7eb3de);
  const colHemiNight = new THREE.Color(0x649fd6), colHemiDay = new THREE.Color(0xeef7ff);
  const colSunNight = new THREE.Color(0xaad6ff), colSunDay = new THREE.Color(0xfff7e6);

  // 7.7 「常态运行」与「开启协同」模式切换 + 底部按钮与快捷键绑定
  let mode = 'normal';
  const tickerEl = document.getElementById('ticker-text');
  const clockEl = document.getElementById('sim-clock');

  function setMode(newMode) {
    const wasCoord = mode === 'coord';
    mode = (newMode === 'coord' || newMode === 'coordinated') ? 'coord' : 'normal';
    const isCoord = mode === 'coord';
    document.body.classList.toggle('mode-coord', isCoord);
    document.body.classList.toggle('mode-normal', !isCoord);
    const btnN = document.getElementById('btn-normal');
    const btnC = document.getElementById('btn-coord');
    if (btnN) btnN.classList.toggle('active', !isCoord);
    if (btnC) btnC.classList.toggle('active', isCoord);

    // 联动三维告警圆锥（开启协同自动解除告警！）、道路血脉、V2X 龙门架与充电飞线
    alarmMarkers.forEach(a => { a.group.visible = !isCoord; });
    arterialFlowMat.color.setHex(isCoord ? 0x2ee6b8 : 0xff3b30);
    gantryBoards.forEach(gb => { gb.mat.map = isCoord ? gb.cTex : gb.nTex; gb.mat.needsUpdate = true; });
    v2xCones.forEach(m => { m.opacity = isCoord ? 0.24 : 0.0; });
    guidanceArcMats.forEach(m => { m.opacity = isCoord ? 0.80 : 0.0; });
    ambulance.beam.material.color.setHex(isCoord ? 0x2ee6b8 : 0xff4d4f);
    if (isCoord && !wasCoord) { scanProgress = 0.0; coordActivatedAt = simTime; ambStats.savedReds = 0; }
    loopBar.style.display = isCoord ? 'flex' : 'none';

    // 同步更新左侧节点目录状态圆点（常态红点 -> 协同绿点）
    listRowMap.forEach((row, id) => {
      const dot = row.querySelector('i');
      const hasAlarm = !isCoord && NODE_DATA[id].alarms > 0;
      const c = hasAlarm ? '#ff5b5b' : '#2ee6b8';
      if (dot) { dot.style.background = c; dot.style.boxShadow = `0 0 7px ${c}`; }
    });

    if (tickerEl) {
      tickerEl.textContent = isCoord
        ? '开启协同：全城告警已解除 · 道路血脉转绿畅通 · 120 急救绿波与 V2X/充电诱导全面联动'
        : '常态运行：早高峰雨天 4 处节点触发三维告警 · 点击红色圆锥或浮空胶囊聚焦查看';
    }
    W5_METRICS.forEach(mc => {
      mc.tagEl.textContent = isCoord ? '协同优化' : '常态拥堵';
      mc.tagEl.style.background = isCoord ? 'rgba(46,230,184,0.22)' : 'rgba(255,91,91,0.22)';
      mc.tagEl.style.color = isCoord ? '#5eead4' : '#fca5a5';
      mc.dEl.style.display = isCoord ? 'inline' : 'none';
      mc.el.style.borderColor = isCoord ? 'rgba(46,230,184,0.58)' : 'rgba(255,91,91,0.45)';
    });
  }

  function setFocus(k) {
    if (setActiveFocusState) setActiveFocusState(k);
    document.querySelectorAll('.focus-pill').forEach(btn => btn.classList.toggle('active', btn.dataset.focus === k));
    if (k === 'overview') { clearSelection(true); return; }
    if (k === 'bridge') { selectEntity('HUB_BR'); return; }
    const mc = W5_METRICS.find(m => m.key === k);
    if (mc && mc.nodeId) { selectEntity(mc.nodeId); return; }
    if (mc && mc.follow) {
      clearSelection(false);
      camTarget.radius = 66;
      camTarget.phi = Math.PI * 0.28;
    }
  }

  // 绑定底部「常态运行 / 开启协同」与焦点快捷按钮
  const btnNormalEl = document.getElementById('btn-normal');
  const btnCoordEl = document.getElementById('btn-coord');
  if (btnNormalEl) btnNormalEl.onclick = () => setMode('normal');
  if (btnCoordEl) btnCoordEl.onclick = () => setMode('coord');
  document.querySelectorAll('.focus-pill').forEach(btn => {
    btn.onclick = () => setFocus(btn.dataset.focus);
  });

  window.BUND_TWIN = { W, D, RB, bZ, NODE_DATA, selectEntity, clearSelection, setMode, setFocus };

  DEFAULT_CAM.theta = Math.PI * 0.24;
  DEFAULT_CAM.phi = Math.PI * 0.31;
  DEFAULT_CAM.radius = 228;
  DEFAULT_CAM.tx = 4; DEFAULT_CAM.ty = 8; DEFAULT_CAM.tz = 2;
  Object.assign(camState, DEFAULT_CAM);
  Object.assign(camTarget, DEFAULT_CAM);
  setMode('normal');

  let simTime = 0;
  const proj = new THREE.Vector3();
  function projEl(worldPos, el) {
    proj.copy(worldPos).project(camera);
    if (proj.z > 1 || proj.z < -1) { el.style.opacity = '0'; return; }
    el.style.opacity = '1';
    el.style.left = `${(proj.x * 0.5 + 0.5) * container.clientWidth}px`;
    el.style.top = `${(-proj.y * 0.5 + 0.5) * container.clientHeight}px`;
  }

  /* -------------------------------------------------------------------
     8. 结尾星光收尾动画：点击「结束」-> 顺时针加速旋转缩小为光点 -> 轰然炸裂化作漫天星光
     ------------------------------------------------------------------- */
  const cityRoot = new THREE.Group();
  const cityChildren = scene.children.filter(c => !c.isLight && c !== skyDomeMesh);
  cityChildren.forEach(c => cityRoot.add(c));
  scene.add(cityRoot);

  // 柔光星点圆形发光贴图
  function makeStarGlowTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(220,248,255,0.92)');
    grad.addColorStop(0.62, 'rgba(56,220,255,0.28)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  const starGlowTex = makeStarGlowTex();
  const END_CENTER = new THREE.Vector3(0, 12, 0);

  // 压缩奇点光核（模型缩成一点时的耀眼中心光点）
  const singularityGroup = new THREE.Group();
  singularityGroup.position.copy(END_CENTER);
  singularityGroup.visible = false;
  const singCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const singAura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: starGlowTex, color: 0x7df9ff, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  singAura.scale.set(26, 26, 1);
  singularityGroup.add(singCore, singAura);
  scene.add(singularityGroup);

  // 炸裂冲击波光环
  const burstRingMat = new THREE.MeshBasicMaterial({
    color: 0xa5f3fc, transparent: true, opacity: 0, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const burstRing = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 64), burstRingMat);
  burstRing.position.copy(END_CENTER);
  burstRing.visible = false;
  scene.add(burstRing);

  // 2,400 颗三维漫天星光粒子
  const STAR_N = 2400;
  const starPos = new Float32Array(STAR_N * 3);
  const starVel = new Float32Array(STAR_N * 3);
  const starCol = new Float32Array(STAR_N * 3);
  const starPalette = [
    new THREE.Color(0xffffff), new THREE.Color(0xe0f2fe),
    new THREE.Color(0x38e8ff), new THREE.Color(0x2ee6b8), new THREE.Color(0xffdf99)
  ];
  for (let i = 0; i < STAR_N; i++) {
    const c = starPalette[i % starPalette.length];
    starCol[i * 3] = c.r; starCol[i * 3 + 1] = c.g; starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 4.4, map: starGlowTex, vertexColors: true, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.visible = false;
  scene.add(starPoints);

  // 结尾「俯冲入河 → 触水瞬间变暗 → 渐显 P7 城市现代化」叠加层
  const oldFlash = document.getElementById('end-burst-flash');
  if (oldFlash) oldFlash.remove();
  const endFlashEl = document.createElement('div');
  endFlashEl.id = 'end-burst-flash';
  endFlashEl.style.cssText = 'position:fixed;inset:0;z-index:35;pointer-events:none;background:#050a10;opacity:0;';
  document.body.appendChild(endFlashEl);

  // 触水瞬间水波暗角光晕层
  const oldSplash = document.getElementById('end-water-splash');
  if (oldSplash) oldSplash.remove();
  const endSplashEl = document.createElement('div');
  endSplashEl.id = 'end-water-splash';
  endSplashEl.style.cssText = 'position:fixed;inset:0;z-index:34;pointer-events:none;background:radial-gradient(circle at 50% 50%, rgba(16,64,88,0) 22%, rgba(28,164,196,0.34) 68%, rgba(4,12,22,0.92) 100%);opacity:0;transform:scale(1.18);';
  document.body.appendChild(endSplashEl);

  // 预加载 P7 夜景原图，供每颗镜头水滴做真实凸透镜倒像折射采样
  const p7BgImg = new Image();
  p7BgImg.src = './assets/p7-cover-night.png';

  const p7ContentHTML = [
    '<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,13,19,0.65) 0%,rgba(7,13,19,0.24) 52%,rgba(7,13,19,0.08) 100%);"></div>',
    '<div style="position:relative;z-index:1;max-width:1180px;width:100%;">',
      '<div style="font-size:clamp(13px,1.2vw,18px);font-weight:700;letter-spacing:.12em;color:rgba(232,243,248,.88);margin-bottom:14px;">05-城市现代化</div>',
      '<div style="font-size:clamp(34px,4.2vw,62px);font-weight:800;line-height:1.18;letter-spacing:-.01em;text-shadow:0 6px 26px rgba(0,0,0,.45);">当交通开始“会思考”<br><span style="color:#76d7b9;">一座城市</span>会变成什么样</div>',
      '<div style="margin-top:16px;font-size:clamp(16px,1.5vw,22px);color:rgba(226,238,246,.86);letter-spacing:.1em;">一条路 · 一座城 · 一个人</div>',
      '<div style="margin-top:34px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;">',
        '<div style="background:rgba(15,24,34,.46);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);border-radius:12px;padding:18px 20px;"><div style="font-size:clamp(26px,2.8vw,42px);font-weight:800;line-height:1;">500<small style="font-size:.45em;font-weight:600;margin-left:4px;opacity:.85;">+ km</small></div><div style="margin-top:8px;font-size:13px;color:rgba(226,238,246,.82);">数字道路与自动驾驶专用道</div></div>',
        '<div style="background:rgba(15,24,34,.46);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);border-radius:12px;padding:18px 20px;"><div style="font-size:clamp(26px,2.8vw,42px);font-weight:800;line-height:1;">109<small style="font-size:.45em;font-weight:600;margin-left:4px;opacity:.85;">km</small></div><div style="margin-top:8px;font-size:13px;color:rgba(226,238,246,.82);">京雄高速自动驾驶专用车道</div></div>',
        '<div style="background:rgba(15,24,34,.46);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);border-radius:12px;padding:18px 20px;"><div style="font-size:clamp(26px,2.8vw,42px);font-weight:800;line-height:1;">280<small style="font-size:.45em;font-weight:600;margin-left:4px;opacity:.85;">亿条</small></div><div style="margin-top:8px;font-size:13px;color:rgba(226,238,246,.82);">城市计算中心汇聚的运行数据</div></div>',
        '<div style="background:rgba(15,24,34,.46);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);border-radius:12px;padding:18px 20px;"><div style="font-size:clamp(26px,2.8vw,42px);font-weight:800;line-height:1;">90<small style="font-size:.45em;font-weight:600;margin-left:4px;opacity:.85;">%</small></div><div style="margin-top:8px;font-size:13px;color:rgba(226,238,246,.82);">2035 年绿色出行目标</div></div>',
      '</div>',
    '</div>'
  ].join('');

  // 底层：100% 锐利清晰的 P7 画面（位于湿润水滴 Canvas 下方，折痕擦过之处即刻透出清晰画面）
  const oldP7Blur = document.getElementById('end-p7-blur');
  if (oldP7Blur) oldP7Blur.remove();
  const oldP7 = document.getElementById('end-p7-emerge');
  if (oldP7) oldP7.remove();
  const endP7El = document.createElement('div');
  endP7El.id = 'end-p7-emerge';
  endP7El.style.cssText = 'position:fixed;inset:0;z-index:36;pointer-events:none;opacity:0;background:#070d13 url("./assets/p7-cover-night.png") center/cover no-repeat;display:flex;align-items:center;padding:0 6vw;font-family:"Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif;color:#f4f8fb;overflow:hidden;will-change:opacity,mask-image,-webkit-mask-image;';
  endP7El.innerHTML = p7ContentHTML;
  document.body.appendChild(endP7El);

  // 移除旧版多余横线元素（若存在）
  const oldWaterline = document.getElementById('end-waterline-wipe');
  if (oldWaterline) oldWaterline.remove();

  // 上层：湿润模糊夜景 + 220 颗真实倒像折射水滴统一 Canvas（之字形折痕擦拭直接 destination-out 抹除，与清晰 P7 像素级同步）
  const oldDropCanvas = document.getElementById('end-water-droplets');
  if (oldDropCanvas) oldDropCanvas.remove();
  const dropCanvas = document.createElement('canvas');
  dropCanvas.id = 'end-water-droplets';
  dropCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:37;pointer-events:none;opacity:0;';
  document.body.appendChild(dropCanvas);
  const dropCtx = dropCanvas.getContext('2d');
  let lensDrops = [];
  let dropOffscreen = null; // 预渲染「湿润模糊背景 + 满屏真实水滴」离屏缓存，确保擦拭 60fps 丝滑

  // 从左上到右下的「之字形（Z 字形）」来回擦拭折痕路径（归一化坐标，1:1 呼应手绘折痕）
  const ZIGZAG_PTS = [
    [0.14, 0.10],
    [0.08, 0.30],
    [0.31, 0.21],
    [0.21, 0.44],
    [0.46, 0.34],
    [0.35, 0.58],
    [0.64, 0.48],
    [0.51, 0.74],
    [0.80, 0.64],
    [0.71, 0.88],
    [0.92, 0.82]
  ];

  function buildRealisticLensDrops() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dropCanvas.width = Math.round(w * dpr);
    dropCanvas.height = Math.round(h * dpr);
    dropCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dropOffscreen = document.createElement('canvas');
    dropOffscreen.width = dropCanvas.width;
    dropOffscreen.height = dropCanvas.height;
    const octx = dropOffscreen.getContext('2d');
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 计算 p7BgImg 按 background-size: cover 铺满屏幕的源映射区域
    const hasImg = p7BgImg.complete && p7BgImg.naturalWidth > 0;
    let sx0 = 0, sy0 = 0, sw0 = 1, sh0 = 1;
    if (hasImg) {
      const iw = p7BgImg.naturalWidth, ih = p7BgImg.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      sw0 = w / scale;
      sh0 = h / scale;
      sx0 = (iw - sw0) * 0.5;
      sy0 = (ih - sh0) * 0.5;
      // 1) 先在离屏底图铺满「湿润模糊的 P7 夜景」（向四周外扩 28px 防止模糊边缘透暗）
      octx.save();
      octx.filter = 'blur(16px) brightness(0.76) saturate(1.12)';
      octx.drawImage(p7BgImg, sx0, sy0, sw0, sh0, -28, -28, w + 56, h + 56);
      octx.restore();
    } else {
      octx.fillStyle = '#09131c';
      octx.fillRect(0, 0, w, h);
    }

    // 2) 叠一层极薄的水膜冷灰雾气，强化湿润起雾镜头感
    octx.fillStyle = 'rgba(16, 28, 38, 0.24)';
    octx.fillRect(0, 0, w, h);

    // 生成 220 颗多尺度有机水滴：140 颗细密水珠 + 55 颗中水滴 + 25 颗饱满大水滴
    lensDrops = [];
    const total = 220;
    for (let i = 0; i < total; i++) {
      let rx, ry;
      if (i < 140) {
        rx = 1.6 + Math.random() * 3.2;
        ry = rx * (0.95 + Math.random() * 0.25);
      } else if (i < 195) {
        rx = 4.5 + Math.random() * 5.5;
        ry = rx * (1.05 + Math.random() * 0.32);
      } else {
        rx = 9.5 + Math.random() * 9.5;
        ry = rx * (1.12 + Math.random() * 0.36);
      }
      lensDrops.push({
        x: Math.random() * w,
        y: Math.random() * h,
        rx,
        ry,
        tilt: (Math.random() - 0.5) * 0.22
      });
    }

    // 渲染每颗水滴到离屏缓存（凸透镜倒置折射背景图 + 暗环阴影 + 边缘焦散微光）
    for (let i = 0; i < lensDrops.length; i++) {
      const d = lensDrops[i];
      octx.save();
      octx.translate(d.x, d.y);
      octx.rotate(d.tilt);

      octx.beginPath();
      octx.ellipse(d.rx * 0.08, d.ry * 0.16, d.rx * 1.05, d.ry * 1.05, 0, 0, Math.PI * 2);
      octx.fillStyle = d.rx > 6 ? 'rgba(2, 6, 12, 0.42)' : 'rgba(2, 6, 12, 0.28)';
      octx.fill();

      octx.beginPath();
      octx.moveTo(0, -d.ry);
      octx.bezierCurveTo(d.rx * 0.92, -d.ry * 0.85, d.rx * 1.06, d.ry * 0.42, 0, d.ry);
      octx.bezierCurveTo(-d.rx * 1.06, d.ry * 0.42, -d.rx * 0.92, -d.ry * 0.85, 0, -d.ry);
      octx.closePath();

      octx.save();
      octx.clip();
      if (hasImg && d.rx >= 3.0) {
        const u = d.x / w;
        const v = d.y / h;
        const cropW = Math.min(sw0, Math.max(40, (d.rx * 4.5 / w) * sw0));
        const cropH = Math.min(sh0, Math.max(40, (d.ry * 4.5 / h) * sh0));
        const cx = sx0 + u * sw0 - cropW * 0.5;
        const cy = sy0 + v * sh0 - cropH * 0.5;
        const clx = Math.max(0, Math.min(p7BgImg.naturalWidth - cropW, cx));
        const cly = Math.max(0, Math.min(p7BgImg.naturalHeight - cropH, cy));
        octx.scale(-1, -1);
        octx.drawImage(p7BgImg, clx, cly, cropW, cropH, -d.rx * 1.15, -d.ry * 1.15, d.rx * 2.3, d.ry * 2.3);
        octx.scale(-1, -1);
      } else {
        const fg = octx.createRadialGradient(-d.rx * 0.2, -d.ry * 0.2, 0, 0, 0, d.ry);
        fg.addColorStop(0, 'rgba(180,218,235,0.22)');
        fg.addColorStop(1, 'rgba(16,32,46,0.45)');
        octx.fillStyle = fg;
        octx.fillRect(-d.rx * 1.2, -d.ry * 1.2, d.rx * 2.4, d.ry * 2.4);
      }

      const rim = octx.createRadialGradient(0, -d.ry * 0.1, d.rx * 0.25, 0, 0, d.ry * 1.05);
      rim.addColorStop(0, 'rgba(255,255,255,0.02)');
      rim.addColorStop(0.72, 'rgba(8,18,28,0.16)');
      rim.addColorStop(1, 'rgba(4,10,18,0.62)');
      octx.fillStyle = rim;
      octx.fillRect(-d.rx * 1.2, -d.ry * 1.2, d.rx * 2.4, d.ry * 2.4);
      octx.restore();

      octx.beginPath();
      octx.arc(0, d.ry * 0.26, d.rx * 0.62, 0.2 * Math.PI, 0.8 * Math.PI);
      octx.strokeStyle = 'rgba(235, 245, 255, 0.34)';
      octx.lineWidth = Math.max(0.7, d.rx * 0.11);
      octx.stroke();

      octx.beginPath();
      octx.ellipse(-d.rx * 0.34, -d.ry * 0.36, Math.max(0.6, d.rx * 0.18), Math.max(0.5, d.ry * 0.13), -0.45, 0, Math.PI * 2);
      octx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      octx.fill();

      octx.restore();
    }
  }

  function renderDropsWithZigzagWipe(progress, brushScale) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    dropCtx.clearRect(0, 0, w, h);
    if (!dropOffscreen) return;

    dropCtx.globalCompositeOperation = 'source-over';
    dropCtx.drawImage(dropOffscreen, 0, 0, w, h);

    if (progress <= 0) return;

    // 计算整条之字形折线的累计长度，按 progress 匀速平滑推进擦拭笔触
    const pts = ZIGZAG_PTS.map(p => [p[0] * w, p[1] * h]);
    const segLens = [];
    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      segLens.push(len);
      totalLen += len;
    }
    const targetLen = Math.min(1, progress) * totalLen;

    dropCtx.save();
    dropCtx.globalCompositeOperation = 'destination-out';
    dropCtx.lineCap = 'round';
    dropCtx.lineJoin = 'round';
    const baseWidth = Math.min(w, h) * 0.135 * (brushScale || 1);
    dropCtx.lineWidth = baseWidth;
    dropCtx.strokeStyle = 'rgba(0,0,0,1)';
    dropCtx.shadowColor = 'rgba(0,0,0,1)';
    dropCtx.shadowBlur = Math.max(14, baseWidth * 0.24);

    dropCtx.beginPath();
    dropCtx.moveTo(pts[0][0], pts[0][1]);
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      const sl = segLens[i];
      if (acc + sl <= targetLen) {
        dropCtx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        acc += sl;
      } else {
        const t = (targetLen - acc) / sl;
        const nx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
        const ny = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
        dropCtx.lineTo(nx, ny);
        break;
      }
    }
    dropCtx.stroke();
    dropCtx.restore();
  }

  const oldRestore = document.getElementById('btn-restore-sandbox');
  if (oldRestore) oldRestore.remove();
  const restoreBtn = document.createElement('button');
  restoreBtn.id = 'btn-restore-sandbox';
  restoreBtn.type = 'button';
  restoreBtn.textContent = '重返沙盘';
  restoreBtn.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:38;padding:6px 16px;border-radius:999px;border:1px solid rgba(118,215,185,0.24);background:rgba(11,20,28,0.58);backdrop-filter:blur(8px);color:rgba(186,230,218,0.68);font-size:12px;letter-spacing:0.1em;cursor:pointer;opacity:0;pointer-events:none;transition:opacity 0.8s ease,background 0.2s,color 0.2s,border-color 0.2s;';
  restoreBtn.onmouseenter = () => { restoreBtn.style.opacity = '0.95'; restoreBtn.style.background = 'rgba(118,215,185,0.18)'; restoreBtn.style.color = '#e6fff7'; restoreBtn.style.borderColor = 'rgba(118,215,185,0.55)'; };
  restoreBtn.onmouseleave = () => { restoreBtn.style.opacity = '0.32'; restoreBtn.style.background = 'rgba(11,20,28,0.58)'; restoreBtn.style.color = 'rgba(186,230,218,0.68)'; restoreBtn.style.borderColor = 'rgba(118,215,185,0.24)'; };
  document.body.appendChild(restoreBtn);

  let endPhase = 'idle'; // 'idle' | 'river_dive' | 'underwater_dark' | 'emerge_p7' | 'done'
  let endTimer = 0;
  let flashOpacity = 0;
  let diveStart = null;
  let deckNavSent = false;
  let darkSent = false;

  function triggerEnding() {
    if (endPhase !== 'idle') return;
    if (window.SFX) SFX.play('whooshLong');
    try { if (window.parent && window.parent.SFX) window.parent.SFX.windStop(1.2); } catch (e) {}
    clearSelection(false);
    isDayTarget = false;
    const dnBtn = document.getElementById('btn-day-night');
    if (dnBtn) dnBtn.textContent = '切换白天';
    document.body.classList.add('ending-active');
    try { window.parent.postMessage({ type: 'sandbox:ending' }, '*'); } catch (err) {}
    nodeListPanel.style.display = 'none';
    detailPanel.style.display = 'none';
    diveStart = {
      tx: camState.tx, ty: camState.ty, tz: camState.tz,
      radius: camState.radius, theta: camState.theta, phi: camState.phi
    };
    deckNavSent = false;
    darkSent = false;
    endPhase = 'river_dive';
    endTimer = 0;
  }

  function triggerSupernovaBurst() {
    if (window.SFX) SFX.play('burst');
    endPhase = 'burst';
    endTimer = 0;
    cityRoot.visible = false;
    singularityGroup.visible = false;
    burstRing.visible = true;
    burstRing.scale.set(2, 2, 1);
    burstRing.lookAt(camera.position);
    burstRingMat.opacity = 0.95;
    flashOpacity = 0.88;

    const pArr = starGeo.attributes.position.array;
    for (let i = 0; i < STAR_N; i++) {
      // 球面均匀随机方向 + 分层初速度（既有高速远星也有近景繁星）
      const u = Math.random() * 2 - 1;
      const phi = Math.random() * Math.PI * 2;
      const rXY = Math.sqrt(Math.max(0, 1 - u * u));
      const spd = 48 + Math.pow(Math.random(), 0.72) * 240;
      pArr[i * 3] = END_CENTER.x;
      pArr[i * 3 + 1] = END_CENTER.y;
      pArr[i * 3 + 2] = END_CENTER.z;
      starVel[i * 3] = rXY * Math.cos(phi) * spd;
      starVel[i * 3 + 1] = u * spd * 0.85;
      starVel[i * 3 + 2] = rXY * Math.sin(phi) * spd;
    }
    starGeo.attributes.position.needsUpdate = true;
    starPoints.rotation.set(0, 0, 0);
    starPoints.visible = true;
  }

  function resetEnding() {
    endPhase = 'idle';
    endTimer = 0;
    flashOpacity = 0;
    deckNavSent = false;
    endFlashEl.style.opacity = '0';
    endSplashEl.style.opacity = '0';
    endSplashEl.style.transform = 'scale(1.18)';
    dropCanvas.style.opacity = '0';
    dropCanvas.style.maskImage = 'none';
    dropCanvas.style.webkitMaskImage = 'none';
    lensDrops = [];
    dropOffscreen = null;
    endP7El.style.opacity = '0';
    endP7El.style.maskImage = 'none';
    endP7El.style.webkitMaskImage = 'none';
    restoreBtn.style.opacity = '0';
    restoreBtn.style.pointerEvents = 'none';
    document.body.classList.remove('ending-active');
    cityRoot.visible = true;
    cityRoot.scale.set(1, 1, 1);
    cityRoot.rotation.set(0, 0, 0);
    cityRoot.position.set(0, 0, 0);
    singularityGroup.visible = false;
    burstRing.visible = false;
    starPoints.visible = false;
    Object.assign(camTarget, DEFAULT_CAM);
  }

  const endShowBtn = document.getElementById('btn-end-show');
  if (endShowBtn) endShowBtn.onclick = triggerEnding;
  restoreBtn.onclick = resetEnding;
  const replayBtn = document.getElementById('btn-replay-intro');
  if (replayBtn) replayBtn.addEventListener('click', resetEnding);

  return {
    update(dt) {
      simTime += dt;
      const isCoord = mode === 'coord';

      // 结尾「俯冲入河 → 触水瞬间暗场 → 渐显 P7 城市现代化」状态机
      if (endPhase === 'river_dive' && diveStart) {
        endTimer += dt;
        const dur = 1.55;
        const u = Math.min(1, endTimer / dur);
        // 水平平滑对准白洋淀河心 (-24, -2.0, -8)，纵深与俯角加速扎入河面
        const s = u * u * (3 - 2 * u);
        const plunge = Math.pow(u, 2.35);
        const curTx = diveStart.tx + (-24 - diveStart.tx) * s;
        const curTy = diveStart.ty + (-2.2 - diveStart.ty) * Math.pow(u, 1.55);
        const curTz = diveStart.tz + (-8 - diveStart.tz) * s;
        const curRadius = diveStart.radius + (2.4 - diveStart.radius) * plunge;
        const curPhi = diveStart.phi + (0.12 - diveStart.phi) * Math.pow(u, 1.4);
        const curTheta = diveStart.theta + (0.0 - diveStart.theta) * s;

        camState.tx = camTarget.tx = curTx;
        camState.ty = camTarget.ty = curTy;
        camState.tz = camTarget.tz = curTz;
        camState.radius = camTarget.radius = curRadius;
        camState.phi = camTarget.phi = curPhi;
        camState.theta = camTarget.theta = curTheta;

        // 临近水面时的青蓝水波暗角冲刷感
        if (u > 0.65) {
          const sp = Math.min(1, (u - 0.65) / 0.30);
          endSplashEl.style.opacity = (Math.sin(sp * Math.PI) * 0.92).toFixed(3);
          endSplashEl.style.transform = `scale(${(1.18 - sp * 0.22).toFixed(3)})`;
        }
        // 触水最后 0.15s 一瞬间变暗（潜入水底）
        if (u > 0.90) {
          const dk = Math.min(1, (u - 0.90) / 0.10);
          flashOpacity = dk * dk;
          endFlashEl.style.opacity = flashOpacity.toFixed(4);
        }
        if (u >= 1) {
          endPhase = 'underwater_dark';
          if (!darkSent && window.parent) {
            darkSent = true;
            try { window.parent.postMessage({ type: 'sandbox:dark' }, '*'); } catch (err) {}
          }
          if (window.SFX) SFX.play('underwater');
          // 入水即断：后面的雨滴/擦镜部分不再播，Deck 接手渐亮到 P7
          endPhase = 'cut';
          endTimer = 0;
          endFlashEl.style.opacity = '1';
          endSplashEl.style.opacity = '0';
        }
      } else if (endPhase === 'underwater_dark') {
        // 触水瞬间暗场屏息停顿 0.30 秒，准备从画面中心向四周渐亮显现满屏水滴
        endTimer += dt;
        if (endTimer >= 0.30) {
          endPhase = 'wet_reveal';
          if (window.SFX) SFX.play('splash');
          endTimer = 0;
          buildRealisticLensDrops();
          renderDropsWithZigzagWipe(0, 1);
          const initRad = 'radial-gradient(circle at 50% 50%, #000 0%, transparent 0%)';
          endP7El.style.opacity = '1';
          endP7El.style.maskImage = initRad;
          endP7El.style.webkitMaskImage = initRad;
          dropCanvas.style.opacity = '1';
          dropCanvas.style.maskImage = initRad;
          dropCanvas.style.webkitMaskImage = initRad;
        }
      } else if (endPhase === 'wet_reveal') {
        // 阶段 1（0.95s）：从中心向四周柔和变亮扩散显现湿润模糊夜景 + 满屏真实折射水滴
        endTimer += dt;
        const dur = 0.95;
        const u = Math.min(1, endTimer / dur);
        const ease = 1 - Math.pow(1 - u, 2.2);
        const outerR = ease * 138;
        const innerR = Math.max(0, outerR - 36);
        const radMask = `radial-gradient(circle at 50% 50%, #000 ${innerR.toFixed(1)}%, transparent ${outerR.toFixed(1)}%)`;
        endP7El.style.maskImage = radMask;
        endP7El.style.webkitMaskImage = radMask;
        dropCanvas.style.maskImage = radMask;
        dropCanvas.style.webkitMaskImage = radMask;
        if (u >= 1) {
          endPhase = 'wet_hold';
          endTimer = 0;
          endP7El.style.maskImage = 'none';
          endP7El.style.webkitMaskImage = 'none';
          dropCanvas.style.maskImage = 'none';
          dropCanvas.style.webkitMaskImage = 'none';
        }
      } else if (endPhase === 'wet_hold') {
        // 阶段 2（0.35s）：满屏水滴短暂定格，随后开始左上→右下「之字形」折痕擦拭
        endTimer += dt;
        if (endTimer >= 0.35) {
          endPhase = 'wipe_band';
          if (window.SFX) SFX.play('wipe');
          endTimer = 0;
        }
      } else if (endPhase === 'wipe_band') {
        // 阶段 3（0.95s）：沿左上到右下的之字形折线轨迹来回擦拭，擦出限定宽度的清晰折痕！
        endTimer += dt;
        const dur = 0.95;
        const w = Math.min(1, endTimer / dur);
        const wEase = w < 0.5 ? 2 * w * w : 1 - Math.pow(-2 * w + 2, 2) / 2;
        renderDropsWithZigzagWipe(wEase, 1.0);
        if (w >= 1) {
          endPhase = 'band_hold';
          endTimer = 0;
        }
      } else if (endPhase === 'band_hold') {
        // 阶段 4（0.30s）：之字形清晰折痕与周围湿润水滴形成强烈对比，短暂呼吸停顿
        endTimer += dt;
        if (endTimer >= 0.30) {
          endPhase = 'clear_all';
          endTimer = 0;
        }
      } else if (endPhase === 'clear_all') {
        // 阶段 5（0.72s）：之字形清晰折痕向四周扩展并淡去剩余水滴，全屏彻底清晰！
        endTimer += dt;
        const dur = 0.72;
        const q = Math.min(1, endTimer / dur);
        const qEase = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
        renderDropsWithZigzagWipe(1.0, 1.0 + qEase * 4.5);
        dropCanvas.style.opacity = (1 - qEase).toFixed(4);
        if (q >= 1) {
          endPhase = 'done';
          if (window.SFX) SFX.play('chime');
          endTimer = 0;
          endP7El.style.opacity = '1';
          dropCanvas.style.opacity = '0';
          restoreBtn.style.opacity = '0.32';
          restoreBtn.style.pointerEvents = 'auto';
          // 全屏彻底清晰后，若在全组整合主站内则静默无缝交接至真 P7
          if (!deckNavSent && window.parent) {
            deckNavSent = true;
            // 原动画彻底落定后再交接，给最后的清晰 P7 画面留 0.75s 呼吸
            setTimeout(function () {
              try { window.parent.postMessage({ type: 'sandbox:end' }, '*'); } catch (err) {}
            }, 750);
          }
        }
      }

      if (clockEl) {
        const mins = 15 + Math.floor(simTime * 0.25) % 45;
        clockEl.textContent = `08:${String(mins).padStart(2, '0')}`;
      }

      // 昼夜 1 秒丝滑渐变过渡（不生硬跳变！）
      const targetDay = isDayTarget ? 1.0 : 0.0;
      if (Math.abs(dayMix - targetDay) > 0.002) {
        dayMix += (targetDay - dayMix) * Math.min(1, dt * 3.2);
        scene.background.lerpColors(colBgNight, colBgDay, dayMix);
        if (scene.fog) {
          scene.fog.color.lerpColors(colFogNight, colFogDay, dayMix);
          scene.fog.density = 0.00092 * (1 - dayMix) + 0.00042 * dayMix;
        }
        skyDomeMesh.material.opacity = 1 - dayMix;
        skyDomeMesh.visible = dayMix < 0.98;
        hemiLight.color.lerpColors(colHemiNight, colHemiDay, dayMix);
        hemiLight.intensity = 0.88 + dayMix * 0.42;
        sunLight.color.lerpColors(colSunNight, colSunDay, dayMix);
        sunLight.intensity = 1.15 + dayMix * 0.48;
        matHeroGlass.emissiveIntensity = 0.45 * (1 - dayMix) + 0.08 * dayMix;
        matTowerDark.emissiveIntensity = 0.20 * (1 - dayMix) + 0.03 * dayMix;
        matBundStone.emissiveIntensity = 0.28 * (1 - dayMix) + 0.02 * dayMix;
        matPearlPink.emissiveIntensity = 0.68 * (1 - dayMix) + 0.14 * dayMix;
      }

      waterNormalTex.offset.y = (simTime * 0.032) % 1;
      waterNormalTex.offset.x = Math.sin(simTime * 0.2) * 0.05;
      roadFlowTex.offset.x = (roadFlowTex.offset.x - dt * (isCoord ? 1.85 : 0.46)) % 1;
      arcFlowTex.offset.x = (arcFlowTex.offset.x - dt * 1.15) % 1;

      // 全城雷达扫描波
      if (scanProgress < 1.0) {
        scanProgress += dt * 0.68;
        const r = 8 + scanProgress * 220;
        scanWave.scale.set(r, r, 1);
        scanWaveMat.opacity = Math.max(0, (1 - scanProgress) * 0.72);
      } else {
        scanWaveMat.opacity = 0;
      }

      // 三维红色圆锥告警动画（上下浮动 + 旋转 + 地面雷达波纹扩散）
      if (!isCoord) {
        alarmMarkers.forEach(a => {
          a.cone.position.y = a.baseY + Math.sin(simTime * 3.5 + a.phase) * 1.6;
          a.cone.rotation.y += dt * 1.8;
          const wave = (simTime * 0.85 + a.phase * 0.3) % 1;
          const sc = 0.7 + wave * 2.1;
          a.ring.scale.set(sc, sc, 1);
          a.ringMat.opacity = (1 - wave) * 0.85;
        });
      }

      if (selectHalo.visible) {
        const sc = 1 + Math.sin(simTime * 4.5) * 0.09;
        selectHalo.scale.set(sc, sc, 1);
      }

      // 降雨粒子
      const rArr = rainGeo.attributes.position.array;
      for (let i = 0; i < RAIN_N; i++) {
        const idx = i * 6;
        rArr[idx + 1] -= 92 * dt; rArr[idx + 4] -= 92 * dt;
        if (rArr[idx + 1] < 0) { const ny = 115 + Math.random() * 20; rArr[idx + 1] = ny; rArr[idx + 4] = ny - 3.4; }
      }
      rainGeo.attributes.position.needsUpdate = true;

      // ===================================================================
      // 全车队（120 急救车 + 外滩公交 + 90 辆私家车）统一微观交通规则与 3D 刚体防碰撞引擎
      // 1) 红/黄灯严格刹停在白色停止线后方（绝不越过停止线压在斑马线上，也绝不在路口正中间因红灯急停！）
      // 2) 全车队真实 3D 车头-车尾安全车距防追尾（含私家车/公交/急救车互检，彻底杜绝追尾重叠与迎面穿模！）
      // 3) 路口外斑马线前礼让行人，已驶入路口核心区的车辆快速驶离，严禁堵死路口中心！
      // ===================================================================
      const ambCur = samplePoly(AMB_PTS, ambulance.t);
      const busCur = samplePoly(BUS_PTS, bus.t);
      const vehStates = [
        { id: 'amb', pos: ambulance.group.position, dir: ambCur.dir, halfLen: 2.75, moving: (ambulance.curRate || 0) > 0.003 },
        { id: 'bus', pos: bus.group.position,       dir: busCur.dir, halfLen: 4.10, moving: (bus.curRate || 0) > 0.003 }
      ];
      for (let ci = 0; ci < cars.length; ci++) {
        vehStates.push({ id: ci, pos: cars[ci].group.position, dir: cars[ci].lastDir || { x: 0, z: 1 }, halfLen: 2.25, moving: (cars[ci].curRate || 0) > 0.003 });
      }

      function checkVehicleRule(pos, dir, selfId, halfLen, bypassSignal) {
        // 判断车辆当前是否已越过停止线进入路口核心区（若已在路口内，必须继续清空路口，绝不停在路口中央！）
        let inIntCore = false;
        for (let si = 0; si < sigNodes.length; si++) {
          const sn = sigNodes[si];
          const r = sn.r || 9.0;
          const dCenter = Math.hypot(pos.x - sn.pos.x, pos.z - sn.pos.z);
          if (dCenter < r + 2.2) { inIntCore = true; break; }
        }

        // 规则 A：严格在白色停止线后方等红/黄灯（停止线位于 r + 2.8m，车中心停在 r + 2.8 + halfLen 之前，绝不压斑马线！）
        if (!bypassSignal && !inIntCore) {
          for (let si = 0; si < sigNodes.length; si++) {
            const sn = sigNodes[si];
            const r = sn.r || 9.0;
            const rdx = sn.pos.x - pos.x, rdz = sn.pos.z - pos.z;
            const fwd = rdx * dir.x + rdz * dir.z;
            const minStop = r + 2.6 + halfLen;
            const maxStop = r + 6.8 + halfLen;
            if (fwd >= minStop && fwd <= maxStop) {
              const lat = Math.abs(-rdx * dir.z + rdz * dir.x);
              if (lat < 7.2) {
                const axisState = Math.abs(dir.z) >= Math.abs(dir.x) ? (sn.nsState || 'g') : (sn.ewState || 'g');
                if (axisState !== 'g') return 'red';
              }
            }
          }
        }

        // 规则 B：全车队 3D 非对称优先权防碰撞检测（数学保证零死锁！同向后车让前车；交叉/汇流时急救车优先，普通车按距冲突点远近/编号非对称礼让！）
        for (let vi = 0; vi < vehStates.length; vi++) {
          const ov = vehStates[vi];
          if (ov.id === selfId) continue;
          const rdx = ov.pos.x - pos.x, rdz = ov.pos.z - pos.z;
          const fwd = rdx * dir.x + rdz * dir.z;
          const dirDot = dir.x * ov.dir.x + dir.z * ov.dir.z;
          const isSameDir = dirDot >= 0.55;
          const safeDist = halfLen + ov.halfLen + (isSameDir ? 3.1 : 4.2);
          if (fwd > (isSameDir ? 0.85 : 0.2) && fwd < safeDist) {
            const lat = Math.abs(-rdx * dir.z + rdz * dir.x);
            const sameLatLim = (selfId === 'bus' || ov.id === 'bus') ? 2.25 : 1.95;
            if (lat < (isSameDir ? sameLatLim : 3.1)) {
              const ovFwdToMe = (-rdx) * ov.dir.x + (-rdz) * ov.dir.z;
              if (isSameDir) {
                // 严格非对称同向防追尾：仅当对方真正在我前方（ovFwdToMe < fwd）时礼让，杜绝并排斜角互锁死机！
                if (ovFwdToMe < fwd - 0.1 || String(selfId) > String(ov.id)) return 'sameCar';
              } else if (dirDot > -0.25) {
                if (selfId === 'amb') {
                  // 急救车遇横穿/汇流车辆留足安全距离并即时刹停（绝不从环岛或上桥口横穿车辆身上穿过！）
                  const ambPad = isCoord ? 1.8 : 2.8;
                  if (fwd < halfLen + ov.halfLen + ambPad && lat < 2.65) return 'crossCar';
                } else if (ov.id === 'amb') {
                  return 'crossCar';
                } else if (selfId === 'bus') {
                  // 公交车遇横穿/汇流车辆留足安全距离并即时刹停，绝不穿车！
                  if (fwd < halfLen + ov.halfLen + 2.8 && lat < 2.85) return 'crossCar';
                } else if (ov.id === 'bus') {
                  if (ovFwdToMe < fwd + 1.5) return 'crossCar';
                } else {
                  if (ovFwdToMe < fwd - 0.5 || (Math.abs(ovFwdToMe - fwd) <= 0.5 && String(selfId) > String(ov.id))) {
                    return 'crossCar';
                  }
                }
              } else {
                // 斜向对冲/转弯切入保护：急救车/公交车左转上桥或拐弯时，遇正前方任何角度车辆强制硬防撞！
                if (ov.id === 'amb' && fwd < halfLen + ov.halfLen + 5.2 && lat < 2.8) return 'crossCar';
                if (selfId === 'amb' && fwd < halfLen + ov.halfLen + 1.8 && lat < 2.25) return 'crossCar';
                if (ov.id === 'bus' && selfId !== 'amb' && fwd < halfLen + ov.halfLen + 5.0 && lat < 2.8) return 'crossCar';
                if (selfId === 'bus' && fwd < halfLen + ov.halfLen + 2.2 && lat < 2.55) return 'crossCar';
              }
            }
          }
        }

        // 规则 C：全场景无条件“车让人”制动（严格只对位于「车头保险杠正前方 fwd > halfLen - 0.5」的过街行人刹停！
        // 已越过车头站在车身侧面的行人绝不触发刹停，让车辆立刻驶离清空斑马线，彻底杜绝公交车与侧边行人互相卡死！）
        const pedLatLim = (selfId === 'amb' || selfId === 'bus') ? 2.05 : 1.75;
        for (let pi = 0; pi < peds.length; pi++) {
          if (!peds[pi].onRoad) continue;
          const pp = peds[pi].mesh.position;
          const rdx = pp.x - pos.x, rdz = pp.z - pos.z;
          const fwd = rdx * dir.x + rdz * dir.z;
          if (fwd > halfLen - 0.5 && fwd < halfLen + 3.8) {
            const lat = Math.abs(-rdx * dir.z + rdz * dir.x);
            if (lat < pedLatLim) return 'ped';
          }
        }
        return 'go';
      }

      // 1) 120 急救车（连续平滑加减速 + 比例跟驰控速，彻底消除缓慢跟车时一卡一卡的抖动！）
      const ambRule = checkVehicleRule(ambCur.pos, ambCur.dir, 'amb', 2.75, isCoord);
      let ambScale = 1.0;
      if (ambRule !== 'go') {
        ambScale = 0.0;
      } else {
        // 检测前方 7.3m ~ 16m 缓冲跟驰区：按距离线性平滑降速匹配前车，彻底告别 0/1 开关式卡顿！
        for (let vi = 1; vi < vehStates.length; vi++) {
          const ov = vehStates[vi];
          const rdx = ov.pos.x - ambCur.pos.x, rdz = ov.pos.z - ambCur.pos.z;
          const fwd = rdx * ambCur.dir.x + rdz * ambCur.dir.z;
          const safeD = 2.75 + ov.halfLen + 2.3;
          if (fwd >= safeD && fwd < safeD + 8.5) {
            const lat = Math.abs(-rdx * ambCur.dir.z + rdz * ambCur.dir.x);
            const dirDot = ambCur.dir.x * ov.dir.x + ambCur.dir.z * ov.dir.z;
            if (lat < 2.25 && dirDot > -0.25) {
              ambScale = Math.min(ambScale, (fwd - safeD) / 8.5);
            }
          }
        }
      }
      if (isCoord) {
        ambStats.status = ambRule === 'go' ? '绿波畅行' : '前车避让中';
      } else {
        ambStats.status = ambRule === 'red' ? '红灯线前受阻' : (ambRule === 'sameCar' || ambRule === 'crossCar' || ambScale < 0.75 ? '前方车流缓行' : (ambRule === 'ped' ? '礼让斑马线' : '常态行驶'));
      }

      ambStats.runTimer += dt;
      const ambBaseRate = isCoord ? 0.056 : 0.028;
      const targetRate = ambBaseRate * ambScale;
      const rateSmooth = targetRate < ambulance.curRate ? 8.5 : 3.2; // 刹车干脆，起步顺滑无顿挫
      ambulance.curRate += (targetRate - ambulance.curRate) * Math.min(1, dt * rateSmooth);
      if (ambRule === 'ped' || ambRule === 'sameCar' || ambRule === 'crossCar' || (ambRule !== 'go' && ambulance.curRate < 0.002)) ambulance.curRate = 0; // 遇行人/前车/横穿车辆零滑行硬刹停！
      ambulance.t += ambulance.curRate * dt;
      if (ambulance.t >= 1.0) {
        if (isCoord) ambStats.coordLast = ambStats.runTimer;
        else ambStats.normalLast = ambStats.runTimer;
        ambulance.t = 0.0;
        ambStats.runTimer = 0.0;
      }
      const ambS = samplePoly(AMB_PTS, ambulance.t);
      ambulance.group.position.copy(ambS.pos);
      ambulance.group.lookAt(ambS.pos.clone().add(ambS.dir));
      ambulance.lastDir = ambS.dir;

      // 实时车速直接与真实物理位移速率成正比，绝不虚标！
      const liveKmh = Math.round((ambulance.curRate / 0.056) * 60);
      ambulance.dispSpeed += (liveKmh - ambulance.dispSpeed) * Math.min(1, dt * 6.0);

      const ambMc = W5_METRICS[2];
      if (ambMc && ambMc.ambLiveEl) {
        if (ambMc.ambSpdEl) {
          ambMc.ambSpdEl.textContent = `${Math.round(ambulance.dispSpeed)} km/h`;
          ambMc.ambSpdEl.style.color = isCoord ? '#2ee6b8' : (liveKmh < 5 ? '#ff5b5b' : '#fbbf24');
        }
        ambMc.ambLiveEl.textContent = `${ambStats.runTimer.toFixed(1)}s`;
        ambMc.ambStEl.textContent = ambStats.status;
        ambMc.ambStEl.style.color = isCoord ? '#2ee6b8' : (liveKmh < 5 ? '#ff5b5b' : '#fbbf24');
        if (ambStats.normalLast !== null) ambMc.ambNEl.textContent = `${ambStats.normalLast.toFixed(1)}s`;
        if (ambStats.coordLast !== null)  ambMc.ambCEl.textContent = `${ambStats.coordLast.toFixed(1)}s`;
      }
      const flashA = Math.floor(simTime * 10) % 2 === 0;
      ambulance.sirenLMat.color.setHex(flashA ? 0xff1e42 : 0x3b0a14);
      ambulance.sirenRMat.color.setHex(flashA ? 0x0a2540 : 0x38e8ff);
      const ap = 1 + Math.sin(simTime * 6) * 0.16;
      ambulance.halo.scale.set(ap, ap, 1);
      ambulance.halo.material.color.setHex(isCoord ? 0x2ee6b8 : 0xff4d4f);
      ambulance.beam.material.color.setHex(isCoord ? 0x2ee6b8 : 0xff4d4f);

      // 2) 外滩滨江跨江智慧公交（进站 3.8s 真实乘客上下车 + 站间秒表计时 + 全向 TSP 信号优先 + 靠边礼让 120！）
      const DWELL_DUR = 3.8;
      const wasAtStop = (bus.dwellTimer || 0) > 0;
      bus.dwellTimer = Math.max(0, (bus.dwellTimer || 0) - dt);
      bus.stopCooldown = Math.max(0, (bus.stopCooldown || 0) - dt);
      if (wasAtStop && bus.dwellTimer <= 0) {
        // 刚刚在站台 1 结束上下客发车 → 立刻启动「第一站→第二站」站间计时器！
        if (bus.curStopIdx === 0) {
          busStats.legActive = true;
          busStats.legTimer = 0.0;
        }
        if (bus.curStopIdx !== undefined && BUS_STOPS[bus.curStopIdx]) {
          BUS_STOPS[bus.curStopIdx].needsReset = true;
        }
      }
      if (bus.dwellTimer <= 0 && bus.stopCooldown <= 0) {
        for (let si = 0; si < BUS_STOPS.length; si++) {
          if (busCur.pos.distanceTo(BUS_STOPS[si].pos) < 3.0) {
            bus.dwellTimer = DWELL_DUR;
            bus.stopCooldown = 12.0;
            bus.curStopIdx = si;
            bus.curStopName = BUS_STOPS[si].shortName;
            // 抵达站台 2 → 冻结并记录「第一站→第二站」真实耗时！
            if (si === 1 && busStats.legActive) {
              busStats.legActive = false;
              if (isCoord) busStats.coordLast = busStats.legTimer;
              else busStats.normalLast = busStats.legTimer;
            }
            break;
          }
        }
      }
      if (busStats.legActive) busStats.legTimer += dt;
      const busAtStop = bus.dwellTimer > 0;

      // 驱动站台真实乘客下车与上车动画（前半段下车离站，后半段候车乘客迈步登车！）
      BUS_STOPS.forEach((st, si) => {
        if (busAtStop && bus.curStopIdx === si) {
          const p = (DWELL_DUR - bus.dwellTimer) / DWELL_DUR; // 0 → 1
          // 前半段（0.05..0.52）：2 位乘客从公交车门下车走上站台并向两侧散开
          st.alighters.forEach((a, k) => {
            const ap = Math.max(0, Math.min(1, (p - 0.05 - k * 0.07) / 0.42));
            a.mesh.visible = ap > 0 && ap < 0.98;
            if (a.mesh.visible) {
              if (ap < 0.55) {
                const sub = ap / 0.55;
                a.mesh.position.set(a.laneX, 0.14, 3.05 - sub * 2.15);
                a.mesh.rotation.y = Math.PI; // 背向车道走上站台
              } else {
                const sub = (ap - 0.55) / 0.45;
                a.mesh.position.set(a.laneX + a.sideDir * sub * 2.8, 0.14, 0.90);
                a.mesh.rotation.y = a.sideDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
              }
              const ud = a.mesh.userData;
              const sw = Math.sin(simTime * 11 + k * 2) * 0.5;
              ud.leftLeg.rotation.x = sw; ud.rightLeg.rotation.x = -sw;
              ud.leftArm.rotation.x = -sw * 0.7; if (!ud.hasUmbrella) ud.rightArm.rotation.x = sw * 0.7;
            }
          });
          // 后半段（0.42..0.92）：2 位站台候车乘客迈步走向公交车门登车
          st.boarders.forEach((b, k) => {
            const bp = Math.max(0, Math.min(1, (p - 0.42 - k * 0.08) / 0.42));
            if (bp <= 0) {
              b.mesh.visible = true;
              b.mesh.position.set(b.homeX, 0.14, b.homeZ);
              b.mesh.rotation.y = 0;
            } else if (bp < 0.95) {
              b.mesh.visible = true;
              b.mesh.position.set(b.homeX * (1 - bp * 0.5), 0.14, b.homeZ + bp * 2.35);
              b.mesh.rotation.y = 0;
              const ud = b.mesh.userData;
              const sw = Math.sin(simTime * 11 + k * 2.4) * 0.5;
              ud.leftLeg.rotation.x = sw; ud.rightLeg.rotation.x = -sw;
              ud.leftArm.rotation.x = -sw * 0.7; if (!ud.hasUmbrella) ud.rightArm.rotation.x = sw * 0.7;
            } else {
              b.mesh.visible = false; // 已登车完毕
            }
          });
        } else if (st.needsReset && busCur.pos.distanceTo(st.pos) > 16) {
          st.needsReset = false;
          st.boarders.forEach(b => {
            b.mesh.visible = true;
            b.mesh.position.set(b.homeX, 0.14, b.homeZ);
            b.mesh.rotation.y = 0;
            const ud = b.mesh.userData;
            ud.leftLeg.rotation.x = 0; ud.rightLeg.rotation.x = 0;
          });
          st.alighters.forEach(a => { a.mesh.visible = false; });
        }
      });

      // 辅助函数：避让靠边前严格校验右侧目标位是否被其他车辆或行人占据（绝不向侧面挤穿邻道车辆或行人！）
      function isPullOverClear(pos, dir, selfId, halfLen, pullDist) {
        const px = pos.x - dir.z * pullDist, pz = pos.z + dir.x * pullDist;
        for (let vi = 0; vi < vehStates.length; vi++) {
          const ov = vehStates[vi];
          if (ov.id === selfId || ov.id === 'amb') continue;
          const rdx = ov.pos.x - px, rdz = ov.pos.z - pz;
          const along = Math.abs(rdx * dir.x + rdz * dir.z);
          const side  = Math.abs(-rdx * dir.z + rdz * dir.x);
          const hw = (selfId === 'bus' || ov.id === 'bus') ? 2.45 : 2.10;
          if (along < halfLen + ov.halfLen + 0.9 && side < hw) return false;
        }
        for (let pi = 0; pi < peds.length; pi++) {
          const pp = peds[pi].mesh.position;
          const rdx = pp.x - px, rdz = pp.z - pz;
          const along = Math.abs(rdx * dir.x + rdz * dir.z);
          const side  = Math.abs(-rdx * dir.z + rdz * dir.x);
          if (along < halfLen + 1.2 && side < 1.95) return false;
        }
        return true;
      }

      let busYieldAmb = false;
      if (!busAtStop && isCoord && !isInsideIntersection(busCur.pos.x, busCur.pos.z, 3.2)) {
        const bdx = busCur.pos.x - ambS.pos.x, bdz = busCur.pos.z - ambS.pos.z;
        const fwdB = bdx * ambS.dir.x + bdz * ambS.dir.z;
        const latB = Math.abs(-bdx * ambS.dir.z + bdz * ambS.dir.x);
        const sameB = (busCur.dir.x * ambS.dir.x + busCur.dir.z * ambS.dir.z) > 0.35;
        if (sameB && fwdB > -10 && fwdB < 36 && latB < 5.0 && isPullOverClear(busCur.pos, busCur.dir, 'bus', 4.10, 1.4)) busYieldAmb = true;
      }
      if ((bus.curRate || 0) > 0.002) {
        bus.pullOver = (bus.pullOver || 0) + ((busYieldAmb ? 1.0 : 0.0) - (bus.pullOver || 0)) * Math.min(1, dt * 3.8);
      }
      const busRule = busAtStop ? 'stop' : checkVehicleRule(busCur.pos, busCur.dir, 'bus', 4.10, false);
      const busCanGo = !busAtStop && (busRule === 'go');
      const busTargetRate = busCanGo ? (isCoord ? (busYieldAmb ? 0.008 : 0.044) : 0.022) : 0.0;
      bus.curRate = (bus.curRate === undefined ? busTargetRate : bus.curRate);
      bus.curRate += (busTargetRate - bus.curRate) * Math.min(1, dt * (busTargetRate < bus.curRate ? 8.0 : 3.0));
      if (busAtStop || busRule === 'ped' || busRule === 'sameCar' || busRule === 'crossCar' || (!busCanGo && bus.curRate < 0.001)) bus.curRate = 0; // 进站/遇行人/前车/横穿车零滑行硬刹停！
      bus.t += bus.curRate * dt;
      if (bus.t >= 1.0) {
        bus.t = 0.0;
        busStats.legActive = false;
      }
      const busS = samplePoly(BUS_PTS, bus.t);
      const bPull = bus.pullOver * 1.4;
      bus.group.position.set(busS.pos.x - busS.dir.z * bPull, busS.pos.y, busS.pos.z + busS.dir.x * bPull);
      bus.group.lookAt(bus.group.position.clone().add(busS.dir));
      // 阶段 D：同步更新公交悬浮胶囊的实时时速、站间计时、上下客与 TSP 优先状态
      const busMc = W5_METRICS[3];
      if (busMc && busMc.busSpdEl) {
        const bKmh = Math.round((bus.curRate / 0.044) * 42);
        busMc.busSpdEl.textContent = `${bKmh} km/h`;
        busMc.busSpdEl.style.color = busAtStop ? '#38bdf8' : (isCoord ? '#2ee6b8' : (bKmh < 5 ? '#ff5b5b' : '#fbbf24'));
        busMc.busStEl.textContent = busAtStop
          ? `上下客中(${bus.curStopName || '站台'})`
          : (isCoord ? (busYieldAmb ? '靠边让行120' : 'TSP优先准点') : (bKmh < 5 ? '红灯排队晚点' : '常态缓行'));
        busMc.busStEl.style.color = busAtStop ? '#38bdf8' : (isCoord ? '#2ee6b8' : '#fbbf24');
        if (busMc.busLegEl) busMc.busLegEl.textContent = `${busStats.legTimer.toFixed(1)}s`;
        if (busMc.busNEl && busStats.normalLast !== null) busMc.busNEl.textContent = `${busStats.normalLast.toFixed(1)}s`;
        if (busMc.busCEl && busStats.coordLast !== null)  busMc.busCEl.textContent = `${busStats.coordLast.toFixed(1)}s`;
      }

      // 3) 90 辆早高峰私家车（全车连续平滑加减速 + 比例跟驰控速；协同模式下遇 120 急救车在非路口段按本车道 maxPull 安全靠边让行，绝不压白边线或上路缘石！）
      const flow = isCoord ? 1.48 : 0.72;
      cars.forEach((c, ci) => {
        // 若车辆已驶出边界等待重新驶入起点，待起点 8.5m 净空后立刻现身驶入（绝不在终点堵死整条路，也绝不在起点叠车！）
        if (c.waitRespawn) {
          const startPos = c.lane[0];
          let startBusy = false;
          // 常态：主干道重压（7.2m 密集）而支路稀疏（30m），形成“一边排长龙、另一边空空如也”；协同：全域均衡分流（34m 舒缓间距，任意方向始终保持 1~3 辆均匀车流，绝不积压长队！）
          const entryGap = isCoord ? 34.0 : (c.laneIdx === 3 ? 30.0 : 7.2);
          for (let vi = 0; vi < vehStates.length; vi++) {
            const ov = vehStates[vi];
            if (ov.id === ci) continue;
            if (Math.hypot(ov.pos.x - startPos.x, ov.pos.z - startPos.z) < entryGap) { startBusy = true; break; }
          }
          if (!startBusy) {
            c.waitRespawn = false;
            c.t = 0.0;
            c.curRate = c.speed * flow * 0.5;
            const s0 = samplePoly(c.lane, 0);
            c.group.position.copy(s0.pos);
            c.group.lookAt(s0.pos.clone().add(s0.dir));
            c.group.visible = true;
            vehStates[ci + 2].pos.copy(s0.pos);
          }
          return;
        }
        const curS = samplePoly(c.lane, c.t);
        // 仅在协同模式且处于非路口段、且右侧目标位无其他车辆与行人时，才安全向右靠边让行（绝不横向挤穿邻道车或路人！）
        let shouldYieldAmb = false;
        if (isCoord && !isInsideIntersection(curS.pos.x, curS.pos.z, 3.2)) {
          const adx = curS.pos.x - ambS.pos.x, adz = curS.pos.z - ambS.pos.z;
          const fwdAmb = adx * ambS.dir.x + adz * ambS.dir.z;
          const latAmb = Math.abs(-adx * ambS.dir.z + adz * ambS.dir.x);
          const sameAxis = (curS.dir.x * ambS.dir.x + curS.dir.z * ambS.dir.z) > 0.35;
          if (sameAxis && fwdAmb > -8 && fwdAmb < 36 && latAmb < 4.8 && isPullOverClear(curS.pos, curS.dir, ci, 2.25, c.maxPull)) {
            shouldYieldAmb = true;
          }
        }
        const targetPull = shouldYieldAmb ? 1.0 : 0.0;
        if ((c.curRate || 0) > 0.002) {
          const candPull = c.pullOver + (targetPull - c.pullOver) * Math.min(1, dt * 4.2);
          if (isPullOverClear(curS.pos, curS.dir, ci, 2.25, candPull * c.maxPull)) c.pullOver = candPull;
        }

        // 方案 B：跨江大桥西向车道（laneIdx === 13）遇坡顶抛锚车：采用真实运动学 S 曲线转向变道（停车时绝不平移，前进时车头真实左打方向借道、平行通过后再右打方向回正！）
        let bridgeStallStop = false, bridgeSlowMul = 1.0, bypassZ = 0.0, bypassDzDx = 0.0;
        if (c.laneIdx === 13) {
          const dxStall = curS.pos.x - STALL_X; // >0 表示车还在抛锚车东侧上游
          if (dxStall > 32 || dxStall < -26) {
            c.stallWait = 0;
            c.stallCounted = false;
            c.bypassMode = null;
          }
          // 锁定每辆车进入变道区时的模式（避免切换瞬间位置跳变）
          if (!c.bypassMode && dxStall <= 30 && dxStall > -22) c.bypassMode = isCoord ? 'coord' : 'normal';
          const useCoordCurve = (c.bypassMode === 'coord') || (isCoord && dxStall > 10);
          if (useCoordCurve) {
            // 协同模式：提前 30m（x: +18 → -2）20m 长距离平缓左打方向并入内侧车道，平行驶过后再 16m（x: -17 → -33）平缓右打方向回原车道
            if (!c.stallCounted && dxStall < 18 && dxStall > 0) { c.stallCounted = true; cfStats.yields++; }
          } else {
            // 常态模式：爬坡盲区直冲到距故障车 9.8m 处急刹停死 1.8s（零平移！），随后低速边前进边左打方向借道挤过，过后再边前进边右打回正！
            if (dxStall < 9.8 && dxStall > 8.2 && (c.stallWait || 0) < 1.8) {
              c.stallWait = (c.stallWait || 0) + dt;
              bridgeStallStop = true;
              if (!c.stallCounted) {
                c.stallCounted = true;
                cfStats.conflicts++;
                cfStats.warnFlash = 1.45;
              }
            } else if (dxStall <= 9.8 && dxStall > -12.5) {
              bridgeSlowMul = 0.30;
            }
          }
        }

        const rule = bridgeStallStop ? 'sameCar' : checkVehicleRule(curS.pos, curS.dir, ci, 2.25, false);
        // 防路口死锁看门狗：仅用于打破垂直交叉僵持（crossCar），绝对不覆盖同向防追尾（sameCar），杜绝后车穿前车！
        const inCoreNow = isInsideIntersection(curS.pos.x, curS.pos.z, 1.5);
        c.stuckTime = (inCoreNow && rule === 'crossCar') ? ((c.stuckTime || 0) + dt) : 0;
        let cScale = (rule === 'go' || (rule === 'crossCar' && c.stuckTime > 2.0)) ? 1.0 : 0.0;
        if (cScale > 0) {
          // 比例跟驰缓冲区（安全距外 7.0m 内平滑降速，彻底杜绝私家车跟车一卡一卡！）
          for (let vi = 0; vi < vehStates.length; vi++) {
            const ov = vehStates[vi];
            if (ov.id === ci) continue;
            const rdx = ov.pos.x - curS.pos.x, rdz = ov.pos.z - curS.pos.z;
            const fwd = rdx * curS.dir.x + rdz * curS.dir.z;
            const safeD = 2.25 + ov.halfLen + 2.3;
            if (fwd >= safeD && fwd < safeD + 7.0) {
              const lat = Math.abs(-rdx * curS.dir.z + rdz * curS.dir.x);
              const dirDot = curS.dir.x * ov.dir.x + curS.dir.z * ov.dir.z;
              if (lat < 2.25 && dirDot > -0.25) cScale = Math.min(cScale, (fwd - safeD) / 7.0);
            }
          }
        }
        const moveMul = (shouldYieldAmb ? 0.18 : 1.0) * bridgeSlowMul;
        const targetCRate = c.speed * flow * moveMul * cScale;
        c.curRate += (targetCRate - c.curRate) * Math.min(1, dt * (targetCRate < c.curRate ? 8.5 : 3.2));
        if (rule === 'ped' || rule === 'sameCar' || (rule !== 'go' && c.stuckTime <= 2.0 && c.curRate < 0.001)) c.curRate = 0; // 遇行人或同向前车零滑行硬刹停，绝不滑进前车车尾！
        const nextT = c.t + c.curRate * dt;
        if (nextT >= 1.0) {
          // 驶出边界后绝不停在边界堵住后车：若起点净空直接驶入，否则暂时隐身离场等待起点净空再派车！
          const startPos = c.lane[0];
          let startBusy = false;
          // 常态：主干道重压（7.2m 密集）而支路稀疏（30m），形成“一边排长龙、另一边空空如也”；协同：全域均衡分流（34m 舒缓间距，任意方向始终保持 1~3 辆均匀车流，绝不积压长队！）
          const entryGap = isCoord ? 34.0 : (c.laneIdx === 3 ? 30.0 : 7.2);
          for (let vi = 0; vi < vehStates.length; vi++) {
            const ov = vehStates[vi];
            if (ov.id === ci) continue;
            if (Math.hypot(ov.pos.x - startPos.x, ov.pos.z - startPos.z) < entryGap) { startBusy = true; break; }
          }
          if (!startBusy) {
            c.t = nextT % 1;
          } else {
            c.waitRespawn = true;
            c.group.visible = false;
            c.group.position.set(9999, -50, 9999);
            vehStates[ci + 2].pos.set(9999, -50, 9999);
            return;
          }
        } else {
          c.t = nextT;
        }

        const s = samplePoly(c.lane, c.t);
        if (c.laneIdx === 13) {
          const bx = s.pos.x;
          const isCoordCurve = (c.bypassMode === 'coord');
          // 基于当前位置 x 的三次 Hermite S 曲线（完全随前进位移平滑变道，停车时绝对静止，且求导得到真实车头转向角！）
          const xIn0 = isCoordCurve ? 18.0 : -2.2, xIn1 = isCoordCurve ? -2.0 : -9.0;
          const xOut0 = isCoordCurve ? -17.0 : -15.5, xOut1 = isCoordCurve ? -33.0 : -25.0;
          const maxShift = 2.35;
          if (bx < xIn0 && bx > xIn1) {
            const len = xIn0 - xIn1, u = (xIn0 - bx) / len;
            bypassZ = maxShift * (3 * u * u - 2 * u * u * u);
            bypassDzDx = -maxShift * (6 * u * (1 - u)) / len; // 左打方向并入内侧车道
          } else if (bx <= xIn1 && bx >= xOut0) {
            bypassZ = maxShift;
            bypassDzDx = 0.0; // 平行驶过抛锚车
          } else if (bx < xOut0 && bx > xOut1) {
            const len = xOut0 - xOut1, u = (xOut0 - bx) / len;
            bypassZ = maxShift * (1 - (3 * u * u - 2 * u * u * u));
            bypassDzDx = maxShift * (6 * u * (1 - u)) / len; // 右打方向平顺回原车道
          }
        }
        const pullDist = c.pullOver * c.maxPull; // 严格遵守本车道最大安全净空，绝不压出沥青边线！
        c.group.position.set(s.pos.x - s.dir.z * pullDist, s.pos.y, s.pos.z + s.dir.x * pullDist + bypassZ);
        const headingDir = s.dir.clone();
        if (bypassDzDx !== 0) {
          headingDir.z += bypassDzDx * s.dir.x;
          headingDir.normalize();
        }
        const lookPt = c.group.position.clone().add(headingDir);
        if (c.pullOver > 0.05 && c.pullOver < 0.92) {
          const steer = shouldYieldAmb ? 0.28 : -0.22;
          lookPt.x -= s.dir.z * steer; lookPt.z += s.dir.x * steer;
        }
        c.group.lookAt(lookPt);
        c.lastDir = s.dir;
        vehStates[ci + 2].pos.copy(c.group.position); // 帧内实时同步位置，防止后续车辆使用旧位置发生重叠！
        // 阶段 C：收到 120 协同避让指令向右靠边时，高频闪烁右侧琥珀色转向灯！
        if (c.group.userData && c.group.userData.turnGroup) {
          c.group.userData.turnGroup.visible = shouldYieldAmb && (Math.floor(simTime * 8) % 2 === 0);
        }
      });

      // 全城 56 位行人 OD 轨迹仿真更新（BFS 多路标行进 + 红绿灯过街等待 + 实时避让机动车辆 + 站点驻留 + 真实步态）
      const crosswalkGreen = ((simTime * 0.42) % 4.0) >= 2.0; // 与主干道东西向过街绿灯周期同步
      const allVehPos = [ambulance.group.position, bus.group.position];
      for (let ci = 0; ci < cars.length; ci++) allVehPos.push(cars[ci].group.position);

      peds.forEach((p, idx) => {
        const ud = p.mesh.userData;
        p.onRoad = false;
        // 1) 到达目的地（写字楼大堂/地铁口/公交亭/观景台）后的自然驻留
        if (p.dwellTimer > 0) {
          p.dwellTimer -= dt;
          ud.leftLeg.rotation.x *= 0.85;
          ud.rightLeg.rotation.x *= 0.85;
          ud.leftArm.rotation.x *= 0.85;
          if (!ud.hasUmbrella) ud.rightArm.rotation.x *= 0.85;
          if (p.dwellTimer <= 0) {
            const curKey = p.route[p.route.length - 1];
            const pool = p.graph.dwellKeys;
            const nextDest = pool[Math.floor((simTime * 13 + idx * 7) % pool.length)];
            const fallback = p.graph.keys[(idx * 5 + Math.floor(simTime)) % p.graph.keys.length];
            p.route = planPedRoute(p.graph, curKey, nextDest !== curKey ? nextDest : fallback);
            p.segIdx = 0; p.segT = 0;
          }
          return;
        }

        if (p.route.length < 2 || p.segIdx >= p.route.length - 1) {
          p.dwellTimer = 1.6 + (idx % 4) * 0.7;
          return;
        }

        const keyA = p.route[p.segIdx], keyB = p.route[p.segIdx + 1];
        const nA = p.graph.nodes[keyA], nB = p.graph.nodes[keyB];
        const cross = isCrossEdge(p.graph, keyA, keyB);

        // 2) 严格遵循现实单向人行道信号灯规则：同一路口同一时刻只允许与绿灯平行的“单条方向人行道”放行，且绿灯末段提前禁入，绝不乱窜堵车！
        let pedClearRush = false;
        if (cross) {
          const mx = (nA.x + nB.x) * 0.5, mz = (nA.z + nB.z) * 0.5;
          let nearestSig = null, minSigD = 26;
          for (let si = 0; si < sigNodes.length; si++) {
            const d = Math.hypot(sigNodes[si].pos.x - mx, sigNodes[si].pos.z - mz);
            if (d < minSigD) { minSigD = d; nearestSig = sigNodes[si]; }
          }
          if (nearestSig) {
            const pedIsEW = Math.abs(nB.x - nA.x) >= Math.abs(nB.z - nA.z);
            const allowEnter = pedIsEW ? !!nearestSig.pedAllowEW : !!nearestSig.pedAllowNS;
            const liveGreen  = pedIsEW ? (nearestSig.ewState === 'g') : (nearestSig.nsState === 'g');
            if (p.segT < 0.08 && !allowEnter) {
              ud.leftLeg.rotation.x *= 0.82;
              ud.rightLeg.rotation.x *= 0.82;
              ud.leftArm.rotation.x *= 0.82;
              if (!ud.hasUmbrella) ud.rightArm.rotation.x *= 0.82;
              return;
            }
            if (p.segT >= 0.08 && !liveGreen) pedClearRush = true; // 绿灯已转红时在斑马线上的行人迅速小跑清空，不堵死绿灯车流
          }
        }

        const dx = nB.x - nA.x, dz = nB.z - nA.z;
        const segLen = Math.max(0.5, Math.hypot(dx, dz));
        const speedMul = cross ? (pedClearRush ? 2.8 : (p.segT > 0.08 ? 1.75 : 1.35)) : 1.0;
        const nextT = p.segT + (p.speed * speedMul * dt) / segLen;
        const ux = dx / segLen, uz = dz / segLen;
        const nx = -uz, nz = ux;
        const candX = nA.x + dx * Math.min(1, nextT) + nx * p.laneOff;
        const candZ = nA.z + dz * Math.min(1, nextT) + nz * p.laneOff;

        // 3) 真实人类避障逻辑（彻底杜绝瞬移！）：
        //    - 遇「正在行驶的来车」：原地停步礼让，等车驶过后再直行通过；
        //    - 遇「静止停在斑马线上的车头/站台」：按真实步行速度（≤2.2m/s）逐步平滑绕行，身体朝向随真实步态转向，绝不单帧跳变瞬移！
        function checkObstacleBox(tx, tz) {
          for (let vi = 0; vi < vehStates.length; vi++) {
            const ov = vehStates[vi];
            const rx = tx - ov.pos.x, rz = tz - ov.pos.z;
            const along = Math.abs(rx * ov.dir.x + rz * ov.dir.z);
            const side  = Math.abs(-rx * ov.dir.z + rz * ov.dir.x);
            const hw = (ov.id === 'amb' || ov.id === 'bus' ? 1.48 : 1.15) + (ov.moving ? 0.55 : 0.0);
            const hl = ov.halfLen + (ov.moving ? 2.4 : 0.50);
            if (along < hl && side < hw) return ov.moving ? 'movingCar' : 'stoppedCar';
          }
          for (let bi = 0; bi < BUS_STATION_BOXES.length; bi++) {
            const b = BUS_STATION_BOXES[bi];
            const rx = tx - b.cx, rz = tz - b.cz;
            const lx = rx * b.cos - rz * b.sin;
            const lz = rx * b.sin + rz * b.cos;
            if (Math.abs(lx) < b.hw && Math.abs(lz) < b.hd) return 'station';
          }
          return null;
        }
        p.onRoad = cross && p.segT >= 0.02 && p.segT <= 0.98;
        p.avoidOff = p.avoidOff || 0;
        const baseCandX = nA.x + dx * Math.min(1, nextT) + nx * (p.laneOff + p.avoidOff);
        const baseCandZ = nA.z + dz * Math.min(1, nextT) + nz * (p.laneOff + p.avoidOff);
        const hitType = checkObstacleBox(baseCandX, baseCandZ);
        let finalX = baseCandX, finalZ = baseCandZ, advanceSeg = true;

        if (hitType === 'movingCar') {
          // 正在行驶的来车经过前方 → 现实做法：原地停步礼让等待车辆通过，绝不横向瞬移、绝不原地踏步！
          ud.leftLeg.rotation.x *= 0.80;
          ud.rightLeg.rotation.x *= 0.80;
          ud.leftArm.rotation.x *= 0.80;
          if (!ud.hasUmbrella) ud.rightArm.rotation.x *= 0.80;
          return;
        } else if (hitType === 'stoppedCar' || hitType === 'station') {
          // 静止车辆（含 5.5m 急救车 / 8.2m 公交车）或站台挡路 → 逐步按真实步速（2.5m/s）平滑绕过车头/车尾（上限 ±5.6m 必能绕出长车身，绝不卡死！）
          let sideSign = p.avoidDir || 0;
          if (!sideSign) {
            for (const probe of [2.6, 4.2, 5.4]) {
              if (!checkObstacleBox(baseCandX + nx * probe, baseCandZ + nz * probe)) { sideSign = 1; break; }
              if (!checkObstacleBox(baseCandX - nx * probe, baseCandZ - nz * probe)) { sideSign = -1; break; }
            }
          }
          if (sideSign === 0) {
            ud.leftLeg.rotation.x *= 0.80; ud.rightLeg.rotation.x *= 0.80;
            ud.leftArm.rotation.x *= 0.80; if (!ud.hasUmbrella) ud.rightArm.rotation.x *= 0.80;
            return;
          }
          p.avoidDir = sideSign;
          const stepLat = Math.min(2.5 * dt, 0.28) * sideSign;
          const tryOff = Math.max(-5.6, Math.min(5.6, p.avoidOff + stepLat));
          const sideX = nA.x + dx * p.segT + nx * (p.laneOff + tryOff);
          const sideZ = nA.z + dz * p.segT + nz * (p.laneOff + tryOff);
          if (Math.abs(tryOff - p.avoidOff) > 0.002 && !checkObstacleBox(sideX, sideZ)) {
            p.avoidOff = tryOff;
            finalX = sideX; finalZ = sideZ;
            advanceSeg = false;
          } else {
            p.avoidDir = -sideSign; // 若此方向受阻则换另一端绕行
            ud.leftLeg.rotation.x *= 0.80; ud.rightLeg.rotation.x *= 0.80;
            ud.leftArm.rotation.x *= 0.80; if (!ud.hasUmbrella) ud.rightArm.rotation.x *= 0.80;
            return;
          }
        } else if (Math.abs(p.avoidOff) > 0.02) {
          // 障碍已过 → 按真实步速平缓回正到斑马线中心
          const relax = Math.sign(p.avoidOff) * Math.min(Math.abs(p.avoidOff), 1.6 * dt);
          const relX = nA.x + dx * Math.min(1, nextT) + nx * (p.laneOff + p.avoidOff - relax);
          const relZ = nA.z + dz * Math.min(1, nextT) + nz * (p.laneOff + p.avoidOff - relax);
          if (!checkObstacleBox(relX, relZ)) {
            p.avoidOff -= relax;
            finalX = relX; finalZ = relZ;
            if (Math.abs(p.avoidOff) < 0.05) { p.avoidOff = 0; p.avoidDir = 0; }
          }
        }

        if (advanceSeg) {
          p.segT = nextT;
          p.onRoad = cross && p.segT >= 0.02 && p.segT <= 0.98;
          if (p.segT >= 1.0) {
            p.segT = 0; p.avoidOff = 0; p.avoidDir = 0;
            p.segIdx++;
            if (p.segIdx >= p.route.length - 1) {
              p.dwellTimer = nB.dwell ? (1.8 + (idx % 5) * 0.65) : 0.3;
              return;
            }
          }
        }

        const py = nA.y + (nB.y - nA.y) * p.segT;
        const moveDx = finalX - p.mesh.position.x, moveDz = finalZ - p.mesh.position.z;
        const moveDist = Math.hypot(moveDx, moveDz);
        if (moveDist < 0.004) {
          ud.leftLeg.rotation.x *= 0.80; ud.rightLeg.rotation.x *= 0.80;
          ud.leftArm.rotation.x *= 0.80; if (!ud.hasUmbrella) ud.rightArm.rotation.x *= 0.80;
          return;
        }
        const targetYaw = Math.atan2(moveDx, moveDz);
        let dYaw = targetYaw - p.mesh.rotation.y;
        while (dYaw >  Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        p.mesh.rotation.y += dYaw * Math.min(1, dt * 8.5);

        const gait = simTime * (2.6 * p.speed) + p.waitPhase * 3.0;
        const swing = Math.sin(gait) * 0.48;
        ud.leftLeg.rotation.x  =  swing;
        ud.rightLeg.rotation.x = -swing;
        ud.leftArm.rotation.x  = -swing * 0.72;
        if (!ud.hasUmbrella) ud.rightArm.rotation.x = swing * 0.72;
        p.mesh.position.set(finalX, py + Math.abs(Math.sin(gait)) * 0.04, finalZ);
      });

      // 明珠环空中步行天桥 10 位漫步通勤行人（沿环形天桥平滑漫步 + 切向朝向 + 迈步动画）
      bridgePeds.forEach(bp => {
        const a = bp.baseAng + simTime * bp.speed * bp.dir;
        bp.mesh.position.x = Math.cos(a) * bR;
        bp.mesh.position.z = Math.sin(a) * bR;
        bp.mesh.rotation.y = -a + (bp.dir > 0 ? 0 : Math.PI);
        const ud = bp.mesh.userData;
        const gait = simTime * 5.8 + bp.phase * 2.0;
        const swing = Math.sin(gait) * 0.44;
        ud.leftLeg.rotation.x  =  swing;
        ud.rightLeg.rotation.x = -swing;
        ud.leftArm.rotation.x  = -swing * 0.70;
        if (!ud.hasUmbrella) ud.rightArm.rotation.x = swing * 0.70;
        bp.mesh.position.y = bY + 0.22 + Math.abs(Math.sin(gait)) * 0.035;
      });

      // 自适应四向正交红黄绿信号灯（南北/东西互补相位，协同模式下 120 急救车接近自动绿波放行！）
      const applyLampState = (list, state) => {
        list.forEach(h => {
          h.rMat.color.setHex(state === 'r' ? 0xff2d55 : 0x2b0a10);
          h.yMat.color.setHex(state === 'y' ? 0xffcc00 : 0x2b2004);
          h.gMat.color.setHex(state === 'g' ? 0x2ee6b8 : 0x06261e);
        });
      };
      sigNodes.forEach((s, i) => {
        const d = ambulance.lastDir || { x: 0, z: 1 };
        const sdx = s.pos.x - ambulance.group.position.x, sdz = s.pos.z - ambulance.group.position.z;
        const distAmb = Math.hypot(sdx, sdz);
        const fwdAmb = sdx * d.x + sdz * d.z;
        const latAmb = Math.abs(-sdx * d.z + sdz * d.x);
        // 协同模式真实上游 88m 提前绿波清道 + 阶段 C 公交信号优先（TSP：红灯尾段提前释放外滩公交！）
        const nearAmb = isCoord && (distAmb < 42 || (fwdAmb > 0 && fwdAmb < 88 && latAmb < 28));
        const nearBus = isCoord && !nearAmb && s.pos.distanceTo(bus.group.position) < 36;
        const cyc = isCoord
          ? (((simTime * 0.48 - (s.pos.z + s.pos.x * 0.35) * 0.011) % 4.0) + 4.0) % 4.0
          : (simTime * 0.42 + i * 1.15) % 4.0;
        let nsState = 'r', ewState = 'g';
        let pedAllowNS = false, pedAllowEW = false; // 严格单向行人放行许可（绿灯末段提前禁入，绝不同时放行两条垂直斑马线！）
        // 阶段 1 重点深化：外滩中山东一路干道（i = 0, 1, 2）实装「常态一边长龙一边空荡 vs 协同各向均衡少量流畅车流」！
        if (nearAmb) {
          if (Math.abs(d.z) >= Math.abs(d.x)) { nsState = 'g'; ewState = 'r'; pedAllowNS = true; }
          else { nsState = 'r'; ewState = 'g'; pedAllowEW = true; }
          if (!s.wasPreempted) {
            triggerV2IArc(ambulance.group.position, s.pos);
            ambStats.savedReds = (ambStats.savedReds || 0) + 1;
          }
        } else if (nearBus) {
          // 阶段 C 公交信号优先（TSP）：浦西 71 路环线 6 大路口全向动态提前绿波放行！
          if (Math.abs(busCur.dir.z) >= Math.abs(busCur.dir.x)) { nsState = 'g'; ewState = 'r'; pedAllowNS = true; }
          else { nsState = 'r'; ewState = 'g'; pedAllowEW = true; }
        } else if (i <= 2) {
          let nsQ = 0, ewQ = 0;
          for (let ci = 0; ci < cars.length; ci++) {
            if (cars[ci].waitRespawn) continue;
            const cp = cars[ci].group.position;
            const dxN = cp.x - s.pos.x, dzN = cp.z - s.pos.z;
            if (Math.abs(dxN) < 9.5 && Math.abs(dzN) > 8 && Math.abs(dzN) < 42) nsQ++;
            if (dxN < -9 && dxN > -38 && Math.abs(dzN) < 9.5) ewQ++;
          }
          if (isCoord) {
            // 协同真正实时“哪边车多放哪边”均衡感应配时：绝不让南京东路或中山东一路任何一边堆出长队！
            const bundWave = (((simTime * 0.45 - s.pos.z * 0.008) % 4.0) + 4.0) % 4.0;
            if (i === 1 && ewQ >= 2 && ewQ > nsQ) {
              nsState = 'r'; ewState = 'g'; pedAllowEW = true;
            } else if (i === 1 && nsQ >= 2 && nsQ > ewQ) {
              nsState = 'g'; ewState = 'r'; pedAllowNS = true;
            } else if (bundWave < 1.85) {
              nsState = 'g'; ewState = 'r'; pedAllowNS = bundWave < 1.25;
            } else if (bundWave < 2.05) {
              nsState = 'y'; ewState = 'r';
            } else if (bundWave < 3.80) {
              nsState = 'r'; ewState = 'g'; pedAllowEW = bundWave < 3.20;
            } else {
              nsState = 'r'; ewState = 'y';
            }
          } else {
            // 常态固定失衡配时：70% 绿灯空放给稀疏支路，外滩主干道一边排起长龙、另一边空空如也！
            const rawCyc = (simTime * 0.34 + i * 1.45) % 4.0;
            if (rawCyc < 1.05) { nsState = 'g'; ewState = 'r'; pedAllowNS = rawCyc < 0.65; }
            else if (rawCyc < 1.30) { nsState = 'y'; ewState = 'r'; }
            else if (rawCyc < 3.75) { nsState = 'r'; ewState = 'g'; pedAllowEW = rawCyc < 3.00; }
            else { nsState = 'r'; ewState = 'y'; }
          }
          if (i === 1) {
            const waitMc = W5_METRICS[0];
            if (waitMc && waitMc.waitStEl) {
              waitMc.waitQEl.textContent = String(nsQ + ewQ);
              if (isCoord) {
                waitMc.waitStEl.textContent = '各向均衡·绿波畅行';
                waitMc.waitStEl.style.color = '#2ee6b8';
              } else {
                waitMc.waitStEl.textContent = (ewState === 'g' && ewQ <= 1) ? '固定配时·一边长龙一边空!' : '红灯失衡排队中';
                waitMc.waitStEl.style.color = (ewState === 'g' && ewQ <= 1) ? '#ff5b5b' : '#fbbf24';
              }
            }
          }
        } else if (Math.hypot(s.pos.x - 122, s.pos.z - 5) < 5) {
          // 阶段 2 重点深化：明珠环下游世纪大道×银城中路出口联动（常态长红灯导致出口受阻回堵入环岛 vs 协同感应绿波实时放空！）
          let rbCount = 0, exitQ = 0;
          for (let ci = 0; ci < cars.length; ci++) {
            if (cars[ci].waitRespawn) continue;
            const cp = cars[ci].group.position;
            if (Math.hypot(cp.x - RB.x, cp.z - RB.z) < 32) rbCount++;
            if (cp.x > 84 && cp.x < 120 && cp.z > -14 && cp.z < 16) exitQ++;
          }
          if (isCoord) {
            if (exitQ >= 1 || rbCount >= 3) {
              nsState = 'r'; ewState = 'g'; pedAllowEW = true;
            } else if (cyc < 1.2) {
              nsState = 'g'; ewState = 'r'; pedAllowNS = cyc < 0.7;
            } else if (cyc < 1.45) {
              nsState = 'y'; ewState = 'r';
            } else if (cyc < 3.75) {
              nsState = 'r'; ewState = 'g'; pedAllowEW = cyc < 3.1;
            } else {
              nsState = 'r'; ewState = 'y';
            }
          } else {
            // 常态：银城中路固定长绿，世纪大道出环岛方向 72% 红灯，真实引发东出口排长队并回堵进明珠环！
            const rawRb = (simTime * 0.34 + 0.6) % 4.0;
            if (rawRb < 2.75) { nsState = 'g'; ewState = 'r'; pedAllowNS = rawRb < 2.1; }
            else if (rawRb < 3.0) { nsState = 'y'; ewState = 'r'; }
            else if (rawRb < 3.78) { nsState = 'r'; ewState = 'g'; pedAllowEW = rawRb < 3.4; }
            else { nsState = 'r'; ewState = 'y'; }
          }
          const qMc = W5_METRICS[1];
          if (qMc && qMc.queueStEl) {
            qMc.queueNEl.textContent = String(rbCount);
            if (isCoord) {
              qMc.queueStEl.textContent = '出口放空·环岛畅通';
              qMc.queueStEl.style.color = '#2ee6b8';
            } else {
              qMc.queueStEl.textContent = (rbCount + exitQ >= 5) ? '出口受阻·环岛回堵!' : '下游红灯·排队积压';
              qMc.queueStEl.style.color = (rbCount + exitQ >= 5) ? '#ff5b5b' : '#fbbf24';
            }
          }
        } else if (Math.hypot(s.pos.x - 76, s.pos.z - 65) < 5) {
          // 明珠环南出口（陆家嘴环路×东泰路）同步配合常态滞留 / 协同放空
          if (isCoord) {
            if (cyc < 2.4) { nsState = 'g'; ewState = 'r'; pedAllowNS = cyc < 1.7; }
            else if (cyc < 2.65) { nsState = 'y'; ewState = 'r'; }
            else if (cyc < 3.75) { nsState = 'r'; ewState = 'g'; pedAllowEW = cyc < 3.2; }
            else { nsState = 'r'; ewState = 'y'; }
          } else {
            const rawSe = (simTime * 0.34 + 1.8) % 4.0;
            if (rawSe < 1.1) { nsState = 'g'; ewState = 'r'; pedAllowNS = rawSe < 0.7; }
            else if (rawSe < 1.35) { nsState = 'y'; ewState = 'r'; }
            else if (rawSe < 3.75) { nsState = 'r'; ewState = 'g'; pedAllowEW = rawSe < 3.0; }
            else { nsState = 'r'; ewState = 'y'; }
          }
        } else if (cyc < (isCoord ? 2.1 : 1.6)) {
          nsState = 'g'; ewState = 'r'; pedAllowNS = cyc < (isCoord ? 1.4 : 1.0);
        } else if (cyc < (isCoord ? 2.35 : 1.9)) {
          nsState = 'y'; ewState = 'r';
        } else if (cyc < (isCoord ? 3.75 : 3.7)) {
          nsState = 'r'; ewState = 'g'; pedAllowEW = cyc < (isCoord ? 3.1 : 3.0);
        } else {
          nsState = 'r'; ewState = 'y';
        }
        s.wasPreempted = nearAmb;
        s.nsState = nsState;
        s.ewState = ewState;
        s.pedAllowNS = pedAllowNS;
        s.pedAllowEW = pedAllowEW;
        applyLampState(s.nsLights, nsState);
        applyLampState(s.ewLights, ewState);
        // 阶段 B：同步更新停止线贴地「相位呼吸细光条」（红/绿/急救绿波高亮青脉冲！）
        const pulse = nearAmb ? (0.72 + Math.sin(simTime * 10) * 0.22) : 0.42;
        if (s.nsBarMat) {
          s.nsBarMat.color.setHex(nsState === 'g' ? (nearAmb ? 0x5eead4 : 0x2ee6b8) : (nsState === 'y' ? 0xfbbf24 : 0xff4d4f));
          s.nsBarMat.opacity = nsState === 'g' ? pulse : 0.36;
        }
        if (s.ewBarMat) {
          s.ewBarMat.color.setHex(ewState === 'g' ? (nearAmb ? 0x5eead4 : 0x2ee6b8) : (ewState === 'y' ? 0xfbbf24 : 0xff4d4f));
          s.ewBarMat.opacity = ewState === 'g' ? pulse : 0.36;
        }
      });

      // 阶段 A：更新路侧 RSU ↔ 120 急救车 / 外滩公交 48m 实时 V2I 通信细光链
      function updateV2ILink(link, targetPos, yOff) {
        if (!isCoord) { link.visible = false; return; }
        let bestG = null, bestD = 48;
        for (let gi = 0; gi < gantryBoards.length; gi++) {
          const d = gantryBoards[gi].pos.distanceTo(targetPos);
          if (d < bestD) { bestD = d; bestG = gantryBoards[gi].pos; }
        }
        if (bestG) {
          const arr = link.geometry.attributes.position.array;
          arr[0] = bestG.x; arr[1] = bestG.y; arr[2] = bestG.z;
          arr[3] = targetPos.x; arr[4] = targetPos.y + yOff; arr[5] = targetPos.z;
          link.geometry.attributes.position.needsUpdate = true;
          link.visible = true;
        } else {
          link.visible = false;
        }
      }
      updateV2ILink(v2iAmbLink, ambulance.group.position, 2.3);
      updateV2ILink(v2iBusLink, bus.group.position, 2.6);

      // 阶段 B：更新 120 急救车 → 前方路口「0.85s V2I 绿波触发微弧脉冲」
      v2iArcs.forEach(a => {
        if (a.life <= 0) { a.line.visible = false; return; }
        a.life -= dt;
        const arr = a.line.geometry.attributes.position.array;
        const midX = (a.p0.x + a.p1.x) * 0.5, midZ = (a.p0.z + a.p1.z) * 0.5;
        const midY = Math.max(a.p0.y, a.p1.y) + 9.5;
        for (let k = 0; k <= 16; k++) {
          const u = k / 16, inv = 1 - u;
          arr[k * 3]     = inv * inv * a.p0.x + 2 * inv * u * midX + u * u * a.p1.x;
          arr[k * 3 + 1] = inv * inv * a.p0.y + 2 * inv * u * midY + u * u * a.p1.y;
          arr[k * 3 + 2] = inv * inv * a.p0.z + 2 * inv * u * midZ + u * u * a.p1.z;
        }
        a.line.geometry.attributes.position.needsUpdate = true;
        a.mat.opacity = Math.max(0, (a.life / 0.85) * 0.88);
      });

      // 阶段 C（方案 B）：跨江大桥坡顶抛锚车双闪爆闪 + 协同 30m 动态借道引导光带 + 常态追尾红圈预警与胶囊同步
      hazardGroup.visible = Math.floor(simTime * 3.5) % 2 === 0;
      cfGuideMat.opacity = isCoord ? (0.48 + Math.sin(simTime * 6.5) * 0.24) : 0.0;
      cfStats.cooldown = Math.max(0, cfStats.cooldown - dt);
      cfStats.warnFlash = Math.max(0, cfStats.warnFlash - dt);
      if (!isCoord && cfStats.warnFlash > 0) {
        const wPulse = 1 + (1 - cfStats.warnFlash / 1.45) * 0.38;
        cfWarnRing.scale.set(wPulse, wPulse, 1);
        cfWarnMat.opacity = Math.min(0.85, (cfStats.warnFlash / 1.45) * 0.88);
      } else {
        cfWarnMat.opacity = 0;
      }
      const cfMc = W5_METRICS[4];
      if (cfMc && cfMc.cfStEl) {
        if (isCoord) {
          cfMc.cfStEl.textContent = 'V2X预警·提前绕行';
          cfMc.cfStEl.style.color = '#2ee6b8';
          cfMc.cfLblEl.innerHTML = `绕行 <strong class="cf-n" style="color:#2ee6b8;">${cfStats.yields}</strong> 辆`;
        } else {
          cfMc.cfStEl.textContent = cfStats.warnFlash > 0 ? '坡顶急刹·追尾险情!' : '坡顶盲区·追尾风险';
          cfMc.cfStEl.style.color = cfStats.warnFlash > 0 ? '#ff5b5b' : '#fbbf24';
          cfMc.cfLblEl.innerHTML = `险情 <strong class="cf-n" style="color:#fca5a5;">${cfStats.conflicts}</strong> 次`;
        }
      }
      smartCrossStrips.forEach(sc => {
        if (!isCoord) { sc.mat.opacity = 0; return; }
        let pedOn = false;
        for (let pi = 0; pi < peds.length; pi++) {
          const pp = peds[pi].mesh.position;
          if (Math.hypot(pp.x - sc.x, pp.z - sc.z) < 9.5) { pedOn = true; break; }
        }
        const tgtOp = pedOn ? (0.55 + Math.sin(simTime * 7) * 0.22) : 0.08;
        sc.mat.opacity += (tgtOp - sc.mat.opacity) * Math.min(1, dt * 6);
      });

      // 阶段 D：更新 120 避开红灯次数 + 顶部四层闭环时序激活条（2.4s 依次点亮）
      if (ambMc && ambMc.ambSavEl) ambMc.ambSavEl.textContent = String(ambStats.savedReds || 0);
      if (isCoord) {
        const elapsed = simTime - coordActivatedAt;
        loopSteps.forEach((st, k) => {
          const active = elapsed >= k * 0.55;
          st.style.opacity = active ? '1' : '0.35';
          st.style.color = active ? '#2ee6b8' : '#94a3b8';
          st.style.background = active ? 'rgba(46,230,184,0.16)' : 'transparent';
        });
      }

      // 实时跟随镜头（急救车 / 公交车）
      const focus = getActiveFocus ? getActiveFocus() : 'overview';
      if (focus === 'ambulance') {
        camTarget.tx = ambulance.group.position.x; camTarget.ty = ambulance.group.position.y + 3; camTarget.tz = ambulance.group.position.z;
      } else if (focus === 'bus') {
        camTarget.tx = bus.group.position.x; camTarget.ty = 3.5; camTarget.tz = bus.group.position.z;
      }

      const inSandbox = getStage && getStage() === 'sandbox' && endPhase === 'idle';
      nodeListPanel.style.display = inSandbox ? 'block' : 'none';
      loopBar.style.display = (inSandbox && isCoord) ? 'flex' : 'none';
      if (!inSandbox) detailPanel.style.display = 'none';
      if (inSandbox) {
        let stoppedCars = 0;
        for (let ci = 0; ci < cars.length; ci++) if (cars[ci].curRate < 0.005) stoppedCars++;
        labelEls.forEach(item => projEl(item.pos, item.el));
        W5_METRICS.forEach(mc => {
          let target = isCoord ? mc.coord : mc.normal;
          if (mc.key === 'wait')  target += (stoppedCars - (isCoord ? 8 : 22)) * 0.25;
          if (mc.key === 'queue') target += (stoppedCars - (isCoord ? 8 : 22)) * 0.65;
          metricVals[mc.key] += (target - metricVals[mc.key]) * Math.min(1, dt * 3.5);
          const jitter = Math.sin(simTime * 1.4 + mc.normal) * (mc.dec ? 0.06 : 0.25);
          const v = Math.max(0, metricVals[mc.key] + jitter);
          mc.vEl.textContent = mc.dec ? v.toFixed(mc.dec) : Math.round(v);
          projEl(mc.getPos(), mc.el);
        });
      }
    },
    setMode,
    setFocus,
    handleSandboxClick,
    getSimTime: () => simTime
  };
};
