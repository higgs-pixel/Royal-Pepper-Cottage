import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bake } from './bake.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const C = { leaf:'#1d4a3d', leafDeep:'#12332a', mist:'#d3ddd3', berry:'#5f101c', berryDeep:'#5e1220', teak:'#8a5630', teakDark:'#54311b', brass:'#c99a48', linen:'#e8e9df' };
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth = (a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- painted textures ---------- */
function tex(w,h,draw,rx=1,ry=1,srgb=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=(w===8?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping);t.repeat.set(rx,ry);t.anisotropy=8;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;
}
const wood=(base,dark,rx,ry,planks=1)=>tex(512,512,(g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let k=0;k<planks;k++){const y0=k*h/planks,ph=h/planks;
    g.save();g.beginPath();g.rect(0,y0,w,ph);g.clip();
    g.globalAlpha=R()*.25;g.fillStyle=dark;g.fillRect(0,y0,w,ph);
    for(let i=0;i<46/Math.sqrt(planks);i++){g.globalAlpha=.05+R()*.16;g.strokeStyle=dark;g.lineWidth=.6+R()*2.4;const y=y0+R()*ph,a=R()*7,p=R()*6;g.beginPath();
      for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*6.283+p)*a);g.stroke();}
    g.restore();if(planks>1){g.globalAlpha=.55;g.fillStyle='#1c0f08';g.fillRect(0,y0,w,2)}}
},rx,ry);
const leafPath=(g,x,y,s,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.beginPath();g.moveTo(0,-1);g.bezierCurveTo(.75,-.45,.7,.5,.12,.72);g.quadraticCurveTo(0,.6,-.12,.72);g.bezierCurveTo(-.7,.5,-.75,-.45,0,-1);g.fill();g.restore()};
// woven pepper-leaf pattern for the drapes, with a brass hem
const drape=(base,mark,hem)=>tex(512,1024,(g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h);
  g.fillStyle=mark;
  for(let r=0;r<17;r++)for(let c=0;c<8;c++){const x=(c+.5+(r%2?.5:0))*w/8%w,y=(r+.5)*h/18;g.globalAlpha=.38;leafPath(g,x,y,17,.4);
    for(let k=0;k<4;k++){g.beginPath();g.arc(x-14,y+4+k*5,2.3,0,7);g.fill()}}
  g.globalAlpha=.07;g.fillStyle='#000';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);
  if(hem){g.globalAlpha=1;g.fillStyle=hem;g.fillRect(0,h-62,w,8);g.fillRect(0,h-46,w,26);g.fillStyle=base;for(let x=0;x<w;x+=32){g.beginPath();g.arc(x+16,h-33,8,0,7);g.fill()}}
},1,1);
// Athangudi-style cement tile
const tile=(a,b,c,d)=>(rx,ry)=>tex(512,512,(g,w)=>{
  const s=w/2;for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.save();g.translate(i*s+s/2,j*s+s/2);
    g.fillStyle=a;g.fillRect(-s/2,-s/2,s,s);
    g.fillStyle=b;for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(s*.2,-s*.12,s*.2,-s*.34,0,-s*.42);g.bezierCurveTo(-s*.2,-s*.34,-s*.2,-s*.12,0,0);g.fill()}
    g.fillStyle=c;for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(-s/2,-s/2);g.arc(-s/2,-s/2,s*.2,0,Math.PI/2);g.fill()}
    g.fillStyle=d;g.beginPath();g.arc(0,0,s*.075,0,7);g.fill();
    g.strokeStyle='rgba(20,30,25,.38)';g.lineWidth=2;g.strokeRect(-s/2,-s/2,s,s);g.restore()}
  g.globalAlpha=.05;for(let i=0;i<500;i++){g.fillStyle=R()>.5?'#fff':'#000';g.fillRect(R()*w,R()*w,R()*22,R()*3)}
},rx,ry);
const cane=tex(128,128,(g,w)=>{g.fillStyle='#6d4a26';g.fillRect(0,0,w,w);g.strokeStyle='#d8b67c';g.lineWidth=5;for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,w);g.moveTo(0,i);g.lineTo(w,i);g.stroke()}g.lineWidth=3.5;for(let i=-w;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+w,w);g.moveTo(i+w,0);g.lineTo(i,w);g.stroke()}},4,4);
const rugTex=(bg,mid,line)=>tex(1024,700,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=line;g.lineWidth=10;g.strokeRect(34,34,w-68,h-68);g.lineWidth=3;g.strokeRect(56,56,w-112,h-112);
  g.fillStyle=mid;g.fillRect(76,76,w-152,h-152);g.fillStyle=line;
  for(let y=130;y<h-90;y+=74)for(let x=130+((y/74|0)%2)*46;x<w-100;x+=92){g.globalAlpha=.75;leafPath(g,x,y,20,.6);leafPath(g,x+4,y+3,20,-.9)}
  g.globalAlpha=.08;g.fillStyle='#000';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,2)});
// orange feature wall with pale crossing lines
const crackTex=()=>tex(1024,512,(g,w,h)=>{g.fillStyle='#d0692a';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.globalAlpha=.05;g.fillStyle=R()>.5?'#ee9450':'#a84a18';g.beginPath();g.arc(R()*w,R()*h,10+R()*34,0,7);g.fill()}
  g.globalAlpha=1;const nx=11,ny=6,p=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push([(i+(R()-.5)*.75)*w/nx,(j+(R()-.5)*.75)*h/ny]);const at=(i,j)=>p[j*(nx+1)+i];
  for(const[col,lw]of[['#efd3bd',6.5]]){g.strokeStyle=col;g.lineWidth=lw;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const a=at(i,j);for(const[q,r]of[[1,0],[0,1],[(i+j)%2?1:-1,1]]){if(i+q<0||i+q>nx||j+r>ny||R()<.14)continue;const b=at(i+q,j+r);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}}}});
// teal wall with sponged gold flecks
const tealTex=()=>tex(1024,512,(g,w,h)=>{g.fillStyle='#1c6470';g.fillRect(0,0,w,h);for(let i=0;i<1100;i++){g.globalAlpha=.07;g.fillStyle=R()>.5?'#2f8d98':'#0d3f4b';g.beginPath();g.arc(R()*w,R()*h,8+R()*30,0,7);g.fill()}
  for(let i=0;i<620;i++){g.globalAlpha=.3+R()*.5;g.fillStyle=R()>.35?'#cda55e':'#7fc0c0';g.save();g.translate(R()*w,R()*h);g.rotate(R()*6);g.beginPath();g.ellipse(0,0,2+R()*8,1+R()*3,0,0,7);g.fill();g.restore()}});
