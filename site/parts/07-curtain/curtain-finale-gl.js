(function () {
  'use strict';

  /* =========================================================================
     P18 谢幕尾声 WebGL 永动云海引擎
     - 按 object-fit: cover 逐像素无缝接管 curtain-flight.mp4 尾声帧
     - 天际线以下：透视深度衰减的双相流场平流（Dual-Phase UV Flow Advection）
       + 真实 Ray-Plane 3D 透视巡航流动云纱
     - 天际线以上：高空轻风卷云慢漂 + 右侧日出丁达尔晨曦光束呼吸
     - 全画幅：无人机温柔悬停微动 + 深度分层鼠标微视差
     ========================================================================= */

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;

    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform vec2 uResolution;
    uniform vec2 uTexSize;
    uniform float uTime;
    uniform float uActivity;
    uniform vec2 uPointer;

    /* ---------- 轻量平滑 Value Noise & FBM ---------- */
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2d(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += amp * noise2d(p);
        p = rot * p * 2.03 + vec2(17.1, 31.7);
        amp *= 0.5;
      }
      return v;
    }

    /* ---------- 严格匹配 CSS object-fit: cover 的纹理坐标映射 ---------- */
    vec2 coverUv(vec2 uv, vec2 screenSize, vec2 texSize) {
      float sAspect = screenSize.x / max(screenSize.y, 1.0);
      float tAspect = texSize.x / max(texSize.y, 1.0);
      vec2 sc = vec2(1.0);
      if (sAspect > tAspect) {
        sc.y = tAspect / sAspect;
      } else {
        sc.x = sAspect / tAspect;
      }
      return (uv - 0.5) * sc + 0.5;
    }

    void main() {
      // uActivity = 热身期即渐起的氛围光束系数 (0..1)；uTime = 锁帧后经过的纯 GPU 60fps 滑翔秒数 (热身期为 0)
      float act = clamp(uActivity, 0.0, 1.0);
      float coastT = max(0.0, uTime);
      // 闭式指数衰减积分相位：锁帧瞬间 (coastT=0) 精确归零（与原视频逐像素 100% 重合），
      // 紧接着以 2.75x 瞬时云海前涌速率无缝接棒原视频飞行速度，并在 2.5s 内以 60fps 无级指数缓降至 1.0x 永动巡航
      float flowTime = coastT + 2.62 * (1.0 - exp(-coastT / 1.50));
      float flowAct = smoothstep(0.0, 0.08, coastT);

      // 1. 光学前飞惯性减速推进 + 航拍悬停呼吸 + 鼠标分层视差
      //    锁帧后平滑向前继续推进 4.6% 缓冲原视频前飞惯性，彻底消除停止顿挫，随后温柔过渡到微幅云端悬停
      float coastZoom = 0.046 * (1.0 - exp(-coastT / 1.35));
      float idleAct = smoothstep(1.2, 3.6, coastT);
      float hoverZoom = 1.0 + coastZoom + idleAct * (0.008 * sin(coastT * 0.24));
      vec2 hoverDrift = idleAct * vec2(
        sin(coastT * 0.21) * 0.0052 + cos(coastT * 0.13) * 0.0022,
        cos(coastT * 0.18) * 0.0036
      );

      vec2 baseUv = coverUv(vUv, uResolution, uTexSize);

      // 新视频云海天际线位于画面约 41.8% 处（上 42% 晴空正中旭日，下 58% 壮阔金色云海）
      const float HORIZON_Y = 0.418;
      float cloudDepth = smoothstep(HORIZON_Y - 0.02, 0.98, baseUv.y);
      float parallaxDepth = mix(0.35, 1.18, cloudDepth);
      vec2 camShift = hoverDrift + uPointer * idleAct * vec2(0.011, 0.007) * parallaxDepth;

      // 围绕旭日天际中心 (0.50, 0.418) 做光学前飞缩放，让天际线在减速推进时稳如泰山、下方云海自然迎面扩张
      vec2 zoomPivot = vec2(0.50, HORIZON_Y);
      vec2 uv = (baseUv - zoomPivot) / hoverZoom + zoomPivot + camShift;
      uv = clamp(uv, 0.001, 0.999);

      // 2. 实拍云海双相透视流场平流（Dual-Phase Flow Advection）
      //    地平线处平滑归零保平直，下方 58% 辽阔金色云海在锁帧后以 60fps 无级减速并持续向前舒展翻涌
      float seaMask = smoothstep(HORIZON_Y - 0.008, HORIZON_Y + 0.095, uv.y);
      float nearFactor = pow(smoothstep(HORIZON_Y, 1.0, uv.y), 1.38);

      vec2 swirlField = vec2(
        noise2d(uv * vec2(4.8, 6.4) + vec2(flowTime * 0.035, -flowTime * 0.065)) - 0.5,
        noise2d(uv * vec2(4.8, 6.4) + vec2(11.3, 27.9) - vec2(0.0, flowTime * 0.085)) - 0.5
      );

      vec2 perspFlow = vec2((uv.x - 0.50) * 0.46, 0.96);
      vec2 seaFlow = (perspFlow + swirlField * 0.30) * (0.058 * nearFactor + 0.007 * seaMask) * flowAct;

      vec2 totalFlow = seaFlow;

      float flowCycle = flowTime * 0.155;
      float ph0 = fract(flowCycle);
      float ph1 = fract(flowCycle + 0.5);
      float blendW = abs(2.0 * ph0 - 1.0);
      blendW = blendW * blendW * (3.0 - 2.0 * blendW);

      vec2 uv0 = clamp(uv - totalFlow * (ph0 - 0.5), 0.001, 0.999);
      vec2 uv1 = clamp(uv - totalFlow * (ph1 - 0.5), 0.001, 0.999);

      vec3 col0 = texture2D(uTex, uv0).rgb;
      vec3 col1 = texture2D(uTex, uv1).rgb;
      vec3 color = mix(col0, col1, blendW);

      // 3. 真实 3D 透视平面流动云纱（Ray-Plane 无限巡航金色云浪与高空轻雾，同步受 flowTime 60fps 惯性缓降）
      if (uv.y > HORIZON_Y - 0.03 && act > 0.001) {
        float perspY = max(0.035, uv.y - (HORIZON_Y - 0.025));
        vec2 planeUv = vec2((uv.x - 0.50) / (perspY * 1.55), 1.0 / (perspY * 1.65));

        vec2 farP = planeUv * vec2(0.75, 0.54) + vec2(0.0, flowTime * 0.38);
        float cFar = fbm(farP);
        vec2 toSunPlane = normalize(vec2(0.50 - uv.x, -0.35));
        float cFarLit = fbm(farP + toSunPlane * 0.16);
        float ridgeFar = clamp((cFar - cFarLit) * 2.2 + 0.56, 0.0, 1.0);

        vec2 nearP = planeUv * vec2(0.42, 0.34) + vec2(flowTime * 0.03, flowTime * 0.62) + vec2(6.4, 2.1);
        float cNear = fbm(nearP);

        float farWisp = smoothstep(0.46, 0.82, cFar) * smoothstep(HORIZON_Y + 0.01, HORIZON_Y + 0.22, uv.y);
        float nearWisp = smoothstep(0.54, 0.86, cNear) * smoothstep(HORIZON_Y + 0.18, 0.98, uv.y);

        float sunCenter = exp(-pow((uv.x - 0.50) * 2.3, 2.0));
        vec3 cloudShadow = mix(vec3(0.78, 0.76, 0.76), vec3(0.92, 0.85, 0.75), sunCenter);
        vec3 cloudWarm = mix(vec3(0.96, 0.92, 0.87), vec3(1.00, 0.95, 0.81), sunCenter);
        vec3 farCol = mix(cloudShadow, cloudWarm, ridgeFar);
        vec3 nearCol = mix(vec3(0.94, 0.90, 0.85), vec3(1.00, 0.94, 0.80), sunCenter * 0.9);

        float wispWeight = act * smoothstep(0.0, 0.45, coastT);
        color = mix(color, farCol, farWisp * 0.23 * wispWeight);
        color = mix(color, nearCol, nearWisp * 0.21 * wispWeight);
      }

      // 4. 高空极淡巡航卷云丝（仅作用于正中旭日外侧晴空，保持澄澈通透）
      if (uv.y < HORIZON_Y + 0.03 && act > 0.001) {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 skyP = vec2((uv.x - 0.50) * aspect, uv.y) * vec2(1.4, 3.8);
        skyP += vec2(coastT * 0.025, -coastT * 0.004);
        float cirrus = fbm(skyP + vec2(fbm(skyP * 0.7) * 0.65, 0.0));
        float cirrusMask = smoothstep(0.58, 0.88, cirrus)
          * smoothstep(HORIZON_Y, HORIZON_Y - 0.18, uv.y)
          * smoothstep(0.0, 0.10, uv.y);
        vec3 cirrusCol = mix(vec3(0.92, 0.94, 0.95), vec3(1.00, 0.95, 0.84), exp(-pow((uv.x - 0.50) * 2.5, 2.0)));
        color = mix(color, cirrusCol, cirrusMask * 0.10 * act);
      }

      // 5. 正中朝阳丁达尔体积光束（精准对准新视频正中旭日 (0.50, 0.285)，单位圆无缝采样）
      vec2 sunPos = vec2(0.50, 0.285) + uPointer * idleAct * vec2(-0.016, -0.010);
      vec2 toSun = vUv - sunPos;
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 toSunIso = vec2(toSun.x * aspect, toSun.y);
      float sunDist = length(toSunIso);
      vec2 sunDir = toSunIso / max(sunDist, 0.0001);

      // 使用单位圆连续 2D 坐标生成向四周与云海放射的柔和晨曦光柱（零接缝）
      float rayWave1 = noise2d(sunDir * 4.6 + vec2(uTime * 0.07, -uTime * 0.05));
      float rayWave2 = noise2d(sunDir * 9.2 + vec2(-uTime * 0.05, uTime * 0.08) + vec2(5.3, 1.9));
      float rays = smoothstep(0.40, 0.88, rayWave1 * 0.62 + rayWave2 * 0.38);
      float rayFalloff = exp(-sunDist * 2.15) * smoothstep(1.35, 0.06, sunDist);
      float breathe = 0.80 + 0.20 * sin(uTime * 0.44);
      vec3 sunCol = vec3(1.0, 0.94, 0.78);
      color += sunCol * rays * rayFalloff * 0.115 * breathe * act;

      // 正中旭日柔和呼吸辉光
      float sunHalo = exp(-sunDist * 3.4) * (0.07 + 0.025 * sin(uTime * 0.38 + 0.8)) * act;
      color += vec3(1.0, 0.95, 0.82) * sunHalo;

      // 中央金色云海光路微暖脉动（Sun Path Silver Lining）
      float luma = dot(color, vec3(0.299, 0.587, 0.114));
      float sunPath = exp(-pow((uv.x - 0.50) * 2.6, 2.0));
      float silver = smoothstep(0.68, 0.94, luma) * seaMask * (0.35 + 0.65 * sunPath);
      float shimmer = 0.5 + 0.5 * sin(uTime * 0.55 - uv.y * 6.5 + abs(uv.x - 0.50) * 5.0);
      color += vec3(1.0, 0.93, 0.74) * silver * shimmer * 0.048 * act;

      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  window.createFinaleCloudStage = function createFinaleCloudStage(canvas) {
    if (!canvas) return null;
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    });
    if (!gl) return null;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1,
    ]), gl.STATIC_DRAW);

    const locPos = gl.getAttribLocation(prog, 'aPos');
    const locTex = gl.getUniformLocation(prog, 'uTex');
    const locRes = gl.getUniformLocation(prog, 'uResolution');
    const locTexSize = gl.getUniformLocation(prog, 'uTexSize');
    const locTime = gl.getUniformLocation(prog, 'uTime');
    const locAct = gl.getUniformLocation(prog, 'uActivity');
    const locPointer = gl.getUniformLocation(prog, 'uPointer');

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let texW = 1920;
    let texH = 1080;
    let hasTexture = false;
    let width = 1;
    let height = 1;

    function resize(cssW, cssH, dpr) {
      const scale = Math.min(dpr || 1, 1.5);
      const nw = Math.max(1, Math.round(cssW * scale));
      const nh = Math.max(1, Math.round(cssH * scale));
      if (nw !== width || nh !== height) {
        width = nw;
        height = nh;
        canvas.width = width;
        canvas.height = height;
      }
    }

    function captureSource(sourceEl) {
      if (!sourceEl) return false;
      const sw = sourceEl.videoWidth || sourceEl.naturalWidth || 0;
      const sh = sourceEl.videoHeight || sourceEl.naturalHeight || 0;
      if (!sw || !sh) return false;
      texW = sw;
      texH = sh;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceEl);
        hasTexture = true;
        return true;
      } catch {
        return false;
      }
    }

    function render(timeSec, activity, pointerX, pointerY) {
      if (!hasTexture) return;
      gl.viewport(0, 0, width, height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(locTex, 0);
      gl.uniform2f(locRes, width, height);
      gl.uniform2f(locTexSize, texW, texH);
      gl.uniform1f(locTime, timeSec);
      gl.uniform1f(locAct, activity);
      gl.uniform2f(locPointer, pointerX, pointerY);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    function reset() {
      hasTexture = false;
    }

    return { resize, captureSource, render, reset, isReady: () => hasTexture };
  };
})();
