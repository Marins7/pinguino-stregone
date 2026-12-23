// Giorno 24 (prova): il sentiero fino all'igloo e l'igloo in 3D, con i modelli fatti in Blender (room24.glb).
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';

export async function start(K){
const {makeJoy,creak,openNote,pengSVG,R}=K;
const DEG=Math.PI/180;
// stessa pianta dell'igloo degli altri giorni (vecchie coordinate: z verso il fondo)
const RD=2.2,DH=2.1,CZ=-1.45;
const domeR=y=>RD*Math.sqrt(Math.max(0,1-(y/DH)**2));
const wallT=(az,r)=>{const c=Math.cos(az);return -CZ*c+Math.sqrt(CZ*CZ*c*c-(CZ*CZ-r*r))};
const atAz=(azDeg,{inset=0,d=null,y=0}={})=>{const a=azDeg*DEG,t=d??wallT(a,domeR(y))-inset;return [t*Math.sin(a),y,CZ+t*Math.cos(a)]};
const W=p=>new THREE.Vector3(p[0],p[1],-p[2]);
// a distanza r dal centro, nella direzione del vecchio punto
const atR=(p,r)=>{const v=W(p);v.y=0;return v.normalize().multiplyScalar(r)};

// ---------- modelli ----------
const gltf=await new GLTFLoader().loadAsync('./room24.glb?v=6');
const LIB=gltf.scene;
LIB.traverse(o=>{if(o.isMesh){const m=o.material;if(m&&m.map)m.map.anisotropy=4}});
const model=(name)=>{const o=LIB.getObjectByName(name);if(!o)throw new Error('manca '+name);const c=o.clone(true);c.position.set(0,0,0);c.rotation.set(0,0,0);c.scale.set(1,1,1);return c};

// ---------- renderer ----------
const mob=matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,mob?1.5:2));
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const cv=renderer.domElement;cv.id='w24';cv.setAttribute('role','img');
cv.setAttribute('aria-label','Paesaggio innevato in 3D: un sentiero illuminato porta all\'igloo del pinguino stregone.');
document.body.append(cv);
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.04,400);scene.add(cam);
const fit=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?72:58;cam.updateProjectionMatrix()};
addEventListener('resize',fit);fit();

// riflessi per i metalli (senza, l'oro sembra nero): un piccolo ambiente caldo, solo sui materiali metallici
{const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.SphereGeometry(10,24,12),new THREE.MeshBasicMaterial({color:0x6f6a78,side:THREE.BackSide})));
 for(const [x,y,z,s,c] of [[4,6,3,2.6,0xfff1d6],[-5,3,-4,2,0xffc98a],[0,7,-2,2.2,0xffffff],[5,-1,-5,1.8,0x9db4e8]]){const m=new THREE.Mesh(new THREE.SphereGeometry(s,16,10),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(4)}));m.position.set(x,y,z);es.add(m)}
 const pm=new THREE.PMREMGenerator(renderer),env=pm.fromScene(es,.04).texture;pm.dispose();
 LIB.traverse(o=>{if(o.isMesh&&o.material.metalness>.25){o.material.envMap=env;o.material.envMapIntensity=.9}})}
// ---------- utilità ----------
const canvasTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t};
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,metalness:0,...o});
const basic=(color,o={})=>new THREE.MeshBasicMaterial({color,...o});
const mesh=(g,m,p,parent)=>{const x=new THREE.Mesh(g,m);if(p)x.position.set(...p);(parent||scene).add(x);return x};
const put=(name,p,parent,rotY=null,s=1)=>{const o=model(name);o.position.copy(p);o.rotation.y=rotY===null?Math.atan2(-p.x,-p.z):rotY;o.scale.setScalar(s);(parent||scene).add(o);return o};
const glowTex=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
const glow=(color,size,p,parent,op=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.set(size,size,1);s.position.set(...p);(parent||scene).add(s);return s};
const glowAt=(root,name,color,size,op=.8)=>{const pts=[];root.traverse(o=>{if(o.name.startsWith(name))pts.push(o)});return pts.map(o=>glow(color,size,[o.position.x,o.position.y,o.position.z],o.parent,op))};
const shadowTex=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(30,20,15,.6)');g.addColorStop(.6,'rgba(30,20,15,.25)');g.addColorStop(1,'rgba(30,20,15,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
const blob=(x,z,rx,rz,parent,op=1,rot=0)=>{const m=mesh(new THREE.PlaneGeometry(1,1),basic(0xffffff,{map:shadowTex,transparent:true,opacity:op,depthWrite:false}),[x,.014,z],parent);m.rotation.set(-Math.PI/2,0,rot);m.scale.set(rx*2,rz*2,1);return m};

// ================= FUORI =================
const sky=canvasTex(8,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#040a20');g.addColorStop(.35,'#0c1c48');g.addColorStop(.5,'#294884');g.addColorStop(.56,'#8ea8d4');g.addColorStop(1,'#cfdcf0');c.fillStyle=g;c.fillRect(0,0,w,h)});
const skyM=mesh(new THREE.SphereGeometry(300,32,16),basic(0xffffff,{map:sky,side:THREE.BackSide,fog:false,depthWrite:false}));skyM.renderOrder=-10;
{const N=800,P=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*Math.PI*2,e=(8+Math.random()*80)*DEG,r=280;P[i*3]=r*Math.cos(e)*Math.sin(a);P[i*3+1]=r*Math.sin(e);P[i*3+2]=r*Math.cos(e)*Math.cos(a)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 const st=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.5,sizeAttenuation:false,fog:false,transparent:true,opacity:.9,depthWrite:false}));st.renderOrder=-9;scene.add(st)}
const auroraTex=canvasTex(512,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(80,255,170,0)');g.addColorStop(.6,'rgba(80,255,170,.5)');g.addColorStop(1,'rgba(80,255,170,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
 const g2=c.createLinearGradient(0,0,w,0);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.15,'rgba(0,0,0,0)');g2.addColorStop(.85,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');c.globalCompositeOperation='destination-out';c.fillStyle=g2;c.fillRect(0,0,w,h)});
const auroras=[];
for(const [a,y,len,col] of [[200,70,260,0x66ffbb],[160,95,220,0x7fd9ff],[230,55,200,0xa07dff]]){const geo=new THREE.PlaneGeometry(len,40,40,1),p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/40)*25);
 const m=mesh(geo,basic(col,{map:auroraTex,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 m.position.set(Math.sin(a*DEG)*200,y,Math.cos(a*DEG)*200);m.lookAt(0,y,0);m.renderOrder=-8;auroras.push(m)}
{const moonT=canvasTex(256,256,(c)=>{const g=c.createRadialGradient(110,110,10,128,128,120);g.addColorStop(0,'#fffbe8');g.addColorStop(1,'#f0e2b0');c.fillStyle=g;c.beginPath();c.arc(128,128,120,0,7);c.fill();c.fillStyle='rgba(200,180,120,.35)';[[90,100,18],[160,150,24],[120,180,12],[170,80,10]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()})});
 const mp=new THREE.Vector3(-90,120,-200);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:moonT,fog:false,depthWrite:false}));s.scale.set(18,18,1);s.position.copy(mp);s.renderOrder=-7;scene.add(s);
 const g=glow(0xfff1c4,70,[mp.x,mp.y,mp.z],null,.35);g.material.fog=false;g.renderOrder=-7}
