// 背景：纸色 + 珊瑚色的双色烟雾。指针搅动一张低分辨率速度场（乒乓帧缓冲），烟雾顺着划过的方向被带走，再慢慢散开。
// 开始页全强度、全帧率；对局中强度 0.32、低分辨率、低帧率。无 WebGL / 丢上下文时退回 style.css 里的静态渐变。
// smokeBg(canvas, still)：still = prefers-reduced-motion，只画一帧静态烟雾。
function smokeBg(cv, still) {
  if (!cv) return;
  const gl = cv.getContext('webgl', {alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'});
  if (!gl) return;

  const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 u;uniform sampler2D v;' +
    // 速度场每个分量用两个 8 位通道存成 16 位；解码是线性的，所以双线性采样仍然正确。
    'vec2 dec(vec4 c){return (c.xz*65280.+c.yw*255.-32768.)/32767.;}';
  const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  // 速度场一步：自平流 + 扩散 + 衰减，再把指针这一帧划过的线段（胶囊形）按指针速度抹进去。
  const SIM = HEAD + 'uniform vec2 px,a,b,f,d;uniform vec4 c;' + // d = 自平流步长；c = 宽高比, 衰减, 扩散, 注入量
    'void main(){vec2 s=u-dec(texture2D(v,u))*d;' +
    'vec2 w=dec(texture2D(v,s));' +
    'vec2 n=dec(texture2D(v,s+vec2(px.x,0.)))+dec(texture2D(v,s-vec2(px.x,0.)))+dec(texture2D(v,s+vec2(0.,px.y)))+dec(texture2D(v,s-vec2(0.,px.y)));' +
    'w=mix(w,n*.25,c.z)*c.y;w-=sign(w)*min(abs(w),vec2(1.5/32767.));' + // 减一个最小量，保证量化后能回到精确的零
    'vec2 q=vec2(c.x,1.),pa=(u-a)*q,ba=(b-a)*q;float l=length(pa-ba*clamp(dot(pa,ba)/(dot(ba,ba)+1e-6),0.,1.));' +
    'w=mix(w,f,c.w*exp(-l*l*RAD));' +
    'vec2 e=clamp(w,-1.,1.)*32767.+32768.,hi=floor(e/256.);gl_FragColor=vec4(hi.x,e.x-hi.x*256.,hi.y,e.y-hi.y*256.)/255.;}';
  // 显示：两层 fbm 域扭曲。o 是两组沿圆周缓慢漂移的偏移（有界，长时间运行也不丢精度、不跳变）；q.x = 强度，q.y = 倍频数。
  const FS = HEAD + 'uniform vec2 r,q;uniform vec4 o;' +
    // 值噪声：格点先折成一个精确的整数序号，四个角的哈希用一次 vec4 sin 算完（相邻格子共用的角必须算出同一个值）；倍频之间旋转，藏住格子方向。循环全部展开（不让驱动去跑带 break 的动态循环）。
    'const mat2 M=mat2(1.6,1.2,-1.2,1.6);const vec2 S=vec2(1.7,9.2);' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin((i.x+i.y*157.+vec4(0.,1.,157.,158.))*12.9898)*43758.5453);vec2 a=mix(h.xz,h.yw,f.x);return mix(a.x,a.y,f.y);}' +
    'float f2(vec2 p){return (n(p)+.5*n(M*p+S))/1.5;}' +
    'float f3(vec2 p){vec2 b=M*p+S;return (n(p)+.5*n(b)+.25*n(M*b+S))/1.75;}' +
    'float fq(vec2 p){vec2 b=M*p+S;float s=n(p)+.5*n(b),a=1.5;if(q.y>2.5){b=M*b+S;s+=.25*n(b);a=1.75;}if(q.y>3.5){s+=.125*n(M*b+S);a=1.875;}return s/a;}' +
    'void main(){vec2 w=dec(texture2D(v,u)),p=u*vec2(r.x/r.y,1.)*2.2-w*.8;float d=length(w);' +
    'vec2 g=vec2(f2(p+o.xy),f2(p+vec2(5.2,1.3)-o.xy));' +
    'g=vec2(f3(p+2.6*g+S+o.zw),f3(p+2.6*g+vec2(8.3,2.8)-o.zw));' +
    'float f=fq(p+2.8*g);' +
    'vec3 c=mix(vec3(.918,.894,.886),vec3(.90,.47,.33),smoothstep(.5-d*.3,.92-d*.12,f)*.85*q.x);' +
    'c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;' + // 抖动，去色带
    'gl_FragColor=vec4(c,1.);}';

  let sim, draw, tex, fbo, cur = 0, sw = 1, sh = 1, uni = {};
  function program(fs) {
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); gl.attachShader(pr, o); }
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
  }
  function calm() { // 速度场清零（编码后的 0）
    gl.clearColor(128 / 255, 0, 128 / 255, 0);
    for (const f of fbo) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clear(gl.COLOR_BUFFER_BIT); }
    stirring = false;
  }
  function build() {
    sim = program(SIM.replace('RAD', '70.')); draw = program(FS);
    if (!sim || !draw) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const [k, pr, names] of [['s', sim, ['px', 'a', 'b', 'f', 'd', 'c']], ['d', draw, ['r', 'q', 'o']]]) for (const n of names) uni[k + n] = gl.getUniformLocation(pr, n);
    sw = 96; sh = 54; tex = []; fbo = []; // 速度场固定 96×54：够平滑，一步只有五千来个像素
    for (let i = 0; i < 2; i++) {
      tex[i] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      fbo[i] = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[i], 0);
    }
    calm(); sized = false;
    return true;
  }

  // ---- 状态 ----
  const coarse = matchMedia('(hover: none)').matches;
  let vw = innerWidth, vh = innerHeight, sized = false, lost = false, raf = 0, timer = 0;
  let home = true, k = -1, time = Math.random() * 600, drawn = 0, lastRaf = 0;
  let tx = .5, ty = .5, sx = .5, sy = .5, evtAt = -1e9, snap = true, stirring = false; // 指针：目标位置、平滑后的位置（都以视口为 0–1）
  let lvl = 0, half = false, lock = false, acc = 0, cnt = 0, bad = 0, good = 0, upAt = -1e9; // 自适应画质

  function resize() {
    // 烟雾是低频的：内部分辨率与 devicePixelRatio 无关，按 CSS 像素的 0.4×（对局中和触屏 0.33×）并限制总像素，由浏览器放大。
    const base = (home ? (coarse ? .33 : .4) : .33) * [1, .8, .64, .5][lvl];
    const s = Math.min(base, Math.sqrt((home ? 24e4 : 15e4) / (vw * vh)));
    const W = Math.max(2, vw * s | 0), H = Math.max(2, vh * s | 0);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    sized = true;
  }

  function render(now, dt) {
    const wasHome = home; home = document.body.classList.contains('home');
    if (home !== wasHome || !sized) resize();
    const goal = home ? 1 : .32;
    k = k < 0 || still ? goal : k + (goal - k) * (1 - Math.exp(-dt * 3));
    time += dt;

    // 指针：指数跟随（约 90 ms），速度取平滑后位置的位移，所以进入、离开、触摸落点都不会跳。
    let px = sx, py = sy;
    if (snap) { px = sx = tx; py = sy = ty; snap = false; } else { const e = 1 - Math.exp(-dt / .09); sx += (tx - sx) * e; sy += (ty - sy) * e; }
    if (stirring && now - evtAt > 8000) calm();
    if (stirring && dt > 0) {
      const asp = vw / vh; let fx = (sx - px) * asp / dt * .55, fy = (sy - py) / dt * .55; // 以视口高度为单位的速度
      const m = Math.hypot(fx, fy); if (m > 1) { fx /= m; fy /= m; }
      gl.useProgram(sim); gl.viewport(0, 0, sw, sh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - cur]); gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
      gl.uniform2f(uni.spx, 1 / sw, 1 / sh); gl.uniform2f(uni.sa, px, py); gl.uniform2f(uni.sb, sx, sy); gl.uniform2f(uni.sf, fx, fy); gl.uniform2f(uni.sd, dt * .3 / asp, dt * .3);
      gl.uniform4f(uni.sc, asp, Math.exp(-dt / 1.8), 1 - Math.exp(-dt * 5), Math.min(1, m * 3) * (1 - Math.exp(-dt * 14)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cur = 1 - cur;
    }
    gl.useProgram(draw); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
    gl.uniform2f(uni.dr, cv.width, cv.height);
    gl.uniform2f(uni.dq, k, Math.max(2, (home ? 4 : 3) - (lvl > 1 ? 1 : 0)));
    const t1 = time * .02, t2 = time * .03;
    gl.uniform4f(uni.do, 1.5 * Math.cos(t1), 1.5 * Math.sin(t1), Math.cos(t2 + 1), Math.sin(t2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // 自适应：按 1 秒窗口看 rAF 间隔。连续两窗低于 ~50 fps 就降一级（分辨率 ×0.8，第三级起少一个倍频），
  // 降到底还慢就稳在 30 fps；连续 12 窗满帧才试着升回去，升了又掉就不再升（避免来回抖）。
  function measure(d, now) {
    acc += d; cnt++;
    if (acc < 1000) return;
    const avg = acc / cnt; acc = cnt = 0;
    if (avg > 20) {
      good = 0;
      if (++bad < 2) return;
      bad = 0; if (now - upAt < 8000) lock = true;
      if (lvl < 3) { lvl++; sized = false; } else half = true;
    } else {
      bad = 0;
      if (avg < 17.6 && !lock && (lvl || half) && ++good >= 12) { good = 0; upAt = now; if (half) half = false; else { lvl--; sized = false; } }
    }
  }

  function frame(now) {
    raf = 0;
    if (lastRaf) { const d = now - lastRaf; if (d < 250) measure(d, now); }
    lastRaf = now;
    // 节奏：开始页最高 ~60 fps（高刷屏隔帧画；降到底后 30）；对局中指针在动时 30 fps，其余 ~18 fps。动画按真实经过时间推进，与帧率无关。
    const busy = stirring && now - evtAt < 3000 && !document.documentElement.classList.contains('fast');
    const gap = home ? (half ? 31 : 13) : busy ? 31 : 50;
    if (now - drawn >= gap) { render(now, Math.min((now - drawn) / 1000, .1)); drawn = now; }
    plan(home || busy);
  }
  function plan(eager) {
    if (raf || timer || lost || still || document.hidden) return;
    if (eager) raf = requestAnimationFrame(frame);
    else timer = setTimeout(() => { timer = 0; lastRaf = 0; raf = requestAnimationFrame(frame); }, 40);
  }
  function stop() { cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; lastRaf = 0; }
  const once = () => { if (!lost && !raf) raf = requestAnimationFrame(now => { raf = 0; render(now, 0); }); }; // 静态模式：只在需要时画一帧

  if (!build()) return;
  document.body.classList.add('gl');
  addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; sized = false; if (still) once(); }, {passive: true});
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; stop(); document.body.classList.remove('gl'); });
  cv.addEventListener('webglcontextrestored', () => { if (!build()) return; lost = false; document.body.classList.add('gl'); if (still) once(); else plan(true); });
  if (still) { new MutationObserver(once).observe(document.body, {attributes: true, attributeFilter: ['class']}); once(); return; }

  const move = e => {
    const now = performance.now();
    if (now - evtAt > 150 || (e.type === 'pointerdown' && e.pointerType !== 'mouse')) snap = true; // 隔了一会儿或新的触点：从新位置起步，不从旧位置扫过来
    tx = e.clientX / vw; ty = 1 - e.clientY / vh; evtAt = now; stirring = true;
    if (timer) { clearTimeout(timer); timer = 0; lastRaf = 0; plan(true); }
  };
  addEventListener('pointermove', move, {passive: true});
  addEventListener('pointerdown', move, {passive: true});
  document.addEventListener('visibilitychange', () => { stop(); if (!document.hidden) { drawn = performance.now(); plan(true); } });
  plan(true);
}
