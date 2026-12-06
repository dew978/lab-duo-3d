// 반반 연구소: 어깨 뒤 시점(TPS)의 2인 협동 수학 퍼즐. 혼자 할 때는 두 연구원을 번갈아 조종한다.
// 방은 js/rooms/에 하나씩 있고, 엔진(캐릭터·물리)은 물감 퀴즈 파티에서 가져왔다.
import * as THREE from 'three';
import { initCore, renderer, scene, camera, low, adaptResolution } from './engine/core.js';
import { loadManifest } from './engine/assets.js';
import { Figure, FIG_H } from './engine/figure.js';
import { World, makeBody, stepBody, collideBodies, knock, P } from './engine/physics.js';
import { input, moveVector, consumeEdges, consumeLook, initInput, releasePointer } from './input.js';
import { R, NAMES, chars, $, clamp, initKit, sfx, startBgm, say, tickSay, stage, finish, hintAgain, audio, setMuted } from './kit.js';
import { motion } from './motion.js';
import { net, newCode } from './net.js';
import room1 from './rooms/room1.js';
import room2 from './rooms/room2.js';
import room3 from './rooms/room3.js';
import half from './rooms/half.js';
import fence from './rooms/fence.js';
import mirror from './rooms/mirror.js';
import solid from './rooms/solid.js';
import mix from './rooms/mix.js';
import bridge from './rooms/bridge.js';
import vault from './rooms/vault.js';
import stairs from './rooms/stairs.js';
import belt from './rooms/belt.js';

