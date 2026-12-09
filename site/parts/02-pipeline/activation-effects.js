(function () {
  'use strict';

  const cyan = '#7edcec';
  const cyanFill = '#43bae0';
  const green = '#95edb3';
  const white = '#e7fbff';
  const amber = '#ffd166';
  const sensorIds = ['camFront', 'lidar', 'camSurround', 'radar'];
  const screenCenters = [[.56, .905, 0], [.66, .945, .335], [.92, 1.01, .32]];
  const wheelIds = ['wheel0', 'wheel1', 'wheel2', 'wheel3'];
  const front = [[2.32, .65, -.69], [2.32, .65, .69]];
  const rear = [[-2.31, .76, -.7], [-2.31, .76, .7]];
  const roof = [-.53, 1.83, .10];
  const baseFan = [[2.08, .06, -.3], [4.28, .06, -1.3], [6.25, .06, -1.9], [6.25, .06, 1.9], [4.28, .06, 1.3], [2.08, .06, .3]];
  const verifyFans = [
    [[1.06, 1.16, .16], [4.6, .08, -.45], [5.15, .08, .65], [3.95, .08, 1.24]],
    [[.02, 1.47, .1], [1.72, .10, -1.48], [2.94, .10, -.72], [2.94, .10, 1.10], [1.48, .10, 1.70]],
    [[.70, 1.06, .96], [1.16, .06, 2.28], [-.28, .06, 2.72]],
    [[2.40, .47, .10], [5.03, .06, -1.44], [5.34, .06, 1.36]],
  ];
  const titles = [
    ['操作系统启动', '仪表、中控和抬头显示依次点亮'],
    ['感知数据汇合', '前视摄像头 · 激光雷达 · 环视摄像头 · 毫米波雷达'],
    ['辅助驾驶上线', '识别车道和目标，贯通整车数据链路'],
    ['OTA 同步', '检查可升级状态并完成同步确认'],
    ['整车检测', '复核车身间隙、前后灯组和四轮定位'],
    ['感知与软件复核', '校验传感器视野与软件状态'],
  ];
  const clamp = value => Math.max(0, Math.min(1, value));
  const ramp = (value, start, end) => {
    const t = clamp((value-start)/(end-start));
    return t*t*(3-2*t);
  };
  const pulse = (value, start, peak, end) => ramp(value,start,peak)*(1-ramp(value,peak,end));

  window.createActivationEffects = function (vehicleCanvas, vehicle, Vector3) {
    const projection = vehicleCanvas.closest('.projection');
    const canvas = document.createElement('canvas');
    canvas.className = 'activation-field';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.hidden = true;
    const ctx = canvas.getContext('2d');
    const card = document.createElement('aside');
    card.className = 'activation-readout';
    card.hidden = true;
    card.innerHTML = '<div class="activation-meta"><span class="activation-count"></span><span class="activation-state"></span></div><strong></strong><p></p><div class="activation-steps" aria-hidden="true"></div>';
    const count = card.querySelector('.activation-count');
    const status = card.querySelector('.activation-state');
    const title = card.querySelector('strong');
    const detail = card.querySelector('p');
    const segments = titles.map(() => document.createElement('i'));
    card.querySelector('.activation-steps').append(...segments);
    projection.append(canvas, card);

    const halo = document.createElement('canvas');
    halo.width = halo.height = 96;
    const glow = halo.getContext('2d');
    const fade = glow.createRadialGradient(48,48,1,48,48,48);
    fade.addColorStop(0,'#d6faff');
    fade.addColorStop(.29,'#7edcecab');
    fade.addColorStop(1,'#7edcec00');
    glow.fillStyle = fade;
    glow.fillRect(0,0,96,96);

    const vector = new Vector3();
    let width = 0;
    let height = 0;
    let ratio = 1;
    let currentCamera;
    let currentRow = -1;
    let completed = false;

    function project(point) {
      vector.set(...point).applyMatrix4(vehicle.root.matrixWorld).project(currentCamera);
      return [(vector.x+1)*width/2,(1-vector.y)*height/2];
    }

    function pointOn(a,b,t) {
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    }

    function stroke(points, color, opacity, size = 2, fill = null) {
      if (opacity <= .002) return;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.stroke();
    }

    function haloAt([x,y], radius, opacity) {
      if (opacity <= .002) return;
      ctx.globalAlpha = opacity;
      ctx.drawImage(halo,x-radius,y-radius,radius*2,radius*2);
    }

    function ring([x,y], rx, ry, color, opacity, progress = 1, size = 2.6) {
      if (opacity <= .002 || progress <= 0) return;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.ellipse(x,y,rx,ry,0,-Math.PI/2,-Math.PI/2+2*Math.PI*progress);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.stroke();
    }

    function dot([x,y], radius, color, opacity) {
      if (opacity <= .002) return;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(x,y,radius,0,2*Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function flow(source, destination, p, opacity, lift = 28, color = cyan) {
      const center = pointOn(source,destination,.5);
      center[1] -= lift;
      const at = t => pointOn(pointOn(source,center,t),pointOn(center,destination,t),t);
      const points = Array.from({length:9},(_,i)=>at(i/8));
      stroke(points,color,opacity*.32,2);
      const head = clamp(p);
      stroke(Array.from({length:6},(_,i)=>at(Math.max(0,head-.28+.056*i))),color,opacity,3.6);
      if (head > .02 && head < .99) {
        const arrival = at(head);
        haloAt(arrival,22,opacity*.7);
        dot(arrival,3,white,opacity);
      }
    }

    function cabin(p, alpha) {
      const center = project([.55,1.02,.05]);
      haloAt(center,94,alpha*(.24+.40*pulse(p,.1,.56,.96)));
      screenCenters.forEach(([x,y,z],i)=>{
        const light = ramp(p,.1+i*.15,.30+i*.15)*alpha;
        const h = i===0?.13:.085;
        const w = i===0?.185:.12;
        const corners = [[x,y-h,z-w],[x,y+h,z-w],[x,y+h,z+w],[x,y-h,z+w]].map(project);
        haloAt(project([x,y,z]),43,light*.72);
        stroke(corners,cyan,light*.23,5,cyanFill);
        stroke([...corners,corners[0]],white,light,2.6);
        const sweep = 1-ramp(p,.26+i*.14,.65+i*.09);
        stroke([pointOn(corners[0],corners[1],sweep),pointOn(corners[3],corners[2],sweep)],white,light*.96,4.2);
      });
    }

    function merge(p, alpha) {
      const destination = project(vehicle.parts.get('soc').anchor);
      sensorIds.forEach((id,i)=>{
        const from = project(vehicle.parts.get(id).anchor);
        const travel = ramp(p,.06+i*.055,.70+i*.045);
        const signal = ramp(p,.025+i*.045,.22+i*.045)*alpha;
        ring(from,12+19*travel,12+19*travel,cyan,signal*(1-.6*travel));
        dot(from,4,white,signal);
        flow(from,destination,travel,signal,30+i*9);
      });
      const merged = ramp(p,.48,.86);
      haloAt(destination,74,alpha*merged*.9);
      ring(destination,17+12*merged,17+12*merged,white,alpha*merged,1,3.2);
      dot(destination,6,white,alpha*merged);
    }

    function assist(p, alpha) {
      const spread = ramp(p,.025,.37);
      const road = baseFan.map(point=>project([2+(point[0]-2)*spread,point[1],point[2]*spread]));
      stroke(road,cyanFill,alpha*spread*.19,3,cyanFill);
      stroke(road,cyan,alpha*spread*.47,2.7);
      [-1,1].forEach(side=>{
        for(let i=0;i<3;i++){
          const x = 2.65+i*1.04;
          stroke([[x,.075,side*.67],[x+.49,.075,side*.67]].map(project),white,alpha*ramp(p,.20+i*.085,.38+i*.085),3);
        }
        const a = project([-2.04,.83,side*.82]);
        const b = project([2.3,.80,side*.76]);
        flow(a,b,ramp(p,.27,.87),alpha*.75,18);
      });
      const target = [[4.55,.07,-.38],[4.98,.07,-.38],[4.98,.07,.38],[4.55,.07,.38]].map(project);
      stroke(target,cyan,alpha*ramp(p,.49,.71)*.92,3.4,'#216687');
    }

    function sync(p, alpha) {
      const center = project(roof);
      const u = ramp(p,.07,.84);
      const color = p>=.84?green:cyan;
      haloAt(center,70,alpha*.48);
      ring(center,37,31,cyan,alpha*.24,1,5);
      ring(center,37,31,color,alpha,u,5);
      ring(center,42+16*u,35+14*u,color,alpha*pulse(p,.12,.45,.97)*.55,1,2.2);
      if (p>=.84) {
        const [x,y] = center;
        stroke([[x-10,y],[x-3,y+8],[x+12,y-9]],green,alpha,4);
      }
    }

    function inspection(p, alpha) {
      const sweep = -2.45+4.9*ramp(p,0,.74);
      const scan = [[sweep,.32,-1.06],[sweep,1.50,-1],[sweep,1.50,1],[sweep,.32,1]].map(project);
      stroke(scan,white,alpha*.17,3,cyanFill);
      stroke(scan,white,alpha*(1-ramp(p,.78,1))*.86,3.4);
      [...front,...rear].forEach((point,i)=>{
        const light = alpha*ramp(p,.11+i*.10,.23+i*.10);
        const lens = project(point);
        haloAt(lens,43,light*.73);
        dot(lens,4.6,i<2?white:'#ff9a82',light);
      });
      wheelIds.forEach((id,i)=>{
        const [x,,z] = vehicle.parts.get(id).anchor;
        const base = project([x,.09,z]);
        const center = project(vehicle.parts.get(id).anchor);
        const phase = ramp(p,.33+i*.11,.46+i*.11);
        ring(base,22,9,amber,alpha*.53);
        ring(base,22,9,green,alpha*phase,1,3.2);
        stroke([base,center],green,alpha*phase*.75,2.4);
        dot(center,4.2,green,alpha*phase);
      });
    }

    function verify(p, alpha) {
      const sweep = pulse(p,.025,.33,.83);
      verifyFans.forEach((fan,i)=>{
        const origin = fan[0];
        const spread = ramp(p,.02+i*.037,.26+i*.027)*(1-ramp(p,.55,.84));
        const points = fan.map(point=>project(point.map((v,axis)=>origin[axis]+(v-origin[axis])*spread)));
        stroke(points,cyan,alpha*sweep*.19,2,cyanFill);
        stroke(points,cyan,alpha*sweep*.68,2.5);
        const node = project(vehicle.parts.get(sensorIds[i]).anchor);
        const confirmed = ramp(p,.43+i*.09,.58+i*.09);
        ring(node,14,14,green,alpha*confirmed,1,3);
        dot(node,4.6,green,alpha*confirmed);
      });
      const expansion = ramp(p,.67,1);
      const outline = [[-2.49,.10,-1.02],[-2.49,.10,1.02],[2.48,.10,1.02],[2.48,.10,-1.02]].map(point=>project([point[0]*(1+.09*expansion),point[1],point[2]*(1+.25*expansion)]));
      stroke([...outline,outline[0]],green,alpha*pulse(p,.63,.86,1),4);
    }

    const effects = [cabin,merge,assist,sync,inspection,verify];

    return (camera, point, value) => {
      if (!point || value > .813) {
        if (!canvas.hidden) {
          canvas.hidden = card.hidden = true;
          delete projection.dataset.activationStep;
        }
        return;
      }
      const row = point.row;
      const phase = clamp(point.legacy*6-row);
      const done = phase>=.81;
      const alpha = (1-ramp(value,.77,.813))*(.38+.62*ramp(phase,0,.14));
      if (canvas.hidden || currentRow !== row || completed !== done) {
        canvas.hidden = card.hidden = false;
        currentRow = row;
        completed = done;
        projection.dataset.activationStep = String(row+1);
        card.dataset.confirmed = String(done);
        count.textContent = `0${row+1} / 06`;
        status.textContent = done ? (row<4?'已激活':'已确认') : (row<4?'激活中':'检测中');
        [title.textContent, detail.textContent] = titles[row];
        segments.forEach((segment,i)=>segment.dataset.state=i<row||(i===row&&done)?'done':i===row?'now':'pending');
      }
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const r = Math.min(devicePixelRatio||1,1.25,Math.sqrt(2400000/(w*h)));
      if (width!==w || height!==h || ratio!==r) {
        width=w; height=h; ratio=r;
        canvas.width=Math.round(w*r);
        canvas.height=Math.round(h*r);
      }
      card.style.opacity=String(1-ramp(value,.77,.813));
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,width,height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(width*.386,0,width*.614,height);
      ctx.clip();
      ctx.lineJoin=ctx.lineCap='round';
      currentCamera=camera;
      effects[row](phase,alpha);
      ctx.restore();
    };
  };
})();
