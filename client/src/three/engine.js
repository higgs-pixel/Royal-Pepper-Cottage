import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {createInterior} from './interior.js';
import {createAscent} from './ascent.js';
import {Q,STEPS} from '../lib/quality.js';

// Film finish: soft lens blur at the edges, warm highlights, cool shadows, vignette and grain.
const Grade={uniforms:{tDiffuse:{value:null},t:{value:0},fade:{value:0},fadeCol:{value:new THREE.Color('#5a0b17')},asp:{value:1.7},soft:{value:1}},
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform float t,fade,asp,soft;uniform vec3 fadeCol;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 d=v-.5;float r=dot(d*vec2(min(asp,1.8)/1.5,1.),d*vec2(min(asp,1.8)/1.5,1.));vec2 o=d*r*.011*soft;
vec3 c=vec3(texture2D(tDiffuse,v-o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v+o).b);
float e=smoothstep(.12,.42,r)*soft;if(e>.01){vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;b+=texture2D(tDiffuse,v+vec2(cos(a)/asp,sin(a))*.0042*e).rgb;}c=mix(c,b/8.,e*.8);}
float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.06);c+=mix(vec3(-.008,.004,.014),vec3(.022,.008,-.02),smoothstep(.12,.75,l));c=mix(c,c*c*(3.-2.*c),.32);
c*=1.-smoothstep(.1,.62,r)*.62;c+=(h(v*vec2(913.,587.)+fract(t)*91.)-.5)*.038;c=mix(c,fadeCol,fade);gl_FragColor=vec4(c,1.);}`};

export async function createEngine(canvas,{onStep=()=>{}}={}){
  const breathe=()=>new Promise(r=>setTimeout(r,16));
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  onStep(.1);await breathe();const interior=createInterior(renderer,{mobile:Q.lean,shadow:Q.shadow});onStep(.45);await breathe();const ascent=createAscent({mobile:Q.lean,env:interior.scene.environment});
  // thin out the grass and trees on weak devices (they are scattered at random, so any part of them looks even)
  if(Q.density<1)ascent.scene.traverse(o=>{if(o.isInstancedMesh&&o.count>1000)o.count=Math.round(o.count*Q.density)});onStep(.85);await breathe();
  const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:Q.samples}),comp=new EffectComposer(renderer,rt),rp=new RenderPass(ascent.scene,ascent.cam),bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.6,.85),out=new OutputPass(),grade=new ShaderPass(Grade);
  comp.addPass(rp);comp.addPass(bloom);comp.addPass(out);comp.addPass(grade);
  let W=0,H=0,D=0,level=0;
  const size=(w,h,d)=>{d=Math.min(devicePixelRatio||1,Q.dpr)*STEPS[level][0];if(w===W&&h===H&&d===D)return;W=w;H=h;D=d;renderer.setPixelRatio(d);renderer.setSize(w,h,false);comp.setPixelRatio(d);comp.setSize(w,h);bloom.setSize(w*d*.5,h*d*.5);const a=w/h;ascent.setAspect(a);interior.setAspect(a);grade.uniforms.asp.value=a};
  const draw=(s,t,fade=0,soft=1)=>{rp.scene=s.scene;rp.camera=s.cam;grade.uniforms.t.value=t;grade.uniforms.fade.value=fade;grade.uniforms.soft.value=STEPS[level][1]?soft*Q.soft:0;bloom.enabled=Q.bloom&&STEPS[level][2];comp.render()};
  // prepare every shader and texture now, so nothing stutters mid-scroll
  renderer.info.autoReset=false;
  await Promise.all([renderer.compileAsync(ascent.scene,ascent.cam),renderer.compileAsync(interior.scene,interior.cam)]);
  const CUT=.42,gl=renderer.getContext(),px=new Uint8Array(4);
  const api={size,canvas,CUT,
    // how long a frame really takes: reading one pixel back makes the graphics chip finish first
    bench(){const ms=[.7,0,.7,0].map(p=>{const t=performance.now();api.film(p,1,0,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t});return(ms[2]+ms[3])/2},
    slower(){if(level>=STEPS.length-1)return false;level++;const d=D;D=0;size(W,H,d);return true},
    dispose(){renderer.dispose();renderer.forceContextLoss()},info:()=>{renderer.info.reset();comp.render();return{...renderer.info.render}},views:interior.views,
    // one continuous shot: 0 to CUT climbs the ghat, the rest walks through the cottage
    film(p,t,mx,my){
      if(p<CUT){const q=p/CUT;renderer.toneMappingExposure=1.15;bloom.strength=.42;bloom.threshold=.8;ascent.update(q,t,mx,my);draw(ascent,t,Math.max(0,(q-.975)/.025))}
      else{const q=(p-CUT)/(1-CUT);bloom.strength=.22;bloom.threshold=1;interior.walk(q,t,mx,my);draw(interior,t,Math.max(0,1-q/.018))}},
    look(room,yaw,pitch,open,time,t){bloom.strength=.2;bloom.threshold=1;interior.look(room,yaw,pitch,open,time,t);draw(interior,t,0,.6)}};
  return api;
}
