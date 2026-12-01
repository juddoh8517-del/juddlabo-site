// Shade rail: a draggable strip with inertia. The three texture photographs are drawn in WebGL
// so the strip can bow and stretch with drag velocity; the DOM keeps the captions and the alt text.
import * as THREE from '../vendor/three.module.min.js';

const VS = /* glsl */`
uniform float uVel, uVW;
varying vec2 vUv; varying float vNx;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float nx = wp.x / uVW * 2.0 - 1.0;
  vNx = nx;
  wp.y -= abs(uVel) * nx*nx * 0.55;
  wp.y += uVel * nx * 0.35;
  wp.x += uVel * (uv.y - 0.5) * 0.5;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FS = /* glsl */`
precision highp float;
uniform sampler2D uTex; uniform float uVel, uImg, uBox, uIn;
varying vec2 vUv; varying float vNx;
void main(){
  vec2 uv = vUv;
  float r = uBox / uImg;                       // cover fit
  if(r > 1.0) uv.y = (uv.y - 0.5) / r + 0.5; else uv.x = (uv.x - 0.5) * r + 0.5;
  uv = (uv - 0.5) * 0.90 + 0.5;                // room for parallax
  uv.x += vNx * 0.045 - uVel * 0.0009;
  vec3 c = texture2D(uTex, uv).rgb;
  c *= 1.0 - 0.22 * smoothstep(0.55, 1.25, abs(vNx));
  gl_FragColor = vec4(c * uIn, 1.0);
}`;

export function createRail({ rail, track, canvas, gl, animate, gsap }){
  const shots = [...track.querySelectorAll('.card.shot')];
  let x = 0, vel = 0, minX = 0, W = 0, H = 0, running = false, renderer = null, scene, camera, meshes = [], lastX = 0, drag = null;

  const measure = () => {
    W = rail.clientWidth; H = rail.clientHeight;
    minX = Math.min(0, W - track.scrollWidth);
    if(drag) drag.applyBounds({ minX, maxX: 0 });
    if(renderer){
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
      camera.right = W; camera.top = H; camera.updateProjectionMatrix();
      meshes.forEach(m => { const im = m.userData.img; const cw = im.offsetWidth, ch = im.offsetHeight;
        m.scale.set(cw, ch, 1); m.userData.cx = im.offsetParent === track ? im.offsetLeft + cw/2 : im.parentElement.offsetLeft + cw/2;
        m.position.y = H - (track.offsetTop + im.offsetTop + ch/2); m.material.uniforms.uBox.value = cw/ch; m.material.uniforms.uVW.value = W; });
    }
  };

  if(gl){
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false });
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene(); camera = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);
      const geo = new THREE.PlaneGeometry(1, 1, 32, 6); const loader = new THREE.TextureLoader();
      shots.forEach((card) => {
        const img = card.querySelector('img');
        const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true,
          uniforms: { uTex: { value: null }, uVel: { value: 0 }, uVW: { value: 1 }, uImg: { value: 1400/788 }, uBox: { value: 1.5 }, uIn: { value: 0 } } });
        loader.load(card.dataset.tex, (t) => { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; mat.uniforms.uTex.value = t; mat.uniforms.uImg.value = t.image.width/t.image.height;
          if(gsap) gsap.to(mat.uniforms.uIn, { value: 1, duration: 0.8 }); else mat.uniforms.uIn.value = 1; });
        const m = new THREE.Mesh(geo, mat); m.userData.img = img; scene.add(m); meshes.push(m);
      });
    } catch(e){ renderer = null; document.documentElement.classList.replace('gl-on', 'gl-on'); shots.forEach(c => c.querySelector('img').style.opacity = 1); }
  }

  const frame = () => {
    x = gsap ? +gsap.getProperty(track, 'x') : 0;
    const v = x - lastX; lastX = x;
    vel += (Math.max(-70, Math.min(70, v)) - vel) * 0.14;
    if(Math.abs(vel) < 0.01) vel = 0;
    meshes.forEach(m => { m.position.x = m.userData.cx + x; m.material.uniforms.uVel.value = vel; });
    renderer.render(scene, camera);
  };
  const start = () => { if(renderer && !running){ running = true; lastX = x; renderer.setAnimationLoop(frame); } };
  const stop = () => { if(renderer && running){ running = false; renderer.setAnimationLoop(null); } };

  if(gl && gsap && window.Draggable){
    drag = window.Draggable.create(track, { type: 'x', inertia: true, edgeResistance: 0.82, bounds: { minX: 0, maxX: 0 }, dragResistance: 0.05, allowContextMenu: true, cursor: 'grab', activeCursor: 'grabbing', zIndexBoost: false })[0];
    const nudge = (d) => gsap.to(track, { x: Math.max(minX, Math.min(0, +gsap.getProperty(track, 'x') + d)), duration: 0.9, ease: 'power3.out', overwrite: true });
    rail.addEventListener('keydown', (e) => { if(e.key === 'ArrowRight'){ nudge(-W*0.6); e.preventDefault(); } if(e.key === 'ArrowLeft'){ nudge(W*0.6); e.preventDefault(); } });
    rail.addEventListener('wheel', (e) => { if(Math.abs(e.deltaX) > Math.abs(e.deltaY)){ e.preventDefault(); gsap.set(track, { x: Math.max(minX, Math.min(0, +gsap.getProperty(track, 'x') - e.deltaX)) }); } }, { passive: false });
    new IntersectionObserver((es) => es.forEach(e => (e.isIntersecting && !document.hidden) ? start() : stop()), { rootMargin: '10% 0px' }).observe(rail);
    document.addEventListener('visibilitychange', () => { if(document.hidden) stop(); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 150); });
    if(document.fonts) document.fonts.ready.then(measure);
    addEventListener('load', measure);
  }
  measure();
  return { measure, get x(){ return x; }, frame: () => renderer && frame() };
}
