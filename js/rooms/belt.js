// 「움직이는 발판」: 구덩이 위에서 보기 발판 넷이 좌우로 오간다. 읽는 사람은 높은 발코니에서 문제를 보고, 뛰는 사람은 구덩이 끝에서 보기만 본다.
// 정답 발판에 내려앉으면 맞힌 것이고, 틀린 발판은 꺼진다. 맞힐 때마다 역할을 바꾼다(남쪽은 A, 북쪽은 B의 자리).
// 발판 위치는 방장이 보내는 시계로 정해서 두 기기가 같은 곳에 본다. 어느 단원의 문제든 쓸 수 있는 방이다.
import * as THREE from 'three';
import { mat, low } from '../engine/core.js';
import { R, M, COL, SHAPES, NAMES, chars, block, lamp, makeDoor, updateDoor, alcove, board, screenBg, drawRich, canvasTex, floatTag, makeQuestion, tell, stage, wrongAnswer, right, finish, sfx } from '../kit.js';

const H = 8, PIT = -4, NEED = 3, EZ = 2.6, BAL = 1.75;         // 구덩이 반폭(z), 발코니 높이
const CX = [-7.8, -3.4, 3.4, 7.8], AMP = 1.0, PW = 1.1;          // 발판 가운데, 오가는 폭, 반폭(발판 2.2m)
const SPEEDS = [0.8, 1.05, 1.3, 1.55];                            // 각속도: 가장 빨라도 1.55m/s
const ri = (a, b) => a + Math.floor(R.rand() * (b - a + 1));
let S = null;

function setQuestion(q) {
  S.q = q;
  S.pl.forEach((p, i) => { const on = i < q.choices.length; p.text = on ? q.choices[i] : ''; p.mesh.visible = on || p.down > 0; p.label(); p.signs.forEach(s => { s.group.visible = on; if (on) s.redraw(); }); });
  S.boards.forEach(b => b.redraw()); tags();
}
function newQuestion() { setQuestion(R.mirror ? { q: '', choices: [], answer: -1 } : makeQuestion()); }
function tags() { S.tag?.set(S.solved ? '다리로 건너요' : `뛰는 차례: ${NAMES[S.jump]}`); }
// 발판 하나 떨어뜨리기: 위에 선 사람은 그대로 떨어진다(공중에서 다시 뛰지 못한다)
function drop(p) {
  p.down = 2.4; p.solid.enabled = false; sfx('drop', 0.5);
  for (const c of chars) { const b = c.body; if (chars.indexOf(c) !== R.remote && b.ground === p.solid) { b.grounded = false; b.ground = null; b.coyote = 0; b.buffer = 0; b.vx *= 0.3; b.vz *= 0.3; b.state = 'knock'; b.stateT = 0.6; } }
}
function raise(p) { p.down = 0; p.solid.enabled = true; p.y = -0.25; }

