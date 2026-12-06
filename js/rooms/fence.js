// 「울타리 넓이실」(5-1 다각형의 둘레와 넓이): 바닥 눈금 위에서 둘이 선 칸이 직사각형의 마주 보는 꼭짓점이 된다.
// 넓이는 A 쪽 벽에만, 둘레는 B 쪽 벽에만 적혀 있다. 맞는 울타리를 만들고 잠깐 멈춰 서면 판정한다. 2번.
import * as THREE from 'three';
import { R, M, COL, chars, block, glow, board, screenBg, drawRich, shell, exits, floatTag, tell, stage, right } from '../kit.js';

const H = 7, N = 8, C = 1.5, X0 = -6, Z0 = 5, ROUNDS = 2, HOLD = 1.4;      // 눈금 8×8칸, 한 칸 1.5m(= 문제에서는 1 m)
const ri = (a, b) => a + Math.floor(R.rand() * (b - a + 1));
let S = null;

const cellOf = b => { const i = Math.floor((b.x - X0) / C), j = Math.floor((Z0 - b.z) / C); return b.grounded && b.y < 0.3 && i >= 0 && i < N && j >= 0 && j < N ? [i, j] : null; };

export default {
  id: 'fence', name: '울타리 넓이실', unit: { key: '5-1', name: '다각형의 둘레와 넓이' },
  spawns: [[-4, 0, 10.5], [4, 0, 10.5]],
  stages: [
    ['넓이와 둘레가 맞는 울타리 만들기', '둘이 선 칸이 울타리의 마주 보는 꼭짓점이에요. 벽의 숫자를 서로 알려 주세요.'],
    ['둘 다 초록 문으로 나가기', '울타리를 다 만들었어요! 문이 열렸어요.'],
  ],
  build() {
    // 넓이와 둘레가 같은 다른 직사각형이 없도록 가로·세로를 고른다(둘 다 알면 답은 하나)
    const targets = []; while (targets.length < ROUNDS) { const w = ri(2, 7), h = ri(2, 7); if (w !== h && !targets.some(t => t[0] * t[1] === w * h)) targets.push([w, h]); }
    S = { targets, round: 0, hold: 0, solved: false, boards: [] }; R.debug = S;
    S.ex = shell(-8, 8, -11, 13, H, [0]);
    block(-0.3, 0.3, 0, H, 6.5, 13, M.wall);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1;
      S.boards.push(board(s * 0.36, 2, 10, 4.6, 2.4, s * Math.PI / 2, (x, w, h) => {
        screenBg(x, w, h, `짝에게 알려 주세요 · ${Math.min(S.round + 1, ROUNDS)} / ${ROUNDS}`);
        const [tw, th] = S.targets[Math.min(S.round, ROUNDS - 1)];
        drawRich(x, i ? `둘레 ${2 * (tw + th)} m` : `넓이 ${tw * th} ㎡`, w / 2, h * 0.52, w * 0.9, h * 0.42, h * 0.32, '#ffffff');
        drawRich(x, '바닥 한 칸의 한 변이 1 m', w / 2, h * 0.85, w * 0.9, h * 0.17, h * 0.12, '#b8c9d4');
      }));
    }
    // 바닥 눈금
    const line = glow('#7f8d98');
    for (let k = 0; k <= N; k++) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(N * C, 0.02, 0.06), line); a.position.set(X0 + N * C / 2, 0.012, Z0 - k * C); R.group.add(a);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, N * C), line); b.position.set(X0 + k * C, 0.012, Z0 - N * C / 2); R.group.add(b);
    }
    S.rectM = new THREE.MeshBasicMaterial({ color: COL.b, transparent: true, opacity: 0.45, depthWrite: false });
    S.rect = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 1), S.rectM); S.rect.visible = false; R.group.add(S.rect);
    S.tag = floatTag(0, 2.5, -1, 3.6); S.tag.sprite.visible = false;
  },
  step(dt) {
    const a = cellOf(chars[0].body), b = cellOf(chars[1].body), show = !!(a && b) && !S.solved;
    S.rect.visible = S.tag.sprite.visible = show;
    let match = false;
    if (show) {
      const w = Math.abs(a[0] - b[0]) + 1, h = Math.abs(a[1] - b[1]) + 1, i0 = Math.min(a[0], b[0]), j0 = Math.min(a[1], b[1]);
      S.rect.scale.set(w * C, 1, h * C); S.rect.position.set(X0 + (i0 + w / 2) * C, 0.03, Z0 - (j0 + h / 2) * C);
      const key = w + 'x' + h; if (key !== S.key) { S.key = key; S.tag.set(`가로 ${w} m · 세로 ${h} m`); }
      S.tag.sprite.position.set(S.rect.position.x, 2.5, S.rect.position.z);
      const [tw, th] = S.targets[S.round]; match = (w === tw && h === th) || (w === th && h === tw);
    }
    S.rectM.color.set(match ? COL.ok : COL.b);
    // 맞는 울타리로 잠깐 서 있으면 통과 (지나가다 우연히 맞는 것은 세지 않는다)
    if (!R.mirror && !S.solved) {
      S.hold = match ? S.hold + dt : 0;
      if (S.hold > HOLD) {
        S.hold = 0; S.round++; right();
        if (S.round >= ROUNDS) { S.solved = true; stage(1); }
        else { S.boards.forEach(x => x.redraw()); tell('맞았어요! 한 번 더. 벽의 새 숫자를 보고 와요.', 6); }
      }
    }
    exits(S.ex, S.solved, dt);
  },
  snap() { return { r: S.round, sv: S.solved }; },
  apply(o) { if (o.r !== S.round || o.sv !== S.solved) { S.round = o.r; S.solved = o.sv; S.boards.forEach(x => x.redraw()); } },
};
