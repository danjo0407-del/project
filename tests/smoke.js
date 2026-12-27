// node smoke.js <출력 폴더/functions> [wss 주소] : 진짜 Redis로 로그인·중계를 확인하고 시험 계정을 지움
const F=process.argv[2],REMOTE=process.argv[3],http=require('http');const api=require(F+'/api.func/index.js'),server=require(F+'/ws.func/index.js');const {WebSocket}=require(F+'/ws.func/vendor/ws');
const call=(op,d)=>new Promise(ok=>{const res={setHeader(){},end(t){ok({s:this.statusCode,...JSON.parse(t)})}};api({method:'POST',headers:{'x-forwarded-for':'smoke'+Date.now()},body:{op,...d}},res)});
const must=(n,v)=>{console.log(v?'ok':'FAIL',n);if(!v)throw new Error(n)};
const redis=async(c)=>{const r=await fetch(process.env.KV_REST_API_URL.replace(/\/$/,'')+'/multi-exec',{method:'POST',headers:{Authorization:'Bearer '+process.env.KV_REST_API_TOKEN},body:JSON.stringify(c)});return (await r.json()).map(x=>x.result)};
(async()=>{const T=Date.now().toString(36).slice(-5),N=['zq'+T+'a','zq'+T+'b'],save={games:1,trophies:0,coins:5};const P=[];let bad=null;
try{for(const n of N){const r=await call('register',{name:n,save});must('register '+r.s,r.uid);P.push(r)}
const [a,b]=P;await call('add',{uid:a.uid,key:a.key,code:b.uid});await call('accept',{uid:b.uid,key:b.key,code:a.uid});
must('setpw',(await call('setpw',{uid:a.uid,key:a.key,password:'시험용1234'})).ok);must('lookup',(await call('lookup',{name:N[0]})).login===true);
must('wrong pw',(await call('login',{name:N[0],password:'nope'})).error==='wrong_password');const l=await call('login',{name:N[0],password:'시험용1234'});must('login',l.uid===a.uid&&l.key===a.key);
let url=REMOTE;if(!url){await new Promise(r=>server.listen(0,r));url='ws://127.0.0.1:'+server.address().port+'/ws'}
const id='SMQKETESTAAA';const conn=(me,peer)=>new Promise((ok,no)=>{const w=new WebSocket(url);const q=[];w.q=q;w.on('error',no);w.on('unexpected-response',(_,r)=>no(new Error('http '+r.statusCode)));w.on('close',c=>q.push('close'+c));w.on('message',m=>{m=m.toString();if(m[0]==='p')w.send('q'+m.slice(1));q.push(m)});w.on('open',()=>{w.send(JSON.stringify({uid:me.uid,key:me.key,id,peer:peer.uid}));ok(w)})});
const wait=async(f,ms)=>{const t=Date.now();while(!f()){if(Date.now()-t>ms)return false;await new Promise(r=>setTimeout(r,5))}return true};
let A,B,paired=false,tries=0;while(!paired&&tries<6){tries++;[A,B]=await Promise.all([conn(a,b),conn(b,a)]);paired=await wait(()=>[A,B].every(w=>w.q.some(m=>m.includes('pair'))),5000);if(!paired){console.log('try',tries,A.q,B.q);A.close();B.close()}}
must('paired, tries '+tries,paired);const t=[];for(let i=0;i<30;i++){const s=performance.now();A.send('p'+i);must2(await wait(()=>A.q.includes('q'+i),5000));t.push(performance.now()-s)}function must2(v){if(!v)throw new Error('echo lost')}
t.sort((x,y)=>x-y);console.log('ok relay round trip ms (two hops) median',t[15].toFixed(0),'max',t[29].toFixed(0));
const X=await conn({uid:a.uid,key:'wrong'},b);must('stranger refused',await wait(()=>X.q.some(m=>m==='close4000'),8000));A.close();B.close();
}catch(e){bad=e;console.log('FAIL',e.message)}
const ids=P.map(p=>p.uid),keys=[...ids.flatMap(u=>[...'usfr'].map(t=>'csa:'+t+':'+u).concat(['add','inv','find','setpw'].map(l=>'csa:l:'+l+':'+u))),...N.flatMap(n=>['csa:n:'+n,'csa:w:'+n])];
if(keys.length)await redis([['DEL',...keys]]);const [left]=await redis([['EXISTS',...keys]]);console.log('cleanup left',left);
process.exit(bad||left?1:0)})();
