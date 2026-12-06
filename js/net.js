// 두 기기 연결. 판정은 방장 기기가 하고, 여기서는 글(JSON)만 나른다.
// 길은 하나, 직접 연결(PeerJS, WebRTC)뿐이다. 두 기기가 서로를 찾을 때만 PeerJS 공용 안내 서버(0.peerjs.com)를 거치고,
// 찾은 뒤에는 기기끼리 바로 주고받는다. 우리 서버는 없다(화면 파일만 GitHub Pages 같은 곳에서 내보낸다).
//   방장: 공용 안내 서버에 'banban-lab-<방 코드>'라는 이름으로 방을 연다. 짝은 한 명만 받고, 둘째로 온 기기는 돌려보낸다.
//   짝: 그 이름을 찾아가 바로 이어진다. 끊기면 같은 방 코드로 몇 번 다시 들어가 본다.
// 기기끼리의 연결을 막는 와이파이(학교망 등)에서는 이어지지 않는다. 그때는 다른 와이파이나 휴대폰 핫스팟을 쓰라고 알려 준다.
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';        // 헷갈리는 I, O는 뺀다
const PID = code => 'banban-lab-' + code;          // PeerJS 공용 서버에서 쓰는 방장의 이름
const TAKEN = '이미 쓰는 방 코드예요. 다시 만들어 주세요.', NOHOST = '그 코드의 방이 없어요. 코드를 확인해 주세요.';
const NOLIB = '연결 도구를 불러오지 못했어요. 페이지를 새로 고쳐 주세요.';
const NOSERVER_HOST = '방을 열지 못했어요. 기기끼리 서로 찾게 도와주는 안내 서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
const NOSERVER_GUEST = '기기끼리 서로 찾게 도와주는 안내 서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.';
const BLOCKED = '방은 찾았는데 기기끼리 바로 이어지지 않았어요. 이 와이파이가 기기끼리의 연결을 막고 있을 수 있어요. 두 기기 모두 다른 와이파이나 휴대폰 핫스팟에 연결해서 다시 해 보세요.';
export const net = {
  mode: 'solo',          // 'solo' | 'host' | 'guest'
  code: '', peer: false, // peer: 짝이 붙어 있나
  via: '',               // 짝과 이어진 길: 'p2p'(직접) | ''
  onMessage: null, onPeer: null, onLost: null,
  get on() { return this.mode !== 'solo'; },
  send, connect, close,
};
let closing = false, retry = 0;
let pj = null, conn = null, beatT = 0, lastRx = 0;

export const newCode = () => Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');

function send(o) {
  if (conn && conn.open) { try { conn.send(o); } catch (e) { /* 끊기는 중 */ } }
}
// 방장: 짝이 들어오거나 나갔다
function setPeer(on) { net.peer = on; net.via = on ? 'p2p' : ''; net.onPeer?.(on); }

// 방에 붙는다. 붙으면 resolve, 못 붙으면 이유(글)와 함께 reject
async function connect(mode, code) {
  net.mode = mode; net.code = code.toUpperCase(); net.peer = false; net.via = ''; closing = false; retry = 0;
  if (mode === 'guest') return joinGuest();
  await p2pHost();
}
async function joinGuest() {
  await p2pGuest();
  net.via = 'p2p'; net.peer = true;
}

