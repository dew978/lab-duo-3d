// 방을 짓는 부품 모음: 상자 벽, 발판, 문, 신호선, 추, 글자판, 안내.
// 지금 열려 있는 방의 물리 세계와 그림 묶음은 R에 들어 있다(main.js가 방을 바꿀 때 채운다).
import * as THREE from 'three';
import { mat, low } from './engine/core.js';
import { knock } from './engine/physics.js';
import { motion } from './motion.js';

export const COL = { a: '#ff9a3c', b: '#4aa8ff', ok: '#35e0a1', idle: '#56626e', bad: '#ff5d6c', teal: '#2fd6c3' };
export const SHAPES = [['●', '#ff6b81'], ['▲', '#ffc93c'], ['■', '#4aa8ff'], ['★', '#35e0a1']];
export const NAMES = ['A 연구원', 'B 연구원'];
// mirror: 짝의 기기(판정은 방장이 하고 여기서는 받아서 보여 주기만 한다). emit: 짝에게 보내기. remote: 짝이 조종하는 연구원 번호(-1이면 없음). rand: 두 기기가 같은 방을 짓게 하는 난수
export const R = { world: null, group: null, cubes: [], killY: -50, room: null, stage: -1, wrong: 0, t: 0, cleared: false, onFinish: null, mirror: false, emit: null, remote: -1, rand: Math.random, seed: 1, study: { key: '5-1', units: [] } };
export const chars = [];          // [{ fig, body, yaw, pitch, camY }]
export const $ = s => document.querySelector(s);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 씨앗이 같으면 같은 수가 나오는 난수
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const FONT = 'Pretendard, "Malgun Gothic", sans-serif';

// ---- 소리 ----
const sounds = {};
export const audio = { muted: false };
try { audio.muted = localStorage.getItem('banban.muted') === '1'; } catch (e) { /* 저장소를 못 써도 진행 */ }
export function setMuted(v) { audio.muted = !!v; try { localStorage.setItem('banban.muted', v ? '1' : '0'); } catch (e) { /* 저장 못 해도 진행 */ } if (bgm) { if (v) bgm.pause(); else bgm.play().catch(() => {}); } }
export function sfx(name, vol = 0.7) {
  if (audio.muted) return;
  try { const a = (sounds[name] ||= new Audio(`assets/audio/${name}.mp3`)).cloneNode(); a.volume = vol; a.play().catch(() => {}); } catch (e) { /* 소리가 없어도 진행 */ }
}
// 배경 음악: 두 곡을 번갈아 끝없이 튼다. 첫 곡은 무작위, 곡이 끝나면 다른 곡. 못 읽는 곡은 건너뛰고, 둘 다 못 읽으면 조용히 멈춘다.
const BGM = ['assets/audio/bgm_1.mp3', 'assets/audio/bgm_2.mp3'];
let bgm = null, bgmAt = 0, bgmFails = 0;
function playBgm(i) {
  bgmAt = i % BGM.length;
  try {
    const a = bgm = new Audio(BGM[bgmAt]); a.volume = 0.25;
    a.addEventListener('playing', () => { bgmFails = 0; });
    a.addEventListener('ended', () => { if (bgm === a) playBgm(bgmAt + 1); });
    a.addEventListener('error', () => { if (bgm === a && ++bgmFails < BGM.length) playBgm(bgmAt + 1); });
    if (!audio.muted) a.play().catch(() => {});
  } catch (e) { /* 소리가 없어도 진행 */ }
}
export function startBgm() { if (bgm) return; playBgm(Math.floor(Math.random() * BGM.length)); }

