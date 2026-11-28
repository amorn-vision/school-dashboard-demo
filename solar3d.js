import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';

const LAT = 10.49, LON = 99.18;
// plan +Y faces SSW ≈ 211°; north in three.js (x=planX, y=up, z=-planY)
const NORTH = new THREE.Vector3(Math.sin(149 * Math.PI / 180), 0, -Math.cos(149 * Math.PI / 180)).normalize();
const EAST = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), NORTH).normalize();

const rad = Math.PI / 180;
function sunPosition(date, lat, lon) {
  const jd = date.getTime() / 864e5 + 2440587.5, T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
  const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * rad);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos(om * rad);
  const decl = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad));
  const y = Math.tan(eps * rad / 2) ** 2;
  const eot = 4 / rad * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
  const utcMin = (date.getTime() / 6e4) % 1440;
  const tst = ((utcMin + eot + 4 * lon) % 1440 + 1440) % 1440;
  const ha = (tst / 4 < 0 ? tst / 4 + 180 : tst / 4 - 180) * rad;
  const la = lat * rad;
  const cz = Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha);
  const zen = Math.acos(Math.max(-1, Math.min(1, cz)));
  let az = Math.acos(Math.max(-1, Math.min(1, (Math.sin(la) * Math.cos(zen) - Math.sin(decl)) / (Math.cos(la) * Math.sin(zen))))) / rad;
  az = ha > 0 ? (az + 180) % 360 : (540 - az) % 360;
  return { azimuth: az, altitude: 90 - zen / rad };
}
function dateAtHour(h) {
  const t = new Date(Date.now() + 7 * 3600e3);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - 7 * 3600e3 + h * 3600e3);
}
function css(n, fb) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || fb; }
function sunDir(az, el) {
  const a = az * rad, e = el * rad, c = Math.cos(e);
  return NORTH.clone().multiplyScalar(Math.cos(a) * c)
    .add(EAST.clone().multiplyScalar(Math.sin(a) * c))
    .add(new THREE.Vector3(0, Math.sin(e), 0));
}

let renderer, scene, camera, controls, sunLight, hemi, amb, fill, sunMesh, arcGroup, origin, arcR = 70;
let ready = false, visible = false, hour = 12, raf = 0, container, hud, root;

function applyTheme() {
  if (!scene) return;
  const bg = css('--sky', '#0b1424');
  scene.background = new THREE.Color(bg);
  const hemiSky = css('--hemi-sky', '#fff8f0');
  const hemiGnd = css('--hemi-gnd', '#8aa07a');
  hemi.color.set(hemiSky); hemi.groundColor.set(hemiGnd);
  amb.intensity = parseFloat(css('--amb-i', '0.7')) || 0.7;
  fill.intensity = parseFloat(css('--fill-i', '0.5')) || 0.5;
  fill.color.set(css('--fill', '#ffffff'));
  if (arcGroup) arcGroup.traverse(o => {
    if (o.material && o.userData.kind === 'arc') o.material.color.set(css('--arc', '#fbbf24'));
    if (o.material && o.userData.kind === 'end') o.material.color.set(css('--sun', '#ff8a3d'));
    if (o.material && o.userData.kind === 'n') o.material.color.set(css('--north', '#60a5fa'));
  });
  requestRender();
}

function requestRender() {
  if (!visible || !ready || raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    controls?.update();
    renderer.render(scene, camera);
  });
}

function resize() {
  if (!container || !renderer) return;
  const w = container.clientWidth, h = Math.max(1, container.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  requestRender();
}

function buildArc(dayHour) {
  if (!arcGroup || !origin) return;
  // rebuild path for this calendar day
  const pts = [];
  let rise = null, set = null;
  for (let m = 0; m <= 24 * 60; m += 4) {
    const p = sunPosition(dateAtHour(m / 60), LAT, LON);
    if (p.altitude > -0.4) {
      pts.push(origin.clone().addScaledVector(sunDir(p.azimuth, Math.max(p.altitude, 0)), arcR));
      if (rise == null) rise = m;
      set = m;
    }
  }
  while (arcGroup.children.length) {
    const c = arcGroup.children.pop();
    c.geometry?.dispose(); c.material?.dispose();
  }
  if (pts.length > 1) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 80, 0.45, 6, false),
      new THREE.MeshBasicMaterial({ color: css('--arc', '#fbbf24'), transparent: true, opacity: 0.85 })
    );
    tube.userData.kind = 'arc';
    arcGroup.add(tube);
  }
  for (const m of [rise, set]) {
    if (m == null) continue;
    const p = sunPosition(dateAtHour(m / 60), LAT, LON);
    const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ color: css('--sun', '#ff8a3d') }));
    d.position.copy(origin).addScaledVector(sunDir(p.azimuth, 0), arcR);
    d.userData.kind = 'end';
    arcGroup.add(d);
  }
  // North arrow on ground
  const nLen = arcR * 0.28;
  const nStart = origin.clone().add(new THREE.Vector3(0, 0.4, 0));
  const nEnd = nStart.clone().addScaledVector(NORTH, nLen);
  const nGeo = new THREE.BufferGeometry().setFromPoints([nStart, nEnd]);
  const nLine = new THREE.Line(nGeo, new THREE.LineBasicMaterial({ color: css('--north', '#60a5fa') }));
  nLine.userData.kind = 'n';
  arcGroup.add(nLine);
  const nHead = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 8), new THREE.MeshBasicMaterial({ color: css('--north', '#60a5fa') }));
  nHead.position.copy(nEnd);
  nHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), NORTH);
  nHead.userData.kind = 'n';
  arcGroup.add(nHead);
}

