// 「계단 탑」: 나가는 문은 높은 단 위에 있다. 정답을 맞힐 때마다 바닥에서 계단이 하나씩 올라오고, 틀리면 마지막 계단이 내려간다.
// 가운데 벽으로 나뉜 두 칸에서 한 명은 문제를, 한 명은 보기 발판을 본다(문제마다 역할을 바꾼다). 계단은 안쪽의 함께 쓰는 칸에 있다.
// 어느 단원의 문제든 쓸 수 있는 방이다.
import * as THREE from 'three';
import { mat } from '../engine/core.js';
import { R, M, COL, SHAPES, NAMES, chars, clamp, block, lamp, glow, makePlate, updatePlate, makeDoor, updateDoor, alcove, board, screenBg, drawRich, makeQuestion, tell, stage, wrongAnswer, right, knockChar, finish, sfx } from '../kit.js';

const H = 8, NEED = 3, RISE = 0.9, LEDGE = RISE * (NEED + 1);   // 계단 한 칸 0.9m(뛰어오를 수 있음). 단은 3.6m라 계단이 하나라도 모자라면 1.8m가 남아 못 오른다
const SZ = [-6, -8, -10], SX = 2;                                  // 계단 가운데 z와 반폭 (깊이 2m)
const PX = [1.8, 3.8, 5.8, 7.8];
let S = null;

function show() {
  const ask = S.ask, done = S.solved;
  S.boards.forEach(b => b.redraw());
  for (const side of [0, 1]) S.plates[side].forEach((p, i) => {
    const on = !done && side !== ask && i < S.q.choices.length;
    p.top.visible = on; p.setLabel(on ? S.q.choices[i] : ''); p.state = null;
  });
}
function newQuestion(ask) { S.ask = ask; S.q = R.mirror ? { q: '', choices: [], answer: -1 } : makeQuestion(); show(); }

