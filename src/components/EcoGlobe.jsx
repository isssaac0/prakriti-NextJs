'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';

const ll = (lat, lon, r = 1) => { const p = ((90 - lat) * Math.PI) / 180, t = ((lon + 180) * Math.PI) / 180; return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
const CITIES = [[28.6, 77.2], [19.1, 72.9], [12.97, 77.6], [22.6, 88.4], [13.1, 80.3], [26.1, 91.7], [23.0, 72.6], [9.9, 76.3]];
const HUB = [31.3, 75.6];

export default function EcoGlobe() {
  const mount = useRef();
  useEffect(() => {
    const el = mount.current; if (!el) return;
    let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75)); el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50); camera.position.set(0, 0, 4.6);
    const globe = new THREE.Group(); scene.add(globe);
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.985, 64, 48), new THREE.MeshBasicMaterial({ color: '#0A2A1C' })));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.18, 64, 48), new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: 'varying vec3 n; void main(){ n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 n; void main(){ float i=pow(.72-dot(n,vec3(0,0,1.)),3.); gl_FragColor=vec4(.45,.85,.55,1.)*i*1.4; }' }));
    scene.add(glow);
    // dotted landmass (stylised) + dense India
    const pts = [], cols = []; const N = 5200; const c1 = new THREE.Color('#6FBF84'), c2 = new THREE.Color('#F2A93B');
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i; const x = Math.cos(th) * r, z = Math.sin(th) * r;
      const n = Math.sin(x * 3.1 + 1.2) * Math.cos(y * 2.7) + Math.sin(z * 3.7 + x * 2.1) * 0.6 + Math.sin(y * 6 + z * 2) * 0.25;
      if (n > -0.05) { pts.push(x, y, z); cols.push(c1.r, c1.g, c1.b); }
    }
    const india = ll(22, 79);
    for (let i = 0; i < 700; i++) {
      const v = india.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.5)).normalize();
      if (v.angleTo(india) < 0.26) { pts.push(v.x * 1.002, v.y * 1.002, v.z * 1.002); cols.push(c2.r, c2.g, c2.b); }
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    globe.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.014, vertexColors: true, transparent: true, opacity: 0.95 })));
    // hub + city markers + arcs
    const hub = ll(HUB[0], HUB[1], 1.01); const rings = [];
    const mk = (v, s, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), new THREE.MeshBasicMaterial({ color: c })); m.position.copy(v); globe.add(m); return m; };
    mk(hub, 0.028, '#FFD27A');
    CITIES.forEach(([la, lo], i) => {
      const v = ll(la, lo, 1.01); mk(v, 0.017, '#F2A93B');
      const mid = hub.clone().add(v).multiplyScalar(0.5).normalize().multiplyScalar(1.28);
      const curve = new THREE.QuadraticBezierCurve3(hub, mid, v);
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), new THREE.LineBasicMaterial({ color: '#F2A93B', transparent: true, opacity: 0.55 })));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.026, 32), new THREE.MeshBasicMaterial({ color: '#F2A93B', transparent: true, side: THREE.DoubleSide })); ring.position.copy(v); ring.lookAt(v.clone().multiplyScalar(2)); ring.userData.ph = i * 0.7; globe.add(ring); rings.push(ring);
    });
    const base = new THREE.Quaternion().setFromUnitVectors(india.clone().normalize(), new THREE.Vector3(0, 0, 1));
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.25);
    const st = { vis: true, drag: 0, tx: 0 };
    const layout = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    layout(); window.addEventListener('resize', layout);
    const onMove = (e) => { const r = el.getBoundingClientRect(); st.tx = ((e.clientX - r.left) / r.width - 0.5) * 1.2; };
    window.addEventListener('pointermove', onMove);
    const io = new IntersectionObserver(([e]) => (st.vis = e.isIntersecting)); io.observe(el);
    const clock = new THREE.Clock(); const qy = new THREE.Quaternion(); const Y = new THREE.Vector3(0, 1, 0);
    const tick = () => {
      if (!st.vis) return; const t = clock.getElapsedTime(); st.drag += (st.tx - st.drag) * 0.04;
      qy.setFromAxisAngle(Y, Math.sin(t * 0.25) * 0.55 + st.drag); globe.quaternion.copy(qy).multiply(tilt).multiply(base);
      rings.forEach((r) => { const k = (t * 0.6 + r.userData.ph) % 1; r.scale.setScalar(1 + k * 4); r.material.opacity = 1 - k; });
      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); io.disconnect(); window.removeEventListener('resize', layout); window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); }); renderer.dispose(); renderer.domElement.remove(); };
  }, []);
  return <div ref={mount} className="globe-mount" aria-hidden="true" />;
}