function updateSun(h) {
  hour = h;
  if (!sunMesh || !origin) return;
  const p = sunPosition(dateAtHour(h), LAT, LON);
  const up = p.altitude > 0;
  sunMesh.visible = up;
  if (up) {
    const dir = sunDir(p.azimuth, p.altitude);
    sunMesh.position.copy(origin).addScaledVector(dir, arcR);
    sunLight.position.copy(origin).addScaledVector(dir, arcR * 1.6);
    sunLight.intensity = 0.7 + 1.6 * Math.min(1, p.altitude / 40);
    sunLight.color.setHex(p.altitude < 12 ? 0xffd2a0 : 0xfff6e8);
  } else {
    sunLight.position.set(origin.x - 30, 60, origin.z + 35);
    sunLight.intensity = 0.28;
    sunLight.color.setHex(0x9fb4ff);
  }
  if (hud) {
    const hh = String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const side = !up ? 'ตกแล้ว' : (p.azimuth > 90 && p.azimuth < 270 ? 'อ้อมทิศใต้' : 'อ้อมทิศเหนือ');
    hud.innerHTML = up
      ? `<b>☀ ${hh} น.</b> · มุมสูง ${p.altitude.toFixed(0)}° · ทิศ ${p.azimuth.toFixed(0)}° (${side}) · ชุมพร 10.49°N 99.18°E`
      : `<b>${hh} น.</b> · ดวงอาทิตย์ตกแล้ว · ชุมพร 10.49°N 99.18°E`;
  }
  requestRender();
}

function curH(){ return (typeof window!=='undefined' && window.__solarH!=null) ? window.__solarH : hour; }
async function setup() {
  if (scene) return;
  scene = new THREE.Scene();
  hemi = new THREE.HemisphereLight(0xfff8f0, 0x8aa07a, 1.15);
  amb = new THREE.AmbientLight(0xffffff, 0.7);
  fill = new THREE.DirectionalLight(0xffffff, 0.5);
  sunLight = new THREE.DirectionalLight(0xfff1dc, 1.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunLight.shadow.camera, { left: -80, right: 80, top: 50, bottom: -50, near: 1, far: 260 });
  sunLight.shadow.bias = -0.0008;
  scene.add(hemi, amb, fill, sunLight, sunLight.target);

  camera = new THREE.PerspectiveCamera(32, 2.8, 0.5, 800);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;border-radius:8px';
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 40;
  controls.maxDistance = 220;
  controls.addEventListener('change', requestRender);

  const gltf = await new GLTFLoader().loadAsync('assets/models/school.glb');
  root = gltf.scene;
  root.traverse(o => {
    if (!o.isMesh) return;
    const n = o.name || '';
    if (n.startsWith('DEV_')) { o.visible = false; return; }
    o.castShadow = n !== 'ground';
    o.receiveShadow = true;
    if (n.startsWith('PV_') && o.material) {
      o.material.emissive = new THREE.Color(0x1b3a8a);
      o.material.emissiveIntensity = 0.25;
      o.material.metalness = 0.35;
      o.material.roughness = 0.35;
    }
  });
  scene.add(root);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3(); box.getSize(size);
  const ctr = new THREE.Vector3(); box.getCenter(ctr);
  origin = new THREE.Vector3(ctr.x, box.min.y, ctr.z);
  arcR = Math.max(size.x, size.z) * 0.72;
  sunLight.target.position.copy(ctr);
  fill.position.set(ctr.x + 40, 40, ctr.z - 40);

  arcGroup = new THREE.Group();
  scene.add(arcGroup);
  buildArc(hour);

  sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xffcc33 })
  );
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffee88, transparent: true, opacity: 0.28 })
  );
  glow.scale.setScalar(2.4);
  sunMesh.add(glow);
  scene.add(sunMesh);

  const dir = new THREE.Vector3(-0.55, 0.48, 0.68).normalize();
  const dist = Math.max(size.x, size.z) * 1.55;
  camera.position.copy(ctr).addScaledVector(dir, dist);
  camera.position.y = Math.max(camera.position.y, ctr.y + 28);
  controls.target.copy(ctr);
  controls.update();

  applyTheme();
  updateSun(curH());
  ready = true;
  container.dataset.ready = '1';
  window.dispatchEvent(new Event('solar3d-ready'));
  resize();
  requestRender();
}

function init(el, hudEl) {
  container = el; hud = hudEl;
  return setup().catch(err => {
    console.error(err);
    if (container) container.innerHTML = '<div style="padding:16px;color:var(--dim);font-size:13px">โหลดโมเดล 3D ไม่สำเร็จ</div>';
  });
}
function show() { visible = true; container.style.display = 'block'; resize(); if (!scene) init(container, hud); else { applyTheme(); updateSun(curH()); requestRender(); } }
function hide() { visible = false; if (container) container.style.display = 'none'; }
function setTime(h) { if (Math.abs(h - hour) > 0.01) updateSun(h); else if (visible) requestRender(); }

window.Solar3D = { init, show, hide, setTime, applyTheme, get ready() { return ready; } };
if (document.getElementById('solar3d')) {
  init(document.getElementById('solar3d'), document.getElementById('solar3dHud'));
  new ResizeObserver(resize).observe(document.getElementById('solar3d'));
}
