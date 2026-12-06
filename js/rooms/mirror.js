// 「대칭 거울실」(5-2 합동과 대칭): 가운데 유리벽이 대칭축이다. 한 사람 쪽에 켜진 무늬를 보고,
// 다른 사람이 자기 쪽 칸을 밟아 대칭인 무늬를 만든다. 선대칭 두 번(역할을 바꿔서), 점대칭 한 번.
import * as THREE from 'three';
import { low } from '../engine/core.js';
import { R, M, COL, NAMES, chars, glass, glow, board, screenBg, drawRich, shell, exits, sfx, tell, stage, right } from '../kit.js';

const H = 7, N = 5, C = 1.4, ZT = 3.5;            // 한쪽 5×5칸
const ROUNDS = [{ lead: 0, point: false }, { lead: 1, point: false }, { lead: 0, point: true }];
let S = null;

// 칸 번호: c는 유리벽에서 바깥쪽으로 0~4, r은 출발 쪽에서 안쪽으로 0~4
const cellOf = (b, side) => {
  const c = Math.floor(((side ? b.x : -b.x) - 0.2) / C), r = Math.floor((ZT - b.z) / C);
  if (!b.grounded) return -2;          // 뛰는 중: 칸을 바꾸지 않는다 (제자리에서 뛰었다고 칸이 꺼지면 안 된다)
  return b.y < 0.3 && c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1;
};
// 따라 하는 쪽이 만들어야 할 칸: 선대칭은 같은 번호, 점대칭은 줄을 뒤집는다
const goalOf = (k, point) => point ? (N - 1 - Math.floor(k / N)) * N + k % N : k;

function paint() {
  const rd = ROUNDS[Math.min(S.round, ROUNDS.length - 1)], done = S.solved;
  for (const side of [0, 1]) S.tiles[side].forEach((t, k) => {
    const on = done ? false : side === rd.lead ? S.pats[S.round].includes(k) : S.on.includes(k);
    t.material = on ? (side === rd.lead ? S.mLead : S.mOn) : S.mOff;
  });
  S.banner.redraw(); S.dot.visible = !done && rd.point;
}

export default {
  id: 'mirror', name: '대칭 거울실', unit: { key: '5-2', name: '합동과 대칭' },
  spawns: [[-4, 0, 8.5], [4, 0, 8.5]],
  stages: [
    ['짝의 무늬와 대칭인 무늬 만들기', '유리벽이 대칭축이에요. 노란 무늬와 대칭이 되게 내 쪽 칸을 밟아요.'],
    ['점대칭 무늬 만들기', '이번엔 점대칭! 가운데 점을 중심으로 반 바퀴 돌린 자리예요.'],
    ['각자 초록 문으로 나가기', '모두 맞혔어요! 문이 열렸어요.'],
  ],
  build() {
    const pats = ROUNDS.map(() => { const s = new Set(); while (s.size < 4) s.add(Math.floor(R.rand() * N * N)); return [...s]; });
    S = { pats, round: 0, on: [], solved: false, last: [-1, -1], tiles: [[], []] }; R.debug = S;
    S.ex = shell(-9, 9, -10, 10, H, [-4.5, 4.5]);
    glass(-0.1, 0.1, 0, H, -10, 10);
    const mk = c => low() ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: c, emissiveIntensity: 0.35 });
    S.mOff = M.ledge; S.mLead = mk('#ffd34d'); S.mOn = mk('#2fd6c3');
    for (const side of [0, 1]) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(C - 0.12, 0.06, C - 0.12), S.mOff);
      t.position.set((side ? 1 : -1) * (0.2 + (c + 0.5) * C), 0.03, ZT - (r + 0.5) * C); t.receiveShadow = true; R.group.add(t); S.tiles[side].push(t);
    }
    // 점대칭의 중심
    S.dot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), glow(COL.bad)); S.dot.position.set(0, 0.06, ZT - N * C / 2); S.dot.visible = false; R.group.add(S.dot);
    // 양쪽에서 다 보이는 안내판(뒷벽 가운데 위)
    S.banner = board(0, 4.9, -9.96, 12, 2, 0, (x, w, h) => {
      const rd = ROUNDS[Math.min(S.round, ROUNDS.length - 1)];
      screenBg(x, w, h, `${Math.min(S.round + 1, ROUNDS.length)} / ${ROUNDS.length}`);
      drawRich(x, S.solved ? '모두 맞혔어요!' : `${rd.point ? '점대칭' : '선대칭'}: ${NAMES[1 - rd.lead]}이 칸을 밟아요`, w / 2, h * 0.6, w * 0.92, h * 0.6, h * 0.4, '#ffffff');
    });
    paint();
  },
  step(dt) {
    if (!R.mirror && !S.solved) {
      const rd = ROUNDS[S.round], f = 1 - rd.lead, k = cellOf(chars[f].body, f);
      // 따라 하는 사람이 새 칸에 들어설 때마다 그 칸이 켜지거나 꺼진다
      if (k !== -2 && k !== S.last[f]) {
        S.last[f] = k;
        if (k >= 0) { const i = S.on.indexOf(k); if (i < 0) S.on.push(k); else S.on.splice(i, 1); sfx('plate', 0.5); R.emit?.({ t: 'fx', n: 'plate' }); paint(); }
      }
      const want = S.pats[S.round].map(x => goalOf(x, rd.point)).sort((a, b) => a - b).join();
      if (S.on.slice().sort((a, b) => a - b).join() === want) {
        S.round++; S.on = []; S.last = [-1, -1]; right();
        if (S.round >= ROUNDS.length) { S.solved = true; stage(2); }
        else if (ROUNDS[S.round].point) stage(1);
        else tell('맞았어요! 이번엔 역할을 바꿔요.', 5);
        paint();
      }
    }
    exits(S.ex, S.solved, dt);
  },
  snap() { return { r: S.round, on: S.on, sv: S.solved }; },
  apply(o) { if (o.r !== S.round || o.sv !== S.solved || o.on.join() !== S.on.join()) { S.round = o.r; S.on = o.on.slice(); S.solved = o.sv; paint(); } },
};
