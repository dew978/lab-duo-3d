// 시험실 03 「부피 창고」: 가로·세로·높이 발판으로 가운데 상자를 키우고 줄인다.
// 부피는 A 쪽 벽에만, 겉넓이는 B 쪽 벽에만 적혀 있다. 둘이 확인 발판을 함께 밟으면 판정한다.
import * as THREE from 'three';
import { low } from '../engine/core.js';
import { R, M, COL, chars, block, glass, lamp, makePlate, updatePlate, makeDoor, updateDoor, alcove, board, screenBg, drawRich, canvasTex, sfx, tell, stage, wrongAnswer, right, finish } from '../kit.js';

const H = 8, CX = 0, CZ = -1, MAX = 5;
const ri = (a, b) => a + Math.floor(R.rand() * (b - a + 1));
const vol = d => d[0] * d[1] * d[2], area = d => 2 * (d[0] * d[1] + d[1] * d[2] + d[2] * d[0]);
let S = null;

function redrawBox() {
  const [l, w, h] = S.dims, m = new THREE.Matrix4(); let n = 0;
  for (let x = 0; x < l; x++) for (let y = 0; y < h; y++) for (let z = 0; z < w; z++) {
    m.setPosition(CX - l / 2 + x + 0.5, 0.12 + y + 0.5, CZ - w / 2 + z + 0.5); S.cubes.setMatrixAt(n++, m);
  }
  S.cubes.count = n; S.cubes.instanceMatrix.needsUpdate = true;
  const { x, t } = S.tag; x.clearRect(0, 0, 768, 128);
  x.fillStyle = 'rgba(15,26,35,.88)'; x.beginPath(); x.roundRect(4, 4, 760, 120, 30); x.fill();
  drawRich(x, `가로 ${l} · 세로 ${w} · 높이 ${h}`, 384, 66, 720, 100, 62, '#ffffff'); t.needsUpdate = true;
  S.tagSprite.position.y = h + 1.3;
}

