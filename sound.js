// Procedural sounds. Each layer has its own envelope so moving between
// the tent, the path and the boat never restarts an audio clip.
export function surroundings(ctx) {
  const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  const master=ctx.createGain()
  master.connect(ctx.destination)
  function layer(hz,oscillator,pan=0){
    const src=oscillator?ctx.createOscillator():ctx.createBufferSource()
    if(oscillator){src.type='sawtooth';src.frequency.value=hz}
    else {src.buffer=noise;src.loop=true}
    const filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    filter.type='lowpass'
    filter.frequency.value=oscillator?220:hz
    amp.gain.value=0
    const stereo=ctx.createStereoPanner()
    stereo.pan.value=pan
    src.connect(filter).connect(amp).connect(stereo).connect(master)
    src.start(0,oscillator?0:Math.random()*3)
    return (gain,freq)=>{
      amp.gain.setTargetAtTime(gain,ctx.currentTime,.22)
      if(freq)src.frequency.setTargetAtTime(freq,ctx.currentTime,.08)
    }
  }
  function burst(hz,volume,duration,pan=0) {
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
    src.buffer=noise
    filter.type='bandpass'
    filter.frequency.value=hz
    const now=ctx.currentTime
    amp.gain.setValueAtTime(.0001,now)
    amp.gain.linearRampToValueAtTime(volume,now+.017)
    amp.gain.exponentialRampToValueAtTime(.0001,now+duration)
    const stereo=ctx.createStereoPanner()
    stereo.pan.value=pan
    src.connect(filter).connect(amp).connect(stereo).connect(master)
    src.start(now,Math.random()*2,duration)
  }
  const wind=layer(670),water=layer(1270),engine=layer(63,true,-.16),drizzle=layer(5200)
  const small=layer(79,true,.53),wash=layer(1420,false,-.35),roof=layer(930,false,.42)
  let thunder=-1,step=0,spark=0,breath=0,buzz=0,skillet=0,chain=0
  return function mix(active,t,walking,aboard,shore,camp,rain,bear,road=false,motors=0,underRoof=false,cooking=false,tension=0){
    master.gain.setTargetAtTime(active?1:0,ctx.currentTime,.064)
    if(!active)return
    wind(.038+.017*Math.sin(.82*t))
    if(rain>.68&&t%37>14.1&&t%37<14.5&&thunder!==Math.floor(t/37)){
      thunder=Math.floor(t/37)
      burst(94,1.12,3.8,-.52);burst(177,.49,2.1,.42)
    }
    drizzle(.055*rain)
    water(shore*(.046+.027*Math.sin(t*1.72)+.05*walking))
    const large=motors!==true
    const gas=Math.min(1,walking)
    engine(road||aboard&&large?.057*gas:0,42+gas*(road?26:49)+Math.sin(23*t)*2.1)
    small(aboard&&motors?(large?.027:.048)*gas:0,71+gas*67+3*Math.sin(16*t))
    wash(aboard?.099*gas**2:0)
    roof(underRoof?.143*rain:0)
    if(t>chain&&tension>.25){chain=t+.12+Math.random()*.37;burst(2370,.087*tension,.081,-.25)}
    if(t>skillet&&cooking){skillet=t+.033+Math.random()*.081;burst(3600+Math.random()*1240,.073,.105,.43)}
    if(t>buzz&&bear&&!rain){
      buzz=t+2.6+Math.random()*4
      const insect=ctx.createOscillator(),gain=ctx.createGain(),pan=ctx.createStereoPanner(),now=ctx.currentTime
      insect.type='triangle';insect.frequency.setValueAtTime(512,now)
      insect.frequency.linearRampToValueAtTime(655,now+.65);insect.frequency.linearRampToValueAtTime(474,now+1.6)
      gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.022,now+.48);gain.gain.exponentialRampToValueAtTime(.0001,now+1.6)
      pan.pan.setValueAtTime(-.89,now);pan.pan.linearRampToValueAtTime(.96,now+1.5)
      insect.connect(gain).connect(pan).connect(master);insect.start();insect.stop(now+1.64)
    }
    if(t>step&&walking>.36&&!aboard&&!road){
      step=t+.314
      burst(285,.36,.19,Math.sin(t*10)*.34)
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
