// Judd Labo : the lacquer surface.
// One full-viewport WebGL plane. A small ping-pong simulation stores, per texel,
// flow velocity (rg), paint height (b) and shade position on the 101 > 104 > 107 ramp (a).
// The display pass lights that height field like wet lacquer under studio softboxes.
import * as THREE from '../vendor/three.module.min.js';

const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const NOISE = /* glsl */`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 17.0; a *= 0.5; } return s; }
`;

const SIM = /* glsl */`
precision highp float;
uniform sampler2D uState; uniform vec2 uTexel; uniform float uAspect;
uniform vec2 uA, uB, uDir, uForce;
uniform float uPaint, uShade, uRadius, uAdvect, uReset, uSeed, uLoad, uSplat;
varying vec2 vUv;
${NOISE}
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/max(dot(ba,ba),1e-7), 0.0, 1.0); return length(pa - ba*h); }
void main(){
  if(uReset > 0.5){ gl_FragColor = vec4(0.0, 0.0, 0.0, uShade); return; }
  vec4 s = texture2D(uState, vUv);
  if(uAdvect > 0.5){
    vec2 p = vUv - s.rg;
    s = texture2D(uState, p);
    vec2 av = 0.25*(texture2D(uState, p+vec2(uTexel.x,0.0)).rg + texture2D(uState, p-vec2(uTexel.x,0.0)).rg
                  + texture2D(uState, p+vec2(0.0,uTexel.y)).rg + texture2D(uState, p-vec2(0.0,uTexel.y)).rg);
    s.rg = mix(s.rg, av, 0.35) * 0.955;
  }
  if(uSplat > 0.5){
    vec2 P = vec2(vUv.x*uAspect, vUv.y), a = vec2(uA.x*uAspect, uA.y), b = vec2(uB.x*uAspect, uB.y);
    float d = sdSeg(P, a, b);
    float m = smoothstep(uRadius*1.5, 0.0, d);
    s.rg += uForce * m;
    if(uPaint > 0.5){
      float c = dot(P - b, vec2(-uDir.y, uDir.x)) / uRadius;
      float streak = noise(vec2(c*5.0 + uSeed, uSeed*3.1));
      float fine = noise(vec2(c*8.0 - uSeed, 2.7));
      float edgeR = uRadius * (0.80 + 0.22*streak);
      float paint = smoothstep(edgeR, edgeR*0.90, d);
      float dry = 1.0 - uLoad*1.7;
      paint *= smoothstep(dry, dry + 0.28, streak*0.75 + fine*0.25);
      float body = paint * (0.38 + 0.50*streak + 0.12*fine) * (0.55 + 0.45*uLoad);
      s.b = max(s.b, body);
      s.a = mix(s.a, uShade, smoothstep(0.0, 0.35, paint));
    }
  }
  s.rg = clamp(s.rg, -0.02, 0.02);
  gl_FragColor = s;
}`;

