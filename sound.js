// Procedural sounds. Each layer has its own envelope so moving between
// the tent, the path and the boat never restarts an audio clip.
export function surroundings(ctx) {
  const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  const master=ctx.createGain()
  master.connect(ctx.destination)
  function layer(hz,oscillator){
    const src=oscillator?ctx.createOscillator():ctx.createBufferSource()
    if(oscillator){src.type='sawtooth';src.frequency.value=hz}
    else {src.buffer=noise;src.loop=true}
    const filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    filter.type='lowpass'
    filter.frequency.value=oscillator?220:hz
    amp.gain.value=0
    src.connect(filter).connect(amp).connect(master)
    src.start(0,oscillator?0:Math.random()*3)
    return (gain,freq)=>{
      amp.gain.setTargetAtTime(gain,ctx.currentTime,.22)
      if(freq)src.frequency.setTargetAtTime(freq,ctx.currentTime,.08)
    }
  }
  function burst(hz,volume,duration) {
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    src.buffer=noise
    filter.type='bandpass'
    filter.frequency.value=hz
    const now=ctx.currentTime
    amp.gain.setValueAtTime(.0001,now)
    amp.gain.linearRampToValueAtTime(volume,now+.017)
    amp.gain.exponentialRampToValueAtTime(.0001,now+duration)
    src.connect(filter).connect(amp).connect(master)
    src.start(now,Math.random()*2,duration)
  }
  const wind=layer(670),water=layer(1270),engine=layer(63,true),drizzle=layer(5200)
  let step=0,spark=0,breath=0
  return function mix(active,t,walking,aboard,shore,camp,rain,bear,road=false){
    master.gain.setTargetAtTime(active?1:0,ctx.currentTime,.064)
    if(!active)return
    wind(.038+.017*Math.sin(.82*t))
    drizzle(.055*rain)
    water(shore*(.046+.027*Math.sin(t*1.72)+.05*walking))
    engine(road||aboard?.057*walking:0,42+walking*(road?26:49)+Math.sin(23*t)*2.1)
    if(t>step&&walking>.36&&!aboard&&!road){
      step=t+.314
      burst(285,.36,.19)
      burst(2600,.077,.21)
    }
    if(t>spark&&camp>0){
      spark=t+.04+Math.random()*.38
      burst(900+Math.random()*3100,.13*camp,.066)
    }
    if(t>breath&&bear){
      breath=t+1.23
      burst(175,.74,.92)
      burst(480,.25,.78)
    }
  }
}
