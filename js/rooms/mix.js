// 「비율 혼합실」(6-2 비례식과 비례배분): A는 빨간 물감, B는 파란 물감의 양을 발판으로 정한다.
// 섞는 비는 A 쪽 벽에만, 전체 양은 B 쪽 벽에만 적혀 있다. 둘이 확인 발판을 함께 밟으면 판정한다.
import * as THREE from 'three';
import { low } from '../engine/core.js';
import { R, M, COL, chars, block, glass, makePlate, updatePlate, board, screenBg, drawRich, shell, exits, floatTag, sfx, tell, stage, wrongAnswer, right } from '../kit.js';

const H = 8, MAXV = 30, RATIOS = [[1, 2], [2, 3], [1, 3], [3, 4], [2, 5], [3, 5], [1, 4]];
const ri = (a, b) => a + Math.floor(R.rand() * (b - a + 1));
let S = null;

function redraw() {
  for (const i of [0, 1]) { const v = S.amt[i], t = S.tanks[i]; t.scale.y = Math.max(0.02, v / 7.5); t.position.y = 0.14 + t.scale.y / 2; }
  S.tag.set(`빨강 ${S.amt[0]} L · 파랑 ${S.amt[1]} L`);
}

export default {
  id: 'mix', name: '비율 혼합실', unit: { key: '6-2', name: '비례식과 비례배분' },
  spawns: [[-5, 0, 9.5], [5, 0, 9.5]],
  stages: [
    ['비와 전체 양이 맞게 물감 채우기', '발판으로 내 물감의 양을 정해요. 벽의 숫자를 서로 알려 주세요.'],
    ['다 됐으면 둘이 확인 발판 밟기', '다 채웠으면 초록 확인 발판을 둘이 함께 밟아요.'],
    ['각자 초록 문으로 나가기', '맞았어요! 문이 열렸어요.'],
  ],
  build() {
    let [a, b] = RATIOS[ri(0, RATIOS.length - 1)]; if (R.rand() < 0.5) [a, b] = [b, a];
    const k = ri(2, Math.floor(MAXV / (a + b)));
    S = { ratio: [a, b], total: (a + b) * k, amt: [0, 0], solved: false, lock: 0, touched: false, tanks: [] }; R.debug = S;
    S.ex = shell(-10, 10, -14, 12, H, [-5.4, 5.4]);
    // 가운데 벽(막힘) + 물감 통이 든 유리 칸
    block(-0.3, 0.3, 0, H, 2, 12, M.wall); block(-0.3, 0.3, 0, H, -14, -4, M.wall);
    glass(-3, 3, 0, 7, 1.88, 2.12); glass(-3, 3, 0, 7, -4.12, -3.88); glass(-3.12, -2.88, 0, 7, -4, 2); glass(2.88, 3.12, 0, 7, -4, 2);
    block(-2.8, 2.8, 0, 0.12, -3.8, 1.8, M.trim, { solid: false });
    ['#ff5d6c', '#4aa8ff'].forEach((c, i) => {
      const m = low() ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: 0.25 });
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1, 28), m); t.position.set(i ? 1.25 : -1.25, 0.2, -1); R.group.add(t); S.tanks.push(t);
      // 5 L마다 눈금 고리
      for (let v = 5; v <= MAXV; v += 5) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 6, 32), M.trim); ring.rotation.x = Math.PI / 2; ring.position.set(t.position.x, 0.14 + v / 7.5, -1); R.group.add(ring); }
    });
    S.tag = floatTag(0, 4.9, -1, 4.6); redraw();
    board(-0.36, 1.9, 7, 4.4, 2.3, -Math.PI / 2, (x, w, h) => {
      screenBg(x, w, h, '짝에게 알려 주세요');
      drawRich(x, `빨강 : 파랑 = ${S.ratio[0]} : ${S.ratio[1]}`, w / 2, h * 0.58, w * 0.92, h * 0.5, h * 0.26, '#ffffff');
    });
    board(0.36, 1.9, 7, 4.4, 2.3, Math.PI / 2, (x, w, h) => {
      screenBg(x, w, h, '짝에게 알려 주세요');
      drawRich(x, `모두 합쳐 ${S.total} L`, w / 2, h * 0.58, w * 0.92, h * 0.5, h * 0.28, '#ffffff');
    });
    const ctl = (x, z, label, color, who, d) => { const p = makePlate(x, 0, z, 1.5, color, label); p.who = who; p.d = d; return p; };
    S.ctl = [
      ctl(-4.4, 0.8, '+1', '#ff8f9a', 0, 1), ctl(-4.4, -1.2, '+5', '#ff8f9a', 0, 5), ctl(-4.4, -3.2, '−1', '#ffc2c8', 0, -1),
      ctl(4.4, 0.8, '+1', '#8cc6ff', 1, 1), ctl(4.4, -1.2, '+5', '#8cc6ff', 1, 5), ctl(4.4, -3.2, '−1', '#c4e1ff', 1, -1),
    ];
    S.check = [makePlate(-5.4, 0, -9, 2, COL.ok, '확인'), makePlate(5.4, 0, -9, 2, COL.ok, '확인')];
  },
  step(dt) {
    for (const p of S.ctl) {
      if (!updatePlate(p, dt, false) || S.solved || R.mirror) continue;
      const v = S.amt[p.who] + p.d;
      if (v < 0 || v > MAXV) { sfx('wrong', 0.3); tell(v < 0 ? '더 뺄 수 없어요.' : `통에는 ${MAXV} L까지 들어가요.`, 4); continue; }
      S.amt[p.who] = v; redraw(); sfx('toggle', 0.6);
      if (!S.touched) { S.touched = true; stage(1); }
    }
    if (S.lock > 0) S.lock -= dt;
    updatePlate(S.check[0], dt, false); updatePlate(S.check[1], dt, false);
    const both = S.check[0].pressed && S.check[1].pressed;
    if (both && !S.wasBoth && !S.solved && S.lock <= 0 && !R.mirror) {
      const [r, b] = S.amt, sumOk = r + b === S.total, ratioOk = r > 0 && b > 0 && r * S.ratio[1] === b * S.ratio[0];
      if (sumOk && ratioOk) { S.solved = true; right(); stage(2); }
      else { S.lock = 1; wrongAnswer(sumOk ? '전체 양은 맞아요. 비가 달라요.' : ratioOk ? '비는 맞아요. 전체 양이 달라요.' : '비와 전체 양이 모두 달라요.'); }
    }
    S.wasBoth = both;
    exits(S.ex, S.solved, dt);
  },
  snap() { return { a: S.amt, sv: S.solved }; },
  apply(o) { if (o.a.join() !== S.amt.join()) { S.amt = o.a.slice(); redraw(); sfx('toggle', 0.6); } S.solved = o.sv; },
};
