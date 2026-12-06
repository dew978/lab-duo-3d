// 「시한 금고」: 문제는 큰 판에 함께 보이고, 보기 넷은 둘로 나뉘어 A의 방(보기 1·2)과 B의 방(보기 3·4)에 있다.
// 방은 주인만 들어갈 수 있고 벽과 지붕으로 막혀 짝의 보기가 보이지 않는다. 정답이 내 방에 있으면 시간(25초) 안에 밟는다.
// 어느 단원의 문제든 쓸 수 있는 방이다.
import * as THREE from 'three';
import { mat } from '../engine/core.js';
import { R, M, COL, SHAPES, NAMES, chars, block, lamp, makePlate, updatePlate, board, screenBg, drawRich, shell, exits, makeQuestion, tell, stage, wrongAnswer, right, knockChar } from '../kit.js';

const H = 8, NEED = 3, TIME = 25, PAUSE = 2, BH = 3.4, SPAWN_Z = 7.5;
const PX = [[-7.2, -4.3], [4.3, 7.2]], PZ = -3.8;             // 방마다 발판 두 개
let S = null;
const secs = () => Math.max(0, Math.ceil(S.time));

function redrawAll() { S.big.redraw(); S.small.forEach(b => b.redraw()); }
function setQuestion(q) {
  S.q = q;
  S.plates.forEach((p, i) => { const on = i < q.choices.length; p.sign.group.visible = p.top.visible = on; p.state = null; p.setLabel(on ? q.choices[i] : ''); if (on) p.sign.redraw(); });
  redrawAll();
}
function newQuestion() { setQuestion(R.mirror ? { q: '', choices: [], answer: -1 } : makeQuestion()); }
// 문제와 남은 시간 (큰 판과 방 안의 작은 판이 같은 것을 그린다)
function drawQ(x, w, h, big) {
  screenBg(x, w, h, big ? '함께 보는 문제' : '문제 · 정답이 여기 있으면 밟아요');
  x.textAlign = 'right'; x.fillStyle = '#ffd34d'; x.fillText(`${Math.min(S.count + (S.solved ? 0 : 1), NEED)} / ${NEED}`, w - h * 0.11, h * 0.15);
  if (S.solved) { drawRich(x, '금고가 열렸어요!', w / 2, h * 0.58, w * 0.9, h * 0.6, h * 0.3, COL.ok); return; }
  drawRich(x, S.q?.q || '', w / 2, h * 0.5, w * 0.92, h * 0.5, h * 0.22, '#ffffff');
  const t = S.mode === 'wait' ? '둘 다 나오면 시간이 가요' : S.mode === 'pause' ? '잠깐! 새 문제가 나와요' : `남은 시간 ${secs()}초`;
  drawRich(x, t, w / 2, h * 0.88, w * 0.9, h * 0.16, h * 0.13, S.mode === 'run' && S.time < 8 ? COL.bad : '#b8c9d4');
}