export default {
  id: 'stairs', name: '계단 탑', unit: null,
  spawns: [[-4.5, 0, 9.5], [4.5, 0, 9.5]],
  stages: [
    ['문제를 읽어 주고 답하기', '한 명은 문제를, 한 명은 보기를 봐요. 문제마다 바꿔요.'],
    ['계단을 올라 함께 나가기', '계단이 다 올라왔어요! 안쪽으로 가서 올라가요.'],
  ],
  build() {
    S = { count: 0, solved: false, lock: 0, fresh: false, ask: 0, q: null, boards: [], plates: [[], []], steps: [] }; R.debug = S;
    const W = M.wall;
    block(-9.6, 9.6, -1, 0, -16.6, 12.6, M.floor);
    block(-9.6, -9, 0, H, -16.6, 12.6, W); block(9, 9.6, 0, H, -16.6, 12.6, W); block(-9.6, 9.6, 0, H, 12, 12.6, W);
    block(-9.6, -1.2, 0, H, -16.6, -16, W); block(1.2, 9.6, 0, H, -16.6, -16, W); block(-1.2, 1.2, LEDGE + 3, H, -16.6, -16, W); block(-1.2, 1.2, 0, LEDGE, -16.6, -16, W);
    block(-9.6, 9.6, H, H + 0.3, -16.6, 12.6, W);
    // 높은 단과 나가는 문
    block(-9, 9, 0, LEDGE, -16, -11, M.ledge);
    S.exit = makeDoor(-1.2, 1.2, LEDGE, LEDGE + 3, -16.3, COL.ok);
    S.goalZ = alcove(0, LEDGE, -16.6).z;
    for (const z of [8, 1, -7.5]) { lamp(-4.5, H, z, 4, 0.8); lamp(4.5, H, z, 4, 0.8); }
    lamp(0, H, -13.5, 5, 0.8);
    // 가운데 벽과, 각 칸에서 안쪽으로 가는 주인만 지나가는 문
    block(-0.3, 0.3, 0, H, -4.3, 12, W);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, g0 = s * 4, g1 = s * 6.6;
      block(Math.min(s * 0.3, g0), Math.max(s * 0.3, g0), 0, H, -4.3, -4, W);
      block(Math.min(g1, s * 9), Math.max(g1, s * 9), 0, H, -4.3, -4, W);
      block(Math.min(g0, g1), Math.max(g0, g1), 3.2, H, -4.3, -4, W);
      const gate = block(Math.min(g0, g1), Math.max(g0, g1), 0, 3.2, -4.25, -4.05, mat(i ? COL.b : COL.a, { rough: 0.6 }));
      gate.solid.pass = b => b === chars[i].body;
      S.boards.push(board(s * 0.36, 2.2, 5, 5.2, 2.5, s * Math.PI / 2, (x, w, h) => {
        screenBg(x, w, h, `${Math.min(S.count + (S.solved ? 0 : 1), NEED)}번째 계단`);
        const text = S.solved ? '계단이 다 올라왔어요!' : S.ask === i ? (S.q?.q || '') : '짝이 읽어 주는 문제의 정답 발판을 밟아요';
        drawRich(x, text, w / 2, h * 0.6, w * 0.9, h * 0.66, h * 0.24, S.ask === i && !S.solved ? '#ffffff' : '#b8c9d4');
        x.textAlign = 'right'; x.fillStyle = '#ffd34d'; x.font = `800 ${Math.round(h * 0.12)}px Pretendard, sans-serif`;
        x.fillText(S.solved ? '' : S.ask === i ? '짝에게 읽어 주세요' : '답하는 차례', w - h * 0.11, h * 0.15);
      }));
      S.plates[i] = PX.map((px, k) => makePlate(i ? PX[k] : -PX[3 - k], 0, -1.2, 1.6, SHAPES[k][1], ''));          // 보기 1이 늘 왼쪽
    }
    // 계단 세 개: 처음에는 바닥 속에 있고, 바닥에는 자리 표시만 보인다
    S.steps = SZ.map((z, k) => {
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2 - 0.2, 1.8).rotateX(-Math.PI / 2), glow(COL.idle)); mark.position.set(0, 0.015, z); R.group.add(mark);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(SX * 2, 1, 2), M.ledge); mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false; R.group.add(mesh);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(SX * 2 + 0.02, 0.06, 2.02), glow(COL.teal)); rim.visible = false; R.group.add(rim);
      return { mark, mesh, rim, top: 0, want: RISE * (k + 1), s: R.world.add({ kind: 'box', x: 0, y: 0, z, hx: SX, hy: 0.001, hz: 1, moving: true, cam: true, enabled: false }) };
    });
    board(0, LEDGE + 3.6, -15.95, 6, 1.1, 0, (x, w, h) => { screenBg(x, w, h, ''); drawRich(x, '정답마다 계단이 하나씩!', w / 2, h / 2, w * 0.9, h * 0.7, h * 0.5, '#ffffff'); });
    newQuestion(R.rand() < 0.5 ? 0 : 1);
  },
  step(dt) {
    // 계단: 맞힌 수만큼 올라와 있다 (두 기기가 같은 수를 보고 각자 움직인다)
    S.steps.forEach((st, k) => {
      const target = k < S.count ? st.want : 0, old = st.top;
      st.top = clamp(old + Math.sign(target - old) * 1.3 * dt, Math.min(old, target), Math.max(old, target));
      const s = st.s; s.dy = st.top - old; s.dx = s.dz = s.dyaw = 0; s.hy = Math.max(0.001, st.top / 2); s.y = st.top / 2;
      s.enabled = st.top > 0.02;
      st.mesh.visible = s.enabled; st.mesh.scale.y = Math.max(0.01, st.top); st.mesh.position.set(0, st.top / 2, SZ[k]);
      st.rim.visible = s.enabled; st.rim.position.set(0, st.top - 0.045, SZ[k]);          // 윗면 바로 아래 띠
      st.mark.material.color.set(k < S.count ? COL.ok : COL.idle);
      if ((s.dy !== 0) !== !!st.moving) { st.moving = s.dy !== 0; if (st.moving) sfx('toggle', 0.5); }
    });
    if (S.lock > 0 && !R.mirror) { S.lock -= dt; if (S.lock <= 0 && S.fresh && !S.solved) { S.fresh = false; newQuestion(1 - S.ask); } }
    // 보기 발판: 답하는 쪽 발판만, 방장이 판정한다
    for (const side of [0, 1]) S.plates[side].forEach((p, i) => {
      const hit = updatePlate(p, dt, false);
      if (!hit || R.mirror || S.solved || S.lock > 0 || side === S.ask || i >= S.q.choices.length) return;
      if (i === S.q.answer) {
        S.count++; right(); S.lock = 1.6; S.fresh = true;
        if (S.count >= NEED) { S.solved = true; show(); stage(1); }
        else { S.boards.forEach(b => b.redraw()); tell(`정답! 계단이 올라와요. ${NEED - S.count}개 남았어요. 역할을 바꿔요.`, 6); }
      } else {
        S.lock = 1.6; S.fresh = true;
        knockChar(p.by, 0, 5, 4.5, 0.5);
        const had = S.count > 0;
        if (had) { S.count--; S.boards.forEach(b => b.redraw()); }
        wrongAnswer(had ? '아쉬워요. 계단 하나가 내려가요. 새 문제를 읽어요.' : '아쉬워요. 역할을 바꿔 새 문제를 읽어요.');
      }
    });
    S.exit.want = S.solved; updateDoor(S.exit, dt);
    if (chars.every(c => c.body.z < S.goalZ && c.body.y > LEDGE - 0.3)) finish();
  },
  snap() { return { q: S.q, n: S.count, a: S.ask, sv: S.solved }; },
  apply(o) {
    if (o.q.q !== S.q.q || o.q.choices.join('|') !== S.q.choices.join('|') || o.a !== S.ask || o.sv !== S.solved) { S.q = o.q; S.ask = o.a; S.solved = o.sv; S.count = o.n; show(); }
    else if (o.n !== S.count) { S.count = o.n; S.boards.forEach(b => b.redraw()); }
  },
};
