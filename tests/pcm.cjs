const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
for(const sampleRate of [16000,44100,48000,96000]){
  const chunks=[]
  let Processor
  vm.runInNewContext(fs.readFileSync('pcm.js','utf8'),{
    sampleRate,
    AudioWorkletProcessor:class{port={postMessage:data=>chunks.push(new Int16Array(data))}},
    registerProcessor:(name,cls)=>{assert.equal(name,'present-pcm');Processor=cls}
  })
  const capture=new Processor()
  for(let i=0;i<sampleRate;i+=128)
    capture.process([[new Float32Array(Math.min(128,sampleRate-i)).fill(.5)]])
  assert.equal(chunks.length,25)
  for(const c of chunks){assert.equal(c.length,640);assert(c.every(x=>x===16384))}
  console.log('PASS',sampleRate,'Hz to 16 kHz, 25 x 40 ms')
}