const floralTex=()=>tex(512,1024,(g,w,h)=>{g.fillStyle='#efe6d4';g.fillRect(0,0,w,h);for(let r=0;r<13;r++)for(let c=0;c<5;c++){const x=(c+.5+(r%2?.5:0))*w/5%w,y=(r+.5)*h/13;g.globalAlpha=.85;g.fillStyle='#7d7a45';leafPath(g,x-17,y+15,15,-.9);leafPath(g,x+18,y+13,14,1);leafPath(g,x+2,y+30,12,.2);g.fillStyle=r%3?'#a2502c':'#b98244';for(let k=0;k<6;k++){g.beginPath();g.ellipse(x+Math.cos(k*1.05)*10,y+Math.sin(k*1.05)*10,8,6,k*1.05,0,7);g.fill()}g.fillStyle='#f0d08a';g.beginPath();g.arc(x,y,4.5,0,7);g.fill()}g.globalAlpha=.05;g.fillStyle='#000';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1)});
const vitrified=(rx,ry)=>tex(512,512,(g,w)=>{g.fillStyle='#d9cdb8';g.fillRect(0,0,w,w);for(let i=0;i<70;i++){g.globalAlpha=.09;g.strokeStyle=R()>.5?'#fff7e6':'#a89271';g.lineWidth=2+R()*14;g.beginPath();let x=R()*w,y=R()*w;g.moveTo(x,y);for(let k=0;k<5;k++){x+=(R()-.3)*130;y+=(R()-.5)*90;g.lineTo(x,y)}g.stroke()}g.globalAlpha=.55;g.strokeStyle='#a89a82';g.lineWidth=2.5;g.strokeRect(0,0,w,w)},rx,ry);
const checker=(rx,ry)=>tex(256,256,(g,w)=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#a04a38':'#cbbfa2';g.fillRect(i*w/2,j*w/2,w/2,w/2);g.strokeStyle='#6f5a48';g.lineWidth=3;g.strokeRect(i*w/2,j*w/2,w/2,w/2)}},rx,ry);
const lawnTex=()=>tex(512,512,(g,w)=>{g.fillStyle='#3b5a26';g.fillRect(0,0,w,w);for(let i=0;i<9000;i++){g.globalAlpha=.35;g.strokeStyle=R()>.5?'#5d8238':'#25401a';g.lineWidth=1.2;const x=R()*w,y=R()*w;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*6,y-4-R()*7);g.stroke()}},7,8);
const blobTex=()=>tex(128,128,(g,w)=>{const r=g.createRadialGradient(64,64,8,64,64,64);r.addColorStop(0,'rgba(8,14,11,.85)');r.addColorStop(.55,'rgba(8,14,11,.42)');r.addColorStop(1,'rgba(8,14,11,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
const edgeTex=()=>tex(8,128,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'rgba(8,16,12,0)');r.addColorStop(1,'rgba(8,16,12,.42)');g.fillStyle=r;g.fillRect(0,0,w,h)});

/* ---------- geometry helpers ---------- */
function soft(w,h,d,r=.07,puff=.03,n=12){
  const g=new THREE.BoxGeometry(2,2,2,n,n,n),p=g.attributes.position,H=[w/2,h/2,d/2],v=[0,0,0];r=Math.min(r,...H);
  for(let i=0;i<p.count;i++){
    const u=[p.getX(i),p.getY(i),p.getZ(i)].map(t=>Math.sin(t*Math.PI/2));
    const q=u.map((t,k)=>t*H[k]),c=q.map((t,k)=>clamp(t,-(H[k]-r),H[k]-r)),e=q.map((t,k)=>t-c[k]),L=Math.hypot(...e)||1;
    for(let k=0;k<3;k++){const a=(k+1)%3,b=(k+2)%3;v[k]=c[k]+(L>1e-6?e[k]/L*r*(Math.abs(q[k])>=H[k]-r||Math.abs(q[a])>=H[a]-r||Math.abs(q[b])>=H[b]-r?1:0):0);
      v[k]+=Math.sign(u[k])*Math.abs(u[k])**3*puff*Math.cos(u[a]*1.5)*Math.cos(u[b]*1.5)}
    p.setXYZ(i,...v)}
  g.deleteAttribute('uv');g.deleteAttribute('normal');const m=mergeVertices(g,1e-4);m.computeVertexNormals();return m}
function pillow(w,h,t){
  const n=16,g=new THREE.BoxGeometry(2,2,2,n,n,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),b=Math.pow(Math.max(0,(1-x**4)*(1-y**4)),.5),pin=1-.07*(1-Math.abs(x*y))*Math.max(Math.abs(x),Math.abs(y));
    p.setXYZ(i,x*w/2*pin,y*h/2*pin,z*(t/2*b+.006))}
  g.deleteAttribute('uv');g.deleteAttribute('normal');const m=mergeVertices(g,1e-4);m.computeVertexNormals();return m}
const leafGeo=(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.34,-.06,.46,.34,0,1);s.bezierCurveTo(-.46,.34,-.34,-.06,0,0);const g=new THREE.ShapeGeometry(s,5),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,Math.abs(x)*.35-y*y*.28)}g.computeVertexNormals();return g})();