const snowTex=canvasTex(256,256,(c,w)=>{c.fillStyle='#eef4fb';c.fillRect(0,0,w,w);for(let i=0;i<900;i++){c.fillStyle=`rgba(${170+Math.random()*60|0},${190+Math.random()*50|0},230,${Math.random()*.16})`;c.fillRect(Math.random()*w,Math.random()*w,2+Math.random()*3,1+Math.random()*2)}},[40,40]);
const ground=mesh(new THREE.CircleGeometry(160,48),std(0xffffff,{map:snowTex,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.position.y=-.002;
for(let i=0;i<13;i++){const a=i/13*Math.PI*2+Math.random()*.2,d=60+Math.random()*25,h=16+Math.random()*16;const m=model('mountain');m.position.set(Math.sin(a)*d,-1,Math.cos(a)*d);m.scale.set(h*1.1,h,h*1.1);m.rotation.y=Math.random()*6;scene.add(m)}
for(let i=0;i<10;i++){const a=Math.random()*Math.PI*2,d=28+Math.random()*16;const m=mesh(new THREE.SphereGeometry(10+Math.random()*6,24,10,0,Math.PI*2,0,Math.PI/2),std(0xf2f6fc),[Math.sin(a)*d,-4,Math.cos(a)*d]);m.scale.y=.45}

// ---------- igloo, tunnel e porta (modelli Blender) ----------
const D0=atAz(-29),Dw=W(D0),aDoor=Math.atan2(Dw.x,Dw.z);
const n=new THREE.Vector3(Math.sin(aDoor),0,Math.cos(aDoor)),side=new THREE.Vector3(n.z,0,-n.x);
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
scene.add(model('igloo'));
blob(0,0,RD+1.4,RD+1.4,null,.35);
const TL=1.0,TI=.5;
const tunnel=model('tunnel');tunnel.position.copy(Dw).addScaledVector(n,-.15);tunnel.rotation.y=aDoor;scene.add(tunnel);
const doorPivot=new THREE.Group();doorPivot.position.set(-TI+.02,0,TL+.17);tunnel.add(doorPivot);
doorPivot.add(model('door'));
tunnel.updateMatrixWorld();
const doorLight=new THREE.PointLight(0xffb45a,0,6,1.6);doorLight.position.copy(tunnel.localToWorld(new THREE.Vector3(0,.8,.4)));scene.add(doorLight);
const doorGlow=glow(0xffc070,2.6,[0,.75,TL+.05],tunnel,0);

// ---------- sentiero con i lampioni ----------
const stopP=Dw.clone().addScaledVector(n,TL+1.35);
const P0=stopP.clone().addScaledVector(n,17).addScaledVector(side,5),P1=stopP.clone().addScaledVector(n,8).addScaledVector(side,-3.5);
const curve=new THREE.QuadraticBezierCurve3(P0,P1,stopP);
const PL=curve.getLength();
const sideAt=t=>{const tg=curve.getTangentAt(t);return new THREE.Vector3(tg.z,0,-tg.x).normalize()};
{const N=80,pos=[],idx=[],uv=[];for(let i=0;i<=N;i++){const t=i/N,p=curve.getPointAt(t),sd=sideAt(t),w=1.1-.3*t;
  pos.push(p.x+sd.x*w,.01,p.z+sd.z*w,p.x-sd.x*w,.01,p.z-sd.z*w);uv.push(0,t*12,1,t*12);if(i<N)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const pt=canvasTex(128,256,(c,w,h)=>{c.fillStyle='#c4d3e8';c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=`rgba(150,170,205,${Math.random()*.4})`;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,6,10,0,0,7);c.fill()}});pt.wrapT=THREE.RepeatWrapping;
 mesh(g,std(0xffffff,{map:pt,roughness:1,side:THREE.DoubleSide}));
 for(const sg of [1,-1]){const pts=[];for(let i=0;i<=N;i++){const t=i/N;pts.push(curve.getPointAt(t).addScaledVector(sideAt(t),sg*(1.15-.3*t)))}
  const tb=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.12,8),std(0xffffff,{roughness:.9}));tb.scale.y=.6}
 for(let i=0;i<6;i++){const t=.05+i*.17;for(const sg of [1,-1]){const q=curve.getPointAt(t).addScaledVector(sideAt(t),sg*(1.55-.3*t));
  const lp=model('lamppost');lp.position.copy(q);lp.rotation.y=Math.random()*3;scene.add(lp);glowAt(lp,'glow',0xffc46a,1.4,.85);
  const pool=blob(q.x,q.z,1,1,null,0);pool.material=basic(0xffd49a,{map:glowTex,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false})}}
}
{const pts=curve.getSpacedPoints(30);
 for(let i=0;i<46;i++){const a=Math.random()*Math.PI*2,d=6+Math.random()*24,x=Math.sin(a)*d,z=Math.cos(a)*d;
  if(Math.hypot(x,z)<RD+2.5||pts.some(p=>Math.hypot(p.x-x,p.z-z)<3))continue;
  const s=.9+Math.random()*1.4,t=model('pine');t.position.set(x,0,z);t.scale.setScalar(s);t.rotation.y=Math.random()*6;scene.add(t);blob(x,z,1.1*s,1.1*s,null,.45)}}
{const p=Dw.clone().addScaledVector(side,2.7).addScaledVector(n,.5);const t=model('xtree');t.position.copy(p);t.scale.setScalar(1.15);scene.add(t);glowAt(t,'glowpt',0xffe2a0,.22,.5);blob(p.x,p.z,1.1,1.1,null,.5)}