const Peer = () => globalThis.Peer;
function killPeer(p) { try { p.destroy(); } catch (e) { /* 이미 닫힘 */ } if (pj === p) pj = null; }
function beat() {
  clearInterval(beatT); lastRx = Date.now();
  // 창을 그냥 닫으면 끊긴 것을 한참 뒤에야 알게 된다. 3초마다 안부를 보내고 10초 동안 소식이 없으면 끊긴 것으로 본다
  beatT = setInterval(() => {
    const c = conn; if (!c) return;
    try { c.open && c.send({ _: 1 }); } catch (e) { /* 끊기는 중 */ }
    if (Date.now() - lastRx > 10000) { try { c.close(); } catch (e) { /* 이미 닫힘 */ } connGone(c); }
  }, 3000);
}
function onData(c, m) {
  if (c !== conn || !m || typeof m !== 'object') return;
  lastRx = Date.now();
  if (m._) return;
  if (m.t === 'full' && net.mode === 'guest') { lost('이미 둘이 하고 있는 방이에요.'); return; }
  net.onMessage?.(m);
}
function connGone(c) {
  if (c !== conn || closing) return;
  conn = null;
  if (net.mode === 'host') setPeer(false);
  else guestRetry();
}
// 방장: 공용 안내 서버에 방 이름을 올리고 짝을 기다린다
function p2pHost() {
  return new Promise((resolve, reject) => {
    if (!Peer()) { reject(new Error(NOLIB)); return; }
    let done = false; const p = pj = new (Peer())(PID(net.code), { debug: 0 });
    const end = (err) => { if (done) return; done = true; clearTimeout(timer); if (err) { killPeer(p); reject(new Error(err)); } else resolve(); };
    const timer = setTimeout(() => end(NOSERVER_HOST), 8000);
    p.on('open', () => end());
    p.on('error', e => end(e.type === 'unavailable-id' ? TAKEN : NOSERVER_HOST));
    // 안내 서버와 끊겨도 이미 이어진 짝과는 계속 된다. 새 짝을 받을 수 있게 다시 붙어 둔다
    p.on('disconnected', () => { if (!closing && pj === p && !p.destroyed) setTimeout(() => { try { pj === p && p.reconnect(); } catch (e) { /* 닫힘 */ } }, 2000); });
    p.on('connection', c => {
      c.on('open', () => {
        if (closing || pj !== p) return;
        // 짝은 한 명만 받는다. 둘째로 들어온 기기는 돌려보낸다
        if (conn && conn !== c) { try { c.send({ t: 'full' }); } catch (e) { /* 끊김 */ } setTimeout(() => { try { c.close(); } catch (e) { /* 닫힘 */ } }, 400); return; }
        conn = c; beat(); setPeer(true);
      });
      c.on('data', m => onData(c, m));
      c.on('close', () => connGone(c)); c.on('error', () => connGone(c));
    });
  });
}
// 짝: 안내 서버에 닿은 뒤 방장을 찾아가 바로 잇는다.
// 안내 서버에 닿지 못함 / 방이 없음 / 방은 찾았는데 기기끼리 이어지지 않음(와이파이가 막음)을 나눠 알려 준다
function p2pGuest() {
  return new Promise((resolve, reject) => {
    if (!Peer()) { reject(new Error(NOLIB)); return; }
    let done = false, reached = false; const p = pj = new (Peer())({ debug: 0 });
    const fail = text => { if (done) return; done = true; clearTimeout(timer); killPeer(p); reject(new Error(text)); };
    let timer = setTimeout(() => fail(NOSERVER_GUEST), 8000);
    p.on('error', e => fail(e.type === 'peer-unavailable' ? NOHOST : reached ? BLOCKED : NOSERVER_GUEST));
    p.on('open', () => {
      if (done) return;
      reached = true;
      // 안내 서버에는 닿았다. 이제 10초 안에 기기끼리 이어지지 않으면 와이파이가 막는 것으로 본다
      clearTimeout(timer); timer = setTimeout(() => fail(BLOCKED), 10000);
      const c = p.connect(PID(net.code), { reliable: true, serialization: 'json' });
      c.on('open', () => {
        if (done) { try { c.close(); } catch (e) { /* 닫힘 */ } return; }
        done = true; clearTimeout(timer); conn = c; beat(); resolve();
      });
      c.on('data', m => onData(c, m));
      c.on('close', () => connGone(c)); c.on('error', () => connGone(c));
    });
  });
}
// 짝: 끊기면 같은 방 코드로 몇 번 다시 들어가 본다
function guestRetry() {
  if (closing) return;
  net.peer = false; net.via = '';
  if (pj) killPeer(pj);
  if (retry++ >= 4) { lost('연결이 끊겼어요.'); return; }
  setTimeout(() => { if (!closing) joinGuest().then(() => { retry = 0; }, e => { if (e.message === NOHOST) lost('방장의 연결이 끊겨 방이 닫혔어요.'); else guestRetry(); }); }, 1500);
}

function lost(text) { if (closing) return; close(); net.onLost?.(text); }
function close() {
  closing = true; clearInterval(beatT);
  try { conn?.close(); } catch (e) { /* 이미 닫힘 */ }
  if (pj) killPeer(pj);
  conn = null; net.mode = 'solo'; net.peer = false; net.via = '';
}