export default {
  id: 'belt', name: '움직이는 발판', unit: null,
  spawns: [[-3, 0, 5], [3, 0, -5]],
  yaws: [Math.PI, 0],
  stages: [
    ['문제를 듣고 정답 발판에 뛰기', '위에서 문제를 읽어 주면, 아래에서 정답 발판에 뛰어요.'],
    ['다리를 건너 함께 나가기', '다리가 나왔어요! 건너서 초록 문으로 나가요.'],
  ],
  build() {
    const sp = SPEEDS.slice(); for (let i = sp.length - 1; i > 0; i--) { const j = ri(0, i); [sp[i], sp[j]] = [sp[j], sp[i]]; }
    S = { count: 0, solved: false, lock: 0, fresh: false, swap: false, jump: R.rand() < 0.5 ? 0 : 1, clock: 0, from: ['edge', 'edge'], on: [-1, -1], bridgeK: 0, q: null, pl: [], boards: [], tag: null, fences: [] }; R.debug = S;
    R.killY = -2.4;
    const W = M.wall;
    // 바닥: 남쪽(A)과 북쪽(B)의 끝, 계단, 발코니. 가운데는 구덩이
    block(-10.6, 10.6, PIT, 0, EZ, 12.6, M.floor); block(-10.6, 10.6, PIT, 0, -12.6, -EZ, M.floor);
    block(-10.6, 10.6, PIT - 1, PIT, -EZ, EZ, M.pit);
    for (const s of [1, -1]) {
      for (let k = 0; k < 5; k++) { const z0 = 6.5 + k * 0.4; block(-10, 10, 0, BAL * (k + 1) / 5, Math.min(s * z0, s * 12), Math.max(s * z0, s * 12), M.ledge); }
    }
    block(-10.6, -10, PIT, H, -12.6, 12.6, W); block(10, 10.6, PIT, H, -12.6, 12.6, W); block(-10.6, 10.6, 0, H, 12, 12.6, W);
    block(-10.6, -1.2, 0, H, -12.6, -12, W); block(1.2, 10.6, 0, H, -12.6, -12, W); block(-1.2, 1.2, BAL + 3, H, -12.6, -12, W); block(-1.2, 1.2, 0, BAL, -12.6, -12, W);
    block(-10.6, 10.6, H, H + 0.3, -12.6, 12.6, W);
    for (const z of [9.5, 4.5, 0, -4.5, -9.5]) { lamp(-5, H, z, 4.5, 0.8); lamp(5, H, z, 4.5, 0.8); }
    S.exit = makeDoor(-1.2, 1.2, BAL, BAL + 3, -12.3, COL.ok);
    S.goalZ = alcove(0, BAL, -12.6).z;
    // 구덩이 끝의 색 유리: 그 쪽 주인이 뛰는 차례일 때만 구덩이 쪽으로 지나간다(발판에서 돌아올 때는 늘 지나감)
    for (const k of [0, 1]) {
      const z = k ? -EZ : EZ;
      const f = block(-10, 10, 0, 2.6, z - 0.05, z + 0.05, new THREE.MeshStandardMaterial({ color: k ? COL.b : COL.a, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), { cam: false, receive: false });
      f.mesh.renderOrder = 5; f.solid.pass = b => b === chars[k].body && !S.solved && (S.jump === k || S.from[k] === 'pit');
      S.fences.push(f);
    }
    // 문제 판: 발코니 앞의 비스듬한 독서대. 읽는 사람 쪽을 보고(구덩이 건너에서는 뒷면만 보인다), 그 너머로 구덩이가 보인다
    for (const k of [0, 1]) S.boards.push(board(0, BAL + 0.7, k ? -9.3 : 9.3, 3.2, 1.4, k ? Math.PI : 0, (x, w, h) => {
      const me = S.jump !== k;
      screenBg(x, w, h, S.solved ? '' : me ? `${Math.min(S.count + 1, NEED)} / ${NEED} · 짝에게 읽어 주세요` : `${Math.min(S.count + 1, NEED)} / ${NEED}`);
      const text = S.solved ? '다리가 나왔어요!' : me ? (S.q?.q || '') : '이번엔 내가 뛰어요. 아래로 내려가요.';
      drawRich(x, text, w / 2, h * 0.6, w * 0.92, h * 0.66, h * 0.26, me || S.solved ? '#ffffff' : '#b8c9d4');
    }));
    for (const b of S.boards) { b.group.rotation.order = 'YXZ'; b.group.rotation.x = -0.95; }
    for (const k of [0, 1]) block(-0.4, 0.4, BAL, BAL + 0.45, (k ? -9.3 : 9.3) - 0.3, (k ? -9.3 : 9.3) + 0.3, M.trim, { solid: false });          // 독서대 기둥
    S.tag = floatTag(0, 4.3, 0, 3.6);          // 구덩이 한가운데 위: 지금 뛰는 사람
    // 움직이는 발판 넷: 윗면에 보기, 위에는 앞뒤로 보이는 보기 판
    S.pl = CX.map((cx, i) => {
      const mesh = new THREE.Group(); R.group.add(mesh);
      const body = new THREE.Mesh(new THREE.BoxGeometry(PW * 2, 0.5, PW * 2), low() ? new THREE.MeshLambertMaterial({ color: SHAPES[i][1] }) : mat(SHAPES[i][1], { rough: 0.5 }));
      body.castShadow = !low(); body.receiveShadow = true; mesh.add(body);
      const tex = canvasTex(256, 256);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.75, PW * 1.75).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex.t, transparent: true }));
      top.position.y = 0.256; mesh.add(top);
      const p = { cx, w: sp[i], ph: R.rand() * Math.PI * 2, mesh, top, text: '', down: 0, y: -0.25,
        solid: R.world.add({ kind: 'box', x: cx, y: -0.25, z: 0, hx: PW, hy: 0.25, hz: PW, moving: true, noSafe: true, cam: true }) };
      p.label = () => { const { x, t } = tex; x.clearRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(8, 8, 240, 240); drawRich(x, p.text, 128, 128, 228, 228, 150, '#14202b'); t.needsUpdate = true; };
      const draw = (x, w, h) => {
        x.fillStyle = '#14202b'; x.fillRect(0, 0, w, h); x.fillStyle = SHAPES[i][1]; x.fillRect(0, 0, w, h * 0.07);
        x.font = `800 ${Math.round(h * 0.22)}px Pretendard, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHAPES[i][0], w / 2, h * 0.22);
        drawRich(x, p.text, w / 2, h * 0.64, w * 0.9, h * 0.58, h * 0.34, '#ffffff');
      };
      p.signs = [board(cx, 6.2, 0.07, 2.6, 1.4, 0, draw, { res: 200 }), board(cx, 6.2, -0.07, 2.6, 1.4, Math.PI, draw, { res: 200 })];
      return p;
    });
    // 다 맞히면 가운데에 올라오는 다리
    S.bridge = block(-1.2, 1.2, -0.4, 0, -EZ - 0.1, EZ + 0.1, M.ledge, { tile: 1.6 });
    S.bridge.solid.enabled = false; S.bridge.mesh.visible = false;
    newQuestion();
  },
  step(dt) {
    S.clock += dt;
    // 발판 움직이기: 위치는 시계로만 정한다
    for (const p of S.pl) {
      const x = p.cx + AMP * Math.sin(p.w * S.clock + p.ph);
      R.world.move(p.solid, x, -0.25, 0);
      if (p.down <= 0) p.solid.enabled = !!p.text;          // 보기가 없는 발판(보기가 넷보다 적을 때)은 없는 것과 같다
      else {
        p.y = Math.max(-4.6, p.y - 9 * dt);
        if (!R.mirror) {
          p.down -= dt;
          // 그 자리에 누가 걸쳐 있으면 조금 더 기다린다
          if (p.down <= 0) { if (chars.some(c => c.body.y > -1.5 && Math.abs(c.body.x - x) < PW + 0.6 && Math.abs(c.body.z) < PW + 0.6)) p.down = 0.2; else raise(p); }
        }
      }
      p.mesh.position.set(x, p.y, 0);
      p.mesh.visible = !!p.text || p.down > 0;
      p.top.rotation.y = S.jump === 0 ? 0 : Math.PI;
    }
    // 어디서 왔는지(끝인지 발판인지) 기억한다: 색 유리를 지나갈 수 있는지에 쓴다
    chars.forEach((c, k) => { const b = c.body; if (b.grounded && b.ground) S.from[k] = b.ground.moving ? 'pit' : 'edge'; });
    if (!R.mirror && !S.solved) {
      if (S.lock > 0) { S.lock -= dt; if (S.lock <= 0 && S.fresh) { S.fresh = false; if (S.swap) { S.swap = false; S.jump = 1 - S.jump; } newQuestion(); } }
      // 뛰는 사람이 발판에 내려앉으면 판정
      chars.forEach((c, k) => {
        const b = c.body, idx = b.grounded ? S.pl.findIndex(p => p.solid === b.ground) : -1, landed = idx >= 0 && idx !== S.on[k];
        S.on[k] = idx;
        if (!landed || k !== S.jump || S.lock > 0 || idx >= S.q.choices.length) return;
        if (idx === S.q.answer) {
          S.count++; right(); S.lock = 1.6; S.fresh = true; S.swap = true;
          if (S.count >= NEED) { S.solved = true; S.fresh = false; stage(1); S.boards.forEach(bd => bd.redraw()); tags(); }
          else tell(`정답! ${NEED - S.count}번 더. 끝으로 돌아가 역할을 바꿔요.`, 6);
        } else {
          drop(S.pl[idx]); S.lock = 1.6; S.fresh = true;
          wrongAnswer('아쉬워요. 발판이 꺼졌어요. 새 문제를 들어요.');
        }
      });
    }
    // 다 맞히면 유리가 사라지고 가운데에 다리가 올라온다(발판은 그대로 돌아서 위에 있던 사람도 안전하다)
    if (S.solved) {
      for (const f of S.fences) { f.solid.enabled = false; f.mesh.visible = false; }
      if (S.bridgeK < 1) {
        S.bridgeK = Math.min(1, S.bridgeK + dt); const m = S.bridge.mesh;
        m.visible = true; m.position.y = -0.2 - 3 * (1 - S.bridgeK);
        if (S.bridgeK >= 1) { S.bridge.solid.enabled = true; sfx('door', 0.5); }
      }
    }
    S.exit.want = S.solved; updateDoor(S.exit, dt);
    if (chars.every(c => c.body.z < S.goalZ && c.body.y > BAL - 0.3)) finish();
  },
  snap() { return { q: S.q, n: S.count, j: S.jump, sv: S.solved, ck: Math.round(S.clock * 100) / 100, dn: S.pl.map(p => p.down > 0 ? 1 : 0) }; },
  apply(o) {
    const fresh = o.q.q !== S.q.q || o.q.choices.join('|') !== S.q.choices.join('|');
    const changed = o.n !== S.count || o.j !== S.jump || o.sv !== S.solved;
    S.count = o.n; S.jump = o.j; S.solved = o.sv;
    if (fresh) setQuestion(o.q); else if (changed) { S.boards.forEach(b => b.redraw()); tags(); }
    // 시계: 많이 어긋나면 맞추고, 조금이면 천천히 따라간다
    const d = o.ck - S.clock; if (Math.abs(d) > 0.5) S.clock = o.ck; else S.clock += d * 0.3;
    o.dn.forEach((v, i) => { const p = S.pl[i]; if (v && p.down <= 0) drop(p); else if (!v && p.down > 0) raise(p); });
  },
};
