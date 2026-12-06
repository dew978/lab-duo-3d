// 시험실 02 「배수 징검다리」: 내 수의 배수가 적힌 돌만 버틴다. 내 수는 짝의 벽에 적혀 있다.
// 끝에서는 두 수의 가장 작은 공배수 칸에 둘이 함께 선다.
import * as THREE from 'three';
import { low } from '../engine/core.js';
import { R, M, COL, NAMES, chars, rng, say, block, glass, glow, lamp, makePlate, updatePlate, makeDoor, updateDoor, alcove, board, screenBg, drawRich, canvasTex, sfx, stage, wrongAnswer, right, knockChar, finish } from '../kit.js';

const H = 7, PIT = -4, Z0 = 6, Z1 = -10.5;      // 천장, 구덩이 바닥, 구덩이 시작·끝
// 돌은 가로 1.7 × 세로 2. 가장 왼쪽 돌에서 다음 줄 가장 오른쪽 돌까지도 한 번에 뛸 수 있는 간격
const ROWS = [3.92, 0.83, -2.25, -5.33, -8.42], COLS = [-1.85, 0, 1.85], LANE = [-4.15, 4.15], SX = 0.85, SZ = 1;
const PAIRS = [[2, 3], [3, 4], [4, 6], [3, 5], [4, 5], [6, 8], [6, 9], [2, 5]];
const ri = (a, b) => a + Math.floor(R.rand() * (b - a + 1));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
let S = null;

