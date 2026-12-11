// Judd Labo home: one story, from raw to ready. The footage plays on arrival, then scroll takes over.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
import { currentLang } from './i18n.js';
import { createPowder } from './powder.js';
const MENU = { ko: ['메뉴', '닫기'], en: ['Menu', 'Close'], ja: ['メニュー', '閉じる'] }[currentLang];
const gsap = window.gsap, ST = window.ScrollTrigger;
const animate = !!(gsap && ST) && !reduced;
if(animate){ gsap.registerPlugin(ST, window.SplitText); html.classList.add('anim'); }

/* ---------- menu ---------- */
const top = $('.top'), menu = $('#menu'), menuBtn = $('.menu-btn');
const setMenu = (open) => { menu.classList.toggle('open', open); top.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.textContent = open ? MENU[1] : MENU[0]; };
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if(e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if(e.key === 'Escape') setMenu(false); });

/* ---------- header tone + hide on scroll down ---------- */
const tones = $$('main [data-tone]');
const setTone = () => {
  let t = 'light';
  for(const el of tones){ const r = el.getBoundingClientRect(); if(r.top <= 44 && r.bottom > 44){ t = el.dataset.tone; break; } }
  if(top.dataset.tone !== t) top.dataset.tone = t;
};
let lastY = scrollY;
addEventListener('scroll', () => {
  setTone();
  const y = scrollY; if(Math.abs(y - lastY) > 6){ top.classList.toggle('away', y > lastY && y > 300 && !menu.classList.contains('open')); lastY = y; }
}, { passive: true });
setTone();
top.addEventListener('focusin', () => top.classList.remove('away'));

if(animate) document.fonts.ready.then(run);

function run(){
  /* ---------- first screen ---------- */
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.1 });
  intro.to('.proc-title .ln>span', { y: 0, yPercent: 0, duration: 1.6, stagger: 0.14 }, 0.35)
       .to('.proc-kicker', { opacity: 1, duration: 1.2 }, 0.3)
       .to('.proc-sub', { opacity: 1, duration: 1.4 }, 0.8)
       .to('.top', { opacity: 1, duration: 1.2 }, 0.6);

  /* ---------- process: the footage scrubs with the scroll ---------- */
  const clips = $$('.clip'), vids = clips.map(c => $('video', c));
  const dur = [3.4, 9.96, 10.54, 10.0, 5.0, 5.0, 5.0, 5.0];    // step 01 is the live pigment (scroll length in 'seconds'), then usable seconds per clip
  const FADE = 0.6;                              // crossfade seconds
  const start = []; let acc = 0; dur.forEach((d, i) => { start[i] = acc; acc += d; }); const TOTAL = acc;
  const steps = $$('.proc-steps li[data-step]'), copies = $$('.proc-copy li'), lines = copies.map(li => $('.pc-en>span', li));
  const head = $('.proc-head'), bar = $('.proc-bar i');
  const NSTEP = steps.length;
  // load each clip whole as a blob, in order: seeking then works on any host and never stalls mid-scroll
  (async () => {
    for(const v of vids){
      if(!v) continue;
      const src = $('source', v).src;
      try { const b = await (await fetch(src)).blob(); const t = v.currentTime; v.src = URL.createObjectURL(b); v.load(); v.addEventListener('loadeddata', () => { v.currentTime = t; render(shown); }, { once: true }); }
      catch(e){ /* keep the streamed source */ }
    }
  })();
  let unlocked = false;
  const unlock = () => { if(unlocked) return; unlocked = true; vids.forEach(v => { if(!v) return; const p = v.play(); if(p && p.then) p.then(() => v.pause()).catch(() => {}); }); };
  addEventListener('touchstart', unlock, { once: true, passive: true });

  // arrival: clip 01 runs by itself; scrolling can overtake it at any point
  const powder = createPowder($('.powder'));
  let scrollT = 0, shown = 0, step = -1, copyOn = -1;

  const showStep = (k) => {
    if(k === step) return; step = k;
    steps.forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('done', i < k); });
    const c = copies.findIndex(li => +li.dataset.step === k);
    if(c === copyOn) return;
    if(copyOn >= 0) gsap.to(copies[copyOn], { autoAlpha: 0, y: -20, duration: 0.35, ease: 'power1.in', overwrite: true });
    copyOn = c;
    if(c >= 0){
      gsap.set(copies[c], { autoAlpha: 1, y: 0 });
      gsap.fromTo(lines[c], { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', overwrite: true });
      gsap.fromTo($('.pc-ko', copies[c]), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8, delay: 0.12, ease: 'power2.out', overwrite: true });
    }
  };

  const render = (T) => {
    // the headline belongs to step 01 and lifts away as 02 arrives
    const h = Math.min(1, Math.max(0, (T - (start[1] - 1.0)) / 0.8));
    head.style.opacity = String(1 - h);
    head.style.transform = 'translateY(' + (-5 * h) + 'vh)';
    let cur = 0;
    for(let i = 0; i < clips.length; i++){
      const s0 = start[i];
      let o = i === 0 ? 1 : Math.min(1, Math.max(0, (T - (s0 - FADE)) / FADE));
      if(i < clips.length - 1 && T > start[i + 1] + 0.05) o = 0;
      clips[i].style.opacity = String(o);
      if(T >= s0 - FADE * 0.5) cur = i;
      if(o > 0 && vids[i]){
        const v = vids[i], want = Math.min(dur[i], Math.max(0, T - s0));
        if(v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - want) > 0.03) v.currentTime = want;
      }
    }
    powder.setProgress(T / dur[0]);
    showStep(+clips[cur].dataset.step);
    // the bar is cut in equal parts, one per step label, so the line always ends under the step on screen
    const k = +clips[cur].dataset.step, own = clips.map((c, i) => i).filter(i => +clips[i].dataset.step === k);
    const k0 = start[own[0]], kLen = own.reduce((s, i) => s + dur[i], 0);
    bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (k + Math.min(1, Math.max(0, (T - k0) / kLen))) / NSTEP)) + ')';
  };

  gsap.set(copies, { autoAlpha: 0 });
  render(0);
  ST.create({ trigger: '.proc-stage', start: 'top top', end: () => '+=' + Math.round(innerHeight * TOTAL * 0.26), pin: true, anticipatePin: 1,
    onUpdate: (self) => { scrollT = self.progress * TOTAL; } });
  gsap.ticker.add(() => {
    const target = scrollT;
    const d = target - shown;
    if(Math.abs(d) < 0.002) return;
    shown += d * 0.16;
    render(shown);
  });
  
  /* ---------- the rest of the page ---------- */
  $$('.reveal').forEach(el => {
    window.SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.3, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 86%' } }) });
  });
  gsap.from('.does li', { opacity: 0, y: 24, duration: 1.1, ease: 'power2.out', stagger: 0.14, scrollTrigger: { trigger: '.does', start: 'top 82%' } });
  gsap.fromTo('.sign img', { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.sign', start: 'top bottom', end: 'bottom top', scrub: true } });
  const mg = window.SplitText.create('.mega', { type: 'chars', smartWrap: true, aria: 'auto' });
  gsap.from(mg.chars, { yPercent: 60, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.035, scrollTrigger: { trigger: '.mega', start: 'top 82%' } });
  ST.refresh();
}

// on-stage film: no autoplay for reduced motion
if (reduced) document.querySelectorAll('.talk-film video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
