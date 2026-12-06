// 「신호 다리」: 방이 유리로 길게 나뉜다. 왼쪽(건너는 사람)은 구덩이 위 빈칸 세 개를 건너고, 오른쪽(신호하는 사람)은 정답 발판을 밟는다.
// 문제는 건너는 쪽 유리에만 붙어 있고(오른쪽에서는 뒷면만 보임), 보기는 오른쪽 발판에만 있다. 맞는 발판을 밟고 있는 동안만 다리가 놓인다.
// 어느 단원의 문제든 쓸 수 있는 방이다.
import * as THREE from 'three';
import { low } from '../engine/core.js';
import { R, M, COL, SHAPES, NAMES, chars, block, glass, lamp, makePlate, updatePlate, makeDoor, updateDoor, alcove, board, screenBg, drawRich, makeQuestion, tell, stage, wrongAnswer, right, knockChar, finish, sfx } from '../kit.js';

const H = 7, PIT = -4, NEED = 3;
// 건너는 쪽 바닥(섬)과 빈칸: 빈칸은 4m라 뛰어서는 못 건넌다
const GAPS = [[2, 6], [-5.5, -1.5], [-13, -9]];        // [z 끝, z 시작] (건너는 방향은 -Z)
const BOARD_Z = [7.2, 0.25, -7.25];                      // 각 빈칸 앞 섬의 문제 판
const BX = -4, BW = 1.2;                                  // 다리 가운데와 반폭
const PZ = [5, 2.5, 0, -2.5], PLX = 4.2;                  // 신호 발판
let S = null;

function setQuestion(q) {
  S.q = q; S.sel = -1;
  S.boards.forEach(b => b.redraw());
  S.plates.forEach((p, i) => { const on = i < q.choices.length; p.sign.group.visible = p.top.visible = on; p.state = null; p.setLabel(on ? q.choices[i] : ''); if (on) p.sign.redraw(); });
}
function newQuestion() { setQuestion(R.mirror || S.gap >= NEED ? { q: '', choices: [], answer: -1 } : makeQuestion()); }
const okMat = () => low() ? new THREE.MeshLambertMaterial({ color: '#8ff0c8' }) : new THREE.MeshStandardMaterial({ color: '#8ff0c8', roughness: 0.5, emissive: COL.ok, emissiveIntensity: 0.35 });
const ghostMat = () => new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.32, depthWrite: false });
// 다리 한 칸: on이면 밟을 수 있다
function setSpan(sp, on) {
  if (sp.on === on) return; sp.on = on;
  sp.solid.enabled = on; sp.mesh.material = on ? S.okM : S.ghostM;
}

