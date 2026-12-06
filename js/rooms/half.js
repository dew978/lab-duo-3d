// 「반반 문제실」: 문제가 반쪽씩 두 사람의 칸에 적혀 있다. 서로 읽어 주고 합친 뒤, 정답 칸에 둘이 함께 선다. 3문제.
// 어느 단원의 문제든 쓸 수 있는 방이다.
import * as THREE from 'three';
import { R, M, COL, SHAPES, NAMES, chars, block, makePlate, updatePlate, board, screenBg, drawRich, shell, exits, makeQuestion, tell, stage, wrongAnswer, right, knockChar } from '../kit.js';

const H = 7, NEED = 3, PX = [-6, -2, 2, 6];
let S = null;

// 문제 글을 낱말 단위로 반씩 나눈다 (분수 ⟦1/2⟧는 쪼개지 않는다)
function halves(q) {
  const t = q.match(/⟦[^⟧]*⟧|\S+/g) || [''], k = Math.ceil(t.length / 2);
  return [t.slice(0, k).join(' ') + ' …', '… ' + (t.slice(k).join(' ') || '?')];
}
function setQuestion(q) {
  S.q = q; S.half = halves(q.q || '');
  S.boards.forEach(b => b.redraw());
  S.answers.forEach((p, i) => { p.sign.group.visible = p.top.visible = i < q.choices.length; p.state = null; if (i < q.choices.length) p.sign.redraw(); });
}
function newQuestion() { setQuestion(R.mirror ? { q: '', choices: [], answer: -1 } : makeQuestion()); }

export default {
  id: 'half', name: '반반 문제실', unit: null,
  spawns: [[-4.5, 0, 10], [4.5, 0, 10]],
  stages: [
    ['반쪽 문제를 서로 읽어 주기', '문제가 반쪽씩 적혀 있어요. 서로 읽어 주고 합쳐요.'],
    ['정답 칸에 둘이 함께 서기', '정답이 적힌 칸에 둘이 함께 서요. 3문제를 맞혀요!'],
    ['둘 다 초록 문으로 나가기', '다 맞혔어요! 문이 열렸어요.'],
  ],
  build() {
    S = { solved: false, lock: 0, count: 0, q: null, half: ['', ''], boards: [], answers: [] }; R.debug = S;
    S.ex = shell(-9, 9, -13, 12, H, [0]);
    // 가운데 벽: 출발 쪽은 두 칸으로 나뉜다. 칸 입구는 주인만 지나갈 수 있는 색 유리문
    block(-0.3, 0.3, 0, H, -2, 12, M.wall);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, x0 = i ? 0.3 : -9, x1 = i ? 9 : -0.3;
      const gate = block(x0, x1, 0, 3.2, -2.1, -1.9, new THREE.MeshStandardMaterial({ color: i ? COL.b : COL.a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), { cam: false, receive: false });
      gate.mesh.renderOrder = 5; gate.solid.pass = b => b === chars[i].body;
      block(x0, x1, 3.2, H, -2.3, -1.7, M.wall);
      S.boards.push(board(s * 0.36, 2, 5.5, 5.2, 2.5, s * Math.PI / 2, (x, w, h) => {
        screenBg(x, w, h, `문제의 ${i ? '뒤' : '앞'}쪽 · 짝에게 읽어 주세요`);
        x.textAlign = 'right'; x.fillStyle = '#ffd34d'; x.fillText(`${Math.min(S.count + (S.solved ? 0 : 1), NEED)} / ${NEED}`, w - h * 0.11, h * 0.15);
        drawRich(x, S.half[i], w / 2, h * 0.58, w * 0.9, h * 0.66, h * 0.26, '#ffffff');
      }));
    }
    // 정답 칸 4개와 그 뒤에 선 보기 판
    S.answers = PX.map((px, i) => {
      const p = makePlate(px, 0, -7, 2.6, SHAPES[i][1], SHAPES[i][0]);
      p.sign = board(px, 1.7, -9.4, 2.6, 1.5, 0, (x, w, h) => {
        x.fillStyle = p.state === 'ok' ? '#0c6b4c' : p.state === 'bad' ? '#7a1f2b' : '#14202b'; x.fillRect(0, 0, w, h);
        x.fillStyle = SHAPES[i][1]; x.fillRect(0, 0, w, h * 0.06);
        x.font = `800 ${Math.round(h * 0.2)}px Pretendard, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHAPES[i][0], w / 2, h * 0.2);
        if (S.q?.choices[i] !== undefined) drawRich(x, S.q.choices[i], w / 2, h * 0.62, w * 0.9, h * 0.6, h * 0.36, '#ffffff');
      }, { res: 200 });
      return p;
    });
    newQuestion();
  },
  step(dt) {
    for (const [i, p] of S.answers.entries()) {
      updatePlate(p, dt, false);
      const both = p.both, hit = both && !p.wasBoth; p.wasBoth = both;
      if (!hit || R.mirror || S.solved || S.lock > 0 || i >= S.q.choices.length) continue;
      if (i === S.q.answer) {
        S.count++; p.state = 'ok'; p.sign.redraw(); right();
        if (S.count >= NEED) { S.solved = true; S.boards.forEach(b => b.redraw()); stage(2); }
        else { S.lock = 1.8; S.fresh = true; tell(`정답! ${NEED - S.count}문제 더. 칸으로 돌아가 새 문제를 읽어요.`, 6); }
      } else {
        S.lock = 1.8; S.fresh = true; p.state = 'bad'; p.sign.redraw();
        for (const c of chars) knockChar(c, 0, 5, 4.5, 0.5);
        wrongAnswer('아쉬워요. 새 문제가 나와요. 칸으로 돌아가 다시 읽어요.');
      }
    }
    if (S.lock > 0 && !R.mirror) { S.lock -= dt; if (S.lock <= 0 && S.fresh && !S.solved) { S.fresh = false; newQuestion(); } }
    if (R.stage === 0 && chars.every(c => c.body.z < -2.6)) stage(1);
    exits(S.ex, S.solved, dt);
  },
  snap() { return { q: S.q, sv: S.solved, n: S.count, st: S.answers.map(p => p.state || 0) }; },
  apply(o) {
    if (o.q.q !== S.q.q || o.q.choices.join('|') !== S.q.choices.join('|')) setQuestion(o.q);
    S.answers.forEach((p, i) => { const st = o.st[i] || null; if (st !== p.state) { p.state = st; if (i < S.q.choices.length) p.sign.redraw(); } });
    if (o.n !== S.count || o.sv !== S.solved) { S.count = o.n; S.solved = o.sv; S.boards.forEach(b => b.redraw()); }
  },
};
