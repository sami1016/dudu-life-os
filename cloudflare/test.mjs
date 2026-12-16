import assert from 'node:assert/strict';
import {timingSafeEqual} from 'node:crypto';
import worker from './worker.mjs';
crypto.subtle.timingSafeEqual=timingSafeEqual;
const env={AI_LIMIT:{limit:async()=>({success:true})},PRESENT_TOKEN:'x'.repeat(30),GEMINI_API_KEY:'dummy'};
const origin='https://sami1016.github.io';
const run=(path,token,data={},o=origin)=>{const body=JSON.stringify(data);return worker.fetch(new Request('https://localhost/'+path,{method:'POST',headers:{Origin:o,Authorization:'Bearer '+token,'Content-Length':Buffer.byteLength(body),'Content-Type':'application/json'},body}),env)};
const {token}=await (await run('session',env.PRESENT_TOKEN)).json();
const input={note:'我喜欢钢琴',context:'今天',history:[['你好','你好呀']]};
assert.equal((await run('chat',token,input,'https://other.example')).status,403);
assert.equal((await run('chat',token+'0',input)).status,401);
assert.equal((await run('session',token)).status,401);
assert.equal((await run('chat',token,{...input,history:[{}]})).status,400);
let count=0;
global.fetch=async(url,opt)=>{
 const b=JSON.parse(opt.body);
 if(b.contents.length===3&&count++===0)return new Response(null,{status:429});
 const data=b.contents.length===3?{reply:'喜欢什么曲子？',memory:'我喜欢钢琴',activities:{piano:30}}:{sleep:450};
 return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(data)}]}}]});
};
assert.equal((await run('chat',token,input)).status,429);assert.equal(count,1);
const r=await (await run('chat',token,input)).json();
assert.equal(r.model,'gemini-3.8-flash');assert.equal(r.memory,input.note);assert.equal(r.activities.piano,30);
assert.deepEqual(await (await run('extract',token,{note:'睡眠'})).json(),{activities:{sleep:7.5}});
global.fetch=async()=>Response.json({});
assert.equal((await run('chat',token,input)).status,502);
env.AI_LIMIT.limit=async()=>({success:false});
assert.equal((await run('chat',token,input)).status,429);
console.log('Worker tests passed');
assert.equal((await run('live',token)).status,429);
env.AI_LIMIT.limit=async()=>({success:true});
assert.equal((await run('live','invalid')).status,401);
global.fetch=async(url,opt)=>{
 assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens');
 const b=JSON.parse(opt.body);assert.equal(b.uses,1);assert.equal(b.fieldMask,"model,generationConfig.responseModalities");
 assert.equal(b.bidiGenerateContentSetup.model,'models/gemini-4-live');
 return Response.json({name:'auth_tokens/test',extra:env.GEMINI_API_KEY})
};
assert.deepEqual(await (await run('live',token)).json(),{token:'auth_tokens/test',model:'models/gemini-4-live'});
global.fetch=async()=>new Response(null,{status:429});
assert.equal((await run('live',token)).status,429);
console.log('Live token tests passed')
