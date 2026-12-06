// 시험실 01 「문지기 발판」: 밟는 동안만 열리는 문, 추, 승강기, 아래에서만 보이는 문제와 위에서만 보이는 보기
import * as THREE from 'three';
import { mat, low } from '../engine/core.js';
import { R, M, COL, SHAPES, chars, clamp, block, glow, lamp, wire, makePlate, updatePlate, makeDoor, updateDoor, makeCube, board, screenBg, drawRich, sfx, tell, stage, wrongAnswer, right, knockChar, finish, makeQuestion } from '../kit.js';

const H1 = 4.2, H2 = 8, LEDGE = 2.6;          // 첫 방 천장, 큰 방 천장, 윗단 높이
const NEED = 3;                                // 맞혀야 하는 문제 수
let S = null;

function setQuestion(q) {
  S.q = q; S.screen.redraw();
  S.answers.forEach((p, i) => { p.sign.group.visible = p.top.visible = i < q.choices.length; p.state = null; if (i < q.choices.length) p.sign.redraw(); });
}
function newQuestion() {
  if (R.mirror) { setQuestion({ q: '', choices: [], answer: -1 }); return; }      // 문제는 방장 기기가 낸다
  setQuestion(makeQuestion());
}

export default {
  id: 'gate', name: '문지기 발판', unit: null,
  spawns: [[-1.2, 0, 9.5], [1.2, 0, 9.5]],
  stages: [
    ['주황 발판을 밟아 문 열기', '주황 발판을 밟는 동안만 문이 열려요.'],
    ['추를 주황 발판에 올리기', '문 너머의 추를 가져와 주황 발판에 올려요.'],
    ['승강기로 한 명 올려 보내기', '파란 발판이 승강기를 올려요. 한 명만 위로!'],
    ['문제 3개를 읽어 주고 정답 밟기', '아래에서 문제를 읽어 주면, 위에서 정답 발판을 밟아요. 3개를 맞혀요!'],
    ['둘 다 초록 문으로 나가기', '위의 파란 발판을 밟아 짝을 올려 주세요.'],
  ],
  build() {
    S = { solved: false, lockT: 0, count: 0 }; R.debug = S;          // 시험용
    const W = M.wall;
    block(-9, 9, -1, 0, -22, 15, M.floor);
    // 첫 방 (낮은 천장)
    block(-5.6, -5, 0, H1, 2.3, 14.6, W); block(5, 5.6, 0, H1, 2.3, 14.6, W); block(-5.6, 5.6, 0, H1, 14, 14.6, W);
    block(-5.6, 5.6, H1, H1 + 0.3, 2.3, 14.6, W);
    // 사이 벽과 첫 문
    block(-8.6, -1.3, 0, H2, 1.7, 2.3, W); block(1.3, 8.6, 0, H2, 1.7, 2.3, W); block(-1.3, 1.3, 3, H2, 1.7, 2.3, W);
    // 큰 방 (높은 천장)
    block(-8.6, -8, 0, H2, -16.6, 1.7, W); block(8, 8.6, 0, H2, -16.6, 1.7, W);
    block(-8.6, 4.4, 0, H2, -16.6, -16, W); block(6.6, 8.6, 0, H2, -16.6, -16, W); block(4.4, 6.6, 5.4, H2, -16.6, -16, W);
    block(-8.6, 8.6, H2, H2 + 0.3, -16.6, 2.3, W);
    // 윗단과 난간 (난간이 아래에서 보기 판을 가린다)
    block(-8, 8, 0, LEDGE, -16, -9, M.ledge);
    block(-8, 3, LEDGE, LEDGE + 0.9, -9.3, -9, M.trim, { cast: true }); block(5.4, 8, LEDGE, LEDGE + 0.9, -9.3, -9, M.trim, { cast: true });
    // 나가는 방
    block(3.4, 7.6, 0, LEDGE, -21, -16.6, M.ledge);
    block(3.1, 3.4, LEDGE, 6, -21, -16.6, W); block(7.6, 7.9, LEDGE, 6, -21, -16.6, W); block(3.1, 7.9, LEDGE, 6, -21.3, -21, W); block(3.1, 7.9, 6, 6.3, -21.3, -16.6, W);
    const goal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6).rotateX(-Math.PI / 2), glow(COL.ok)); goal.position.set(5.5, LEDGE + 0.02, -19.2); R.group.add(goal);
    lamp(0, H1, 11, 5, 0.7); lamp(0, H1, 5.5, 5, 0.7);
    for (const z of [-2, -7.5, -13]) { lamp(-4, H2, z, 4.5, 0.9); lamp(4, H2, z, 4.5, 0.9); }
    lamp(5.5, 6, -18.8, 2.4, 0.6);

    S.door1 = makeDoor(-1.3, 1.3, 0, 3, 2, COL.a);
    S.exit = makeDoor(4.4, 6.6, LEDGE, 5.4, -16.3, COL.ok);
    S.plateA = makePlate(-2.8, 0, 6.5, 1.6, COL.a);
    S.plateB = makePlate(-4.5, 0, -3, 1.6, COL.b);
    S.plateD = makePlate(6.9, LEDGE, -11, 1.5, COL.b);
    S.wireA = wire([[-2.8, 5.6], [-2.8, 3.2], [0, 3.2], [0, 2.35]], 0, COL.a);
    S.wireB = wire([[-4.5, -3.9], [-4.5, -5.4], [4.2, -5.4], [4.2, -6.35]], 0, COL.b);
    S.wireD = wire([[6.9, -10.15], [6.9, -9.75], [4.2, -9.75], [4.2, -9.35]], LEDGE, COL.b);

    // 승강기: 바닥에서 윗단까지 오르는 기둥 (기둥이라 밑에 깔리지 않는다)
    const lm = new THREE.Group(); lm.position.set(4.2, 0, -7.7); R.group.add(lm);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 2.6), M.steel); deck.castShadow = !low(); deck.receiveShadow = true; lm.add(deck);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 2.62), glow(COL.b)); lm.add(rim);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 1.7), M.trim); lm.add(pillar);
    S.lift = { top: 0.14, deck, rim, pillar, moving: false, s: R.world.add({ kind: 'box', x: 4.2, y: 0.07, z: -7.7, hx: 1.2, hy: 0.07, hz: 1.3, moving: true, cam: true }) };

    // 문제 화면: 윗단 앞면에 붙어 있어서 위에서는 보이지 않는다
    S.screen = board(-2.6, 1.35, -8.96, 6.5, 2.03, 0, (x, w, h) => {
      screenBg(x, w, h, '위에 있는 짝에게 읽어 주세요');
      // 오른쪽 위: 맞힌 문제 수
      x.textAlign = 'right'; x.fillStyle = '#ffd34d'; x.fillText(`${Math.min(S.count + (S.solved ? 0 : 1), NEED)} / ${NEED}`, w - h * 0.11, h * 0.15);
      if (S.q) drawRich(x, S.q.q, w / 2, h * 0.58, w * 0.92, h * 0.7, h * 0.25, '#ffffff');
    });
    // 보기 발판 4개와 그 뒤 벽의 보기 판
    S.answers = [-6.2, -3.6, -1.0, 1.6].map((px, i) => {
      const p = makePlate(px, LEDGE, -13.2, 1.7, SHAPES[i][1], SHAPES[i][0]);
      p.sign = board(px, LEDGE + 0.95, -15.97, 2.1, 1.18, 0, (x, w, h) => {
        x.fillStyle = p.state === 'ok' ? '#0c6b4c' : p.state === 'bad' ? '#7a1f2b' : '#14202b'; x.fillRect(0, 0, w, h);
        x.fillStyle = SHAPES[i][1]; x.fillRect(0, 0, w, h * 0.05);
        x.font = `800 ${Math.round(h * 0.22)}px Pretendard, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHAPES[i][0], w / 2, h * 0.21);
        if (S.q?.choices[i] !== undefined) drawRich(x, S.q.choices[i], w / 2, h * 0.63, w * 0.9, h * 0.6, h * 0.34, '#ffffff');
      }, { frame: false, res: 240 });
      return p;
    });
    makeCube(5.8, 0, -1.5);
    newQuestion();
  },
  step(dt) {
    updatePlate(S.plateA, dt); updatePlate(S.plateB, dt); updatePlate(S.plateD, dt);
    S.door1.want = S.plateA.pressed; S.exit.want = S.solved;
    updateDoor(S.door1, dt); updateDoor(S.exit, dt);
    const up = S.plateB.pressed || S.plateD.pressed;
    // 승강기
    const L = S.lift, target = up ? LEDGE : 0.14, old = L.top;
    L.top = clamp(L.top + Math.sign(target - L.top) * 1.5 * dt, Math.min(old, target), Math.max(old, target));
    const s = L.s; s.dy = L.top - old; s.dx = s.dz = s.dyaw = 0; s.hy = L.top / 2; s.y = L.top / 2;
    L.deck.position.y = L.top - 0.07; L.rim.position.y = L.top - 0.15;
    L.pillar.scale.y = Math.max(0.01, L.top - 0.14); L.pillar.position.y = (L.top - 0.14) / 2;
    if ((s.dy !== 0) !== L.moving) { L.moving = s.dy !== 0; if (L.moving) sfx('toggle', 0.5); }
    L.rim.material.color.set(up ? COL.ok : COL.b);
    S.wireA.set(S.plateA.pressed); S.wireB.set(S.plateB.pressed); S.wireD.set(S.plateD.pressed);

    // 보기 발판
    if (R.mirror) { for (const p of S.answers) updatePlate(p, dt, false); return; }
    if (S.lockT > 0) { S.lockT -= dt; if (S.lockT <= 0 && !S.solved) newQuestion(); }
    S.answers.forEach((p, i) => {
      const hit = updatePlate(p, dt, false);
      if (!hit || S.solved || S.lockT > 0 || i >= S.q.choices.length) return;
      if (i === S.q.answer) {
        S.count++; p.state = 'ok'; p.sign.redraw(); right();
        if (S.count >= NEED) { S.solved = true; S.screen.redraw(); stage(4); }
        else { S.lockT = 1.6; tell(`정답! ${NEED - S.count}문제 더 맞혀요.`, 5); }
      }
      else {
        S.lockT = 1.6; p.state = 'bad'; p.sign.redraw(); knockChar(p.by, 0, 5.5, 4.5, 0.5);
        wrongAnswer('아쉬워요. 새 문제를 다시 읽어 달라고 해요.');
      }
    });

    const bs = chars.map(c => c.body), inBig = b => b.z < 1.2;
    if (R.stage === 0 && bs.some(inBig)) stage(1);
    if (R.stage === 1 && bs.every(inBig)) stage(2);
    if (R.stage === 2 && bs.some(b => b.y > LEDGE - 0.2 && b.grounded && b.z < -9)) stage(3);
    if (bs.every(b => b.z < -17.5 && b.y > LEDGE - 0.3)) finish();
  },
  // 방장이 정한 값: 문제, 보기 판 상태, 풀렸는지
  snap() { return { q: S.q, sv: S.solved, n: S.count, st: S.answers.map(p => p.state || 0) }; },
  apply(o) {
    if (o.n !== S.count || o.sv !== S.solved) { S.count = o.n; S.solved = o.sv; S.screen.redraw(); }
    if (o.q.q !== S.q.q || o.q.choices.join('|') !== S.q.choices.join('|')) setQuestion(o.q);
    S.answers.forEach((p, i) => { const st = o.st[i] || null; if (st !== p.state) { p.state = st; if (i < S.q.choices.length) p.sign.redraw(); } });
    S.solved = o.sv;
  },
};
