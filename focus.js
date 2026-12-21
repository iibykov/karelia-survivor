import * as T from 'three'

// In conversations and in the inspection camera the whole subject is
// in focus. Render the distant camp separately, at lower resolution.
export function focusPass(renderer,scene,camera){
 const target=new T.WebGLRenderTarget(1,1)
 const quad=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const material=new T.ShaderMaterial({
   uniforms:{picture:{value:target.texture},texel:{value:new T.Vector2()}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform sampler2D picture;
   uniform vec2 texel;
   varying vec2 v;
   void main(){
     vec3 col=vec3(0.);
     for(int i=0;i<18;i++){
       float k=float(i);
       vec2 p=vec2(cos(2.4*k),sin(2.4*k))*sqrt(k);
       col+=texture2D(picture,v+texel*p).rgb;
     }
     vec2 d=v-.5;
     gl_FragColor=vec4(col*(.95-.68*dot(d,d))/18.,1.);
     #include <colorspace_fragment>
   }`
 })
 quad.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 const foreground=new T.Scene()
 const fill=new T.HemisphereLight(0xfffdf5,0xd1bc9e,1.81)
 const key=new T.DirectionalLight(0xffeddb,2.24),rim=new T.DirectionalLight(0xffdda9,3.54)
 key.position.set(-5,5,-4);rim.position.set(6,4,0)
 foreground.add(fill,key,rim)
 return subject=>{
   const w=Math.ceil(renderer.domElement.width*.45),h=Math.ceil(renderer.domElement.height*.45)
   target.setSize(w,h)
   material.uniforms.texel.value.set(1/w,1/h)
   if(subject)subject.visible=false
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   renderer.setRenderTarget(null);renderer.render(quad,lens)
   if(!subject)return
   subject.visible=true
   foreground.add(subject)
   renderer.autoClear=false;renderer.clearDepth();renderer.render(foreground,camera)
   renderer.autoClear=true
   scene.add(subject)
 }
}
