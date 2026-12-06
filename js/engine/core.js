// 렌더러·장면·카메라. 물감 퀴즈 파티의 core.js에서 연구소 시제품에 필요한 것만 남겼다.
import * as THREE from 'three';
import { RoomEnvironment } from '../../vendor/addons/environments/RoomEnvironment.js';

export const canvas = document.getElementById('gl');
export let renderer, scene, camera, envMap = null;
let quality = 'high';
try { quality = localStorage.getItem('labduo3d.quality') || 'high'; } catch (e) { /* 저장소를 못 써도 그냥 진행 */ }
let pixelScale = 1, slowFrames = 0, fastFrames = 0;

export function low() { return quality === 'low'; }

export function initCore() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !low(), powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !low();
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, 1, 0.12, 200);
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  } catch (e) { envMap = null; }
  resize();
  addEventListener('resize', resize);
}
export function resize() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low() ? 1 : 1.75) * pixelScale);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
// 느린 기기면 해상도를 조금씩 낮추고, 여유가 있으면 되돌린다
export function adaptResolution(frameDt) {
  if (frameDt > 1 / 40) { slowFrames++; fastFrames = 0; } else if (frameDt < 1 / 56) { fastFrames++; slowFrames = Math.max(0, slowFrames - 1); }
  if (slowFrames > 40 && pixelScale > 0.55) { pixelScale = Math.max(0.55, pixelScale - 0.15); slowFrames = 0; resize(); }
  if (fastFrames > 600 && pixelScale < 1) { pixelScale = Math.min(1, pixelScale + 0.1); fastFrames = 0; resize(); }
}

const matCache = new Map();
export function mat(color, { rough = 0.6, metal = 0, emissive = 0, map = null, transparent = false, opacity = 1, side } = {}) {
  const k = [color, rough, metal, emissive, transparent, opacity, side].join('|');
  if (!map && matCache.has(k)) return matCache.get(k);
  let m;
  if (low()) m = new THREE.MeshLambertMaterial({ color, map, transparent, opacity });
  else m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, transparent, opacity, envMap, envMapIntensity: 0.5 });
  if (emissive) { m.emissive = new THREE.Color(color); m.emissiveIntensity = emissive; }
  if (side) m.side = side;
  if (!map) matCache.set(k, m);
  return m;
}