// The cottage interior: living area, bedroom and balcony, plus the camera walk through them.
export function createInterior(renderer,{mobile=false,shadow=2048}={}){
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.05,300);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose();

  const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...o});
  const mat={
    wall:M('#cfc4b0',{roughness:.95}),teal:M('#fff',{map:tealTex(),roughness:.8}),orange:M('#fff',{map:crackTex(),roughness:.85}),ceil:M('#d8d2c5',{roughness:1}),
    teak:M('#fff',{map:wood('#94602f','#4b2911',1,1),roughness:.5}),dark:M('#fff',{map:wood('#5f3a20','#2a1509',1,1),roughness:.45}),
    deck:M('#fff',{map:wood('#8b5f3a','#3d2412',2,3,6),roughness:.7}),
    brass:M(C.brass,{metalness:.95,roughness:.27}),linen:M(C.linen,{roughness:.95}),sheet:M('#f1efe8',{roughness:.9}),
    berry:M(C.berry,{roughness:.85}),sage:M('#8ea58f',{roughness:.95}),rust:M('#76301a',{roughness:.88}),lam:M('#fff',{map:wood('#b9713a','#7a3f16',1,1),roughness:.42}),ebony:M('#1d120d',{roughness:.38}),maroon:M('#5c1418',{roughness:.5}),moulded:M('#34130f',{roughness:.45}),cream:M('#cfc0a2',{roughness:.7}),red:M('#b3261d',{roughness:.88}),grid:M('#27455e',{roughness:.5}),lawn:M('#fff',{map:lawnTex(),roughness:1}),white:M('#d8d4ca',{roughness:.9}),blue:M('#2f7fae',{roughness:.45,metalness:.3}),stone:M('#6c675e',{roughness:1}),palm:M('#4c8a35',{side:2,roughness:.6}),mustard:M('#b07f24',{roughness:.9}),
    cane:M('#fff',{map:cane,roughness:.65,side:2}),clay:M('#93523a',{roughness:.85}),black:M('#1b2320',{roughness:.35}),
    steel:M('#dfe3e0',{metalness:.9,roughness:.2}),glass:new THREE.MeshStandardMaterial({color:'#dfeee6',transparent:true,opacity:.1,roughness:.04,metalness:.2,depthWrite:false}),
    leaf:M('#34704a',{side:2,roughness:.55}),bush:M('#2c5a3b',{side:2,roughness:.7}),
    shade:M('#f4dfb4',{emissive:'#ffbd66',emissiveIntensity:0,side:2,roughness:1}),fire:new THREE.MeshBasicMaterial({color:'#ffb14a',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:2}),
  };
  const add=(g,m,x=0,y=0,z=0,o={})=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);if(o.r)e.rotation.set(...o.r);if(o.s)e.scale.set(...(Array.isArray(o.s)?o.s:[o.s,o.s,o.s]));e.castShadow=o.c!==false;e.receiveShadow=true;(o.p||scene).add(e);return e};
  const box=(w,h,d,m,x,y,z,o)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,o);
  const cyl=(a,b,h,m,x,y,z,o)=>add(new THREE.CylinderGeometry(a,b,h,o?.n||20,1,!!o?.open),m,x,y,z,o);
  const group=(x,y,z,ry=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);return g};
  const bT=blobTex(),eT=edgeTex();
  const blob=(x,z,w,d,o=.8,y=.012)=>{const m=add(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:bT,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z,{r:[-Math.PI/2,0,0],c:false});m.receiveShadow=false;m.renderOrder=2;return m};

  /* ---------- rooms, modelled on the hotel's own photographs ---------- */
  const H=3;
  const wall=(axis,at,a,b,m,hole)=>{ // hole:[from,to,bottom,top]
    const seg=(p,q,y0,y1)=>{if(q-p<.01||y1-y0<.01)return;axis==='x'?box(.16,y1-y0,q-p,m,at,(y0+y1)/2,(p+q)/2):box(q-p,y1-y0,.16,m,(p+q)/2,(y0+y1)/2,at)};
    if(!hole)return seg(a,b,0,H);const[h0,h1,y0,y1]=hole;seg(a,h0,0,H);seg(h1,b,0,H);seg(h0,h1,0,y0);seg(h0,h1,y1,H)};
  const floor=(x0,x1,z0,z1,m)=>box(x1-x0,.1,z1-z0,m,(x0+x1)/2,-.05,(z0+z1)/2,{c:false});
  floor(-3.6,3.5,-6.1,6.5,M('#fff',{map:vitrified(9,16),roughness:.13}));
  floor(3.5,9.66,-5.1,1.7,M('#fff',{map:vitrified(8,9),roughness:.13}));
  wall('z',-6.08,-3.6,3.6,mat.wall,[-1.9,1.9,.92,2.5]);wall('x',-3.58,-6,6.5,mat.wall);wall('x',3.58,-6,6.5,mat.wall,[-1.75,-.35,0,2.3]);wall('z',6.5,-3.6,3.6,mat.wall);
  wall('z',-5.08,3.6,9.6,mat.wall);wall('z',1.68,3.6,9.6,mat.wall);wall('x',9.58,-5.1,1.7,mat.wall,[-2.5,-.1,0,2.4]);
  // feature walls
  add(new THREE.PlaneGeometry(6.6,H),mat.orange,-3.49,H/2,-2.65,{r:[0,Math.PI/2,0],c:false});add(new THREE.PlaneGeometry(5.9,H),mat.teal,6.55,H/2,-4.99,{c:false});
  box(7.3,.1,12.8,mat.ceil,0,H+.05,.2);box(6.2,.1,6.9,mat.ceil,6.6,H+.05,-1.7);
  const shade=(x,y,z,w,h,ry,flip)=>{const m=add(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:eT,transparent:true,depthWrite:false,opacity:.55}),x,y,z,{r:[0,ry,flip?Math.PI:0],c:false});m.receiveShadow=false};
  shade(-3.47,.5,0,12.4,1,Math.PI/2);shade(-3.47,2.6,0,12.4,.8,Math.PI/2,1);shade(0,.45,-5.98,7,.9,0);shade(0,2.75,-5.98,7,.5,0,1);shade(6.55,2.6,-4.97,5.9,.8,0,1);shade(6.55,.4,-4.97,5.9,.8,0);
  for(const[w,d,x,z]of[[7,.03,0,-5.98],[.03,12.4,-3.47,.2],[5.9,.03,6.55,-4.97],[.03,4.2,3.48,-3.87],[.03,6.7,3.48,3]])box(w,.1,d,mat.cream,x,.05,z);
  const frame=(axis,at,a,b,y0,y1,bars,m=mat.teak)=>{const t=.075,F=(p,q,yy0,yy1)=>axis==='x'?box(.12,yy1-yy0,q-p,m,at,(yy0+yy1)/2,(p+q)/2):box(q-p,yy1-yy0,.12,m,(p+q)/2,(yy0+yy1)/2,at);
    F(a-t,b+t,y1,y1+t);if(y0>0)F(a-t-.06,b+t+.06,y0-t,y0);F(a-t,a,y0,y1);F(b,b+t,y0,y1);for(let i=1;i<bars;i++){const p=lerp(a,b,i/bars);F(p-.022,p+.022,y0,y1)}};
  frame('z',-6.05,-1.9,1.9,.92,2.5,4,mat.cream);frame('x',3.58,-1.75,-.35,0,2.3,1,mat.cream);frame('x',9.58,-2.5,-.1,0,2.4,1,mat.maroon);
  // panelled maroon doors, open to the garden
  for(const[z,r]of[[-2.47,.32],[-.13,-.32]]){const g=group(9.68,0,z,r);box(1.12,2.34,.05,mat.maroon,.56,1.19,0,{p:g});for(const y of[.62,1.72])for(const s of[-1,1])box(.86,.86,.012,mat.berry,.56,y,s*.028,{p:g});add(new THREE.SphereGeometry(.035,12,10),mat.steel,1.02,1.1,s2(r)*.05,{p:g})}
  function s2(r){return r>0?1:-1}

  /* ---------- drapes ---------- */
  function curtain({W,h,pleats,m,amp=.05,nx=150,ny=14,hollow=.42}){
    const g=new THREE.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,uv=g.attributes.uv,col=new Float32Array(p.count*3);g.setAttribute('color',new THREE.BufferAttribute(col,3));
    const e=new THREE.Mesh(g,m);e.castShadow=e.receiveShadow=true;e.frustumCulled=false;let last='';e.userData.live=true;
    e.set=(open,sway=0,w=W,time=0)=>{
      const k=[open.toFixed(4),sway.toFixed(3),w.toFixed(2),sway?time.toFixed(2):0].join();if(k===last)return false;last=k;
      const width=w*lerp(1.04,.24,open),A=amp*(1+open*1.1),pl=pleats*w/W;let i=0;
      for(let b=0;b<=ny;b++)for(let a=0;a<=nx;a++,i++){const u=a/nx,v=1-b/ny; // v:1 top
        const ph=u*pl*6.283+Math.sin(u*9.1)*.5,s=Math.sin(ph+(1-v)*.35*Math.sin(u*17)),tie=open*Math.exp(-(((v-.4)/.17)**2))*hollow;
        const x=u*width*(1-tie)+sway*(1-v)*Math.sin(time*.9+u*4)*.06*u;
        const z=A*(s+.22*Math.sin(ph*2.3))*(.6+.55*(1-v))*(1-tie*.6)+sway*(1-v)*.09*Math.sin(time*1.1+u*3);
        p.setXYZ(i,x,v*h,z);uv.setXY(i,u*w*.62,v);const ao=lerp(.3,1.08,clamp(s*.5+.5)**.8);col[i*3]=ao;col[i*3+1]=ao*.985;col[i*3+2]=ao}
      p.needsUpdate=uv.needsUpdate=col.needsUpdate=true;g.attributes.color.needsUpdate=true;g.computeVertexNormals();return true};
    return e}
  const fab=(map,o={})=>new THREE.MeshStandardMaterial({map,vertexColors:true,side:2,roughness:.7});
  const velvet=fab(drape('#6a101c','#34060d','#b98f4c')),velvet2=fab(drape('#6a101c','#3a0810','#b98f4c')),greenD=fab(floralTex(),{sh:'#ffffff'});
  const main=[],living=[],bed=[];
  for(const s of[-1,1]){
    const a=curtain({W:3.5,h:3.02,pleats:15,m:velvet,amp:.085,nx:mobile?170:260});a.position.set(s*3.5,0,.7);a.scale.x=-s;scene.add(a);main.push(a);
    const b=curtain({W:2.35,h:1.95,pleats:11,m:greenD,amp:.04,hollow:.12});b.position.set(s*2.3,.74,-5.84);b.scale.x=-s;scene.add(b);living.push(b);
    const c=curtain({W:1.45,h:2.55,pleats:8,m:velvet2,amp:.045});c.position.set(9.36,.02,-1.3+s*1.45);c.rotation.y=Math.PI/2;c.scale.x=s;scene.add(c);bed.push(c)}
  const rod=(x0,x1,y,z,ax)=>{const L=x1-x0,m=(x0+x1)/2;ax?cyl(.022,.022,L,mat.brass,z,y,m,{r:[Math.PI/2,0,0]}):cyl(.022,.022,L,mat.brass,m,y,z,{r:[0,0,Math.PI/2]});for(const e of[x0,x1])add(new THREE.SphereGeometry(.05,16,12),mat.brass,ax?z:e,y,ax?e:z)};
  rod(-3.45,3.45,2.93,.7);rod(-2.45,2.45,2.71,-5.84);rod(-2.85,.25,2.6,9.36,true);

  /* ---------- furniture ---------- */
  const legs=(g,w,d,h,m,t=.025)=>{for(const x of[-1,1])for(const z of[-1,1])cyl(t,t*.65,h,m,x*w,h/2,z*d,{p:g})};
  const lights={};
  const pendant=(x,y,z,r=.3)=>{cyl(.008,.008,H-y-r*.6,mat.brass,x,(H+y+r*.6)/2,z,{c:false});const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push(new THREE.Vector2(r*(.12+.88*Math.sin(t*1.62)),r*.75-t*r*1.15))}add(new THREE.LatheGeometry(pts,36),mat.cane,x,y,z,{c:false});add(new THREE.SphereGeometry(.07,16,12),mat.shade,x,y,z,{c:false})};
  const lamp=(x,y,z,s=1)=>{const p=[[0,0],[.09,0],[.095,.02],[.04,.05],[.075,.14],[.085,.2],[.05,.29],[.015,.33],[.015,.42]].map(q=>new THREE.Vector2(q[0]*s,q[1]*s));add(new THREE.LatheGeometry(p,28),mat.brass,x,y,z);cyl(.12*s,.18*s,.23*s,mat.shade,x,y+.5*s,z,{open:true,n:36,c:false})};
  const plant=(x,y,z,n,sz,spread,m=mat.leaf,pot=true)=>{
    if(pot){const p=[[0,0],[.13,0],[.17,.12],[.19,.27],[.205,.3],[.18,.3],[.16,.26],[0,.26]].map(q=>new THREE.Vector2(q[0]*spread*1.5,q[1]*spread*1.5));add(new THREE.LatheGeometry(p,30),mat.clay,x,y,z);blob(x,z,spread*1.3,spread*1.3,.7,y+.012)}
    const I=new THREE.InstancedMesh(leafGeo,m,n),o=new THREE.Object3D(),c=new THREE.Color();const base=y+(pot?.38*spread:0);
    for(let i=0;i<n;i++){const a=R()*6.283,t=Math.sqrt(R()),el=lerp(1.35,.1,t);o.position.set(x+Math.cos(a)*t*spread*.6,base+Math.sin(el)*spread*(.4+R()*1.1),z+Math.sin(a)*t*spread*.6);o.rotation.set(0,0,0);o.rotateY(-a+Math.PI/2);o.rotateX(lerp(.2,1.5,t)+R()*.4);o.scale.setScalar(sz*(.65+R()*.7));o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,c.setHSL(.36+R()*.05,.25+R()*.2,.42+R()*.38))}
    I.castShadow=I.receiveShadow=true;scene.add(I);return I};

  const live=(g)=>{g.userData.live=true;return g};
  // ceiling fans
  const fans=[];const fan=(x,z)=>{cyl(.014,.014,.32,mat.maroon,x,H-.16,z);const g=live(group(x,H-.36,z));cyl(.13,.1,.12,mat.maroon,0,0,0,{p:g});for(let i=0;i<3;i++){const b=group(0,0,0,i*2.094);g.add(b);box(.6,.012,.15,mat.maroon,.42,-.01,0,{p:b})}g.traverse(o=>{o.castShadow=false});fans.push(g)};
  fan(.2,-4.5);fan(6.3,-1.7);
  // the boxy rust sofas
  const sofa=(x,z,ry,w)=>{const g=group(x,0,z,ry);for(const a of[-1,1])for(const b of[-1,1])box(.07,.08,.07,mat.ebony,a*(w/2-.08),.04,b*.3,{p:g});add(soft(w,.24,.78,.05,.01),mat.rust,0,.2,0,{p:g});const n=Math.round(w/.72),cw=(w-.3)/n;for(let i=0;i<n;i++){const cx=(i-(n-1)/2)*cw;add(soft(cw-.01,.16,.62,.055,.03),mat.rust,cx,.4,.07,{p:g});add(soft(cw-.01,.52,.19,.07,.035),mat.rust,cx,.7,-.27,{p:g,r:[-.14,0,0]})}for(const a of[-1,1])add(soft(.16,.5,.78,.055,.008),mat.rust,a*(w/2-.07),.36,0,{p:g});add(soft(w,.78,.13,.05,.006),mat.rust,0,.5,-.37,{p:g,r:[-.1,0,0]});blob(x,z,ry%3.1?1.25:w*1.35,ry%3.1?w*1.35:1.25,.85)};
  sofa(.05,-2.75,-Math.PI/2,1.95);sofa(-1.5,-4.75,0,.92);sofa(-1.62,-.72,Math.PI,.92);
  {const g=group(-1.5,0,-2.75);blob(-1.5,-2.75,1.1,1.6,.8);box(.62,.05,1.15,mat.ebony,0,.4,0,{p:g});box(.54,.03,1.05,mat.ebony,0,.16,0,{p:g});for(const a of[-1,1])for(const b of[-1,1])box(.06,.4,.06,mat.ebony,a*.27,.2,b*.53,{p:g});cyl(.17,.17,.014,mat.steel,0,.433,.18,{p:g,n:32});for(const[x,z]of[[-.06,.13],[.06,.22]]){cyl(.038,.028,.07,mat.sheet,x,.475,z,{p:g});cyl(.032,.032,.004,mat.dark,x,.506,z,{p:g})}box(.2,.02,.27,mat.sheet,.02,.435,-.25,{p:g,r:[0,.25,0]});box(.18,.018,.24,mat.red,.03,.454,-.25,{p:g,r:[0,.05,0]})}
  // tv, set-top shelf and clock
  box(.05,.62,1.08,mat.black,-3.42,1.56,-2.75);box(.16,.03,.42,mat.black,-3.4,1.12,-2.75);box(.12,.05,.24,mat.steel,-3.4,1.16,-2.75);
  cyl(.2,.2,.03,mat.lam,3.47,2.05,-3.2,{r:[0,0,Math.PI/2],n:32});cyl(.17,.17,.034,mat.sheet,3.465,2.05,-3.2,{r:[0,0,Math.PI/2],n:32});box(.01,.11,.012,mat.black,3.445,2.09,-3.2);box(.01,.012,.09,mat.black,3.445,2.05,-3.16);
  // brass chandelier
  {const y=2.42;cyl(.012,.012,.55,mat.brass,-.8,H-.28,-2.75);add(new THREE.SphereGeometry(.07,16,12),mat.brass,-.8,y,-2.75);for(let i=0;i<5;i++){const a=i*1.257,x=-.8+Math.cos(a)*.34,z=-2.75+Math.sin(a)*.34,c=new THREE.CatmullRomCurve3([[-.8,y,-2.75],[-.8+Math.cos(a)*.18,y-.1,-2.75+Math.sin(a)*.18],[x,y,z]].map(p=>new THREE.Vector3(...p)));add(new THREE.TubeGeometry(c,14,.01,6),mat.brass,0,0,0,{c:false});add(new THREE.LatheGeometry([[.025,0],[.07,.05],[.085,.12],[.075,.13]].map(q=>new THREE.Vector2(...q)),20),mat.shade,x,y,z,{c:false})}}
  // dining table with carved chairs
  {const g=group(2.35,0,-4.35);blob(2.35,-4.35,2,2.6,.7);const t=cyl(.62,.62,.05,mat.lam,0,.75,0,{p:g,n:40,s:[.78,1,1.35]});cyl(.64,.64,.035,mat.ebony,0,.715,0,{p:g,n:40,s:[.78,1,1.35]});for(const a of[-1,1])for(const b of[-1,1])cyl(.045,.035,.7,mat.ebony,a*.3,.35,b*.55,{p:g});
    for(const[a,z]of[[-1,-.42],[-1,.42],[1,-.42],[1,.42]]){const c=group(2.35+a*.72,0,-4.35+z,a>0?-Math.PI/2:Math.PI/2);box(.42,.05,.4,mat.lam,0,.45,0,{p:c});for(const s of[-1,1]){cyl(.022,.018,.45,mat.ebony,s*.18,.225,.16,{p:c});cyl(.024,.024,1.05,mat.ebony,s*.18,.525,-.18,{p:c});add(new THREE.SphereGeometry(.032,10,8),mat.ebony,s*.18,1.07,-.18,{p:c})}add(soft(.3,.42,.03,.012,.0,8),mat.lam,0,.8,-.18,{p:c})}
    cyl(.09,.07,.1,mat.steel,0,.82,0,{p:g});plant(2.35,.84,-4.35,14,.12,.2,mat.leaf,false)}
  plant(-3.0,0,-5.35,80,.26,.85);

  // bedroom: ebony bed, mustard cover, red cushions, four-door wardrobe
  {const X=7.0,g=group(X,0,-4.95);blob(X,-3.85,2.6,2.8,.95);
    box(1.94,.2,2.12,mat.ebony,0,.3,1.12,{p:g});for(const s of[-1,1]){box(.1,.95,.1,mat.ebony,s*.95,.475,.06,{p:g});box(.1,.55,.1,mat.ebony,s*.95,.275,2.2,{p:g})}box(1.9,.5,.05,mat.ebony,0,.72,.06,{p:g});box(1.94,.07,.09,mat.ebony,0,.98,.06,{p:g});for(let i=-3;i<=3;i++)box(.035,.36,.07,mat.dark,i*.24,.74,.07,{p:g});box(1.85,.3,.06,mat.ebony,0,.36,2.2,{p:g});
    add(soft(1.84,.24,2.04,.09,.01),mat.sheet,0,.52,1.12,{p:g});
    const n=54,G=new THREE.PlaneGeometry(1,1,n,n),p=G.attributes.position,hw=.94,z0=.74,z1=2.14,drop=.24;
    for(let j=0,i=0;j<=n;j++)for(let k=0;k<=n;k++,i++){let x=(k/n*2-1)*(hw+drop),z=lerp(z0,z1+drop*.5,j/n),y=.665;const ox=Math.max(0,Math.abs(x)-hw),oz=Math.max(0,z-z1);
      y+=.008*Math.sin(x*6+z*5)*Math.cos(z*7-x*3)+.022*Math.exp(-(((z-z0)/.06)**2));const o=Math.max(ox,oz);if(o>0){y-=o<.05?o*o*10:o-.025;if(ox>0)x=Math.sign(x)*(hw+.04*Math.min(1,ox*12)+.014*Math.sin(z*17)*ox*5);if(oz>0)z=z1+.03*Math.min(1,oz*12)}p.setXYZ(i,x,y,z)}G.computeVertexNormals();const dm=mat.mustard.clone();dm.side=2;add(G,dm,0,0,0,{p:g});
    for(const s of[-1,1]){add(pillow(.74,.48,.22),mat.sheet,s*.44,.84,.32,{p:g,r:[-.5,0,0]});add(pillow(.4,.4,.17),mat.red,s*.36+.05,.86,.56,{p:g,r:[-.6,s*.12,.78]})}
    box(.42,.05,.26,mat.sheet,.1,.71,1.35,{p:g,r:[0,.2,0]});box(.3,.03,.09,mat.sage,.1,.745,1.35,{p:g,r:[0,.2,0]});
    // side table with the kettle tray
    const t=group(X+1.5,0,-4.6);blob(X+1.5,-4.6,.85,.75,.7);box(.6,.05,.46,mat.lam,0,.48,0,{p:t});box(.5,.03,.36,mat.lam,0,.16,0,{p:t});for(const a of[-1,1])for(const b of[-1,1])box(.05,.48,.05,mat.lam,a*.25,.24,b*.18,{p:t});
    cyl(.2,.19,.025,mat.sheet,0,.52,0,{p:t,n:32});add(new THREE.LatheGeometry([[0,0],[.07,0],[.078,.05],[.066,.14],[.04,.17],[0,.185]].map(q=>new THREE.Vector2(...q)),26),mat.steel,-.06,.53,0,{p:t});cyl(.032,.032,.2,mat.sage,.1,.63,.04,{p:t});lamp(X-1.32,.5,-4.72,.8);box(.4,.5,.36,mat.lam,X-1.32,.25,-4.72)}
  {const x=4.55,z=-4.7;box(1.95,2.25,.58,mat.lam,x,1.125,z);blob(x,-4.45,2.3,.9,.7);for(let i=0;i<4;i++){box(.46,2.12,.02,mat.lam,x-.73+i*.487,1.13,z+.3);box(.018,.16,.03,mat.steel,x-.73+i*.487+(i%2?-.18:.18),1.15,z+.325)}for(let i=0;i<5;i++)box(.012,2.14,.024,mat.dark,x-.975+i*.487,1.13,z+.302)}
  // wall light, switchboard
  box(.62,.09,.06,mat.shade,6.9,2.55,-4.95,{c:false});box(.3,.11,.02,mat.sheet,8.55,1.28,-4.97);

  /* ---------- garden: lawn, blue swing, campfire and strings of lights ---------- */
  box(17,.1,24,mat.lawn,18.2,-.06,-2,{c:false});box(2.3,.1,3.4,M('#fff',{map:checker(5,7),roughness:.75}),10.85,-.035,-1.3,{c:false});for(let i=0;i<6;i++)cyl(.24,.24,.04,mat.cream,12.4+i*.62,.0,.5+Math.sin(i)*.12,{n:8,r:[0,i,0]});
  box(.2,.95,24,mat.white,19.4,.42,-2);box(.3,.07,24,mat.clayTop||mat.clay,19.4,.92,-2);
  const FX=13.3,FZ=-2.15;blob(FX,FZ,2.4,2.4,.95,.004);for(let i=0;i<13;i++){const a=i/13*6.283;add(new THREE.DodecahedronGeometry(.13+R()*.04),mat.stone,FX+Math.cos(a)*.52,.07,FZ+Math.sin(a)*.52,{r:[R()*3,R()*3,0]})}
  for(let i=0;i<6;i++)cyl(.045,.05,.72,mat.dark,FX+Math.cos(i*1.05)*.12,.27,FZ+Math.sin(i*1.05)*.12,{r:[Math.sin(i*1.05)*.85,0,-Math.cos(i*1.05)*.85+0]});
  {const ft=tex(64,128,(g,w,h)=>{g.filter='blur(5px)';const r=g.createLinearGradient(0,h,0,0);r.addColorStop(0,'#fff0b8');r.addColorStop(.4,'#ff9a2e');r.addColorStop(1,'rgba(160,20,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(32,8);g.bezierCurveTo(54,58,58,90,32,120);g.bezierCurveTo(6,90,10,58,32,8);g.fill()});mat.fire.map=ft;mat.fire.color.set('#fff');
    lights.flames=[0,1,2,3].map(i=>{const f=add(new THREE.PlaneGeometry(.62,1.05),mat.fire,FX+Math.cos(i*2)*.08,.66,FZ+Math.sin(i*2)*.08,{r:[0,i*.8+.4,0],c:false});f.receiveShadow=false;f.userData.live=true;return f})}
  const chair=(x,z,ry)=>{const g=group(x,0,z,ry);add(soft(.5,.05,.48,.02,.0,8),mat.moulded,0,.43,0,{p:g});add(soft(.5,.5,.05,.02,.0,8),mat.moulded,0,.72,-.24,{p:g,r:[-.16,0,0]});for(const a of[-1,1]){for(const b of[-1,1])cyl(.024,.02,.44,mat.moulded,a*.22,.21,b*.2,{p:g,r:[b*.08,0,-a*.08]});box(.05,.035,.46,mat.moulded,a*.27,.64,0,{p:g});cyl(.018,.018,.22,mat.moulded,a*.27,.53,.2,{p:g})}blob(x,z,.85,.85,.6,.004)};
  chair(FX+.2,FZ-1.75,.1);chair(FX+1.65,FZ-.75,-1.15);chair(FX+1.55,FZ+1.05,-2.15);
  {const g=group(15.6,0,-6,.35);for(const s of[-1,1]){for(const d of[-1,1])cyl(.035,.035,2.45,mat.blue,s*.95,1.17,d*.42,{p:g,r:[-d*.34,0,0]})}cyl(.035,.035,2.1,mat.blue,0,2.31,0,{p:g,r:[0,0,Math.PI/2]});const w=live(new THREE.Group());w.position.set(0,2.3,0);g.add(w);for(const s of[-1,1])for(const d of[-1,1])cyl(.012,.012,1.8,mat.steel,s*.55,-.9,d*.17,{p:w});box(1.2,.05,.42,mat.blue,0,-1.8,0,{p:w});box(1.2,.42,.04,mat.blue,0,-1.55,-.22,{p:w,r:[-.12,0,0]});lights.swing=w}
  // areca palms
  const PL=[];const palm=(x,z,h,n=9)=>{const lean=(R()-.5)*.5;const c=new THREE.CatmullRomCurve3([[x,0,z],[x+lean*.3,h*.5,z],[x+lean,h,z]].map(p=>new THREE.Vector3(...p)));add(new THREE.TubeGeometry(c,8,.055,7),mat.bush,0,0,0);
    for(let i=0;i<n;i++){const a=i/n*6.283+R()*.4,L=1.25+R()*.5,dx=Math.cos(a),dz=Math.sin(a);for(let k=1;k<13;k++){const t=k/12,px=x+lean+dx*L*t,py=h+.55*Math.sin(t*2.2)*L-.5*t*t*L,pz=z+dz*L*t;for(const s of[-1,1])PL.push([px,py,pz,-a+Math.PI/2+s*1.05,1.55+t*.55,.62*(1-t*.55)])}}};
  for(const[x,z,h]of[[17.2,-7.2,3],[17.8,-6.6,3.7],[18.3,-7.6,2.8],[17.6,3.4,3.2],[18.4,2.6,2.7],[16.7,4.3,3.6]])palm(x,z,h);
  {const s=new THREE.Shape();s.moveTo(-.06,0);s.quadraticCurveTo(-.12,.45,0,1);s.quadraticCurveTo(.12,.45,.06,0);const I=new THREE.InstancedMesh(new THREE.ShapeGeometry(s,3),mat.palm,PL.length),o=new THREE.Object3D(),c=new THREE.Color();PL.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,0,0);o.rotateY(q[3]);o.rotateX(q[4]);o.scale.setScalar(q[5]);o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,c.setHSL(.26+R()*.06,.4+R()*.2,.5+R()*.3))});I.castShadow=!mobile;scene.add(I)}
  for(const[x,z]of[[11.1,-4.5],[12.2,-5.1],[11.2,1.4],[12.4,2.1],[16.5,-4.3],[18.6,-.6],[18.5,-3.2]])plant(x,-.32,z,70,.2,.75,mat.leaf,false);
  // strings of lights on posts
  {const post=[[11,-5.6],[15,-7.4],[19,-5],[19.2,-.6],[18.6,3.4],[14.4,3.6]],B=[],W=[];for(const[x,z]of post)cyl(.03,.03,2.7,mat.black,x,1.3,z);for(let i=0;i<post.length-1;i++){const[a,b]=post[i],[c,d]=post[i+1],pts=[];for(let k=0;k<=16;k++){const t=k/16,y=2.6-.55*Math.sin(t*Math.PI);pts.push(new THREE.Vector3(lerp(a,c,t),y,lerp(b,d,t)));if(k&&k<16)B.push([lerp(a,c,t),y-.06,lerp(b,d,t)])}add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.008,4),mat.black,0,0,0,{c:false})}
    lights.bulb=new THREE.MeshBasicMaterial({color:'#ffc56b'});const I=new THREE.InstancedMesh(new THREE.SphereGeometry(.045,8,6),lights.bulb,B.length),o=new THREE.Object3D();B.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();I.setMatrixAt(i,o.matrix)});scene.add(I)}

  /* ---------- hills ---------- */
  const U={sky0:{value:new THREE.Color()},sky1:{value:new THREE.Color()},far:{value:new THREE.Color()},near:{value:new THREE.Color()},mist:{value:new THREE.Color()},glow:{value:new THREE.Color()},night:{value:0},mistA:{value:1},t:{value:0}};
  const hills=new THREE.Mesh(new THREE.CylinderGeometry(80,80,110,64,1,true),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform vec3 sky0,sky1,far,near,mist,glow;uniform float night,mistA,t;
    float h1(float n){return fract(sin(n*127.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    float fb(float x){return n1(x)*.5+n1(x*2.1+3.)*.27+n1(x*4.3+9.)*.14+n1(x*9.1)*.06;}
    void main(){float a=atan(p.z,p.x),y=p.y/80.;vec3 c=mix(sky1,sky0,smoothstep(0.,.5,y));
      float sa=a+.42;c+=glow*exp(-(sa*sa*7.+(y-.12)*(y-.12)*26.));
      vec2 sg=floor(vec2(a*190.,y*190.));float st=h1(sg.x*1.7+sg.y*57.3);c+=night*step(.9945,st)*smoothstep(.1,.35,y)*.75;
      for(int i=0;i<6;i++){float f=float(i),k=f/5.;float x=a*(2.2+f*1.3)+f*17.3;float ht=.17-f*.062+(fb(x+4.)-.5)*(.17-.012*f);
        if(i>3)ht+=(n1(a*(150.+f*40.))*.6+n1(a*420.)*.4)*.012*(f-2.);
        float w=.0016;float m=smoothstep(ht+w,ht-w,y);vec3 q=mix(far,near,k*k*.55+k*.45);
        float d=ht-y;q=mix(q,mist,clamp(mistA*smoothstep(0.,.13,d)*(1.-k*.72)*(.65+.35*n1(a*7.+f*5.+t*.03)),0.,1.));
        float lx=floor(a*260.),ly=floor(y*260.);q+=night*vec3(1.,.72,.35)*step(.988,h1(lx*3.1+ly*91.7+f))*step(2.5,f)*step(f,4.5)*step(.02,d)*.8;
        c=mix(c,q,m);}
      gl_FragColor=vec4(pow(max(c,0.),vec3(2.15))*mix(.82,1.35,night),1.);}`}));
  hills.position.set(6,1.5,-3);hills.renderOrder=-5;scene.add(hills);

  /* ---------- light ---------- */
  const hemi=new THREE.HemisphereLight('#fff','#5b6b58',1),sun=new THREE.DirectionalLight('#fff',3);scene.add(hemi,sun,sun.target);
  sun.position.set(19,11,-17);sun.target.position.set(3.2,0,-2.4);sun.castShadow=true;sun.shadow.mapSize.setScalar(shadow);Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:4,far:45});sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=4;
  const hall=new THREE.SpotLight('#ffd9ae',40,12,.85,.9,1.6);hall.position.set(-1.2,2.9,5.2);hall.target.position.set(.2,1.2,.6);scene.add(hall,hall.target);
  const pt=(c,x,y,z,d)=>{const l=new THREE.PointLight(c,0,d,1.7);l.position.set(x,y,z);scene.add(l);return l};
  // two lights travel with the visitor instead of six being computed everywhere
  const key=pt('#ffc27a',-.8,2.05,-2.75,9),fill=pt('#eaf3ff',0,1.8,-4.9,9);let place='living',lampI=6,fillI=1;
  const SPOT={living:[[-.8,2.05,-2.75],'#ffc27a',9,[0,1.8,-4.9],1],bedroom:[[6.6,2.3,-4.2],'#ffbf7a',8,[8.6,1.7,-1.3],1],garden:[[13.3,1.0,-2.15],'#ff8a35',13,[8.6,1.7,-1.3],.6]};
  function goPlace(n){if(n===place)return;place=n;const s=SPOT[n];key.position.set(...s[0]);key.color.set(s[1]);key.distance=s[2];fill.position.set(...s[3]);fillI=s[4]}

  const K=[ // morning, evening, night
    {sky0:'#8fb9cf',sky1:'#f3ead6',far:'#a4bcc0',near:'#21503c',mist:'#e8eee6',glow:'#6a4a20',sun:'#ffedcf',si:7,he:'#dfeaf0',hi:.26,env:.26,lamp:.5,bo:3.6,ex:.95,n:0,m:.95},
    {sky0:'#5f7f9c',sky1:'#f7b877',far:'#b98f86',near:'#24402f',mist:'#efc096',glow:'#a8521e',sun:'#ffb566',si:7,he:'#ffd6ae',hi:.16,env:.14,lamp:.85,bo:2,ex:.95,n:0,m:.8},
    {sky0:'#0c1b30',sky1:'#3a4a63',far:'#33465c',near:'#0b1a1a',mist:'#4b5f73',glow:'#1d1a26',sun:'#8fb0e0',si:.45,he:'#7f9ac0',hi:.12,env:.07,lamp:1.05,bo:.2,ex:1.1,n:1,m:.7}];
  const cA=new THREE.Color(),cB=new THREE.Color(),mx=(o,a,b,t)=>o.copy(cA.set(a)).lerp(cB.set(b),t);
  const raw=(o,a,b,t)=>{cA.set(a).convertLinearToSRGB();cB.set(b).convertLinearToSRGB();o.copy(cA).lerp(cB,t)};
  let lamps=1;
  function setTime(T){const i=Math.min(1,Math.floor(T)),f=T-i,a=K[i],b=K[i+1];for(const k of['sky0','sky1','far','near','mist','glow'])raw(U[k].value,a[k],b[k],f);
    U.night.value=lerp(a.n,b.n,f);U.mistA.value=lerp(a.m,b.m,f);mx(sun.color,a.sun,b.sun,f);sun.intensity=lerp(a.si,b.si,f);mx(hemi.color,a.he,b.he,f);hemi.intensity=lerp(a.hi,b.hi,f);scene.environmentIntensity=lerp(a.env,b.env,f);
    lamps=lerp(a.lamp,b.lamp,f);mat.shade.emissiveIntensity=lamps*1.15;lights.bulb.color.set('#ffb95c').multiplyScalar(.35+lamps*1.9);mat.fire.opacity=clamp(lamps*1.3-.3);if(place!=='garden')key.intensity=lamps*(place==='living'?7:6.5);fill.intensity=lerp(a.bo,b.bo,f)*fillI;renderer.toneMappingExposure=lerp(a.ex,b.ex,f)}

  /* ---------- air: dust, light shafts, steam ---------- */
  const DN=mobile?160:420,dp=new Float32Array(DN*3),ds=new Float32Array(DN);for(let i=0;i<DN;i++){const b=i%3===0;dp[i*3]=b?4+R()*5:-3+R()*6;dp[i*3+1]=.2+R()*2.5;dp[i*3+2]=b?-4.6+R()*5.6:-5.6+R()*8;ds[i]=R()}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('s',new THREE.BufferAttribute(ds,1));
  const dustM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:1}},vertexShader:'attribute float s;uniform float t;varying float a;void main(){vec3 p=position;p.x+=sin(t*.17+s*40.)*.22;p.y+=sin(t*.11+s*70.)*.18;p.z+=cos(t*.13+s*55.)*.2;vec4 m=modelViewMatrix*vec4(p,1.);a=(.35+.65*sin(t*.6+s*90.))*smoothstep(.3,1.4,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=(2.+s*5.)*3./max(.6,-m.z)*1.6;}',fragmentShader:'varying float a;uniform float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.86,.62)*k,max(0.,a)*smoothstep(.5,.0,d)*.55);}'});
  const dust=new THREE.Points(dg,dustM);dust.frustumCulled=false;scene.add(dust);
  const shaftT=tex(64,256,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'rgba(255,255,255,.9)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';const b=g.createLinearGradient(0,0,w,0);b.addColorStop(0,'rgba(0,0,0,0)');b.addColorStop(.5,'#000');b.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=b;g.fillRect(0,0,w,h)});
  const shaftM=new THREE.MeshBasicMaterial({map:shaftT,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,side:2,color:'#ffe2b4'});
  for(let i=0;i<5;i++){const m=add(new THREE.PlaneGeometry(1.15,5.4),shaftM,-2.1+i*.95-.9,1.05,-4.1,{r:[-.98,.0,-.38],c:false});m.receiveShadow=false}
  const steam=[0,1,2].map(i=>{const m=add(new THREE.PlaneGeometry(.1,.3),new THREE.MeshBasicMaterial({map:shaftT,transparent:true,opacity:.12,depthWrite:false,side:2}),[-1.56,-1.44,-1.5][i],.66,[-2.62,-2.53,-2.58][i],{c:false});m.receiveShadow=false;m.userData.live=true;m.rotation.z=Math.PI;return m});
  const air=(t)=>{dustM.uniforms.t.value=t;dustM.uniforms.k.value=lerp(1,.35,U.night.value);steam.forEach((m,i)=>{const f=(t*.22+i*.33)%1;m.position.y=.56+f*.2;m.material.opacity=.16*Math.sin(f*Math.PI);m.scale.x=1+f;m.rotation.y=Math.sin(t*.5+i)*.4})};

  /* ---------- camera walk ---------- */
  const keys=[[0,0,1.5,4.7,0,1.47,0],[.1,0,1.5,4.6,0,1.45,0],[.27,.5,1.55,2.9,-.5,1.2,-4],[.4,1.15,1.5,1.05,-1.0,1.0,-3.6],[.5,1.2,1.48,.75,-1.05,.98,-3.5],[.59,1.25,1.5,-.55,6,1.15,-2.4],[.67,3.95,1.52,-1.02,6.7,.95,-4.0],[.79,4.7,1.52,-.2,6.75,.86,-4.3],[.88,7.6,1.5,-1.15,13,1.2,-1.75],[1,10.15,1.5,-.75,14.6,.95,-2.75]];
  const P=new THREE.Vector3(),Q=new THREE.Vector3();
  function walk(p,out=P,tg=Q){let i=0;while(i<keys.length-2&&p>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],pr=keys[i-1]||a,nx=keys[i+2]||b,h=b[0]-a[0],t=clamp((p-a[0])/h),g=k=>{const s=(u,v)=>v[0]-u[0]?(v[k]-u[k])/(v[0]-u[0]):0;let m0=s(pr,b)*h,m1=s(a,nx)*h;const d=b[k]-a[k];if(d===0)m0=m1=0;else{const r=m0/d,q=m1/d;m0=r<0?0:Math.min(r,3)*d;m1=q<0?0:Math.min(q,3)*d}const t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1};
    out.set(g(1),g(2),g(3));tg.set(g(4),g(5),g(6));return out}
  const views={living:[1.1,1.5,.9,.42,-.12],bedroom:[4.7,1.5,-.2,-.5,-.14],garden:[10.3,1.5,-.6,-1.2,-.1]};

  let asp=1;
  let shadowKey='',OPEN=1;
  function shadows(k){if(k!==shadowKey){shadowKey=k;renderer.shadowMap.needsUpdate=true}}
  function flick(t){const f=.86+.1*Math.sin(t*9)+.07*Math.sin(t*23.7);if(place==='garden')key.intensity=clamp(lamps*1.25-.25)*34*f;fans.forEach(g=>{g.rotation.y=t*2.6});lights.swing.rotation.x=Math.sin(t*.9)*.07;lights.flames.forEach((e,i)=>{e.scale.set(1+.1*Math.sin(t*7+i),.85+.24*Math.sin(t*8.3+i*1.9),1)})}
  bake(scene);
  const api={
    views,scene,cam,setAspect:a=>{asp=a},
    // scripted walk
    walk(p,t,px=0,py=0){
      const dist=lerp(4,2,smooth(.1,.27,p));cam.fov=asp<.8?lerp(60,66,smooth(.1,.4,p)):asp<1.3?52:44;cam.aspect=asp;cam.updateProjectionMatrix();walk(p);
      cam.position.copy(P);cam.position.x+=px*.12;cam.position.y+=py*.06;cam.lookAt(Q);
      const half=Math.tan(cam.fov*Math.PI/360)*4*asp,an=clamp(half*1.12,1.15,3.5),o1=smooth(.035,.22,p),o2=smooth(.14,.34,p),o3=smooth(.62,.84,p),sw=p<.24?1-smooth(.1,.24,p)*.8:0;
      OPEN=o2;main.forEach((c,i)=>{c.visible=p<.45;c.position.x=(i?1:-1)*an;if(c.visible)c.set(o1,sw,an,t)});living.forEach(c=>c.set(o2));bed.forEach(c=>c.set(o3));
      hall.intensity=105*(1-smooth(.16,.42,p));
      goPlace(p<.62?'living':p<.865?'bedroom':'garden');setTime(p<.5?lerp(0,.25,p/.5):p<.76?lerp(.25,1,(p-.5)/.26):lerp(1,1.8,smooth(.78,.97,p)));
      U.t.value=t;flick(t);air(t);shaftM.opacity=.085*OPEN*(1-U.night.value);shadows('w'+Math.round(o2*30)+'-'+Math.round(o3*30)+(p<.45?Math.round(o1*24):''))},
    // stand in a room and look around
    look(room,yaw,pitch,open,T,t){
      const v=views[room];cam.fov=asp<1?66:58;cam.aspect=asp;cam.updateProjectionMatrix();cam.position.set(v[0],v[1],v[2]);const y=v[3]+yaw,p=v[4]+pitch;
      Q.set(v[0]-Math.sin(y)*Math.cos(p),v[1]+Math.sin(p),v[2]-Math.cos(y)*Math.cos(p));cam.lookAt(Q);
      main.forEach(c=>c.visible=false);OPEN=open;living.forEach(c=>c.set(open));bed.forEach(c=>c.set(open));goPlace(room);hall.intensity=10*clamp(1.4-T);setTime(T);U.t.value=t;flick(t);air(t);shaftM.opacity=.085*OPEN*(1-U.night.value);shadows('l'+Math.round(open*30))}
  };
  return api;
}
