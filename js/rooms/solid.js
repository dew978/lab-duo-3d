// 「입체 계수실」(6-1 각기둥과 각뿔): 한 사람은 받침대 위의 입체를 보고, 다른 사람은 질문과 수 발판을 본다.
// 묻고 세어 주면 답하는 사람이 맞는 수의 발판을 밟는다. 3번, 역할을 번갈아 가며.
import * as THREE from 'three';
import { low } from '../engine/core.js';
import { R, M, COL, NAMES, chars, block, makePlate, updatePlate, board, screenBg, drawRich, shell, exits, stage, wrongAnswer, right, tell, knockChar } from '../kit.js';

const H = 7, ROUNDS = 3, PX = [1.7, 3.7, 5.7, 7.7];
const PROPS = ['면', '모서리', '꼭짓점'], EUN = ['은', '는', '은'], EUL = ['을', '를', '을'];
const ri = (a, b) => a + Math.floor(R.rand() * (b - a + 1));
let S = null;

// 각기둥·각뿔의 면, 모서리, 꼭짓점 수
const counts = (pyramid, n) => pyramid ? [n + 1, 2 * n, n + 1] : [n + 2, 3 * n, 2 * n];

function solidMesh(pyramid, n) {
  const g = pyramid ? new THREE.ConeGeometry(1.25, 2.3, n, 1) : new THREE.CylinderGeometry(1.15, 1.15, 2.1, n, 1);
  const m = low() ? new THREE.MeshLambertMaterial({ color: '#39d8c6', flatShading: true }) : new THREE.MeshStandardMaterial({ color: '#39d8c6', roughness: 0.45, flatShading: true });
  const grp = new THREE.Group(), mesh = new THREE.Mesh(g, m); mesh.castShadow = !low(); grp.add(mesh);
  grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 20), new THREE.LineBasicMaterial({ color: '#0f1a23' })));
  return grp;
}
function show() {
  const rd = S.rounds[Math.min(S.round, ROUNDS - 1)], done = S.solved;
  for (const side of [0, 1]) {
    S.solids[side].forEach((m, k) => { m.visible = !done && side === rd.see && k === Math.min(S.round, ROUNDS - 1); });
    S.boards[side].redraw();
    S.plates[side].forEach((p, i) => { const act = !done && side !== rd.see; p.setLabel(act ? String(rd.choices[i]) : ''); p.top.visible = act; });
  }
}

export default {
  id: 'solid', name: '입체 계수실', unit: { key: '6-1', name: '각기둥과 각뿔' },
  spawns: [[-4.5, 0, 8.5], [4.5, 0, 8.5]],
  stages: [
    ['짝이 보는 입체를 세어 답하기', '한 명은 입체를 보고, 한 명은 질문을 봐요. 서로 묻고 세어 주세요.'],
    ['각자 초록 문으로 나가기', '모두 맞혔어요! 문이 열렸어요.'],
  ],
  build() {
    const rounds = [], first = ri(0, 1);
    for (let k = 0; k < ROUNDS; k++) {
      const pyramid = (k + first) % 2 === 1, n = ri(3, 6), prop = ri(0, 2), c = counts(pyramid, n), ans = c[prop];
      const set = new Set([ans, ...c]); for (const d of [1, -1, 2, -2, 3]) { if (set.size >= 4) break; if (ans + d > 2) set.add(ans + d); }
      rounds.push({ see: k % 2, pyramid, n, prop, ans, choices: [...set].slice(0, 4).sort((a, b) => a - b) });
    }
    S = { rounds, round: 0, solved: false, lock: 0, solids: [[], []], boards: [], plates: [[], []] }; R.debug = S;
    S.ex = shell(-9, 9, -10, 10, H, [-4.5, 4.5]);
    block(-0.3, 0.3, 0, H, -10, 10, M.wall);          // 서로의 칸은 보이지 않는다
    for (const side of [0, 1]) {
      const s = side ? 1 : -1;
      block(s * 4.5 - 1, s * 4.5 + 1, 0, 0.9, 1.5, 3.5, M.trim, { cast: true });
      rounds.forEach(rd => { const m = solidMesh(rd.pyramid, rd.n); m.position.set(s * 4.5, 0.9 + (rd.pyramid ? 1.15 : 1.05) + 0.25, 2.5); m.visible = false; R.group.add(m); S.solids[side].push(m); });
      S.boards.push(board(s * 0.36, 2, 2.5, 5, 2.5, s * Math.PI / 2, (x, w, h) => {
        const rd = S.rounds[Math.min(S.round, ROUNDS - 1)];
        screenBg(x, w, h, `${Math.min(S.round + 1, ROUNDS)} / ${ROUNDS}`);
        const text = S.solved ? '모두 맞혔어요!' : side === rd.see ? '받침대의 입체를 짝에게 세어 주세요' : `짝이 보는 입체의 ${PROPS[rd.prop]}${EUN[rd.prop]} 모두 몇 개?`;
        drawRich(x, text, w / 2, h * 0.6, w * 0.9, h * 0.62, h * 0.24, '#ffffff');
      }));
      S.plates[side] = PX.map(px => makePlate(s * px, 0, -5, 1.6, side ? COL.b : COL.a, ''));
    }
    show();
  },
  step(dt) {
    for (const g of S.solids) for (const m of g) if (m.visible) m.rotation.y += dt * 0.5;
    if (S.lock > 0) S.lock -= dt;
    for (const side of [0, 1]) S.plates[side].forEach((p, i) => {
      const hit = updatePlate(p, dt, false);
      if (!hit || R.mirror || S.solved || S.lock > 0) return;
      const rd = S.rounds[S.round]; if (side === rd.see || p.by !== chars[side]) return;
      if (rd.choices[i] === rd.ans) {
        S.round++; right();
        if (S.round >= ROUNDS) { S.solved = true; stage(1); } else tell('맞았어요! 이번엔 역할을 바꿔요.', 5);
        show();
      } else { S.lock = 1; knockChar(p.by, 0, 5, 4, 0.5); wrongAnswer(`아쉬워요. ${PROPS[rd.prop]}${EUL[rd.prop]} 다시 세어 달라고 해요.`); }
    });
    exits(S.ex, S.solved, dt);
  },
  snap() { return { r: S.round, sv: S.solved }; },
  apply(o) { if (o.r !== S.round || o.sv !== S.solved) { S.round = o.r; S.solved = o.sv; show(); } },
};