// ---- 글자 그림: ⟦1/4⟧, ⟦2 1/3⟧ 같은 표기는 세로 분수로 그린다 ----
function tokens(str) {
  const out = [], re = /⟦(?:(\d+) )?(\d+)\/(\d+)⟧/g;
  const text = s => s.split(/(\s+)/).forEach(w => { if (w) out.push(/^\s+$/.test(w) ? { sp: 1 } : { t: w }); });
  let i = 0, m;
  while ((m = re.exec(str))) { text(str.slice(i, m.index)); out.push({ w: m[1], n: m[2], d: m[3] }); i = re.lastIndex; }
  text(str.slice(i));
  return out;
}
function layout(x, toks, size, maxW) {
  const big = `800 ${size}px ${FONT}`, small = size * 0.82;
  x.font = big;
  for (const k of toks) {
    if (k.sp) k.width = size * 0.3;
    else if (k.t) k.width = x.measureText(k.t).width;
    else {
      k.ww = k.w ? x.measureText(k.w).width + size * 0.12 : 0;
      x.font = `800 ${small}px ${FONT}`;
      k.fw = Math.max(x.measureText(k.n).width, x.measureText(k.d).width) + size * 0.24;
      x.font = big;
      k.width = k.ww + k.fw + size * 0.1;
    }
  }
  const lines = []; let cur = { toks: [], w: 0, frac: false };
  for (const k of toks) {
    if (cur.w + k.width > maxW && cur.toks.length && !k.sp) { lines.push(cur); cur = { toks: [], w: 0, frac: false }; }
    if (k.sp && !cur.toks.length) continue;
    cur.toks.push(k); cur.w += k.width; if (k.n) cur.frac = true;
  }
  if (cur.toks.length) lines.push(cur);
  for (const l of lines) { while (l.toks.length && l.toks.at(-1).sp) l.w -= l.toks.pop().width; l.h = size * (l.frac ? 2.25 : 1.3); }
  return { lines, h: lines.reduce((a, l) => a + l.h, 0), w: Math.max(0, ...lines.map(l => l.w)) };
}
// 상자(cx, cy 가운데, maxW × maxH) 안에 들어가는 가장 큰 글자로 그린다
export function drawRich(x, str, cx, cy, maxW, maxH, size, color) {
  const toks = tokens(String(str)); let L;
  for (; size > 14; size -= 3) { L = layout(x, toks, size, maxW); if (L.h <= maxH && L.w <= maxW) break; }
  const small = size * 0.82;
  x.fillStyle = color; x.strokeStyle = color; x.textBaseline = 'middle'; x.textAlign = 'left';
  let y = cy - L.h / 2;
  for (const l of L.lines) {
    let px = cx - l.w / 2; const my = y + l.h / 2;
    for (const k of l.toks) {
      x.font = `800 ${size}px ${FONT}`;
      if (k.t) x.fillText(k.t, px, my + size * 0.04);
      else if (k.n) {
        if (k.w) x.fillText(k.w, px, my + size * 0.04);
        const fx = px + k.ww + k.fw / 2;
        x.font = `800 ${small}px ${FONT}`; x.textAlign = 'center';
        x.fillText(k.n, fx, my - small * 0.6); x.fillText(k.d, fx, my + small * 0.68);
        x.lineWidth = Math.max(2, size * 0.07); x.beginPath(); x.moveTo(fx - k.fw / 2 + 2, my); x.lineTo(fx + k.fw / 2 - 2, my); x.stroke();
        x.textAlign = 'left';
      }
      px += k.width;
    }
    y += l.h;
  }
}
export function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { c, x: c.getContext('2d'), t };
}
// 벽에 거는 글자판. rotY: 0이면 +Z를 본다. draw(x, w, h)로 그리고 board.redraw()로 다시 그린다
export function board(px, py, pz, w, h, rotY, draw, { res = 160, frame = true } = {}) {
  const cw = Math.round(w * res), ch = Math.round(h * res), tex = canvasTex(cw, ch);
  const g = new THREE.Group(); g.position.set(px, py, pz); g.rotation.y = rotY; R.group.add(g);
  if (frame) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.1), M.trim); f.position.z = -0.03; g.add(f); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex.t })); m.position.z = 0.03; g.add(m);
  const b = { group: g, mesh: m, draw, redraw(...a) { tex.x.clearRect(0, 0, cw, ch); b.draw(tex.x, cw, ch, ...a); tex.t.needsUpdate = true; } };
  b.redraw();
  return b;
}
// 글자판 바탕: 어두운 화면 + 위쪽 작은 제목
export function screenBg(x, w, h, title, color = '#0f1a23') {
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  if (title) { x.fillStyle = COL.teal; x.font = `800 ${Math.round(h * 0.12)}px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(title, h * 0.11, h * 0.15); }
}

// ---- 재료 ----
function panelTex(bg, seam, dot) {
  const { x, t } = canvasTex(256, 256);
  x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = seam; x.lineWidth = 5; x.strokeRect(2.5, 2.5, 251, 251);
  if (dot) { x.fillStyle = dot; for (const [px, py] of [[20, 20], [236, 20], [20, 236], [236, 236]]) { x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); } }
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
// 면 크기만큼 무늬가 반복되는 상자 (무늬 한 장 = tile 미터)
function tiledBox(sx, sy, sz, tile = 2) {
  const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  return g;
}
export let M = null;          // 재질 모음
export function initKit() {
  M = {
    wall: mat('#ffffff', { map: panelTex('#e6ebee', '#c3ccd3', '#aeb9c2'), rough: 0.7 }),
    floor: mat('#ffffff', { map: panelTex('#3d4753', '#2c343e'), rough: 0.55 }),
    ledge: mat('#ffffff', { map: panelTex('#cfd7dc', '#aab5bd'), rough: 0.65 }),
    pit: mat('#151c24', { rough: 0.9 }),
    trim: mat('#2a323c', { rough: 0.5, metal: 0.3 }),
    steel: mat('#566270', { rough: 0.4, metal: 0.5 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#f4fbff' }),
    glass: new THREE.MeshStandardMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0, depthWrite: false, side: THREE.DoubleSide }),
  };
}
export const glow = color => new THREE.MeshBasicMaterial({ color });

// 직육면체 한 덩이: 그림 + 충돌체. cam:false면 카메라가 통과한다
export function block(x0, x1, y0, y1, z0, z1, material, { solid = true, cast = false, receive = true, tile = 2, cam = true } = {}) {
  const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
  const mesh = new THREE.Mesh(material.map ? tiledBox(sx, sy, sz, tile) : new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  mesh.castShadow = cast && !low(); mesh.receiveShadow = receive;
  R.group.add(mesh);
  const s = solid ? R.world.add({ kind: 'box', x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, hx: sx / 2, hy: sy / 2, hz: sz / 2, cam }) : null;
  return { mesh, solid: s };
}
// 유리벽: 지나갈 수 없지만 보이고, 카메라는 통과한다
export const glass = (x0, x1, y0, y1, z0, z1) => { const b = block(x0, x1, y0, y1, z0, z1, M.glass, { cam: false, receive: false }); b.mesh.renderOrder = 5; return b; };
export function lamp(x, y, z, w, d) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), M.lamp); l.position.set(x, y - 0.02, z); R.group.add(l); }

// 발판에서 장치까지 바닥에 그은 신호선 (켜지면 색이 들어온다)
export function wire(pts, y, color) {
  const m = glow(COL.idle);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const s = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(bx - ax) + 0.14, 0.02, Math.abs(bz - az) + 0.14), m);
    s.position.set((ax + bx) / 2, y + 0.012, (az + bz) / 2); R.group.add(s);
  }
  return { set(on) { m.color.set(on ? color : COL.idle); } };
}
// 발판. label은 윗면에 쓰는 글자, labelRot 0이면 -Z를 보고 설 때 바로 읽힌다(+X를 볼 때는 -π/2, -X를 볼 때는 π/2)
export function makePlate(x, y, z, size, color, label, labelRot = 0) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(size + 0.3, 0.05, size + 0.3), M.trim);
  base.position.set(x, y + 0.025, z); base.receiveShadow = true; R.group.add(base);
  const topM = low() ? new THREE.MeshLambertMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: 0.25 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(size, 0.1, size), topM);
  top.position.set(x, y + 0.08, z); top.receiveShadow = true; R.group.add(top);
  const p = { x, y, z, half: size / 2, top, topM, color, pressed: false, by: null, k: 0, both: false };
  if (label !== undefined && label !== null) {
    p.tex = canvasTex(256, 256);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.82, size * 0.82).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: p.tex.t, transparent: true }));
    lb.position.y = 0.052; lb.rotation.y = labelRot; top.add(lb);
    p.setLabel = text => { const { x: c, t } = p.tex; c.clearRect(0, 0, 256, 256); drawRich(c, text, 128, 128, 236, 236, 150, 'rgba(20,32,43,.88)'); t.needsUpdate = true; };
    p.setLabel(label);
  }
  return p;
}
const onPlate = (p, b) => b.grounded && Math.abs(b.y - p.y) < 0.3 && Math.abs(b.x - p.x) < p.half + 0.1 && Math.abs(b.z - p.z) < p.half + 0.1;
const cubeOn = p => R.cubes.some(c => !c.carrier && Math.abs(c.s.y - 0.45 - p.y) < 0.3 && Math.abs(c.s.x - p.x) < p.half + 0.25 && Math.abs(c.s.z - p.z) < p.half + 0.25);
// 발판 상태를 고친다. 연구원이 방금 올라섰으면 true (추로 눌린 것은 세지 않는다)
export function updatePlate(p, dt, withCube = true) {
  const was = p.pressed, wasBy = p.by;
  const on = chars.filter(c => onPlate(p, c.body));
  p.by = on[0] || null; p.both = on.length === 2;
  p.pressed = !!p.by || (withCube && cubeOn(p));
  if (p.pressed !== was) sfx('plate', p.pressed ? 0.6 : 0.3);
  p.k += ((p.pressed ? 1 : 0) - p.k) * Math.min(1, dt * 14);
  p.top.position.y = p.y + 0.08 - p.k * 0.055;
  if (p.topM.emissive) p.topM.emissiveIntensity = 0.25 + p.k * 0.9;
  return !!p.by && !wasBy;
}
// 위로 열리는 문 (z 방향을 막는 판)
export function makeDoor(x0, x1, y0, y1, z, color) {
  const d = block(x0, x1, y0, y1, z - 0.15, z + 0.15, mat('#3b4652', { rough: 0.45, metal: 0.4 }));
  const stripe = glow(color);
  for (const dz of [-0.16, 0.16]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.5, 0.22), stripe);
    s.position.set(0, (y1 - y0) * 0.18, dz); if (dz < 0) s.rotation.y = Math.PI; d.mesh.add(s);
  }
  return { ...d, y0, h: y1 - y0, open: 0, want: false, x0, x1, z, stripe, color };
}
export function updateDoor(d, dt) {
  // 닫히는 문 밑에 누가 있으면 다 지나갈 때까지 기다린다
  const under = chars.some(c => c.body.x > d.x0 - 0.5 && c.body.x < d.x1 + 0.5 && Math.abs(c.body.z - d.z) < 0.75 && c.body.y < d.y0 + d.h && c.body.y > d.y0 - 1.3);
  const want = d.want || (under && d.open > 0.3);
  if (want !== !!d.wasWant) { sfx('door', 0.6); d.wasWant = want; }
  d.open = clamp(d.open + (want ? 1 : -1) * dt * 2.6, 0, 1);
  const e = d.open * d.open * (3 - 2 * d.open);
  d.mesh.position.y = d.y0 + d.h / 2 + e * d.h * 0.94;
  d.solid.enabled = d.open < 0.55;
  d.stripe.color.set(d.want ? COL.ok : d.color);
}
// 뒷벽(z = zWall, -Z 쪽) 문 너머의 나가는 칸. 초록 바닥까지 가면 통과다
export function alcove(cx, y, zWall, w = 4.2, depth = 4.4, h = 3.4) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z1 = zWall, z0 = zWall - depth;
  block(x0, x1, y - 1, y, z0, z1, M.ledge);
  block(x0 - 0.3, x0, y, y + h, z0, z1, M.wall); block(x1, x1 + 0.3, y, y + h, z0, z1, M.wall);
  block(x0 - 0.3, x1 + 0.3, y, y + h, z0 - 0.3, z0, M.wall); block(x0 - 0.3, x1 + 0.3, y + h, y + h + 0.3, z0 - 0.3, z1, M.wall);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.8, depth - 1.6).rotateX(-Math.PI / 2), glow(COL.ok)); g.position.set(cx, y + 0.02, z0 + depth / 2 - 0.4); R.group.add(g);
  lamp(cx, y + h, z0 + depth / 2, w - 1.8, 0.6);
  return { z: zWall - 1.1 };          // 이 선을 넘으면 나간 것
}
// 추 (들고 옮길 수 있는 상자)
let cubeTex = null;
export function makeCube(x, y, z) {
  if (!cubeTex) {
    const ct = canvasTex(256, 256), c = ct.x;
    c.fillStyle = '#ffb347'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#8a4b00'; c.lineWidth = 16; c.strokeRect(8, 8, 240, 240);
    c.fillStyle = '#8a4b00'; c.font = `800 120px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('추', 128, 136);
    cubeTex = ct.t;
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat('#ffffff', { map: cubeTex, rough: 0.5 })); mesh.castShadow = !low(); mesh.receiveShadow = true;
  mesh.position.set(x, y + 0.45, z); R.group.add(mesh);
  const cube = { mesh, carrier: null, vy: 0, s: R.world.add({ kind: 'box', x, y: y + 0.45, z, hx: 0.45, hy: 0.45, hz: 0.45, cam: false, cube: true }) };
  R.cubes.push(cube);
  return cube;
}