// 돌 윗면 숫자 (다시 섞을 때 고쳐 그린다)
function numberTop(mesh) {
  const tex = canvasTex(256, 256);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex.t, transparent: true }));
  p.position.y = 0.256; mesh.add(p);
  return n => {
    const { x, t } = tex; x.clearRect(0, 0, 256, 256);
    x.font = '800 150px Pretendard, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#14202b'; x.fillText(n, 128, 124);
    x.fillRect(128 - 62, 206, 124, 12);          // 밑줄: 뒤집어 봐도 6과 9가 헷갈리지 않게
    t.needsUpdate = true;
  };
}
// 한 줄의 수 세 개: n의 배수 하나와 배수가 아닌 수 둘. rand는 그 길 전용 난수(두 기기가 같은 수를 얻는다)
function rowNumbers(n, used, rand) {
  const pickInt = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = pickInt(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let good; do { good = n * pickInt(2, 9); } while (used.has(good)); used.add(good);
  const bad = new Set();
  for (const d of mix([-2, -1, 1, 2, 3, -3, 4, 5])) { const v = good + d; if (v > 1 && v % n !== 0) bad.add(v); if (bad.size === 2) break; }
  return mix([good, ...bad]);
}
// 한 길(lane)의 돌 15개에 수를 다시 놓는다. 몇 번째로 섞는지(gen)에 따라 수가 정해진다
function layLane(i) {
  const rand = rng(R.seed + 7919 * (i + 1) + 104729 * S.gen[i]), used = new Set();
  const lane = S.stones.filter(st => st.lane === i);
  ROWS.forEach((z, r) => rowNumbers(S.nums[i], used, rand).forEach((n, c) => {
    const st = lane[r * 3 + c];
    st.ok = n % S.nums[i] === 0; st.solid.noSafe = !st.ok; st.solid.enabled = true; st.setNumber(n);
    st.t = 0; st.down = 0; st.y = -0.25; st.lit = false; st.mesh.material = M.ledge; st.mesh.position.y = st.y;
  }));
}

export default {
  id: 'lcm', name: '배수 징검다리', unit: { key: '5-1', name: '약수와 배수' },
  spawns: [[LANE[0], 0, 10], [LANE[1], 0, 10]],
  stages: [
    ['내 수의 배수만 밟고 건너기', '짝에게 내 수를 물어보세요. 떨어지면 처음부터 다시예요!'],
    ['가장 작은 공배수 칸에 함께 서기', '두 수의 공배수 중 가장 작은 칸에 둘이 함께 서요.'],
    ['둘 다 초록 문으로 나가기', '맞았어요! 문이 열렸어요.'],
  ],
  build() {
    const [a, b] = shuffle(PAIRS)[0], nums = R.rand() < 0.5 ? [a, b] : [b, a];
    const lcm = a * b / gcd(a, b);
    S = { nums, lcm, solved: false, stones: [], lock: 0, gen: [0, 0] }; R.debug = S;          // 시험용
    R.killY = -2.4;
    const W = M.wall;
    // 바닥: 출발 칸, 구덩이, 도착 칸
    block(-8.6, 8.6, PIT, 0, Z0, 12.6, M.floor); block(-8.6, 8.6, PIT, 0, -22.6, Z1, M.floor);
    block(-8.6, 8.6, PIT - 1, PIT, Z1, Z0, M.pit);
    // 벽과 천장
    block(-8.6, -8, PIT, H, -22.6, 12.6, W); block(8, 8.6, PIT, H, -22.6, 12.6, W); block(-8.6, 8.6, 0, H, 12, 12.6, W);
    block(-8.6, -1.2, 0, H, -22.6, -22, W); block(1.2, 8.6, 0, H, -22.6, -22, W); block(-1.2, 1.2, 3, H, -22.6, -22, W);
    block(-8.6, 8.6, H, H + 0.3, -22.6, 12.6, W);
    for (const z of [9, 1.5, -6, -16]) { lamp(-4.2, H, z, 4.5, 0.8); lamp(4.2, H, z, 4.5, 0.8); }
    // 가운데 벽: 출발 칸은 막힌 벽(서로의 글자판이 안 보이게), 구덩이 위는 유리
    block(-0.3, 0.3, 0, H, Z0, 12, W);
    glass(-0.12, 0.12, PIT, H, Z1, Z0);
    // 글자판: 내 칸에는 짝의 수가 적혀 있다
    for (const i of [0, 1]) {
      const side = i ? 1 : -1;
      board(side * 0.36, 1.9, 9, 3.6, 2.2, side * Math.PI / 2, (x, w, h) => {
        screenBg(x, w, h, '짝에게 알려 주세요');
        drawRich(x, `짝의 수는 ${S.nums[1 - i]}`, w / 2, h * 0.52, w * 0.9, h * 0.4, h * 0.3, '#ffffff');
        drawRich(x, '짝은 이 수의 배수만 밟아요', w / 2, h * 0.85, w * 0.9, h * 0.17, h * 0.12, '#b8c9d4');
      });
    }
    // 징검돌
    for (const i of [0, 1]) {
      for (const z of ROWS) for (const c of [0, 1, 2]) {
        const x = LANE[i] + COLS[c];
        const st = block(x - SX, x + SX, -0.5, 0, z - SZ, z + SZ, M.ledge, { cast: true, tile: 1.8 });
        S.stones.push({ ...st, x, z, lane: i, setNumber: numberTop(st.mesh), ok: false, t: 0, down: 0, y: -0.25, lit: false });
      }
      layLane(i);
    }
    // 도착 칸의 공배수 발판
    const cand = new Set([lcm]);
    for (const v of shuffle([a * b, lcm * 2, a + b, lcm * 3, lcm + a, lcm - gcd(a, b) || lcm + b, Math.max(a, b) * 2])) { if (v > 1 && v !== lcm) cand.add(v); if (cand.size === 4) break; }
    S.plates = shuffle([...cand]).map((v, i) => { const p = makePlate(-5.4 + i * 3.6, 0, -15.5, 2.5, '#dfe6ea', String(v)); p.v = v; return p; });
    board(0, 4.9, -21.96, 10, 2, 0, (x, w, h) => { screenBg(x, w, h, ''); drawRich(x, '가장 작은 공배수 칸에 둘이 함께!', w / 2, h / 2, w * 0.92, h * 0.7, h * 0.44, '#ffffff'); });
    S.exit = makeDoor(-1.2, 1.2, 0, 3, -22.3, COL.ok);
    S.goalZ = alcove(0, 0, -22.6).z;
  },
  step(dt) {
    // 징검돌: 틀린 돌은 닿는 순간 꺼진다. 밟은 사람은 그대로 떨어진다(공중에서 다시 뛰어 다음 돌로 넘어가지 못한다)
    for (const st of S.stones) {
      const who = chars.filter(c => c.body.grounded && c.body.ground === st.solid), on = who.length > 0;
      if (on && !st.ok && st.down <= 0) {
        st.solid.enabled = false; st.down = 2.4; st.t = 1; sfx('drop', 0.5);
        for (const c of who) if (chars.indexOf(c) !== R.remote) { const b = c.body; b.grounded = false; b.ground = null; b.coyote = 0; b.buffer = 0; b.vx *= 0.3; b.vz *= 0.3; b.state = 'knock'; b.stateT = 0.6; }
      }
      if (st.ok) { if (on && !st.lit) { st.lit = true; st.mesh.material = M.okStone ||= glowStone(); sfx('plate', 0.5); } continue; }
      if (st.down > 0) {
        st.down -= dt; st.y = Math.max(-4.5, st.y - 9 * dt);
        // 누가 그 자리에 걸쳐 서 있으면 돌아오지 않는다 (옆 돌 가장자리에 선 사람을 되풀이해 넘어뜨리지 않게)
        if (st.down <= 0) {
          if (chars.some(c => c.body.y > -1.5 && Math.abs(c.body.x - st.x) < SX + 0.6 && Math.abs(c.body.z - st.z) < SZ + 0.6)) st.down = 0.2;
          else { st.solid.enabled = true; st.y = -0.25; st.t = 0; }
        }
      }
      st.mesh.position.y = st.y;
    }
    // 공배수 발판: 둘이 같은 칸에 섰을 때만 판정
    if (S.lock > 0) S.lock -= dt;
    for (const p of S.plates) {
      updatePlate(p, dt, false);
      const both = p.both; if (both && !p.wasBoth && !S.solved && S.lock <= 0 && !R.mirror) {
        if (p.v === S.lcm) { S.solved = true; right(); stage(2); markOk(p); }
        else {
          S.lock = 1.2; for (const c of chars) knockChar(c, 0, 5, 4.5, 0.5);
          wrongAnswer(p.v % S.nums[0] === 0 && p.v % S.nums[1] === 0 ? '공배수는 맞지만 가장 작은 수가 아니에요.' : '이 수는 두 수 모두의 배수가 아니에요.');
        }
      }
      p.wasBoth = both;
    }
    S.exit.want = S.solved; updateDoor(S.exit, dt);
    const bs = chars.map(c => c.body);
    if (R.stage === 0 && bs.some(b => b.z < Z1 - 0.5 && b.grounded)) stage(1);
    if (bs.every(b => b.z < S.goalZ)) finish();
  },
  // 한 번이라도 떨어지면 그 사람은 출발 칸으로 돌아가고, 그 길의 수를 새로 섞는다 (외운 길로는 못 건넌다)
  onFall(i) {
    const [x, y, z] = this.spawns[i], b = chars[i].body;
    b.x = x; b.y = y + 0.05; b.z = z; b.yaw = Math.PI; b.lastSafe.x = x; b.lastSafe.y = y; b.lastSafe.z = z;
    S.gen[i]++; layLane(i);
    R.emit?.({ t: 'ev', k: 'fall', lane: i, gen: S.gen[i] });
    say('떨어졌어요! 처음부터 다시 건너요. 돌의 수도 바뀌었어요.', 6);
  },
  onEvent(m) { if (m.k === 'fall' && m.gen > S.gen[m.lane]) { S.gen[m.lane] = m.gen; layLane(m.lane); } },
  snap() { return { sv: S.solved, g: S.gen }; },
  apply(o) {
    if (o.sv && !S.solved) { S.solved = true; markOk(S.plates.find(p => p.v === S.lcm)); }
    o.g?.forEach((g, i) => { if (g > S.gen[i]) { S.gen[i] = g; layLane(i); } });
  },
};
function markOk(p) { p.topM.color.set(COL.ok); p.topM.emissive?.set(COL.ok); }
function glowStone() { return low() ? new THREE.MeshLambertMaterial({ color: '#8ff0c8' }) : new THREE.MeshStandardMaterial({ color: '#8ff0c8', roughness: 0.5, emissive: COL.ok, emissiveIntensity: 0.35 }); }