// 모든 방. unit이 없는 방은 어느 단원의 문제든 쓰고, 있는 방은 그 단원을 배운 뒤에만 나온다
const ALL = [room1, room2, half, fence, mirror, solid, room3, mix, bridge, vault, stairs, belt];
let ROOMS = ALL;          // 이번에 뽑은 코스
const study = { key: '5-1', units: [] };
try { const s = JSON.parse(localStorage.getItem('banban.study')); if (window.CURR.MATH[s.key]) { study.key = s.key; study.units = s.units.filter(u => window.CURR.MATH[s.key].some(x => x.name === u)); } } catch (e) { /* 처음이면 5-1 */ }
// 나올 수 있는 방: 앞 학기에 배운 단원의 방은 늘 나오고, 지금 학기의 방은 고른 단원에 들어 있을 때만 나온다
const courseOf = st => ALL.filter(r => !r.unit || r.unit.key < st.key || (r.unit.key === st.key && (!st.units.length || st.units.includes(r.unit.name))));
// 코스 뽑기(방장 기기에서만): 단원 없는 방 3개 + 단원 방 최대 3개(지금 학기 방 먼저, 그다음 앞 학기)를 섞는다. avoid는 방금 한 방(첫 방으로 오지 않게)
const mixUp = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function drawCourse(st, avoid = null) {
  const ok = courseOf(st), gen = mixUp(ok.filter(r => !r.unit)).slice(0, 3);
  const units = [...mixUp(ok.filter(r => r.unit && r.unit.key === st.key)), ...mixUp(ok.filter(r => r.unit && r.unit.key < st.key))].slice(0, 3);
  const list = mixUp([...gen, ...units]).slice(0, 6);
  if (avoid && list.length > 1 && list[0].id === avoid) { const k = 1 + Math.floor(Math.random() * (list.length - 1)); [list[0], list[k]] = [list[k], list[0]]; }
  return list;
}
const no = i => String(i + 1).padStart(2, '0');
// 실내 퍼즐에 맞게 파티 게임보다 느리고 낮게 뛴다
P.speed = 5.2; P.jumpV = 8.4; P.accelG = 46;
// 발판 끝을 막 벗어난 뒤에도(코요테 타임), 땅에 닿기 조금 전에 눌러도(점프 버퍼링) 점프가 된다. 초등학생에게 맞춰 조금 넉넉하게
P.coyote = 0.16; P.buffer = 0.2;
const STEP = 1 / 60;
const CAM = { dist: 3.9, side: 1.15, up: 1.5, sens: 0.0032, minPitch: -0.45, maxPitch: 1.15 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const G = { active: 0, room: 0, started: false, me: 0, seed: 1, tick: 0, busy: false };      // me: 내가 조종하는 연구원(방장 0, 짝 1)
const r2 = v => Math.round(v * 100) / 100;
// 씨앗이 같으면 같은 수가 나오는 난수: 두 기기가 같은 방을 짓는다
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let sun = null;

// ---- 방 바꾸기 ----
function loadRoom(i, seed = Math.floor(Math.random() * 1e9)) {
  if (R.group) { scene.remove(R.group); R.group.traverse(o => { o.geometry?.dispose?.(); }); }
  for (const c of chars) c.fig.carry = false;
  G.room = i; G.seed = seed; G.active = net.on ? G.me : 0;
  Object.assign(R, { world: new World(), group: new THREE.Group(), cubes: [], killY: -50, room: ROOMS[i], stage: -1, wrong: 0, t: 0, cleared: false, onFinish,
    mirror: net.mode === 'guest', emit: net.on ? o => net.send(o) : null, remote: net.on ? 1 - G.me : -1, rand: rng(seed), seed, study });
  scene.add(R.group);
  R.room.build();
  chars.forEach((c, k) => {
    const [x, y, z] = R.room.spawns[k];
    c.body = makeBody(x, y, z); c.net = null; c.yaw = R.room.yaws?.[k] ?? Math.PI; c.body.yaw = c.yaw; c.pitch = 0.24; c.camY = y; c.fig.emote = null;
    stepBody(c.body, still, STEP, R.world);
  });
  camK = 1; camBlend = 0;
  $('#roomName').innerHTML = `<b>${no(i)}</b> ${R.room.name}`;
  $('#goal span').textContent = ''; $('#say').classList.remove('on');
  showMe();
}
function showMe() { const el = $('#me'); el.textContent = '나는 ' + NAMES[G.active]; el.classList.toggle('b', G.active === 1); }
// 방에 들어선다(문이 닫힌 동안 부른다). 조종과 첫 안내는 문이 열리기 시작할 때 begin()에서
function enterRoom() {
  $('#start').hidden = true; $('#clear').hidden = true; $('#menu').hidden = true; $('#hud').hidden = false;
  G.started = true; input.enabled = false; startBgm();
  document.body.classList.toggle('net', net.on);
}
function begin() { input.enabled = true; stage(0, true); }
// 반반 문이 닫히고 → 그 사이에 방을 짓고 → 문이 열린다
async function travel(i, seed) {
  if (G.busy) return; G.busy = true;
  input.enabled = false; releasePointer();
  await motion.close(no(i), ROOMS[i].name);
  loadRoom(i, seed); enterRoom(); render(0);
  await motion.open(900, begin);
  G.busy = false;
}
function onFinish() {
  input.enabled = false; releasePointer();
  chars.forEach(c => { c.fig.emote = 'cheer'; });
  sfx('ok');
  const s = Math.round(R.t), mm = Math.floor(s / 60), ss = s % 60, last = G.room === ROOMS.length - 1;
  $('#clearRoom').textContent = `시험실 ${no(G.room)} ${R.room.name} · ${ROOMS.length}개 중 ${G.room + 1}번째`;
  $('#clearMsg').textContent = (R.wrong ? `${R.wrong}번 틀렸지만 끝까지 해냈어요.` : '한 번도 틀리지 않았어요!') + ` ${mm ? mm + '분 ' : ''}${ss}초 걸렸어요.`;
  // 마지막 방 뒤에는 코스를 새로 뽑는다
  $('#clearRoom').textContent += last ? ' · 다음은 새 코스' : '';
  $('#btnNext').textContent = '다음 방으로';
  // 다음 방은 방장이 고른다
  const guest = net.mode === 'guest';
  $('#btnNext').hidden = $('#btnAgain').hidden = guest; $('#clearWait').hidden = !guest;
  $('#say').classList.remove('on');
  setTimeout(() => { if (R.cleared) { $('#clear').hidden = false; motion.clear($('#clear .card')); } }, 1400);
}

// ---- 연구원 ----
async function buildChars() {
  await loadManifest();
  for (const [i, id] of ['inventor', 'robot'].entries()) {
    const fig = new Figure(id, { name: NAMES[i], me: false, lod: false });
    fig.addTo(scene);
    chars.push({ fig, body: makeBody(0, 0, 0), yaw: Math.PI, pitch: 0.24, camY: 0 });
  }
  await Promise.all(chars.map(c => c.fig.ready));
}

// ---- 추 들기·놓기 ----
const nearCube = (b, c) => !c.carrier && Math.hypot(b.x - c.s.x, b.z - c.s.z) < 1.7 && Math.abs(b.y - (c.s.y - 0.45)) < 1.2;
const myCube = me => R.cubes.find(c => c.carrier === me);
// 내려놓을 자리: 앞쪽 한 걸음. 벽 속이거나 움직이는 바닥 위면 놓지 못한다
function dropSpot(b) {
  const px = b.x + Math.sin(b.yaw) * 1.15, pz = b.z + Math.cos(b.yaw) * 1.15;
  let gy = -99, ground = null;
  for (const s of R.world.solids) {
    if (!s.enabled || s.cube) continue;
    const t = s.y + s.hy;
    if (Math.abs(px - s.x) <= s.hx && Math.abs(pz - s.z) <= s.hz && t <= b.y + 0.5 && t > gy) { gy = t; ground = s; }
  }
  if (!ground || ground.moving || !b.grounded) return null;
  for (const s of R.world.solids) {
    if (!s.enabled || s === ground) continue;
    if (Math.abs(px - s.x) < s.hx + 0.42 && Math.abs(pz - s.z) < s.hz + 0.42 && s.y - s.hy < gy + 0.9 && s.y + s.hy > gy + 0.05) return null;
  }
  const o = chars[1 - G.active].body;
  if (Math.hypot(o.x - px, o.z - pz) < 0.95 && Math.abs(o.y - gy) < 1.2) return null;
  return { x: px, y: gy + 0.45, z: pz };
}
function pick(cube, who) { if (!cube || cube.carrier) return; cube.carrier = who; who.fig.carry = true; cube.s.enabled = false; sfx('pick'); }
function drop(cube, who, spot) { if (!cube || cube.carrier !== who) return; cube.carrier = null; who.fig.carry = false; cube.s.enabled = true; cube.s.x = spot.x; cube.s.y = spot.y; cube.s.z = spot.z; sfx('drop'); }
function act() {
  const me = chars[G.active], b = me.body, held = myCube(me);
  // 짝의 기기에서는 방장에게 부탁만 하고, 결과는 방장이 보내 주는 상태로 받는다
  const guest = net.mode === 'guest';
  if (held) {
    const spot = dropSpot(b);
    if (!spot) { say('여기에는 추를 놓을 수 없어요. 조금 넓은 곳에서 놓아 보세요.', 3); sfx('wrong', 0.35); return; }
    if (guest) net.send({ t: 'act', k: 'drop', i: R.cubes.indexOf(held), at: [r2(spot.x), r2(spot.y), r2(spot.z)] }); else drop(held, me, spot);
  } else {
    const c = R.cubes.find(c => nearCube(b, c)); if (!c) return;
    if (guest) net.send({ t: 'act', k: 'pick', i: R.cubes.indexOf(c) }); else pick(c, me);
  }
}

// ---- 짝의 연구원: 받은 위치를 부드럽게 따라간다 ----
function remoteStep(c, dt) {
  const b = c.body, n = c.net; if (!n) return;
  n.age += dt;
  const ex = Math.min(n.age, 0.25), tx = n.x + n.vx * ex, tz = n.z + n.vz * ex, ty = n.g ? n.y : n.y + n.vy * ex;
  if (Math.hypot(tx - b.x, tz - b.z) > 6) { b.x = tx; b.y = ty; b.z = tz; }
  const k = Math.min(1, dt * 14);
  b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.y += (ty - b.y) * Math.min(1, dt * 20);
  b.yaw += wrap(n.yaw - b.yaw) * k; b.vx = n.vx; b.vy = n.vy; b.vz = n.vz; b.state = n.s; b.grounded = !!n.g;
  // 발밑 바닥 (징검돌처럼 '누가 밟았나'를 보는 장치용)
  b.ground = null; let gy = -99;
  for (const s of R.world.solids) {
    if (!s.enabled) continue; const t = s.y + s.hy;
    if (Math.abs(b.x - s.x) <= s.hx + 0.25 && Math.abs(b.z - s.z) <= s.hz + 0.25 && t <= b.y + 0.3 && t > gy) { gy = t; if (b.grounded && Math.abs(t - b.y) < 0.3) b.ground = s; }
  }
  b.groundY = gy;
  if (b.grounded) b.stepPhase += Math.hypot(b.vx, b.vz) * dt * 1.45;
}
// ---- 주고받기: 내 위치는 1초에 15번, 방장의 판정 결과는 1초에 10번 ----
function sendTick() {
  if (!net.on || !net.peer || !G.started) return;
  G.tick++;
  if (G.tick % 4 === 0) { const b = chars[G.me].body; net.send({ t: 'p', p: [b.x, b.y, b.z, b.yaw, b.vx, b.vy, b.vz].map(r2), s: b.state, g: b.grounded ? 1 : 0 }); }
  if (net.mode === 'host' && G.tick % 6 === 0) {
    net.send({ t: 's', n: G.room, st: R.stage, w: R.wrong, c: R.cleared ? 1 : 0, r: R.room.snap(),
      cu: R.cubes.map(c => [c.carrier ? chars.indexOf(c.carrier) : -1, r2(c.s.x), r2(c.s.y), r2(c.s.z)]) });
  }
}
function onMessage(m) {
  const other = chars[1 - G.me];
  if (m.t === 'p') { const [x, y, z, yaw, vx, vy, vz] = m.p; other.net = { x, y, z, yaw, vx, vy, vz, s: m.s, g: m.g, age: 0 }; }
  else if (m.t === 'k') knock(chars[G.me].body, ...m.v);
  else if (m.t === 'say') say(m.text, m.sec);
  else if (m.t === 'fx') sfx(m.n);
  else if (m.t === 'ev') R.room.onEvent?.(m);
  else if (m.t === 'act' && net.mode === 'host') {
    if (m.k === 'pick') pick(R.cubes[m.i], other); else if (m.k === 'drop') drop(R.cubes[m.i], other, { x: m.at[0], y: m.at[1], z: m.at[2] });
  } else if (m.t === 'room' && net.mode === 'guest') {
    // 방장이 고른 방 묶음과 학기·단원을 그대로 따른다
    const list = (m.ids || []).map(id => ALL.find(r => r.id === id)).filter(Boolean); if (list.length) ROOMS = list;
    if (m.study) { study.key = m.study.key; study.units = m.study.units; }
    G.busy = false; travel(Math.min(m.i, ROOMS.length - 1), m.seed);
  }
  else if (m.t === 's' && net.mode === 'guest' && G.started && m.n === G.room) {
    stage(m.st, true); R.wrong = m.w;
    m.cu.forEach((u, i) => {
      const c = R.cubes[i]; if (!c) return; const car = u[0] < 0 ? null : chars[u[0]];
      if (c.carrier !== car) sfx(car ? 'pick' : 'drop');
      c.carrier = car; c.s.enabled = !car; if (!car) { c.s.x = u[1]; c.s.y = u[2]; c.s.z = u[3]; }
    });
    for (const ch of chars) ch.fig.carry = R.cubes.some(c => c.carrier === ch);
    R.room.apply(m.r);
    if (m.c) finish(true);
  }
}
// 방장이 방을 연다: 짝에게도 같은 방, 같은 씨앗을 알린다
const roomMsg = (i, seed) => ({ t: 'room', i, seed, ids: ROOMS.map(r => r.id), study });
function hostOpen(i) { if (G.busy) return; const seed = Math.floor(Math.random() * 1e9); net.send(roomMsg(i, seed)); travel(i, seed); }

// ---- 한 걸음 ----
const still = { mx: 0, mz: 0, jump: false, jumpHeld: false, dive: false };
const ctrl = { mx: 0, mz: 0, jump: false, jumpHeld: false, dive: false };
function step(dt, jumpEdge) {
  if (!R.cleared && G.started) R.t += dt;
  const me = chars[G.active];
  const mv = input.enabled ? moveVector() : { x: 0, y: 0 };
  const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
  ctrl.mx = sy * mv.y - cy * mv.x; ctrl.mz = cy * mv.y + sy * mv.x;
  ctrl.jump = jumpEdge; ctrl.jumpHeld = input.jumpHeld;

  R.room.step(dt);
  for (const c of chars) {
    if (net.on && c !== me) { remoteStep(c, dt); continue; }
    stepBody(c.body, c === me ? ctrl : still, dt, R.world);
    // 구덩이에 빠지면 마지막으로 안전하게 서 있던 곳으로
    const b = c.body;
    if (b.y < R.killY) { b.x = b.lastSafe.x; b.y = b.lastSafe.y + 0.05; b.z = b.lastSafe.z; b.vx = b.vy = b.vz = 0; b.state = 'normal'; c.camY = b.y; if (c === me) { camBlend = 0.5; } sfx('drop', 0.4); R.room.onFall?.(chars.indexOf(c)); c.camY = c.body.y; }
  }
  collideBodies(chars.map(c => c.body));
  sendTick();

  // 추: 들고 있으면 머리 위, 아니면 놓인 자리로 툭 떨어진다
  for (const cube of R.cubes) {
    if (cube.carrier) { const b = cube.carrier.body; cube.mesh.position.set(b.x, b.y + FIG_H + 0.52, b.z); cube.mesh.rotation.y = b.yaw; cube.vy = 0; continue; }
    const m = cube.mesh.position; m.x = cube.s.x; m.z = cube.s.z;
    if (m.y > cube.s.y) { cube.vy -= 30 * dt; m.y = Math.max(cube.s.y, m.y + cube.vy * dt); } else { m.y = cube.s.y; cube.vy = 0; }
  }
}

// ---- 카메라: 어깨 뒤. 벽에 가리면 앞으로 당겨진다 ----
const pivot = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3(), tmp = new THREE.Vector3();
let camK = 1, camBlend = 0;
function rayBox(o, d, len, s) {
  let t0 = 0, t1 = len;
  for (const a of ['x', 'y', 'z']) {
    const h = a === 'x' ? s.hx : a === 'y' ? s.hy : s.hz, lo = s[a] - h - 0.12, hi = s[a] + h + 0.12;
    if (Math.abs(d[a]) < 1e-7) { if (o[a] < lo || o[a] > hi) return Infinity; continue; }
    let ta = (lo - o[a]) / d[a], tb = (hi - o[a]) / d[a]; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return Infinity;
  }
  return t0 <= 0 ? Infinity : t0;       // 안에서 시작한 상자는 무시
}
function updateCamera(dt) {
  const me = chars[G.active], b = me.body;
  const lk = consumeLook();
  me.yaw -= lk.x * CAM.sens; me.pitch = clamp(me.pitch + lk.y * CAM.sens, CAM.minPitch, CAM.maxPitch);
  // 시점을 직접 돌리지 않을 때는 가는 쪽으로 천천히 따라 돈다 (카메라 쪽으로 걸어올 때는 돌지 않는다)
  const hs = Math.hypot(b.vx, b.vz);
  if (performance.now() / 1000 - input.lookT > 1.2 && hs > 1.5 && b.state === 'normal') {
    const d = wrap(Math.atan2(b.vx, b.vz) - me.yaw);
    if (Math.abs(d) < 2.1) me.yaw += d * Math.min(1, dt * 1.1);
  }
  me.camY += (b.y - me.camY) * Math.min(1, dt * 9);
  const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
  dir.set(sy * cp, -sp, cy * cp);
  pivot.set(b.x, me.camY + CAM.up, b.z);
  want.copy(pivot).addScaledVector(dir, -CAM.dist); want.x += -cy * CAM.side; want.z += sy * CAM.side;
  tmp.copy(want).sub(pivot); const len = tmp.length(); tmp.divideScalar(len);
  let hit = len;
  for (const s of R.world.solids) { if (!s.enabled || s.cam === false) continue; hit = Math.min(hit, rayBox(pivot, tmp, len, s)); }
  const k = clamp((hit - 0.15) / len, 0.05, 1);
  camK = k < camK ? k : camK + (k - camK) * Math.min(1, dt * 5);
  want.copy(pivot).addScaledVector(tmp, len * camK);
  if (camBlend > 0) { camBlend -= dt; camera.position.lerp(want, 1 - Math.exp(-dt * 14)); } else camera.position.copy(want);
  tmp.copy(camera.position).add(dir); camera.lookAt(tmp);
  // 카메라가 머리 속까지 당겨지면 내 연구원을 숨긴다
  me.fig.setVisible(len * camK > 0.9);
  if (me.fig.tag) me.fig.tag.visible = false;
  const o = chars[1 - G.active]; o.fig.setVisible(true); if (o.fig.tag) o.fig.tag.visible = true;
  sun.position.set(b.x - 4, b.y + 16, b.z + 5); sun.target.position.set(b.x, b.y, b.z);
}

function swap() {
  if (net.on) return;          // 둘이 할 때는 각자 한 명씩
  G.active = 1 - G.active; camBlend = 0.45; camK = 1;
  const el = $('#who'); el.textContent = NAMES[G.active] + ' 조종 중'; el.classList.add('on'); motion.pop(el);
  clearTimeout(swap.t); swap.t = setTimeout(() => el.classList.remove('on'), 2200);
  sfx('toggle', 0.4); showMe();
}

function render(dt) {
  tickSay(dt);
  for (const c of chars) c.fig.update(c.body, dt, R.t);
  updateCamera(dt);
  // 조작 안내
  const me = chars[G.active], pr = $('#prompt');
  const text = !G.started || R.cleared ? '' : myCube(me) ? '추 내려놓기' : R.cubes.some(c => nearCube(me.body, c)) ? '추 들기' : '';
  if (text !== pr.dataset.t) {
    pr.dataset.t = text; pr.hidden = !text || input.touch; pr.innerHTML = text ? `<kbd>E</kbd>${text}` : ''; if (text && !input.touch) motion.pop(pr);
    // 터치에서는 들기 단추가 대신 알려 준다
    const ab = $('#btnAct'); ab.classList.toggle('ready', !!text); ab.textContent = text === '추 내려놓기' ? '놓기' : '들기';
  }
  renderer.render(scene, camera);
}

let last = 0, acc = 0, pendingJump = false;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  adaptResolution(dt);
  const e = input.enabled ? consumeEdges() : { jump: false, act: false, swap: false };
  if (e.swap) swap();
  if (e.act) act();
  if (e.jump) pendingJump = true;
  acc += dt; let n = 0;
  while (acc >= STEP && n < 4) { step(STEP, pendingJump); pendingJump = false; acc -= STEP; n++; }
  if (n === 4) acc = 0;
  render(dt);
  requestAnimationFrame(frame);
}

