import { ROYAL } from '../lib/logo.js';
import * as THREE from 'three';
import { bake } from './bake.js';
import { createCar } from './car.js';
// The opening shot: blue hour on the ghat road. Twenty hairpin bends, a car climbing, and the cottage at the top.
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const h2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v)};
const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1,y*2.1)*.28+noise(x*4.3,y*4.3)*.17;

export function createAscent({mobile=false,env=null}={}){
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,900);
  const FOG=new THREE.Color('#33475a');scene.fog=new THREE.FogExp2(FOG,.0068);
  const N=20,Z0=78,Z1=-62,top=54;
  const slope=z=>{const t=clamp((Z0-z)/(Z0-Z1));return top*Math.pow(t,1.12)};
  // road centreline
  const ctrl=[[-70,Z0+16],[-34,Z0+4]];for(let i=0;i<N;i++){const z=lerp(Z0-2,Z1+4,i/(N-1)),w=lerp(37,13,Math.pow(i/(N-1),.8)),s=i%2?-1:1,c=Math.sin(i*1.7)*3;ctrl.push([c+s*w*.55,z+2.0],[c+s*w,z-.6],[c+s*w*.62,z-3.0])}
  ctrl.push([0,Z1-.6],[3,Z1-1.6],[4.1,Z1-4],[4.1,Z1-7]);
  const curve=new THREE.CatmullRomCurve3(ctrl.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
  const S=900,pts=curve.getSpacedPoints(S);
  // the drive shows only the last five bends: it starts just past the fifteenth, and nothing below it is built
  const apex=i=>{const[x,z]=ctrl[2+i*3+1];let d=1e9,b=0;pts.forEach((p,k)=>{const q=(p.x-x)**2+(p.z-z)**2;if(q<d){d=q;b=k}});return b};
  const start=Math.round((apex(N-6)+apex(N-5))/2),c0=start/S,from=start-12;
  // coarse grid lookup keeps the distance test quick
  const cell=6,grid=new Map();pts.forEach((p,i)=>{if(i<from)return;const k=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);(grid.get(k)||grid.set(k,[]).get(k)).push(i)});
  const roadAt=(x,z)=>{let d=1e9,b=-1;const a=Math.floor(x/cell),c=Math.floor(z/cell);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const g=grid.get((a+i)+','+(c+j));if(g)for(const k of g){const q=(pts[k].x-x)**2+(pts[k].z-z)**2;if(q<d){d=q;b=k}}}return[Math.sqrt(d),b]};
  // road height: smoothed slope along its length
  let hy=pts.map(p=>slope(p.z));for(let n=0;n<14;n++)hy=hy.map((v,i)=>(hy[Math.max(0,i-1)]+v*2+hy[Math.min(S,i+1)])/4);
  const PAD=[0,Z1-14],padH=hy[S];
  const ground=(x,z)=>{const side=Math.pow(Math.abs(x)/70,2.0);let y=slope(z)+(fbm(x*.035+9,z*.035+4)-.5)*20*smooth(6,60,Math.abs(x)+8)-side*16+(fbm(x*.16,z*.16)-.5)*2.6;
    if(z<Z1-26)y+=smooth(Z1-26,Z1-120,z)*-30;
    const[d,k]=roadAt(x,z);if(k>=0)y=lerp(hy[k]-.12,y,smooth(2.1,5.6,d));
    const pd=Math.hypot((x-PAD[0])/1.35,z-PAD[1]);return lerp(padH-.05,y,smooth(8,17,pd))};
  const seg=mobile?130:210,G=new THREE.PlaneGeometry(260,300,seg,seg);G.rotateX(-Math.PI/2);G.translate(0,0,-20);
  {const p=G.attributes.position,c=new Float32Array(p.count*3),a=new THREE.Color('#1d3227'),b=new THREE.Color('#33452f'),e=new THREE.Color('#4a4031'),q=new THREE.Color();
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=ground(x,z);p.setY(i,y);const[d]=roadAt(x,z);q.copy(a).lerp(b,fbm(x*.09,z*.09)).lerp(e,(1-smooth(1.5,4.5,d))*.8);c.set([q.r,q.g,q.b],i*3)}
    G.setAttribute('color',new THREE.BufferAttribute(c,3));G.computeVertexNormals()}
  const land=new THREE.Mesh(G,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));scene.add(land);
  // ribbon helper
  const ribbon=(w,off,lift,m,step=1)=>{const pos=[],ix=[];for(let i=from;i<=S;i+=step){const a=pts[Math.max(0,i-1)],b=pts[Math.min(S,i+1)],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L,p=pts[i];for(const s of[-1,1])pos.push(p.x+nx*(off+s*w/2),hy[i]+lift,p.z+nz*(off+s*w/2));if(i+step<=S){const k=pos.length/3-2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const e=new THREE.Mesh(g,m);scene.add(e);return e};
  ribbon(3.1,0,.16,new THREE.MeshStandardMaterial({color:'#343a3f',emissive:'#0a0e12',roughness:.62,metalness:.1,side:2}));
  const edge=new THREE.MeshStandardMaterial({color:'#c9c3b1',emissive:'#d8a860',emissiveIntensity:.75,roughness:.8,side:2});ribbon(.1,1.42,.2,edge);ribbon(.1,-1.42,.2,edge);

  // black and white kerb stones on the outside of the road, as on the real ghat
  {const P=[];for(let i=from+1;i<S-26;i+=1){if(i%3===2)continue;const a=pts[i-1],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,bend=Math.abs(pts[Math.min(S,i+6)].x-2*pts[i].x+pts[Math.max(0,i-6)].x)>.5;let nx=-dz/L,nz=dx/L;const down=nz>0?1:-1;P.push([pts[i].x+nx*1.85*down,hy[i]+.2,pts[i].z+nz*1.85*down,Math.atan2(dx,dz),i])}
    const I=new THREE.InstancedMesh(new THREE.BoxGeometry(.24,.42,.72),new THREE.MeshStandardMaterial({roughness:.85}),P.length),D=new THREE.Object3D(),c=new THREE.Color();P.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.y=q[3];D.updateMatrix();I.setMatrixAt(i,D.matrix);I.setColorAt(i,c.set(i%2?'#1a1c1d':'#b9b6a8'))});I.frustumCulled=false;scene.add(I)}
  // grass and bushes along the verge
  {const s=new THREE.Shape();s.moveTo(-.09,0);s.quadraticCurveTo(-.12,.5,0,1);s.quadraticCurveTo(.12,.5,.09,0);const n=mobile?2600:7000,I=new THREE.InstancedMesh(new THREE.ShapeGeometry(s,2),new THREE.MeshStandardMaterial({side:2,roughness:.9}),n),D=new THREE.Object3D(),c=new THREE.Color();let k=0,x=0,z=0,y=0,h=0;while(k<n){if(k%14===0){const i=Math.floor(Math.pow(R(),1.5)*(S-60)),q=(R()>.5?1:-1)*(2.4+R()*3.4);const a=pts[i],b=pts[i+1],L=Math.hypot(b.x-a.x,b.z-a.z)||1;x=a.x-(b.z-a.z)/L*q;z=a.z+(b.x-a.x)/L*q;h=.35+R()*.75;if(roadAt(x,z)[0]<2.2){x=0;z=120}y=ground(x,z)}
    D.position.set(x+(R()-.5)*.8,y-.05,z+(R()-.5)*.8);D.rotation.set((R()-.5)*1.1,R()*6.3,(R()-.5)*1.1);D.scale.set(.8,h*(.6+R()*.7),.8);D.updateMatrix();I.setMatrixAt(k,D.matrix);I.setColorAt(k++,c.setHSL(.25+R()*.1,.25+R()*.2,.1+R()*.12))}I.frustumCulled=false;scene.add(I)}

  // glow sprite
  const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.08,'rgba(255,255,255,.5)');r.addColorStop(.3,'rgba(255,255,255,.13)');r.addColorStop(.62,'rgba(255,255,255,.03)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  const spr=(col,s,o=1)=>{const e=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));e.scale.setScalar(s);scene.add(e);return e};
  // a lamp at the outside of every bend
  const lamps=[],poleM=new THREE.MeshStandardMaterial({color:'#1a1f1d'}),bulbM=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffc278').multiplyScalar(2.6)});
  for(let i=N-5;i<N;i++){const[x,z]=ctrl[2+i*3+1],s=Math.sign(x)||1,X=x+s*2.5,k=roadAt(x,z)[1],y=k<0?slope(z):hy[k];const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,3,6),poleM);p.position.set(X,y+1.4,z);scene.add(p);const b=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),bulbM);b.position.set(X-s*.25,y+2.95,z);scene.add(b);const g=spr('#ffae58',9,.8);g.position.copy(b.position);const pool=new THREE.Mesh(new THREE.CircleGeometry(6,28),new THREE.MeshBasicMaterial({map:glowT,color:'#ff9d48',transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));pool.rotation.x=-Math.PI/2;pool.position.set(X-s*1.6,y+.3,z);scene.add(pool);lamps.push([g,pool,k/S])}

  // trees: layered silver oaks and firs
  {const cone=(r,h,y)=>{const g=new THREE.ConeGeometry(r,h,7,1);g.translate(0,y,0);return g.toNonIndexed()},parts=[cone(1,2.1,1.9),cone(.78,1.9,3),cone(.5,1.6,4.1)],L=parts.reduce((n,g)=>n+g.attributes.position.count,0),P=new Float32Array(L*3),Q=new Float32Array(L*3);let o=0;for(const g of parts){P.set(g.attributes.position.array,o*3);Q.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
    const T=new THREE.BufferGeometry();T.setAttribute('position',new THREE.BufferAttribute(P,3));T.setAttribute('normal',new THREE.BufferAttribute(Q,3));
    const n=mobile?1500:3600,I=new THREE.InstancedMesh(T,new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),n),D=new THREE.Object3D(),C=new THREE.Color();let c=0,tries=0;
    while(c<n&&tries++<n*6){const x=(R()-.5)*2*lerp(30,125,R()),z=lerp(108,-150,R());const[d]=roadAt(x,z);if(d<4.1)continue;const pd=Math.hypot((x-PAD[0])/1.5,z-PAD[1]);if(pd<11||(z>PAD[1]&&z<PAD[1]+24&&Math.abs(x)<8))continue;if(fbm(x*.06+3,z*.06)<.36)continue;
      const s=lerp(.45,1.25,R())*(d<6.5?.55:1);D.position.set(x,ground(x,z)-.6*s,z);D.rotation.set((R()-.5)*.08,R()*6,(R()-.5)*.08);D.scale.set(s*lerp(.75,1.1,R()),s*lerp(.9,1.5,R()),s);D.updateMatrix();I.setMatrixAt(c,D.matrix);I.setColorAt(c++,C.setHSL(.38+R()*.05,.2+R()*.14,.09+R()*.13))}
    I.count=c;I.frustumCulled=false;scene.add(I)}

  // far ridges and sky
  const skyU={t:{value:0},dawn:{value:0}};
  const sky=new THREE.Mesh(new THREE.SphereGeometry(700,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform float t,dawn;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float y=d.y;vec3 z=vec3(.010,.022,.048),m=vec3(.045,.085,.135),b=mix(vec3(.20,.17,.19),vec3(.62,.30,.16),dawn);vec3 c=mix(b,m,smoothstep(-.02,.2,y));c=mix(c,z,smoothstep(.12,.62,y));
      float a=atan(d.x,-d.z);c+=vec3(.5,.22,.1)*exp(-a*a*2.2-y*y*44.)*(.35+dawn*.8);
      vec2 u=d.xz/max(.12,y+.12);float cl=n(u*1.3+t*.004)*.6+n(u*3.1-t*.006)*.4;c=mix(c,b*.75,smoothstep(.55,.85,cl)*.4*smoothstep(.02,.2,y));
      vec2 g=floor(vec2(a*170.,y*210.));vec2 q=fract(vec2(a*170.,y*210.))-.5;float s=step(.988,h(g));c+=s*smoothstep(.3,.0,length(q))*(.5+.5*sin(t*2.+h(g+3.)*60.))*smoothstep(.08,.4,y)*1.1;
      for(int i=0;i<3;i++){float f=float(i);float r=.105-f*.042+(n(vec2(a*(3.+f*2.)+f*9.,f))-.5)*.11+(n(vec2(a*(11.+f*7.),f+4.))-.5)*.03;c=mix(c,mix(b*.55+m*.3,vec3(.022,.045,.052),f*.42),smoothstep(r+.002,r-.002,y));}
      gl_FragColor=vec4(c,1.);}`}));sky.userData.live=true;scene.add(sky);

  // drifting mist
  const mistT=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');for(let i=0;i<46;i++){const x=30+R()*196,y=44+R()*40,r=14+R()*30,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,256,128)}return new THREE.CanvasTexture(c)})();
  const mist=[];for(let i=0;i<(mobile?9:15);i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:mistT,color:'#9fb4c4',transparent:true,opacity:.2,depthWrite:false,fog:false})),z=lerp(74,-50,R());m.position.set((R()-.5)*110,slope(z)+4+R()*9,z);const s=34+R()*40;m.scale.set(s,s*.3,1);m.userData={x:m.position.x,v:.5+R()};scene.add(m);mist.push(m)}

  /* the cottage */
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o}),H=new THREE.Group();H.position.set(PAD[0],padH,PAD[1]);scene.add(H);
  const box=(w,h,d,m,x,y,z,r)=>{const e=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);e.position.set(x,y,z);if(r)e.rotation.set(...r);H.add(e);return e};
  const white=M('#cdcdb6'),trim=M('#55677d'),red=M('#8c3a22'),dark=M('#17191a',{roughness:.5}),shutter=M('#9b8560',{roughness:.6}),tank=M('#101213',{roughness:.6}),stone=M('#5d5b55',{roughness:1}),step=M('#7d3527'),glow=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffb257').multiplyScalar(1.05)}),lampM=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd79a').multiplyScalar(2)});
  const FZ=3.6,plaster=white,teak=dark;box(21,.5,13,stone,0,-.2,.6);
  const lantern=[],halo=(x,y,z,s,o)=>{const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:'#ffab55',transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.position.set(x,y,z);g.scale.setScalar(s);H.add(g);lantern.push(g)};
  for(const s of[-1,1]){const X=s*5.6;
    box(7.4,6.4,8,white,X,3.2,-.6);box(7.6,.16,8.2,red,X,6.45,-.6);box(7.4,.5,.16,white,X,6.7,3.3);box(.16,.5,8,white,X+s*3.62,6.7,-.6);
    // balcony with black railing
    box(7.5,.32,1.5,trim,X,3.3,4.1);box(7.5,.06,.07,dark,X,4.35,4.78);for(let i=0;i<46;i++)box(.028,.86,.028,dark,X-3.66+i*.163,3.9,4.78);for(const q of[-1,1]){box(.07,.06,1.4,dark,X+q*3.7,4.35,4.1);box(.2,1.1,.2,white,X+q*3.65,3.95,4.75)}
    // upper door and windows
    box(1.15,2.15,.1,glow,X-s*1.1,4.55,3.42);box(.07,2.15,.14,dark,X-s*1.1,4.55,3.45);for(const q of[-1,1])box(.09,2.25,.16,dark,X-s*1.1+q*.6,4.58,3.44);box(1.3,.09,.16,dark,X-s*1.1,5.68,3.44);
    box(1.5,1.2,.1,glow,X+s*1.7,4.75,3.42);for(let i=-1;i<=1;i++)box(.05,1.2,.14,dark,X+s*1.7+i*.5,4.75,3.45);box(1.66,.08,.2,white,X+s*1.7,5.4,3.46);box(1.66,.08,.2,white,X+s*1.7,4.1,3.46);
    // pitched canopy with red tiles and louvres
    for(const q of[-1,1]){box(2.75,.14,2.7,red,X-s*.9+q*1.2,6.72,4.2,[0,0,-q*.42]);box(2.75,.1,.12,white,X-s*.9+q*1.2,6.62,5.5,[0,0,-q*.42])}for(let i=0;i<11;i++)box(.07,.18,1.5,white,X-s*.9-1.7+i*.34,6.12,4.3);box(3.9,.12,.12,white,X-s*.9,6.12,5.05);
    box(.22,.12,.1,lampM,X-s*.9,5.98,4.6);halo(X-s*.9,5.9,4.9,4.2,.5);
    // ground floor: garage on one side, porch and door on the other
    box(2.9,2.4,.12,shutter,X-s*1.5,1.25,3.44);for(let i=0;i<13;i++)box(2.9,.03,.05,stone,X-s*1.5,.2+i*.18,3.52);box(1.05,2.1,.1,glow,X+s*1.6,1.15,3.42);for(const q of[-1,1])box(.08,2.2,.16,dark,X+s*1.6+q*.55,1.15,3.45);for(let i=0;i<4;i++)box(1.05,.03,.13,dark,X+s*1.6,.45+i*.48,3.46);
    for(const q of[-.2,2.7]){box(.18,.22,.14,lampM,X+s*q,2.62,3.5);halo(X+s*q,2.6,3.75,2.6,.55)}
    // front wall with grille, water tanks
    box(2.6,.8,.16,white,X+s*2.4,.4,6.5);for(let i=0;i<13;i++)box(.03,.6,.03,dark,X+s*2.4-1.2+i*.2,1.1,6.5);box(2.6,.05,.06,dark,X+s*2.4,1.42,6.5);
    for(const q of[0,1.3]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.55,.58,1.25,18),tank);c.position.set(X+s*(1.2+q),7.2,-2.6);H.add(c)}
  }
  // the gateway between the blocks, steps leading up to it
  for(const s of[-1,1])box(.62,3.7,.7,white,s*1.58,1.85,FZ);box(3.8,.7,.7,white,0,3.75,FZ);box(4,.12,.9,red,0,4.15,FZ);for(const s of[-1,1]){box(.09,2.8,.3,dark,s*1.25,1.98,FZ+.02);box(.06,2.55,1.05,dark,s*1.2,1.86,FZ+.72,[0,s*.2,0])}
  box(2.5,.5,3,step,0,.32,FZ-.9);for(let i=0;i<4;i++)box(3.1,.15,.42,step,0,.48-i*.15,FZ+.55+i*.42);box(3.4,3.4,.2,dark,0,2,-1.2);
  {const drapeM=new THREE.MeshStandardMaterial({color:'#6a101c',roughness:.8,emissive:'#3a0710',emissiveIntensity:.6,side:2}),g=new THREE.PlaneGeometry(2.9,2.95,140,6),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.075*Math.sin(p.getX(i)*31+Math.sin(p.getY(i)*2)*.3));g.computeVertexNormals();const e=new THREE.Mesh(g,drapeM);e.position.set(0,1.98,FZ-.28);H.add(e);box(2.9,.09,.2,M('#b98f4c',{metalness:.7,roughness:.35,emissive:'#5d3f12',emissiveIntensity:.5}),0,.78,FZ-.26)}
  for(const s of[-1,1]){box(.2,.26,.2,lampM,s*1.58,3.1,FZ+.42);halo(s*1.58,3.1,FZ+.7,2.6,.6)}
  // rooftop sign
  {const c=document.createElement('canvas');c.width=1024;c.height=160;const g=c.getContext('2d');g.textBaseline='alphabetic';g.shadowColor='#ff7a1c';g.shadowBlur=22;g.font='700 63px "Cinzel Decorative",Georgia,serif';const word='BlacK PEPPER',k=.3,wr=(ROYAL.at(-1)[1]-ROYAL[0][0])*k,wb=g.measureText(word).width,x=(1024-wr-22-wb)/2;for(let i=0;i<2;i++){g.save();g.translate(x-ROYAL[0][0]*k,110-175*k);g.scale(k,k);g.fillStyle='#ff8a0e';for(const[,,d]of ROYAL)g.fill(new Path2D(d));g.restore();g.fillStyle='#ffe2b4';g.fillText(word,x+wr+22,110)}if(x<8)console.warn('rooftop sign too wide',x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(6.4,1),new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false,color:new THREE.Color(1.7,1.5,1.3)}));m.position.set(0,5.35,FZ+.1);H.add(m);for(const x of[-2.6,2.6])box(.05,1.1,.05,dark,x,4.7,FZ);halo(0,5.3,FZ+.3,9,.28)}
  // palms showing over the gate
  {const L=[];for(const[x,z,h]of[[-.9,-3,5.2],[.7,-4,6.1],[1.2,-2.6,4.6]]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,h,7),M('#4a5a34'));t.position.set(x,h/2,z);H.add(t);for(let i=0;i<9;i++){const a=i*.7+x,l=1.9;for(let k=1;k<11;k++){const u=k/10;for(const q of[-1,1])L.push([x+Math.cos(a)*l*u,h+.8*Math.sin(u*2.2)-.9*u*u,z+Math.sin(a)*l*u,-a+Math.PI/2+q,1.5+u*.6,.8*(1-u*.5)])}}}
    const s=new THREE.Shape();s.moveTo(-.08,0);s.quadraticCurveTo(-.15,.45,0,1);s.quadraticCurveTo(.15,.45,.08,0);const I=new THREE.InstancedMesh(new THREE.ShapeGeometry(s,3),M('#3f7a35',{side:2}),L.length),D=new THREE.Object3D();L.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(0,0,0);D.rotateY(q[3]);D.rotateX(q[4]);D.scale.setScalar(q[5]);D.updateMatrix();I.setMatrixAt(i,D.matrix)});H.add(I)}
  // hedges and path lights
  {const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.34,-.06,.46,.34,0,1);s.bezierCurveTo(-.46,.34,-.34,-.06,0,0);const n=mobile?260:520,I=new THREE.InstancedMesh(new THREE.ShapeGeometry(s,4),M('#5c8a34',{side:2}),n),D=new THREE.Object3D();for(let i=0;i<n;i++){const q=i%2?1:-1;D.position.set(q*(2.5+R()*1.6),.1+R()*.75,6.3+R()*1);D.rotation.set(R()*2,R()*6,R()*2-1);D.scale.setScalar(.18+R()*.16);D.updateMatrix();I.setMatrixAt(i,D.matrix)}H.add(I)}
  for(const s of[-1,1])for(let i=0;i<3;i++)box(.14,.34,.14,lampM,s*1.75,.25,7.6+i*2.2);

  // light
  scene.add(new THREE.HemisphereLight('#7f9ec0','#1a2620',.75));const moon=new THREE.DirectionalLight('#9fc0ea',1.15);moon.position.set(-60,80,60);scene.add(moon);
  const warm=(x,y,z,i,d)=>{const l=new THREE.PointLight('#ffb35e',i,d,1.6);l.position.set(x,y,z);H.add(l);return l};warm(0,3.2,7,9,16);warm(-6,4.6,7,17,15);warm(6,4.6,7,17,15);
  // the car, its headlamp beams and the light they throw
  const auto=createCar(env),car=new THREE.Group();car.add(auto.group);car.scale.setScalar(.78);car.userData.live=true;scene.add(car);
  const halos=[];const beam=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'varying float v;varying vec3 n,e;void main(){v=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float v;varying vec3 n,e;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(1.,.9,.68,pow(max(v,0.),2.4)*.34*f*k);}'});
  for(const q of[-1,1]){const g=new THREE.ConeGeometry(1.5,8.5,28,1,true);g.translate(0,-4.25,0);const c=new THREE.Mesh(g,beam);c.rotation.x=-Math.PI/2+.05;c.position.set(q*.61,.76,2.1);car.add(c);const h=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:'#ffe6b8',transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));h.position.set(q*.61,.76,2.25);h.scale.setScalar(2);car.add(h);halos.push(h);const t=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:'#ff2a18',transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));t.position.set(q*.72,.86,-2.2);t.scale.setScalar(1.25);car.add(t)}
  const under=new THREE.Mesh(new THREE.PlaneGeometry(2.5,5.2),new THREE.MeshBasicMaterial({map:glowT,color:'#000',transparent:true,opacity:.95,depthWrite:false}));under.rotation.x=-Math.PI/2;under.position.y=.03;car.add(under);
  const carL=new THREE.SpotLight('#ffe2ae',150,34,.52,.75,1.35),follow=new THREE.PointLight('#a9c6ee',7,13,1.5);scene.add(carL,carL.target,follow);
  const len=curve.getLength(),on=(k,o)=>{const a=clamp(Math.floor(k),0,S-1),g=clamp(k,0,S)-a;return o.set(lerp(pts[a].x,pts[a+1].x,g),lerp(hy[a],hy[a+1],g)+.17,lerp(pts[a].z,pts[a+1].z,g))};
  // where the car is at each point of the shot: easy at first, quicker in the wide view, then rolling in to park
  const PACE=[[0,0],[.12,.09],[.4,.43],[.62,.74],[.8,1],[1,1]],pace=p=>{let i=0;while(i<PACE.length-2&&p>PACE[i+1][0])i++;const a=PACE[i],b=PACE[i+1],q=PACE[i-1]||a,n=PACE[i+2]||b,h=b[0]-a[0],t=clamp((p-a[0])/h),m0=i?(b[1]-q[1])/(b[0]-q[0])*h:0,m1=(n[1]-a[1])/(n[0]-a[0]||1)*h,t2=t*t,t3=t2*t;return clamp((2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*Math.min(m0,3*(b[1]-a[1]))+(-2*t3+3*t2)*b[1]+(t3-t2)*Math.min(m1,3*(b[1]-a[1])))};

  /* the drone shot */
  const C0=new THREE.Vector3(PAD[0],padH,PAD[1]),K=[ // progress, position, look at
    [0,-4,17,128,3,25,-20],[.14,2,18,112,2,20,-10],[.46,24,40,66,0,40,-40],[.64,20,60,2,0,55,-64],[.8,1.5,padH+4,PAD[1]+26,.8,padH+2.4,PAD[1]+4],[.89,1.5,padH+4,PAD[1]+26,.8,padH+2.4,PAD[1]+4],[.95,0,padH+2.3,PAD[1]+13,0,padH+2.05,PAD[1]],[1,0,padH+1.95,PAD[1]+FZ+.12,0,padH+1.95,PAD[1]-4]];
  const P=new THREE.Vector3(),Q=new THREE.Vector3(),A=new THREE.Vector3(),B=new THREE.Vector3(),V=new THREE.Vector3(),cp=new THREE.CatmullRomCurve3(K.map(k=>new THREE.Vector3(k[1],k[2],k[3])),false,'centripetal'),ct=new THREE.CatmullRomCurve3(K.map(k=>new THREE.Vector3(k[4],k[5],k[6])),false,'centripetal');
  bake(scene);
  let asp=1;
  // where the camera rests once the car has stopped; upright screens need to stand further back
  const rest=()=>{const tall=asp<.8;for(const i of[4,5]){cp.points[i].set(tall?2.4:1.5,padH+(tall?5.5:4),PAD[1]+(tall?34:26));ct.points[i].set(tall?2.3:.8,padH+(tall?.6:2.4),PAD[1]+(tall?6:4))}};
  return{scene,cam,setAspect:a=>{asp=a;rest()},
    update(p,t,mx=0,my=0){
      let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const f=clamp((p-K[i][0])/(K[i+1][0]-K[i][0])),u=(i+(i===4?0:i===3||i===5?f*f*(3-2*f):f))/(K.length-1);cp.getPoint(u,P);ct.getPoint(u,Q);
      const near=smooth(.55,.85,p),c=c0+(1-c0)*pace(p),k=c*S;
      on(k,car.position);on(Math.min(S,k+3.2),A);on(Math.max(0,k-3.2),B);const dx=A.x-B.x,dy=A.y-B.y,dz=A.z-B.z,L=Math.hypot(dx,dz)||1;car.rotation.set(0,0,0);car.rotation.order='YXZ';car.rotation.y=Math.atan2(dx,dz);car.rotation.x=-Math.atan2(dy,L);
      on(Math.min(S,k+9),A);const turn=Math.atan2(A.x-car.position.x,A.z-car.position.z)-car.rotation.y,st=Math.atan2(Math.sin(turn),Math.cos(turn)),park=smooth(.7,.8,p);car.rotation.z=clamp(st,-1,1)*-.035*(1-park);auto.move(c*len/.78,k>S-10?0:clamp(st*1.5,-.55,.55),park);
      const fw=V.set(Math.sin(car.rotation.y),0,Math.cos(car.rotation.y));carL.position.copy(car.position).addScaledVector(fw,1.7);carL.position.y+=.7;carL.target.position.copy(car.position).addScaledVector(fw,14);carL.target.position.y+=dy/L*14-.6;const lampsOn=1-smooth(.83,.92,p);carL.intensity=120*lampsOn*(1-park*.8);beam.uniforms.k.value=lampsOn;
      // follow the car through the first bends, then climb away for the wide view
      // a crane shot keeps the car in the lower half of the frame with the cottage above it
      const crane=smooth(.38,.45,p)*(1-smooth(.66,.8,p));if(crane>0){const q=smooth(.5,.8,p),bk=lerp(30,17,q)*(asp<.8?1.25:1);A.set(car.position.x*.55,car.position.y+lerp(17,8,q),car.position.z+bk);A.y=Math.max(A.y,ground(A.x,A.z)+4);const up=lerp(.05,.3,smooth(.55,.74,p));B.set(car.position.x*.8,lerp(car.position.y,padH+3,up),lerp(car.position.z,PAD[1],up));P.lerp(A,crane);Q.lerp(B,crane)}
      // open close on the car and the road, then drop back to follow it
      const chase=1-smooth(.45,.62,p),close=1-smooth(0,.14,p);
      if(chase>0){on(Math.max(0,k-13),A);on(Math.min(S,k+13),B);const ax=B.x-A.x,az=B.z-A.z,al=Math.hypot(ax,az)||1,back=(asp<.8?9.5:7.6)-close*(asp<.8?1.2:.6),q=smooth(.16,.44,p),side=lerp(2.6,-2.8,q);A.set(car.position.x-ax/al*back+az/al*side,car.position.y+lerp(2.1,3.4,q)-close*.3,car.position.z-az/al*back-ax/al*side);A.y=Math.max(A.y,ground(A.x,A.z)+1.5);B.set(car.position.x+ax/al*3.2,car.position.y+.75+close*1.35,car.position.z+az/al*3.2);P.lerp(A,chase);Q.lerp(B,chase)}
      follow.position.copy(car.position);follow.position.y+=3.2;follow.intensity=11*chase+5*near;const far=cam.position.distanceTo(car.position);halos.forEach(h=>h.scale.setScalar(2+Math.max(0,far-14)*.075));
      cam.fov=(asp<.8?lerp(62,56,near):asp<1.3?50:lerp(40,46,near))+chase*5;cam.aspect=asp;
      // on wide screens, slide the picture right so captions sit beside the car, not on it
      const slide=asp>1.3?.17*Math.max(smooth(.18,.27,p)*(1-smooth(.44,.54,p)),0):0;cam.setViewOffset(1000*asp,1000,-slide*1000*asp,0,1000*asp,1000);
      const free=1-chase*.8;cam.position.copy(P);cam.position.x+=(mx*lerp(3,.1,near)+Math.sin(t*.23)*lerp(.7,.02,near))*free;cam.position.y+=(my*lerp(1.4,.05,near)+Math.sin(t*.31)*lerp(.35,.015,near))*free;cam.lookAt(Q);sky.position.copy(cam.position);
      for(const[g2,pool,at]of lamps){const o=c>at-.01?1:.35;g2.material.opacity+=(o*.85-g2.material.opacity)*.08;pool.material.opacity+=(o*.8-pool.material.opacity)*.08}
      mist.forEach((m,j)=>{m.position.x=m.userData.x+Math.sin(t*.05*m.userData.v+j)*9;m.material.opacity=.21*smooth(6,30,m.position.distanceTo(cam.position))*(1-near*.6)});lantern.forEach((l,j)=>l.material.opacity=.42+.07*Math.sin(t*5+j*2)+.04*Math.sin(t*13+j));
      skyU.t.value=t;skyU.dawn.value=smooth(.2,.85,p);scene.fog.density=lerp(.0068,.0085,near)}}
}
