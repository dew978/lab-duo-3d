// 반반 연구소의 움직임: 단추 누름, 방 넘김(반반 문), 안내와 카드의 등장.
// CSS 미디어 쿼리가 아니라 스크립트(Web Animations)로 재생한다. Windows의 "애니메이션 효과"가 꺼져 있으면
// 브라우저가 움직임 줄이기로 판단해 CSS 애니메이션을 모두 끄기 때문이다(듀오 랩 2D와 같은 방식).
// 움직임을 줄일지는 메뉴의 「움직임 효과」가 정한다(기기마다 저장, 기본 켜짐).
//
// 원칙: 들어올 때는 감속, 나갈 때는 가속하고 더 빠르게. 한 장면에 주인공 움직임은 하나(방 넘김의 반반 문).
const $ = s => document.querySelector(s);
const E = {
  in: 'cubic-bezier(.55,.085,.68,.53)',      // 가속: 닫히는 문, 사라지는 것
  out: 'cubic-bezier(.215,.61,.355,1)',      // 감속: 열리는 문
  expo: 'cubic-bezier(.16,1,.3,1)',          // 빠르게 도착해 길게 멈춤
};
let calm = false;
try { calm = localStorage.getItem('banban.calm') === '1'; } catch (e) { /* 저장소를 못 써도 진행 */ }
const wait = ms => new Promise(r => setTimeout(r, ms));

// 움직임 줄이기에서는 자리 이동 없이 짧게 나타나고 사라지기만 한다
function play(el, frames, opt = {}) {
  if (!el) return null;
  if (calm) {
    const first = frames[0].opacity, last = frames[frames.length - 1].opacity;
    return el.animate([{ opacity: first ?? last ?? 1 }, { opacity: last ?? 1 }], { duration: 120, delay: opt.delay ? Math.min(opt.delay, 60) : 0, fill: opt.fill || 'both' });
  }
  return el.animate(frames, { fill: 'both', ...opt });
}
const done = a => a ? Promise.race([a.finished.catch(() => {}), wait((a.effect?.getComputedTiming().endTime || 300) + 200)]) : Promise.resolve();

