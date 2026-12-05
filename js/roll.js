// Camera roll: desktop visitors can push the snapshots around like photos on a desk.
const wide = matchMedia('(min-width:901px) and (hover:hover)');
let z = 10, made = [];
const ready = () => new Promise(r => { if(window.gsap && window.Draggable) r(); else addEventListener('load', r, { once: true }); });
async function setup(){
  await ready();
  const gsap = window.gsap, Draggable = window.Draggable;
  if(!gsap || !Draggable) return;
  gsap.registerPlugin(Draggable);
  const cards = [...document.querySelectorAll('.pile .card')];
  const toggle = () => {
    made.forEach(d => d.kill()); made = [];
    if(!wide.matches){ cards.forEach(c => gsap.set(c, { clearProps: 'x,y' })); return; }
    made = Draggable.create(cards, { type: 'x,y', bounds: '.pile', edgeResistance: 0.7,
      onPress(){ this.target.style.zIndex = ++z; },
      onDragStart(){ gsap.to(this.target, { scale: 1.04, duration: 0.2 }); },
      onRelease(){ gsap.to(this.target, { scale: 1, duration: 0.35, ease: 'back.out(2)' }); } });
    cards.forEach(c => c.addEventListener('focus', () => { c.style.zIndex = ++z; }));
  };
  wide.addEventListener ? wide.addEventListener('change', toggle) : wide.addListener(toggle);
  toggle();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && window.ScrollTrigger){
    gsap.from(cards, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.pile', start: 'top 80%' } });
  }
}
setup();