const SN=mob?500:900,snowP=new Float32Array(SN*3),snowV=new Float32Array(SN);
for(let i=0;i<SN;i++){snowP[i*3]=(Math.random()-.5)*40;snowP[i*3+1]=Math.random()*14;snowP[i*3+2]=(Math.random()-.5)*40;snowV[i]=.4+Math.random()*.6}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowP,3));
const flake=canvasTex(32,32,(c)=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32)});
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({size:.12,map:flake,transparent:true,depthWrite:false,color:0xffffff}));scene.add(snow);

// ================= DENTRO =================
const IN=new THREE.Group();IN.visible=false;scene.add(IN); // l'interno si accende quando si apre la porta
{const ft=canvasTex(512,512,(c,w)=>{c.fillStyle='#d9c3a3';c.fillRect(0,0,w,w);for(let i=0;i<8;i++){c.fillStyle=i%2?'#d2bb99':'#dcc7a8';c.fillRect(0,i*w/8,w,w/8-3);c.fillStyle='#b89c78';c.fillRect(0,i*w/8+w/8-3,w,3);c.fillRect(((i*137)%w),i*w/8,3,w/8)}},[3,3]);
 const f=mesh(new THREE.CircleGeometry(RD+.1,64),std(0xffffff,{map:ft,roughness:.8}),[0,.004,0],IN);f.rotation.x=-Math.PI/2}
const rug=(x,z,rx,rz,col,edge)=>{const t=canvasTex(256,256,(c)=>{c.fillStyle=edge;c.beginPath();c.ellipse(128,128,126,126,0,0,7);c.fill();c.fillStyle=col;c.beginPath();c.ellipse(128,128,112,112,0,0,7);c.fill();c.setLineDash([10,8]);c.strokeStyle=edge;c.lineWidth=4;c.beginPath();c.ellipse(128,128,96,96,0,0,7);c.stroke()});
 const m=mesh(new THREE.PlaneGeometry(rx*2,rz*2),std(0xffffff,{map:t,transparent:true,roughness:1}),[x,.012,z],IN);m.rotation.x=-Math.PI/2;return m};

const hemi=new THREE.HemisphereLight(0xa9c2ff,0xe8eef8,1.3);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xc8d8ff,1.0);moon.position.set(-40,60,-30);scene.add(moon);
const warm=new THREE.PointLight(0xfff0dc,0,8,1.2);warm.position.set(0,1.75,0);scene.add(warm);
const fireL=new THREE.PointLight(0xff8a3a,0,5,1.4);scene.add(fireL);

