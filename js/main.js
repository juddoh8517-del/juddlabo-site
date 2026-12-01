import { createSurface, SHADES } from './surface.js';
import { createRail } from './rail.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const qs = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || qs.has('still');
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const gsap = window.gsap, ST = window.ScrollTrigger;
const hasGsap = !!(gsap && ST);
if(hasGsap) gsap.registerPlugin(ST, window.ScrollToPlugin, window.Draggable, window.InertiaPlugin, window.SplitText);

/* ---------- menu ---------- */
const top = $('.top'), menu = $('#menu'), menuBtn = $('.menu-btn');
if(menuBtn){
  const setMenu = (open) => { menu.classList.toggle('open', open); top.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.textContent = open ? '닫기' : '메뉴'; };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if(e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if(e.key === 'Escape') setMenu(false); });
}

const hero = $('.hero');
if(hero) boot();

function boot(){
  /* ---------- WebGL surface (or the still fallback) ---------- */
  let surface = null;
  if(!reduced && !qs.has('nogl')){
    try { surface = createSurface($('#surface'), { preserve: qs.has('capture') }); }
    catch(err){ surface = null; }
  }
  html.classList.add(surface ? 'gl-on' : 'gl-off');
  const animate = hasGsap && !reduced;
  if(animate) html.classList.add('anim');
  window.__jl = { surface };

  /* ---------- header tone + hide on scroll down ---------- */
  const tones = $$('[data-tone]').filter(el => el !== top);
  const setTone = () => {
    const y = 44; let t = 'dark';
    for(const el of tones){ const r = el.getBoundingClientRect(); if(r.top <= y && r.bottom > y){ t = el.dataset.tone; break; } }
    if(top.dataset.tone !== t) top.dataset.tone = t;
  };
  let lastY = scrollY;
  addEventListener('scroll', () => {
    setTone();
    const y = scrollY; if(Math.abs(y - lastY) > 6){ top.classList.toggle('away', y > lastY && y > 300 && !menu.classList.contains('open')); lastY = y; }
  }, { passive: true });
  setTone();
  top.addEventListener('focusin', () => top.classList.remove('away'));

  /* ---------- shade readout ---------- */
  const nowNo = $('#now-no'), nowName = $('#now-name'), picks = $$('.pick');
  const cursor = $('.cursor');
  const showShade = (i) => {
    nowNo.textContent = SHADES[i].no; nowName.textContent = SHADES[i].name;
    picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    cursor.style.setProperty('--cc', ['#C2182E', '#7E1A28', '#3A0E16'][i]);
  };

  /* ---------- finish switch (works with or without WebGL) ---------- */
  // gloss ranges are an in-house guide at 60 degrees (GU), not a published standard
  const FIN = [
    { name: 'Matte', rough: 1,    aniso: 0, blur: 0, gu: [0, 5],   guText: '0–5 GU',   light: '빛을 거의 되돌려 보내지 않습니다. 색이 가장 진하고 평평하게 보입니다.', feel: '보송하고 밀착됩니다. 지속력이 가장 높은 편입니다.', items: '매트 립, 아이라이너, 브로우' },
    { name: 'Blur',  rough: 0.84, aniso: 0, blur: 1, gu: [2, 10],  guText: '2–10 GU',  light: '빛을 고르게 흩어 경계와 요철이 흐려 보입니다. 번들거림이 없습니다.', feel: '부드럽게 풀리고 가볍습니다. 입술 주름이 덜 보입니다.', items: '블러 틴트, 무스 립, 블러셔, 프라이머' },
    { name: 'Satin', rough: 0.46, aniso: 1, blur: 0, gu: [15, 35], guText: '15–35 GU', light: '은은한 윤기가 길게 흐릅니다. 빛나는 점이 맺히지 않습니다.', feel: '촉촉하지만 끈적이지 않습니다. 매일 바르기 좋습니다.', items: '새틴 립스틱, 크림 블러셔, 쿠션' },
    { name: 'Gloss', rough: 0,    aniso: 0, blur: 0, gu: [60, 95], guText: '60–90+ GU', light: '빛을 거울처럼 되돌려 보냅니다. 또렷한 반사가 맺힙니다.', feel: '물기와 볼륨이 느껴집니다. 색이 한층 깊어 보입니다.', items: '립글로스, 글레이즈 틴트, 립 오일' },
  ];
  const spec = { gu: $('#spec-gu'), range: $('#spec-range'), light: $('#spec-light'), feel: $('#spec-feel'), items: $('#spec-items') };
  const finBtns = $$('.fin'), finNow = $('#fin-now'), finFb = $$('.finish-fb img');
  let finIdx = -1;
  const setFinish = (i, instant) => {
    if(i === finIdx) return; finIdx = i;
    finBtns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    finNow.textContent = FIN[i].name;
    if(spec.gu){ const f = FIN[i]; spec.gu.textContent = f.guText; spec.range.style.left = f.gu[0] + '%'; spec.range.style.width = (f.gu[1] - f.gu[0]) + '%'; spec.light.textContent = f.light; spec.feel.textContent = f.feel; spec.items.textContent = f.items; }
    finFb.forEach((im, k) => im.classList.toggle('on', k === i));
    if(surface && surface.state.mode === 'swatch'){
      const u = surface.finish;
      if(hasGsap && !instant){ gsap.to(u.uRough, { value: FIN[i].rough, duration: 1.1, ease: 'power3.inOut', overwrite: true }); gsap.to(u.uAniso, { value: FIN[i].aniso, duration: 1.1, ease: 'power3.inOut', overwrite: true }); gsap.to(u.uBlur, { value: FIN[i].blur, duration: 1.1, ease: 'power3.inOut', overwrite: true }); }
      else { u.uRough.value = FIN[i].rough; u.uAniso.value = FIN[i].aniso; u.uBlur.value = FIN[i].blur; }
    }
  };
  setFinish(0, true);
  let finST = null;
  finBtns.forEach((b, i) => b.addEventListener('click', () => {
    if(finST && finST.isActive !== undefined && animate){
      const y = finST.start + (finST.end - finST.start) * [0.06, 0.36, 0.64, 0.94][i];
      gsap.to(window, { scrollTo: y, duration: 0.9, ease: 'power3.inOut' });
    }
    setFinish(i);
  }));

  /* ---------- surface wiring ---------- */
  if(surface){
    surface.state.onShade = showShade;
    const glSecs = $$('.gl'); const vis = new Map();
    let mode = 'liquid';
    const sync = () => {
      let best = null, br = 0; vis.forEach((r, el) => { if(r > br){ br = r; best = el; } });
      if(best){
        const m = best.dataset.surface;
        if(m !== mode){ mode = m; surface.setMode(m); if(m === 'swatch'){ const k = finIdx; finIdx = -1; setFinish(k < 0 ? 0 : k, true); } }
        if(!document.hidden) surface.start(); else surface.stop();
      } else surface.stop();
    };
    const io = new IntersectionObserver((es) => { es.forEach(e => { if(e.isIntersecting) vis.set(e.target, e.intersectionRatio + 0.001); else vis.delete(e.target); }); sync(); }, { threshold: [0, 0.2, 0.5, 0.8] });
    glSecs.forEach(s => io.observe(s));
    document.addEventListener('visibilitychange', sync);
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => surface.resize(), 120); });

    const uv = (e) => [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    addEventListener('pointermove', (e) => { if(!surface.state.running) return; const p = uv(e); surface.move(p[0], p[1]); }, { passive: true });
    const paintable = (e) => !e.target.closest('a,button,input,[tabindex]');
    $$('[data-surface=liquid]').forEach(sec => sec.addEventListener('pointerdown', (e) => {
      if(e.button > 0 || !paintable(e)) return;
      const p = uv(e); surface.leave(); surface.move(p[0], p[1]); surface.down(p[0], p[1]);
      cursor.classList.add('press'); html.classList.add('touched');
      const hint = $('#hero-hint'); if(hint && hasGsap) gsap.to(hint, { autoAlpha: 0.0, duration: 0.6 }); else if(hint) hint.style.visibility = 'hidden';
    }));
    const end = (e) => { surface.up(); cursor.classList.remove('press'); if(e.pointerType !== 'mouse') surface.leave(); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    $('.finish-stage').addEventListener('pointerdown', (e) => { const p = uv(e); surface.leave(); surface.move(p[0], p[1]); });

    // keyboard and click route to the same paint: a scripted stroke in the chosen shade
    const paths = innerWidth > innerHeight ? [
      [[0.16, 0.74], [0.34, 0.80], [0.56, 0.66], [0.76, 0.72], [0.93, 0.60]],
      [[0.90, 0.86], [0.70, 0.74], [0.52, 0.80], [0.34, 0.62], [0.12, 0.66]],
      [[0.30, 0.90], [0.46, 0.70], [0.60, 0.78], [0.74, 0.56], [0.90, 0.48]],
    ] : [
      [[0.10, 0.80], [0.45, 0.84], [0.85, 0.74], [0.55, 0.66], [0.20, 0.60]],
      [[0.90, 0.92], [0.50, 0.80], [0.15, 0.72], [0.50, 0.62], [0.88, 0.56]],
      [[0.20, 0.94], [0.60, 0.88], [0.80, 0.78], [0.40, 0.70], [0.70, 0.60]],
    ];
    let pk = 0;
    picks.forEach((b, i) => b.addEventListener('click', () => { surface.setShade(i); surface.stroke(paths[pk++ % 3], i, 1.25); }));
  } else {
    showShade(2);
    picks.forEach((b, i) => b.addEventListener('click', () => showShade(i)));
  }

  /* ---------- cursor companion ---------- */
  if(fine && surface && hasGsap){
    const label = $('span', cursor);
    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' }), yTo = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
    const zones = [['.hero', '끌어 보세요', false], ['.contact', '끌어 보세요', false], ['.finish-stage', '빛을 움직여 보세요', true], ['.rail', 'Drag', false]];
    addEventListener('pointermove', (e) => {
      if(e.pointerType !== 'mouse') return;
      xTo(e.clientX); yTo(e.clientY);
      const t = e.target; let z = null;
      for(const k of zones){ if(t.closest && t.closest(k[0])){ z = k; break; } }
      cursor.classList.toggle('on', !!z);
      if(z){
        if(label.textContent !== z[1]) label.textContent = z[1];
        cursor.classList.toggle('dark', z[2]);
        cursor.classList.toggle('tight', !!t.closest('a,button'));
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));
    addEventListener('scroll', () => cursor.classList.remove('on'), { passive: true });
  }

  /* ---------- shade rail ---------- */
  const rail = createRail({ rail: $('#rail'), track: $('#track'), canvas: $('#rail-gl'), gl: !!surface, animate, gsap });
  window.__jl.rail = rail;

  /* ---------- choreography ---------- */
  const h1 = $('.hero h1');
  $$('.ln', h1).forEach(l => { const s = document.createElement('span'); s.textContent = l.textContent; l.textContent = ''; l.appendChild(s); });

  if(!animate){
    // still mode: everything is simply there
    if(hasGsap){ /* header tone already handled */ }
    return;
  }

  const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 });
  intro.to('.hero h1 .ln>span', { y: 0, duration: 1.5, stagger: 0.14 })
       .to('.top', { opacity: 1, duration: 1 }, 0.5)
       .to('.hero-foot', { opacity: 1, duration: 1.2 }, 0.8)
       .add(() => { if(surface && !html.classList.contains('touched') && scrollY < innerHeight*0.5){ surface.setShade(0); surface.stroke(innerWidth > innerHeight ? [[0.30, 0.86], [0.48, 0.80], [0.62, 0.90], [0.78, 0.72], [0.95, 0.80]] : [[0.12, 0.90], [0.50, 0.86], [0.84, 0.76], [0.52, 0.68], [0.22, 0.62], [0.62, 0.55], [0.92, 0.58]], 0, 1.7); } }, 0.55);

  document.fonts.ready.then(() => {
    // process: from raw to ready. scrolling scrubs through the lab footage, one step after another
    const clips = $$('.clip');
    if(clips.length){
      const sec = $('#story'), vids = clips.map(c => $('video', c));
      const dur = [4.42, 9.96, 10.54, 10.0, 5.0];           // usable seconds per clip
      const FADE = 0.45, INTRO = 2.2;                         // seconds of crossfade, seconds of title before footage
      const start = []; let acc = 0; dur.forEach((d, i) => { start[i] = acc; acc += d; }); const TOTAL = acc;
      const steps = $$('.proc-steps li[data-step]'), copies = $$('.proc-copy li'), lines = copies.map(li => $('.pc-en>span', li));
      const head = $('.proc-head'), bar = $('.proc-bar i');
      vids.forEach(v => { v.load(); });
      let unlocked = false;
      const unlock = () => { if(unlocked) return; unlocked = true; vids.forEach(v => { const p = v.play(); if(p && p.then) p.then(() => v.pause()).catch(() => {}); }); };
      addEventListener('touchstart', unlock, { once: true, passive: true });
      let target = -INTRO, shown = -INTRO, step = -1;
      const showStep = (k) => {
        if(k === step) return;
        const prev = step; step = k;
        steps.forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('done', i < k); });
        if(prev >= 0) gsap.to(copies[prev], { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power1.in', overwrite: true });
        if(k >= 0){
          gsap.set(copies[k], { autoAlpha: 1, y: 0 });
          gsap.fromTo(lines[k], { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', overwrite: true });
          gsap.fromTo($('.pc-ko', copies[k]), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, delay: 0.15, ease: 'power2.out', overwrite: true });
        }
      };
      const render = (T) => {
        // title holds the first screen, then lifts away as the first clip fades up
        const h = Math.min(1, Math.max(0, (T + INTRO) / INTRO));
        head.style.opacity = String(1 - Math.min(1, Math.max(0, (h - 0.35) / 0.35)));
        head.style.transform = 'translateY(' + (-8 * Math.max(0, h - 0.35)) + 'vh)';
        let cur = 0;
        for(let i = 0; i < clips.length; i++){
          const s0 = start[i];
          let o = i === 0 ? Math.min(1, Math.max(0, (T + INTRO * 0.55) / (INTRO * 0.55))) : Math.min(1, Math.max(0, (T - (s0 - FADE)) / FADE));
          if(i < clips.length - 1 && T > start[i + 1] + 0.05) o = 0;   // fully covered by the next one
          clips[i].style.opacity = String(o);
          if(T >= s0 - FADE) cur = i;
          if(o > 0){
            const v = vids[i], want = Math.min(dur[i], Math.max(0, T - s0));
            if(v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - want) > 0.03) v.currentTime = want;
          }
        }
        showStep(T < -INTRO * 0.2 ? -1 : +clips[Math.min(cur, clips.length - 1)].dataset.step);
        bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, T / TOTAL)) + ')';
      };
      gsap.set(copies, { autoAlpha: 0 });
      render(shown);
      ScrollTrigger.create({ trigger: '.proc-stage', start: 'top top', end: () => '+=' + Math.round(innerHeight * (INTRO + TOTAL) * 0.24), pin: true, anticipatePin: 1,
        onEnter: unlock, onUpdate: (self) => { target = -INTRO + self.progress * (INTRO + TOTAL); } });
      gsap.ticker.add(() => {
        const d = target - shown;
        if(Math.abs(d) < 0.002) return;
        shown += d * 0.16;
        render(shown);
      });
    }

    // statement: the sentence inks in as you read down the page
    const st = window.SplitText.create('.statement', { type: 'words', wordsClass: 'w', aria: 'auto' });
    gsap.fromTo(st.words, { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.5,
      scrollTrigger: { trigger: '.statement', start: 'top 78%', end: 'bottom 45%', scrub: 0.6 } });
    gsap.from('.statement-en', { opacity: 0, y: 18, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.statement-en', start: 'top 88%' } });

    // headings rise out of a mask, one line at a time
    $$('.reveal').forEach(el => {
      window.SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.3, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 86%' } }) });
    });

    // one thread through brand > Judd Labo > partner
    const vertical = matchMedia('(max-width: 760px)').matches;
    gsap.fromTo('.thread i', vertical ? { scaleY: 0 } : { scaleX: 0 }, { scaleX: 1, scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.roles', start: 'top 80%', end: vertical ? 'bottom 60%' : 'top 35%', scrub: 0.5 } });
    gsap.from('.role', { opacity: 0, duration: 1.1, ease: 'power2.out', stagger: 0.18, scrollTrigger: { trigger: '.roles', start: 'top 78%' } });

    // finish study: pinned; scrolling walks matte > blur > satin > gloss, in rising gloss
    finST = ST.create({ trigger: '.finish-stage', start: 'top top', end: '+=240%', pin: true, anticipatePin: 1,
      onUpdate: (self) => setFinish(self.progress < 0.22 ? 0 : self.progress < 0.5 ? 1 : self.progress < 0.78 ? 2 : 3),
    });

    // product rows wipe in from under their rules
    gsap.from('.items li b, .items li span', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '.items', start: 'top 82%' } });

    // starter kit opens through a window
    const kit = gsap.timeline({ scrollTrigger: { trigger: '.kit-stage', start: 'top top', end: '+=110%', pin: true, scrub: 0.6, anticipatePin: 1 } });
    kit.fromTo('.kit-hero', { clipPath: 'inset(30% 34% 16% 34%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 1 }, 0)
       .fromTo('.kit-hero img', { scale: 1.32 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
       .to('.kit-title', { opacity: 0, y: -30, duration: 0.3, ease: 'power1.in' }, 0.12)
       .to({}, { duration: 0.15 });
    gsap.from('.kit-open img', { scale: 1.16, ease: 'none', scrollTrigger: { trigger: '.kit-open', start: 'top bottom', end: 'bottom top', scrub: true } });
    const cnt = $('.count'); const o = { v: 0 };
    gsap.to(o, { v: +cnt.dataset.to, duration: 1.4, ease: 'power2.out', onUpdate: () => { cnt.textContent = Math.round(o.v); }, scrollTrigger: { trigger: cnt, start: 'top 88%' } });

    // process: the line draws, each step lights as it is reached
    const steps = $$('.steps li');
    if(!matchMedia('(max-width: 900px)').matches){
      gsap.fromTo('.steps-line i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.steps-wrap', start: 'top 82%', end: 'top 30%', scrub: 0.5,
        onUpdate: (self) => steps.forEach((li, i) => li.classList.toggle('lit', self.progress > (i + 0.2)/6)) } });
    } else steps.forEach(li => ST.create({ trigger: li, start: 'top 80%', onEnter: () => li.classList.add('lit') }));

    gsap.fromTo('.sign img', { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.sign', start: 'top bottom', end: 'bottom top', scrub: true } });

    const mg = window.SplitText.create('.mega', { type: 'chars', smartWrap: true, aria: 'auto' });
    gsap.from(mg.chars, { yPercent: 60, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.035, scrollTrigger: { trigger: '.mega', start: 'top 82%' } });

    ST.refresh();
  });
}
