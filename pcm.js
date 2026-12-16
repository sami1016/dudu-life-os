// Keep the capture context at the device rate (commonly 44.1 or 48 kHz).
// Integrate each mono sample over the 16 kHz output window, across render quanta.
class Capture extends AudioWorkletProcessor {
  constructor(){
    super()
    this.samples=new Int16Array(640)
    this.i=this.phase=this.sum=0
  }
  process(inputs){
    const channel=inputs[0]?.[0]
    if(!channel)return true
    for(const x of channel){
      let left=16000
      while(left>0){
        const weight=Math.min(left,sampleRate-this.phase)
        this.sum+=x*weight
        this.phase+=weight
        left-=weight
        if(this.phase===sampleRate){
          const mono=Math.max(-1,Math.min(1,this.sum/sampleRate))
          this.samples[this.i++]=Math.round(mono*32767)
          this.phase=this.sum=0
          if(this.i===640){
            this.port.postMessage(this.samples.buffer,[this.samples.buffer])
            this.samples=new Int16Array(640)
            this.i=0
          }
        }
      }
    }
    return true
  }
}
registerProcessor('present-pcm',Capture)