// posizioni (come negli altri giorni, un po' verso il centro perché la cupola ora ha spessore)
const FIREP=atR(atAz(-12.5),1.62),TREEP=atR(atAz(19),1.3),SOFAP=atR(atAz(34),1.45),BASKP=atR(atAz(46),1.7);
const DEER2=W(atAz(-21,{d:2.45})),DEER1=atR(atAz(-70),1.5),LANTP=atR(atAz(-21.5),1.8);
const TBL=new THREE.Vector3(0,0,.62),TY=.45,BEDP=W([0,0,-1.55]);
const fire=put('fireplace',FIREP,IN);
const flames=[];fire.traverse(o=>{if(o.isMesh&&o.name.startsWith('flame')){o.material=basic(o.material.color.clone(),{transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false});flames.push(o)}});
const fg=glow(0xff9a40,1.1,[0,.3,.3],fire,.9);
fire.updateMatrixWorld();fireL.position.copy(fire.localToWorld(new THREE.Vector3(0,.4,.6)));
blob(FIREP.x,FIREP.z,.65,.4,IN,.5,fire.rotation.y);
{const l=put('lantern',LANTP,IN);glowAt(l,'glow',0xffc46a,.55,.85)}
rug(DEER2.x,DEER2.z,.66,.46,'#b3202c','#ffc94a');
put('deerLie',DEER2,IN,Math.atan2(-DEER2.x,-DEER2.z)+.35);blob(DEER2.x,DEER2.z,.45,.45,IN,.45);
put('deerStand',DEER1,IN,Math.atan2(-DEER1.x,-DEER1.z)-.6);blob(DEER1.x,DEER1.z,.3,.45,IN,.5);
put('basket',BASKP,IN);blob(BASKP.x,BASKP.z,.26,.26,IN,.5);
{const t=put('xtree',TREEP,IN,null,.72);glowAt(t,'glowpt',0xffe2a0,.16,.55);blob(TREEP.x,TREEP.z,.65,.65,IN,.6)}
const giftC=[[0xd62839,0xffc94a],[0x1f7a4d,0xffffff],[0xf2a6c8,0xd62839],[0x4a7bd1,0xffd84a],[0x7b4fd6,0xffc94a]];
const gift=(p,s,k,parent,ry=0)=>{const g=model('gift');g.position.copy(p);g.scale.setScalar(s);g.rotation.y=ry;g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.name==='paper')o.material.color.setHex(giftC[k][0]);if(o.material.name==='ribbon')o.material.color.setHex(giftC[k][1])}});parent.add(g);return g};
{const ry=Math.atan2(-TREEP.x,-TREEP.z);[[.35,-.05,.22],[.55,.25,.17],[.05,.5,.2],[-.32,.42,.15],[-.45,.05,.18]].forEach(([x,z,s],k)=>{const v=new THREE.Vector3(x,0,z).applyAxisAngle(new THREE.Vector3(0,1,0),ry);gift(TREEP.clone().add(v),s,k,IN,x*3)})}
const NUTP=TREEP.clone().add(new THREE.Vector3(-.7,0,.15).applyAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-TREEP.x,-TREEP.z)));
const nut=put('nutcracker',NUTP,IN,null,1.1),nutShadow=blob(NUTP.x,NUTP.z,.14,.14,IN,.6);
put('sofa',SOFAP,IN);blob(SOFAP.x,SOFAP.z,.7,.42,IN,.55,Math.atan2(-SOFAP.x,-SOFAP.z));
rug(0,.5,1.05,.68,'#f1e8dc','#d8c9b5');
const table=put('table',TBL,IN,0);blob(TBL.x,TBL.z,.6,.6,IN,.45);
const ballset=model('ballset');ballset.position.set(0,TY,-.2);table.add(ballset);
let ball=null;ballset.traverse(o=>{if(o.isMesh&&o.name==='ball'){ball=o;o.material=new THREE.MeshStandardMaterial({color:0x9b74ff,emissive:0x4a22d0,emissiveIntensity:.6,roughness:.05,metalness:.1,transparent:true,opacity:.9})}});
glow(0xa07dff,.7,[0,TY+.19,-.2],table,.55);
for(const [x,z,r] of [[.27,-.22,.4],[-.29,.24,2]]){const m=model('mug');m.position.set(x,TY,z);m.rotation.y=r;table.add(m)}
gift(new THREE.Vector3(-.22,TY,-.05),.12,0,table,.4);gift(new THREE.Vector3(.18,TY,.14),.1,2,table,-.3);
{const p=W(atAz(8,{y:1.38,inset:.1}));const w=model('window');w.position.copy(p);w.rotation.order='YXZ';w.rotation.y=Math.atan2(-p.x,-p.z);w.rotation.x=.42;IN.add(w);
 const n2=canvasTex(256,256,(c,w2)=>{const gr=c.createLinearGradient(0,0,0,w2);gr.addColorStop(0,'#0b1a44');gr.addColorStop(1,'#2a4a86');c.fillStyle=gr;c.beginPath();c.arc(128,128,124,0,7);c.fill();c.fillStyle='#fff';for(let i=0;i<30;i++){c.globalAlpha=Math.random();c.fillRect(Math.random()*w2,Math.random()*w2*.7,2,2)}c.globalAlpha=1;c.fillStyle='#ffe7a3';c.beginPath();c.arc(160,80,26,0,7);c.fill();c.fillStyle='#16264f';c.beginPath();c.arc(172,72,22,0,7);c.fill()});
 mesh(new THREE.CircleGeometry(.21,32),basic(0xffffff,{map:n2}),[0,0,-.015],w)}
{const m=model('mistletoe');m.position.set(0,1.72,-.1);IN.add(m)}
const bulbs=[];
{const y=1.62,r=domeR(y)-.05,C=[0xff4d5e,0x4ac8ff,0xffd84a,0x5fe08a],sag=a=>y-.07*Math.sin(a*15)**2,pts=[];
 for(let i=0;i<=160;i++){const a=i/160*Math.PI*2;pts.push(new THREE.Vector3(Math.sin(a)*r,sag(a),Math.cos(a)*r))}
 mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),320,.005,4,true),basic(0x2f3446),null,IN);
 for(let i=0;i<30;i++){const a=(i+.5)/30*Math.PI*2;const b=model('bulb');b.position.set(Math.sin(a)*r,sag(a),Math.cos(a)*r);
  b.traverse(o=>{if(o.isMesh&&o.material.name==='bulbW'){o.material=o.material.clone();o.material.color.setHex(C[i%4]);o.material.emissive.setHex(C[i%4])}});IN.add(b);
  bulbs.push([glow(C[i%4],.22,[b.position.x,b.position.y-.05,b.position.z],IN,.6),i])}}
{const y=1.95,r=domeR(y)-.02,FC=[0xd62839,0x1f7a4d,0xffc94a,0xf4f9ff],N=36,pos=[],col=[],cc=new THREE.Color();
 for(let i=0;i<N;i++){const a1=i/N*Math.PI*2,a2=(i+.8)/N*Math.PI*2,am=(a1+a2)/2;cc.set(FC[i%4]);
  pos.push(Math.sin(a1)*r,y,Math.cos(a1)*r,Math.sin(a2)*r,y,Math.cos(a2)*r,Math.sin(am)*(r-.02),y-.14,Math.cos(am)*(r-.02));for(let k=0;k<3;k++)col.push(cc.r,cc.g,cc.b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8}),null,IN)}