async function boot() {
  initCore(); initInput(); initKit();
  scene.background = new THREE.Color('#1c2630');
  scene.fog = new THREE.Fog('#1c2630', 26, 70);
  scene.add(new THREE.HemisphereLight('#ffffff', '#9aa7b3', low() ? 1.9 : 1.25));
  sun = new THREE.DirectionalLight('#fff6e6', low() ? 1.2 : 1.7);
  sun.castShadow = !low(); sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 50;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  motion.bindButtons();
  try { await Promise.all([document.fonts.load('800 40px Pretendard'), document.fonts.load('800 40px Jua', '반반 A1')]); } catch (e) { /* 기본 글꼴로 */ }
  await buildChars();

  // 시작 화면의 방 고르기 (주소에 ?room=2 처럼 붙여도 된다)
  let pick = 0;
  const list = $('#roomList');
  const choose = i => {
    pick = i;
    [...list.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  };
  // 고른 학기·단원에 맞춰 방 묶음을 다시 짠다
  const KEYS = ['5-1', '5-2', '6-1', '6-2'], keyName = k => `${k[0]}학년 ${k[2]}학기`;
  // 뽑은 코스를 보여 준다
  const showCourse = () => {
    $('#btnStudy').innerHTML = `<span><b>${keyName(study.key)}</b>${study.units.length ? '단원 ' + study.units.length + '개' : '모든 단원'} · 방 ${ROOMS.length}개</span><i>학기·단원 바꾸기</i>`;
    list.textContent = '';
    ROOMS.forEach((r, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${no(i)}</b>${r.name}`; b.addEventListener('click', () => choose(i)); list.append(b); });
    choose(Math.min(pick, ROOMS.length - 1));
  };
  const reshuffle = (avoid = null) => { ROOMS = drawCourse(study, avoid); showCourse(); };
  const applyStudy = () => {
    try { localStorage.setItem('banban.study', JSON.stringify(study)); } catch (e) { /* 저장 못 해도 진행 */ }
    reshuffle();
  };
  $('#btnShuffle').addEventListener('click', () => reshuffle());
  const drawStudy = () => {
    const ks = $('#studyKeys'), us = $('#studyUnits'); ks.textContent = ''; us.textContent = '';
    for (const k of KEYS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'toggle'; b.textContent = keyName(k); b.setAttribute('aria-pressed', k === study.key); b.addEventListener('click', () => { study.key = k; study.units = []; drawStudy(); }); ks.append(b); }
    for (const u of window.CURR.MATH[study.key]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'toggle'; b.textContent = u.name; b.setAttribute('aria-pressed', study.units.includes(u.name));
      b.addEventListener('click', () => { const i = study.units.indexOf(u.name); if (i < 0) study.units.push(u.name); else study.units.splice(i, 1); drawStudy(); }); us.append(b);
    }
    $('#studyNote').textContent = study.units.length ? `고른 단원 ${study.units.length}개의 문제만 나와요.` : '단원을 고르지 않으면 이 학기의 모든 단원에서 나와요.';
  };
  $('#btnStudy').addEventListener('click', () => { drawStudy(); $('#study').hidden = false; motion.cardIn($('#study .card')); });
  $('#btnStudyOk').addEventListener('click', () => { $('#study').hidden = true; applyStudy(); });
  applyStudy();
  choose(clamp((+new URLSearchParams(location.search).get('room') || 1) - 1, 0, ROOMS.length - 1)); loadRoom(pick);

  // 전체화면 (지원하지 않는 기기에서는 단추를 감춘다)
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsBtns = [$('#btnFull'), $('#btnFull2')], root = document.documentElement, canFs = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const fsSync = () => fsBtns.forEach(el => { el.hidden = !canFs; el.setAttribute('aria-pressed', fsOn()); el.textContent = fsOn() ? '전체화면 끄기' : '전체화면'; });
  fsBtns.forEach(el => el.addEventListener('click', () => {
    try { if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (root.requestFullscreen || root.webkitRequestFullscreen).call(root); } catch (e) { /* 막힌 기기에서는 그대로 */ }
  }));
  for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, fsSync);
  fsSync();
  requestAnimationFrame(frame);

  const b = $('#btnStart'), msg = t => { $('#loadMsg').textContent = t; };
  b.disabled = false; msg('');
  b.addEventListener('click', () => travel(pick));
  const open = i => { if (net.mode === 'host') hostOpen(i); else travel(i); };
  // 마지막 방 다음에는 코스를 새로 뽑는다(방금 한 방은 첫 방으로 오지 않는다)
  $('#btnNext').addEventListener('click', () => {
    if (G.busy) return;
    if (G.room < ROOMS.length - 1) { open(G.room + 1); return; }
    reshuffle(R.room.id); open(0);
  });
  $('#btnAgain').addEventListener('click', () => open(G.room));

  // 둘이 하기
  // 처음 화면의 칸: 고르기(home) ↔ 방 대기(lobby). 짝의 기기에서는 방을 고르지 않는다
  const lobby = on => {
    $('#lobby').hidden = !on; $('#home').hidden = on;
    const pickers = [$('#btnStudy'), list, $('#btnShuffle')];
    if (on) { for (const el of pickers) { el.hidden = net.mode === 'guest'; $('#lobby').insertBefore(el, $('#btnGo')); } motion.swapIn($('#lobby')); }
    else { for (const el of pickers) { el.hidden = false; $('#home').insertBefore(el, $('#btnHost')); } motion.swapIn($('#home')); }
  };
  const toStart = text => {
    net.close(); G.me = 0; G.started = false; G.busy = false; input.enabled = false; releasePointer(); document.body.classList.remove('net');
    $('#hud').hidden = true; $('#clear').hidden = true; $('#menu').hidden = true; $('#wipe').hidden = true; $('#start').hidden = false; lobby(false); showCourse(); msg(text);
    motion.cardIn($('#start .rail'));
  };

  // 메뉴(잠깐 멈춤): 조작 방법, 움직임·소리, 처음 화면으로
  const menu = on => { $('#menu').hidden = !on; input.enabled = !on && G.started && !R.cleared; if (on) { releasePointer(); motion.cardIn($('#menu .card')); } };
  $('#btnMenu').addEventListener('click', () => menu(true));
  $('#btnResume').addEventListener('click', () => menu(false));
  $('#btnQuit').addEventListener('click', () => toStart(''));
  addEventListener('keydown', e => { if (e.code === 'Escape' && G.started && !G.busy && !document.pointerLockElement) menu($('#menu').hidden); });
  const syncToggles = () => {
    for (const el of [$('#btnSound'), $('#btnSound2')]) { el.setAttribute('aria-pressed', !audio.muted); el.textContent = audio.muted ? '소리 꺼짐' : '소리 켜짐'; }
    $('#btnCalm').setAttribute('aria-pressed', !motion.calm); $('#btnCalm').textContent = motion.calm ? '움직임 효과 줄임' : '움직임 효과 켜짐';
  };
  for (const el of [$('#btnSound'), $('#btnSound2')]) el.addEventListener('click', () => { setMuted(!audio.muted); syncToggles(); });
  $('#btnCalm').addEventListener('click', () => { motion.setCalm(!motion.calm); syncToggles(); });
  syncToggles();
  $('#moa').addEventListener('click', hintAgain);
  $('#btnCopy').addEventListener('click', async () => {
    const link = `${location.origin}${location.pathname}?join=${net.code}`;
    try { await navigator.clipboard.writeText(link); msg('초대 링크를 복사했어요.'); } catch (e) { msg(link); }
  });
  net.onMessage = onMessage;
  net.onLost = text => toStart(text);
  net.onPeer = on => {
    $('#btnGo').disabled = !on;
    $('#lobbyMsg').textContent = on ? '짝이 들어왔어요. 방을 고르고 시작하세요.' : '짝을 기다리는 중… 짝에게 방 코드를 알려 주세요.';
    if (!G.started) return;
    if (on) { net.send(roomMsg(G.room, G.seed)); say('짝이 다시 들어왔어요.', 4); }
    else say('짝의 연결이 끊겼어요. 같은 방 코드로 다시 들어올 수 있어요.', 20);
  };
  const join = async (mode, code) => {
    msg('연결하는 중…');
    try { await net.connect(mode, code); } catch (e) { net.close(); msg(e.message); return; }
    G.me = mode === 'host' ? 0 : 1; msg('');
    if (mode === 'host') reshuffle();          // 방을 만들 때 코스를 새로 뽑는다
    $('#btnGo').hidden = mode !== 'host'; $('#btnGo').disabled = true;
    $('#lobbyMsg').textContent = mode === 'host' ? '짝을 기다리는 중… 짝에게 방 코드를 알려 주세요.' : '들어왔어요. 방장이 시작하면 바로 시작돼요.';
    lobby(true); motion.code($('#lobbyCode'), net.code);
  };
  $('#btnHost').addEventListener('click', () => join('host', newCode()));
  $('#btnJoin').addEventListener('click', () => { const c = $('#code').value.trim().toUpperCase(); if (!/^[A-Z]{5}$/.test(c)) { msg('방 코드는 영어 5글자예요. 짝에게 다시 물어보세요.'); $('#code').focus(); return; } join('guest', c); });
  $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnJoin').click(); });
  $('#btnGo').addEventListener('click', () => { if (net.peer) hostOpen(pick); });
  $('#btnLeave').addEventListener('click', () => toStart(''));
  const invite = (new URLSearchParams(location.search).get('join') || '').toUpperCase();
  if (/^[A-Z]{5}$/.test(invite)) $('#code').value = invite;
  // 시험용: 창이 가려져 rAF가 멈춰도 window.__step(n)으로 돌려 볼 수 있다
  window.__G = { G, R, chars, input, swap, act, loadRoom, enterRoom, begin, travel, net, motion, study, rooms: () => ROOMS,
    all: ALL, draw: drawCourse, useRooms: ids => { ROOMS = ids.map(id => ALL.find(r => r.id === id)).filter(Boolean); showCourse(); return ROOMS.length; } };
  window.__step = (n = 1) => {
    for (let i = 0; i < n; i++) { const e = consumeEdges(); if (e.swap) swap(); if (e.act) act(); step(STEP, e.jump); render(STEP); }
  };
}
$('#btnStart').disabled = true;
boot().catch(e => { console.error(e); $('#loadMsg').textContent = '불러오지 못했어요: ' + e.message; });