// ---- 안내 ----
// 모아의 말풍선. 시간이 지나면 접히고, 모아를 누르면 지금 단계의 안내가 다시 나온다
let sayTimer = 0, hint = '';
export function say(text, sec = 9) {
  const el = $('#say'), fresh = !el.classList.contains('on');
  el.querySelector('span').textContent = text; el.classList.add('on'); sayTimer = sec; motion.bubble(el, fresh);
}
export function tickSay(dt) {
  if (sayTimer <= 0) return;
  sayTimer -= dt;
  if (sayTimer <= 0) { const el = $('#say'); motion.bubbleOut(el).then(() => { if (sayTimer <= 0) el.classList.remove('on'); }); }
}
export function hintAgain() { if (hint) say(hint, 12); }
// 방의 단계: 뒤로는 가지 않는다
export function stage(n, fromNet = false) {
  if (n <= R.stage || (R.mirror && !fromNet)) return;
  R.stage = n; const [goal, text] = R.room.stages[n], el = $('#goal');
  el.querySelector('span').textContent = goal; el.querySelector('em').textContent = `${n + 1}/${R.room.stages.length}`; motion.goal(el);
  hint = text; say(text, 12); if (n) sfx('next', 0.5);
}
// 둘 다에게 보이는 안내
export function tell(text, sec = 6) { say(text, sec); R.emit?.({ t: 'say', text, sec }); }
export function wrongAnswer(text) { R.wrong++; sfx('wrong'); R.emit?.({ t: 'fx', n: 'wrong' }); if (text) tell(text, 6); }
export function right() { sfx('right'); R.emit?.({ t: 'fx', n: 'right' }); }
// 튕겨 내기: 짝이 조종하는 연구원이면 짝의 기기에서 튕기게 알린다
export function knockChar(c, ix, iy, iz, t) { if (chars.indexOf(c) === R.remote) R.emit?.({ t: 'k', v: [ix, iy, iz, t] }); else knock(c.body, ix, iy, iz, t); }
export function finish(fromNet = false) { if (R.cleared || (R.mirror && !fromNet)) return; R.cleared = true; R.onFinish?.(); }

