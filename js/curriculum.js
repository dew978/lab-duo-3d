/* =========================================================
   지식의 계단 — 교육과정 문제 은행·생성기
   · 수학: 2022 개정 교육과정 3~6학년, 학기·단원별 자동 생성 (단원명은 아이스크림 교과서 기준)
   · 영어 단어: 2022 개정 초등 권장 어휘를 학년·학기·주제 단원으로 묶음
   · 한자: 한국어문회 8급·7급·6급·5급 배정한자를 주제 단원으로 묶음 (7급·6급·5급은 Ⅱ 포함)
   문제 형식: {q, choices[], answer, ex}  — 분수는 ⟦3/4⟧, 대분수는 ⟦2 1/3⟧ 표기 (화면에서 세로 분수로 그림)
   ========================================================= */
(function(){
const ri = (a,b) => a + Math.floor(Math.random()*(b-a+1));
const pk = a => a[Math.floor(Math.random()*a.length)];
const sh = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const gcd = (a,b) => { a=Math.abs(a); b=Math.abs(b); while(b){ [a,b]=[b,a%b]; } return a; };
const lcm = (a,b) => a/gcd(a,b)*b;
const dec = x => String(Number(x.toFixed(6)));          // 부동소수 오차 없이 소수 표기
const F = (n,d) => `⟦${n}/${d}⟧`;
// 분수 n/d를 기약·대분수로 (mixed=true면 가분수는 대분수로)
function frac(n, d, {mixed=true, reduce=true}={}){
  if(reduce){ const g = gcd(n,d); n/=g; d/=g; }
  if(d === 1) return String(n);
  if(mixed && n > d){ const w = Math.floor(n/d), r = n % d; return r ? `⟦${w} ${r}/${d}⟧` : String(w); }
  return F(n,d);
}

/* ---------- 객관식 만들기 ---------- */
function mc(q, ans, wrongs, ex){
  ans = String(ans);
  const ws = [...new Set(wrongs.map(String))].filter(w => w !== ans && w !== 'NaN' && w !== 'undefined');
  const choices = sh([ans, ...sh(ws).slice(0,3)]);
  return {q, choices, answer: choices.indexOf(ans), ex};
}
// 숫자 답: 흔한 실수(traps) 먼저, 모자라면 근처 수로 채움
function num(q, ans, traps, ex, {unit='', allowNeg=false, step=null}={}){
  const isDec = !Number.isInteger(ans);
  const st = step ?? (isDec ? (ans < 1 ? 0.1 : 0.1) : (Math.abs(ans) >= 1000 ? 100 : Math.abs(ans) >= 100 ? 10 : 1));
  const cand = [...traps, ans+st, ans-st, ans+2*st, ans-2*st, ans+st*10, ans-st*10, ans*10, ans/10, ans+3*st];
  const fmt = v => dec(v) + unit;
  const ws = [];
  for(const c of cand){
    if(!Number.isFinite(c) || (!allowNeg && c < 0) || Number(c.toFixed(6)) === Number(ans.toFixed(6))) continue;
    if(isDec || !Number.isInteger(ans) || Number.isInteger(Number(c.toFixed(6))) || traps.includes(c)) ws.push(fmt(c));
    if(new Set(ws).size >= 3) break;
  }
  return mc(q, fmt(ans), ws, ex);
}
// 개념 문제 은행에서 하나
const bank = items => () => { const it = pk(items); return mc(it[0], it[1], it[2], it[3]); };
// 여러 생성기 중 하나 (가중치 없이)
const any = (...gens) => lv => pk(gens)(lv);

/* ---------- 한글 수 읽기 (큰 수) ---------- */
function readKor(n){
  const D = '영일이삼사오육칠팔구', SM = ['','십','백','천'], BG = ['','만','억','조'];
  if(n === 0) return '영';
  const parts = []; let g = 0;
  while(n > 0){
    const p = n % 10000;
    if(p){ let s = '', x = p, i = 0;
      while(x > 0){ const d = x % 10; if(d) s = (d === 1 && i > 0 ? '' : D[d]) + SM[i] + s; x = Math.floor(x/10); i++; }
      parts.unshift(s + BG[g]); }
    n = Math.floor(n/10000); g++;
  }
  return parts.join(' ');
}

/* =========================================================
   수학 단원 생성기  (lv: 1~3, 오를수록 수가 커지거나 단계가 높아짐)
   ========================================================= */
const MATH = {};

/* ===== 3학년 1학기 ===== */
MATH['3-1'] = [
 {name:'덧셈과 뺄셈', gen: any(
  lv => { const a = ri(100, 599+lv*100), b = ri(100, 999-a > 100 ? Math.min(899, 1899-a) : 300);
    const noCarry = [0,1,2].reduce((s,i)=>s + (((Math.floor(a/10**i)%10)+(Math.floor(b/10**i)%10))%10)*10**i, 0);
    return num(`${a} + ${b} = ?`, a+b, [noCarry, a+b-100, a+b+10], `일의 자리부터 더하고, 10이 넘으면 윗자리로 받아올려요. ${a} + ${b} = ${a+b}`); },
  lv => { const a = ri(300, 999), b = ri(100, a-50);
    const noBorrow = [0,1,2].reduce((s,i)=>s + Math.abs((Math.floor(a/10**i)%10)-(Math.floor(b/10**i)%10))*10**i, 0);
    return num(`${a} − ${b} = ?`, a-b, [noBorrow, a-b+100, a-b-10], `같은 자리끼리 빼고, 모자라면 윗자리에서 10을 받아내려요. ${a} − ${b} = ${a-b}`); },
  lv => { const a = ri(120, 480), b = ri(110, 450);
    return num(`도서관에 동화책이 ${a}권, 위인전이 ${b}권 있어요. 모두 몇 권일까요?`, a+b, [a+b-100, a+b+10, Math.abs(a-b)], `모두 = 더하기: ${a} + ${b} = ${a+b}(권)`, {unit:'권'}); },
  lv => { const a = ri(400, 900), b = ri(120, a-100);
    return num(`줄넘기를 은지는 ${a}번, 민호는 ${b}번 했어요. 은지는 민호보다 몇 번 더 했을까요?`, a-b, [a+b, a-b+100, a-b-10], `차이 = 빼기: ${a} − ${b} = ${a-b}(번)`, {unit:'번'}); })},
 {name:'평면도형', gen: bank([
  ['두 점을 곧게 이은 선을 무엇이라고 할까요?', '선분', ['반직선','직선','곡선'], '선분은 두 점을 곧게 이은 선이에요.'],
  ['한 점에서 시작하여 한쪽으로 끝없이 늘인 곧은 선은?', '반직선', ['선분','직선','곡선'], '반직선은 한쪽으로만 끝없이 늘어나요.'],
  ['선분을 양쪽으로 끝없이 늘인 곧은 선은?', '직선', ['선분','반직선','곡선'], '직선은 양쪽으로 끝없이 늘어나요.'],
  ['한 점에서 그은 두 반직선으로 이루어진 도형은?', '각', ['선분','직선','원'], '각은 한 점에서 그은 두 반직선으로 이루어져요. 그 점이 꼭짓점이에요.'],
  ['종이를 반듯하게 두 번 접었을 때 생기는 각을 무엇이라고 할까요?', '직각', ['꼭짓점','변','선분'], '반듯하게 두 번 접으면 직각이 생겨요.'],
  ['한 각이 직각인 삼각형을 무엇이라고 할까요?', '직각삼각형', ['직사각형','정사각형','원'], '한 각이 직각인 삼각형이 직각삼각형이에요.'],
  ['네 각이 모두 직각인 사각형을 무엇이라고 할까요?', '직사각형', ['직각삼각형','삼각형','원'], '네 각이 모두 직각인 사각형은 직사각형이에요.'],
  ['네 각이 모두 직각이고 네 변의 길이가 모두 같은 사각형은?', '정사각형', ['직각삼각형','삼각형','원'], '정사각형은 네 각이 직각이고 네 변의 길이가 같아요.'],
  ['직각삼각형에는 직각이 몇 개 있을까요?', '1개', ['2개','3개','4개'], '직각삼각형은 직각이 1개예요.'],
  ['직사각형에는 직각이 몇 개 있을까요?', '4개', ['1개','2개','3개'], '직사각형의 네 각은 모두 직각이에요.'],
  ['삼각형에는 각이 몇 개 있을까요?', '3개', ['2개','4개','5개'], '삼각형은 변 3개, 꼭짓점 3개, 각 3개예요.'],
  ['정사각형을 직사각형이라고 할 수 있을까요?', '예, 네 각이 모두 직각이라서', ['아니요, 변의 길이가 같아서','아니요, 각이 없어서','예, 변이 3개라서'], '정사각형도 네 각이 모두 직각이므로 직사각형이에요.'],
 ])},
 {name:'나눗셈', gen: any(
  lv => { const d = ri(2,9), q = ri(2,9), n = d*q; return num(`${n} ÷ ${d} = ?`, q, [q+1, q-1, d], `${d} × ${q} = ${n} 이므로 ${n} ÷ ${d} = ${q}`); },
  lv => { const d = ri(2,9), q = ri(2,9), n = d*q; return num(`사탕 ${n}개를 ${d}명에게 똑같이 나누어 주면 한 명에게 몇 개씩 줄 수 있을까요?`, q, [q+1, q-1, n-d], `똑같이 나누기 = 나눗셈: ${n} ÷ ${d} = ${q}(개)`, {unit:'개'}); },
  lv => { const d = ri(2,9), q = ri(2,9), n = d*q; return num(`${d} × □ = ${n} 일 때, □에 알맞은 수는?`, q, [q+1, q-1, n+d], `곱셈과 나눗셈의 관계: □ = ${n} ÷ ${d} = ${q}`); },
  lv => { const d = ri(2,9), q = ri(2,9), n = d*q; return num(`연필 ${n}자루를 ${d}자루씩 묶으면 몇 묶음이 될까요?`, q, [q+1, q-1, d], `${n} ÷ ${d} = ${q}(묶음)`, {unit:'묶음'}); })},
 {name:'곱셈', gen: any(
  lv => { const a = ri(2,9)*10, b = ri(2,9); return num(`${a} × ${b} = ?`, a*b, [a*b/10, a*b+10], `(몇십) × (몇): ${a/10} × ${b} = ${a/10*b} 이고 0을 하나 붙여 ${a*b}`); },
  lv => { const a = ri(11, lv>1?99:49), b = ri(2,9); const t = Math.floor(a/10), o = a%10;
    const noCarry = (t*b%10)*10 + (o*b%10);
    return num(`${a} × ${b} = ?`, a*b, [noCarry, a*b-10, a*b+10], `일의 자리 ${o}×${b}=${o*b}, 십의 자리 ${t}0×${b}=${t*10*b}, 더하면 ${a*b}`); },
  lv => { const a = ri(12,48), b = ri(3,9); return num(`한 상자에 귤이 ${a}개씩 ${b}상자 있어요. 귤은 모두 몇 개일까요?`, a*b, [a+b, a*b-10, a*(b-1)], `${a} × ${b} = ${a*b}(개)`, {unit:'개'}); })},
 {name:'길이와 시간', gen: any(
  lv => { const a = ri(2,15), b = ri(1,9); return num(`${a} cm ${b} mm = □ mm`, a*10+b, [a*100+b, a+b, a*10+b+10], `1 cm = 10 mm 이므로 ${a} cm ${b} mm = ${a*10+b} mm`, {unit:' mm'}); },
  lv => { const a = ri(1,9), b = ri(1,999); return num(`${a} km ${b} m = □ m`, a*1000+b, [a*100+b, a*10000+b, a*1000+b+100], `1 km = 1000 m 이므로 ${a} km ${b} m = ${a*1000+b} m`, {unit:' m'}); },
  lv => { const m = ri(1,9), s = ri(1,59); return num(`${m}분 ${s}초 = □초`, m*60+s, [m*100+s, m+s, m*60+s+60], `1분 = 60초 이므로 ${m}분 ${s}초 = ${m*60}+${s} = ${m*60+s}초`, {unit:'초'}); },
  lv => { const h1 = ri(1,5), m1 = ri(10,50), s1 = ri(10,50), m2 = ri(10,50), s2 = ri(10,50);
    let s = s1+s2, m = m1+m2, h = h1; if(s>=60){ s-=60; m++; } if(m>=60){ m-=60; h++; }
    const nc = `${h1}시 ${m1+m2}분 ${s1+s2}초`;
    return mc(`${h1}시 ${m1}분 ${s1}초에서 ${m2}분 ${s2}초 뒤의 시각은?`, `${h}시 ${m}분 ${s}초`,
      [nc, `${h}시 ${m}분 ${s+1}초`, `${h+1}시 ${m}분 ${s}초`, `${h}시 ${(m+1)%60}분 ${s}초`], `초끼리, 분끼리 더하고 60이 넘으면 받아올려요 (60초 = 1분, 60분 = 1시간).`); })},
 {name:'분수와 소수', gen: any(
  lv => { const d = ri(3,9), n = ri(1,d-1); return mc(`전체를 똑같이 ${d}으로 나눈 것 중의 ${n}을 분수로 나타내면?`, F(n,d), [F(d,n), F(n,d+1), F(d-n,d)], `전체를 똑같이 ${d}로 나눈 것 중 ${n} → ${F(n,d)} (분모 ${d}, 분자 ${n})`); },
  lv => { const ds = sh([2,3,4,5,6,7,8,9,10]).slice(0,4), big = Math.min(...ds);
    return mc('가장 큰 분수는?', F(1,big), ds.filter(d=>d!==big).map(d=>F(1,d)), `단위분수는 분모가 작을수록 커요. 가장 큰 것은 ${F(1,big)}`); },
  lv => { const d = ri(5,12), ns = sh([...Array(d-1)].map((_,i)=>i+1)).slice(0,4), mx = Math.max(...ns);
    return mc('가장 큰 분수는?', F(mx,d), ns.filter(n=>n!==mx).map(n=>F(n,d)), `분모가 같으면 분자가 클수록 커요.`); },
  lv => { const n = ri(1,9); return mc(`${F(n,10)}을 소수로 나타내면?`, `0.${n}`, [`${n}`, `0.0${n}`, `${n}.1`], `${F(1,10)} = 0.1 이므로 ${F(n,10)} = 0.${n}`); },
  lv => { const k = ri(11,59); return num(`0.1이 ${k}개인 수는?`, k/10, [k, k/100, k/10+1], `0.1이 10개면 1이에요. 0.1이 ${k}개 → ${dec(k/10)}`); },
  lv => { const a = ri(1,15), b = ri(1,9); return mc(`${a} cm ${b} mm는 몇 cm일까요?`, `${a}.${b} cm`, [`${a}${b} cm`, `${a}.0${b} cm`, `${b}.${a} cm`], `1 mm = 0.1 cm 이므로 ${a} cm ${b} mm = ${a}.${b} cm`); },
  lv => { const xs = sh([...Array(40)].map((_,i)=>i+11)).slice(0,4).map(v=>v/10), mx = Math.max(...xs);
    return mc('가장 큰 소수는?', dec(mx), xs.filter(x=>x!==mx).map(dec), `자연수 부분을 먼저 비교하고, 같으면 소수 첫째 자리를 비교해요.`); })},
];

/* ===== 3학년 2학기 ===== */
MATH['3-2'] = [
 {name:'곱셈', gen: any(
  lv => { const a = ri(101, 499), b = ri(2,9); return num(`${a} × ${b} = ?`, a*b, [a*b-100, a*b+10, a*b-10], `(세 자리 수) × (한 자리 수): 일, 십, 백의 자리 순서로 곱하고 올림을 더해요. = ${a*b}`); },
  lv => { const a = ri(2,9)*10, b = ri(2,9)*10; return num(`${a} × ${b} = ?`, a*b, [a*b/10, a*b*10, a*b+100], `${a/10} × ${b/10} = ${a*b/100} 에 0을 두 개 붙여 ${a*b}`); },
  lv => { const a = ri(12, 49), b = ri(12, 39); return num(`${a} × ${b} = ?`, a*b, [a*(b%10)+a*Math.floor(b/10), a*b-10, a*b+100], `${a} × ${b%10} = ${a*(b%10)}, ${a} × ${Math.floor(b/10)*10} = ${a*Math.floor(b/10)*10}, 더하면 ${a*b}`); },
  lv => { const a = ri(21, 45), b = ri(12, 30); return num(`한 묶음에 색종이가 ${a}장씩 있어요. ${b}묶음은 모두 몇 장일까요?`, a*b, [a+b, a*b-10, a*b+100], `${a} × ${b} = ${a*b}(장)`, {unit:'장'}); })},
 {name:'나눗셈', gen: any(
  lv => { const d = ri(2,6), q = ri(11, 40), n = d*q; return num(`${n} ÷ ${d} = ?`, q, [q+1, q-1, q+10], `${d} × ${q} = ${n} 이므로 몫은 ${q}`); },
  lv => { const d = ri(3,9), q = ri(4, 15), r = ri(1, d-1), n = d*q+r;
    return mc(`${n} ÷ ${d}의 몫과 나머지는?`, `몫 ${q}, 나머지 ${r}`, [`몫 ${q+1}, 나머지 ${r}`, `몫 ${q}, 나머지 ${r+d}`, `몫 ${q-1}, 나머지 ${r+d}`, `몫 ${q}, 나머지 ${(r+1)%d||d+1}`], `${d} × ${q} = ${d*q}, ${n} − ${d*q} = ${r}. 나머지는 나누는 수 ${d}보다 작아야 해요.`); },
  lv => { const d = ri(2,9), q = ri(12, 99), n = d*q; if(n > 999) return MATH['3-2'][1].gen(lv);
    return num(`${n} ÷ ${d} = ?`, q, [q+10, q-1, q+1], `(세 자리 수) ÷ (한 자리 수): 백, 십, 일의 자리 순서로 나눠요. 몫 ${q}`); },
  lv => { const d = ri(3,9); return mc(`어떤 수를 ${d}로 나누었을 때 나머지가 될 수 없는 수는?`, String(d+ri(0,2)), [String(ri(1,d-1)), String(ri(1,d-1)), '0', '1'], `나머지는 나누는 수(${d})보다 항상 작아요.`); })},
 {name:'원', gen: any(
  lv => { const r = ri(2,15); return num(`반지름이 ${r} cm인 원의 지름은?`, 2*r, [r, r+2, r*4], `한 원에서 지름은 반지름의 2배: ${r} × 2 = ${2*r} cm`, {unit:' cm'}); },
  lv => { const r = ri(2,15); return num(`지름이 ${2*r} cm인 원의 반지름은?`, r, [2*r, r*4, r+1], `반지름은 지름의 절반: ${2*r} ÷ 2 = ${r} cm`, {unit:' cm'}); },
  bank([
   ['원의 중심과 원 위의 한 점을 이은 선분은?', '반지름', ['지름','원의 중심','선분의 끝'], '원의 중심과 원 위의 한 점을 이은 선분이 반지름이에요.'],
   ['원 위의 두 점을 이은 선분이 원의 중심을 지날 때, 이 선분은?', '지름', ['반지름','직선','중심'], '원의 중심을 지나는, 원 위의 두 점을 이은 선분이 지름이에요.'],
   ['한 원에서 지름은 반지름의 몇 배일까요?', '2배', ['1배','3배','4배'], '지름 = 반지름 × 2'],
   ['한 원에서 반지름은 몇 개 그을 수 있을까요?', '셀 수 없이 많다', ['1개','2개','4개'], '원의 중심에서 원 위의 어느 점으로든 그을 수 있어 셀 수 없이 많아요.'],
   ['원 안에 그을 수 있는 가장 긴 선분은?', '지름', ['반지름','원의 중심','둘레'], '지름은 원 안에 그을 수 있는 가장 긴 선분이에요.'],
  ]),
  lv => { const r = ri(2,6), k = ri(3,5); return num(`반지름이 ${r} cm인 원 ${k}개를 서로 맞닿게 한 줄로 이어 놓았어요. 양 끝 사이의 길이는?`, 2*r*k, [r*k, 2*r*k-r, 2*r*(k-1)], `지름 ${2*r} cm × ${k}개 = ${2*r*k} cm`, {unit:' cm'}); })},
 {name:'분수', gen: any(
  lv => { const d = ri(3,9), n = d*ri(1,3) + ri(1,d-1); return mc(`${F(n,d)}을(를) 대분수로 나타내면?`, frac(n,d,{reduce:false}), [`⟦${Math.floor(n/d)+1} ${n%d||1}/${d}⟧`, `⟦${n%d||1} ${Math.floor(n/d)}/${d}⟧`, F(d,n)], `${n} ÷ ${d} = ${Math.floor(n/d)} … ${n%d} → 자연수 ${Math.floor(n/d)}, 분자 ${n%d}`); },
  lv => { const d = ri(3,9), w = ri(1,4), r = ri(1,d-1); return mc(`⟦${w} ${r}/${d}⟧을(를) 가분수로 나타내면?`, F(w*d+r,d), [F(w+r,d), F(w*r+d,d), F(w*d,d)], `${w} = ${F(w*d,d)} 이므로 ⟦${w} ${r}/${d}⟧ = ${F(w*d+r,d)}`); },
  lv => { const b = ri(2,6), a = ri(1,b-1), n = b*ri(2,6); return num(`${n}의 ${F(a,b)}은(는) 얼마일까요?`, n/b*a, [n/b, n*a, n/b*(a+1)], `${n}을 똑같이 ${b}묶음 → 한 묶음 ${n/b}, 그중 ${a}묶음 = ${n/b*a}`); },
  bank([
   ['분자가 분모보다 작은 분수를 무엇이라고 할까요?', '진분수', ['가분수','대분수','단위분수'], `예: ${F(2,5)}`],
   ['분자가 분모와 같거나 분모보다 큰 분수를 무엇이라고 할까요?', '가분수', ['진분수','대분수','단위분수'], `예: ${F(7,4)}, ${F(3,3)}`],
   ['자연수와 진분수로 이루어진 분수를 무엇이라고 할까요?', '대분수', ['진분수','가분수','단위분수'], '예: ⟦1 2/3⟧'],
   [`다음 중 가분수는?`, F(9,7), [F(3,7), F(6,7), '⟦1 2/7⟧'], '분자가 분모보다 크거나 같으면 가분수'],
   [`다음 중 진분수는?`, F(4,9), [F(9,4), F(9,9), '⟦2 1/9⟧'], '분자가 분모보다 작으면 진분수'],
  ]))},
 {name:'들이와 무게', gen: any(
  lv => { const a = ri(1,9), b = ri(10,990); return num(`${a} L ${b} mL = □ mL`, a*1000+b, [a*100+b, a*1000+b+100, a+b], `1 L = 1000 mL 이므로 ${a*1000+b} mL`, {unit:' mL'}); },
  lv => { const a = ri(1,9), b = ri(10,990); return num(`${a} kg ${b} g = □ g`, a*1000+b, [a*100+b, a*1000+b+100, a+b], `1 kg = 1000 g 이므로 ${a*1000+b} g`, {unit:' g'}); },
  lv => { const a = ri(1,5), b = ri(100,900), c = ri(1,4), d = ri(100,900); let g = b+d, k = a+c; if(g>=1000){ g-=1000; k++; }
    return mc(`${a} L ${b} mL + ${c} L ${d} mL = ?`, `${k} L ${g} mL`, [`${a+c} L ${b+d} mL`, `${k+1} L ${g} mL`, `${k} L ${(g+100)%1000} mL`], `mL끼리 더해 1000이 넘으면 1 L로 받아올려요.`); },
  lv => { const a = ri(3,8), b = ri(100,800), c = ri(1,a-1), d = ri(b+10, 990); let k = a-c-1, g = b+1000-d;
    return mc(`${a} kg ${b} g − ${c} kg ${d} g = ?`, `${k} kg ${g} g`, [`${a-c} kg ${Math.abs(b-d)} g`, `${k+1} kg ${g} g`, `${k} kg ${Math.abs(1000-g)} g`], `g끼리 뺄 수 없으면 1 kg을 1000 g으로 받아내려요.`); },
  bank([
   ['1 t은 몇 kg일까요?', '1000 kg', ['100 kg','10 kg','10000 kg'], '1 t = 1000 kg'],
   ['우유갑 하나의 들이로 알맞은 것은?', '200 mL', ['200 L','2 mL','20 L'], '작은 우유갑은 약 200 mL'],
   ['코끼리의 무게를 나타내기에 알맞은 단위는?', 't', ['g','mL','mm'], '아주 무거운 것은 t(톤)으로 나타내요.'],
  ]))},
 {name:'그림그래프', gen: any(
  lv => { const big = lv > 1 ? 100 : 10, a = ri(1,6), b = ri(1,9);
    return num(`그림그래프에서 큰 그림 1개는 ${big}명, 작은 그림 1개는 ${big/10}명이에요. 큰 그림 ${a}개, 작은 그림 ${b}개는 몇 명일까요?`, a*big+b*big/10, [a+b, a*big+b, b*big+a*big/10], `${big} × ${a} + ${big/10} × ${b} = ${a*big+b*big/10}(명)`, {unit:'명'}); },
  lv => { const a = ri(1,6), b = ri(1,9), n = a*10+b;
    return mc(`큰 그림 1개는 10개, 작은 그림 1개는 1개예요. ${n}개를 그림그래프로 나타내면?`, `큰 그림 ${a}개, 작은 그림 ${b}개`, [`큰 그림 ${b}개, 작은 그림 ${a}개`, `큰 그림 ${a+1}개, 작은 그림 ${b}개`, `큰 그림 ${a}개, 작은 그림 ${b+1}개`], `${n} = 10 × ${a} + ${b}`); },
  lv => { const names = sh(['가 마을','나 마을','다 마을','라 마을']), vals = names.map(()=>ri(12,58)), mx = Math.max(...vals);
    return mc(`사과 생산량 그림그래프: ${names.map((n,i)=>`${n} ${vals[i]}상자`).join(', ')}. 가장 많이 생산한 마을은?`, names[vals.indexOf(mx)], names.filter((_,i)=>vals[i]!==mx), '큰 그림 수를 먼저 비교하고, 같으면 작은 그림 수를 비교해요.'); })},
];

/* ===== 4학년 1학기 ===== */
MATH['4-1'] = [
 {name:'큰 수', gen: any(
  lv => { const a = ri(1,9), b = ri(1,9), c = ri(0,9); const n = a*10000 + b*1000 + c*100;
    return num(`10000이 ${a}개, 1000이 ${b}개, 100이 ${c}개인 수는?`, n, [a*1000+b*100+c*10, n*10, a*10000+b*100+c*10], `${a}0000 + ${b}000 + ${c}00 = ${n}`, {step:1000}); },
  lv => { const n = ri(10000, 99999)*(lv>2 ? 10000 : lv>1 ? 100 : 1); const s = String(n), i = ri(0, s.length-2), d = +s[i];
    if(d === 0) return MATH['4-1'][0].gen(lv);
    const val = d * 10**(s.length-1-i);
    return num(`${n}에서 숫자 ${d}이(가) 나타내는 값은? (왼쪽에서 ${i+1}번째 자리)`, val, [val/10, val*10, d], `${d}은(는) ${['일','십','백','천','만','십만','백만','천만','억','십억','백억','천억','조'][s.length-1-i]}의 자리 숫자이므로 ${val}`); },
  lv => { const n = ri(1,9)*10000*(lv>1 ? 10000 : 1) + ri(1,9999); const wrong = n + 10**(String(n).length-ri(2,3));
    return mc(`${n}을(를) 바르게 읽은 것은?`, readKor(n), [readKor(wrong), readKor(n*10), readKor(Math.floor(n/10))], `네 자리씩 끊어 만, 억 단위를 붙여 읽어요.`); },
  lv => { const unit = pk([10000, 100000, 1000000, 10000000]), s = ri(1,9)*unit*ri(1,3), k = ri(2,4);
    return num(`${s}에서 ${unit}씩 ${k}번 뛰어 센 수는?`, s+unit*k, [s+unit*(k-1), s+unit*k*10, s+unit/10*k], `${unit}씩 뛰어 세면 ${readKor(unit).replace(/^일/,'')} 자리 숫자가 1씩 커져요.`, {step:unit}); },
  lv => { const base = ri(1,9)*100000000, xs = sh([0,1,2,3]).map(()=>base + ri(0,99999999)), mx = Math.max(...xs);
    return mc('가장 큰 수는?', String(mx), xs.filter(x=>x!==mx).map(String), '자릿수가 같으면 가장 높은 자리부터 차례로 비교해요.'); },
  bank([
   ['1000이 10개인 수는?', '10000', ['1000','100000','1100'], '1000이 10개면 10000(만)이에요.'],
   ['1억은 1000만이 몇 개인 수일까요?', '10개', ['100개','1000개','1개'], '1000만 × 10 = 1억'],
   ['1조는 1000억이 몇 개인 수일까요?', '10개', ['100개','1000개','10000개'], '1000억 × 10 = 1조'],
  ]))},
 {name:'각도', gen: any(
  lv => { const x = pk([ri(10,85), 90, ri(95,175)]); const t = x < 90 ? '예각' : x === 90 ? '직각' : '둔각';
    return mc(`${x}°는 어떤 각일까요?`, t, ['예각','직각','둔각','평각'].filter(v=>v!==t), '0°보다 크고 직각보다 작은 각은 예각, 직각보다 크고 180°보다 작은 각은 둔각'); },
  lv => { const a = ri(30,90), b = ri(20, 150-a); return num(`삼각형의 두 각이 ${a}°, ${b}°일 때 나머지 한 각은?`, 180-a-b, [360-a-b, 90-a+b>0?Math.abs(90-a+b):a, 180-a], `삼각형 세 각의 합은 180°: 180° − ${a}° − ${b}° = ${180-a-b}°`, {unit:'°'}); },
  lv => { const a = ri(60,120), b = ri(60,110), c = ri(50, 300-a-b > 60 ? 100 : 60); const d = 360-a-b-c; if(d <= 20 || d >= 180) return MATH['4-1'][1].gen(lv);
    return num(`사각형의 세 각이 ${a}°, ${b}°, ${c}°일 때 나머지 한 각은?`, d, [180-a-b-c+360-180, d+10, 360-a-b], `사각형 네 각의 합은 360°: 360° − ${a}° − ${b}° − ${c}° = ${d}°`, {unit:'°'}); },
  lv => { const a = ri(25,95), b = ri(15,80); return pk([
    () => num(`${a}° + ${b}° = ?`, a+b, [a+b+10, a+b-10, Math.abs(a-b)], `각도의 합: ${a+b}°`, {unit:'°'}),
    () => num(`${a+b}° − ${b}° = ?`, a, [a+10, a-10, a+2*b], `각도의 차: ${a}°`, {unit:'°'})])(); },
  bank([
   ['직각은 몇 도일까요?', '90°', ['45°','180°','360°'], '직각 = 90°'],
   ['각의 크기를 잴 때 쓰는 도구는?', '각도기', ['자','컴퍼스','저울'], '각도기의 중심을 꼭짓점에 맞추고 재요.'],
  ]))},
 {name:'곱셈과 나눗셈', gen: any(
  lv => { const a = ri(100, 999), b = ri(11, lv>1?99:39); return num(`${a} × ${b} = ?`, a*b, [a*(b%10)+a*Math.floor(b/10), a*b-100, a*b+1000], `${a} × ${b%10} = ${a*(b%10)}, ${a} × ${Math.floor(b/10)*10} = ${a*Math.floor(b/10)*10}, 합 ${a*b}`); },
  lv => { const a = ri(1,9)*100, b = ri(1,9)*10; return num(`${a} × ${b} = ?`, a*b, [a*b/10, a*b*10, a*b+1000], `${a/100} × ${b/10} = ${a*b/1000} 뒤에 0을 3개: ${a*b}`); },
  lv => { const d = ri(12, 40), q = ri(2, 9), r = ri(0, d-1), n = d*q+r; if(n < 100) return MATH['4-1'][2].gen(lv);
    return mc(`${n} ÷ ${d}의 몫과 나머지는?`, `몫 ${q}, 나머지 ${r}`, [`몫 ${q+1}, 나머지 ${r}`, `몫 ${q-1}, 나머지 ${r+d}`, `몫 ${q}, 나머지 ${r+1}`], `${d} × ${q} = ${d*q}, ${n} − ${d*q} = ${r}`); },
  lv => { const d = ri(11, 35), q = ri(11, 30), n = d*q; if(n > 999) return MATH['4-1'][2].gen(lv);
    return num(`${n} ÷ ${d} = ?`, q, [q+1, q-1, q+10], `${d} × ${q} = ${n}`); })},
 {name:'평면도형의 이동', gen: (() => {
   const AR = ['↑','↗','→','↘','↓','↙','←','↖'];
   const rot = (i, k) => AR[(i + k + 8) % 8];
   const flipLR = i => AR[(8 - i) % 8];          // 왼쪽·오른쪽으로 뒤집기
   const flipUD = i => AR[(12 - i) % 8];         // 위쪽·아래쪽으로 뒤집기
   return any(
    lv => { const i = pk([0,2,4,6]), [k, name] = pk([[2,'시계 방향으로 90°'],[4,'시계 방향으로 180°'],[-2,'시계 반대 방향으로 90°'],[6,'시계 방향으로 270°']]);
      return mc(`화살표 ${AR[i]}를 ${name}만큼 돌리면?`, rot(i,k), AR.filter((_,j)=>j%2===0 && AR[j]!==rot(i,k)), `시계 방향 90°씩 돌릴 때마다 ↑ → ↓ ← 순서로 바뀌어요.`); },
    lv => { const i = pk([1,3,5,7]), lr = Math.random() < 0.5, ans = lr ? flipLR(i) : flipUD(i);
      return mc(`화살표 ${AR[i]}를 ${lr ? '오른쪽으로' : '아래쪽으로'} 뒤집으면?`, ans, [1,3,5,7].map(j=>AR[j]).filter(a=>a!==ans), lr ? '왼쪽·오른쪽으로 뒤집으면 왼쪽과 오른쪽이 서로 바뀌어요.' : '위쪽·아래쪽으로 뒤집으면 위와 아래가 서로 바뀌어요.'); },
    bank([
     ['도형을 어느 방향으로 밀어도 변하지 않는 것은?', '모양과 크기', ['위치','방향만','크기만 바뀐다'], '밀기는 위치만 바뀌고 모양은 그대로예요.'],
     ['도형을 시계 방향으로 90°만큼 4번 돌리면?', '처음 도형과 같다', ['위아래가 바뀐다','왼쪽과 오른쪽이 바뀐다','크기가 커진다'], '90° × 4 = 360°, 한 바퀴 돌아 제자리예요.'],
     ['도형을 오른쪽으로 2번 뒤집으면?', '처음 도형과 같다', ['왼쪽으로 1번 뒤집은 것과 같다','위쪽으로 뒤집은 것과 같다','180° 돌린 것과 같다'], '같은 방향으로 2번 뒤집으면 처음으로 돌아와요.'],
     ['도형을 시계 방향으로 180° 돌린 것과 같은 것은?', '시계 반대 방향으로 180° 돌리기', ['오른쪽으로 뒤집기','위쪽으로 밀기','시계 방향으로 90° 돌리기'], '180°는 어느 방향으로 돌려도 같아요.'],
    ]));
 })()},
 {name:'막대그래프', gen: lv => {
   const items = sh([['사과','배','포도','귤','딸기'],['축구','야구','농구','배구','피구'],['봄','여름','가을','겨울']].map(x=>x))[0].slice(0,4);
   const scale = pk([1,2,5]), vals = items.map(()=>scale*ri(2,10)), mx = Math.max(...vals), mn = Math.min(...vals);
   if(vals.filter(v=>v===mx).length > 1 || vals.filter(v=>v===mn).length > 1) return MATH['4-1'][4].gen(lv);
   const data = items.map((n,i)=>`${n} ${vals[i]}명`).join(', ');
   return pk([
     () => mc(`좋아하는 것 조사 막대그래프: ${data}. 가장 많은 학생이 좋아하는 것은?`, items[vals.indexOf(mx)], items.filter((_,i)=>vals[i]!==mx), '막대의 길이가 가장 긴 것이 가장 많아요.'),
     () => num(`${data}. ${items[vals.indexOf(mx)]}은(는) ${items[vals.indexOf(mn)]}보다 몇 명 더 많을까요?`, mx-mn, [mx+mn, mx, mn], `${mx} − ${mn} = ${mx-mn}(명)`, {unit:'명'}),
     () => num(`세로 눈금 한 칸이 ${scale}명을 나타내요. ${items[0]} ${vals[0]}명은 몇 칸으로 나타낼까요?`, vals[0]/scale, [vals[0], vals[0]/scale+1, vals[0]*scale], `${vals[0]} ÷ ${scale} = ${vals[0]/scale}(칸)`, {unit:'칸'}),
     () => num(`${data}. 조사한 학생은 모두 몇 명일까요?`, vals.reduce((a,b)=>a+b,0), [vals.reduce((a,b)=>a+b,0)-scale, mx*4, vals.reduce((a,b)=>a+b,0)+10], `모두 더하면 ${vals.reduce((a,b)=>a+b,0)}명`, {unit:'명'}),
   ])(); }},
 {name:'규칙과 관계', gen: any(
  lv => { const s = ri(100, 900), d = pk([10,100,1000,5,50,200]); const seq = [0,1,2,3].map(i=>s+d*i);
    return num(`규칙을 찾아 빈칸에 알맞은 수: ${seq.join(', ')}, □`, s+d*4, [s+d*5, s+d*4+1, s+d*3+10], `${d}씩 커지는 규칙이에요.`); },
  lv => { const s = ri(1,5), r = pk([2,3]); const seq = [0,1,2,3].map(i=>s*r**i);
    return num(`규칙을 찾아 빈칸에 알맞은 수: ${seq.join(', ')}, □`, s*r**4, [s*r**3+s*r, s*r**4+r, s*r**3*2], `${r}씩 곱하는 규칙이에요.`); },
  lv => { const a = ri(1,5)*100+1, b = ri(1,5)*100+1; const rows = [0,1,2].map(i=>`${a+i} + ${b+i} = ${a+b+2*i}`);
    return num(`계산식의 규칙: ${rows.join(' / ')} / 다음 계산식 ${a+3} + ${b+3}의 값은?`, a+b+6, [a+b+3, a+b+4, a+b+8], `더하는 두 수가 1씩 커지면 합은 2씩 커져요.`); },
  lv => { const n = ri(4,7); return num(`바둑돌을 1개, 3개, 5개, 7개, …로 늘어놓아요. ${n}째에는 몇 개일까요?`, 2*n-1, [2*n+1, 2*n, n*n], `2개씩 늘어나므로 ${n}째는 1 + 2 × ${n-1} = ${2*n-1}개`, {unit:'개'}); })},
];

/* ===== 4학년 2학기 ===== */
MATH['4-2'] = [
 {name:'분수의 덧셈과 뺄셈', gen: any(
  lv => { const d = ri(5,12), a = ri(1,d-2), b = ri(1,d-1-a); return mc(`${F(a,d)} + ${F(b,d)} = ?`, F(a+b,d), [F(a+b,d+d), F(a*b,d), F(a+b+1,d)], `분모가 같으면 분자끼리 더해요: ${F(a+b,d)}`); },
  lv => { const d = ri(4,10), a = ri(2,d-1), b = ri(2,d-1); const s = a+b;
    return mc(`${F(a,d)} + ${F(b,d)} = ? (대분수로)`, frac(s,d,{reduce:false}), [F(s,d+d), `⟦1 ${s}/${d}⟧`, frac(s+1,d,{reduce:false})], `분자끼리 더하면 ${F(s,d)}, 대분수로 바꾸면 ${frac(s,d,{reduce:false})}`); },
  lv => { const d = ri(5,12), a = ri(3,d-1), b = ri(1,a-1); return mc(`${F(a,d)} − ${F(b,d)} = ?`, F(a-b,d), [F(a+b,d), F(a-b,d+1), F(a-b+1,d)], `분자끼리 빼요: ${F(a-b,d)}`); },
  lv => { const d = ri(3,9), n = ri(1,d-1); return mc(`1 − ${F(n,d)} = ?`, F(d-n,d), [F(1-n<0?n:1,d), F(d-n,d+1), F(n,d)], `1 = ${F(d,d)} 이므로 ${F(d,d)} − ${F(n,d)} = ${F(d-n,d)}`); },
  lv => { const d = ri(4,9), w1 = ri(2,5), w2 = ri(1,w1-1), a = ri(1,d-2), b = ri(a+1, d-1);
    const tot = (w1*d+a) - (w2*d+b);
    return mc(`⟦${w1} ${a}/${d}⟧ − ⟦${w2} ${b}/${d}⟧ = ?`, frac(tot,d,{reduce:false}), [`⟦${w1-w2} ${b-a}/${d}⟧`, frac(tot+d,d,{reduce:false}), frac(tot-1,d,{reduce:false})], `분수끼리 뺄 수 없으면 자연수 1을 ${F(d,d)}로 바꿔서 빼요.`); })},
 {name:'삼각형', gen: any(
  lv => { const a = 2*ri(10,70); return num(`이등변삼각형에서 크기가 다른 한 각이 ${a}°일 때, 나머지 한 각의 크기는?`, (180-a)/2, [180-a, a, (180-a)/2+10], `두 각의 크기가 같으므로 (180° − ${a}°) ÷ 2 = ${(180-a)/2}°`, {unit:'°'}); },
  lv => { const s = ri(3,15); return num(`한 변이 ${s} cm인 정삼각형의 세 변의 길이의 합은?`, 3*s, [2*s, 4*s, s+3], `정삼각형은 세 변의 길이가 같아요: ${s} × 3 = ${3*s} cm`, {unit:' cm'}); },
  lv => { const t = pk(['예각','직각','둔각']); const A = t==='직각' ? [90, ri(20,70)] : t==='둔각' ? [ri(95,140), ri(15,30)] : [ri(50,80), ri(50,80)]; const c = 180-A[0]-A[1];
    if(c <= 0 || (t==='예각' && c >= 90)) return MATH['4-2'][1].gen(lv);
    return mc(`세 각이 ${A[0]}°, ${A[1]}°, ${c}°인 삼각형은?`, `${t}삼각형`, ['예각삼각형','직각삼각형','둔각삼각형'].filter(x=>x!==`${t}삼각형`).concat(['정삼각형']), '세 각이 모두 예각이면 예각삼각형, 한 각이 직각이면 직각삼각형, 한 각이 둔각이면 둔각삼각형'); },
  bank([
   ['두 변의 길이가 같은 삼각형은?', '이등변삼각형', ['정삼각형만','직각삼각형','둔각삼각형'], '두 변의 길이가 같은 삼각형이 이등변삼각형이에요.'],
   ['정삼각형의 한 각의 크기는?', '60°', ['90°','45°','120°'], '세 각이 같으므로 180° ÷ 3 = 60°'],
   ['정삼각형은 이등변삼각형이라고 할 수 있을까요?', '예, 두 변의 길이가 같으므로', ['아니요, 세 변이 같아서','아니요, 각이 60°라서','예, 직각이 있어서'], '정삼각형은 세 변이 같으니 두 변도 같아요.'],
   ['이등변삼각형의 성질로 옳은 것은?', '두 각의 크기가 같다', ['세 각이 모두 90°이다','네 변의 길이가 같다','한 각이 항상 둔각이다'], '이등변삼각형은 길이가 같은 두 변에 붙은 두 각의 크기가 같아요.'],
  ]))},
 {name:'소수의 덧셈과 뺄셈', gen: any(
  lv => { const n = ri(101, 999); return num(`0.01이 ${n}개인 수는?`, n/100, [n/10, n/1000, n], `0.01이 100개면 1 → ${dec(n/100)}`); },
  lv => { const a = ri(101,899)/100, b = ri(11,99)/100; const wrong = (Math.round(a*100) + Math.round(b*10))/100;
    return num(`${dec(a)} + ${dec(b)} = ?`, Number((a+b).toFixed(2)), [wrong, Number((a+b+0.1).toFixed(2)), Number((a+b-0.01).toFixed(2))], `소수점의 자리를 맞추어 같은 자리끼리 더해요: ${dec(a+b)}`, {step:0.01}); },
  lv => { const a = ri(301,999)/100, b = ri(101, Math.round(a*100)-50)/100;
    return num(`${dec(a)} − ${dec(b)} = ?`, Number((a-b).toFixed(2)), [Number((a-b+0.1).toFixed(2)), Number((a-b-0.01).toFixed(2)), Number((a+b).toFixed(2))], `소수점 자리를 맞추어 빼요: ${dec(a-b)}`, {step:0.01}); },
  lv => { const a = ri(11,99)/10, b = ri(111,999)/100; return num(`${dec(a)} + ${dec(b)} = ?`, Number((a+b).toFixed(2)), [Number((a*10+b)/10), Number((a+b*10)/10), Number((a+b+1).toFixed(2))].map(x=>Number(x.toFixed(2))), `자릿수가 달라도 소수점끼리 맞추어 더해요: ${dec(a+b)}`, {step:0.01}); },
  lv => { const xs = sh([0,1,2,3].map(()=>ri(100,999)/100)); const mx = Math.max(...xs);
    return mc('가장 큰 소수는?', dec(mx), xs.filter(x=>x!==mx).map(dec), '자연수 → 소수 첫째 → 소수 둘째 자리 순서로 비교해요.'); },
  lv => { const n = ri(11,99)/10; return num(`${dec(n)}의 ${F(1,10)}은(는)?`, n/10, [n*10, n/100, n], `${F(1,10)}이 되면 소수점이 왼쪽으로 한 칸 옮겨져요: ${dec(n/10)}`); })},
 {name:'사각형', gen: any(
  lv => { const a = ri(40,140); return num(`평행사변형에서 한 각이 ${a}°일 때, 이웃한 각의 크기는?`, 180-a, [a, 360-a, 90-a>0?90-a:a+10], `평행사변형에서 이웃한 두 각의 합은 180°: 180° − ${a}° = ${180-a}°`, {unit:'°'}); },
  lv => { const a = ri(40,140); return num(`마름모에서 한 각이 ${a}°일 때, 마주 보는 각의 크기는?`, a, [180-a, 360-a, a/2], `마름모는 마주 보는 두 각의 크기가 같아요.`, {unit:'°'}); },
  lv => { const s = ri(3,12); return num(`한 변이 ${s} cm인 마름모의 네 변의 길이의 합은?`, 4*s, [2*s, 3*s, s+4], `마름모는 네 변의 길이가 같아요: ${s} × 4 = ${4*s} cm`, {unit:' cm'}); },
  bank([
   ['두 직선이 만나서 이루는 각이 직각일 때, 두 직선의 관계는?', '서로 수직', ['서로 평행','서로 합동','서로 대칭'], '두 직선이 직각으로 만나면 서로 수직이에요.'],
   ['서로 만나지 않는 두 직선의 관계는?', '서로 평행', ['서로 수직','서로 직각','서로 합동'], '아무리 늘여도 만나지 않으면 평행이에요.'],
   ['평행한 변이 한 쌍이라도 있는 사각형은?', '사다리꼴', ['마름모','평행사변형만','삼각형'], '평행한 변이 한 쌍이라도 있으면 사다리꼴이에요.'],
   ['마주 보는 두 쌍의 변이 서로 평행한 사각형은?', '평행사변형', ['사다리꼴만','삼각형','오각형'], '두 쌍의 변이 평행하면 평행사변형이에요.'],
   ['네 변의 길이가 모두 같은 사각형은?', '마름모', ['사다리꼴','직사각형','평행사변형만'], '네 변의 길이가 같은 사각형이 마름모예요. (정사각형도 마름모예요)'],
   ['평행선 사이의 거리를 재려면 어떤 선분의 길이를 재야 할까요?', '평행선 사이의 수직인 선분', ['가장 긴 선분','비스듬한 선분','평행선 위의 선분'], '평행선에 수직인 선분의 길이가 평행선 사이의 거리예요.'],
   ['정사각형에 대한 설명으로 옳지 않은 것은?', '평행한 변이 없다', ['네 변의 길이가 같다','네 각이 직각이다','마름모라고 할 수 있다'], '정사각형은 마주 보는 변이 두 쌍 모두 평행해요.'],
  ]))},
 {name:'꺾은선그래프', gen: lv => {
   const months = ['3월','4월','5월','6월','7월'], base = ri(1200,1350)/10; let v = base; const vals = months.map(()=> (v = Number((v + ri(2,15)/10).toFixed(1))));
   const diffs = vals.slice(1).map((x,i)=>Number((x-vals[i]).toFixed(1))), mi = diffs.indexOf(Math.max(...diffs));
   if(diffs.filter(d=>d===diffs[mi]).length > 1) return MATH['4-2'][4].gen(lv);
   const data = months.map((m,i)=>`${m} ${vals[i]} cm`).join(', ');
   return pk([
     () => mc(`키 변화 꺾은선그래프: ${data}. 키가 가장 많이 자란 때는?`, `${months[mi]}~${months[mi+1]}`, months.slice(0,4).map((m,i)=>`${m}~${months[i+1]}`).filter((_,i)=>i!==mi), '선이 가장 많이 기울어진 곳이 가장 많이 변한 때예요.'),
     () => num(`${data}. 3월부터 7월까지 키는 몇 cm 자랐을까요?`, Number((vals[4]-vals[0]).toFixed(1)), [Number((vals[4]-vals[1]).toFixed(1)), Number((vals[4]-vals[0]+1).toFixed(1)), vals[4]], `${vals[4]} − ${vals[0]} = ${dec(vals[4]-vals[0])} cm`, {unit:' cm', step:0.1}),
     bank([['시간에 따라 연속적으로 변하는 양을 나타내기에 가장 알맞은 그래프는?', '꺾은선그래프', ['그림그래프','막대그래프','표'], '꺾은선그래프는 변화하는 모양과 정도를 알아보기 쉬워요.'],
           ['꺾은선그래프에서 물결선(≈)을 쓰는 이유는?', '필요 없는 부분을 줄여 변화를 잘 보이게 하려고', ['그래프를 예쁘게 하려고','값을 크게 보이게 하려고','제목을 쓰려고'], '필요 없는 부분을 생략하면 작은 변화도 잘 보여요.']]),
   ])(); }},
 {name:'다각형', gen: any(
  lv => { const n = ri(5,10), names = {5:'오각형',6:'육각형',7:'칠각형',8:'팔각형',9:'구각형',10:'십각형'};
    return mc(`변이 ${n}개인 다각형의 이름은?`, names[n], Object.values(names).filter(x=>x!==names[n]), '변의 수에 따라 이름이 정해져요.'); },
  lv => { const n = pk([4,5,6,7,8]); return num(`${['','','','','사각형','오각형','육각형','칠각형','팔각형'][n]}에 그을 수 있는 대각선은 모두 몇 개일까요?`, n*(n-3)/2, [n, n*(n-3), n-3], `한 꼭짓점에서 ${n-3}개씩, 겹치는 것을 빼면 ${n}×${n-3}÷2 = ${n*(n-3)/2}개`, {unit:'개'}); },
  lv => { const n = ri(5,8), s = ri(3,12); return num(`한 변이 ${s} cm인 정${['','','','','사','오','육','칠','팔'][n]}각형의 모든 변의 길이의 합은?`, n*s, [(n-1)*s, (n+1)*s, n+s], `정다각형은 변의 길이가 모두 같아요: ${s} × ${n} = ${n*s} cm`, {unit:' cm'}); },
  bank([
   ['선분으로만 둘러싸인 도형을 무엇이라고 할까요?', '다각형', ['원','곡선','입체도형'], '선분으로만 둘러싸인 도형이 다각형이에요.'],
   ['변의 길이가 모두 같고 각의 크기가 모두 같은 다각형은?', '정다각형', ['사다리꼴','마름모만','다각형은 모두'], '변과 각이 모두 같으면 정다각형이에요.'],
   ['서로 이웃하지 않는 두 꼭짓점을 이은 선분은?', '대각선', ['변','높이','지름'], '이웃하지 않는 두 꼭짓점을 이은 선분이 대각선이에요.'],
   ['다음 중 다각형이 아닌 것은?', '원', ['삼각형','오각형','마름모'], '원은 곡선으로 둘러싸여 있어 다각형이 아니에요.'],
  ]))},
];

/* ===== 5학년 1학기 ===== */
MATH['5-1'] = [
 {name:'자연수의 혼합 계산', gen: any(
  lv => { const a = ri(5,40), b = ri(2,9), c = ri(2,9); return num(`${a} + ${b} × ${c} = ?`, a+b*c, [(a+b)*c, a*b+c, a+b+c], `곱셈을 먼저: ${b} × ${c} = ${b*c}, ${a} + ${b*c} = ${a+b*c}`); },
  lv => { const a = ri(3,20), b = ri(2,15), c = ri(2,9); return num(`(${a} + ${b}) × ${c} = ?`, (a+b)*c, [a+b*c, a*c+b, (a+b)*c+c], `( ) 안을 먼저: ${a+b} × ${c} = ${(a+b)*c}`); },
  lv => { const c = ri(2,9), q = ri(2,12), b = c*q, a = ri(q+1, q+50); return num(`${a} − ${b} ÷ ${c} = ?`, a-q, [Math.floor((a-b)/c)||1, a-b+c, a+q], `나눗셈을 먼저: ${b} ÷ ${c} = ${q}, ${a} − ${q} = ${a-q}`); },
  lv => { const a = ri(2,9), b = ri(3,12), d = ri(2,6), q = ri(2,9), c = d*q; return num(`${a} × ${b} − ${c} ÷ ${d} = ?`, a*b-q, [(a*b-c)/d, a*b-c+d, a*(b-q)], `곱셈·나눗셈을 먼저: ${a*b} − ${q} = ${a*b-q}`, {allowNeg:false}); },
  lv => { const c = ri(2,9), q = ri(2,9), a = ri(20,60), b = a - c*q, d = ri(2,20); if(b <= 0) return MATH['5-1'][0].gen(lv);
    return num(`(${a} − ${b}) ÷ ${c} + ${d} = ?`, q+d, [a-b/c+d, q*d, q+d+c], `( ) → 나눗셈 → 덧셈: ${a-b} ÷ ${c} = ${q}, ${q} + ${d} = ${q+d}`); })},
 {name:'약수와 배수', gen: any(
  lv => { const n = pk([12,16,18,20,24,28,30,36,40,42,45,48]); const ds = [...Array(n)].map((_,i)=>i+1).filter(i=>n%i===0);
    return num(`${n}의 약수는 모두 몇 개일까요?`, ds.length, [ds.length-1, ds.length+1, ds.length-2], `${n}의 약수: ${ds.join(', ')}`, {unit:'개'}); },
  lv => { const n = pk([12,18,20,24,30,36]); const ds = [...Array(n)].map((_,i)=>i+1).filter(i=>n%i===0), not = [...Array(n)].map((_,i)=>i+1).filter(i=>n%i!==0);
    return mc(`${n}의 약수가 아닌 수는?`, String(pk(not)), sh(ds).slice(0,3).map(String), `${n}의 약수: ${ds.join(', ')}`); },
  lv => { const n = ri(3,9), k = ri(3,6); return num(`${n}의 배수 중에서 ${k}번째로 작은 수는?`, n*k, [n*(k-1), n*(k+1), n+k], `${n} × ${k} = ${n*k}`); },
  lv => { const g = ri(2,9), a = g*ri(2,6), b = g*ri(2,6); if(gcd(a,b) !== g || a === b) return MATH['5-1'][1].gen(lv);
    return num(`${a}와(과) ${b}의 최대공약수는?`, g, [g*2, gcd(a,b)===1?2:1, lcm(a,b)], `두 수의 공약수 중 가장 큰 수: ${g}`); },
  lv => { const a = ri(3,12), b = ri(3,12); if(a === b || lcm(a,b) === a*b && Math.random()<0.4) return MATH['5-1'][1].gen(lv);
    return num(`${a}와(과) ${b}의 최소공배수는?`, lcm(a,b), [a*b === lcm(a,b) ? lcm(a,b)*2 : a*b, gcd(a,b), lcm(a,b)+a], `두 수의 공배수 중 가장 작은 수: ${lcm(a,b)}`); },
  lv => { const g = ri(4,9), a = g*ri(3,7), b = g*ri(2,6); if(gcd(a,b) !== g) return MATH['5-1'][1].gen(lv);
    return num(`사탕 ${a}개와 초콜릿 ${b}개를 남김없이 최대한 많은 친구에게 똑같이 나누어 주려면 몇 명에게 줄 수 있을까요?`, g, [lcm(a,b), g/2 === Math.floor(g/2) ? g/2 : g+1, a-b], `${a}와(과) ${b}의 최대공약수 ${g}`, {unit:'명'}); })},
 {name:'대응 관계', gen: any(
  lv => { const k = ri(2,9), op = pk(['×','+']); const f = x => op==='×' ? x*k : x+k; const xs = [1,2,3,4];
    const ans = op==='×' ? `△ = □ × ${k}` : `△ = □ + ${k}`;
    return mc(`□와 △의 대응: ${xs.map(x=>`(${x}, ${f(x)})`).join(' ')}. 대응 관계를 식으로 바르게 나타낸 것은?`, ans,
      [op==='×' ? `△ = □ + ${k}` : `△ = □ × ${k}`, op==='×' ? `□ = △ × ${k}` : `□ = △ + ${k}`, `△ = □ − ${k}`], `□가 1씩 커질 때 △가 어떻게 변하는지 살펴봐요.`); },
  lv => { const k = ri(2,8), n = ri(8,20); return num(`세발자전거 한 대에 바퀴가 3개예요. 세발자전거가 ${n}대이면 바퀴는 몇 개일까요?`, 3*n, [n+3, 3*n+3, 2*n], `(바퀴 수) = (자전거 수) × 3 = ${3*n}`, {unit:'개'}); },
  lv => { const age = ri(8,12), diff = ri(25,35), y = ri(3,15); return num(`나는 ${age}살, 어머니는 ${age+diff}살이에요. 내가 ${age+y}살이 되면 어머니는 몇 살일까요?`, age+y+diff, [age+diff, (age+y)*2, age+y+diff+y], `나이 차는 늘 ${diff}살: ${age+y} + ${diff} = ${age+y+diff}`, {unit:'살'}); },
  lv => { const k = ri(4,9), n = ri(5,12); return num(`정${['','','','','사','오','육','칠','팔','구'][k]}각형 한 개를 만드는 데 성냥개비 ${k}개가 필요해요. 정${['','','','','사','오','육','칠','팔','구'][k]}각형 ${n}개를 따로따로 만들려면 성냥개비는 몇 개일까요?`, k*n, [k+n, k*n-k, k*(n+1)], `(성냥개비 수) = (도형 수) × ${k}`, {unit:'개'}); })},
 {name:'약분과 통분', gen: any(
  lv => { let a = ri(1,7), b = ri(a+1, 12); const g = gcd(a,b); a/=g; b/=g; const k = ri(2,6);
    return mc(`${F(a*k,b*k)}을(를) 기약분수로 나타내면?`, F(a,b), [F(a*k/2===Math.floor(a*k/2)?a*k/2:a+1, b*k/2===Math.floor(b*k/2)?b*k/2:b+1), F(a+1,b), F(a,b+1)], `분모와 분자를 최대공약수 ${gcd(a*k,b*k)}(으)로 나누어요.`); },
  lv => { const a = ri(1,4), b = ri(a+1,7), k = ri(2,5); if(gcd(a,b) !== 1) return MATH['5-1'][3].gen(lv); return mc(`${F(a,b)}과(와) 크기가 같은 분수는?`, F(a*k,b*k), [F(a*k,b+k), F(a+k,b+k), F(a*k,b)], `분모와 분자에 같은 수를 곱하면 크기가 같아요.`); },
  lv => { const b = pk([2,3,4,5,6]), d = pk([3,4,6,8,9,10]); if(b===d) return MATH['5-1'][3].gen(lv); const a = ri(1,b-1), c = ri(1,d-1), L = lcm(b,d);
    return mc(`${F(a,b)}와(과) ${F(c,d)}을(를) 분모의 최소공배수로 통분하면?`, `${F(a*L/b,L)}, ${F(c*L/d,L)}`, [`${F(a,L)}, ${F(c,L)}`, `${F(a*d,b*d)}, ${F(c*b,d*b)}`===`${F(a*L/b,L)}, ${F(c*L/d,L)}` ? `${F(a+1,L)}, ${F(c,L)}` : `${F(a*d,b*d)}, ${F(c*b,d*b)}`, `${F(a*L/b,L)}, ${F(c*L/d+1,L)}`], `분모 ${b}와(과) ${d}의 최소공배수 ${L}로 통분해요.`); },
  lv => { const p = [[2,3],[3,4],[3,5],[4,7],[5,8],[2,5]]; const [a,b] = pk(p), [c,d] = pk(p.filter(x=>x[0]*b !== a*x[1]));
    const big = a*d > c*b ? F(a,b) : F(c,d); return mc(`${F(a,b)}와(과) ${F(c,d)} 중 더 큰 분수는?`, big, [big === F(a,b) ? F(c,d) : F(a,b), '두 분수가 같다'], `통분하면 ${F(a*d,b*d)}와(과) ${F(c*b,b*d)}`); })},
 {name:'분수의 덧셈과 뺄셈', gen: any(
  lv => { const b = pk([2,3,4,5,6]), d = pk([3,4,6,8,10]); if(b===d) return MATH['5-1'][4].gen(lv); const a = ri(1,b-1), c = ri(1,d-1); if(gcd(a,b) > 1 || gcd(c,d) > 1) return MATH['5-1'][4].gen(lv);
    return mc(`${F(a,b)} + ${F(c,d)} = ?`, frac(a*d+c*b, b*d), [F(a+c,b+d), frac(a*d+c*b+1, b*d), frac(a*d+c*b, b*d*2)], `통분한 뒤 분자끼리 더해요: ${F(a*d,b*d)} + ${F(c*b,b*d)} = ${frac(a*d+c*b,b*d)}`); },
  lv => { const b = pk([2,3,4,5]), d = pk([3,6,8,10,12]); if(b===d) return MATH['5-1'][4].gen(lv); const a = ri(1,b-1), c = ri(1,d-1); if(gcd(a,b) > 1 || gcd(c,d) > 1) return MATH['5-1'][4].gen(lv); if(a*d <= c*b) return MATH['5-1'][4].gen(lv);
    return mc(`${F(a,b)} − ${F(c,d)} = ?`, frac(a*d-c*b, b*d), [a-c>0 ? F(a-c, Math.abs(b-d)||1) : F(1,b*d), frac(a*d-c*b+1, b*d), frac(a*d+c*b, b*d)], `통분한 뒤 분자끼리 빼요: ${frac(a*d-c*b,b*d)}`); },
  lv => { const b = pk([2,3,4]), d = pk([3,5,6]); if(b===d) return MATH['5-1'][4].gen(lv); const w1 = ri(1,3), w2 = ri(1,3), a = ri(1,b-1), c = ri(1,d-1);
    const n = (w1*b+a)*d + (w2*d+c)*b; return mc(`⟦${w1} ${a}/${b}⟧ + ⟦${w2} ${c}/${d}⟧ = ?`, frac(n, b*d), [frac(n-b*d, b*d), `⟦${w1+w2} ${a+c}/${b+d}⟧`, frac(n+1, b*d)], `자연수끼리, 분수끼리 더하고 받아올림해요. = ${frac(n,b*d)}`); })},
 {name:'다각형의 둘레와 넓이', gen: any(
  lv => { const a = ri(3,15), b = ri(2,12); return num(`가로 ${a} cm, 세로 ${b} cm인 직사각형의 둘레는?`, 2*(a+b), [a+b, a*b, 2*a+b], `(가로 + 세로) × 2 = ${2*(a+b)} cm`, {unit:' cm'}); },
  lv => { const a = ri(3,15), b = ri(2,12); return num(`가로 ${a} cm, 세로 ${b} cm인 직사각형의 넓이는?`, a*b, [2*(a+b), a+b, a*b*2], `가로 × 세로 = ${a*b} cm²`, {unit:' cm²'}); },
  lv => { const a = ri(4,15), h = ri(3,12); return num(`밑변 ${a} cm, 높이 ${h} cm인 평행사변형의 넓이는?`, a*h, [a*h/2, 2*(a+h), a+h], `밑변 × 높이 = ${a*h} cm²`, {unit:' cm²'}); },
  lv => { const a = 2*ri(2,9), h = ri(3,12); return num(`밑변 ${a} cm, 높이 ${h} cm인 삼각형의 넓이는?`, a*h/2, [a*h, a+h, a*h/2+h], `밑변 × 높이 ÷ 2 = ${a*h/2} cm²`, {unit:' cm²'}); },
  lv => { const p = 2*ri(3,10), q = ri(3,12); return num(`두 대각선이 ${p} cm, ${q} cm인 마름모의 넓이는?`, p*q/2, [p*q, p+q, 2*(p+q)], `한 대각선 × 다른 대각선 ÷ 2 = ${p*q/2} cm²`, {unit:' cm²'}); },
  lv => { const a = ri(3,8), b = a + ri(2,8), h = 2*ri(2,6); return num(`윗변 ${a} cm, 아랫변 ${b} cm, 높이 ${h} cm인 사다리꼴의 넓이는?`, (a+b)*h/2, [(a+b)*h, a*b*h/2, a+b+h], `(윗변 + 아랫변) × 높이 ÷ 2 = ${(a+b)*h/2} cm²`, {unit:' cm²'}); },
  bank([['1 m²는 몇 cm²일까요?', '10000 cm²', ['100 cm²','1000 cm²','1000000 cm²'], '1 m = 100 cm → 100 × 100 = 10000 cm²'],
        ['1 km²는 몇 m²일까요?', '1000000 m²', ['1000 m²','10000 m²','100000 m²'], '1000 m × 1000 m = 1000000 m²']]))},
];

/* ===== 5학년 2학기 ===== */
MATH['5-2'] = [
 {name:'수의 범위와 어림하기', gen: any(
  lv => { const n = ri(20,60), kind = pk(['이상','이하','초과','미만']); const inS = x => kind==='이상'?x>=n:kind==='이하'?x<=n:kind==='초과'?x>n:x<n;
    const pool = [n-2,n-1,n,n+1,n+2], yes = pool.filter(inS), no = pool.filter(x=>!inS(x));
    return mc(`${n} ${kind}인 수는?`, String(pk(yes)), sh(no).slice(0,3).map(String), `${kind}: ${kind==='이상'?`${n}과 같거나 큰 수`:kind==='이하'?`${n}과 같거나 작은 수`:kind==='초과'?`${n}보다 큰 수 (${n} 포함 안 됨)`:`${n}보다 작은 수 (${n} 포함 안 됨)`}`); },
  lv => { const n = ri(1001, 9999), u = pk([10,100,1000]), how = pk(['올림','버림','반올림']);
    const v = how==='올림' ? Math.ceil(n/u)*u : how==='버림' ? Math.floor(n/u)*u : Math.round(n/u)*u;
    const name = {10:'십',100:'백',1000:'천'}[u];
    return num(`${n}을(를) ${how}하여 ${name}의 자리까지 나타내면?`, v, [Math.ceil(n/u)*u, Math.floor(n/u)*u, Math.round(n/u)*u, v+u].filter(x=>x!==v), `${how}: ${how==='반올림'?'구하려는 자리 바로 아래 숫자가 5 이상이면 올리고, 4 이하면 버려요.':how==='올림'?'구하려는 자리 아래 수를 올려요.':'구하려는 자리 아래 수를 버려요.'}`, {step:u}); },
  lv => { const cap = pk([25,30,40,45]), n = cap*ri(2,6) + ri(1,cap-1);
    return num(`학생 ${n}명이 버스를 타려고 해요. 버스 한 대에 ${cap}명씩 탈 수 있다면 버스는 적어도 몇 대 필요할까요?`, Math.ceil(n/cap), [Math.floor(n/cap), Math.ceil(n/cap)+1, Math.round(n/10)], `남는 학생도 타야 하므로 올림: ${Math.ceil(n/cap)}대`, {unit:'대'}); },
  lv => { const price = 1000, money = ri(12,89)*100 + ri(1,9)*10;
    return num(`${money}원을 1000원짜리 지폐로만 바꾸면 최대 몇 장까지 바꿀 수 있을까요?`, Math.floor(money/price), [Math.ceil(money/price), Math.round(money/price)+1, money/100], `1000원이 안 되는 돈은 바꿀 수 없으므로 버림: ${Math.floor(money/price)}장`, {unit:'장'}); })},
 {name:'분수의 곱셈', gen: any(
  lv => { const b = ri(3,9), a = ri(1,b-1), n = ri(2,9); return mc(`${F(a,b)} × ${n} = ?`, frac(a*n,b), [F(a*n,b*n), F(a,b*n), frac(a*n+1,b)], `분자에 자연수를 곱해요: ${F(a*n,b)} = ${frac(a*n,b)}`); },
  lv => { const b = ri(3,9), a = ri(1,b-1), n = b*ri(1,4); return mc(`${n} × ${F(a,b)} = ?`, frac(n*a,b), [frac(n,b*a), F(n*a,b*n), frac(n*a+b,b)], `${n} × ${F(a,b)} = ${F(n*a,b)} = ${frac(n*a,b)}`); },
  lv => { const b = ri(2,7), d = ri(2,7), a = ri(1,b-1), c = ri(1,d-1); return mc(`${F(a,b)} × ${F(c,d)} = ?`, frac(a*c,b*d), [frac(a*d,b*c), F(a+c,b+d), frac(a*c,b+d)], `분자끼리, 분모끼리 곱해요: ${F(a*c,b*d)} = ${frac(a*c,b*d)}`); },
  lv => { const b = ri(2,5), w = ri(1,3), a = ri(1,b-1), n = ri(2,5); return mc(`⟦${w} ${a}/${b}⟧ × ${n} = ?`, frac((w*b+a)*n, b), [`⟦${w*n} ${a}/${b}⟧`, frac((w*b+a)*n+1,b), frac(w*n+a,b)], `대분수를 가분수로: ${F(w*b+a,b)} × ${n} = ${frac((w*b+a)*n,b)}`); },
  lv => { const n = pk([12,18,24,30,36,48]), b = pk([2,3,4,6].filter(x=>n%x===0)), a = ri(1,b-1); return num(`${n} cm의 ${F(a,b)}은(는) 몇 cm일까요?`, n*a/b, [n/b, n*a, n-n*a/b], `${n} × ${F(a,b)} = ${n*a/b} cm`, {unit:' cm'}); })},
 {name:'합동과 대칭', gen: any(
  lv => { const s = ri(3,12); return num(`두 삼각형이 서로 합동이에요. 한 삼각형의 변이 ${s} cm일 때, 그 대응변의 길이는?`, s, [s*2, s+1, s/2===Math.floor(s/2)?s/2:s-1], '합동인 도형에서 대응변의 길이는 서로 같아요.', {unit:' cm'}); },
  lv => { const [shape, n] = pk([['정삼각형',3],['정사각형',4],['정오각형',5],['정육각형',6]]); return num(`${shape}의 대칭축은 몇 개일까요?`, n, [n-1, n+1, 1], `정다각형의 대칭축 수는 변의 수와 같아요: ${n}개`, {unit:'개'}); },
  bank([
   ['모양과 크기가 같아서 포개었을 때 완전히 겹치는 두 도형의 관계는?', '서로 합동', ['서로 평행','서로 수직','서로 대칭'], '완전히 겹치면 합동이에요.'],
   ['선대칭도형이면서 점대칭도형인 것은?', '정사각형', ['이등변삼각형','정삼각형','평행사변형'], '정사각형은 한 직선으로 접어도, 한 점을 중심으로 180° 돌려도 겹쳐요.'],
   ['점대칭도형이지만 선대칭도형이 아닌 것은?', '평행사변형(직사각형·마름모가 아닌)', ['정삼각형','이등변삼각형','원'], '평행사변형은 180° 돌리면 겹치지만 접어서는 겹치지 않아요.'],
   ['선대칭도형이지만 점대칭도형이 아닌 것은?', '정삼각형', ['정사각형','원','직사각형'], '정삼각형은 180° 돌리면 겹치지 않아요.'],
   ['다음 알파벳 중 점대칭도형은?', 'S', ['A','M','T'], 'S는 가운데 점을 중심으로 180° 돌리면 겹쳐요.'],
   ['다음 알파벳 중 선대칭도형은?', 'A', ['S','N','Z'], 'A는 세로 대칭축으로 접으면 겹쳐요.'],
   ['원의 대칭축은 몇 개일까요?', '셀 수 없이 많다', ['1개','2개','4개'], '지름은 모두 대칭축이라 셀 수 없이 많아요.'],
   ['점대칭도형에서 대칭의 중심은 몇 개일까요?', '1개', ['2개','4개','셀 수 없이 많다'], '대칭의 중심은 항상 1개예요.'],
  ]))},
 {name:'소수의 곱셈', gen: any(
  lv => { const a = ri(11,99)/10, n = ri(2,9); return num(`${dec(a)} × ${n} = ?`, Number((a*n).toFixed(1)), [Math.round(a*10)*n, Number((a*n/10).toFixed(2)), Number((a*n+1).toFixed(1))], `${Math.round(a*10)} × ${n} = ${Math.round(a*10)*n} 이고 소수 한 자리: ${dec(a*n)}`, {step:0.1}); },
  lv => { const n = ri(2,30), a = ri(11,99)/100; return num(`${n} × ${dec(a)} = ?`, Number((n*a).toFixed(2)), [n*Math.round(a*100), Number((n*a*10).toFixed(1)), Number((n*a/10).toFixed(3))], `${n} × ${Math.round(a*100)} = ${n*Math.round(a*100)}, 소수 두 자리: ${dec(n*a)}`, {step:0.01}); },
  lv => { const a = ri(11,49)/10, b = ri(11,49)/10; return num(`${dec(a)} × ${dec(b)} = ?`, Number((a*b).toFixed(2)), [Number((a*b*10).toFixed(1)), Number((a*b/10).toFixed(3)), Number((a*b+0.1).toFixed(2))], `소수 한 자리 × 소수 한 자리 = 소수 두 자리: ${dec(a*b)}`, {step:0.01}); },
  lv => { const a = ri(101,999)/100, k = pk([10,100,1000]); return num(`${dec(a)} × ${k} = ?`, Number((a*k).toFixed(2)), [Number((a*k/10).toFixed(2)), Number((a*k*10).toFixed(2)), Number((a/k).toFixed(5))], `${k}을 곱하면 소수점이 오른쪽으로 ${String(k).length-1}칸 옮겨져요.`, {step: k/100}); })},
 {name:'직육면체', gen: any(
  bank([
   ['직육면체의 면은 몇 개일까요?', '6개', ['4개','8개','12개'], '직육면체: 면 6개, 모서리 12개, 꼭짓점 8개'],
   ['직육면체의 모서리는 몇 개일까요?', '12개', ['6개','8개','10개'], '직육면체: 면 6개, 모서리 12개, 꼭짓점 8개'],
   ['직육면체의 꼭짓점은 몇 개일까요?', '8개', ['6개','12개','4개'], '직육면체: 면 6개, 모서리 12개, 꼭짓점 8개'],
   ['정사각형 6개로 둘러싸인 도형은?', '정육면체', ['직육면체만','사각뿔','원기둥'], '정사각형 6개로 둘러싸인 도형이 정육면체예요.'],
   ['직육면체에서 한 면과 평행한 면은 몇 개일까요?', '1개', ['2개','4개','6개'], '마주 보는 면 1개가 평행해요.'],
   ['직육면체에서 한 면과 수직인 면은 몇 개일까요?', '4개', ['1개','2개','5개'], '한 면과 만나는 4개의 면이 수직이에요.'],
   ['직육면체의 겨냥도에서 보이지 않는 모서리는 몇 개일까요?', '3개', ['1개','6개','9개'], '보이는 모서리 9개, 보이지 않는 모서리 3개(점선)'],
   ['직육면체의 겨냥도에서 보이지 않는 꼭짓점은 몇 개일까요?', '1개', ['2개','3개','0개'], '보이는 꼭짓점 7개, 보이지 않는 꼭짓점 1개'],
   ['정육면체는 직육면체라고 할 수 있을까요?', '예', ['아니요','알 수 없다','정육면체가 더 크다'], '정육면체도 직사각형(정사각형) 6개로 둘러싸여 직육면체예요.'],
  ]),
  lv => { const a = ri(2,12); return num(`한 모서리가 ${a} cm인 정육면체의 모든 모서리의 길이의 합은?`, 12*a, [6*a, 8*a, 4*a], `모서리 12개: ${a} × 12 = ${12*a} cm`, {unit:' cm'}); },
  lv => { const a = ri(3,10), b = ri(2,9), c = ri(2,8); return num(`가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm인 직육면체의 모든 모서리의 길이의 합은?`, 4*(a+b+c), [2*(a+b+c), a+b+c, 12*(a+b+c)], `같은 길이의 모서리가 4개씩: (${a}+${b}+${c}) × 4 = ${4*(a+b+c)} cm`, {unit:' cm'}); })},
 {name:'평균과 가능성', gen: any(
  lv => { const k = ri(3,5), m = ri(10,90), xs = [...Array(k-1)].map(()=>m+ri(-8,8)); xs.push(m*k - xs.reduce((a,b)=>a+b,0)); if(xs.some(x=>x<=0)) return MATH['5-2'][5].gen(lv);
    return num(`${xs.join(', ')}의 평균은?`, m, [m+1, m-1, xs.reduce((a,b)=>a+b,0)], `(합) ÷ (개수) = ${xs.reduce((a,b)=>a+b,0)} ÷ ${k} = ${m}`); },
  lv => { const m = ri(70,90), a = m+ri(-5,5), b = m+ri(-5,5), c = 3*m - a - b; if(c > 100 || c < 0) return MATH['5-2'][5].gen(lv);
    return num(`국어 ${a}점, 수학 ${b}점이에요. 세 과목 평균이 ${m}점이 되려면 영어는 몇 점이어야 할까요?`, c, [m, c+3, 2*m-a], `평균 × 개수 = 합: ${m} × 3 = ${3*m}, ${3*m} − ${a} − ${b} = ${c}`, {unit:'점'}); },
  bank([
   ['주사위를 한 번 던질 때 7이 나올 가능성은?', '불가능하다', ['반반이다','확실하다','~일 것 같다'], '주사위에는 7이 없어요.'],
   ['동전을 한 번 던질 때 그림면이 나올 가능성은?', '반반이다', ['불가능하다','확실하다','~아닐 것 같다'], '그림면과 숫자면 두 가지 중 하나예요.'],
   ['내일 해가 동쪽에서 뜰 가능성은?', '확실하다', ['반반이다','불가능하다','~아닐 것 같다'], '해는 늘 동쪽에서 떠요.'],
   ['흰 공만 5개 든 주머니에서 공을 꺼낼 때 흰 공일 가능성을 수로 나타내면?', '1', ['0',F(1,2),'5'], '확실하다 = 1, 반반이다 = 1/2, 불가능하다 = 0'],
   ['빨간 공 2개, 파란 공 2개가 든 주머니에서 빨간 공을 꺼낼 가능성을 수로 나타내면?', F(1,2), ['0','1',F(1,4)], '4개 중 2개 → 반반 = 1/2'],
  ]))},
];

/* ===== 6학년 1학기 ===== */
MATH['6-1'] = [
 {name:'분수의 나눗셈', gen: any(   // (자연수)÷(자연수), (분수)÷(자연수)
  lv => { const a = ri(1,8), b = ri(2,9); if(a % b === 0) return MATH['6-1'][0].gen(lv); return mc(`${a} ÷ ${b}의 몫을 분수로 나타내면?`, frac(a,b), [frac(b,a), F(1,a*b), frac(a,b+1)], `${a} ÷ ${b} = ${F(a,b)} ${frac(a,b)!==F(a,b)?`= ${frac(a,b)}`:''}`); },
  lv => { const b = ri(3,9), n = ri(2,4), a = n*ri(1, Math.floor((b-1)/n)) || n; if(a >= b*2) return MATH['6-1'][0].gen(lv);
    return mc(`${F(a,b)} ÷ ${n} = ?`, frac(a,b*n), [frac(a*n,b), F(a,b+n), frac(a,n)], `분자가 ${n}의 배수이면 분자를 ${n}(으)로 나누어요: ${F(a,b)} ÷ ${n} = ${frac(a,b*n)}`); },
  lv => { const b = ri(2,7), a = ri(1,b-1), n = ri(2,6); return mc(`${F(a,b)} ÷ ${n} = ?`, frac(a,b*n), [frac(a*n,b), frac(a,b+n), frac(n,a*b)], `${F(a,b)} ÷ ${n} = ${F(a,b)} × ${F(1,n)} = ${frac(a,b*n)}`); },
  lv => { const b = ri(2,5), w = ri(1,3), a = ri(1,b-1), n = ri(2,5); const top = w*b+a;
    return mc(`⟦${w} ${a}/${b}⟧ ÷ ${n} = ?`, frac(top,b*n), [frac(top*n,b), `⟦${w} ${a}/${b*n}⟧`, frac(top,b+n)], `가분수로 바꾼 뒤 ${F(1,n)}을 곱해요: ${F(top,b)} × ${F(1,n)} = ${frac(top,b*n)}`); })},
 {name:'각기둥과 각뿔', gen: lv => {
   const n = ri(3,8), nm = ['','','','삼','사','오','육','칠','팔'][n], kind = pk(['기둥','뿔']), part = pk(['면','모서리','꼭짓점']);
   const v = kind==='기둥' ? {면:n+2, 모서리:3*n, 꼭짓점:2*n}[part] : {면:n+1, 모서리:2*n, 꼭짓점:n+1}[part];
   const other = kind==='기둥' ? {면:n+1, 모서리:2*n, 꼭짓점:n+1}[part] : {면:n+2, 모서리:3*n, 꼭짓점:2*n}[part];
   const rule = kind==='기둥' ? `${nm}각기둥: 면 ${n}+2, 모서리 ${n}×3, 꼭짓점 ${n}×2` : `${nm}각뿔: 면 ${n}+1, 모서리 ${n}×2, 꼭짓점 ${n}+1`;
   if(Math.random() < 0.25) return pk([
     () => mc(`밑면이 ${nm}각형인 각기둥의 이름은?`, `${nm}각기둥`, [`${nm}각뿔`, `${['','','','삼','사','오','육','칠','팔','구'][n+1]}각기둥`, `${nm}각형`], '각기둥의 이름은 밑면의 모양에 따라 정해져요.'),
     () => mc('각뿔에서 밑면과 만나는 면(옆면)의 모양은?', '삼각형', ['직사각형','원','오각형'], '각뿔의 옆면은 모두 삼각형이에요.'),
     () => mc('각기둥에서 두 밑면의 관계는?', '서로 평행하고 합동이다', ['서로 수직이다','크기가 다르다','한 개뿐이다'], '각기둥의 두 밑면은 평행하고 합동이에요.'),
   ])();
   return num(`${nm}각${kind}의 ${part}${part==='면'?'은':'는'} 몇 개일까요?`, v, [other, v+1, v-1], rule, {unit:'개'}); }},
 {name:'소수의 나눗셈', gen: any(   // (소수)÷(자연수), (자연수)÷(자연수) 몫이 소수
  lv => { const n = ri(2,9), q = ri(11,99)/10; const a = Number((q*n).toFixed(1)); return num(`${dec(a)} ÷ ${n} = ?`, q, [q*10, q/10, Number((q+0.1).toFixed(1))], `${Math.round(a*10)} ÷ ${n} = ${Math.round(q*10)}, 소수 한 자리: ${dec(q)}`, {step:0.1}); },
  lv => { const n = ri(2,9), q = ri(101,999)/100; const a = Number((q*n).toFixed(2)); return num(`${dec(a)} ÷ ${n} = ?`, q, [Number((q*10).toFixed(1)), Number((q/10).toFixed(3)), Number((q+0.01).toFixed(2))], `몫의 소수점은 나누어지는 수의 소수점 위치에 맞춰 찍어요: ${dec(q)}`, {step:0.01}); },
  lv => { const [a,b] = pk([[3,4],[1,4],[3,8],[7,4],[9,5],[6,5],[1,8],[5,4],[7,5],[2,5]]); return num(`${a} ÷ ${b}의 몫을 소수로 나타내면?`, a/b, [b/a, a/b*10, Number((a/b+0.1).toFixed(3))], `${a} ÷ ${b} = ${F(a,b)} = ${dec(a/b)}`, {step:0.05}); },
  lv => { const n = ri(3,9), q = ri(11,99)/100; const a = Number((q*n).toFixed(2)); if(a >= 1) return MATH['6-1'][2].gen(lv);
    return num(`${dec(a)} ÷ ${n} = ?`, q, [Number((q*10).toFixed(1)), Number((q/10).toFixed(3)), Number((q+0.1).toFixed(2))], `몫이 1보다 작으면 일의 자리에 0을 써요: ${dec(q)}`, {step:0.01}); })},
 {name:'비와 비율', gen: any(
  lv => { const a = ri(2,9), b = ri(2,12); if(a===b) return MATH['6-1'][3].gen(lv); return mc(`${a} : ${b}에서 기준량은?`, String(b), [String(a), String(a+b), String(a*b)], `a : b 에서 기준량은 뒤의 수(b) ${b}`); },
  lv => { const [a,b] = pk([[1,2],[1,4],[3,4],[2,5],[3,5],[1,5],[7,10],[3,20],[9,20]]); return num(`비 ${a} : ${b}의 비율을 소수로 나타내면?`, a/b, [b/a, a/b*10, a/(a+b)], `비율 = 비교하는 양 ÷ 기준량 = ${a} ÷ ${b} = ${dec(a/b)}`, {step:0.05}); },
  lv => { const p = pk([5,10,12,15,20,25,30,40,45,60,75,80]); return mc(`비율 ${dec(p/100)}을(를) 백분율로 나타내면?`, `${p}%`, [`${p/10}%`, `${p*10}%`, `${dec(p/100)}%`], `비율 × 100 = ${p}%`); },
  lv => { const tot = pk([20,25,40,50]), hit = ri(2, tot/2); return mc(`${tot}번 던져 ${hit}번 넣었어요. 성공한 비율을 백분율로 나타내면?`, `${hit/tot*100}%`, [`${hit}%`, `${(tot-hit)/tot*100}%`, `${Math.round(tot/hit*10)}%`], `${hit} ÷ ${tot} × 100 = ${hit/tot*100}%`); },
  lv => { const tot = pk([200,400,500,800,1000]), p = pk([10,15,20,25,30]); return num(`${tot}원짜리 물건을 ${p}% 할인하면 얼마일까요?`, tot*(100-p)/100, [tot*p/100, tot-p, tot*(100+p)/100], `할인 금액 ${tot} × ${p/100} = ${tot*p/100}원, ${tot} − ${tot*p/100} = ${tot*(100-p)/100}원`, {unit:'원', step:10}); })},
 {name:'여러 가지 그래프', gen: any(
  lv => { const tot = pk([20,40,50,200,300]), p = pk([10,20,25,30,40,50]); return num(`전체 ${tot}명을 조사한 띠그래프에서 ${p}%를 차지하는 항목은 몇 명일까요?`, tot*p/100, [p, tot*p/10, tot-tot*p/100], `${tot} × ${p/100} = ${tot*p/100}명`, {unit:'명'}); },
  lv => { const L = pk([10,20,25]), p = pk([20,40,60,80]); if(L*p%100) return MATH['6-1'][4].gen(lv); return num(`길이가 ${L} cm인 띠그래프에서 ${p}%는 몇 cm일까요?`, L*p/100, [p/10, L*p/10, L-L*p/100], `${L} × ${p/100} = ${L*p/100} cm`, {unit:' cm', step:1}); },
  lv => { const ps = sh([10,15,20,25,30,35,40]).slice(0,3); const rest = 100 - ps.reduce((a,b)=>a+b,0); if(rest <= 0) return MATH['6-1'][4].gen(lv);
    return mc(`원그래프에서 세 항목이 ${ps.join('%, ')}%를 차지해요. 나머지 한 항목은 몇 %일까요?`, `${rest}%`, [`${rest+10}%`, `${100-rest}%`, `${rest-5}%`], `전체는 100%: 100 − ${ps.join(' − ')} = ${rest}%`); },
  bank([
   ['전체에 대한 각 부분의 비율을 한눈에 나타내기 좋은 그래프는?', '띠그래프·원그래프', ['꺾은선그래프','그림그래프','표'], '비율 그래프는 전체를 100%로 놓고 나타내요.'],
   ['띠그래프와 원그래프에서 모든 항목의 백분율의 합은?', '100%', ['50%','360%','10%'], '전체를 100%로 나타내요.'],
  ]))},
 {name:'직육면체의 부피와 겉넓이', gen: any(
  lv => { const a = ri(2,12), b = ri(2,10), c = ri(2,9); return num(`가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm인 직육면체의 부피는?`, a*b*c, [2*(a*b+b*c+c*a), a+b+c, a*b], `가로 × 세로 × 높이 = ${a*b*c} cm³`, {unit:' cm³'}); },
  lv => { const a = ri(2,10); return num(`한 모서리가 ${a} cm인 정육면체의 부피는?`, a**3, [a*a*6, a*12, a*a], `${a} × ${a} × ${a} = ${a**3} cm³`, {unit:' cm³'}); },
  lv => { const a = ri(2,10), b = ri(2,8), c = ri(2,7); return num(`가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm인 직육면체의 겉넓이는?`, 2*(a*b+b*c+c*a), [a*b*c, a*b+b*c+c*a, 4*(a+b+c)], `(${a}×${b} + ${b}×${c} + ${c}×${a}) × 2 = ${2*(a*b+b*c+c*a)} cm²`, {unit:' cm²'}); },
  lv => { const a = ri(2,10); return num(`한 모서리가 ${a} cm인 정육면체의 겉넓이는?`, 6*a*a, [a**3, 4*a*a, 12*a], `한 면 ${a*a} cm² × 6 = ${6*a*a} cm²`, {unit:' cm²'}); },
  bank([['1 m³는 몇 cm³일까요?', '1000000 cm³', ['1000 cm³','10000 cm³','100000 cm³'], '100 × 100 × 100 = 1000000 cm³']]))},
];

/* ===== 6학년 2학기 ===== */
MATH['6-2'] = [
 {name:'분수의 나눗셈', gen: any(   // (분수)÷(분수), (자연수)÷(분수)
  lv => { const d = ri(5,12), b = ri(1,d-1), a = b*ri(2,4); if(a >= d) return MATH['6-2'][0].gen(lv); return num(`${F(a,d)} ÷ ${F(b,d)} = ?`, a/b, [b/a===Math.floor(b/a)?b/a:a/b+1, a*b, a-b], `분모가 같으면 분자끼리 나눠요: ${a} ÷ ${b} = ${a/b}`); },
  lv => { const b = ri(2,9), a = ri(1,b-1), n = a*ri(2,5); return num(`${n} ÷ ${F(a,b)} = ?`, n/a*b, [n*a/b === Math.floor(n*a/b) ? n*a/b : n*a, n/a, n*b], `${n} ÷ ${F(a,b)} = ${n} × ${F(b,a)} = ${n/a*b}`); },
  lv => { const b = ri(2,7), d = ri(2,7), a = ri(1,b-1), c = ri(1,d-1); if(b===d) return MATH['6-2'][0].gen(lv);
    return mc(`${F(a,b)} ÷ ${F(c,d)} = ?`, frac(a*d,b*c), [frac(a*c,b*d), frac(b*c,a*d), frac(a*d+1,b*c)], `나누는 분수의 분모와 분자를 바꾸어 곱해요: ${F(a,b)} × ${F(d,c)} = ${frac(a*d,b*c)}`); },
  lv => { const b = ri(2,4), w = ri(1,3), a = ri(1,b-1), d = ri(2,5), c = ri(1,d-1); const top = w*b+a;
    return mc(`⟦${w} ${a}/${b}⟧ ÷ ${F(c,d)} = ?`, frac(top*d, b*c), [frac(top*c, b*d), frac(w*d, c) , frac(top*d+1, b*c)], `대분수를 가분수로 바꾸고 나누는 분수를 뒤집어 곱해요: ${F(top,b)} × ${F(d,c)} = ${frac(top*d,b*c)}`); })},
 {name:'소수의 나눗셈', gen: any(   // (소수)÷(소수), (자연수)÷(소수), 몫 반올림
  lv => { const b = ri(2,9)/10, q = ri(2,19); const a = Number((b*q).toFixed(1)); return num(`${dec(a)} ÷ ${dec(b)} = ?`, q, [q/10, q*10, q+1], `두 수에 10을 곱해도 몫은 같아요: ${Math.round(a*10)} ÷ ${Math.round(b*10)} = ${q}`); },
  lv => { const b = ri(11,49)/100, q = ri(2,12); const a = Number((b*q).toFixed(2)); return num(`${dec(a)} ÷ ${dec(b)} = ?`, q, [q/10, q*10, q+1], `두 수에 100을 곱하면 ${Math.round(a*100)} ÷ ${Math.round(b*100)} = ${q}`); },
  lv => { const b = pk([0.2,0.4,0.5,0.25,0.8,1.5,2.5]), n = pk([2,3,4,5,6,9,10,12,15]); const q = n/b; if(!Number.isInteger(Number(q.toFixed(6)))) return MATH['6-2'][1].gen(lv);
    return num(`${n} ÷ ${dec(b)} = ?`, Number(q.toFixed(6)), [Number((n*b).toFixed(2)), Number((q/10).toFixed(2)), q+1], `${dec(b)}을(를) 자연수로 만들도록 두 수에 같은 수를 곱해요. 몫 ${dec(q)}`); },
  lv => { const [a,b] = pk([[10,3],[7,3],[5,6],[11,7],[2,3],[13,6],[8,7]]); const v = Math.round(a/b*10)/10;
    return num(`${a} ÷ ${b}의 몫을 반올림하여 소수 첫째 자리까지 나타내면?`, v, [Math.floor(a/b*10)/10 === v ? Number((v+0.1).toFixed(1)) : Math.floor(a/b*10)/10, Number((v+0.2).toFixed(1)), Math.round(a/b)], `소수 둘째 자리에서 반올림해요: ${dec(Math.floor(a/b*100)/100)}… → ${dec(v)}`, {step:0.1}); })},
 {name:'공간과 입체', gen: any(
  lv => { const fl = [ri(3,8), ri(1,4), ri(0,2)].filter(Boolean); return num(`쌓기나무를 1층에 ${fl[0]}개${fl[1]?`, 2층에 ${fl[1]}개`:''}${fl[2]?`, 3층에 ${fl[2]}개`:''} 쌓았어요. 쌓기나무는 모두 몇 개일까요?`, fl.reduce((a,b)=>a+b,0), [fl[0], fl.reduce((a,b)=>a+b,0)+1, fl[0]*fl.length], '층별 개수를 모두 더해요.', {unit:'개'}); },
  lv => { const ns = [...Array(ri(3,5))].map(()=>ri(1,3)); return num(`위에서 본 모양의 각 칸에 쌓인 쌓기나무 수를 쓰면 ${ns.join(', ')}예요. 쌓기나무는 모두 몇 개일까요?`, ns.reduce((a,b)=>a+b,0), [ns.length, ns.reduce((a,b)=>a+b,0)+1, Math.max(...ns)*ns.length], '각 칸의 수를 모두 더해요.', {unit:'개'}); },
  bank([
   ['쌓기나무로 쌓은 모양의 개수를 정확히 알려면 위에서 본 모양과 함께 무엇을 알면 좋을까요?', '각 칸에 쌓인 개수', ['색깔','앞에서 본 모양만','쌓기나무 무게'], '위에서 본 모양에 각 칸의 수를 쓰면 정확히 알 수 있어요.'],
   ['정육면체 쌓기나무 4개로 만들 수 있는 서로 다른 모양(돌리거나 뒤집어 같은 것 제외)은 평면에 놓을 때 모두 몇 가지일까요?', '5가지', ['3가지','4가지','8가지'], '테트로미노처럼 평면에 놓으면 5가지 모양이 나와요.'],
   ['어떤 방향에서 보아도 모양이 같은 입체도형은?', '구', ['원기둥','원뿔','직육면체'], '구는 어느 방향에서 보아도 원 모양이에요.'],
  ]))},
 {name:'비례식과 비례배분', gen: any(
  lv => { const a = ri(1,6), b = ri(2,9), k = ri(2,6); return num(`비례식 ${a} : ${b} = □ : ${b*k} 에서 □는?`, a*k, [a+k, b*k-a, a*b], `외항의 곱 = 내항의 곱, 또는 후항이 ${k}배이므로 전항도 ${k}배: ${a*k}`); },
  lv => { const a = ri(2,6), b = ri(2,9), k = ri(2,5); return num(`□ : ${b*k} = ${a} : ${b} 에서 □는?`, a*k, [a+k, a*b*k, b], `외항의 곱 = 내항의 곱: □ × ${b} = ${b*k} × ${a}`); },
  lv => { const a = ri(1,5), b = ri(1,5), k = ri(2,12), n = (a+b)*k; if(gcd(a,b) !== 1) return MATH['6-2'][3].gen(lv);
    return mc(`${n}을(를) ${a} : ${b}로 비례배분하면?`, `${a*k}, ${b*k}`, [`${b*k}, ${a*k}`===`${a*k}, ${b*k}` ? `${a*k+1}, ${b*k-1}` : `${b*k}, ${a*k}`, `${n/2}, ${n/2}`, `${a*k+k}, ${b*k-k}`], `${n} × ${F(a,a+b)} = ${a*k}, ${n} × ${F(b,a+b)} = ${b*k}`); },
  lv => { const [x,y,ans] = pk([[0.6,0.8,'3 : 4'],[0.5,0.2,'5 : 2'],[1.2,0.4,'3 : 1'],[0.9,1.5,'3 : 5']]); return mc(`${x} : ${y}를 가장 간단한 자연수의 비로 나타내면?`, ans, ['6 : 8','4 : 3','2 : 5','1 : 3','5 : 3'].filter(s=>s!==ans), '10을 곱해 자연수로 만든 뒤 최대공약수로 나눠요.'); },
  lv => { const [a,b,c,d,ans] = pk([[1,2,1,3,'3 : 2'],[1,3,1,4,'4 : 3'],[2,3,1,2,'4 : 3'],[1,4,1,6,'3 : 2'],[3,4,1,2,'3 : 2']]);
    return mc(`${F(a,b)} : ${F(c,d)}를 가장 간단한 자연수의 비로 나타내면?`, ans, ['2 : 3','3 : 4','1 : 2','2 : 1'].filter(s=>s!==ans), '두 분모의 최소공배수를 곱해 자연수의 비로 만들어요.'); })},
 {name:'원의 둘레와 넓이', gen: any(
  lv => { const d = ri(2,20); return num(`지름이 ${d} cm인 원의 원주는? (원주율 3.14)`, Number((d*3.14).toFixed(2)), [Number((d*3.14/2).toFixed(2)), Number((d*d*3.14).toFixed(2)), Number((d*3).toFixed(2))], `원주 = 지름 × 원주율 = ${d} × 3.14 = ${dec(d*3.14)} cm`, {unit:' cm', step:0.1}); },
  lv => { const r = ri(2,10); return num(`반지름이 ${r} cm인 원의 넓이는? (원주율 3.14)`, Number((r*r*3.14).toFixed(2)), [Number((2*r*3.14).toFixed(2)), Number((r*3.14).toFixed(2)), Number((2*r*2*r*3.14).toFixed(2))], `원의 넓이 = 반지름 × 반지름 × 원주율 = ${r} × ${r} × 3.14 = ${dec(r*r*3.14)} cm²`, {unit:' cm²', step:1}); },
  lv => { const d = ri(2,15); return num(`원주가 ${dec(d*3.14)} cm인 원의 지름은? (원주율 3.14)`, d, [d/2===Math.floor(d/2)?d/2:d*2, d+1, d*2], `지름 = 원주 ÷ 원주율 = ${dec(d*3.14)} ÷ 3.14 = ${d} cm`, {unit:' cm'}); },
  lv => { const r = ri(2,10); return num(`반지름이 ${r} cm인 원의 넓이는? (원주율 3)`, r*r*3, [2*r*3, r*3, r*r], `${r} × ${r} × 3 = ${r*r*3} cm²`, {unit:' cm²'}); },
  bank([['원의 지름에 대한 원주의 비율을 무엇이라고 할까요?', '원주율', ['백분율','비례식','반지름'], '원주율 = 원주 ÷ 지름 ≈ 3.14'],
        ['원의 크기가 달라져도 변하지 않는 것은?', '원주율', ['원주','넓이','지름'], '원주율은 약 3.14로 항상 같아요.']]))},
 {name:'원기둥, 원뿔, 구', gen: any(
  bank([
   ['원기둥의 밑면은 몇 개일까요?', '2개', ['1개','3개','없다'], '원기둥은 서로 평행하고 합동인 두 밑면이 있어요.'],
   ['원뿔의 밑면은 몇 개일까요?', '1개', ['2개','3개','없다'], '원뿔은 밑면이 1개, 꼭짓점이 1개예요.'],
   ['원기둥의 전개도에서 옆면의 모양은?', '직사각형', ['원','삼각형','부채꼴만'], '원기둥의 옆면을 펼치면 직사각형이에요.'],
   ['원뿔에서 꼭짓점과 밑면인 원 위의 한 점을 이은 선분은?', '모선', ['높이','반지름','지름'], '그 선분을 모선이라고 해요.'],
   ['원뿔의 꼭짓점에서 밑면에 수직인 선분의 길이는?', '높이', ['모선','지름','반지름'], '꼭짓점에서 밑면에 수직으로 내린 선분의 길이가 높이예요.'],
   ['구의 가장 안쪽에 있는 점은?', '구의 중심', ['꼭짓점','모선','밑면'], '구의 중심에서 구의 겉면까지의 선분이 반지름이에요.'],
   ['원기둥과 각기둥의 공통점은?', '밑면이 2개이고 서로 평행하다', ['꼭짓점이 있다','옆면이 곡면이다','밑면이 다각형이다'], '둘 다 두 밑면이 평행하고 합동이에요.'],
   ['반원을 지름을 기준으로 한 바퀴 돌리면 생기는 입체도형은?', '구', ['원기둥','원뿔','각뿔'], '반원을 돌리면 구가 돼요.'],
   ['직사각형을 한 변을 기준으로 한 바퀴 돌리면 생기는 입체도형은?', '원기둥', ['원뿔','구','각기둥'], '직사각형을 돌리면 원기둥이 돼요.'],
   ['직각삼각형을 직각을 낀 한 변을 기준으로 한 바퀴 돌리면?', '원뿔', ['원기둥','구','삼각뿔'], '직각삼각형을 돌리면 원뿔이 돼요.'],
  ]),
  lv => { const r = ri(2,8); return num(`밑면의 반지름이 ${r} cm인 원기둥의 전개도에서 옆면의 가로 길이는? (원주율 3.14)`, Number((2*r*3.14).toFixed(2)), [Number((r*3.14).toFixed(2)), Number((r*r*3.14).toFixed(2)), 2*r], `옆면의 가로 = 밑면의 둘레 = ${2*r} × 3.14 = ${dec(2*r*3.14)} cm`, {unit:' cm', step:0.1}); },
  lv => { const r = ri(2,9); return num(`반지름이 ${r} cm인 구의 지름은?`, 2*r, [r, r*3, r*4], `지름 = 반지름 × 2 = ${2*r} cm`, {unit:' cm'}); })},
];

/* =========================================================
   영어 단어 — 학년·학기별 주제 단원 (2022 개정 초등 권장 어휘 중심)
   ========================================================= */
const ENG = {
 '3-1': [
  {name:'인사와 소개', w:[['hello','안녕'],['name','이름'],['friend','친구'],['meet','만나다'],['nice','좋은, 반가운'],['teacher','선생님'],['student','학생'],['goodbye','잘 가'],['thank','감사하다'],['sorry','미안한']]},
  {name:'숫자 1~10', w:[['one','하나'],['two','둘'],['three','셋'],['four','넷'],['five','다섯'],['six','여섯'],['seven','일곱'],['eight','여덟'],['nine','아홉'],['ten','열']]},
  {name:'색깔', w:[['red','빨간색'],['blue','파란색'],['yellow','노란색'],['green','초록색'],['black','검은색'],['white','흰색'],['pink','분홍색'],['purple','보라색'],['brown','갈색'],['orange','주황색']]},
  {name:'동물', w:[['cat','고양이'],['dog','개'],['bird','새'],['fish','물고기'],['lion','사자'],['tiger','호랑이'],['rabbit','토끼'],['bear','곰'],['monkey','원숭이'],['elephant','코끼리']]},
  {name:'가족', w:[['family','가족'],['mother','어머니'],['father','아버지'],['sister','언니·누나·여동생'],['brother','형·오빠·남동생'],['baby','아기'],['grandmother','할머니'],['grandfather','할아버지'],['love','사랑하다'],['home','집']]},
 ],
 '3-2': [
  {name:'학용품', w:[['pencil','연필'],['eraser','지우개'],['book','책'],['bag','가방'],['ruler','자'],['desk','책상'],['chair','의자'],['pen','펜'],['notebook','공책'],['crayon','크레파스']]},
  {name:'몸', w:[['head','머리'],['eye','눈'],['ear','귀'],['nose','코'],['mouth','입'],['hand','손'],['foot','발'],['arm','팔'],['leg','다리'],['hair','머리카락']]},
  {name:'음식', w:[['apple','사과'],['banana','바나나'],['milk','우유'],['water','물'],['bread','빵'],['egg','달걀'],['rice','밥, 쌀'],['juice','주스'],['pizza','피자'],['cake','케이크']]},
  {name:'날씨', w:[['sunny','맑은'],['rainy','비 오는'],['cloudy','흐린'],['snowy','눈 오는'],['windy','바람 부는'],['hot','더운'],['cold','추운'],['warm','따뜻한'],['weather','날씨'],['umbrella','우산']]},
  {name:'기분', w:[['happy','행복한'],['sad','슬픈'],['angry','화난'],['tired','피곤한'],['hungry','배고픈'],['sleepy','졸린'],['great','아주 좋은'],['fine','괜찮은'],['scared','무서워하는'],['excited','신이 난']]},
 ],
 '4-1': [
  {name:'숫자 11~100', w:[['eleven','11'],['twelve','12'],['thirteen','13'],['fifteen','15'],['twenty','20'],['thirty','30'],['forty','40'],['fifty','50'],['hundred','100'],['number','수, 숫자']]},
  {name:'시간과 요일', w:[['time','시간'],['clock','시계'],['Monday','월요일'],['Tuesday','화요일'],['Wednesday','수요일'],['Thursday','목요일'],['Friday','금요일'],['Saturday','토요일'],['Sunday','일요일'],['today','오늘']]},
  {name:'옷', w:[['shirt','셔츠'],['pants','바지'],['skirt','치마'],['shoes','신발'],['hat','모자'],['cap','야구 모자'],['socks','양말'],['jacket','재킷'],['dress','원피스'],['gloves','장갑']]},
  {name:'동작', w:[['run','달리다'],['jump','뛰다'],['swim','수영하다'],['dance','춤추다'],['sing','노래하다'],['walk','걷다'],['sit','앉다'],['stand','서다'],['open','열다'],['close','닫다']]},
  {name:'장소', w:[['school','학교'],['park','공원'],['library','도서관'],['hospital','병원'],['store','가게'],['zoo','동물원'],['museum','박물관'],['bank','은행'],['restaurant','식당'],['playground','놀이터']]},
 ],
 '4-2': [
  {name:'계절과 달', w:[['spring','봄'],['summer','여름'],['fall','가을'],['winter','겨울'],['January','1월'],['March','3월'],['May','5월'],['August','8월'],['October','10월'],['December','12월']]},
  {name:'운동과 취미', w:[['soccer','축구'],['baseball','야구'],['basketball','농구'],['tennis','테니스'],['badminton','배드민턴'],['piano','피아노'],['guitar','기타'],['game','게임, 경기'],['hobby','취미'],['camping','캠핑']]},
  {name:'집', w:[['house','집'],['room','방'],['kitchen','부엌'],['bathroom','욕실'],['bed','침대'],['door','문'],['window','창문'],['table','탁자'],['sofa','소파'],['garden','정원']]},
  {name:'탈것', w:[['bus','버스'],['car','자동차'],['bike','자전거'],['train','기차'],['subway','지하철'],['taxi','택시'],['airplane','비행기'],['ship','배'],['truck','트럭'],['boat','보트']]},
  {name:'모양과 크기', w:[['big','큰'],['small','작은'],['long','긴'],['short','짧은'],['tall','키가 큰'],['circle','원'],['square','정사각형'],['triangle','삼각형'],['heavy','무거운'],['light','가벼운']]},
 ],
 '5-1': [
  {name:'교과목', w:[['Korean','국어'],['math','수학'],['English','영어'],['science','과학'],['music','음악'],['art','미술'],['subject','과목'],['class','수업, 반'],['homework','숙제'],['test','시험']]},
  {name:'위치', w:[['in','~ 안에'],['on','~ 위에'],['under','~ 아래에'],['next to','~ 옆에'],['behind','~ 뒤에'],['front','앞'],['between','~ 사이에'],['near','~ 가까이에'],['left','왼쪽'],['right','오른쪽']]},
  {name:'하루 일과', w:[['wake up','일어나다'],['breakfast','아침 식사'],['lunch','점심 식사'],['dinner','저녁 식사'],['wash','씻다'],['brush','닦다'],['study','공부하다'],['go to bed','자러 가다'],['early','일찍'],['late','늦은']]},
  {name:'건강', w:[['sick','아픈'],['cold','감기'],['fever','열'],['headache','두통'],['toothache','치통'],['medicine','약'],['rest','쉬다'],['doctor','의사'],['healthy','건강한'],['exercise','운동하다']]},
  {name:'물건 사기', w:[['buy','사다'],['sell','팔다'],['price','가격'],['money','돈'],['cheap','값이 싼'],['expensive','비싼'],['want','원하다'],['need','필요하다'],['shop','상점'],['gift','선물']]},
 ],
 '5-2': [
  {name:'지난 일', w:[['yesterday','어제'],['went','갔다'],['ate','먹었다'],['saw','보았다'],['played','놀았다'],['visited','방문했다'],['made','만들었다'],['had','가졌다, 먹었다'],['weekend','주말'],['vacation','방학, 휴가']]},
  {name:'길 찾기', w:[['street','거리'],['corner','모퉁이'],['block','블록, 구역'],['turn','돌다'],['straight','똑바로'],['cross','건너다'],['map','지도'],['station','역'],['bridge','다리'],['building','건물']]},
  {name:'계획과 미래', w:[['will','~할 것이다'],['plan','계획'],['tomorrow','내일'],['next','다음의'],['future','미래'],['dream','꿈'],['travel','여행하다'],['learn','배우다'],['visit','방문하다'],['try','노력하다, 해 보다']]},
  {name:'비교', w:[['bigger','더 큰'],['smaller','더 작은'],['taller','키가 더 큰'],['faster','더 빠른'],['slower','더 느린'],['older','나이가 더 많은'],['younger','더 어린'],['stronger','더 강한'],['than','~보다'],['best','가장 좋은']]},
  {name:'자연', w:[['mountain','산'],['river','강'],['sea','바다'],['lake','호수'],['forest','숲'],['flower','꽃'],['tree','나무'],['sky','하늘'],['star','별'],['moon','달']]},
 ],
 '6-1': [
  {name:'직업', w:[['cook','요리사'],['farmer','농부'],['pilot','조종사'],['police officer','경찰관'],['firefighter','소방관'],['scientist','과학자'],['writer','작가'],['singer','가수'],['nurse','간호사'],['designer','디자이너']]},
  {name:'성격', w:[['kind','친절한'],['brave','용감한'],['honest','정직한'],['funny','재미있는'],['shy','수줍은'],['smart','똑똑한'],['careful','조심스러운'],['lazy','게으른'],['friendly','다정한'],['polite','예의 바른']]},
  {name:'자주 하는 일', w:[['always','항상'],['usually','보통'],['often','자주'],['sometimes','가끔'],['never','결코 ~않다'],['once','한 번'],['twice','두 번'],['every','모든, ~마다'],['week','주'],['month','달, 월']]},
  {name:'안전과 규칙', w:[['safe','안전한'],['danger','위험'],['rule','규칙'],['careful','조심하는'],['must','~해야 한다'],['should','~하는 게 좋다'],['helmet','헬멧'],['wear','입다, 쓰다'],['quiet','조용한'],['line','줄']]},
  {name:'감정과 이유', w:[['worried','걱정하는'],['nervous','긴장한'],['proud','자랑스러운'],['surprised','놀란'],['bored','지루한'],['upset','속상한'],['because','~ 때문에'],['why','왜'],['feel','느끼다'],['reason','이유']]},
 ],
 '6-2': [
  {name:'환경', w:[['earth','지구'],['save','아끼다, 구하다'],['recycle','재활용하다'],['trash','쓰레기'],['energy','에너지'],['plastic','플라스틱'],['air','공기'],['pollution','오염'],['plant','심다, 식물'],['protect','보호하다']]},
  {name:'여행', w:[['trip','여행'],['country','나라'],['city','도시'],['ticket','표'],['passport','여권'],['hotel','호텔'],['airport','공항'],['beach','해변'],['culture','문화'],['famous','유명한']]},
  {name:'세계 여러 나라', w:[['Korea','한국'],['China','중국'],['Japan','일본'],['America','미국'],['England','영국'],['France','프랑스'],['Canada','캐나다'],['Australia','호주'],['world','세계'],['language','언어']]},
  {name:'부탁과 제안', w:[['please','부디, 제발'],['help','돕다'],['borrow','빌리다'],['lend','빌려주다'],['share','나누다'],['together','함께'],["let's",'~하자'],['idea','생각, 아이디어'],['sure','물론'],['wait','기다리다']]},
  {name:'꿈과 미래', w:[['become','~이 되다'],['want to','~하고 싶다'],['invent','발명하다'],['robot','로봇'],['space','우주'],['explore','탐험하다'],['create','창조하다'],['change','바꾸다'],['important','중요한'],['hope','희망하다']]},
 ],
};

/* =========================================================
   한자 — 한국어문회 배정한자 (급수별 새로 배우는 한자) [한자, 훈, 음]
   ========================================================= */
const H = s => s.trim().split(/\s+/).map(t => { const [c, hun, eum] = t.split('|'); return [c, hun.replace(/_/g,' '), eum]; });
const HANJA = {
 '8급': [
  {name:'수 (숫자)', c:H('一|한|일 二|두|이 三|석|삼 四|넉|사 五|다섯|오 六|여섯|륙 七|일곱|칠 八|여덟|팔 九|아홉|구 十|열|십 萬|일만|만')},
  {name:'자연·방향', c:H('日|날|일 月|달|월 火|불|화 水|물|수 木|나무|목 金|쇠|금 土|흙|토 山|메|산 東|동녘|동 西|서녘|서 南|남녘|남 北|북녘|북')},
  {name:'사람·가족', c:H('人|사람|인 父|아비|부 母|어미|모 兄|형|형 弟|아우|제 女|계집|녀 王|임금|왕 民|백성|민 先|먼저|선 生|날|생 寸|마디|촌 外|바깥|외')},
  {name:'학교·나라', c:H('學|배울|학 校|학교|교 敎|가르칠|교 室|집|실 門|문|문 國|나라|국 韓|한국|한 軍|군사|군 中|가운데|중 大|큰|대 小|작을|소 長|긴|장 年|해|년 白|흰|백 靑|푸를|청')},
 ],
 '7급': [
  {name:'자연', c:H('天|하늘|천 地|땅|지 川|내|천 江|강|강 海|바다|해 林|수풀|림 花|꽃|화 草|풀|초 春|봄|춘 夏|여름|하 秋|가을|추 冬|겨울|동 夕|저녁|석 午|낮|오 時|때|시 空|빌|공')},
  {name:'사람·몸', c:H('子|아들|자 男|사내|남 夫|지아비|부 老|늙을|로 少|적을|소 手|손|수 足|발|족 口|입|구 面|낯|면 心|마음|심 力|힘|력 祖|할아비|조 孝|효도|효 姓|성|성 名|이름|명 命|목숨|명')},
  {name:'생활', c:H('家|집|가 食|밥|식 住|살|주 車|수레|거 道|길|도 歌|노래|가 話|말씀|화 語|말씀|어 文|글월|문 字|글자|자 紙|종이|지 記|기록할|기 答|대답|답 問|물을|문 算|셈|산 數|셈|수 電|번개|전 氣|기운|기')},
  {name:'마을·나라', c:H('村|마을|촌 里|마을|리 邑|고을|읍 洞|골|동 市|저자|시 場|마당|장 農|농사|농 工|장인|공 漢|한수|한 旗|기|기 主|임금|주 世|인간|세 事|일|사 物|물건|물 所|바|소 方|모|방')},
  {name:'위치·움직임', c:H('上|윗|상 下|아래|하 左|왼|좌 右|오를|우 前|앞|전 後|뒤|후 內|안|내 出|날|출 入|들|입 來|올|래 登|오를|등 動|움직일|동 立|설|립 休|쉴|휴 活|살|활 直|곧을|직 正|바를|정')},
  {name:'수·상태', c:H('百|일백|백 千|일천|천 每|매양|매 同|한가지|동 全|온전|전 安|편안|안 平|평평할|평 便|편할|편 有|있을|유 不|아닐|불 色|빛|색 植|심을|식 育|기를|육 然|그럴|연 重|무거울|중 自|스스로|자')},
 ],
 '6급': [
  {name:'학교·공부', c:H('讀|읽을|독 書|글|서 習|익힐|습 訓|가르칠|훈 科|과목|과 級|등급|급 班|나눌|반 題|제목|제 章|글|장 式|법|식 術|재주|술 理|다스릴|리 圖|그림|도 畫|그림|화 音|소리|음 樂|즐길|락 英|꽃부리|영 才|재주|재')},
  {name:'생각·마음', c:H('感|느낄|감 愛|사랑|애 意|뜻|의 信|믿을|신 親|친할|친 幸|다행|행 苦|쓸|고 勇|날랠|용 永|길|영 急|급할|급 美|아름다울|미 和|화할|화 神|귀신|신 禮|예도|례 失|잃을|실 勝|이길|승 戰|싸움|전')},
  {name:'몸·생명', c:H('身|몸|신 體|몸|체 頭|머리|두 目|눈|목 病|병|병 醫|의원|의 藥|약|약 死|죽을|사 孫|손자|손 族|겨레|족 童|아이|동 者|놈|자 李|오얏|리 朴|성|박 衣|옷|의 服|옷|복 飮|마실|음')},
  {name:'자연·때', c:H('石|돌|석 雪|눈|설 風|바람|풍 洋|큰바다|양 陽|볕|양 光|빛|광 溫|따뜻할|온 野|들|야 根|뿌리|근 樹|나무|수 果|실과|과 米|쌀|미 綠|푸를|록 黃|누를|황 朝|아침|조 晝|낮|주 夜|밤|야 今|이제|금 昨|어제|작')},
  {name:'움직임·일', c:H('開|열|개 發|필|발 放|놓을|방 運|옮길|운 通|통할|통 行|다닐|행 速|빠를|속 作|지을|작 使|하여금|사 用|쓸|용 注|부을|주 待|기다릴|대 集|모을|집 合|합할|합 分|나눌|분 計|셀|계 業|업|업 功|공|공')},
  {name:'곳·모양', c:H('京|서울|경 界|지경|계 區|구분할|구 郡|고을|군 堂|집|당 園|동산|원 庭|뜰|정 路|길|로 窓|창|창 席|자리|석 社|모일|사 形|모양|형 角|뿔|각 線|줄|선 球|공|구 表|겉|표 部|떼|부 本|근본|본 番|차례|번')},
  {name:'정도·관계', c:H('高|높을|고 短|짧을|단 遠|멀|원 近|가까울|근 強|강할|강 弱|약할|약 多|많을|다 新|새|신 古|예|고 共|한가지|공 公|공평할|공 對|대할|대 反|돌이킬|반 半|반|반 第|차례|제 定|정할|정 度|법도|도 等|무리|등 特|특별할|특 別|다를|별 各|각각|각')},
 ],
 '5급': [
  {name:'사람·마음', c:H('客|손|객 己|몸|기 德|큰|덕 良|어질|량 旅|나그네|려 士|선비|사 仕|섬길|사 仙|신선|선 性|성품|성 臣|신하|신 兒|아이|아 惡|악할|악 友|벗|우 偉|클|위 情|뜻|정 念|생각|념 敬|공경|경 福|복|복 善|착할|선 思|생각|사 願|원할|원 患|근심|환 罪|허물|죄 吉|길할|길 凶|흉할|흉 雄|수컷|웅')},
  {name:'배움·말·법', c:H('課|공부할|과 練|익힐|련 識|알|식 說|말씀|설 史|사기|사 典|법|전 筆|붓|필 知|알|지 談|말씀|담 考|생각할|고 寫|베낄|사 序|차례|서 示|보일|시 規|법|규 則|법칙|칙 法|법|법 格|격식|격 調|고를|조 唱|부를|창 告|고할|고 見|볼|견 觀|볼|관 査|조사할|사')},
  {name:'일·돈·장사', c:H('價|값|가 商|장사|상 店|가게|점 財|재물|재 品|물건|품 買|살|매 賣|팔|매 費|쓸|비 貯|쌓을|저 給|줄|급 料|헤아릴|료 量|헤아릴|량 億|억|억 倍|곱|배 加|더할|가 比|견줄|비 任|맡길|임 勞|일할|로 奉|받들|봉 要|요긴할|요 責|꾸짖을|책 參|참여할|참 件|물건|건 案|책상|안 賞|상줄|상')},
  {name:'자연·몸', c:H('雨|비|우 雲|구름|운 陸|뭍|륙 流|흐를|류 鮮|고울|선 島|섬|도 河|물|하 湖|호수|호 氷|얼음|빙 熱|더울|열 冷|찰|랭 寒|찰|한 炭|숯|탄 葉|잎|엽 魚|고기|어 牛|소|우 馬|말|마 漁|고기잡을|어 鼻|코|비 耳|귀|이 首|머리|수 浴|목욕할|욕 洗|씻을|세 景|볕|경 赤|붉을|적 黑|검을|흑')},
  {name:'나라·마을', c:H('局|판|국 團|둥글|단 兵|병사|병 州|고을|주 宅|집|택 院|집|원 屋|집|옥 都|도읍|도 壇|단|단 橋|다리|교 船|배|선 汽|물끓는김|기 鐵|쇠|철 板|널|판 卓|높을|탁 領|거느릴|령 令|하여금|령 建|세울|건 救|구원할|구 災|재앙|재 亡|망할|망 敗|패할|패 爭|다툴|쟁 競|다툴|경 産|낳을|산')},
  {name:'때·변화', c:H('歲|해|세 週|주일|주 歷|지날|력 過|지날|과 到|이를|도 着|붙을|착 變|변할|변 化|될|화 傳|전할|전 展|펼|전 改|고칠|개 去|갈|거 再|두|재 初|처음|초 末|끝|말 終|마칠|종 最|가장|최 停|머무를|정 止|그칠|지 落|떨어질|락 擧|들|거 打|칠|타 操|잡을|조 卒|마칠|졸 曜|빛날|요 期|기약할|기')},
  {name:'상태·모양', c:H('舊|예|구 廣|넓을|광 具|갖출|구 基|터|기 能|능할|능 當|마땅|당 獨|홀로|독 朗|밝을|랑 類|무리|류 望|바랄|망 實|열매|실 約|맺을|약 養|기를|양 元|으뜸|원 以|써|이 材|재목|재 的|과녁|적 切|끊을|절 節|마디|절 種|씨|종 質|바탕|질 充|채울|충 必|반드시|필 害|해할|해 效|본받을|효')},
  {name:'행동·관계', c:H('結|맺을|결 決|결단할|결 關|관계할|관 相|서로|상 束|묶을|속 宿|잘|숙 順|순할|순 固|굳을|고 曲|굽을|곡 輕|가벼울|경 健|굳셀|건 貴|귀할|귀 許|허락할|허 完|완전할|완 無|없을|무 技|재주|기 位|자리|위 因|인할|인 他|다를|타 致|이를|치 祝|빌|축 選|가릴|선 可|옳을|가')},
 ],
};

/* =========================================================
   단원 목록 · 문제 만들기 (게임에서 호출)
   ========================================================= */
const GRADES = ['3-1','3-2','4-1','4-2','5-1','5-2','6-1','6-2'];
const HANJA_LEVELS = ['8급','7급','6급','5급'];
function unitsOf(subject, key){
  if(subject === 'math') return (MATH[key]||[]).map(u => u.name);
  if(subject === 'english') return (ENG[key]||[]).map(u => u.name);
  if(subject === 'hanja') return (HANJA[key]||[]).map(u => u.name);
  return [];
}
const recentQ = [];
function fresh(key){ if(recentQ.includes(key)) return false; recentQ.push(key); if(recentQ.length > 14) recentQ.shift(); return true; }

function engQ(units){
  const all = units.flatMap(u => u.w.map(w => ({w, unit:u.name})));
  let it, t = 0; do{ it = pk(all); t++; } while(!fresh('en:'+it.w[0]) && t < 12);
  const [word, mean] = it.w; const pool = all.filter(x => x.w[0] !== word && x.w[1] !== mean);
  const others = sh(pool).slice(0,3);
  if(Math.random() < 0.6) return {...mc(`'${word}'의 뜻은?`, mean, others.map(x=>x.w[1]), `${word} = ${mean}`), unit: it.unit};
  return {...mc(`'${mean}'을(를) 영어로 하면?`, word, others.map(x=>x.w[0]), `${mean} = ${word}`), unit: it.unit};
}
function hanjaQ(units, levelKey){
  const all = units.flatMap(u => u.c.map(c => ({c, unit:u.name})));
  let it, t = 0; do{ it = pk(all); t++; } while(!fresh('hj:'+it.c[0]) && t < 12);
  const [ch, hun, eum] = it.c, label = `${hun} ${eum}`;
  const pool = all.filter(x => x.c[0] !== ch && `${x.c[1]} ${x.c[2]}` !== label);
  const others = sh(pool).slice(0,3);
  const r = Math.random();
  if(r < 0.45) return {...mc(`한자 '${ch}'의 훈과 음은?`, label, others.map(x=>`${x.c[1]} ${x.c[2]}`), `${ch} = ${label} (${levelKey})`), unit: it.unit};
  if(r < 0.8) return {...mc(`'${label}'에 해당하는 한자는?`, ch, others.map(x=>x.c[0]), `${label} = ${ch}`), unit: it.unit};
  const sameEum = pool.filter(x => x.c[2] !== eum);
  return {...mc(`한자 '${ch}'의 음(소리)은?`, eum, [...new Set(sh(sameEum).map(x=>x.c[2]))].slice(0,3), `${ch}: 훈(뜻) ${hun}, 음(소리) ${eum}`), unit: it.unit};
}

// study = {subject:'math'|'english'|'hanja', key:'3-1'|'8급', units:[이름…] (빈 배열 = 전체 통합)}
function makeStudyQuestion(study, lv=1){
  const {subject, key} = study;
  if(subject === 'hanja'){
    const list = HANJA[key] || HANJA['8급'];
    const sel = study.units && study.units.length ? list.filter(u => study.units.includes(u.name)) : list;
    return {subject, ...hanjaQ(sel.length ? sel : list, key)};
  }
  if(subject === 'english'){
    const list = ENG[key] || ENG['3-1'];
    const sel = study.units && study.units.length ? list.filter(u => study.units.includes(u.name)) : list;
    return {subject, ...engQ(sel.length ? sel : list)};
  }
  const list = MATH[key] || MATH['3-1'];
  const sel = study.units && study.units.length ? list.filter(u => study.units.includes(u.name)) : list;
  const u = pk(sel.length ? sel : list);
  for(let t = 0; t < 8; t++){
    let q; try{ q = u.gen(lv); }catch(e){ q = null; }
    if(q && q.choices.length >= 2 && q.answer >= 0 && new Set(q.choices).size === q.choices.length && (t > 5 || fresh('m:'+q.q))) return {subject, unit:u.name, ...q};
  }
  return {subject, unit:u.name, ...u.gen(lv)};
}

window.CURR = {MATH, ENG, HANJA, GRADES, HANJA_LEVELS, unitsOf, makeStudyQuestion, readKor};
})();