export default {
  id: 'bridge', name: '신호 다리', unit: null,
  spawns: [[-4, 0, 10.5], [4, 0, 10.5]],
  stages: [
    ['문제 읽고 다리 놓기', '왼쪽은 문제를 읽고, 오른쪽은 정답 발판에 서요.'],
    ['끝의 발판 밟기', '다 건넜어요! 끝의 발판을 밟아 짝의 다리를 놓아요.'],
    ['둘 다 초록 문으로 나가기', '다리가 놓였어요. 함께 나가요!'],
  ],
  build() {
    S = { gap: 0, sel: -1, lock: 0, fresh: false, held: false, fin: false, finK: 0, solved: false, q: null, boards: [], plates: [], spans: [], okM: okMat(), ghostM: ghostMat() }; R.debug = S;
    R.killY = -2.4;
    const W = M.wall;
    // 바닥: 신호 쪽은 출발부터 z=-4까지, 건너는 쪽은 출발 칸과 섬 둘, 끝은 함께 쓰는 바닥
    block(0, 8.6, PIT, 0, -4, 12.6, M.floor);
    block(-8.6, 0, PIT, 0, 6, 12.6, M.floor);
    block(-8.6, 0, PIT, 0, -1.5, 2, M.floor);
    block(-8.6, 0, PIT, 0, -9, -5.5, M.floor);
    block(-8.6, 8.6, PIT, 0, -21.6, -13, M.floor);
    block(-8.6, 8.6, PIT - 1, PIT, -13, 6, M.pit);
    // 벽, 천장, 나가는 문
    block(-8.6, -8, PIT, H, -21.6, 12.6, W); block(8, 8.6, PIT, H, -21.6, 12.6, W); block(-8.6, 8.6, 0, H, 12, 12.6, W);
    block(-8.6, -1.2, 0, H, -21.6, -21, W); block(1.2, 8.6, 0, H, -21.6, -21, W); block(-1.2, 1.2, 3, H, -21.6, -21, W);
    block(-8.6, 8.6, H, H + 0.3, -21.6, 12.6, W);
    for (const z of [9, 2, -5, -12, -17.5]) { lamp(-4, H, z, 4, 0.8); lamp(4, H, z, 4, 0.8); }
    // 길게 나누는 유리
    glass(-0.12, 0.12, PIT, H, -13, 12);
    S.exit = makeDoor(-1.2, 1.2, 0, 3, -21.3, COL.ok);
    S.goalZ = alcove(0, 0, -21.6).z;

    // 다리 칸 3개 (꺼져 있으면 희미한 자리만 보인다). 고정되기 전에는 여기서 떨어져도 마지막 섬으로 돌아간다
    S.spans = GAPS.map(([z0, z1]) => { const b = block(BX - BW, BX + BW, -0.4, 0, z0, z1, S.ghostM, { tile: 1.6 }); b.solid.enabled = false; b.solid.noSafe = true; return { ...b, on: false }; });
    // 신호 쪽 다리: 끝의 발판을 밟으면 뻗어 나온다
    S.final = block(4.2 - BW, 4.2 + BW, -0.4, 0, -13, -4, S.okM, { tile: 1.6 });
    S.final.solid.enabled = false; S.final.mesh.scale.z = 0.001; S.final.mesh.position.z = -4;
    S.finPlate = makePlate(-4, 0, -15.5, 1.8, COL.a, '다리');

    // 문제 판: 건너는 쪽 유리에 붙어 -X를 본다 (오른쪽에서는 뒷면만 보인다)
    S.boards = BOARD_Z.map((z, k) => board(-0.2, 2.3, z, 3.4, 2, -Math.PI / 2, (x, w, h) => {
      screenBg(x, w, h, `${k + 1}번 다리 · 짝에게 읽어 주세요`);
      const text = S.gap > k ? '건넜어요!' : S.gap < k ? '앞의 다리를 먼저 건너요' : S.q?.q || '';
      drawRich(x, text, w / 2, h * 0.6, w * 0.9, h * 0.66, h * 0.24, S.gap === k ? '#ffffff' : '#8fa3b0');
    }));
    // 신호 발판 4개와 바깥 벽의 보기 판
    S.plates = PZ.map((z, i) => {
      const p = makePlate(PLX, 0, z, 1.8, SHAPES[i][1], '');
      p.sign = board(7.94, 1.7, z, 2.2, 1.3, -Math.PI / 2, (x, w, h) => {
        x.fillStyle = p.state === 'ok' ? '#0c6b4c' : p.state === 'bad' ? '#7a1f2b' : '#14202b'; x.fillRect(0, 0, w, h);
        x.fillStyle = SHAPES[i][1]; x.fillRect(0, 0, w, h * 0.06);
        x.font = `800 ${Math.round(h * 0.22)}px Pretendard, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHAPES[i][0], w / 2, h * 0.21);
        if (S.q?.choices[i] !== undefined) drawRich(x, S.q.choices[i], w / 2, h * 0.63, w * 0.9, h * 0.6, h * 0.34, '#ffffff');
      }, { res: 200 });
      return p;
    });
    board(7.94, 2.3, 8.8, 3.4, 1.7, -Math.PI / 2, (x, w, h) => { screenBg(x, w, h, '신호하는 쪽'); drawRich(x, '짝이 읽는 문제의 정답 발판에 서 있어요', w / 2, h * 0.6, w * 0.9, h * 0.62, h * 0.24, '#ffffff'); });
    newQuestion();
  },
  step(dt) {
    // 신호 발판: 방장이 판정한다
    S.plates.forEach((p, i) => {
      const hit = updatePlate(p, dt, false);
      if (!hit || R.mirror || S.gap >= NEED || S.lock > 0 || i >= S.q.choices.length) return;
      if (i === S.q.answer) {
        if (S.sel !== i) { S.sel = i; p.state = 'ok'; p.sign.redraw(); right(); tell(`${NAMES[0]}, 다리가 놓였어요! 건너요.`, 5); }
      } else {
        S.sel = -1; S.lock = 1.6; S.fresh = true; p.state = 'bad'; p.sign.redraw();
        knockChar(p.by, 0, 5, 4.5, 0.5);
        wrongAnswer('아쉬워요. 새 문제가 나와요. 다시 읽어 주세요.');
      }
    });
    if (!R.mirror) {
      if (S.lock > 0) { S.lock -= dt; if (S.lock <= 0 && S.fresh) { S.fresh = false; newQuestion(); } }
      S.held = S.gap < NEED && S.sel >= 0 && S.plates[S.sel].pressed;
      // 건너는 사람이 다음 섬(또는 끝 바닥)에 서면 그 칸은 고정되고 다음 문제가 나온다
      if (S.held && chars.some(c => c.body.x < 0 && c.body.grounded && c.body.y > -0.3 && c.body.z < GAPS[S.gap][0] - 0.3)) {
        S.gap++; right();
        if (S.gap >= NEED) { stage(1); newQuestion(); } else { tell(`고정됐어요! ${NEED - S.gap}개 남았어요. 새 문제를 읽어요.`, 5); newQuestion(); }
      }
      updatePlate(S.finPlate, dt, false);
      if (S.gap >= NEED && !S.fin && S.finPlate.pressed) { S.fin = true; S.solved = true; right(); stage(2); }
    } else updatePlate(S.finPlate, dt, false);
    // 다리 칸: 고정된 칸은 늘, 지금 칸은 정답 발판을 밟는 동안만
    S.spans.forEach((sp, k) => { setSpan(sp, k < S.gap || (k === S.gap && S.held)); sp.solid.noSafe = k >= S.gap; });
    // 신호 쪽 다리가 뻗어 나온다
    if (S.fin && S.finK < 1) {
      S.finK = Math.min(1, S.finK + dt); const m = S.final.mesh;
      m.scale.z = Math.max(0.001, S.finK); m.position.z = -4 - 4.5 * S.finK;
      if (S.finK >= 1) { S.final.solid.enabled = true; sfx('door', 0.5); }
    }
    if (R.stage === 0 && S.gap >= NEED) stage(1);
    S.exit.want = S.solved; updateDoor(S.exit, dt);
    if (chars.every(c => c.body.z < S.goalZ)) finish();
  },
  snap() { return { q: S.q, g: S.gap, s: S.sel, h: S.held ? 1 : 0, f: S.fin ? 1 : 0, st: S.plates.map(p => p.state || 0) }; },
  apply(o) {
    if (o.q.q !== S.q.q || o.q.choices.join('|') !== S.q.choices.join('|')) setQuestion(o.q);
    if (o.g !== S.gap) { S.gap = o.g; S.boards.forEach(b => b.redraw()); }
    S.sel = o.s; S.held = !!o.h;
    if (o.f && !S.fin) { S.fin = true; S.solved = true; }
    S.plates.forEach((p, i) => { const st = o.st[i] || null; if (st !== p.state) { p.state = st; if (i < S.q.choices.length) p.sign.redraw(); } });
  },
};
