'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const FRAG = `
precision highp float;
uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<3;i++){ v+=a*noise(p); p=p*2.02+vec2(3.1,1.7); a*=.5; } return v; }
void main(){
  vec2 uv=vUv; vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.);
  float t=uTime*.06;
  vec2 q=vec2(fbm(p*1.5+t), fbm(p*1.5+vec2(5.2,1.3)-t));
  vec2 r=vec2(fbm(p*2.+q*2.+vec2(1.7,9.2)+t*1.5), q.x);
  float f=fbm(p*1.8+r*2.);
  vec3 cream=vec3(.953,.933,.875), sage=vec3(.70,.80,.62), deep=vec3(.20,.42,.29), sun=vec3(.96,.68,.25);
  vec3 col=mix(cream,sage,smoothstep(.25,.85,f));
  col=mix(col,sun,smoothstep(.55,1.,r.x)*.6);
  col=mix(col,deep,smoothstep(.7,1.,q.y)*.28);
  float d=distance(uv*vec2(uRes.x/uRes.y,1.), uMouse*vec2(uRes.x/uRes.y,1.));
  col+=.14*exp(-d*4.5)*sun;
  col+=(hash(uv*uRes+uTime)-.5)*.03;
  gl_FragColor=vec4(col,1.);
}`;


/* ---------- procedural PBR textures (colour + bump + roughness) so produce reads as real, not plastic ---------- */
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm5 = (t) => t * t * (3 - 2 * t);
function pnoise(x, y, P, seed) { // periodic in x (no seam when wrapped around a sphere)
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm5(x - x0), fy = sm5(y - y0);
  const g = (ix, iy) => hash(((ix % P) + P) % P, iy, seed);
  return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
}
const fbm = (u, v, P, oct, seed) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * pnoise(u * P * f, v * P * f, P * f, seed + i); a *= 0.5; f *= 2; } return s; };
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function paint(size, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size; const ctx = c.getContext('2d'); const im = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [r, g, b] = fn(x / size, y / size); const i = (y * size + x) * 4; im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b; im.data[i + 3] = 255; }
  ctx.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const grey = (v) => { const k = Math.max(0, Math.min(255, v * 255)); return [k, k, k]; };
const SZ = 320;

function skinTextures(kind) {
  const C = { tomato: ['#9E140D', '#E03A1F', '#F0642A'], orange: ['#E5780C', '#F59A1E', '#FFB63D'], chilli: ['#9B0E14', '#D4181F', '#EF4A2E'], brinjal: ['#1E0B2E', '#4A1B6E', '#6C3A93'] }[kind].map(hex);
  const pores = kind === 'orange' ? 150 : kind === 'tomato' ? 0 : 0;
  const map = paint(SZ, (u, v) => {
    const n = fbm(u, v, 4, 4, 3), m = fbm(u, v, 12, 3, 9); let col = lerp3(C[0], C[1], Math.min(1, n * 1.5)); col = lerp3(col, C[2], Math.max(0, m - 0.55) * 1.6);
    if (kind === 'tomato') { const pole = Math.max(0, 0.16 - Math.min(v, 1 - v)) / 0.16; col = lerp3(col, [200, 90, 30], pole * 0.55); const sp = hash(Math.floor(u * 300), Math.floor(v * 300), 5); if (sp > 0.992) col = lerp3(col, [255, 190, 150], 0.5); }
    if (kind === 'brinjal') { const pole = Math.max(0, 0.1 - Math.min(v, 1 - v)) / 0.1; col = lerp3(col, [60, 80, 30], pole * 0.5); }
    return col;
  });
  const bump = paint(SZ, (u, v) => { let b = fbm(u, v, 24, 3, 21) * 0.6 + fbm(u, v, 80, 2, 4) * 0.4; if (pores) { const gx = Math.floor(u * pores), gy = Math.floor(v * pores); const fx = u * pores - gx - 0.5, fy = v * pores - gy - 0.5; const d = Math.hypot(fx + (hash(gx, gy, 1) - 0.5) * 0.5, fy + (hash(gx, gy, 2) - 0.5) * 0.5); b = b * 0.5 + 0.5 - Math.max(0, 0.32 - d) * 1.6; } return grey(b); }, false);
  const rough = paint(SZ, (u, v) => grey((kind === 'orange' ? 0.55 : kind === 'tomato' ? 0.3 : 0.22) + fbm(u, v, 10, 3, 33) * 0.28), false);
  return { map, bump, rough };
}
function carrotTextures() {
  const A = hex('#F26E1A'), B = hex('#C8460C'), L = hex('#FFA24C');
  const map = paint(SZ, (u, v) => { const n = fbm(u, v * 3, 6, 4, 5); let col = lerp3(B, A, Math.min(1, n * 1.6)); const ring = Math.sin(v * 260 + n * 9); col = lerp3(col, L, Math.max(0, ring) * 0.16); const lent = hash(Math.floor(u * 90), Math.floor(v * 160), 8); if (lent > 0.93) col = lerp3(col, [120, 50, 15], 0.5); if (v < 0.06) col = lerp3(col, [150, 120, 40], (0.06 - v) / 0.06); return col; });
  const bump = paint(SZ, (u, v) => grey(0.5 + Math.sin(v * 260 + fbm(u, v * 3, 6, 3, 5) * 9) * 0.22 + fbm(u, v, 60, 2, 2) * 0.3), false);
  const rough = paint(SZ, (u, v) => grey(0.5 + fbm(u, v, 12, 2, 9) * 0.3), false);
  return { map, bump, rough };
}
const _lt = {};
function leafTexture(c1 = '#2F7A38', c2 = '#6DBB5C') {
  const key = c1 + c2; if (_lt[key]) return _lt[key];
  const a = hex(c1), b = hex(c2);
  return (_lt[key] = paint(SZ, (u, v) => { const x = Math.abs(u - 0.5) * 2; let t = fbm(u, v, 6, 4, 14); let col = lerp3(a, b, t); const mid = Math.max(0, 1 - Math.abs(u - 0.5) * 70); col = lerp3(col, [200, 225, 150], mid * 0.7);
    const vein = Math.abs(((v * 7 + x * 3.2) % 1) - 0.5) * 2; col = lerp3(col, [190, 220, 140], Math.max(0, 0.12 - vein * 0.12) * 4 * (1 - x) * 0.55); return col; }));
}

const phys = (t, o = {}) => new THREE.MeshPhysicalMaterial({ map: t.map, bumpMap: t.bump, bumpScale: o.bump ?? 1.2, roughnessMap: t.rough, roughness: 1, clearcoat: o.coat ?? 0.35, clearcoatRoughness: 0.35, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffd9b0'), side: o.side || THREE.FrontSide });
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const stemMat = () => new THREE.MeshPhysicalMaterial({ map: leafTexture('#4C6B2A', '#7FA040'), roughness: 0.7, side: THREE.DoubleSide });
const leafMat = (a, b) => new THREE.MeshPhysicalMaterial({ map: leafTexture(a, b), roughness: 0.55, clearcoat: 0.15, side: THREE.DoubleSide });

function taperTube(points, radiusAt, segs = 64, radial = 40) {
  const curve = new THREE.CatmullRomCurve3(points); const fr = curve.computeFrenetFrames(segs, false); const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs, p = curve.getPointAt(t), r = radiusAt(t), N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(p.x + r * (c * N.x + s * B.x), p.y + r * (c * N.y + s * B.y), p.z + r * (c * N.z + s * B.z)); uv.push(j / radial, t); } }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const leafShape = (len = 1, w = 0.5) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w, len * 0.25, w * 0.8, len * 0.8, 0, len); s.bezierCurveTo(-w * 0.8, len * 0.8, -w, len * 0.25, 0, 0); return s; };
function leafMesh(len, w, mat, curl = 0.4) {
  const geo = new THREE.ShapeGeometry(leafShape(len, w), 24); const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * curl + Math.sin((y / len) * 3) * 0.02 * len); uv.setXY(i, x / (w * 2) + 0.5, y / len); }
  geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
}

function tomato() {
  const g = new THREE.Group(); const T = skinTextures('tomato');
  const geo = new THREE.SphereGeometry(1, 96, 72); geo.scale(1.06, 0.88, 1.06); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = Math.hypot(x, z); const ang = Math.atan2(z, x); const lobe = 1 + Math.cos(ang * 5) * 0.012 * sm(0.2, 0.7, d); p.setXYZ(i, x * lobe, y - sm(0.5, 0, d) * sm(0.55, 0.88, y) * 0.17, z * lobe); }
  geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, phys(T, { coat: 0.5, bump: 0.9 })));
  const lm = leafMat('#3E6B2C', '#6E9E45');
  for (let i = 0; i < 5; i++) { const piv = new THREE.Group(); piv.position.y = 0.7; piv.rotation.y = (i / 5) * Math.PI * 2 + 0.3; const l = leafMesh(0.5, 0.11, lm, 0.12); l.rotation.set(Math.PI / 2 - 0.45, 0, 0); l.position.z = 0.02; piv.add(l); g.add(piv); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.22, 12), stemMat()); st.position.y = 0.8; st.rotation.z = 0.12; g.add(st); return g;
}
function orange() {
  const g = new THREE.Group(); const T = skinTextures('orange'); const geo = new THREE.SphereGeometry(0.92, 96, 72); geo.scale(1, 0.96, 1);
  g.add(new THREE.Mesh(geo, phys(T, { coat: 0.12, bump: 2.2 })));
  const l = leafMesh(0.5, 0.2, leafMat('#2E6B30', '#5FA24B'), 0.2); l.position.set(0, 0.88, 0); l.rotation.set(-1.1, 0.4, 0); g.add(l);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 10), stemMat()); st.position.y = 0.9; g.add(st); return g;
}
function carrot() {
  const g = new THREE.Group(); const T = carrotTextures();
  const body = taperTube([new THREE.Vector3(0, 1.15, 0), new THREE.Vector3(0.04, 0.3, 0), new THREE.Vector3(0.1, -0.5, 0), new THREE.Vector3(0.06, -1.3, 0)], (t) => Math.max(0.01, (0.4 * Math.pow(1 - t, 0.9) + 0.012) * sm(0, 0.05, t) + 0.005), 96, 48);
  g.add(new THREE.Mesh(body, phys(T, { coat: 0.08, bump: 2.5, side: THREE.DoubleSide })));
  const lm = leafMat('#2F7A38', '#5DAE4E');
  for (let i = 0; i < 6; i++) { const piv = new THREE.Group(); piv.position.y = 1.12; piv.rotation.y = (i / 6) * Math.PI * 2; const l = leafMesh(0.95, 0.14, lm, 0.1); l.rotation.x = -0.35 - (i % 3) * 0.12; l.rotation.set(-0.3 - (i % 3) * 0.14, 0, 0); piv.add(l); g.add(piv); }
  return g;
}
function chilli() {
  const g = new THREE.Group(); const T = skinTextures('chilli');
  const body = taperTube([new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.05, 0.4, 0), new THREE.Vector3(0.25, -0.3, 0), new THREE.Vector3(0.6, -0.85, 0), new THREE.Vector3(0.95, -1.05, 0)], (t) => (0.24 * Math.pow(1 - t, 0.7) + 0.012) * sm(0, 0.04, t) + 0.005, 96, 40);
  g.add(new THREE.Mesh(body, phys(T, { coat: 0.9, bump: 0.5, side: THREE.DoubleSide })));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), stemMat()); cap.position.y = 0.98; g.add(cap);
  const stem = taperTube([new THREE.Vector3(0, 0.98, 0), new THREE.Vector3(0.02, 1.25, 0), new THREE.Vector3(0.14, 1.45, 0)], () => 0.05, 12, 12); g.add(new THREE.Mesh(stem, stemMat())); g.position.y = 0.1; return g;
}
function brinjal() {
  const g = new THREE.Group(); const T = skinTextures('brinjal');
  const body = taperTube([new THREE.Vector3(0, 1.1, 0), new THREE.Vector3(0.03, 0.2, 0), new THREE.Vector3(0.12, -0.6, 0), new THREE.Vector3(0.1, -1.1, 0)], (t) => 0.56 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.75) + 0.001, 96, 56);
  g.add(new THREE.Mesh(body, phys(T, { coat: 1, bump: 0.35, side: THREE.DoubleSide })));
  const lm = leafMat('#4C7A2E', '#79A642');
  for (let i = 0; i < 5; i++) { const piv = new THREE.Group(); piv.position.y = 0.95; piv.rotation.y = (i / 5) * Math.PI * 2; const l = leafMesh(0.42, 0.18, lm, 0.15); l.rotation.set(Math.PI / 2 + 0.55, 0, 0); piv.add(l); g.add(piv); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.34, 12), stemMat()); st.position.y = 1.15; g.add(st); g.rotation.z = 0.5; return g;
}
function leaf() { const m = leafMesh(2.2, 0.8, leafMat('#2B7A3A', '#69B85A'), 0.5); m.position.y = -1.1; const g = new THREE.Group(); g.add(m); return g; }
function avocadoHolder(onReady) {
  const holder = new THREE.Group();
  new GLTFLoader().load('/models/avocado.glb', (gltf) => {
    const m = gltf.scene; const box = new THREE.Box3().setFromObject(m); const size = box.getSize(new THREE.Vector3()); const k = 2.1 / Math.max(size.x, size.y, size.z);
    m.scale.setScalar(k); box.setFromObject(m); const c = box.getCenter(new THREE.Vector3()); m.position.sub(c); holder.add(m); onReady?.();
  }, undefined, () => {});
  return holder;
}

export default function HeroScene() {
  const mount = useRef();
  useEffect(() => {
    const el = mount.current; if (!el) return;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const FOV = 24, DIST = 18; const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100); camera.position.set(0, 0, DIST);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.8;

    const bgMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2(0.7, 0.5) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

    const key = new THREE.DirectionalLight('#fff1d6', 2.2); key.position.set(5, 7, 9); scene.add(key); scene.add(new THREE.HemisphereLight('#fff7e6', '#9bbf88', 0.55));
    const rim = new THREE.PointLight('#F2A93B', 30, 20); rim.position.set(-4, -2, 4); scene.add(rim);

    const group = new THREE.Group(); scene.add(group);
    // normalised layouts: [nx, ny] in -1..1 of the visible frustum, + relative size
    const DESK = [[0.55, 0.02, 1.15], [0.82, -0.52, 0.85], [0.3, -0.6, 0.8], [0.86, 0.5, 0.8], [0.62, 0.66, 0.7], [0.24, 0.62, 0.7], [0.95, -0.02, 0.5], [0.2, 0.02, 0.95]];
    const PORT = [[0, 0.46, 1.1], [0.55, 0.15, 0.8], [-0.55, 0.1, 0.78], [0.62, 0.78, 0.7], [-0.4, 0.78, 0.62], [0.05, 0.1, 0.6], [-0.75, 0.48, 0.5], [0.4, 0.62, 0.8]];
    const defs = [tomato(), orange(), carrot(), chilli(), brinjal(), leaf(), leaf(), avocadoHolder()];
    const items = defs.map((obj, i) => { group.add(obj); return { obj, sp: [0.5, 0.7, 0.6, 0.9, 0.4, 0.8, 0.55, 0.45][i], ph: i * 1.7, base: new THREE.Vector3(), s: 1 }; });

    const dust = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 300 }, (_, i) => (i % 3 === 0 ? (Math.random() - 0.5) * 16 : i % 3 === 1 ? (Math.random() - 0.5) * 8 : (Math.random() - 0.5) * 4)), 3)),
      new THREE.PointsMaterial({ color: '#F6D58C', size: 0.04, transparent: true, opacity: 0.8 })
    ); scene.add(dust);

    const st = { mx: 0, my: 0, tx: 0, ty: 0, p: 0, sp: 0, vis: true };
    const layout = () => {
      const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight; const aspect = w / h;
      renderer.setSize(w, h); camera.aspect = aspect; camera.updateProjectionMatrix(); bgMat.uniforms.uRes.value.set(w, h);
      const halfH = Math.tan((FOV * Math.PI) / 360) * DIST, halfW = halfH * aspect; const portrait = aspect < 0.95; const L = portrait ? PORT : DESK;
      const unit = Math.min(halfH, halfW) * (portrait ? 0.3 : 0.27);
      items.forEach((it, i) => { const [nx, ny, k] = L[i]; it.base.set(nx * halfW, ny * halfH, 0); it.s = unit * k; it.obj.scale.setScalar(it.s); });
    };
    layout(); window.addEventListener('resize', layout);
    const onMove = (e) => { const r = el.getBoundingClientRect(); st.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; st.ty = ((e.clientY - r.top) / r.height - 0.5) * 2; };
    window.addEventListener('pointermove', onMove);
    const io = new IntersectionObserver(([e]) => (st.vis = e.isIntersecting), { threshold: 0 }); io.observe(el);
    const trig = ScrollTrigger.create({ trigger: el.parentElement, start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => (st.p = s.progress) });
    const intro = { v: 0 }; const introTween = gsap.to(intro, { v: 1, duration: 1.6, ease: 'power3.out', delay: 0.2 });

    const clock = new THREE.Clock();
    const tick = () => {
      if (!st.vis || document.hidden) return;
      const t = clock.getElapsedTime();
      st.mx += (st.tx - st.mx) * 0.05; st.my += (st.ty - st.my) * 0.05; st.sp += (st.p - st.sp) * 0.08;
      bgMat.uniforms.uTime.value = t; bgMat.uniforms.uMouse.value.set(0.5 + st.mx * 0.5, 0.5 - st.my * 0.5);
      items.forEach((it, i) => {
        const k = intro.v; it.obj.scale.setScalar(it.s * (0.001 + k));
        it.obj.position.set(it.base.x + st.mx * 0.3 * (i % 3 + 1) * 0.4, it.base.y + Math.sin(t * it.sp + it.ph) * 0.18 - st.sp * (1.2 + i * 0.5) - st.my * 0.15, st.sp * 2);
        it.obj.rotation.y = t * 0.3 * it.sp + it.ph + st.sp * 4; it.obj.rotation.x = Math.sin(t * 0.4 + it.ph) * 0.18 + st.my * 0.2 + st.sp * 1.5;
      });
      dust.rotation.y = t * 0.02 + st.mx * 0.1; dust.position.y = st.sp * 3;
      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick); introTween.kill(); trig.kill(); io.disconnect(); window.removeEventListener('resize', layout); window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => { ['map', 'bumpMap', 'roughnessMap'].forEach((k) => m[k]?.dispose()); m.dispose(); }); });
      pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div ref={mount} className="webgl-layer" aria-hidden="true" />;
}
