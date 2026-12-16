class Capture extends AudioWorkletProcessor {
  constructor(){super();this.samples=new Int16Array(640);this.i=0}
  process(inputs){
    const channel=inputs[0]?.[0];
    if(channel)for(const x of channel){
      this.samples[this.i++]=Math.round(Math.max(-1,Math.min(1,x))*32767);
      if(this.i===640){this.port.postMessage(this.samples.buffer,[this.samples.buffer]);this.samples=new Int16Array(640);this.i=0}
    }
    return true
  }
}
registerProcessor('present-pcm',Capture)
