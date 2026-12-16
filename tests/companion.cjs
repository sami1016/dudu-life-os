const fs=require('fs'),assert=require('assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];
const el=()=>({style:{},get value(){return this.v??''},set value(x){this.v=String(x)},children:[],append(...x){this.children.push(...x);this.lastChild=x.at(-1)},replaceChildren(){this.children=[]},addEventListener(){},classList:{toggle(){}}});
const els={},get=k=>els[k]??=el(),store={};
let body,spoken,listener;
Object.assign(global,{document:{getElementById:get,createElement:el,querySelectorAll:()=>[],addEventListener(){}},window:global,location:{search:''},addEventListener(){},confirm:t=>!t.startsWith('阅读'),localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},SpeechRecognition:class{start(){listener=this}abort(){}},SpeechSynthesisUtterance:class{constructor(t){this.text=t}},speechSynthesis:{cancel(){},speak(u){spoken=u}},fetch:async(url,opt)=>{body=JSON.parse(opt.body);return Response.json({model:'mock',reply:'想练哪一段？',activities:{piano:30,read:20},memory:'我喜欢钢琴'})}});
store['present.ai.session.v1']=JSON.stringify({token:'v1.'+(Date.now()+86400000)+'.'+'a'.repeat(32)+'.'+'b'.repeat(64),expires:Date.now()+86400000});
const app=new Function(src.replace('function daily(', 'global.testApi={record,background};function daily(')+';return {localDate,tab,...global.testApi,renderAdventure}')();
const d=app.localDate(),send=async t=>{get('compInput').value=t;await get('compSend').onclick()};
(async()=>{
 get('note').value='保留';get('read').value='10';get('save').onclick();
 await send('我喜欢钢琴。今天练琴30分钟，有一段总弹不顺。阅读20分钟。你觉得呢？');
 const today=()=>JSON.parse(store['dudu.records.v1'])[d];
 console.log(get('compStatus').textContent);
 assert.equal(today().piano,30);assert.equal(today().read,10);assert.equal(today().note,'保留');
 assert.equal(body.history.length,0);assert(!body.context.includes('IGZO'));get('shareCloud').checked=true;await send('继续');assert.equal(body.history.length,1);assert(body.context.includes('我喜欢钢琴'));
 get('undoLog').onclick();assert.equal(today().piano,undefined);
 for(const q of ['计划练琴30分钟','我没有练琴30分钟','明天，练琴30分钟','练琴30分钟好吗？','不要记录，练琴30分钟']){await send(q);assert.equal(today().piano,undefined)}
 app.record('昨晚快一点睡的，今天八点起床，现在好困。',{},d);assert.equal(today().sleep,7);assert.equal(today().energy,'疲惫');
 const multi='上午练了20分钟钢琴，下午又练了30分钟。';app.record(multi,{piano:50},d);assert.equal(today().piano,50);
 app.record(multi,{piano:50},d);assert.equal(today().piano,50);
 app.record('晚上又弹琴10分钟',{piano:10},d);assert.equal(today().piano,60);
 app.record('晚上又弹琴10分钟。',{piano:10},d);assert.equal(today().piano,60);
 get('undoLog').onclick();assert.equal(today().piano,50);assert.equal(today().sleep,7);
 await send('添加术语 HEMT');assert(app.background(d).includes('HEMT'));
 get('shareCloud').checked=false;await send('你好');assert.equal(body.history.length,0);assert(!body.context.includes('HEMT'));get('shareCloud').checked=true;
 get('talk').onclick();listener.onresult({results:[[{transcript:'继续聊'}]]});listener.onend();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(spoken.text,'想练哪一段？');const prior=listener;spoken.onend();assert.notEqual(prior,listener);get('talk').onclick();
 for(let i=0;i<20;i++)await send('测试'+i);
 assert.equal(body.history.length,8);
 get('clearChat').onclick();await send('我的爱好');assert.equal(body.history.length,0);assert(body.context.includes('我喜欢钢琴'));
 console.log('Frontend passed: memory, voice, merge, undo, history, 20 rounds');
})()
