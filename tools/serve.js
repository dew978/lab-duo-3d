// 반반 연구소 로컬 미리보기 서버(화면 파일만 내보낸다. 둘이 하기는 PeerJS 직접 연결이라 따로 서버가 필요 없다)
//   node tools/serve.js            →  http://localhost:5190 (이 PC에서만)
//   node tools/serve.js --lan      →  같은 와이파이의 태블릿에서 http://<이 PC의 IP>:5190
//   node tools/serve.js 5200       →  다른 포트
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const PORT = +(args.find(a => /^\d+$/.test(a)) || 5190);
const HOST = args.includes('--lan') ? '0.0.0.0' : '127.0.0.1';
const TYPES = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.wav':'audio/wav',
  '.json':'application/json', '.glb':'model/gltf-binary', '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8'};
http.createServer((req, res) => {
  let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if(u.endsWith('/')) u += 'index.html';
  const fp = path.normalize(path.join(ROOT, u));
  if(fp !== ROOT && !fp.startsWith(ROOT + path.sep)){ res.writeHead(403); return res.end(); }
  fs.stat(fp, (err, st) => {
    if(err || !st.isFile()){ res.writeHead(404); return res.end('not found'); }
    const type = TYPES[path.extname(fp).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;          // 오디오 탐색(seek)을 위해 Range 요청 지원
    if(range){
      const [a, b] = range.replace('bytes=', '').split('-'); const start = +a, end = b ? +b : st.size - 1;
      res.writeHead(206, {'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'no-store'});
      return fs.createReadStream(fp, {start, end}).pipe(res);
    }
    res.writeHead(200, {'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'});
    fs.createReadStream(fp).pipe(res);
  });
}).listen(PORT, HOST, () => console.log(`반반 연구소: http://localhost:${PORT}` + (HOST === '0.0.0.0' ? ' (같은 와이파이에서는 이 PC의 IP로)' : '')));