export default {
  id: 'volume', name: '부피 창고', unit: { key: '6-1', name: '직육면체의 부피와 겉넓이' },
  spawns: [[-5, 0, 9.5], [5, 0, 9.5]],
  stages: [
    ['부피와 겉넓이가 맞는 상자 만들기', '발판을 밟아 상자 크기를 바꿔요. 벽의 숫자를 서로 알려 주세요.'],
    ['다 됐으면 둘이 확인 발판 밟기', '상자가 다 됐으면 초록 확인 발판을 둘이 함께 밟아요.'],
    ['각자 초록 문으로 나가기', '맞았어요! 문이 열렸어요.'],
  ],
  build() {
    let target; do { target = [ri(1, MAX), ri(1, MAX), ri(1, MAX)]; } while (vol(target) < 6 || (target[0] === target[1] && target[1] === target[2]));
    S = { dims: [1, 1, 1], target, solved: false, lock: 0, touched: false };
    R.debug = S;          // 시험용
    const W = M.wall;
    block(-10.6, 10.6, -1, 0, -14.6, 12.6, M.floor);
    block(-10.6, -10, 0, H, -14.6, 12.6, W); block(10, 10.6, 0, H, -14.6, 12.6, W); block(-10.6, 10.6, 0, H, 12, 12.6, W);
    block(-10.6, 10.6, H, H + 0.3, -14.6, 12.6, W);
    // 뒷벽과 양쪽 나가는 문
    block(-10.6, -6.5, 0, H, -14.6, -14, W); block(-4.3, 4.3, 0, H, -14.6, -14, W); block(6.5, 10.6, 0, H, -14.6, -14, W);
    block(-6.5, -4.3, 3, H, -14.6, -14, W); block(4.3, 6.5, 3, H, -14.6, -14, W);
    S.exits = [makeDoor(-6.5, -4.3, 0, 3, -14.3, COL.ok), makeDoor(4.3, 6.5, 0, 3, -14.3, COL.ok)];
    S.goalZ = alcove(-5.4, 0, -14.6, 3.6).z; alcove(5.4, 0, -14.6, 3.6);
    for (const z of [8, 0, -8]) { lamp(-6, H, z, 4.5, 0.9); lamp(6, H, z, 4.5, 0.9); }
    // 가운데 벽(막힘) + 상자가 든 유리 칸: 서로는 유리 칸을 통해서만 보인다
    block(-0.3, 0.3, 0, H, 2, 12, W); block(-0.3, 0.3, 0, H, -14, -4, W);
    glass(-3, 3, 0, 6.4, 1.88, 2.12); glass(-3, 3, 0, 6.4, -4.12, -3.88); glass(-3.12, -2.88, 0, 6.4, -4, 2); glass(2.88, 3.12, 0, 6.4, -4, 2);
    block(-2.8, 2.8, 0, 0.12, -3.8, 1.8, M.trim, { solid: false });
    // 상자: 쌓기나무를 한꺼번에 그린다
    // 낱개가 세어지도록 면마다 어두운 테두리를 두른다
    const ft = canvasTex(128, 128); ft.x.fillStyle = '#0d6f66'; ft.x.fillRect(0, 0, 128, 128); ft.x.fillStyle = '#3fe0cd'; ft.x.beginPath(); ft.x.roundRect(9, 9, 110, 110, 12); ft.x.fill();
    const cm = low() ? new THREE.MeshLambertMaterial({ map: ft.t }) : new THREE.MeshStandardMaterial({ map: ft.t, roughness: 0.45, emissive: '#0c6b60', emissiveIntensity: 0.3 });
    S.cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.98, 0.98), cm, MAX * MAX * MAX); S.cubes.castShadow = !low(); S.cubes.frustumCulled = false; R.group.add(S.cubes);
    S.tag = canvasTex(768, 128);
    S.tagSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.tag.t, transparent: true, depthTest: false })); S.tagSprite.scale.set(4.2, 0.7, 1); S.tagSprite.position.set(CX, 2, CZ); S.tagSprite.renderOrder = 10; R.group.add(S.tagSprite);
    redrawBox();
    // 글자판: 가운데 벽의 양쪽 면
    board(-0.36, 1.9, 7, 4.2, 2.3, -Math.PI / 2, (x, w, h) => {
      screenBg(x, w, h, '짝에게 알려 주세요');
      drawRich(x, `부피 ${vol(S.target)} ㎤`, w / 2, h * 0.52, w * 0.9, h * 0.42, h * 0.32, '#ffffff');
      drawRich(x, '쌓기나무 한 개가 1 ㎤', w / 2, h * 0.85, w * 0.9, h * 0.17, h * 0.12, '#b8c9d4');
    });
    board(0.36, 1.9, 7, 4.2, 2.3, Math.PI / 2, (x, w, h) => {
      screenBg(x, w, h, '짝에게 알려 주세요');
      drawRich(x, `겉넓이 ${area(S.target)} ㎠`, w / 2, h * 0.52, w * 0.9, h * 0.42, h * 0.32, '#ffffff');
      drawRich(x, '쌓기나무 한 면이 1 ㎠', w / 2, h * 0.85, w * 0.9, h * 0.17, h * 0.12, '#b8c9d4');
    });
    // 조작 발판: A는 가로와 높이 올리기, B는 세로와 높이 내리기 (높이는 둘이 힘을 합쳐야 한다)
    const ctl = (x, z, label, color, axis, d, rot) => { const p = makePlate(x, 0, z, 1.5, color, label, rot); p.axis = axis; p.d = d; return p; };
    S.ctl = [
      ctl(-4.4, 0.8, '가로 +', COL.a, 0, 1, 0), ctl(-4.4, -1.2, '가로 −', COL.a, 0, -1, 0), ctl(-4.4, -3.2, '높이 +', '#c9a6ff', 2, 1, 0),
      ctl(4.4, 0.8, '세로 +', COL.b, 1, 1, 0), ctl(4.4, -1.2, '세로 −', COL.b, 1, -1, 0), ctl(4.4, -3.2, '높이 −', '#c9a6ff', 2, -1, 0),
    ];
    S.check = [makePlate(-5.4, 0, -9, 2, COL.ok, '확인'), makePlate(5.4, 0, -9, 2, COL.ok, '확인')];
  },
  step(dt) {
    for (const p of S.ctl) {
      if (!updatePlate(p, dt, false) || S.solved || R.mirror) continue;
      const v = S.dims[p.axis] + p.d;
      if (v < 1 || v > MAX) { sfx('wrong', 0.3); tell(v < 1 ? '더 줄일 수 없어요.' : `한 변은 ${MAX}칸까지예요.`, 4); continue; }
      S.dims[p.axis] = v; redrawBox(); sfx('toggle', 0.6);
      if (!S.touched) { S.touched = true; stage(1); }
    }
    if (S.lock > 0) S.lock -= dt;
    updatePlate(S.check[0], dt, false); updatePlate(S.check[1], dt, false);
    const both = S.check[0].pressed && S.check[1].pressed;
    if (both && !S.wasBoth && !S.solved && S.lock <= 0 && !R.mirror) {
      const vOk = vol(S.dims) === vol(S.target), aOk = area(S.dims) === area(S.target);
      if (vOk && aOk) { S.solved = true; right(); stage(2); }
      else { S.lock = 1; wrongAnswer(vOk ? '부피는 맞아요. 겉넓이가 달라요. 부피가 같은 다른 모양을 찾아보세요.' : aOk ? '겉넓이는 맞아요. 부피가 달라요.' : '부피와 겉넓이가 모두 달라요.'); }
    }
    S.wasBoth = both;
    for (const d of S.exits) { d.want = S.solved; updateDoor(d, dt); }
    if (chars.every(c => c.body.z < S.goalZ)) finish();
  },
  snap() { return { d: S.dims, sv: S.solved }; },
  apply(o) {
    if (o.d.join() !== S.dims.join()) { S.dims = o.d.slice(); redrawBox(); sfx('toggle', 0.6); }
    S.solved = o.sv;
  },
};