const SHOW = /* glsl */`
precision highp float;
uniform sampler2D uState; uniform vec2 uTexel; uniform float uAspect, uTime;
uniform vec2 uLight; uniform float uRough, uAniso, uBlur, uSwatch, uShadeFixed, uDim;
uniform vec2 uSwC; uniform float uSwS, uSwR;
varying vec2 vUv;
${NOISE}
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 ramp(float t){
  vec3 a = lin(vec3(0.761,0.094,0.180)), b = lin(vec3(0.494,0.102,0.157)), c = lin(vec3(0.227,0.055,0.086));
  return t < 0.5 ? mix(a, b, t*2.0) : mix(b, c, t*2.0-1.0);
}
float box(vec2 r, vec2 c, vec2 s, float soft){ vec2 d = abs(r-c)-s; return (1.0-smoothstep(-soft,soft,d.x))*(1.0-smoothstep(-soft,soft,d.y)); }
float envMap(vec2 r, float soft){
  vec2 o = (uLight-0.5)*vec2(1.1, 1.1);
  return box(r, vec2(0.30,0.40)+o, vec2(0.50,0.085), soft)
       + box(r, vec2(-0.52,-0.12)+o, vec2(0.07,0.40), soft)*0.55
       + box(r, vec2(0.16,-0.62)+o, vec2(0.26,0.035), soft)*0.4;
}
// analytic swatch for the finish study: x = height, y = coverage, z = signed distance
vec3 swatch(vec2 P){
  vec2 q = (P - uSwC) / uSwS;
  float cr = cos(uSwR), sr = sin(uSwR);
  q = vec2(cr*q.x - sr*q.y, sr*q.x + cr*q.y);
  float u = q.x*0.5 + 0.5;
  float y0 = 0.10*sin(q.x*2.1 + 0.6);
  float w = 0.46*(1.0 - 0.20*q.x);
  vec2 e = vec2(q.x, q.y - y0);
  float v = e.y / w;
  vec2 dd = abs(e) - vec2(1.0 - w, 0.0);
  float d = length(max(dd, 0.0)) - w;
  float warp = fbm(vec2(u*2.2, v*1.2) + 4.0);
  float streak = noise(vec2(v*3.1 + 3.0 + warp*0.5, 1.7 + u*0.5));
  float fine = noise(vec2(v*8.5 + warp, 9.1 + u*0.9));
  d += (warp - 0.5) * 0.09;
  float cov = smoothstep(0.003 + 0.045*uBlur, -0.004 - 0.085*uBlur, d);
  float cut = smoothstep(0.55, 1.08, u);
  float tail = smoothstep(cut*1.15 - 0.07, cut*1.15, streak*0.7 + fine*0.3 + 0.12);
  cov *= tail;
  float rim = smoothstep(0.0, -0.10, d);
  float h = cov * rim * (0.62 + 0.42*streak + 0.10*fine) * (1.2 - 0.5*u);
  h += cov * 0.3 * smoothstep(0.5, 0.0, length(vec2((u-0.1)*2.0, v*0.9)));
  return vec3(h, cov, (d + cut*0.6*(1.0-tail)) * uSwS);
}
void main(){
  vec2 P = vec2(vUv.x*uAspect, vUv.y);
  vec4 s = texture2D(uState, vUv);
  vec2 off = uTexel*1.25;
  float hl = texture2D(uState, vUv - vec2(off.x,0.0)).b, hr = texture2D(uState, vUv + vec2(off.x,0.0)).b;
  float hd = texture2D(uState, vUv - vec2(0.0,off.y)).b, hu = texture2D(uState, vUv + vec2(0.0,off.y)).b;
  vec2 grad = vec2((hr-hl)/(2.0*off.x*uAspect), (hu-hd)/(2.0*off.y)) * 0.016;
  float h = s.b, cov = 1.0, shade = s.a, sd = -1.0;

  if(uSwatch > 0.5){
    vec3 w0 = swatch(P); float ep = 0.0035;
    vec3 wx = swatch(P + vec2(ep,0.0)), wy = swatch(P + vec2(0.0,ep));
    grad = vec2(wx.x - w0.x, wy.x - w0.x) / ep * 0.06;
    grad *= 1.0 - 0.72*uBlur;   // blur: the relief melts away
    h = w0.x; cov = w0.y; sd = w0.z; shade = uShadeFixed;
  } else {
    // slow swell so the untouched sheet still reads as liquid
    vec2 sp = P*0.8 + vec2(uTime*0.017, -uTime*0.011);
    float e2 = 0.02; float f0 = fbm(sp);
    grad += vec2(fbm(sp+vec2(e2,0.0)) - f0, fbm(sp+vec2(0.0,e2)) - f0) / e2 * 0.045;
  }
  // the wake: liquid tilts where the pointer pushed it
  grad -= s.rg * 55.0;

  float rough = uRough;
  vec3 n = normalize(vec3(-grad, 1.0));
  // matte: powder tooth. satin: fine brushed lines along the stroke
  float tooth = (noise(P*900.0) - 0.5);
  n = normalize(n + vec3(tooth, noise(P*900.0 + 31.0) - 0.5, 0.0) * 0.22 * rough * (1.0 - uAniso) * (1.0 - 0.85*uBlur));
  float cr = cos(uSwR), sr = sin(uSwR);
  vec2 T = vec2(cr, -sr), B = vec2(sr, cr);
  float brush = noise(vec2(dot(P,T)*14.0, dot(P,B)*520.0)) - 0.5;
  n = normalize(n + vec3(B * brush * 0.16 * uAniso, 0.0));

  vec3 V = vec3(0.0, 0.0, 1.0);
  vec2 Lp = vec2(uLight.x*uAspect, uLight.y);
  vec3 L = normalize(vec3(Lp - P, 0.55));
  vec3 H = normalize(L + V);
  float ndl = max(dot(n, L), 0.0), ndh = max(dot(n, H), 0.0);
  vec3 R = reflect(-V, n);

  vec3 base = ramp(shade);
  base *= mix(1.0, 0.80, clamp(h, 0.0, 1.0));
  base = mix(base, base*1.10 + 0.006, rough*(1.0-uAniso*0.6));   // matte scatters and reads lighter
  float wrap = mix(ndl, ndl*0.6 + 0.4, rough);
  vec3 col = base * (0.42 + 0.85*wrap);
  col += base * 0.22 * uBlur * (0.4 + 0.6*wrap);   // blur: soft-focus veil, no hot spot

  float soft = mix(0.035, 0.75, rough);
  float gl = mix(1.0, 0.035, rough);
  float fres = mix(0.085, 1.0, pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5));
  float hk = uSwatch > 0.5 ? 1.0 : smoothstep(0.0, 0.22, h);
  vec3 glint = mix(ramp(0.0)*2.6 + vec3(0.10,0.0,0.01), vec3(1.0, 0.955, 0.93), hk);
  col += glint * envMap(R.xy, mix(soft, 0.16, 1.0-hk)) * fres * mix(2.2, 4.2, hk) * gl;
  col += mix(vec3(1.0,0.36,0.40)*0.45, vec3(1.0, 0.97, 0.95), hk) * pow(ndh, mix(mix(90.0, 380.0, hk), 10.0, rough)) * mix(mix(0.55, 0.9, hk), 0.06, rough);
  // satin: one long soft highlight stretched across the brush direction
  vec3 dH = H - n*dot(n, H);
  float hx = dot(dH.xy, T), hy = dot(dH.xy, B);
  float ward = exp(-((hx*hx)/(0.62*0.62) + (hy*hy)/(0.085*0.085)) / max(ndh*ndh, 1e-3));
  col += vec3(1.0, 0.93, 0.92) * ward * 0.34 * uAniso;
  col += base * 0.5 * uAniso * pow(1.0 - abs(hy)*2.0 > 0.0 ? 1.0 - abs(hy)*2.0 : 0.0, 3.0);

  if(uSwatch < 0.5){
    float vig = smoothstep(1.25, 0.25, length((vUv-0.5)*vec2(1.0,1.15)));
    col *= mix(0.62, 1.0, vig);
  }
  col *= uDim;
  col = col / (1.0 + col*0.18);
  if(uSwatch > 0.5){
    // primer ground with a soft contact shadow thrown away from the light
    vec3 ground = lin(vec3(0.957,0.941,0.918));
    ground *= 1.0 + 0.02*(fbm(P*3.0)-0.5) - 0.045*length(vUv-0.5);
    vec2 so = normalize(P - Lp + 1e-4) * 0.020;
    float shd = swatch(P + so).z;
    float sh = smoothstep(0.05, -0.02, shd) * 0.26 + smoothstep(0.012, -0.004, sd) * 0.16;
    ground *= 1.0 - sh*(1.0-cov);
    ground = mix(ground, ground*vec3(0.95,0.84,0.84), smoothstep(0.03,0.0,sd)*0.3*(1.0-cov));
    col = mix(ground, col, cov);
  }
  col = pow(max(col, 0.0), vec3(1.0/2.2));
  col += (hash(vUv*913.0 + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

export const SHADES = [
  { no: '101', name: 'Rouge', ko: '루즈', t: 0.0 },
  { no: '104', name: 'Cherry Lacquer', ko: '체리 래커', t: 0.5 },
  { no: '107', name: 'Black Cherry', ko: '블랙 체리', t: 1.0 },
];

export function createSurface(canvas, opts = {}){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
  const gl = renderer.getContext();
  const floatOK = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  if(!floatOK) throw new Error('float render targets unavailable');
  renderer.setClearColor(0x141213, 1);
  renderer.autoClear = false;

  const small = Math.min(innerWidth, innerHeight) < 600;
  const camera = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const scene = new THREE.Scene(); scene.add(quad);

  let rtA, rtB, simW = 0, simH = 0, aspect = 1;
  const mkRT = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });

  const sim = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SIM, depthTest: false, depthWrite: false, uniforms: {
    uState: { value: null }, uTexel: { value: new THREE.Vector2() }, uAspect: { value: 1 },
    uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(1, 0) }, uForce: { value: new THREE.Vector2() },
    uPaint: { value: 0 }, uShade: { value: 1 }, uRadius: { value: 0.06 }, uAdvect: { value: 0 }, uReset: { value: 0 }, uSeed: { value: 1 }, uLoad: { value: 1 }, uSplat: { value: 0 },
  }});
  const show = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SHOW, depthTest: false, depthWrite: false, uniforms: {
    uState: { value: null }, uTexel: { value: new THREE.Vector2() }, uAspect: { value: 1 }, uTime: { value: 0 },
    uLight: { value: new THREE.Vector2(0.68, 0.7) }, uRough: { value: 0 }, uAniso: { value: 0 }, uBlur: { value: 0 }, uSwatch: { value: 0 }, uShadeFixed: { value: 0.5 }, uDim: { value: 1 },
    uSwC: { value: new THREE.Vector2(1, 0.5) }, uSwS: { value: 0.3 }, uSwR: { value: 0.2 },
  }});

  const state = {
    shade: 2, onShade: null, mode: 'liquid', running: false, painted: false,
    light: new THREE.Vector2(0.68, 0.7), lightTo: new THREE.Vector2(0.68, 0.7),
  };
  let queue = [];           // pending splat segments for this frame
  let scripted = [];        // automatic strokes
  let ptr = null;           // live pointer {x,y,down,dir,load,seed}

  function pass(mat, target){ quad.material = mat; renderer.setRenderTarget(target); renderer.render(scene, camera); }
  function step(seg){
    const u = sim.uniforms;
    u.uState.value = rtA.texture;
    if(seg){
      u.uSplat.value = 1; u.uA.value.set(seg.ax, seg.ay); u.uB.value.set(seg.bx, seg.by);
      u.uForce.value.set(seg.fx, seg.fy); u.uPaint.value = seg.paint ? 1 : 0; u.uShade.value = seg.shade;
      u.uRadius.value = seg.r; u.uSeed.value = seg.seed; u.uLoad.value = seg.load; u.uDir.value.set(seg.dx, seg.dy);
    } else u.uSplat.value = 0;
    pass(sim, rtB); const t = rtA; rtA = rtB; rtB = t;
  }
  function reset(shadeT){
    sim.uniforms.uReset.value = 1; sim.uniforms.uShade.value = shadeT;
    pass(sim, rtA); pass(sim, rtB); sim.uniforms.uReset.value = 0;
  }

  function layoutSwatch(){
    const u = show.uniforms;
    if(aspect > 1.05){ u.uSwC.value.set(aspect*0.715, 0.5); u.uSwS.value = Math.min(aspect*0.255, 0.46); u.uSwR.value = 0.22; }
    else { u.uSwC.value.set(aspect*0.56, 0.27); u.uSwS.value = aspect*0.50; u.uSwR.value = 0.2; }
  }
  function resize(){
    const w = innerWidth, h = innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    const budget = 2.4e6; if(w*h*dpr*dpr > budget) dpr = Math.sqrt(budget/(w*h));
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    aspect = w/h;
    const base = small ? 320 : 560;
    const nh = aspect >= 1 ? base : Math.round(base/aspect), nw = Math.round(nh*aspect);
    if(Math.abs(nw - simW) > 24 || Math.abs(nh - simH) > 24 || !rtA){
      if(rtA){ rtA.dispose(); rtB.dispose(); }
      simW = nw; simH = nh; rtA = mkRT(nw, nh); rtB = mkRT(nw, nh);
      reset(SHADES[state.shade].t); state.painted = false;
    }
    sim.uniforms.uTexel.value.set(1/simW, 1/simH); show.uniforms.uTexel.value.set(1/simW, 1/simH);
    sim.uniforms.uAspect.value = aspect; show.uniforms.uAspect.value = aspect;
    layoutSwatch();
  }

  const R = () => 0.07 * Math.min(1, aspect*1.25);
  function seg(ax, ay, bx, by, o){
    const dx = (bx-ax)*aspect, dy = by-ay, len = Math.hypot(dx, dy);
    const k = o.paint ? 0.08 : 0.10;
    let fx = (bx-ax)*k, fy = (by-ay)*k; const fl = Math.hypot(fx, fy), fm = 0.004; if(fl > fm){ fx *= fm/fl; fy *= fm/fl; }
    if(len > 1e-5 && o.dir.fresh){ o.dir.x = dx/len; o.dir.y = dy/len; o.dir.fresh = false; }
    if(len > 1e-5){ o.dir.x += (dx/len - o.dir.x)*0.35; o.dir.y += (dy/len - o.dir.y)*0.35; const dl = Math.hypot(o.dir.x, o.dir.y) || 1; o.dir.x /= dl; o.dir.y /= dl; }
    if(o.paint){ o.load = Math.max(0.16, o.load - len*(o.drain || 0.55)); }
    queue.push({ ax, ay, bx, by, fx, fy, paint: o.paint, shade: SHADES[o.shade].t, r: (o.r || R()) * (o.paint ? 1 : 0.8), seed: o.seed, load: o.load, dx: o.dir.x, dy: o.dir.y });
  }

  const api = {
    renderer, state, SHADES,
    get painted(){ return state.painted; },
    resize,
    move(x, y){
      state.lightTo.set(x, y);
      if(!ptr){ ptr = { x, y, down: false, dir: { x: 1, y: 0 }, load: 1, seed: 1, shade: state.shade }; return; }
      if(Math.abs(x-ptr.x) + Math.abs(y-ptr.y) < 1e-5) return;
      const painting = ptr.down && state.mode === 'liquid';
      const n = painting ? Math.max(1, Math.min(12, Math.ceil(Math.hypot((x-ptr.x)*aspect, y-ptr.y)/0.01))) : 1;
      const o = { paint: painting, dir: ptr.dir, shade: ptr.shade, seed: ptr.seed, get load(){ return ptr.load; }, set load(v){ ptr.load = v; } };
      const x0 = ptr.x, y0 = ptr.y;
      for(let i = 1; i <= n; i++){ const nx = x0 + (x-x0)*i/n, ny = y0 + (y-y0)*i/n; seg(ptr.x, ptr.y, nx, ny, o); ptr.x = nx; ptr.y = ny; }
    },
    down(x, y){
      if(state.mode !== 'liquid') return;
      const next = state.painted ? (state.shade + 1) % 3 : state.shade === 2 ? 0 : (state.shade + 1) % 3;
      api.setShade(next);
      ptr = { x, y, down: true, dir: { x: 1, y: 0, fresh: true }, load: 1, seed: Math.random()*40 + 1, shade: next };
      state.painted = true;
    },
    up(){ if(ptr) ptr.down = false; },
    leave(){ ptr = null; },
    setShade(i){ state.shade = i; state.onShade && state.onShade(i); },
    // scripted stroke through points [[x,y],...] in uv space
    stroke(points, shade, seconds = 1.2, radius){
      state.painted = true;
      scripted.push({ pts: points, shade, dur: seconds, t: 0, last: null, dir: { x: 1, y: 0, fresh: true }, load: 1, seed: Math.random()*40 + 1, r: radius });
    },
    setMode(m){ state.mode = m; show.uniforms.uSwatch.value = m === 'swatch' ? 1 : 0; if(m !== 'swatch'){ show.uniforms.uRough.value = 0; show.uniforms.uAniso.value = 0; show.uniforms.uBlur.value = 0; } },
    finish: show.uniforms,
    start(){ if(state.running) return; state.running = true; last = performance.now(); renderer.setAnimationLoop(tick); },
    stop(){ if(!state.running) return; state.running = false; renderer.setAnimationLoop(null); },
    frame(){ tick(performance.now()); },
    dispose(){ api.stop(); rtA && rtA.dispose(); rtB && rtB.dispose(); sim.dispose(); show.dispose(); quad.geometry.dispose(); renderer.dispose(); },
  };

  const cat = (p, a, b, c, d, t) => 0.5*((2*b[p]) + (-a[p]+c[p])*t + (2*a[p]-5*b[p]+4*c[p]-d[p])*t*t + (-a[p]+3*b[p]-3*c[p]+d[p])*t*t*t);
  function along(pts, t){
    const n = pts.length - 1, f = Math.min(t, 0.9999)*n, i = Math.floor(f), u = f - i;
    const a = pts[Math.max(i-1, 0)], b = pts[i], c = pts[Math.min(i+1, n)], d = pts[Math.min(i+2, n)];
    return [cat(0, a, b, c, d, u), cat(1, a, b, c, d, u)];
  }

  let last = performance.now(), time = 0;
  function tick(now){
    const dt = Math.min((now - last)/1000, 0.05); last = now; time += dt;
    // scripted strokes
    for(const s of scripted){
      const t1 = Math.min(1, (s.t + dt)/s.dur), e1 = t1 < 0.5 ? 2*t1*t1 : 1 - Math.pow(-2*t1+2, 2)/2, pe = along(s.pts, e1);
      const sub = s.last ? Math.max(4, Math.min(20, Math.ceil(Math.hypot((pe[0]-s.last[0])*aspect, pe[1]-s.last[1])/0.008))) : 4;
      for(let i = 1; i <= sub; i++){
        const tt = Math.min(1, (s.t + dt*i/sub)/s.dur), e = tt < 0.5 ? 2*tt*tt : 1 - Math.pow(-2*tt+2, 2)/2;
        const p = along(s.pts, e);
        if(s.last) seg(s.last[0], s.last[1], p[0], p[1], s.o || (s.o = { paint: true, dir: s.dir, shade: s.shade, seed: s.seed, load: 1, drain: 0.42, r: s.r }));
        s.last = p;
      }
      s.t += dt;
      state.lightTo.set(s.last[0]*0.5 + 0.3, s.last[1]*0.4 + 0.42);
    }
    scripted = scripted.filter(s => s.t < s.dur);

    const segs = queue.splice(0, 28); queue.length = 0;
    sim.uniforms.uAdvect.value = 1;
    if(!segs.length) step(null);
    for(let i = 0; i < segs.length; i++){ step(segs[i]); sim.uniforms.uAdvect.value = 0; }

    state.light.lerp(state.lightTo, 1 - Math.pow(0.0025, dt));
    const u = show.uniforms;
    u.uLight.value.copy(state.light); u.uTime.value = time; u.uState.value = rtA.texture;
    pass(show, null);
  }

  resize();
  return api;
}
