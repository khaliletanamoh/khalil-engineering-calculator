const $=s=>document.querySelector(s);
const S={ex:'',deg:true,second:false,hist:[],set:{theme:'dark',prec:10},scr:'calc',cat:'All',hf:'all',tool:'matrix'};
try{Object.assign(S.hist,JSON.parse(localStorage.getItem('khalil.hist')||'[]'));Object.assign(S.set,JSON.parse(localStorage.getItem('khalil.set')||'{}'));S.deg=S.set.deg!==false}catch(e){}
const save=()=>{try{localStorage.setItem('khalil.hist',JSON.stringify(S.hist));S.set.deg=S.deg;localStorage.setItem('khalil.set',JSON.stringify(S.set))}catch(e){}};

/* ===== Calculation engine (safe recursive-descent parser, no eval) ===== */
function evalExpr(src,deg=true,vars={}){
 let s=src.replace(/×/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/\s+/g,'');
 let o=(s.match(/\(/g)||[]).length,c=(s.match(/\)/g)||[]).length;if(c>o)throw Error('Mismatched parentheses');s+=')'.repeat(o-c);
 const T=s.match(/\d*\.?\d+(?:e[+-]?\d+)?|[a-z]+|[-+*/^()!%,]|./gi)||[];let i=0;
 if(!T.length)throw Error('Empty');
 const toR=x=>deg?x*Math.PI/180:x,fromR=x=>deg?x*180/Math.PI:x;
 const F={sin:x=>Math.sin(toR(x)),cos:x=>Math.cos(toR(x)),tan:x=>{if(Math.abs(Math.cos(toR(x)))<1e-12)throw Error('tan undefined');return Math.tan(toR(x))},asin:x=>{if(Math.abs(x)>1)throw Error('Domain error');return fromR(Math.asin(x))},acos:x=>{if(Math.abs(x)>1)throw Error('Domain error');return fromR(Math.acos(x))},atan:x=>fromR(Math.atan(x)),log:x=>{if(x<=0)throw Error('Domain error');return Math.log10(x)},ln:x=>{if(x<=0)throw Error('Domain error');return Math.log(x)},sqrt:x=>{if(x<0)throw Error('Domain error');return Math.sqrt(x)},abs:Math.abs,exp:Math.exp,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,cbrt:Math.cbrt};
 const K={pi:Math.PI,e:Math.E,...vars};
 const pk=()=>T[i],nx=()=>T[i++];
 const isStart=t=>t&&(/^[\d.]/.test(t)||/^[a-z]/i.test(t)||t==='(');
 function expr(){let v=term();while(pk()==='+'||pk()==='-'){v=nx()==='+'?v+term():v-term()}return v}
 function term(){let v=unary();for(;;){const t=pk();if(t==='*'){nx();v*=unary()}else if(t==='/'){nx();const d=unary();if(d===0)throw Error('Division by zero');v/=d}else if(isStart(t)){v*=unary()}else break}return v}
 function unary(){if(pk()==='-'){nx();return -unary()}if(pk()==='+'){nx();return unary()}return power()}
 function power(){let b=post();if(pk()==='^'){nx();return Math.pow(b,unary())}return b}
 function post(){let v=prim();for(;;){if(pk()==='!'){nx();v=fact(v)}else if(pk()==='%'){nx();v/=100}else break}return v}
 function fact(n){if(n<0||!Number.isInteger(n))throw Error('Factorial needs integer ≥ 0');if(n>170)throw Error('Overflow');let r=1;for(let k=2;k<=n;k++)r*=k;return r}
 function prim(){const t=nx();if(t===undefined)throw Error('Incomplete expression');
  if(/^[\d.]/.test(t)){const n=parseFloat(t);if(isNaN(n))throw Error('Invalid number');return n}
  if(/^[a-z]+$/i.test(t)){const k=t.toLowerCase();if(F[k]){if(pk()!=='(')throw Error('Missing ( after '+k);nx();const a=expr();if(nx()!==')')throw Error('Missing )');return F[k](a)}if(k in K)return K[k];throw Error('Unknown: '+t)}
  if(t==='('){const v=expr();if(nx()!==')')throw Error('Missing )');return v}
  throw Error('Unexpected '+t)}
 const v=expr();if(i<T.length)throw Error('Unexpected '+T[i]);if(!isFinite(v))throw Error('Result is not finite');return v}