// ---------- letto con il pinguino stregone che dorme ----------
const bed=put('bedset',BEDP,IN);blob(BEDP.x,BEDP.z,.95,.55,IN,.5,bed.rotation.y);
let blanket=null;bed.traverse(o=>{if(o.isMesh&&o.name.startsWith('blanket'))blanket=o});
{const ns=bed.getObjectByName('nightstand');if(ns)glow(0xffc46a,.9,[0,.6,0],ns,.8)}
const Zs=[];
{const zt=canvasTex(128,128,(c)=>{c.font="bold 100px 'Mountains of Christmas',Georgia,serif";c.textAlign='center';c.textBaseline='middle';c.lineWidth=10;c.strokeStyle='#3b2a8f';c.strokeText('z',64,64);c.fillStyle='#ffffff';c.fillText('z',64,64)});
 const zz=bed.getObjectByName('zz'),b=zz?zz.position:new THREE.Vector3(-.35,.85,0);
 for(let i=0;i<4;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:zt,transparent:true,opacity:0,depthWrite:false}));const sz=.06+i*.022;s.scale.set(sz,sz,1);bed.add(s);Zs.push({s,base:new THREE.Vector3(b.x+.04+i*.05,b.y+i*.065,b.z-.02*i),i})}}
{const fy=1.18,r=domeR(fy)-.12,xa=new THREE.Vector3(Math.cos(bed.rotation.y),0,-Math.sin(bed.rotation.y));
 const p=BEDP.clone().addScaledVector(xa,.3);p.y=0;p.normalize().multiplyScalar(r);p.y=fy;
 const fr=model('frame');fr.position.copy(p);fr.rotation.order='YXZ';fr.rotation.y=Math.atan2(-p.x,-p.z);fr.rotation.x=Math.atan(RD*(fy/DH/DH)/Math.sqrt(1-(fy/DH)**2));IN.add(fr);
 const pic=fr.getObjectByName('picture');const certTex=await certificate();
 mesh(new THREE.PlaneGeometry(.42,.56),std(0xffffff,{map:certTex,roughness:.8}),[0,0,0],pic||fr)}

async function certificate(){await document.fonts.ready;
 const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');
 x.fillStyle='#fbf4e2';x.fillRect(0,0,600,800);
 x.setLineDash([10,8]);x.strokeStyle='#c9a24a';x.lineWidth=3;x.strokeRect(30,30,540,740);x.setLineDash([]);
 x.textAlign='center';x.fillStyle='#8a1c2b';x.font="700 84px 'Mountains of Christmas',Georgia,serif";x.fillText('Certificato',300,130);
 x.font="700 58px 'Mountains of Christmas',Georgia,serif";x.fillText('di attestazione',300,195);
 x.strokeStyle='#c9a24a';x.lineWidth=3;x.beginPath();x.moveTo(150,222);x.lineTo(450,222);x.stroke();
 x.fillStyle='#2b2257';x.font="700 76px 'Mountains of Christmas',Georgia,serif";x.fillText('Asia Scialanca',300,300);
 x.fillStyle='#4a3b2a';x.font="800 36px Nunito,sans-serif";x.fillText('ha adottato un pinguino',300,352);
 try{const img=await pengSVG();x.drawImage(img,180,375,240,254)}catch(e){}
 x.fillStyle='#c8202f';x.beginPath();x.arc(470,680,44,0,7);x.fill();x.fillStyle='#ffd84a';x.font='bold 46px serif';x.fillText('★',470,696);
 x.fillStyle='#c8202f';x.beginPath();x.moveTo(445,715);x.lineTo(430,770);x.lineTo(455,755);x.lineTo(465,720);x.fill();x.beginPath();x.moveTo(495,715);x.lineTo(510,770);x.lineTo(485,755);x.lineTo(475,720);x.fill();
 x.strokeStyle='#4a3b2a';x.lineWidth=2;x.beginPath();x.moveTo(80,700);x.lineTo(330,700);x.stroke();x.fillStyle='#4a3b2a';x.font="italic 600 30px Georgia,serif";x.fillText('Il pinguino stregone',205,690);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

// ================= GIOCO =================
const lab=document.createElement('div');lab.id='seek';lab.textContent='Cerca il pinguino';document.body.append(lab);
lab.animate([{opacity:0,transform:'translate(-50%,-12px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:R?1:900,easing:'ease-out'});

// visuale col dito: morbida, un'intera larghezza dello schermo gira di circa 100°
let yaw=0,pitch=-.05,lookYaw=0,lookPitch=0,tYaw=0,tPitch=0;
const look={id:null,x:0,y:0,moved:0};
cv.style.touchAction='none';
cv.addEventListener('pointerdown',e=>{look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;look.moved=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==look.id)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);
 const k=1.75/Math.max(320,Math.min(innerWidth,900));tYaw+=dx*k;tPitch=Math.max(-.6,Math.min(.5,tPitch+dy*k*.8))});
const endLook=e=>{if(e.pointerId!==look.id)return;look.id=null;if(look.moved<10)tap(e)};
cv.addEventListener('pointerup',endLook);
cv.addEventListener('pointercancel',e=>{if(e.pointerId===look.id)look.id=null});
cv.addEventListener('lostpointercapture',e=>{if(e.pointerId===look.id)look.id=null});
const ray=new THREE.Raycaster();
let mode='walk',carried=false,pick=()=>{};
function tap(e){if(mode!=='inside')return;const v=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v,cam);
 const h=ray.intersectObject(nut,true);if(h.length&&h[0].distance<2.2)pick()}
cv.addEventListener('pointermove',e=>{if(mode!=='inside'||look.id!==null)return;const v=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v,cam);cv.style.cursor=!carried&&ray.intersectObject(nut,true).length?'pointer':''});

