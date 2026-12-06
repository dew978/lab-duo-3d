// 조작: 키보드(WASD·방향키, Space 점프, E 조작, Q 연구원 바꾸기) + 마우스 시점
//       터치(화면 왼쪽 = 떠다니는 조이스틱, 오른쪽 끌기 = 시점, 단추 = 점프·조작)
const keys = new Set();
const state = {
  enabled: false, jumpEdge: false, jumpHeld: false, actEdge: false, swapEdge: false,
  joy: { x: 0, y: 0, active: false }, lookX: 0, lookY: 0, lookT: -9, touch: false,
};
export const input = state;

addEventListener('keydown', e => {
  if (e.repeat) { if (state.enabled && (e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault(); return; }
  keys.add(e.code);
  if (!state.enabled) return;
  if (e.code === 'Space') { state.jumpEdge = true; state.jumpHeld = true; e.preventDefault(); }
  if (e.code === 'KeyE' || e.code === 'KeyF') state.actEdge = true;
  if (e.code === 'KeyQ' || e.code === 'Tab') { state.swapEdge = true; e.preventDefault(); }
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') state.jumpHeld = false; });
addEventListener('blur', () => { keys.clear(); state.jumpHeld = false; resetJoy(); });

// 이동 벡터 (x: 오른쪽, y: 앞쪽), 길이 0~1
export function moveVector() {
  let x = 0, y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
  if (state.joy.active) return { x: state.joy.x, y: state.joy.y };
  return { x: 0, y: 0 };
}
export function consumeEdges() {
  const r = { jump: state.jumpEdge, act: state.actEdge, swap: state.swapEdge };
  state.jumpEdge = state.actEdge = state.swapEdge = false;
  return r;
}
// 이번 프레임에 시점을 돌린 양(픽셀)
export function consumeLook() { const r = { x: state.lookX, y: state.lookY }; state.lookX = state.lookY = 0; return r; }

let joyId = null, lookId = null, ox = 0, oy = 0, lx = 0, ly = 0;
const R = 62;
let pad, base, knob;
function resetJoy() { state.joy.x = state.joy.y = 0; state.joy.active = false; joyId = null; base?.classList.remove('on'); }
const cap = e => { try { pad.setPointerCapture(e.pointerId); } catch (err) { /* 잡지 못해도 진행 */ } };
function look(dx, dy) { state.lookX += dx; state.lookY += dy; state.lookT = performance.now() / 1000; }

export function initInput() {
  pad = document.getElementById('pad'); base = document.getElementById('joyBase'); knob = document.getElementById('joyKnob');

  pad.addEventListener('pointerdown', e => {
    if (!state.enabled) return;
    e.preventDefault();
    if (e.pointerType === 'mouse') {
      // 마우스: 화면을 누르면 커서를 잡아 시점을 돌린다 (Esc로 풀림). 못 잡으면 끌어서 돌린다
      if (document.pointerLockElement !== pad) { try { pad.requestPointerLock()?.catch?.(() => {}); } catch (err) { /* 끌기로 대신 */ } }
      lookId = e.pointerId; lx = e.clientX; ly = e.clientY; cap(e);
      return;
    }
    state.touch = true; document.body.classList.add('touch');
    if (e.clientX < innerWidth * 0.45 && joyId === null) {
      joyId = e.pointerId; cap(e);
      ox = e.clientX; oy = e.clientY;
      base.style.left = ox + 'px'; base.style.top = oy + 'px';
      base.classList.add('on'); knob.style.transform = 'translate(-50%,-50%)';
      state.joy.active = true; state.joy.x = state.joy.y = 0;
    } else if (lookId === null) {
      lookId = e.pointerId; lx = e.clientX; ly = e.clientY; cap(e);
    }
  });
  pad.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && document.pointerLockElement === pad) { look(e.movementX, e.movementY); return; }
    if (e.pointerId === lookId) {
      // 터치는 손가락 움직임이 작으므로 조금 더 민감하게
      const k = e.pointerType === 'mouse' ? 1 : 1.6;
      look((e.clientX - lx) * k, (e.clientY - ly) * k); lx = e.clientX; ly = e.clientY; return;
    }
    if (e.pointerId !== joyId) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const l = Math.hypot(dx, dy);
    // 손가락이 많이 밀리면 받침도 따라온다
    if (l > R * 1.4) { const k = (l - R * 1.4) / l; ox += dx * k; oy += dy * k; base.style.left = ox + 'px'; base.style.top = oy + 'px'; dx = e.clientX - ox; dy = e.clientY - oy; }
    const ll = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * ll}px), calc(-50% + ${Math.sin(a) * ll}px))`;
    const m = ll < 8 ? 0 : Math.min(1, (ll - 8) / (R - 14));
    state.joy.x = Math.cos(a) * m; state.joy.y = -Math.sin(a) * m;
  });
  const end = e => { if (e.pointerId === joyId) resetJoy(); if (e.pointerId === lookId) lookId = null; };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  pad.addEventListener('contextmenu', e => e.preventDefault());

  const bind = (id, down, up) => {
    const b = document.getElementById(id); if (!b) return;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); if (state.enabled) down(); });
    const off = () => { b.classList.remove('down'); up?.(); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  };
  bind('btnJump', () => { state.jumpEdge = true; state.jumpHeld = true; }, () => { state.jumpHeld = false; });
  bind('btnAct', () => { state.actEdge = true; });
  bind('btnSwap', () => { state.swapEdge = true; });
}
export function releasePointer() { if (document.pointerLockElement) document.exitPointerLock(); }