function fmt(n){if(Math.abs(n)<1e-12)return'0';const a=Math.abs(n);if(a>=1e15||a<1e-7)return n.toExponential(S.set.prec-2).replace(/\.?0+e/,'e');return String(parseFloat(n.toPrecision(S.set.prec)))}

/* ===== Calculator UI ===== */
const KEYS=[['2nd','s','2nd'],['deg','s','deg'],['rad','s','rad'],['π','s','π'],
['sin','s','F:sin'],['cos','s','F:cos'],['tan','s','F:tan'],['log','s','F:log'],['ln','s','F:ln'],['(','s','('],[')','s',')'],['%','s','%'],
['C','s','C'],['⌫','s','DEL'],['√','s','√('],['xʸ','s','^'],
['7','','7'],['8','','8'],['9','','9'],['÷','op','÷'],['4','','4'],['5','','5'],['6','','6'],['×','op','×'],['1','','1'],['2','','2'],['3','','3'],['−','op','−'],['0','','0'],['.','','.'],['=','eq','='],['+','op','+']];
const INV={sin:'asin',cos:'acos',tan:'atan',log:'10^',ln:'e^'};
function buildKeys(){$('#keys').innerHTML=KEYS.map((k,i)=>{let l=k[0];if(S.second&&INV[l])l=({sin:'sin⁻¹',cos:'cos⁻¹',tan:'tan⁻¹',log:'10ˣ',ln:'eˣ'})[l];const on=(k[2]==='2nd'&&S.second)||(k[2]==='deg'&&S.deg)||(k[2]==='rad'&&!S.deg);return`<button class="k ${k[1]} ${on?'on':''}" data-i="${i}" aria-label="${l}">${l}</button>`}).join('')}
$('#keys').onclick=e=>{const b=e.target.closest('button');if(b)press(KEYS[b.dataset.i])};
function press(k){const a=k[2];
 if(a==='2nd'){S.second=!S.second;buildKeys();return}
 if(a==='deg'||a==='rad'){S.deg=a==='deg';save();buildKeys();upd();return}
 if(a==='C'){S.ex='';return upd()}
 if(a==='DEL'){S.ex=S.ex.replace(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|10\^\(|e\^\(|√\(|.)$/,'');return upd()}
 if(a==='='){return equals()}
 if(a.startsWith('F:')){const f=a.slice(2);S.ex+=S.second?(f==='log'?'10^(':f==='ln'?'e^(':'a'+f+'('):f+'(';if(S.second){S.second=false;buildKeys()}return upd()}
 add(a)}
function add(t){S.ex+=t;upd()}
function calc(){try{return{v:evalExpr(S.ex.replace(/e\^\(/g,'exp(').replace(/10\^\(/g,'10^('),S.deg)}}catch(e){return{err:e.message}}}
function upd(){$('#ex').textContent=S.ex;$('#mode').textContent=S.deg?'DEG':'RAD';const r=$('#res');if(!S.ex){r.className='';r.textContent='0';return}const c=calc();if(c.err){r.className='er';r.textContent=/Incomplete|Unexpected|Empty/.test(c.err)?'…':c.err}else{r.className='';r.textContent=fmt(c.v)}}
function equals(){if(!S.ex)return;const c=calc();if(c.err){$('#res').className='er';$('#res').textContent=c.err;return}const r=fmt(c.v);pushHist(S.ex,r,'calc');S.ex=r.includes('e')?r:r;$('#res').textContent=r;$('#ex').textContent=S.ex}
function copyRes(){const t=$('#res').textContent;try{navigator.clipboard.writeText(t).then(()=>toast('Copied '+t),()=>toast('Copy blocked'))}catch(e){toast('Copy blocked')}}
function toast(m){const d=document.createElement('div');d.textContent=m;d.style.cssText='position:absolute;left:50%;bottom:80px;transform:translateX(-50%);background:var(--gold);color:#061426;padding:8px 16px;border-radius:20px;z-index:20;font-size:13px';$('#app').appendChild(d);setTimeout(()=>d.remove(),1400)}
document.addEventListener('keydown',e=>{if(S.scr!=='calc'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!$('#splash').classList.contains('off')||e.ctrlKey||e.metaKey)return;const k=e.key;
 if(/^[0-9.+\-()^!%]$/.test(k)){add(k==='-'?'−':k);e.preventDefault()}else if(k==='*'){add('×')}else if(k==='/'){e.preventDefault();add('÷')}else if(k==='Enter'||k==='='){e.preventDefault();equals()}else if(k==='Backspace')press(['','','DEL']);else if(k==='Escape'||k==='Delete')press(['','','C']);else if(k==='p')add('π')});

/* ===== History ===== */
function pushHist(e,r,type){S.hist.unshift({e,r,type,t:Date.now()});S.hist=S.hist.slice(0,200);save()}
const tm=t=>{const d=new Date(t),n=new Date();return(d.toDateString()===n.toDateString()?'Today':d.toLocaleDateString())+', '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false})};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function renderHist(){$('#hf').innerHTML=[['all','All'],['calc','Calculations'],['conv','Conversions']].map(f=>`<button class="chip ${S.hf===f[0]?'on':''}" onclick="S.hf='${f[0]}';renderHist()">${f[1]}</button>`).join('');
 const L=S.hist.map((h,i)=>({h,i})).filter(x=>S.hf==='all'||x.h.type===S.hf);
 $('#hl').innerHTML=L.length?L.map(({h,i})=>`<div class="card h" onclick="reuse(${i})"><div><div>${esc(h.e)}</div><div class="sub">${tm(h.t)}</div></div><div><span class="gold">= ${esc(h.r)}</span><button class="x" aria-label="Delete entry" onclick="event.stopPropagation();delH(${i})">✕</button></div></div>`).join(''):'<p class="sub" style="text-align:center;padding:30px">No history yet.</p>'}
function reuse(i){const h=S.hist[i];S.ex=h.type==='calc'?h.e:h.r;go('calc')}
function delH(i){S.hist.splice(i,1);save();renderHist()}
function sheet(h){$('#sheetc').innerHTML=h;$('#sheet').classList.add('on')}function closeSheet(){$('#sheet').classList.remove('on')}
function askClear(){if(!S.hist.length)return toast('History is empty');sheet(`<h3>Clear all history?</h3><p class="sub">This cannot be undone.</p><div class="row"><button class="btn" style="background:var(--card);color:var(--tx)" onclick="closeSheet()">Cancel</button><button class="btn" style="background:var(--err);color:#fff" onclick="S.hist=[];save();closeSheet();renderHist()">Clear</button></div>`)}

/* ===== Functions explorer ===== */
const FN=[['Basic','√','#2563EB','Square Root','√x','Principal square root of x (x ≥ 0).','sqrt(x)'],['Basic','^','#7C3AED','Power','xʸ','Raises x to the power y.','x^y'],['Basic','!','#EF4444','Factorial','x!','Product of integers 1…x.','x!'],['Basic','%','#F59E0B','Percentage','%','Divides by 100.','x%'],['Basic','|x|','#0891B2','Absolute Value','|x|','Distance from zero.','abs(x)'],
['Trigonometry','△','#2563EB','Sine','sin(x)','Sine of angle x (uses DEG/RAD mode).','sin(x)'],['Trigonometry','△','#2563EB','Cosine','cos(x)','Cosine of angle x.','cos(x)'],['Trigonometry','△','#2563EB','Tangent','tan(x)','Tangent of angle x.','tan(x)'],['Trigonometry','△','#7C3AED','Arc Sine','sin⁻¹(x)','Inverse sine, −1 ≤ x ≤ 1.','asin(x)'],
['Logarithm','log','#22C55E','Logarithm','log(x)','Base-10 logarithm, x > 0.','log(x)'],['Logarithm','ln','#0D9488','Natural Log','ln(x)','Base-e logarithm, x > 0.','ln(x)'],
['Advanced','eˣ','#F59E0B','Exponential','eˣ','e raised to x.','exp(x)'],['Advanced','∛','#7C3AED','Cube Root','∛x','Real cube root of x.','cbrt(x)'],['Advanced','sh','#2563EB','Hyperbolic Sine','sinh(x)','Hyperbolic sine.','sinh(x)'],
['Constants','π','#7C3AED','Pi & e','π, e','π ≈ 3.14159, e ≈ 2.71828.','π'],
['Algebra','x²','#EF4444','Square','x²','x multiplied by itself.','x^2'],['Algebra','x³','#F59E0B','Cube','x³','x × x × x.','x^3'],
['Calculus','d/dx','#0891B2','Derivative','f′(x)','Open Engineering Tools → Calculus.','@calculus'],['Statistics','μ','#22C55E','Mean & Std Dev','μ, σ','Open Engineering Tools → Statistics.','@stats'],['Engineering','⇄','#2563EB','Unit Converter','units','Open Engineering Tools → Units.','@units'],['Engineering','▦','#7C3AED','Matrix','A·B','Open Engineering Tools → Matrix.','@matrix']];
const CATS=['All','Basic','Trigonometry','Logarithm','Advanced','Algebra','Calculus','Statistics','Engineering'];
function renderFn(){$('#cats').innerHTML=CATS.map(c=>`<button class="chip ${S.cat===c?'on':''}" onclick="S.cat='${c}';renderFn()">${c}</button>`).join('');
 const q=$('#q').value.toLowerCase();const L=FN.map((f,i)=>({f,i})).filter(x=>(S.cat==='All'||x.f[0]===S.cat||(S.cat==='Advanced'&&x.f[0]==='Constants'))&&(x.f[3]+x.f[4]+x.f[5]).toLowerCase().includes(q));
 $('#fgrid').innerHTML=L.length?L.map(({f,i})=>`<button class="card fc" onclick="openFn(${i})"><i style="background:${f[2]}">${f[1]}</i><div>${f[3]}</div><small>${f[4]}</small></button>`).join(''):'<p class="sub">No matching functions.</p>'}
$('#q').oninput=renderFn;
function openFn(i){const f=FN[i];if(f[6][0]==='@'){closeSheet();S.tool=f[6].slice(1);return go('more')}
 sheet(`<h3>${f[3]} <span class="gold">${f[4]}</span></h3><p class="sub">${f[5]}</p><div class="row"><div>x<input id="fx" type="number" value="4" step="any"></div><div>y<input id="fy" type="number" value="2" step="any"></div></div><div class="out" id="fo"></div><br><button class="btn" id="fins">Insert into calculator</button>`);
 const sub=()=>f[6].replace(/x/g,'('+$('#fx').value+')').replace(/y/g,'('+$('#fy').value+')');
 const run=()=>{try{$('#fo').className='out';$('#fo').textContent=sub()+' = '+fmt(evalExpr(sub(),S.deg))}catch(e){$('#fo').className='out er';$('#fo').textContent=e.message}};
 $('#fx').oninput=$('#fy').oninput=run;run();$('#fins').onclick=()=>{S.ex+=f[6]==='π'?'π':sub();closeSheet();go('calc')}}

/* ===== Engineering tools ===== */
const num=s=>{const n=Number(String(s).trim());if(s===''||isNaN(n))throw Error('Invalid number: "'+s+'"');return n};
const list=s=>{const a=s.split(/[\s,;]+/).filter(Boolean).map(num);if(!a.length)throw Error('Enter at least one number');return a};
const mat=s=>{const R=s.trim().split('\n').map(l=>list(l));if(R.some(r=>r.length!==R[0].length))throw Error('Rows must have equal length');return R};
const ms=M=>M.map(r=>r.map(v=>fmt(v)).join('  ')).join('\n');
function det(M){const n=M.length;if(M.some(r=>r.length!==n))throw Error('Matrix must be square');const A=M.map(r=>[...r]);let d=1;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;if(Math.abs(A[p][c])<1e-12)return 0;if(p!==c){[A[p],A[c]]=[A[c],A[p]];d=-d}d*=A[c][c];for(let r=c+1;r<n;r++){const f=A[r][c]/A[c][c];for(let k=c;k<n;k++)A[r][k]-=f*A[c][k]}}return d}
function inv(M){const n=M.length;if(M.some(r=>r.length!==n))throw Error('Matrix must be square');const A=M.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>+(i===j))]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;if(Math.abs(A[p][c])<1e-12)throw Error('Matrix is singular (no inverse)');[A[p],A[c]]=[A[c],A[p]];const d=A[c][c];A[c]=A[c].map(v=>v/d);for(let r=0;r<n;r++)if(r!==c){const f=A[r][c];A[r]=A[r].map((v,k)=>v-f*A[c][k])}}return A.map(r=>r.slice(n))}
const UN={Length:{m:1,km:1000,cm:.01,mm:.001,mi:1609.344,ft:.3048,in:.0254},Area:{'m²':1,'km²':1e6,ha:1e4,'ft²':.09290304,acre:4046.8564224},Volume:{L:1,mL:.001,'m³':1000,gal:3.785411784,'ft³':28.316846592},Mass:{kg:1,g:.001,lb:.45359237,oz:.028349523125,t:1000},Temperature:{'°C':0,'°F':0,K:0},Time:{s:1,min:60,h:3600,day:86400},Speed:{'m/s':1,'km/h':1/3.6,mph:.44704,kn:.514444},Pressure:{Pa:1,kPa:1000,bar:1e5,atm:101325,psi:6894.757},Energy:{J:1,kJ:1000,cal:4.184,kWh:3.6e6,eV:1.602176634e-19},Power:{W:1,kW:1000,hp:745.69987}};
const cx=(a,b)=>`${fmt(a)} ${b<0?'−':'+'} ${fmt(Math.abs(b))}i`;
const polar=(a,b)=>`r = ${fmt(Math.hypot(a,b))}, θ = ${fmt(Math.atan2(b,a)*180/Math.PI)}°`;
const TOOLS={
matrix:{n:'Matrix',f:[['A','a','1 2\n3 4'],['B','a','5 6\n7 8']],ops:['A + B','A − B','A × B','det(A)','inverse(A)','transpose(A)'],run(o,v){const A=mat(v[0]);if(/det|inv|trans/.test(o)){if(o[0]==='d')return'det(A) = '+fmt(det(A));if(o[0]==='i')return ms(inv(A));return ms(A[0].map((_,j)=>A.map(r=>r[j])))}const B=mat(v[1]);if(o[2]==='×'){if(A[0].length!==B.length)throw Error('Columns of A must equal rows of B');return ms(A.map(r=>B[0].map((_,j)=>r.reduce((s,x,k)=>s+x*B[k][j],0))))}if(A.length!==B.length||A[0].length!==B[0].length)throw Error('Matrices must have the same size');const sg=o[2]==='+'?1:-1;return ms(A.map((r,i)=>r.map((x,j)=>x+sg*B[i][j])))}},
complex:{n:'Complex',f:[['a (real of z₁)','i','3'],['b (imag of z₁)','i','4'],['c (real of z₂)','i','1'],['d (imag of z₂)','i','−2']],ops:['z₁ + z₂','z₁ − z₂','z₁ × z₂','z₁ ÷ z₂','Polar form of z₁'],run(o,v){const[a,b,c,d]=v.map(s=>num(s.replace('−','-')));if(o[0]==='P')return polar(a,b);if(o[3]==='+')return cx(a+c,b+d);if(o[3]==='−')return cx(a-c,b-d);if(o[3]==='×')return cx(a*c-b*d,a*d+b*c);const m=c*c+d*d;if(!m)throw Error('Division by zero');return cx((a*c+b*d)/m,(b*c-a*d)/m)+'\nPolar: '+polar((a*c+b*d)/m,(b*c-a*d)/m)}},
vector:{n:'Vector',f:[['A (x y z)','i','1 2 3'],['B (x y z)','i','4 5 6']],ops:['A + B','A · B (dot)','A × B (cross)','|A| magnitude'],run(o,v){const A=list(v[0]);if(o[0]==='|')return'|A| = '+fmt(Math.hypot(...A));const B=list(v[1]);if(A.length!==B.length)throw Error('Vectors must have equal length');if(o[2]==='+')return'['+A.map((x,i)=>fmt(x+B[i])).join(', ')+']';if(o[2]==='·')return'A·B = '+fmt(A.reduce((s,x,i)=>s+x*B[i],0));if(A.length!==3)throw Error('Cross product needs 3D vectors');return'['+[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]].map(fmt).join(', ')+']'}},
stats:{n:'Statistics',f:[['X values','i','2 4 4 4 5 5 7 9'],['Y values (regression only)','i','1 3 3 5 6 6 9 10']],ops:['Descriptive (X)','Linear regression (X,Y)'],run(o,v){const X=list(v[0]),n=X.length,mean=a=>a.reduce((s,x)=>s+x,0)/a.length;if(o[0]==='D'){const m=mean(X),ss=X.reduce((s,x)=>s+(x-m)**2,0),S2=[...X].sort((a,b)=>a-b),med=n%2?S2[(n-1)/2]:(S2[n/2-1]+S2[n/2])/2,cnt={};X.forEach(x=>cnt[x]=(cnt[x]||0)+1);const mx=Math.max(...Object.values(cnt)),mode=Object.keys(cnt).filter(k=>cnt[k]===mx);return`n = ${n}\nMean = ${fmt(m)}\nMedian = ${fmt(med)}\nMode = ${mx===1?'none':mode.join(', ')}\nVariance (pop) = ${fmt(ss/n)}\nStd dev (pop) = ${fmt(Math.sqrt(ss/n))}`+(n>1?`\nVariance (sample) = ${fmt(ss/(n-1))}\nStd dev (sample) = ${fmt(Math.sqrt(ss/(n-1)))}`:'')}const Y=list(v[1]);if(Y.length!==n||n<2)throw Error('Need X and Y with the same count (≥ 2)');const mx=mean(X),my=mean(Y);let sxy=0,sxx=0,syy=0;X.forEach((x,i)=>{sxy+=(x-mx)*(Y[i]-my);sxx+=(x-mx)**2;syy+=(Y[i]-my)**2});if(!sxx)throw Error('All X values are equal');const b=sxy/sxx,a=my-b*mx,r=sxy/Math.sqrt(sxx*syy);return`y = ${fmt(b)}x ${a<0?'−':'+'} ${fmt(Math.abs(a))}\nr = ${fmt(r)}\nR² = ${fmt(r*r)}`}},
calculus:{n:'Calculus',f:[['f(x)','i','x^2*sin(x)'],['Point x₀ / limit point','i','1'],['Upper bound b (integral, from x₀)','i','3']],ops:['Derivative at x₀','Integral from x₀ to b','Limit as x → x₀'],run(o,v){const f=x=>evalExpr(v[0].replace(/\bx\b/g,'x'),false,{x}),x0=num(v[1]);if(!v[0].trim())throw Error('Enter f(x)');if(o[0]==='D'){const h=1e-5;return"f′(x₀) ≈ "+fmt((f(x0+h)-f(x0-h))/(2*h))}if(o[0]==='I'){const b=num(v[2]);let n=2000,h=(b-x0)/n,s=f(x0)+f(b);for(let i=1;i<n;i++)s+=f(x0+i*h)*(i%2?4:2);return'∫ ≈ '+fmt(s*h/3)}let L,R;try{L=f(x0-1e-7);R=f(x0+1e-7)}catch(e){throw Error('f is undefined near x₀')}if(Math.abs(L-R)>1e-4*Math.max(1,Math.abs(L)))return`Left ≈ ${fmt(L)}, right ≈ ${fmt(R)} → limit does not exist`;return'lim ≈ '+fmt((L+R)/2)}},
units:{n:'Units',f:[['Value','i','1'],['From','u',''],['To','u','']],ops:Object.keys(UN),run(o,v){const val=num(v[0]),U=UN[o];if(!(v[1] in U)||!(v[2] in U))throw Error('Choose valid units');let r;if(o==='Temperature'){const c=v[1]==='°C'?val:v[1]==='°F'?(val-32)*5/9:val-273.15;r=v[2]==='°C'?c:v[2]==='°F'?c*9/5+32:c+273.15}else r=val*U[v[1]]/U[v[2]];const t=`${fmt(val)} ${v[1]} = ${fmt(r)} ${v[2]}`;pushHist(t.split(' = ')[0],t.split(' = ')[1],'conv');return t}}};
function renderMore(){const t=S.tool,T=TOOLS[t];
 $('#mt').innerHTML=Object.keys(TOOLS).concat(['settings','about']).map(k=>`<button class="chip ${t===k?'on':''}" onclick="S.tool='${k}';renderMore()">${TOOLS[k]?TOOLS[k].n:k==='settings'?'Settings':'About / Help'}</button>`).join('');
 if(t==='settings')return $('#mb').innerHTML=`<div class="card">Theme<select id="th"><option value="dark">Dark</option><option value="light">Light</option></select>Decimal precision (significant digits)<select id="pr">${[6,8,10,12,14].map(p=>`<option>${p}</option>`).join('')}</select>Angle mode<select id="am"><option value="d">Degrees</option><option value="r">Radians</option></select></div>`,
  $('#th').value=S.set.theme,$('#pr').value=S.set.prec,$('#am').value=S.deg?'d':'r',$('#th').onchange=e=>{S.set.theme=e.target.value;theme();save()},$('#pr').onchange=e=>{S.set.prec=+e.target.value;save();upd()},$('#am').onchange=e=>{S.deg=e.target.value==='d';save();buildKeys();upd()};
 if(t==='about')return $('#mb').innerHTML=`<div class="card"><h3 class="gold">Khalil Engineering Calculator</h3><p>Scientific Calculator for a Smarter Tomorrow.</p><p class="sub">Developer: Khalil Etana</p><h4>Help</h4><p class="sub">Type or use the keyboard: digits, + − * / ^ ( ) ! %, Enter = equals, Backspace = delete, Esc = clear. Tap the result to copy. Implicit multiplication (2π, 3(4+1)) is supported. Settings and history are saved in this browser.</p></div>`;
 $('#mb').innerHTML=`<div class="card">${T.f.map((f,i)=>f[1]==='u'?`<label>${f[0]}<select data-f="${i}" class="u"></select></label>`:`<label>${f[0]}${f[1]==='a'?`<textarea data-f="${i}">${f[2]}</textarea>`:`<input data-f="${i}" value="${f[2]}">`}</label>`).join('')}<label>Operation<select id="op">${T.ops.map(o=>`<option>${o}</option>`).join('')}</select></label><button class="btn" id="go">Calculate</button><div class="out" id="to">Result appears here</div></div>`;
 const fillU=()=>{const ks=Object.keys(UN[$('#op').value]);document.querySelectorAll('.u').forEach((s,j)=>s.innerHTML=ks.map(k=>`<option>${k}</option>`).join('')+'',s.selectedIndex=Math.min(j,ks.length-1))};
 if(t==='units'){fillU();$('#op').onchange=fillU}
 $('#go').onclick=()=>{const v=[...document.querySelectorAll('[data-f]')].map(e=>e.value);const o=$('#to');try{o.className='out';o.textContent=T.run($('#op').value,v)}catch(e){o.className='out er';o.textContent='⚠ '+e.message}}}

/* ===== Navigation ===== */
const NAV=[['calc','⌂','Home'],['fn','▦','Functions'],['hist','🕘','History'],['more','⋯','More']];
function go(s,tool){S.scr=s;if(tool)S.tool=tool;document.querySelectorAll('.screen').forEach(e=>e.classList.toggle('on',e.id==='s-'+s));
 $('#nav').innerHTML=NAV.map(n=>`<button class="${n[0]===s?'on':''}" onclick="go('${n[0]}')"><b>${n[1]}</b>${n[2]}</button>`).join('');
 if(s==='fn')renderFn();if(s==='hist')renderHist();if(s==='more')renderMore();if(s==='calc')upd();$('main').scrollTop=0}
function theme(){document.documentElement.dataset.theme=S.set.theme}
function startApp(){$('#splash').classList.add('off');try{localStorage.setItem('khalil.seen','1')}catch(e){}}
try{if(localStorage.getItem('khalil.seen'))$('#splash').classList.add('off')}catch(e){}
theme();buildKeys();go('calc');