const pos=new THREE.Vector3();let eye=1.3,tPath=0;
const yawTo=d=>Math.atan2(-d.x,-d.z);
// trascinando il dito la scena segue il dito (come girare la testa nella direzione opposta)
const setView=()=>{cam.position.set(pos.x,eye,pos.z);cam.rotation.order='YXZ';cam.rotation.set(pitch+lookPitch,yaw+lookYaw,0)};
{const p=curve.getPointAt(0);pos.copy(p);yaw=yawTo(curve.getTangentAt(0))}
setView();

let J=makeJoy(),last=performance.now(),T=0,fireBase=0;
const ostacoli=[[TBL.x,TBL.z,.72],[TREEP.x,TREEP.z,.62],[SOFAP.x,SOFAP.z,.7],[FIREP.x,FIREP.z,.62],[DEER2.x,DEER2.z,.5],[DEER1.x,DEER1.z,.45],[BASKP.x,BASKP.z,.38]];
{const xa=new THREE.Vector3(Math.cos(bed.rotation.y),0,-Math.sin(bed.rotation.y));for(const k of [-.75,-.35,.05,.45])ostacoli.push([BEDP.x+xa.x*k,BEDP.z+xa.z*k,.55])}
let onDone=null,onExit=null,near=false,pickBusy=false;
// fumetto dello schiaccianoci, agganciato alla sua testa
const bub=document.createElement('div');bub.id='nutbub';bub.setAttribute('role','status');
Object.assign(bub.style,{position:'fixed',zIndex:150,left:0,top:0,display:'none',maxWidth:'min(70vw,300px)',padding:'10px 14px',background:'#fff',color:'#2b2257',borderRadius:'18px',font:"800 clamp(15px,4vw,19px)/1.25 Nunito,sans-serif",boxShadow:'0 6px 22px rgba(0,0,0,.35)',pointerEvents:'none',textAlign:'center',transform:'translate(-50%,calc(-100% - 14px))'});
const bubTail=document.createElement('div');Object.assign(bubTail.style,{position:'absolute',left:'50%',bottom:'-9px',width:'18px',height:'18px',background:'#fff',transform:'translateX(-50%) rotate(45deg)',borderRadius:'3px'});
const bubTxt=document.createElement('span');bub.append(bubTail,bubTxt);document.body.append(bub);
Object.defineProperty(bub,'textContent',{get:()=>bubTxt.textContent,set:v=>{bubTxt.textContent=v}});
const say=(t,ms)=>{bubTxt.textContent=t;bub.style.display='block';bub.animate([{opacity:0,scale:.85},{opacity:1,scale:1}],{duration:R?1:220,easing:'ease-out'});return ms?new Promise(ok=>setTimeout(()=>{bub.style.display='none';ok()},ms)):Promise.resolve()};
const bubArr=document.createElement('b');bubArr.style.cssText='color:#c8202f;margin:0 4px';bub.prepend(bubArr);
const placeBubble=()=>{if(bub.style.display==='none')return;const bw=bub.offsetWidth/2+8;
 if(nut.parent===cam){bubArr.textContent='';bubTail.style.display='';bub.style.left=Math.max(bw,innerWidth*.3)+'px';bub.style.top=innerHeight*.6+'px';return}
 const v=nut.getWorldPosition(new THREE.Vector3());v.y+=.9;const loc=cam.worldToLocal(v.clone());v.project(cam);
 let x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;
 const off=loc.z>0||x<20||x>innerWidth-20||y<60||y>innerHeight-40;
 bubArr.textContent=off?(loc.x<0?'◀':'▶'):'';bubTail.style.display=off?'none':'';
 if(off){x=loc.x<0?bw:innerWidth-bw;y=innerHeight*.42}
 bub.style.left=Math.max(bw,Math.min(innerWidth-bw,x))+'px';bub.style.top=Math.max(bub.offsetHeight+70,Math.min(innerHeight*.8,y))+'px';
 if(bubArr.textContent==='◀')bub.prepend(bubArr);else if(bubArr.textContent)bub.append(bubArr)};
