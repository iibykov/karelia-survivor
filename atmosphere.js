import * as T from 'three'

const vertex = `
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const skyColor = `
uniform vec3 zenith,horizon,solar;
uniform float time,rain,night,flash;
const vec3 moonDir=vec3(-.784465,.196116,.588348);
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(23.32,74.14)))*8754.23);}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 skyAt(vec3 u){
  float a=max(.0,u.y),d=max(0.,dot(u,solar));
  vec3 c=mix(horizon,zenith,pow(min(a*1.52,1.),.61));
  float warmth=(1.-smoothstep(.06,.58,solar.y))*(1.-rain);
  c+=vec3(.62,.19,.05)*warmth*pow(d,6.);
  vec2 p=u.xz/(a+.057)*1.58+vec2(time*.013,0.);
  float clouds=.56*noise2(p)+.23*noise2(p*3.)+.14*noise2(p*7.)+.07*noise2(p*15.);
  float cover=smoothstep(.45-rain*.22,.78-rain*.19,clouds)*smoothstep(.01,.17,a);
  vec3 vapour=mix(vec3(1.,.98,.93),horizon*1.31,warmth)*(.78+.36*noise2(p*4.));
  vapour=mix(vapour,vec3(.32,.37,.41),rain);
  c=mix(c,vapour*(1.-night*.90),cover);
  c+=mix(vec3(1.,.95,.77),vec3(1.,.58,.22),warmth)*(1.-rain)*(1.-cover*.94)*(1.-night)*
    (.51*pow(d,28.)+.72*pow(d,350.)+2.*smoothstep(.99962,.99979,d));
  vec2 stars=u.xz/(a+.21)*250.;
  float star=smoothstep(.994,1.,hash(floor(stars)))*(1.-smoothstep(.04,.23,length(fract(stars)-.5)));
  float lunar=max(0.,dot(u,moonDir));
  float moon=smoothstep(.99944,.99962,lunar)+.34*pow(lunar,145.)+.06*pow(lunar,15.);
  return c+night*(1.-cover)*(smoothstep(.08,.38,a)*star+vec3(.69,.78,1.)*moon)+flash*vec3(.54,.65,1.);
}`

// A mirrored camera supplies real shoreline silhouettes. Reproject from the
// last mirror frame so that camera turns stay smooth at a lower update rate.
export function atmosphere(scene, touch, sun, hemi){
  const mirror=new T.PerspectiveCamera()
  const rt=new T.WebGLRenderTarget(touch?320:640,touch?200:384)
  const uniforms={
    time:{value:0},flash:{value:0},zenith:{value:new T.Color()},horizon:{value:new T.Color()},
    solar:{value:new T.Vector3()},rain:{value:0},night:{value:0},
    thrust:{value:[0,0]},boats:{value:[new T.Vector4(),new T.Vector4()]},
    image:{value:rt.texture},project:{value:new T.Matrix4()},reflecting:{value:0}
  }
  const material=source=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:
    'varying vec3 world;\n'+skyColor+source+'\n#include <colorspace_fragment>\n}'})
  const skyMat=material(`void main(){gl_FragColor=vec4(skyAt(normalize(world-cameraPosition)),1.);`)
  skyMat.side=T.BackSide
  skyMat.depthWrite=false
  const sky=new T.Mesh(new T.SphereGeometry(2460,40,24),skyMat)
  sky.renderOrder=-5
  const waterMat=material(`
    uniform sampler2D image;
    uniform mat4 project;
    uniform float reflecting;
    uniform float thrust[2];uniform vec4 boats[2];
    void main(){
      vec3 eye=normalize(cameraPosition-world);
      float dist=length(cameraPosition-world);
      vec2 p=world.xz;
      float a=sin(dot(p,vec2(.65,3.8))+time*2.35+sin(p.x+time))+.65*sin(p.y*6.-p.x*.94-time*3.);
      float b=sin(p.x*3.1+p.y*.83-time*1.6)+.52*cos(p.y*6.9+p.x*4.7+time*3.);
      vec2 chop=(vec2(b,a)+.45*sin(p*15.-time*2.))*(.044+.022*rain)/(1.+dist*.008);
      float swell=dot(p,vec2(.89,1.56))-2.12*time;
      float crosswave=dot(p,vec2(-1.78,1.08))-2.66*time;
      float ripple=noise2(p*3.+vec2(.5*time,0.))-.5;
      vec2 fine=vec2(noise2(p*vec2(12.,7.)-time),noise2(p*vec2(6.,17.)+time))-.5;
      chop=(chop*.57-vec2(.035,.062)*cos(swell)-vec2(-.045,.027)*cos(crosswave)+.108*vec2(ripple,-ripple)+.091*fine)
          *(1.+.42*rain)/(1.+dist*.021);
      vec2 cell=floor(p*1.7);
      float age=fract(time*1.64+fract(sin(dot(cell,vec2(57.,113.)))*193.73));
      vec2 local=fract(p*1.7)-.5;
      float ring=(1.-smoothstep(.0,.072,abs(length(local)-age*.46)))*(1.-age);
      chop+=local*ring*rain*.81*(1.-smoothstep(8.,26.,dist));
      vec3 n=normalize(vec3(chop.x,1.,chop.y));
      vec3 ray=reflect(-eye,n);
      vec3 reflected=mix(horizon,zenith,smoothstep(.0,.63,ray.y));
      if(reflecting>.5){
        vec4 m=project*vec4(world,1.);
        vec2 uv=m.xy/m.w*.5+.5+chop*vec2(.21,.32);
        float margin=max(abs(uv.x-.5),abs(uv.y-.5));
        if(m.w>0.)reflected=mix(reflected,texture2D(image,uv).rgb,1.-smoothstep(.46,.5,margin));
      }
      float moonTrail=pow(max(0.,dot(ray,moonDir)),425.);
      reflected+=vec3(.63,.75,1.)*moonTrail*night*3.*(1.-rain);
      float bay=1.-smoothstep(42.,116.,length(p-vec2(-143.,-41.)));
      vec3 deep=mix(vec3(.009,.036,.046),vec3(.037,.042,.022),bay)*(1.-night*.83);
      float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      vec3 c=mix(deep,reflected*(.73+.043*a),.135+.84*fresnel);
      float glitter=pow(max(0.,dot(ray,solar)),930.);
      c+=vec3(1.,.75,.41)*glitter*2.7*(1.-rain)*(1.-night);
      for(int i=0;i<2;i++){
        vec2 q=p-boats[i].xy,f=boats[i].zw;
        vec2 body=abs(vec2(dot(q,f),dot(q,vec2(f.y,-f.x))));
        c*=.31+.69*smoothstep(.32,1.4,length(max(body-vec2(1.66,.35),0.))+a*.06);
        float speed=thrust[i],d=-dot(q,f);
        if(d> -1.6 && d<40. && body.y<14. && speed>.005){
          float side=body.y+.09*a+.11*ripple;
          float width=1.+d*.263;
          float crest=abs(side-width-.18*sin(1.62*d-time*6.));
          float surf=1.-smoothstep(.0,.56+d*.041,crest);
          float froth=(1.-smoothstep(.14,.6+.103*d,side))*smoothstep(2.24,2.7,d);
          float bubbles=noise2(q*7.+f*time*6.)+.46*noise2(q*24.-f*time*5.)+.25*ripple;
          float foam=smoothstep(.38,1.21,bubbles+.21*froth)*max(froth,surf*.97);
          float wake=speed*(1.-smoothstep(3.,11.+26.*speed,d))*smoothstep(-1.6,.24,d);
          c=mix(c,vec3(.89,.94,.96)*(1.-night*.8)*(1.-rain*.38),wake*clamp(foam+.13*froth+.12*surf,0.,1.));
        }
      }
      float mist=(.5+.5*sin(p.x*.069+time*.24+sin(p.y*.09)))*smoothstep(15.,82.,dist);
      c=mix(c,horizon,mist*.37*(1.-night)*max(rain,1.-smoothstep(.05,.46,solar.y)));
      gl_FragColor=vec4(mix(c,horizon,smoothstep(220.,1650.,dist)*.55),1.);`)
  waterMat.vertexShader=`
    varying vec3 world;
    uniform vec4 boats[2];
    uniform float time,rain,thrust[2];
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      vec2 p=world.xz;
      float h=(.04*sin(dot(p,vec2(.89,1.56))-2.12*time)+.025*sin(dot(p,vec2(-1.78,1.08))-2.66*time))*(1.+rain*.63);
      for(int i=0;i<2;i++){
        vec2 q=p-boats[i].xy,f=boats[i].zw;
        float d=-dot(q,f),y=abs(dot(q,vec2(f.y,-f.x)));
        float a=y-1.-.263*d;
        h+=thrust[i]*.125*cos(5.*a+.57*sin(d-time*5.))*exp(-abs(a)*1.25)*smoothstep(-1.7,.3,d)*(1.-smoothstep(2.,21.,d));
      }
      world.y+=h*(1.-smoothstep(27.,78.,length(p-cameraPosition.xz)));
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`
  // Fine near the camera, kilometre-scale outer cells, no horizon seam.
  const cells=touch?124:216,grid=new T.PlaneGeometry(2,2,cells,cells),pos=grid.attributes.position
  const spread=a=>a*(14+76*a**4+3500*a**32)
  for(let i=0;i<pos.count;i++)pos.setXY(i,spread(pos.getX(i)),spread(pos.getY(i)))
  const lake=new T.Mesh(grid,waterMat)
  lake.frustumCulled=false
  lake.rotation.x=-Math.PI/2
  scene.add(sky,lake)
  const drops=[]
  for(let i=0;i<(touch?540:1150);i++){
    const x=Math.random()*24-12,y=Math.random()*14,z=Math.random()*24-12
    drops.push(x,y,z,x+.066,y-.49,z)
  }
  const shower=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(drops,3)),
    new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
      uniform float time;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-time*10.+(gl_VertexID%2==1?.49:0.),14.)-6.-(gl_VertexID%2==1?.49:0.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,fragmentShader:'uniform float rain;void main(){gl_FragColor=vec4(.8,.88,.95,rain*.24);}' }))
  scene.add(shower)
  const {sin,cos,PI}=Math, clamp=T.MathUtils.clamp
  let hour=0,rain=0,previous=-1,lastFrame=-1
  const dir=new T.Vector3(),aim=new T.Vector3(),tint=new T.Color()
  function update(day,goal,dt,t,x,z,wet){
    const jump=day!==previous
    hour=jump?goal:T.MathUtils.lerp(hour,goal,1-Math.exp(-dt*.62))
    rain=jump?wet:T.MathUtils.lerp(rain,wet,1-Math.exp(-dt*.47))
    previous=day
    const night=clamp((hour-21.45)/2,0,1)
    const dusk=clamp((hour-17)/4.2,0,1)
    const dawn=clamp((11-hour)/3,0,1)
    const gold=Math.max(dusk,dawn*.72)
    const azimuth=(hour-14)*PI/15
    dir.set(-sin(azimuth),Math.max(-.25,.84*cos((hour-14)*PI/15)),cos(azimuth)).normalize()
    uniforms.solar.value.copy(dir)
    uniforms.night.value=night
    uniforms.rain.value=rain
    function paint(out,day,sunset,dark,storm){
      out.set(day).lerp(tint.set(sunset),gold).lerp(tint.set(storm),rain).lerp(tint.set(dark),night)
    }
    paint(uniforms.zenith.value,0x297fc3,0x425484,0x0d1837,0x587282)
    paint(uniforms.horizon.value,0xc0e2ed,0xffac78,0x49557b,0xb6c4ca)
    scene.fog.color.copy(uniforms.horizon.value)
    paint(sun.color,0xfff1d3,0xffa260,0x92adf3,0xd1dde3)
    paint(hemi.color,0xfffaff,0xffddd1,0x95ace9,0xc9d9ed)
    sun.intensity=(2.44-gold*.99-night*1.05)*(1-rain*.88)
    const pulse=t%37
    uniforms.flash.value=rain>.68?.64*clamp(1-Math.abs(pulse-12.5)*3,0,1):0
    hemi.intensity=1.57-gold*.28-night*.58+uniforms.flash.value*2.7
    scene.fog.density=.00097+rain*.00183+clamp((9.5-hour)/2,0,1)*.00124
    sun.position.copy(dir).setY(Math.max(.26,dir.y)).normalize().multiplyScalar(68).add(aim.set(x,0,z))
    sun.target.position.copy(aim)
    shower.visible=rain>.02
    return {hour,night,rain,dusk}
  }
  function reflect(renderer,camera,nearWater,time,eco,high=false){
    const size=high?1024:touch?320:640
    if(rt.width!==size)rt.setSize(size,Math.round(size*.6))
    lake.position.set(camera.position.x,0,camera.position.z)
    shower.position.copy(camera.position)
    uniforms.reflecting.value=nearWater&&!eco?1:0
    if(!nearWater||eco||time-lastFrame<(high?.025:touch?.094:.054))return
    lastFrame=time
    mirror.copy(camera)
    mirror.position.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion)
    mirror.up.y*=-1
    camera.getWorldDirection(aim)
    aim.y*=-1
    mirror.lookAt(aim.add(mirror.position))
    mirror.fov=Math.min(110,camera.fov+14)
    mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    uniforms.project.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const rainOn=shower.visible,shadow=renderer.shadowMap.autoUpdate
    shower.visible=lake.visible=false
    renderer.shadowMap.autoUpdate=false
    sky.position.copy(mirror.position)
    renderer.setRenderTarget(rt)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    renderer.shadowMap.autoUpdate=shadow
    sky.position.copy(camera.position)
    lake.visible=true
    shower.visible=rainOn
  }
  return {sky,waterMat,update,reflect}
}