export default {
  id: 'vault', name: '시한 금고', unit: null,
  spawns: [[-1.7, 0, 10.5], [1.7, 0, 10.5]],
  stages: [
    ['각자 내 방으로 들어가기', '보기는 각자 방에 둘씩 있어요. 내 색 문으로 들어가요.'],
    ['시간 안에 정답 밟기', '정답이 내 방에 있으면 25초 안에 밟아요. 3번!'],
    ['둘 다 초록 문으로 나가기', '금고가 열렸어요! 함께 나가요.'],
  ],
  build() {
    S = { count: 0, solved: false, mode: 'wait', time: TIME, pause: 0, shown: -1, q: null, plates: [], small: [] }; R.debug = S;
    S.ex = shell(-9, 9, -12, 12, H, [0]);
    const W = M.wall;
    // 두 사람의 방: 벽과 지붕으로 막고, 앞쪽에 주인만 지나가는 색 문
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, xi = s * 2.5, xo = s * 9, lo = Math.min(xi, xo), hi = Math.max(xi, xo);
      block(Math.min(xi, xi + s * 0.3), Math.max(xi, xi + s * 0.3), 0, BH, -6.3, 3, W);       // 안쪽 벽
      block(lo, hi, 0, BH, -6.3, -6, W);                                                         // 뒷벽
      const g0 = s * 4.3, g1 = s * 6.8;                                                          // 문 자리
      block(Math.min(xi, g0), Math.max(xi, g0), 0, BH, 2.7, 3, W); block(Math.min(g1, xo), Math.max(g1, xo), 0, BH, 2.7, 3, W);
      const gate = block(Math.min(g0, g1), Math.max(g0, g1), 0, BH, 2.75, 2.95, mat(i ? COL.b : COL.a, { rough: 0.6 }));
      gate.solid.pass = b => b === chars[i].body;
      block(lo, hi, BH, BH + 0.25, -6.3, 3, M.trim);                                              // 지붕
      lamp((xi + xo) / 2, BH, -1.5, 3, 0.7);
      // 방 안: 보기 판 둘(뒷벽), 문제와 시간을 보여 주는 작은 판(안쪽 벽)
      PX[i].forEach((px, k) => {
        const n = i * 2 + k, p = makePlate(px, 0, PZ, 2.0, SHAPES[n][1], '');
        p.sign = board(px, 1.75, -5.94, 2.4, 1.3, 0, (x, w, h) => {
          x.fillStyle = p.state === 'ok' ? '#0c6b4c' : p.state === 'bad' ? '#7a1f2b' : '#14202b'; x.fillRect(0, 0, w, h);
          x.fillStyle = SHAPES[n][1]; x.fillRect(0, 0, w, h * 0.06);
          x.font = `800 ${Math.round(h * 0.22)}px Pretendard, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHAPES[n][0], w / 2, h * 0.21);
          if (S.q?.choices[n] !== undefined) drawRich(x, S.q.choices[n], w / 2, h * 0.63, w * 0.9, h * 0.6, h * 0.34, '#ffffff');
        }, { res: 200 });
        S.plates[n] = p;
      });
      S.small.push(board(xi + s * 0.36, 1.85, -0.6, 4, 2, s * Math.PI / 2, (x, w, h) => drawQ(x, w, h, false)));
      // 방 밖 문 위의 이름
      board(s * 5.55, BH - 0.5, 3.12, 2.6, 0.6, 0, (x, w, h) => { x.fillStyle = i ? COL.b : COL.a; x.fillRect(0, 0, w, h); drawRich(x, `${NAMES[i]}의 방`, w / 2, h / 2, w * 0.9, h * 0.8, h * 0.6, '#14202b'); }, { frame: false });
    }
    // 큰 문제 판(나가는 문 위)과 줄어드는 시간 막대
    S.big = board(0, 5.5, -11.95, 6.6, 2.6, 0, (x, w, h) => drawQ(x, w, h, true));
    block(-3.3, 3.3, 3.5, 3.82, -11.99, -11.93, M.trim, { solid: false });
    S.bar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: COL.ok }));
    S.bar.position.set(0, 3.66, -11.9); R.group.add(S.bar);
    newQuestion();
  },
  step(dt) {
    const host = !R.mirror;
    // 시간: 방장이 센다(짝의 기기는 받은 값 사이를 이어서 센다)
    if (S.mode === 'wait' && host) {
      const out = chars.filter(c => c.body.z < SPAWN_Z).length;
      if (out === 2 || (!R.emit && out === 1)) { S.mode = 'run'; S.time = TIME; stage(1); }
    }
    if (S.mode === 'run' && !S.solved) {
      S.time -= dt;
      if (S.time <= 0 && host) { S.time = 0; S.mode = 'pause'; S.pause = PAUSE; wrongAnswer('시간이 다 됐어요. 새 문제가 나와요.'); }
    } else if (S.mode === 'pause' && host) {
      S.pause -= dt;
      if (S.pause <= 0 && !S.solved) { S.mode = 'run'; S.time = TIME; newQuestion(); }
    }
    // 발판: 방장이 판정한다
    S.plates.forEach((p, i) => {
      const hit = updatePlate(p, dt, false);
      if (!hit || !host || S.solved || S.mode !== 'run' || i >= S.q.choices.length) return;
      if (i === S.q.answer) {
        S.count++; p.state = 'ok'; p.sign.redraw(); right();
        if (S.count >= NEED) { S.solved = true; S.mode = 'pause'; stage(2); }
        else { S.mode = 'pause'; S.pause = PAUSE; tell(`정답! ${NEED - S.count}문제 더. 새 문제를 기다려요.`, 5); }
      } else {
        p.state = 'bad'; p.sign.redraw(); S.mode = 'pause'; S.pause = PAUSE;
        knockChar(p.by, 0, 5, 4.5, 0.5);
        wrongAnswer('아쉬워요. 새 문제가 나와요.');
      }
    });
    // 판은 초가 바뀔 때만 다시 그린다
    const key = `${S.mode}${secs()}${S.count}${S.solved}`;
    if (key !== S.shown) { S.shown = key; redrawAll(); }
    const k = S.mode === 'run' ? S.time / TIME : S.mode === 'wait' ? 1 : 0;
    S.bar.scale.x = Math.max(0.001, k); S.bar.material.color.set(k < 0.32 ? COL.bad : k < 0.6 ? '#ffd34d' : COL.ok);
    exits(S.ex, S.solved, dt);
  },
  snap() { return { q: S.q, n: S.count, sv: S.solved, m: S.mode, t: Math.round(S.time * 10) / 10, st: S.plates.map(p => p.state || 0) }; },
  apply(o) {
    if (o.q.q !== S.q.q || o.q.choices.join('|') !== S.q.choices.join('|')) setQuestion(o.q);
    S.plates.forEach((p, i) => { const st = o.st[i] || null; if (st !== p.state) { p.state = st; if (i < S.q.choices.length) p.sign.redraw(); } });
    S.count = o.n; S.solved = o.sv; S.mode = o.m;
    if (Math.abs(o.t - S.time) > 0.3 || o.m !== 'run') S.time = o.t;
  },
};