const grab=document.createElement('button');grab.type='button';grab.textContent='Prendi lo schiaccianoci';
Object.assign(grab.style,{position:'fixed',zIndex:151,left:'50%',bottom:'calc(max(16px,3vh) + 150px)',transform:'translateX(-50%)',display:'none',whiteSpace:'nowrap',padding:'12px 22px',border:'0',borderRadius:'999px',background:'#c8202f',color:'#fff',font:"800 17px Nunito,sans-serif",boxShadow:'0 4px 16px rgba(0,0,0,.35)',cursor:'pointer'});
grab.onclick=()=>pick();document.body.append(grab);
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;
 if(snow.visible){const a=snowGeo.attributes.position.array;for(let i=0;i<SN;i++){a[i*3+1]-=snowV[i]*dt;a[i*3]+=Math.sin(T+i)*.08*dt;if(a[i*3+1]<0){a[i*3+1]=14;a[i*3]=pos.x+(Math.random()-.5)*40;a[i*3+2]=pos.z+(Math.random()-.5)*40}}snowGeo.attributes.position.needsUpdate=true}
 auroras.forEach((m,i)=>m.material.opacity=.4+.2*Math.sin(T*.4+i*2));
 if(IN.visible){flames.forEach((f,i)=>{f.scale.y=.8+.35*Math.abs(Math.sin(T*(7+i*1.7)+i));f.scale.x=f.scale.z=.9+.15*Math.sin(T*9+i)});fg.material.opacity=.75+.2*Math.sin(T*11);fireL.intensity=fireBase*(.85+.15*Math.sin(T*13)*Math.sin(T*7.3));
  bulbs.forEach(([g,i])=>{g.material.opacity=.3+.35*(.5+.5*Math.sin(T*2+i*1.3))});
  if(ball)ball.material.emissiveIntensity=.5+.25*Math.sin(T*2);
  if(blanket)blanket.scale.y=1.008+.008*Math.sin(T*1.7);
  for(const z of Zs){const ph=(T%3.2)/3.2,st=z.i*.12,u=Math.max(0,Math.min(1,(ph-st)/.5));
   z.s.position.set(z.base.x+u*.04,z.base.y+u*.05,z.base.z);z.s.material.opacity=ph<st?0:ph<st+.15?(ph-st)/.15:ph<.75?1:Math.max(0,1-(ph-.75)/.2)}
}
 const sm=1-Math.exp(-dt*14);lookYaw+=(tYaw-lookYaw)*sm;lookPitch+=(tPitch-lookPitch)*sm;
 const [jx,jy]=J?J.get():[0,0];
 if(mode==='walk'){if(Math.abs(jy)>.12)tPath=Math.min(1,Math.max(0,tPath-jy*3.8*dt/PL));
  const p=curve.getPointAt(tPath);pos.set(p.x,0,p.z);yaw+=angDiff(yawTo(curve.getTangentAt(Math.min(.999,tPath))),yaw)*Math.min(1,dt*4);
  if(Math.abs(jx)>.2)tYaw-=jx*1.4*dt;
  if(tPath>=1&&onDone){const f=onDone;onDone=null;f()}}
 else if(mode==='inside'){const mag=Math.hypot(jx,jy);if(mag>.12){const fw=-jy,st=jx,sp=1.8*dt,y=yaw+lookYaw;
   let nx=pos.x+(-Math.sin(y)*fw+Math.cos(y)*st)*sp,nz=pos.z+(-Math.cos(y)*fw-Math.sin(y)*st)*sp;
   for(let k=0;k<2;k++)for(const [ox,oz,r] of ostacoli){const dx=nx-ox,dz=nz-oz,d=Math.hypot(dx,dz);if(d<r&&d>0){nx=ox+dx/d*r;nz=oz+dz/d*r}}
   const rr=Math.hypot(nx,nz),RM=RD-.6;if(rr>RM){nx*=RM/rr;nz*=RM/rr}
   pos.x=nx;pos.z=nz}
  near=!carried&&Math.hypot(pos.x-NUTP.x,pos.z-NUTP.z)<1.45&&(()=>{const v=NUTP.clone();v.y=.5;v.project(cam);return v.z<1&&Math.abs(v.x)<.85&&Math.abs(v.y)<.9})();grab.style.display=near&&!pickBusy?'block':'none';
  if(carried&&Math.hypot(pos.x,pos.z)>RD-.75&&Math.abs(angDiff(Math.atan2(pos.x,pos.z),aDoor))<.3&&onExit){const f=onExit;onExit=null;f()}}
 if(carried&&nut.parent===cam)nut.position.y=-.47+.012*Math.sin(T*6)*(J&&Math.hypot(...J.get())>.12?1:0);
 placeBubble();
 setView();renderer.render(scene,cam);requestAnimationFrame(frame)}
window.__p24={get carried(){return carried},get nutW(){return nut.getWorldPosition(new THREE.Vector3())},exitP(){return Dw.clone().addScaledVector(n,-.65)},nutXY(){const v=nut.getWorldPosition(new THREE.Vector3());v.y+=.4;v.project(cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z]},get bubble(){return bub.style.display!=='none'?bub.textContent:''},get mode(){return mode},get t(){return tPath},get pos(){return pos},info(){return renderer.info.render}};
requestAnimationFrame(frame);

await new Promise(r=>onDone=r);
J.remove();J=null;lab.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).finished.then(()=>lab.remove());
mode='door';
const ease=u=>u*u*(3-2*u);
const tween=(ms,f)=>new Promise(ok=>{const a=performance.now();const st=n=>{const u=Math.min(1,(n-a)/ms);f(ease(u));if(u<1)requestAnimationFrame(st);else ok()};requestAnimationFrame(st)});
{const y0=yaw,y1=yawTo(n.clone().negate()),l0=tYaw,p0=tPitch;await tween(R?1:650,u=>{yaw=y0+angDiff(y1,y0)*u;tYaw=l0*(1-u);tPitch=p0*(1-u)});tYaw=tPitch=0}
await new Promise(r=>setTimeout(r,R?1:200));
creak();IN.visible=true;
await tween(R?1:1500,u=>{const k=u<.25?u/.25*.15:.15+(u-.25)/.75*.85;doorPivot.rotation.y=-k*1.85;doorLight.intensity=u*3;doorGlow.material.opacity=u*.9});
mode='enter';
const inside=W(atAz(-29,{inset:.95})),aimP=new THREE.Vector3(BEDP.x*.6,0,BEDP.z*.6);
{const a=pos.clone(),b=Dw.clone().addScaledVector(n,.9),c=Dw.clone().addScaledVector(n,-.25);
 await tween(R?1:1200,u=>{pos.lerpVectors(a,b,u);eye=1.3-.25*u;hemi.intensity=1.3-.5*u});
 await tween(R?1:900,u=>{pos.lerpVectors(b,c,u);fireBase=u*1.8;warm.intensity=u*.35;hemi.color.lerpColors(new THREE.Color(0xa9c2ff),new THREE.Color(0xf2f6ff),u);hemi.groundColor.lerpColors(new THREE.Color(0xe8eef8),new THREE.Color(0xd6dde8),u);hemi.intensity=.8+.45*u;moon.intensity=1-u;doorLight.intensity=3*(1-u);snow.visible=u<.6});
 const y0=yaw,y1=yawTo(aimP.clone().sub(inside));
 await tween(R?1:1200,u=>{pos.lerpVectors(c,inside,u);eye=1.05;yaw=y0+angDiff(y1,y0)*u})}