export const motion = {
  get calm() { return calm; },
  setCalm(v) { calm = !!v; try { localStorage.setItem('banban.calm', calm ? '1' : '0'); } catch (e) { /* 저장 못 해도 진행 */ } document.body.classList.toggle('calm', calm); },

  // ---- 단추: 누르면 눌리고, 떼면 빠르게 돌아온다 ----
  bindButtons() {
    document.body.classList.toggle('calm', calm);
    const down = e => {
      const b = e.target.closest?.('button'); if (!b || b.disabled) return;
      b._press?.cancel();
      b._press = b.animate([{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${calm ? 0 : 2}px) scale(${calm ? 0.99 : 0.965})` }], { duration: 90, easing: E.out, fill: 'forwards' });
    };
    const up = e => {
      const b = e.target.closest?.('button'); if (!b || !b._press) return;
      const a = b._press; b._press = null;
      const r = b.animate([{ transform: `translateY(${calm ? 0 : 2}px) scale(${calm ? 0.99 : 0.965})` }, { transform: 'translateY(0) scale(1)' }], { duration: 260, easing: E.expo });
      r.finished.then(() => a.cancel()).catch(() => a.cancel());
    };
    addEventListener('pointerdown', down, true);
    for (const t of ['pointerup', 'pointercancel', 'pointerout']) addEventListener(t, up, true);
  },

  // ---- 방 넘김: 반반 문 ----
  // 닫힘(0.38초): 왼쪽 반과 오른쪽 반이 가속하며 가운데에서 만나고, 이음매에 빛이 한 번 지나간다
  // 이름(0.9초): 방 번호는 왼쪽 반에, 방 이름은 오른쪽 반에 이음매 쪽으로 들어와 멈춘다
  // 열림(0.5초): 이름이 먼저 빠지고, 두 반이 감속하며 걷힌다
  async close(no, name) {
    const w = $('#wipe'); if (!w) return;
    const [L, Rt] = w.querySelectorAll('.half'), seam = w.querySelector('.seam');
    w.querySelector('.wipeNo').textContent = no; w.querySelector('.wipeName').textContent = name;
    w.hidden = false; w._open?.forEach(a => a?.cancel());
    const noEl = w.querySelector('.wipeNo'), nameEl = w.querySelector('.wipeName');
    play(noEl, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }); play(nameEl, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
    const a = play(L, [{ transform: 'translateX(-101%)', opacity: 1 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 380, easing: E.in });
    play(Rt, [{ transform: 'translateX(101%)', opacity: 1 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 380, easing: E.in });
    if (calm) { play(L, [{ opacity: 0 }, { opacity: 1 }]); play(Rt, [{ opacity: 0 }, { opacity: 1 }]); }
    await done(a);
    play(seam, [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'scaleY(1)', offset: 0.35 }, { opacity: 0.55, transform: 'scaleY(1)' }], { duration: 420, easing: E.out });
    play(noEl, [{ opacity: 0, transform: 'translateX(-48px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 460, delay: 60, easing: E.expo });
    play(nameEl, [{ opacity: 0, transform: 'translateX(48px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 460, delay: 140, easing: E.expo });
  },
  async open(hold = 900, onStart) {
    const w = $('#wipe'); if (!w || w.hidden) return;
    const [L, Rt] = w.querySelectorAll('.half'), seam = w.querySelector('.seam');
    await wait(calm ? 500 : hold);
    onStart?.();
    const noEl = w.querySelector('.wipeNo'), nameEl = w.querySelector('.wipeName');
    play(noEl, [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: 160, easing: E.in });
    play(nameEl, [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(24px)' }], { duration: 160, easing: E.in });
    play(seam, [{ opacity: 0.55 }, { opacity: 0 }], { duration: 160 });
    const a = play(L, [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-101%)', opacity: 1 }], { duration: 500, delay: 120, easing: E.out });
    const b = play(Rt, [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(101%)', opacity: 1 }], { duration: 500, delay: 120, easing: E.out });
    if (calm) { play(L, [{ opacity: 1 }, { opacity: 0 }]); play(Rt, [{ opacity: 1 }, { opacity: 0 }]); }
    w._open = [a, b];
    // 게임 화면 위쪽 띠는 문이 걷히는 동안 위에서 내려온다
    [...document.querySelectorAll('#top > *')].forEach((el, i) => play(el, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: 300 + i * 60, easing: E.expo, fill: 'backwards' }));
    await done(a); if (w._open?.[0] === a) w.hidden = true;
  },

  // ---- 카드(시작 화면의 칸, 통과 카드, 메뉴) ----
  cardIn(el) { return play(el, [{ opacity: 0, transform: 'translateY(18px) scale(.985)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 420, easing: E.expo }); },
  async cardOut(el) { await done(play(el, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 160, easing: E.in, fill: 'none' })); },
  // 시작 화면에서 칸 내용이 바뀔 때(혼자 ↔ 방 대기): 새 내용이 아래에서 올라온다
  swapIn(el) { play(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, easing: E.expo, fill: 'none' }); },

  // ---- 통과: 반쪽 두 개가 만나 원이 되고, 그 위에 표시가 그려진다 ----
  clear(card) {
    this.cardIn(card);
    const [l, r] = card.querySelectorAll('.halfDisc'), tick = card.querySelector('.tick'), h = card.querySelector('h2');
    play(l, [{ transform: 'translateX(-26px) rotate(-14deg)', opacity: 0 }, { transform: 'translateX(0) rotate(0)', opacity: 1 }], { duration: 480, delay: 160, easing: E.expo });
    play(r, [{ transform: 'translateX(26px) rotate(14deg)', opacity: 0 }, { transform: 'translateX(0) rotate(0)', opacity: 1 }], { duration: 480, delay: 160, easing: E.expo });
    if (tick) { const n = tick.getTotalLength(); tick.style.strokeDasharray = n; (calm ? tick.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 200, fill: 'both' }) : tick.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }], { duration: 320, delay: 560, easing: E.out, fill: 'both' })); }
    play(h, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: 420, easing: E.expo });
  },

  // ---- 게임 화면의 작은 것들 ----
  // 안내 말풍선: 모아 쪽(왼쪽 아래)에서 펼쳐진다. 떠 있는 동안 글만 바뀌면 살짝 깜빡인다
  bubble(el, fresh) {
    if (fresh) play(el, [{ opacity: 0, transform: 'translateY(10px) scale(.96)', clipPath: 'inset(40% 30% 0 0 round 16px)' }, { opacity: 1, transform: 'translateY(0) scale(1)', clipPath: 'inset(0 0 0 0 round 16px)' }], { duration: 380, easing: E.expo, fill: 'none' });
    else play(el.querySelector('span'), [{ opacity: 0.2 }, { opacity: 1 }], { duration: 240, easing: E.out, fill: 'none' });
  },
  bubbleOut(el) { return done(play(el, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(6px)' }], { duration: 180, easing: E.in, fill: 'none' })); },
  // 목표가 바뀌면 밑줄이 한 번 지나간다
  goal(el) {
    play(el.querySelector('span'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 320, easing: E.expo, fill: 'none' });
    play(el.querySelector('i'), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.6 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 900, easing: E.out, fill: 'none' });
  },
  pop(el) { play(el, [{ opacity: 0, transform: 'translate(-50%, 6px) scale(.94)' }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)' }], { duration: 240, easing: E.expo, fill: 'none' }); },
  // 방 코드: 글자가 하나씩 놓인다
  code(el, text) {
    el.textContent = '';
    [...text].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; el.append(s); play(s, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 320, delay: i * 55, easing: E.expo }); });
  },
};
