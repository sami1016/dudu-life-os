import worker from '../cloudflare/worker.mjs';
import {DatabaseSync} from 'node:sqlite';
import {timingSafeEqual} from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
crypto.subtle.timingSafeEqual=timingSafeEqual;
const db=new DatabaseSync(':memory:');
const env={PRESENT_TOKEN:'private-fixture'.repeat(3),GEMINI_API_KEY:'fixture',AI_LIMIT:{limit:async()=>({success:true})},
  PRESENT_DB:{prepare(sql){
    const st=db.prepare(sql);let args=[];
    return {bind(...a){args=a.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);return this},
      first(){return st.get(...args)},run(){return {meta:st.run(...args)}}}
  }}};
const request=(path,auth,body,origin='https://sami1016.github.io')=>worker.fetch(new Request('https://example.org/'+path,{method:'POST',headers:{Authorization:auth,Origin:origin,'Content-Length':Buffer.byteLength(body),'Content-Type':'application/json'},body}),env);
const credentials=await (await request('session','Bearer '+env.PRESENT_TOKEN,'{}')).json();
const auth='Bearer '+credentials.token;
assert.equal((await request('sync','Bearer bad','{}')).status,401);
assert.equal((await request('sync',auth,'{}','https://example.org')).status,403);
assert.equal((await request('sync',auth,'{"rev":0,"slot":"bad"}')).status,400);
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].replace('schedule31(250);','globalThis.test={sync31,readLocal,localDate,enabled,checkpoint,stop31};');
const el=()=>({value:'',hidden:true,setAttribute(){},style:{setProperty(){}},children:[],append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},addEventListener(){},classList:{toggle(){}}});
function device(){
 const store=new Map([['present.ai.session.v1',JSON.stringify(credentials)]]),els={},get=k=>els[k]??=el();
 const app={navigator:{},document:{getElementById:get,createElement:el,addEventListener(){},querySelectorAll:()=>[]},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},window:{addEventListener(){}},location:{search:''},AbortController,TextEncoder,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,alert(){},
 fetch:async(url,opt)=>{assert.equal(url.split('/').at(-1),'sync');if(app.offline)throw Error('offline');return request('sync',opt.headers.Authorization,opt.body)}};
 vm.runInNewContext(src,app);
 const t=app.test;store.set(t.enabled,'1');
 const edit=(k,v)=>{get(k).value=String(v);get('save').onclick()};
 return {app,store,get,edit,...t,day:()=>t.readLocal().records[t.localDate()]}
}
const a=device(),b=device();
a.edit('piano',30);b.edit('read',20);a.get('memo').value='古典音乐';a.get('saveMem').onclick();
a.get('weekly').value='周三';a.get('saveweekly').onclick();
a.get('skillWorld').value='piano';a.get('skillText').value='乐谱';a.get('addSkill').onclick();
await a.sync31();assert.match(a.get('syncState').textContent,/已同步/);
assert.equal(JSON.parse(a.store.get(a.checkpoint)).records[a.localDate()].piano,30);
await b.sync31();await a.sync31();
assert.equal(b.day().piano,30);assert.equal(a.day().read,20);assert.equal(b.get('memo').value,'古典音乐');
assert.equal(b.get('weekly').value,'周三');assert.equal(b.readLocal().skills.length,1);
assert(!Buffer.from(db.prepare('select payload from snapshots').get().payload).toString().includes('古典音乐'));
b.app.offline=true;b.edit('read',60);await b.sync31();assert.match(b.get('syncState').textContent,/暂未同步/);
a.edit('read',40);await a.sync31();b.app.offline=false;await b.sync31();
assert.equal(b.day().read,60);assert.equal(b.get('conflicts').children.length,3);
b.get('conflicts').children[2].onclick();await b.sync31();assert.equal(b.day().read,40);
a.get('note').value='尚未保存';b.edit('exercise',15);await b.sync31();await a.sync31();
assert.equal(a.get('note').value,'尚未保存');assert.equal(a.day().exercise,15);
a.get('memo').value='';a.get('saveMem').onclick();await a.sync31();await b.sync31();assert.equal(b.get('memo').value,'');
const payload=JSON.stringify({rev:0,slot:'test',data:{v:1,records:{},skills:[],facts:[]}});
const responses=await Promise.all([request('sync',auth,payload),request('sync',auth,payload)]);
assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
assert.equal(db.prepare('select count(*) n from snapshots').get().n,2);
a.stop31();b.edit('read',70);await b.sync31();await a.sync31();assert.equal(a.day().read,40);
console.log('PASS: auth, encryption, isolated slots, CAS, two devices, offline, weekly, skills, conflicts, draft, memory, pause and checkpoint');
{
 const {app,get,store}=device();
 app.Date=class extends Date{constructor(...args){super(...(args.length?args:[2026,11,15,17,0]))}};
 get('date').value='2026-12-15';get('date').onchange();
 assert.match(get('eveningAsk').textContent,/几点/);
 get('note').value='私密日记';get('weekly').value='周二：练琴\n周三：英语';
 get('end').value='18:30';get('energy').value='充足';app.plan();
 assert.match(get('plan').textContent,/19:30.*慢练/);
 get('piano').value='15';app.plan();assert.doesNotMatch(get('plan').textContent,/慢练/);
 get('sleep').value='5';app.plan();assert.match(get('plan').textContent,/睡得少/);
 get('end').value='22:30';app.plan();assert.match(get('plan').textContent,/22:30.*休息/);
 get('wish').value='论文';let payload;
 app.fetch=async(url,opt)=>{payload=JSON.parse(opt.body);return Response.json({reply:'今晚早点睡',activities:{read:60},memory:'测试'})};
 const run=get('makeEvening').onclick;
 await run();
 assert.match(payload.context,/论文/);assert.doesNotMatch(payload.context,/私密日记|英语口语|周三/);
 assert.equal(get('plan').textContent,'今晚早点睡');assert.equal(get('read').value,'');
 assert.equal(store.has('dudu.records.v1'),false);
 get('energy').value='普通';app.plan();assert.doesNotMatch(get('plan').textContent,/早点睡/);
 const pending=run();get('wish').value='变化';await pending;assert.match(get('eveningAsk').textContent,/有变化/);
 app.fetch=async()=>new Response('',{status:429});await run();assert.match(get('eveningAsk').textContent,/受限/);
 get('date').value='2026-12-14';app.plan();assert.equal(get('eveningActions').hidden,true);
 console.log('PASS evening planner: timing, sleep, weekly, deduplication, privacy, cache, stale results, quota, other dates')
}