mode='inside';
const tip=document.createElement('div');tip.id='seek';tip.style.fontSize='clamp(22px,6vw,36px)';Object.assign(tip.style,{whiteSpace:'normal',width:'min(84vw,640px)',textAlign:'center',top:'max(64px,4%)'});
tip.textContent='Shhh... il pinguino stregone dorme.';document.body.append(tip);setTimeout(()=>tip.animate([{opacity:1},{opacity:0}],{duration:800,fill:'forwards'}).finished.then(()=>tip.remove()),3500);
J=makeJoy();
const hint=document.createElement('div');hint.id='lookhint';hint.textContent='Trascina il dito per guardarti intorno';document.body.append(hint);setTimeout(()=>hint.animate([{opacity:1},{opacity:0}],{duration:800,fill:'forwards'}).finished.then(()=>hint.remove()),6000);
// lo schiaccianoci chiama sottovoce
let called=false;
(async()=>{await new Promise(r=>setTimeout(r,R?1:1800));if(carried)return;await say('Ps... psss...',R?1:1600);if(carried)return;
 await new Promise(r=>setTimeout(r,250));if(carried)return;await say('Ehi! Aiutami!',R?1:1500);if(carried)return;
 await new Promise(r=>setTimeout(r,200));if(carried)return;say('Tirami fuori da qui! Il pinguino stregone mi ha intrappolato!');called=true})();
await new Promise(ok=>{pick=()=>{if(carried||mode!=='inside')return;ok()}});
pickBusy=true;grab.style.display='none';carried=true;bub.style.display='none';
// lo prende in mano
{const w0=nut.getWorldPosition(new THREE.Vector3());IN.remove(nut);nutShadow.visible=false;scene.add(nut);nut.position.copy(w0);
 const q0=nut.quaternion.clone(),s0=nut.scale.x;
 await tween(R?1:600,u=>{const tgt=cam.localToWorld(new THREE.Vector3(-.2,-.47,-.78));nut.position.lerpVectors(w0,tgt,u);nut.position.y+=Math.sin(u*Math.PI)*.25;nut.scale.setScalar(s0+(.5-s0)*u)});
 scene.remove(nut);cam.add(nut);nut.position.set(-.2,-.47,-.78);nut.rotation.set(0,.35,0);nut.scale.setScalar(.5)}
say('Grazie! Ora portami fuori... piano, senza svegliarlo!',R?1:3200);
const t2=document.createElement('div');t2.id='lookhint';t2.textContent='Portalo fuori dall\'igloo';document.body.append(t2);
await new Promise(ok=>onExit=ok);
// esce dall'igloo
mode='exit';J.remove();J=null;t2.remove();bub.style.display='none';
{const a=pos.clone(),c=Dw.clone().addScaledVector(n,-.25),b=Dw.clone().addScaledVector(n,.9),y0=yaw+lookYaw,y1=yawTo(n);tYaw=lookYaw=0;
 await tween(R?1:900,u=>{pos.lerpVectors(a,c,u);yaw=y0+angDiff(y1,y0)*u;tPitch=lookPitch*(1-u)});
 await tween(R?1:1100,u=>{pos.lerpVectors(c,b,u);eye=1.05+.25*u;fireBase=1.8*(1-u);warm.intensity=.35*(1-u);hemi.color.lerpColors(new THREE.Color(0xf2f6ff),new THREE.Color(0xa9c2ff),u);hemi.groundColor.lerpColors(new THREE.Color(0xd6dde8),new THREE.Color(0xe8eef8),u);hemi.intensity=1.25-.45*u;moon.intensity=u;snow.visible=u>.3});
 const e=stopP.clone().addScaledVector(n,.6);await tween(R?1:1000,u=>{pos.lerpVectors(b,e,u);hemi.intensity=.8+.5*u})}
// lo appoggia sulla neve
{cam.remove(nut);scene.add(nut);const g=pos.clone().addScaledVector(n,1.15);g.y=0;nut.scale.setScalar(1.1);nut.position.copy(g);nut.rotation.set(0,Math.atan2(-n.x,-n.z),0);
 blob(g.x,g.z,.16,.16,null,.5);
 await tween(R?1:500,u=>{tPitch=-.28*u});
 for(let i=0;i<3&&!R;i++){await tween(180,u=>{nut.position.y=Math.sin(u*Math.PI)*.12})}}
mode='done';
await say('Sono libero! Grazie Asia!',R?1:3500);
const fin=document.createElement('div');fin.id='seek';fin.textContent='Lo schiaccianoci è libero!';document.body.append(fin);
fin.animate([{opacity:0},{opacity:1}],{duration:R?1:900,fill:'forwards'});
}
