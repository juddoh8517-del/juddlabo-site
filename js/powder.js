// Raw pigment for the first screen: thousands of fine cherry grains drawn at full screen resolution.
// The pointer blows them aside, they drift back; scrolling lets them fall in a thin stream (into the weighing scene).
export function createPowder(canvas){
  const ctx = canvas.getContext('2d', { alpha: true });
  const small = matchMedia('(max-width: 760px)').matches;
  const N = small ? 3200 : 15000;
  // cherry pigment family: deep to bright, a few pale dust tones
  const COLS = ['126,26,40', '96,16,30', '150,32,50', '178,58,72', '70,12,24', '205,120,128'];
  const W8 = [0.30, 0.22, 0.2, 0.12, 0.1, 0.06];
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0;
  const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  const hx = new Float32Array(N), hy = new Float32Array(N), sz = new Float32Array(N), fall = new Float32Array(N), seed = new Float32Array(N);
  const col = new Uint8Array(N), alp = new Uint8Array(N);
  const gauss = () => { let u = 0, v = 0; while(!u) u = Math.random(); while(!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const pick = () => { let r = Math.random(), i = 0; while(r > W8[i] && i < W8.length - 1){ r -= W8[i]; i++; } return i; };

  // the cloud: a dense core, a few lobes, and loose dust around it
  const lobes = Array.from({ length: 7 }, () => ({ a: Math.random() * Math.PI * 2, d: 0.35 + Math.random() * 0.45, s: 0.22 + Math.random() * 0.18 }));
  const shape = new Float32Array(N * 2);
  for(let i = 0; i < N; i++){
    let x, y; const r = Math.random();
    if(r < 0.55){ x = gauss() * 0.26; y = gauss() * 0.2; }
    else if(r < 0.9){ const l = lobes[(Math.random() * lobes.length) | 0]; x = Math.cos(l.a) * l.d + gauss() * l.s; y = Math.sin(l.a) * l.d * 0.75 + gauss() * l.s * 0.8; }
    else { x = gauss() * 0.95; y = gauss() * 0.7; }
    shape[i * 2] = x; shape[i * 2 + 1] = y;
    const c = pick(); col[i] = c;
    const core = Math.exp(-(x * x + y * y) * 2.2);
    alp[i] = Math.min(9, Math.max(2, Math.round((0.4 + core * 0.6) * 9 * (0.7 + Math.random() * 0.3))));
    sz[i] = (Math.random() < 0.1 ? 1.7 + Math.random() * 1.5 : 0.7 + Math.random() * 1.0);
    fall[i] = 0.55 + Math.random() * 0.9; seed[i] = Math.random() * 1000;
  }
  const place = (first) => {
    for(let i = 0; i < N; i++){
      hx[i] = cx + shape[i * 2] * R; hy[i] = cy + shape[i * 2 + 1] * R;
      if(first){ px[i] = hx[i] + gauss() * R * 0.04; py[i] = hy[i] + gauss() * R * 0.04; }
    }
  };
  const resize = () => {
    dpr = Math.min(small ? 1.5 : 2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if(small){ cx = W * 0.5; cy = 60 + H * 0.03 + W * 0.36; R = Math.min(W * 0.5, H * 0.22); }
    else { cx = W * 0.68; cy = H * 0.46; R = Math.min(W * 0.25, H * 0.4); }
    place(!resize.done); resize.done = true;
  };
  resize(); addEventListener('resize', resize);

  // pointer: grains are blown away from it with a slight swirl, then drift home
  const m = { x: -1e4, y: -1e4, vx: 0, vy: 0, on: false };
  const move = (x, y) => { const r = canvas.getBoundingClientRect(); const nx = x - r.left, ny = y - r.top; if(m.on){ m.vx = nx - m.x; m.vy = ny - m.y; } m.x = nx; m.y = ny; m.on = true; };
  addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => { const t = e.touches[0]; if(t) move(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => { m.on = false; m.x = m.y = -1e4; });

  let progress = 0, t = 0, visible = true, raf = 0;
  const buckets = COLS.map(() => Array.from({ length: 10 }, () => []));
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if(!visible) return;
    t += small ? 0.03 : 0.016;
    const p = progress, pp = p * p;
    const RM = R * (small ? 0.6 : 0.42), RM2 = RM * RM;
    const mv = Math.min(30, Math.hypot(m.vx, m.vy));
    m.vx *= 0.85; m.vy *= 0.85;
    const streamX = small ? W * 0.5 : W * 0.6;
    for(const b of buckets) for(const a of b) a.length = 0;
    for(let i = 0; i < N; i++){
      // home moves into a falling stream as the scroll advances
      const f = fall[i], s = seed[i];
      const tx = hx[i] + (streamX + Math.sin(s) * R * 0.05 * (1 - p) - hx[i]) * Math.min(1, pp * 1.6);
      const ty = hy[i] + pp * H * 1.25 * f;
      // drift
      const nx = Math.sin(py[i] * 0.006 + t * 0.35 + s) + Math.cos(px[i] * 0.004 - t * 0.27);
      const ny = Math.cos(px[i] * 0.005 + t * 0.31 + s * 0.5) - Math.sin(py[i] * 0.007 - t * 0.22);
      const sp = small ? 1.8 : 1; vx[i] += nx * 0.035 * sp + (tx - px[i]) * 0.0042 * sp;
      vy[i] += ny * 0.035 * sp + (ty - py[i]) * (0.0042 + p * 0.01) * sp;
      // pointer
      if(m.on){
        const dx = px[i] - m.x, dy = py[i] - m.y, d2 = dx * dx + dy * dy;
        if(d2 < RM2){
          const d = Math.sqrt(d2) + 0.001, k = (1 - d / RM); const f2 = k * k * ((small ? 2.6 : 1.4) + mv * (small ? 0.2 : 0.12));
          vx[i] += (dx / d) * f2 - (dy / d) * f2 * 0.55 + m.vx * k * 0.06;
          vy[i] += (dy / d) * f2 + (dx / d) * f2 * 0.55 + m.vy * k * 0.06;
        }
      }
      vx[i] *= 0.9; vy[i] *= 0.9;
      px[i] += vx[i]; py[i] += vy[i];
      if(px[i] < -10 || px[i] > W + 10 || py[i] < -10 || py[i] > H + 10) continue;
      buckets[col[i]][alp[i]].push(i);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for(let c = 0; c < COLS.length; c++){
      for(let a = 1; a < 10; a++){
        const list = buckets[c][a]; if(!list.length) continue;
        ctx.fillStyle = 'rgba(' + COLS[c] + ',' + (a / 9).toFixed(3) + ')';
        ctx.beginPath();
        for(const i of list){ const r = sz[i]; ctx.rect(px[i] - r * 0.5, py[i] - r * 0.5, r, r); }
        ctx.fill();
      }
    }
  };
  raf = requestAnimationFrame(frame);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  return { setProgress(v){ progress = Math.min(1, Math.max(0, v)); } };
}