// ---- 문제: 방장이 고른 학기·단원에서 낸다 ----
export function makeQuestion() {
  let q = null;
  try { q = window.CURR.makeStudyQuestion({ subject: 'math', key: R.study.key, units: R.study.units }, 1); } catch (e) { q = null; }
  if (!q || !q.choices?.length) q = { q: '12와 18의 최소공배수는?', choices: ['36', '6', '72', '216'], answer: 0 };
  return { q: q.q, choices: q.choices.slice(0, 4), answer: q.answer };
}

// ---- 네모난 방 한 칸: 바닥·벽·천장·등, 뒷벽(-Z)의 나가는 문과 그 너머 칸 ----
export function shell(x0, x1, z0, z1, h, doorXs = [0]) {
  const W = M.wall;
  block(x0 - 0.6, x1 + 0.6, -1, 0, z0 - 0.6, z1 + 0.6, M.floor);
  block(x0 - 0.6, x0, 0, h, z0 - 0.6, z1 + 0.6, W); block(x1, x1 + 0.6, 0, h, z0 - 0.6, z1 + 0.6, W);
  block(x0 - 0.6, x1 + 0.6, 0, h, z1, z1 + 0.6, W); block(x0 - 0.6, x1 + 0.6, h, h + 0.3, z0 - 0.6, z1 + 0.6, W);
  let cur = x0 - 0.6; const doors = []; let goalZ = 0;
  for (const cx of [...doorXs].sort((a, b) => a - b)) {
    block(cur, cx - 1.1, 0, h, z0 - 0.6, z0, W); block(cx - 1.1, cx + 1.1, 3, h, z0 - 0.6, z0, W); cur = cx + 1.1;
    doors.push(makeDoor(cx - 1.1, cx + 1.1, 0, 3, z0 - 0.3, COL.ok)); goalZ = alcove(cx, 0, z0 - 0.6, 3.6).z;
  }
  block(cur, x1 + 0.6, 0, h, z0 - 0.6, z0, W);
  const nx = Math.max(1, Math.round((x1 - x0) / 9)), nz = Math.max(1, Math.round((z1 - z0) / 8));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) lamp(x0 + (x1 - x0) * (i + 0.5) / nx, h, z0 + (z1 - z0) * (j + 0.5) / nz, 4, 0.8);
  return { doors, goalZ };
}
// 나가는 문을 열고, 둘 다 나갔는지 본다
export function exits(ex, open, dt) {
  for (const d of ex.doors) { d.want = open; updateDoor(d, dt); }
  if (chars.every(c => c.body.z < ex.goalZ)) finish();
}
// 머리 위에 뜨는 이름표(늘 카메라를 본다). set(text)로 글을 바꾼다
export function floatTag(x, y, z, w = 4.2) {
  const tex = canvasTex(768, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.t, transparent: true, depthTest: false }));
  s.scale.set(w, w / 6, 1); s.position.set(x, y, z); s.renderOrder = 10; R.group.add(s);
  return { sprite: s, set(text) { const c = tex.x; c.clearRect(0, 0, 768, 128); c.fillStyle = 'rgba(15,26,35,.88)'; c.beginPath(); c.roundRect(4, 4, 760, 120, 30); c.fill(); drawRich(c, text, 384, 66, 720, 100, 62, '#ffffff'); tex.t.needsUpdate = true; } };
}
