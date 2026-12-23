// Giorno 24: il sentiero fino all'igloo e l'igloo in 3D, con i modelli fatti in Blender (room24.glb).
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';

export async function start(K){
const {makeJoy,creak,pengSVG,R,MUS,play}=K;
const DEG=Math.PI/180;
// stessa pianta dell'igloo degli altri giorni (vecchie coordinate: z verso il fondo)
const RD=2.7,DH=2.25,CZ=-1.45;
const domeR=y=>RD*Math.sqrt(Math.max(0,1-(y/DH)**2));
const wallT=(az,r)=>{const c=Math.cos(az);return -CZ*c+Math.sqrt(CZ*CZ*c*c-(CZ*CZ-r*r))};
const atAz=(azDeg,{inset=0,d=null,y=0}={})=>{const a=azDeg*DEG,t=d??wallT(a,domeR(y))-inset;return [t*Math.sin(a),y,CZ+t*Math.cos(a)]};
const W=p=>new THREE.Vector3(p[0],p[1],-p[2]);
// a distanza r dal centro, nella direzione del vecchio punto
const atR=(p,r)=>{const v=W(p);v.y=0;return v.normalize().multiplyScalar(r)};

// ---------- modelli ----------
const gltf=await new GLTFLoader().loadAsync('./room24.glb?v=9');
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
let fovOver=0;
const fit=()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=fovOver||(innerWidth<innerHeight?72:58);cam.updateProjectionMatrix()};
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
const lunaV=[];
{const moonT=canvasTex(256,256,(c)=>{const g=c.createRadialGradient(110,110,10,128,128,120);g.addColorStop(0,'#fffbe8');g.addColorStop(1,'#f0e2b0');c.fillStyle=g;c.beginPath();c.arc(128,128,120,0,7);c.fill();c.fillStyle='rgba(200,180,120,.35)';[[90,100,18],[160,150,24],[120,180,12],[170,80,10]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()})});
 const mp=new THREE.Vector3(-90,120,-200);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:moonT,fog:false,depthWrite:false}));s.scale.set(18,18,1);s.position.copy(mp);s.renderOrder=-7;scene.add(s);lunaV.push(s);
 const g=glow(0xfff1c4,70,[mp.x,mp.y,mp.z],null,.35);g.material.fog=false;g.renderOrder=-7;lunaV.push(g)}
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
const tunnel=model('tunnel');tunnel.position.copy(Dw).addScaledVector(n,-.29);tunnel.rotation.y=aDoor;scene.add(tunnel);
// fascia di ghiaccio tra tunnel e cupola: chiude la fessura che si vedeva guardando in su
{const b=mesh(new THREE.CylinderGeometry(.63,.63,.5,28,1,true,-Math.PI/2,Math.PI),std(0x9db4d6,{side:THREE.DoubleSide}),[0,.8,.2],tunnel);b.rotation.x=Math.PI/2;b.rotation.order='XYZ';b.scale.z=-1}
const doorPivot=new THREE.Group();doorPivot.position.set(-TI+.02,0,TL+.17);tunnel.add(doorPivot);
doorPivot.add(model('door'));
tunnel.updateMatrixWorld();
const doorLight=new THREE.PointLight(0xffb45a,0,6,1.6);doorLight.position.copy(tunnel.localToWorld(new THREE.Vector3(0,.8,.4)));scene.add(doorLight);
const doorGlow=glow(0xffc070,2.6,[0,.75,TL+.05],tunnel,0);

// ---------- sentiero con i lampioni ----------
const stopP=Dw.clone().addScaledVector(n,TL+1.35);
const P0=stopP.clone().addScaledVector(n,17).addScaledVector(side,6),P1=stopP.clone().addScaledVector(n,8.5);
const curve=new THREE.QuadraticBezierCurve3(P0,P1,stopP);
const PL=curve.getLength();
const sideAt=t=>{const tg=curve.getTangentAt(t);return new THREE.Vector3(tg.z,0,-tg.x).normalize()};
{const N=80,X=16,pos=[],idx=[],uv=[],S=[];
 // il sentiero segue la curva e poi prosegue dritto fin dentro la soglia, stringendosi alla misura dell'arco
 for(let i=0;i<=N;i++){const t=i/N;S.push([curve.getPointAt(t),sideAt(t),1.1-.3*t,.01])}
 const e0=stopP,e1=Dw.clone().addScaledVector(n,TL-.1),sd1=sideAt(1);
 for(let i=1;i<=X;i++){const u=i/X,k=u*u*(3-2*u);S.push([e0.clone().lerp(e1,u),sd1,.8-.27*k,.01+.03*k])}
 let L=0;S.forEach(([p,sd,w,y],i)=>{if(i)L+=p.distanceTo(S[i-1][0]);pos.push(p.x+sd.x*w,y,p.z+sd.z*w,p.x-sd.x*w,y,p.z-sd.z*w);uv.push(0,L*.6,1,L*.6);if(i<S.length-1)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const pt=canvasTex(128,256,(c,w,h)=>{c.fillStyle='#c4d3e8';c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=`rgba(150,170,205,${Math.random()*.4})`;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,6,10,0,0,7);c.fill()}});pt.wrapT=THREE.RepeatWrapping;
 mesh(g,std(0xffffff,{map:pt,roughness:1,side:THREE.DoubleSide}));
 // argini di neve morbidi, che si appoggiano ai fianchi del tunnel
 for(const sg of [1,-1]){const pts=S.filter((_,i)=>i%2===0||i>N).map(([p,sd,w],i,a)=>{const v=p.clone().addScaledVector(sd,sg*(w+.05+(i>a.length-9?.14*(1-(a.length-1-i)/9):0)));return v});
  const tb=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),130,.15,10),std(0xffffff,{roughness:.9}));tb.scale.y=.75}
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
const PA=(g,r)=>new THREE.Vector3(Math.sin(g*DEG)*r,0,-Math.cos(g*DEG)*r); // angolo e distanza dal centro
const FIREP=PA(-11,2.08),TREEP=PA(42,1.82),SOFAP=PA(75,1.97),BASKP=PA(101,2.33);
const DEER2=new THREE.Vector3(1.38,0,.72),DEER1=PA(-98,1.95),LANTP=PA(-30,2.3);
const TBL=new THREE.Vector3(0,0,.5),TY=.45,BEDP=W([0,0,-2.02]);
const fire=put('fireplace',FIREP,IN);
const flames=[];fire.traverse(o=>{if(o.isMesh&&o.name.startsWith('flame')){o.material=basic(o.material.color.clone(),{transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false});flames.push(o)}});
const fg=glow(0xff9a40,1.1,[0,.3,.3],fire,.9);
fire.updateMatrixWorld();fireL.position.copy(fire.localToWorld(new THREE.Vector3(0,.4,.6)));
blob(FIREP.x,FIREP.z,.65,.4,IN,.5,fire.rotation.y);
{const l=put('lantern',LANTP,IN);glowAt(l,'glow',0xffc46a,.55,.85)}
{const g=rug(DEER2.x,DEER2.z,.66,.46,'#b3202c','#ffc94a');g.position.y=.022;g.renderOrder=1}
const deerB=put('deerLie',DEER2,IN,Math.atan2(-DEER2.x,-DEER2.z)-.35);const deerBs=blob(DEER2.x,DEER2.z,.45,.45,IN,.45);
const deerA=put('deerStand',DEER1,IN,Math.atan2(-DEER1.x,-DEER1.z)-.6);const deerAs=blob(DEER1.x,DEER1.z,.3,.45,IN,.5);
put('basket',BASKP,IN);blob(BASKP.x,BASKP.z,.26,.26,IN,.5);
{const t=put('xtree',TREEP,IN,null,.72);glowAt(t,'glowpt',0xffe2a0,.16,.55);blob(TREEP.x,TREEP.z,.65,.65,IN,.6)}
const giftC=[[0xd62839,0xffc94a],[0x1f7a4d,0xffffff],[0xf2a6c8,0xd62839],[0x4a7bd1,0xffd84a],[0x7b4fd6,0xffc94a]];
const gift=(p,s,k,parent,ry=0)=>{const g=model('gift');g.position.copy(p);g.scale.setScalar(s);g.rotation.y=ry;g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.name==='paper')o.material.color.setHex(giftC[k][0]);if(o.material.name==='ribbon')o.material.color.setHex(giftC[k][1])}});parent.add(g);return g};
{const ry=Math.atan2(-TREEP.x,-TREEP.z);[[.35,-.05,.22],[.55,.25,.17],[.05,.5,.2],[-.32,.42,.15],[-.45,.05,.18]].forEach(([x,z,s],k)=>{const v=new THREE.Vector3(x,0,z).applyAxisAngle(new THREE.Vector3(0,1,0),ry);gift(TREEP.clone().add(v),s,k,IN,x*3)})}
const NUTP=TREEP.clone().add(new THREE.Vector3(-.86,0,.12).applyAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-TREEP.x,-TREEP.z)));
const nut=put('nutcracker',NUTP,IN,null,1.1),nutShadow=blob(NUTP.x,NUTP.z,.14,.14,IN,.6);
put('sofa',SOFAP,IN);blob(SOFAP.x,SOFAP.z,.7,.42,IN,.55,Math.atan2(-SOFAP.x,-SOFAP.z));
rug(0,.45,1.12,.8,'#f1e8dc','#d8c9b5');
const tavolo=put('table',TBL,IN,0);tavolo.scale.set(1.22,1,1.22);const table=new THREE.Group();table.position.copy(TBL);IN.add(table);blob(TBL.x,TBL.z,.6,.6,IN,.45);
const ballset=model('ballset');ballset.position.set(0,TY,-.2);table.add(ballset);
let ball=null;ballset.traverse(o=>{if(o.isMesh&&o.name==='ball'){ball=o;o.material=new THREE.MeshStandardMaterial({color:0x9b74ff,emissive:0x4a22d0,emissiveIntensity:.6,roughness:.05,metalness:.1,transparent:true,opacity:.9})}});
glow(0xa07dff,.7,[0,TY+.19,-.2],table,.55);
for(const [x,z,r] of [[.38,-.16,.4],[-.36,.24,2]]){const m=model('mug');m.position.set(x,TY,z);m.rotation.y=r;table.add(m)}
gift(new THREE.Vector3(-.06,TY,.27),.12,0,table,.4);gift(new THREE.Vector3(.26,TY,.22),.1,2,table,-.3);
// tazza a forma di omino di pan di zenzero e bacchetta magica
const tea=model('gingerMug');tea.position.set(-.37,TY,-.16);tea.rotation.y=-2.55;tea.scale.setScalar(1.1);table.add(tea);
const teaLiq=[];tea.traverse(o=>{if(o.isMesh&&o.material.name==='tea')teaLiq.push(o)});
const steam=[0,1,2].map(i=>{const g=glow(0xffffff,.08,[0,.2,0],tea,0);g.material.blending=THREE.NormalBlending;return g});
const wand=model('wand');wand.position.set(-.06,TY+.014,-.44);wand.rotation.set(0,.12,-Math.PI/2);table.add(wand);
const wandTip=wand.getObjectByName('tip'),wandGlow=glow(0xffe08a,.2,[0,0,0],wandTip,.25);
{const p=W(atAz(8,{y:1.38,inset:.1}));const w=model('window');w.position.copy(p);w.rotation.order='YXZ';w.rotation.y=Math.atan2(-p.x,-p.z);w.rotation.x=.42;IN.add(w);
 const n2=canvasTex(256,256,(c,w2)=>{const gr=c.createLinearGradient(0,0,0,w2);gr.addColorStop(0,'#0b1a44');gr.addColorStop(1,'#2a4a86');c.fillStyle=gr;c.beginPath();c.arc(128,128,124,0,7);c.fill();c.fillStyle='#fff';for(let i=0;i<30;i++){c.globalAlpha=Math.random();c.fillRect(Math.random()*w2,Math.random()*w2*.7,2,2)}c.globalAlpha=1;c.fillStyle='#ffe7a3';c.beginPath();c.arc(160,80,26,0,7);c.fill();c.fillStyle='#16264f';c.beginPath();c.arc(172,72,22,0,7);c.fill()});
 mesh(new THREE.CircleGeometry(.21,32),basic(0xffffff,{map:n2}),[0,0,-.015],w)}
{const m=model('mistletoe');m.position.set(0,1.87,-.1);IN.add(m)}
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
// il pinguino stregone sta in un gruppo a parte, cosi' puo' svegliarsi e tirarsi su
const pengP=new THREE.Group();pengP.position.set(-.06,.5,.01);bed.add(pengP);const pengT=new THREE.Group();pengP.add(pengT);const pengM=model('penguinBed');pengM.position.set(.06,-.5,-.01);pengT.add(pengM);
// si gira nel sonno attorno all'asse del corpo: 0 = verso la stanza, 1 = verso il muro
const pengAsse=new THREE.Vector3(-Math.cos(.8),Math.sin(.8),0);let giroP=0;const giraP=u=>{giroP=u;pengT.quaternion.setFromAxisAngle(pengAsse,-1.9*u);pengT.position.y=.03*Math.sin(u*Math.PI)};
const lids=[],open=[];pengM.traverse(o=>{if(!o.isMesh)return;const m=o.material.name;if(m==='lidLine')lids.push(o);if(m.startsWith('eyeOpen')){open.push(o);o.visible=false}});let asleep=true;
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

// ---------- slitta con le rennette (aspetta fuori, compare solo durante la fuga) ----------
// movimento delle zampe e delle braccia: la forma resta una sola, si piega (morph)
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const morph=(root,fns)=>root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry=o.geometry.clone(),p=g.attributes.position;
 g.morphAttributes.position=fns.map(f=>{const a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=f(p.getX(i),p.getY(i),p.getZ(i));a[i*3]=v[0];a[i*3+1]=v[1];a[i*3+2]=v[2]}return new THREE.BufferAttribute(a,3)});g.morphTargetsRelative=true;o.updateMorphTargets()});
const infl=(root,k,v)=>root.traverse(o=>{if(o.morphTargetInfluences)o.morphTargetInfluences[k]=v});
const swing=(y,z,py,pz,a)=>{const dy=y-py,dz=z-pz,c=Math.cos(a),q=Math.sin(a);return [dy*c+dz*q-dy,dz*c-dy*q-dz]};
const legF=(x,y,z)=>{const w=smooth(.35,.22,y);if(!w||z>.2)return [0,0,0];const fr=z>-.02,[dy,dz]=swing(y,z,.35,fr?.09:-.16,(fr?.75:-.75));return [0,dy*w,dz*w]};
const nutArm=a=>(x,y,z)=>{const q0=Math.sign(x),ax=Math.abs(x),th=.104+.02*smooth(.345,.29,y),w=smooth(th-.005,th+.005,ax)*smooth(-.012,.03,(ax-.1)*.581-(y-.405)*.814);if(!w)return [0,0,0];const dx=ax-.1,dy=y-.405,c=Math.cos(a*w),q=Math.sin(a*w);return [q0*(dx*c-dy*q-dx),dx*q+dy*c-dy,0]};
const nutLeg=(x,y,z)=>{const w=smooth(.225,.18,y);if(!w)return [0,0,0];const [dy,dz]=swing(y,z,.22,0,.6*Math.sign(x));return [0,dy*w,dz*w]};
// nella corsa le braccia oscillano avanti e indietro, alternate alle gambe
const nutRun=(x,y,z)=>{const ax=Math.abs(x),th=.104+.02*smooth(.345,.29,y),w=smooth(th-.005,th+.005,ax)*smooth(-.012,.03,(ax-.1)*.581-(y-.405)*.814);if(!w)return [0,0,0];const [dy,dz]=swing(y,z,.405,0,-.75*Math.sign(x)*w);return [0,dy,dz]};
morph(nut,[nutArm(.76),nutLeg,nutArm(1.53),nutArm(2.3),nutRun]);
// braccia: 0 = giu', 1 = in alto; passa per pose intermedie vere, cosi' non si schiacciano
const arms=k=>{const p=Math.max(0,Math.min(1,k))*3;infl(nut,0,Math.max(0,1-Math.abs(p-1)));infl(nut,2,Math.max(0,1-Math.abs(p-2)));infl(nut,3,Math.max(0,p-2))};
const sl=model('sleigh');sl.visible=false;scene.add(sl);sl.rotation.order='YXZ';
const slS=Dw.clone().addScaledVector(n,4.1),slYaw=Math.atan2(n.x,n.z);sl.position.copy(slS);sl.rotation.y=slYaw;
const team=[-1,1].map(s=>{const d=model('deerStand');d.scale.setScalar(1.12);d.position.set(s*.36,0,2.15);morph(d,[legF]);sl.add(d);return d});
{const lm=std(0x5a3018,{roughness:.6});for(const s of [-1,1])for(const e of [-1,1]){const a=new THREE.Vector3(s*.12+e*.03,.84,.72),b=new THREE.Vector3(s*.36+e*.12,.55,2.2);
 mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,a.clone().lerp(b,.5).add(new THREE.Vector3(0,-.12,0)),b),16,.008,6),lm,null,sl)}}
const slShadow=blob(slS.x,slS.z,1.1,1.6,null,.0);
const seat=new THREE.Vector3(0,1.3,-.42),nutSeat=new THREE.Vector3(.24,.4,.56);

// ---------- scintille ----------
const SP=300,spP=new Float32Array(SP*3).fill(-999),spC=new Float32Array(SP*3),spV=[],spG=new THREE.BufferGeometry();for(let i=0;i<SP;i++)spV.push({l:0,m:1,v:new THREE.Vector3(),c:new THREE.Color(),g:0});
spG.setAttribute('position',new THREE.BufferAttribute(spP,3));spG.setAttribute('color',new THREE.BufferAttribute(spC,3));
const spM=new THREE.Points(spG,new THREE.PointsMaterial({size:.075,map:glowTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));spM.frustumCulled=false;scene.add(spM);let spI=0;
const SCOL=[0xffe08a,0xfff6d8,0xb79bff,0x8fe3ff,0xffa8d8];
const spark=(p,v,life=.9,g=-.4,c)=>{const i=spI=(spI+1)%SP,s=spV[i];s.l=s.m=life;s.v.copy(v);s.g=g;s.c.setHex(c??SCOL[Math.random()*5|0]);spP[i*3]=p.x;spP[i*3+1]=p.y;spP[i*3+2]=p.z};
const rnd=k=>new THREE.Vector3((Math.random()-.5)*k,(Math.random()-.5)*k,(Math.random()-.5)*k);
const stepSparks=dt=>{for(let i=0;i<SP;i++){const s=spV[i];if(s.l<=0)continue;s.l-=dt;if(s.l<=0){spP[i*3+1]=-999;spC[i*3]=spC[i*3+1]=spC[i*3+2]=0;continue}
  s.v.y+=s.g*dt;spP[i*3]+=s.v.x*dt;spP[i*3+1]+=s.v.y*dt;spP[i*3+2]+=s.v.z*dt;const k=Math.min(1,s.l/s.m*1.6);spC[i*3]=s.c.r*k;spC[i*3+1]=s.c.g*k;spC[i*3+2]=s.c.b*k}
 spG.attributes.position.needsUpdate=spG.attributes.color.needsUpdate=true};
const magicL=new THREE.PointLight(0xffe2a0,0,4,1.5);scene.add(magicL);
const emoji=(draw)=>canvasTex(128,128,draw);
const heartT=emoji(c=>{c.fillStyle='#ff5c7a';c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.moveTo(64,108);c.bezierCurveTo(4,66,20,16,64,42);c.bezierCurveTo(108,16,124,66,64,108);c.stroke();c.fill()});
const bangT=emoji(c=>{c.font="900 118px Nunito,sans-serif";c.textAlign='center';c.textBaseline='middle';c.lineWidth=16;c.lineJoin='round';c.strokeStyle='#fff';c.strokeText('!',64,68);c.fillStyle='#d62839';c.fillText('!',64,68)});

// ---------- suoni (con lo stesso volume e tasto muto del sito) ----------
const tone=(f,at,d,v=.06,type='sine')=>{const c=MUS&&MUS.ctx;if(!c||c.state!=='running'||!MUS.on)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(MUS.m);o.start(t);o.stop(t+d+.02)};
const sfx={magic:()=>[784,988,1175,1568,1976,2349].forEach((f,i)=>{tone(f,i*.09,.7,.05);tone(f*2,i*.09+.03,.4,.02)}),pick:()=>[880,1320].forEach((f,i)=>tone(f,i*.08,.35,.05)),bells:()=>{for(let i=0;i<4;i++){tone(2093,i*.16,.22,.03,'triangle');tone(2637,i*.16+.02,.2,.02,'triangle')}},love:()=>[659,784,988].forEach((f,i)=>tone(f,i*.1,.45,.045)),sip:()=>[330,392].forEach((f,i)=>tone(f,i*.18,.3,.04)),alarm:()=>[196,185,175].forEach((f,i)=>tone(f,i*.16,.3,.07,'sawtooth')),step:()=>tone(520+Math.random()*60,0,.06,.03,'triangle')};

// ================= GIOCO =================
const lab=document.createElement('div');lab.id='seek';lab.textContent='Cerca il pinguino';lab.style.opacity=0;document.body.append(lab);
// la scritta arriva solo quando si vede gia' il paesaggio
const cerca=()=>setTimeout(()=>{if(mode==='walk')lab.animate([{opacity:0,transform:'translate(-50%,-12px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:R?1:900,easing:'ease-out',fill:'forwards'})},R?300:1100);

// visuale col dito: morbida, un'intera larghezza dello schermo gira di circa 100°
let mode='walk',yaw=0,pitch=-.05,lookYaw=0,lookPitch=0,tYaw=0,tPitch=0,cut=false;
const look={id:null,x:0,y:0,moved:0,t:-9,v:0};
// levetta filtrata: parte e si ferma in modo morbido (sx,sy) e gira la visuale con un'accelerazione graduale (giro)
let sx=0,sy=0,giro=0;
const curva=v=>{const a=Math.max(0,Math.abs(v)-.1)/.9;return Math.sign(v)*Math.pow(Math.min(1,a),1.2)};
cv.style.touchAction='none';
cv.addEventListener('pointerdown',e=>{look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;look.moved=0;look.v=0;look.ts=e.timeStamp;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==look.id)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);if(cut)return;
 // come nei giochi: lo sguardo va dove va il dito
 const k=2.1/Math.max(320,Math.min(innerWidth,900));tYaw-=dx*k;tPitch=Math.max(-.6,Math.min(.5,tPitch-dy*k*.7));look.t=performance.now();
 const dtm=Math.max(8,e.timeStamp-(look.ts||0));look.ts=e.timeStamp;look.v=look.v*.6+(-dx*k/dtm*1000)*.4});
const endLook=e=>{if(e.pointerId!==look.id)return;look.id=null;if(look.moved<10||e.timeStamp-(look.ts||0)>70)look.v=0;look.v=Math.max(-3.5,Math.min(3.5,look.v));if(look.moved<10)tap(e)};
cv.addEventListener('pointerup',endLook);
cv.addEventListener('pointercancel',e=>{if(e.pointerId===look.id)look.id=null});
cv.addEventListener('lostpointercapture',e=>{if(e.pointerId===look.id)look.id=null});

const pos=new THREE.Vector3();let eye=1.3,tPath=0;
const yawTo=d=>Math.atan2(-d.x,-d.z);
const setView=()=>{if(mode==='sky')return;cam.position.set(pos.x,eye,pos.z);cam.rotation.order='YXZ';cam.rotation.set(pitch+lookPitch,yaw+lookYaw,0)};
{const p=curve.getPointAt(0);pos.copy(p);yaw=yawTo(curve.getTangentAt(0))}
setView();
const ease=u=>u*u*(3-2*u);
const tween=(ms,f,e=ease)=>new Promise(ok=>{const a=performance.now();ms=R?1:ms;const st=n=>{const u=Math.max(0,Math.min(1,(n-a)/ms));f(e(u),u);if(u<1)requestAnimationFrame(st);else ok()};requestAnimationFrame(st)});
const pause=ms=>new Promise(r=>setTimeout(r,R?1:ms));
const V2=(x,z)=>new THREE.Vector3(x,0,z);
const wpos=(o,h=0)=>o.localToWorld(new THREE.Vector3(0,h,0));
// gira la testa verso un punto
const lookTo=(p,ms=600)=>{const a=yaw+lookYaw;yaw=a;tYaw=lookYaw=0;const d=p.clone().sub(cam.position),b=yawTo(d),p0=lookPitch,p1=Math.max(-.7,Math.min(.5,Math.atan2(d.y,Math.hypot(d.x,d.z))-pitch));tPitch=lookPitch;
 return tween(ms,u=>{yaw=a+angDiff(b,a)*u;tPitch=lookPitch=p0+(p1-p0)*u})};

let J=makeJoy(),last=performance.now(),T=0,fireBase=0;
const ostacoli=[[TBL.x,TBL.z,.83],[TREEP.x,TREEP.z,.62],[SOFAP.x,SOFAP.z,.7],[FIREP.x,FIREP.z,.62],[DEER2.x,DEER2.z,.5],[DEER1.x,DEER1.z,.45],[BASKP.x,BASKP.z,.38],[NUTP.x,NUTP.z,.32]];
{const xa=new THREE.Vector3(Math.cos(bed.rotation.y),0,-Math.sin(bed.rotation.y));for(const k of [-.75,-.35,.05,.45])ostacoli.push([BEDP.x+xa.x*k,BEDP.z+xa.z*k,.55])}
let onDone=null;

// fumetto, agganciato a chi parla
const bub=document.createElement('div');bub.id='nutbub';bub.setAttribute('role','status');
Object.assign(bub.style,{position:'fixed',zIndex:150,left:0,top:0,display:'none',width:'max-content',maxWidth:'min(66vw,260px)',padding:'8px 12px',background:'#fff',color:'#2b2257',borderRadius:'18px',font:"700 clamp(13px,3.6vw,16px)/1.3 Nunito,sans-serif",boxShadow:'0 6px 22px rgba(0,0,0,.35)',pointerEvents:'none',textAlign:'center',transform:'translate(-50%,calc(-100% - 14px))'});
const bubTail=document.createElement('div');Object.assign(bubTail.style,{position:'absolute',left:'50%',bottom:'-9px',width:'18px',height:'18px',background:'#fff',transform:'translateX(-50%) rotate(45deg)',borderRadius:'3px'});
const bubTxt=document.createElement('span');bubTxt.style.position='relative';bub.append(bubTail,bubTxt);document.body.append(bub);
let bubO=nut,bubH=.85,skip=null;
// resta il tempo di leggere; un tocco lo manda avanti
const say=async(t,o=nut,h=.85,ms=1300+t.length*52)=>{bubO=o;bubH=h;bubTxt.textContent=t;bub.style.display='block';bub.animate([{opacity:0,scale:.85},{opacity:1,scale:1}],{duration:R?1:220,easing:'ease-out'});
 await new Promise(ok=>{const id=setTimeout(ok,R?250:ms);setTimeout(()=>{skip=()=>{clearTimeout(id);ok()}},450)});skip=null;bub.style.display='none'};
const placeBubble=()=>{if(bub.style.display==='none')return;const bw=bub.offsetWidth/2+8,v=wpos(bubO,bubH),loc=cam.worldToLocal(v.clone());v.project(cam);
 let x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;const off=loc.z>0||x<-40||x>innerWidth+40;if(off){x=loc.x<0?bw:innerWidth-bw;y=innerHeight*.42}
 const L=Math.max(bw,Math.min(innerWidth-bw,x));bubTail.style.display=off?'none':'';bubTail.style.left=Math.max(22,Math.min(bub.offsetWidth-22,bub.offsetWidth/2+x-L))+'px';
 bub.style.left=L+'px';bub.style.top=Math.max(bub.offsetHeight+70,Math.min(innerHeight*.72,y))+'px'};
// scritta in alto
let tipEl=null;
const tip=(t,ms=3800)=>{if(tipEl)tipEl.remove();const e=tipEl=document.createElement('div');e.id='seek';Object.assign(e.style,{fontSize:'clamp(17px,4.4vw,24px)',whiteSpace:'normal',width:'min(82vw,640px)',textAlign:'center',top:'max(64px,4%)',textShadow:'0 0 3px #1b1550,0 1px 3px #1b1550,0 2px 14px rgba(27,21,80,.95),0 0 26px rgba(27,21,80,.7)'});e.textContent=t;document.body.append(e);
 e.animate([{opacity:0},{opacity:1}],{duration:R?1:350});if(ms)setTimeout(()=>e.animate([{opacity:1},{opacity:0}],{duration:R?1:600,fill:'forwards'}).finished.then(()=>e.remove()),ms);return e};
const grab=document.createElement('button');grab.type='button';grab.id='azione';
Object.assign(grab.style,{position:'fixed',zIndex:149,left:0,top:0,transform:'translate(-50%,-100%)',opacity:0,visibility:'hidden',transition:'opacity .25s',whiteSpace:'nowrap',padding:'12px 10px',border:'0',background:'none',color:'#fff',font:"700 13px/1 Nunito,sans-serif",letterSpacing:'.01em',textShadow:'0 0 3px #1b1550,0 1px 3px #1b1550,0 0 10px rgba(27,21,80,.9)',cursor:'pointer'});
const etich=it=>{const l=it&&it.lab();if(!l){grab.style.opacity=0;grab.style.visibility='hidden';return}
 if(grab.textContent!==l)grab.textContent=l;const v=wpos(it.a||it.o,it.top).project(cam),w=grab.offsetWidth/2+6;grab.style.left=Math.max(w,Math.min(innerWidth-w,(v.x+1)/2*innerWidth))+'px';grab.style.top=Math.max(142,Math.min(innerHeight*.74,(1-v.y)/2*innerHeight))+'px';grab.style.visibility='visible';grab.style.opacity=1};
document.body.append(grab);

// ---------- cose con cui si puo' interagire ----------
let mosso=false,stage=0,busy=false,awake=false,held=false,target=null; // stage: 0 esplora, 1 cerca la bacchetta, 2 incantesimo
const nod=async(d,sleep)=>{const y=d.rotation.y;for(let i=0;i<2;i++)await tween(420,u=>{const k=Math.sin(u*Math.PI);d.scale.set(1+.035*k,1-.05*k,1+.02*k);if(!sleep)d.rotation.y=y+.12*k*(i?-1:1);d.rotation.z=.05*k*(i?1:-1)});d.scale.setScalar(1);d.rotation.set(0,y,0)};
const hearts=(o,h)=>{for(let i=0;i<6;i++)setTimeout(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:heartT,transparent:true,depthWrite:false,opacity:0}));const b=wpos(o,h).add(rnd(.3));s.position.copy(b);scene.add(s);const z=.07+Math.random()*.05;
  tween(1300,(_,u)=>{s.position.set(b.x+Math.sin(u*7+i)*.05,b.y+u*.45,b.z);s.scale.setScalar(z*Math.min(1,u*5));s.material.opacity=Math.min(1,u*6)*(1-smooth(.6,1,u))}).then(()=>{scene.remove(s);s.material.dispose()})},R?0:i*130)};
let strokes=0;
const pet=(d,sleep)=>async()=>{sfx.love();sfx.bells();hearts(d,sleep?.42:.85);await nod(d,sleep);tip(sleep?'Sospira felice... e continua a dormire':['Che morbida! Le piacciono le coccole','Ancora coccole!','È la rennetta più felice del Polo Nord'][strokes++%3],2600)};
const drink=async()=>{const p0=tea.position.clone(),r0=tea.rotation.clone(),w0=tea.getWorldPosition(new THREE.Vector3());
 const q0=tea.getWorldQuaternion(new THREE.Quaternion()),e=new THREE.Quaternion(),tq=new THREE.Quaternion();scene.attach(tea);
 const go=(ms,a,b,f)=>tween(ms,(u,l)=>{const g=cam.localToWorld(new THREE.Vector3(0,-.17+.055*f(u),-.36+.06*f(u)));tea.position.lerpVectors(a||g,b||g,u);if(!a)tea.position.copy(g);
  tq.copy(cam.quaternion).multiply(e.setFromEuler(new THREE.Euler(f(u)*.95,0,0)));tea.quaternion.copy(a?q0.clone().slerp(tq,u):b?tq.clone().slerp(q0,u):tq)});
 await go(650,w0,null,()=>0);sfx.sip();await go(1700,null,null,u=>Math.sin(u*Math.PI));
 const g=tea.position.clone();await go(650,g,w0,()=>0);table.attach(tea);tea.position.copy(p0);tea.rotation.copy(r0);tip('Mmm... tisana allo zenzero e cannella. Che buona!',3000)};
const pHead=new THREE.Object3D();pHead.position.set(-.31,.82,.02);pengM.add(pHead);
// se lo tocchi mugugna e si gira dall'altra parte
const mugugna=async()=>{[165,147,131].forEach((f,i)=>tone(f,i*.22,.5,.07,'triangle'));const a=giroP,b=a<.5?1:0;await Promise.all([say('Mmm...',pHead,.3,1700),pause(250).then(()=>tween(1200,u=>giraP(a+(b-a)*u)))])};
const talk=async()=>{await lookTo(wpos(nut,.5),600);
 if(stage===0){await say('Psss... ehi, tu! Il pinguino stregone mi ha immobilizzato: non riesco più a muovermi!');await say('E ha imprigionato il mio fratello gemello dentro un pacco con sopra un pinguino! Dobbiamo andare a recuperarlo!');await say('Sul tavolo c\'è la sua bacchetta magica: fammi un incantesimo, così torno a muovermi e partiamo con la slitta!');stage=1;tip('Prendi la bacchetta magica dal tavolo',4200)}
 else await say('La bacchetta è sul tavolo... presto, prima che si svegli!')};
const takeWand=async()=>{sfx.pick();const w0=wand.getWorldPosition(new THREE.Vector3()),q0=wand.getWorldQuaternion(new THREE.Quaternion());scene.attach(wand);const h=new THREE.Vector3(.095,-.25,-.45),hq=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.55,0,.3)),q=new THREE.Quaternion();
 await tween(700,u=>{wand.position.lerpVectors(w0,cam.localToWorld(h.clone()),u);wand.position.y+=Math.sin(u*Math.PI)*.1;wand.quaternion.copy(q0).slerp(q.copy(cam.quaternion).multiply(hq),u);if(Math.random()<.6)spark(wpos(wandTip),rnd(.3),.7)});
 cam.attach(wand);wand.position.copy(h);wand.quaternion.copy(hq);wand.scale.setScalar(.85);held=true;stage=2;tip('Ora tocca lo schiaccianoci con la bacchetta',4200)};
const nutLook=()=>{const d=cam.position.clone().sub(nut.position);return Math.atan2(d.x,d.z)};
const spell=async()=>{cut=true;stage=3;await lookTo(wpos(nut,.45),500);sfx.magic();
 const h=wand.position.clone(),r=wand.rotation.clone(),hit=wpos(nut,.45);
 await tween(1700,(_,u)=>{const k=Math.sin(Math.min(1,u*1.25)*Math.PI);wand.position.set(h.x-.05*Math.sin(u*14)*k,h.y+.1*k+.04*Math.cos(u*14)*k,h.z-.06*k);wand.rotation.set(r.x-.35*k,r.y,r.z+.35*Math.sin(u*14)*k);wandGlow.material.opacity=.4+.6*k;wandGlow.scale.setScalar(.2+.25*k);
  const t=wpos(wandTip);for(let i=0;i<2;i++)spark(t,hit.clone().sub(t).multiplyScalar(1.5).add(rnd(.35)),.65,0);
  if(u>.3)for(let i=0;i<2;i++){const a=u*26+i*3.1,y=(u-.3)/.7;spark(new THREE.Vector3(nut.position.x+Math.cos(a)*.24,.05+y*.95,nut.position.z+Math.sin(a)*.24),new THREE.Vector3(0,.12,0),.8,0)}
  magicL.position.copy(hit);magicL.intensity=3*u},x=>x);
 wand.position.copy(h);wand.rotation.copy(r);wandGlow.scale.setScalar(.2);wandGlow.material.opacity=.3;
 for(let i=0;i<70;i++)spark(hit,rnd(2.6),1.1,-1);[1047,1319,1568,2093].forEach(f=>tone(f,0,1.2,.04));
 // torna a muoversi: si scuote, alza le braccia e saltella
 tween(900,u=>{magicL.intensity=3*(1-u)});const y0=nut.rotation.y;await tween(500,(_,u)=>{nut.rotation.z=.12*Math.sin(u*26)*(1-u)},x=>x);nut.rotation.z=0;
 const y1=nutLook();awake=true;play&&play('nut'); // parte la sua marcia

 for(let i=0;i<3;i++)await tween(330,(e,u)=>{nut.position.y=Math.sin(u*Math.PI)*.14;nut.rotation.y=y0+angDiff(y1,y0)*Math.min(1,(i+e)/2);arms(i===0?e:i===1?1:1-e);infl(nut,1,Math.sin(u*Math.PI*2)*.6)});
 nut.position.y=0;arms(0);infl(nut,1,0);await say('Mi muovo di nuovo! Grazie, Asia! E ora andiamo a salvare mio fratello!');await wake()};

// ---------- il pinguino si sveglia e si scappa ----------
const wake=async()=>{etich(null);if(J){J.remove();J=null}mode='cut';sfx.alarm();{const a=wand.position.clone();tween(600,u=>wand.position.set(a.x+.035*u,a.y-.075*u,a.z))}
 // le rennette intanto sono corse fuori ad attaccarsi alla slitta
 for(const o of [deerA,deerB,deerAs,deerBs])o.visible=false;sl.visible=true;slShadow.material.opacity=.4;
 await lookTo(wpos(pHead,0),750);asleep=false;
 const b=new THREE.Sprite(new THREE.SpriteMaterial({map:bangT,transparent:true,depthWrite:false}));b.position.set(.12,.33,.1);b.scale.setScalar(.01);pHead.add(b);
 lids.forEach(o=>o.visible=false);open.forEach(o=>o.visible=true);
 tween(260,u=>b.scale.setScalar(.01+.27*u));const g0=giroP;await tween(520,(_,u)=>{const k=1-Math.pow(1-u,3);if(g0)giraP(g0*(1-k));pengP.rotation.z=-.42*k;pengP.position.y=.5+.06*k+Math.sin(u*Math.PI)*.07},x=>x);
 let on=true;(async()=>{while(on)await tween(170,(_,u)=>{pengP.rotation.x=.045*Math.sin(u*Math.PI*2)})})();
 await say('Chi va là!?',pHead,.3,2300);on=false;
 await run()};
// luci: 0 = dentro, 1 = fuori
const cIn=[new THREE.Color(0xf2f6ff),new THREE.Color(0xd6dde8)],cOut=[new THREE.Color(0xa9c2ff),new THREE.Color(0xe8eef8)];
const setOut=k=>{fireBase=1.8*(1-k);warm.intensity=.35*(1-k);hemi.color.lerpColors(cIn[0],cOut[0],k);hemi.groundColor.lerpColors(cIn[1],cOut[1],k);hemi.intensity=1.25+.05*k;moon.intensity=k;doorLight.intensity=3*k;snow.visible=k>.35};
const outK=()=>smooth(-.25,.95,(pos.x-Dw.x)*n.x+(pos.z-Dw.z)*n.z);
const inside=W(atAz(-29,{inset:.95}));
const run=async()=>{await lookTo(wpos(nut,.5),520);tween(900,(_,u)=>arms(.8*Math.sin(u*Math.PI)),x=>x).then(()=>arms(0));say('SCAPPA! Corri, la slitta ci aspetta fuori!',nut,.85,1700);await pause(1100);
 const gate=[inside.clone(),Dw.clone().addScaledVector(n,-.2),Dw.clone().addScaledVector(n,1.2)],up=slS.clone().addScaledVector(n,-1.35);
 // lo schiaccianoci corre davanti a passetti
 const nc=new THREE.CatmullRomCurve3([nut.position.clone(),V2(-.35,-.55),...gate,up.clone().addScaledVector(side,.55),slS.clone().addScaledVector(side,.75).addScaledVector(n,.3)],false,'centripetal');
 const nl=nc.getLength(),nt=nl/2.9*1000;let steps=0;nutShadow.visible=false;
 const nr=tween(nt,(_,u)=>{const p=nc.getPointAt(u),t=nc.getTangentAt(Math.min(.999,u)),w=u*nl*3.4;nut.position.set(p.x,Math.abs(Math.sin(w*1.5))*.05,p.z);nut.rotation.y=Math.atan2(t.x,t.z);nut.rotation.z=.07*Math.sin(w*1.5);infl(nut,1,Math.sin(w*3));infl(nut,4,Math.sin(w*3));if((w/1.05|0)>steps){steps++;sfx.step()}},u=>u<.12?u*u/.12*.5+u*.0:u-.06+.06*smooth(.12,1,u));
 // noi dietro, in un solo movimento
 await pause(550);
 const via=[pos.clone()];if(pos.z>.05)via.push(V2(pos.x>=0?.85:-.85,-.12));if(pos.x>-.2)via.push(V2(-.35,-.38));
 const cc=new THREE.CatmullRomCurve3([...via,...gate,up],false,'centripetal'),cl=cc.getLength(),y0=yaw+lookYaw,p0=lookPitch,e0=eye;yaw=y0;tYaw=lookYaw=0;
 await tween(cl/2.35*1000,(u,l)=>{const p=cc.getPointAt(u),t=cc.getTangentAt(Math.min(.999,u+.05*(1-u)));pos.set(p.x,0,p.z);const g=yawTo(t);yaw=y0+angDiff(g,y0)*smooth(0,.16,l);if(l>=.16)yaw=g;const k=outK();setOut(k);eye=e0+(1.3-e0)*k;tPitch=lookPitch=p0*(1-smooth(0,.3,l))+(-.1)*smooth(.5,.9,l)});
 await nr;infl(nut,1,0);infl(nut,4,0);nut.rotation.z=0;IN.visible=false;
 // porta chiusa alle spalle, si sale
 tween(500,u=>{doorPivot.rotation.y=-1.85*(1-u);doorLight.intensity=3*(1-u);doorGlow.material.opacity=.9*(1-u)});
 const n0=nut.position.clone(),q0=nut.rotation.y;sfx.bells();
 await tween(620,(u)=>{nut.position.lerpVectors(n0,sl.localToWorld(nutSeat.clone()),u);nut.position.y+=Math.sin(u*Math.PI)*.45;nut.rotation.y=q0+angDiff(slYaw+Math.PI-.2,q0)*u;arms(.6*Math.sin(u*Math.PI))});arms(0);
 sl.attach(nut);const c0=pos.clone(),ce=eye,s1=sl.localToWorld(seat.clone()),yy=yaw,gy=yawTo(n);
 await tween(1000,u=>{pos.lerpVectors(c0,s1,u);eye=ce+(s1.y-ce)*u+Math.sin(u*Math.PI)*.3;yaw=yy+angDiff(gy,yy)*u;tPitch=lookPitch=-.1*(1-u)});
 if(held){cam.remove(wand);held=false}
 await say('Tieniti forte! Andiamo a recuperare mio fratello: si vola!',nut,.85,2000);await fly()};

// ---------- il volo ----------
let gallop=0,presto=false;
const fly=async()=>{mode='fly';cut=false;sfx.bells();const mh=new THREE.Vector3(-90,0,-200).normalize(),P=(a,b,y)=>slS.clone().addScaledVector(n,a).addScaledVector(side,b).setY(y),Q=(t,y)=>curve.getPointAt(t).setY(y);
 const c=new THREE.CatmullRomCurve3([slS.clone(),Q(.8,0),Q(.68,.15),Q(.54,1.6),Q(.38,4.6),P(23,5,9.5),P(29,19,13),P(18,33,15.5),P(0,34,17),P(-17,21,18.5),P(-19,3,20),mh.clone().multiplyScalar(14).setY(24),mh.clone().multiplyScalar(42).setY(35),mh.clone().multiplyScalar(72).setY(52)],false,'centripetal');c.arcLengthDivisions=600;
 const len=c.getLength(),nr0=nut.rotation.y,f=new THREE.Vector3(),f2=new THREE.Vector3();let bank=0,bell=0;slShadow.visible=false;
 tween(1200,u=>{nut.rotation.y=nr0+angDiff(-.35,nr0)*u});
 if(!presto)setTimeout(()=>say('Tieni duro, fratello mio: stiamo arrivando!',nut,.85,3200),R?1:11500);
 const sd0=snow.position.clone();
 if(!presto)await tween(len/6.6*1000,(_,l)=>{const u=l<.16?l*l/.32:l-.08,v=u/.92;const k=Math.min(1,v);c.getPointAt(k,sl.position);c.getTangentAt(Math.min(.9995,k),f);c.getTangentAt(Math.min(.9995,k+.02),f2);
  const h=Math.atan2(f.x,f.z),dh=angDiff(Math.atan2(f2.x,f2.z),h);bank+=(-dh*1.1-bank)*.06;sl.position.y+=.05*Math.sin(T*2.2)*Math.min(1,sl.position.y);sl.rotation.set(-Math.asin(f.y)*.8,h,Math.max(-.35,Math.min(.35,bank)));sl.updateMatrixWorld();
  const s=sl.localToWorld(seat.clone());pos.set(s.x,0,s.z);eye=s.y;yaw=Math.atan2(-f.x,-f.z);pitch=-.05+Math.asin(f.y)*.62;gallop=.25+.75*Math.min(1,l*9);snow.position.set(s.x-slS.x,Math.max(0,s.y-6),s.z-slS.z);
  if(l>.03&&Math.random()<.8){const q=sl.localToWorld(new THREE.Vector3((Math.random()-.5)*1.1,.1,1.4+Math.random()*1.6));spark(q,rnd(.5).addScaledVector(f,-1.5),1.4,-.5)}
  if(T>bell){bell=T+1.6;sfx.bells()}},x=>x);
 // ultima inquadratura: la slitta passa davanti a una grande luna
 const veil=document.createElement('div');Object.assign(veil.style,{position:'fixed',inset:0,zIndex:148,background:'radial-gradient(circle at 50% 54%,#2b3a78,#070d26 70%)',opacity:0,pointerEvents:'none'});document.body.append(veil);
 await veil.animate([{opacity:0},{opacity:1}],{duration:R?1:900,easing:'ease-in-out',fill:'forwards'}).finished;
 mode='sky';cut=true;bub.style.display='none';hintEl&&hintEl.remove();snow.visible=false;for(const o of lunaV)o.visible=false;for(const m of auroras)m.visible=false;
 const vert=innerWidth<innerHeight,F1=vert?33:25,o=mh.clone().multiplyScalar(20).setY(30),G=new THREE.Group();cam.position.copy(o);cam.rotation.order='YXZ';cam.lookAt(o.clone().addScaledVector(mh,60).setY(56));G.position.copy(o);G.quaternion.copy(cam.quaternion);scene.add(G);G.updateMatrixWorld();
 const q0=cam.quaternion.clone(),MY=-1.6;fovOver=F1;
 const lune=canvasTex(1024,1024,c=>{const T2=Math.PI*2;c.save();c.beginPath();c.arc(512,512,500,0,T2);c.clip();let g=c.createRadialGradient(440,430,60,512,512,505);g.addColorStop(0,'#fffdf2');g.addColorStop(.55,'#fdf3d3');g.addColorStop(.88,'#eedcae');g.addColorStop(1,'#d9c08c');c.fillStyle=g;c.fillRect(0,0,1024,1024);
  const macchia=(x,y,q,a)=>{const m=c.createRadialGradient(x,y,q*.1,x,y,q);m.addColorStop(0,`rgba(186,163,120,${a})`);m.addColorStop(.6,`rgba(190,168,126,${a*.7})`);m.addColorStop(1,'rgba(190,168,126,0)');c.fillStyle=m;c.beginPath();c.arc(x,y,q,0,T2);c.fill()};
  for(const [x,y,q,a] of [[350,330,170,.5],[470,270,120,.42],[590,360,130,.38],[300,520,190,.42],[690,470,120,.36],[430,610,120,.24],[760,300,80,.3],[640,560,90,.25],[505,455,150,.34]])macchia(x,y,q,a);
  for(const [x,y,q] of [[620,770,46],[400,800,30],[760,650,34],[250,700,24],[540,690,18],[840,520,22],[500,880,22],[700,180,24],[210,400,20],[560,160,16],[330,890,16]]){const m=c.createRadialGradient(x-q*.25,y-q*.25,q*.1,x,y,q);m.addColorStop(0,'rgba(200,178,134,.55)');m.addColorStop(.75,'rgba(196,172,126,.45)');m.addColorStop(.9,'rgba(255,250,232,.7)');m.addColorStop(1,'rgba(255,250,232,0)');c.fillStyle=m;c.beginPath();c.arc(x,y,q,0,T2);c.fill()}c.restore()});
 const spr=(map,x,y,z,w,h,op,ord,add)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map,fog:false,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));m.position.set(x,y,z);m.scale.set(w,h,1);m.renderOrder=ord;G.add(m);return m};
 const alo=[spr(glowTex,0,MY,-61,46,46,.34,-7,1),spr(glowTex,0,MY,-61,26,26,.5,-7,1)];alo.forEach(a=>a.material.color.setHex(0xffe6b0));spr(lune,0,MY,-60,15,15,1,-6);
 // stelle che brillano
 const stelle=[];for(let i=0;i<46;i++){const x=(Math.random()-.5)*44,y=(Math.random()-.5)*36+3;if(Math.hypot(x,y-MY)<9)continue;const z=.25+Math.random()*.5,a=spr(glowTex,x,y,-62,z,z,.8,-8,1);stelle.push([a,Math.random()*6,.8+Math.random()*1.6,z])}
 // nuvole morbide su piu' piani
 const nube=()=>canvasTex(512,256,c=>{const P=[];for(let i=0;i<40;i++){const t=Math.random()*2-1;P.push([256+t*185,168-Math.random()*78*(1-t*t)+Math.random()*14,20+Math.random()*30*(1-t*t*.7)])}
  for(const [x,y,q] of P){const g=c.createRadialGradient(x,y+q*.35,0,x,y+q*.35,q);g.addColorStop(0,'rgba(96,112,176,.34)');g.addColorStop(1,'rgba(96,112,176,0)');c.fillStyle=g;c.beginPath();c.arc(x,y+q*.35,q,0,7);c.fill()}
  for(const [x,y,q] of P){const g=c.createRadialGradient(x,y-q*.35,0,x,y-q*.2,q*.8);g.addColorStop(0,'rgba(255,248,232,.42)');g.addColorStop(.5,'rgba(222,226,250,.2)');g.addColorStop(1,'rgba(200,210,245,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-q*.2,q*.8,0,7);c.fill()}}),NT=[nube(),nube(),nube()];
 const nuv=[];for(const [z,y,w,op,v,ord] of [[-56,-10.6,17,.7,.16,-5],[-54,-12.2,20,.8,-.1,-5],[-46,-11.6,17,.9,.22,-4],[-12,-3.75,5.6,.75,.12,9],[-10,-3.45,5,.85,-.08,9]])for(let k=0;k<4;k++){const m=spr(NT[(k+nuv.length)%3],(k-1.5)*w*.62,y+Math.sin(k*2.1+z)*w*.045,z,w,w*.5,op,ord);nuv.push([m,v,w*.62*4])}
 // giro ampio e continuo: arriva da lontano, sfila davanti alla luna, risale e torna in lontananza
 const giro=new THREE.CatmullRomCurve3([[-10.5,-4.2,-33],[-4.6,-2.3,-22],[0,-.75,-18.5],[4.7,.9,-22],[8.6,2.7,-33],[10.5,5.2,-58],[0,4.4,-86],[-13,.6,-66]].map(a=>new THREE.Vector3(...a)),true,'catmullrom',.5),DUR=26;
 const a0=new THREE.Vector3(),a1=new THREE.Vector3(),f3=new THREE.Vector3();let t0=T,sc=0,bk=0,hp=null,su=T+1.2;spM.material.size=.11;nut.rotation.y=.35;
 skyStep=dt=>{const e=T-t0,u=(.055+e/DUR)%1;giro.getPoint(u,a0);giro.getPoint((u+.004)%1,a1);const vicino=a0.z>-45;G.localToWorld(sl.position.copy(a0));G.localToWorld(a1);f3.copy(a1).sub(sl.position).normalize();sl.position.y+=.05*Math.sin(T*2.1);
  const h=Math.atan2(f3.x,f3.z);if(hp!==null&&dt>0)bk+=(Math.max(-.22,Math.min(.22,-angDiff(h,hp)/dt*.5))-bk)*Math.min(1,dt*2);hp=h;sl.rotation.set(-Math.asin(f3.y)*.8+.02*Math.sin(T*1.7),h,bk);sl.updateMatrixWorld();gallop=.8;
  sc+=dt*(vicino?95:0);while(sc>1){sc--;spark(sl.localToWorld(new THREE.Vector3((Math.random()-.5)*.8,.05+Math.random()*.35,-1+Math.random()*3)),rnd(.35).addScaledVector(f3,-.7),2.2,-.12,Math.random()<.75?0xffd98a:0xffffff)}
  if(T>su&&vicino){su=T+1.7;sfx.bells()}
  for(const [a,p,v,z] of stelle){const k=.55+.45*Math.sin(T*v+p);a.material.opacity=.25+.7*k;a.scale.setScalar(z*(.75+.4*k))}
  for(const [m,v,w] of nuv){m.position.x+=v*dt;if(m.position.x>w/2)m.position.x-=w;if(m.position.x<-w/2)m.position.x+=w}
  alo[0].material.opacity=.32+.04*Math.sin(T*.8);
  // la camera si avvicina piano e respira appena
  const z=1-Math.pow(1-Math.min(1,e/7),3);cam.fov=F1*(1.2-.2*z);cam.updateProjectionMatrix();cam.quaternion.copy(q0);cam.rotateX(.004*Math.sin(T*.5));cam.rotateY(.006*Math.sin(T*.37))};
 veil.animate([{opacity:1},{opacity:0}],{duration:R?1:1500,easing:'ease-in-out',fill:'forwards'});
 await pause(3300);
 // scritta: le lettere si accendono una a una, poi il cuore batte
 const fin=document.createElement('div');fin.id='finale';fin.setAttribute('role','status');fin.setAttribute('aria-label','Buon Natale');Object.assign(fin.style,{position:'fixed',zIndex:150,left:0,right:0,top:'max(76px,13%)',textAlign:'center',font:"700 clamp(46px,13.6vw,92px)/1.05 'Mountains of Christmas',Georgia,serif",color:'#fff8e6',textShadow:'0 0 14px rgba(255,214,130,.75),0 0 44px rgba(255,190,90,.45),0 3px 10px rgba(5,8,30,.6)',pointerEvents:'none',whiteSpace:'nowrap'});
 const pz=[...'Buon Natale'].map(ch=>{const b=document.createElement('span');b.textContent=ch===' '?'\u00a0':ch;return b}),cu=document.createElement('span');cu.innerHTML='<svg viewBox="0 0 32 30" width=".8em" height=".75em" style="display:block;filter:drop-shadow(0 0 10px rgba(255,70,100,.8))"><path d="M16 28C6 20 1.5 15 1.5 9.2A7.6 7.6 0 0 1 16 6a7.6 7.6 0 0 1 14.5 3.2C30.500 15 26 20 16 28z" fill="#ff3b5c"/><path d="M7 6.500a4 4 0 0 0-2.200 4" stroke="#ffc2cc" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';cu.style.marginLeft='.16em';pz.push(cu);
 pz.forEach((b,i)=>{b.style.display='inline-block';b.style.opacity=0;fin.append(b);b.animate([{opacity:0,transform:'translateY(.28em) scale(.8)',filter:'blur(6px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:R?1:900,delay:R?0:i*110,easing:'cubic-bezier(.2,.8,.3,1)',fill:'forwards'})});
 document.body.append(fin);sfx.love();
 await pause(2300);if(!R)cu.firstChild.animate([{transform:'scale(1)'},{transform:'scale(1.18)',offset:.14},{transform:'scale(1)',offset:.28},{transform:'scale(1.12)',offset:.42},{transform:'scale(1)',offset:.6},{transform:'scale(1)'}],{duration:1500,iterations:Infinity,easing:'ease-in-out'});
 finito=true};
let skyStep=null,finito=false,hintEl=null;

const head3=new THREE.Vector3();
const items=[
 {id:'nut',o:nut,h:.45,top:.9,r:1.6,lab:()=>stage<2?'Parla':stage===2?'Incantesimo':null,act:()=>stage===2?spell():talk()},
 {id:'wand',o:wand,h:.13,top:.27,r:1.5,lab:()=>stage===1?'Prendi':null,act:takeWand},
 {id:'ping',o:pengP,a:pHead,h:0,top:.36,r:1.75,lab:()=>'Tocca',act:mugugna},
 {id:'tea',o:tea,h:.1,top:.24,r:1.4,lab:()=>'Bevi',act:drink},
 {id:'deerA',o:deerA,h:.6,top:1.12,r:1.45,lab:()=>'Accarezza',act:pet(deerA,false)},
 {id:'deerB',o:deerB,h:.22,top:.55,r:1.5,lab:()=>'Accarezza',act:pet(deerB,true)}];
const act=async it=>{if(busy||mode!=='inside')return;busy=true;etich(null);if(tipEl)tipEl.remove();try{await it.act()}finally{busy=false}};
grab.onclick=()=>{if(target)act(target)};
const ray=new THREE.Raycaster(),nv=new THREE.Vector2();
const under=e=>{nv.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(nv,cam);const h=ray.intersectObjects(items.filter(i=>!(held&&i.o===wand)).map(i=>i.o),true)[0];if(!h)return null;let o=h.object;while(o&&!items.some(i=>i.o===o))o=o.parent;return items.find(i=>i.o===o)};
function tap(e){if(skip){skip();return}if(mode!=='inside'||busy)return;const it=under(e);if(!it)return;
 if(it.id==='wand'&&stage===0){tip('Una bacchetta magica... di chi sarà?',2600);return}
 if(it.id==='wand'&&held)return;if(!it.lab())return;
 if(wpos(it.a||it.o,it.h).distanceTo(cam.position)>it.r+1.1){tip('Avvicinati un po\'',1600);return}act(it)}
cv.addEventListener('pointermove',e=>{if(mode!=='inside'||look.id!==null||e.pointerType==='touch')return;cv.style.cursor=under(e)?'pointer':''});
const choose=()=>{let best=null,bs=9;for(const it of items){if(!it.lab()||(it.id==='wand'&&held))continue;const p=wpos(it.a||it.o,it.h),d=p.distanceTo(cam.position);if(d>it.r)continue;p.project(cam);if(p.z>1||Math.abs(p.x)>.9||Math.abs(p.y)>1.05)continue;
  const sc=Math.hypot(p.x*.8,p.y*.6)+d*.25-(it.id==='wand'?.35:0)-(it.id==='nut'&&stage===2?1:0);if(sc<bs){bs=sc;best=it}}return best};

function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;
 if(snow.visible){const a=snowGeo.attributes.position.array,ox=snow.position.x,oz=snow.position.z;for(let i=0;i<SN;i++){a[i*3+1]-=snowV[i]*dt;a[i*3]+=Math.sin(T+i)*.08*dt;if(a[i*3+1]<0){a[i*3+1]=14;a[i*3]=pos.x-ox+(Math.random()-.5)*40;a[i*3+2]=pos.z-oz+(Math.random()-.5)*40}}snowGeo.attributes.position.needsUpdate=true}
 auroras.forEach((m,i)=>m.material.opacity=.4+.2*Math.sin(T*.4+i*2));
 if(IN.visible){flames.forEach((f,i)=>{f.scale.y=.8+.35*Math.abs(Math.sin(T*(7+i*1.7)+i));f.scale.x=f.scale.z=.9+.15*Math.sin(T*9+i)});fg.material.opacity=.75+.2*Math.sin(T*11);fireL.intensity=fireBase*(.85+.15*Math.sin(T*13)*Math.sin(T*7.3));
  bulbs.forEach(([g,i])=>{g.material.opacity=.3+.35*(.5+.5*Math.sin(T*2+i*1.3))});
  if(ball)ball.material.emissiveIntensity=.5+.25*Math.sin(T*2);
  if(blanket)blanket.scale.y=1.008+.008*Math.sin(T*1.7);
  steam.forEach((g,i)=>{const u=(T*.35+i/3)%1;g.position.set(Math.sin(T+i*2)*.012,.17+u*.16,0);g.material.opacity=.22*Math.sin(u*Math.PI);g.scale.setScalar(.05+u*.07)});
  if(!held)wandGlow.material.opacity=stage===1?.55+.4*Math.sin(T*5):.18;if(!held&&stage===1){wandGlow.scale.setScalar(.3+.08*Math.sin(T*5));if(Math.random()<dt*9)spark(wpos(wandTip).add(rnd(.12)),new THREE.Vector3(0,.12,0),.9,0)}
  for(const z of Zs){const ph=(T%3.2)/3.2,st=z.i*.12,u=Math.max(0,Math.min(1,(ph-st)/.5));
   z.s.position.set(z.base.x+u*.04,z.base.y+u*.05,z.base.z);z.s.material.opacity=!asleep||ph<st?0:ph<st+.15?(ph-st)/.15:ph<.75?1:Math.max(0,1-(ph-.75)/.2)}
 }
 if(sl.visible)team.forEach((d,i)=>{const w=T*(gallop?9:1.5)+i*.7;d.position.y=gallop*.05*Math.abs(Math.sin(w));d.rotation.x=gallop*.05*Math.sin(w);infl(d,0,gallop*Math.sin(w))});
 const [rx,ry]=J&&!cut?J.get():[0,0];
 {const f=(a,b)=>a+(b-a)*(1-Math.exp(-dt*(Math.abs(b)>Math.abs(a)?9:14)));sx=f(sx,rx);sy=f(sy,ry);if(Math.abs(sx)<.004)sx=0;if(Math.abs(sy)<.004)sy=0}
 const jx=sx,jy=sy,libero=(mode==='inside'||mode==='walk')&&!cut;
 if(libero){
  // la levetta di lato gira la visuale: piano se si sta camminando dritti, piu' in fretta da fermi
  const vai=Math.abs(jy);giro+=(curva(jx)*(mode==='walk'?1.3:2.15-.55*Math.min(1,vai))-giro)*(1-Math.exp(-dt*10));tYaw-=giro*dt;
  // piccolo slancio quando si lascia il dito
  if(look.id===null&&Math.abs(look.v)>.02){tYaw+=look.v*dt;look.v*=Math.exp(-dt*7)}
  // camminando la testa torna dritta da sola, se non si sta guardando col dito
  if(look.id===null&&Math.hypot(jx,jy)>.3&&now-look.t>900){const c=1-Math.exp(-dt*1.6);tPitch+=(-.04-tPitch)*c;if(mode==='walk'&&Math.abs(jx)<.25)tYaw-=tYaw*c}
  if(mode==='walk')tYaw=Math.max(-1.9,Math.min(1.9,tYaw))}
 else giro=look.v=0;
 const sm=1-Math.exp(-dt*18);lookYaw+=(tYaw-lookYaw)*sm;lookPitch+=(tPitch-lookPitch)*sm;
 if(mode==='walk'){if(Math.abs(jy)>.12)tPath=Math.min(1,Math.max(0,tPath-jy*3.8*dt/PL));
  const p=curve.getPointAt(tPath);pos.set(p.x,0,p.z);yaw+=angDiff(yawTo(curve.getTangentAt(Math.min(.999,tPath))),yaw)*Math.min(1,dt*4);
  if(tPath>=1&&onDone){const f=onDone;onDone=null;f()}}
 else if(mode==='inside'&&!cut){const mag=Math.hypot(jx,jy);if(mag>.12){const fw=-jy*(jy>0?.75:1),st=jx*.35,sp=1.75*dt,y=yaw+lookYaw;
   let nx=pos.x+(-Math.sin(y)*fw+Math.cos(y)*st)*sp,nz=pos.z+(-Math.cos(y)*fw-Math.sin(y)*st)*sp;
   for(let k=0;k<2;k++)for(const [ox,oz,r] of ostacoli){const dx=nx-ox,dz=nz-oz,d=Math.hypot(dx,dz);if(d<r&&d>0){nx=ox+dx/d*r;nz=oz+dz/d*r}}
   const rr=Math.hypot(nx,nz),RM=RD-.6;if(rr>RM){nx*=RM/rr;nz*=RM/rr}
   pos.x=nx;pos.z=nz}
  if(!mosso&&Math.hypot(pos.x-inside.x,pos.z-inside.z)>.12)mosso=true;target=busy||!mosso?null:choose();etich(target)}
 if(skyStep)skyStep(dt);
 stepSparks(dt);setView();cam.updateMatrixWorld();placeBubble();renderer.render(scene,cam);requestAnimationFrame(frame)}
// aggancio per le prove
window.__p24={get mode(){return mode},get stage(){return stage},get busy(){return busy},get finito(){return finito},get musica(){return MUS&&MUS.cur&&MUS.cur.name},get t(){return tPath},set t(v){tPath=v},get pos(){return pos},get bubble(){return bub.style.display!=='none'?bubTxt.textContent:''},get tip(){return tipEl&&tipEl.isConnected?tipEl.textContent:''},get button(){return grab.style.visibility==='visible'?grab.textContent:''},
 get giro(){return giroP},get yaw(){return yaw+lookYaw},get lp(){return lookPitch},face(id,d=1.05){const it=items.find(i=>i.id===id),p=wpos(it.a||it.o,it.h),r=Math.hypot(p.x,p.z)||1,q=id==='tea'||id==='wand'?V2(p.x-.35,p.z-.75):V2(p.x-p.x/r*d,p.z-p.z/r*d);pos.x=q.x;pos.z=q.z;setView();cam.updateMatrixWorld();const e=p.clone().sub(cam.position);yaw=yawTo(e);tYaw=lookYaw=0;tPitch=lookPitch=Math.atan2(e.y,Math.hypot(e.x,e.z))-pitch},
 xy(id){const it=items.find(i=>i.id===id),v=wpos(it.a||it.o,it.h).project(cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z]},info(){return renderer.info.render},vista(d,p=0,g=0){mode='cut';pos.copy(Dw).addScaledVector(n,d);eye=1.15;yaw=yawTo(n.clone().negate())+g;tYaw=lookYaw=0;tPitch=lookPitch=p},fuga(){cut=true;stage=3;busy=true;return wake()},luna(){cut=true;stage=3;busy=true;if(J){J.remove();J=null}IN.visible=false;sl.visible=true;sl.attach(nut);nut.position.copy(nutSeat);nut.rotation.set(0,0,0);setOut(1);presto=true;return fly()}};
// prima si prepara tutto (anche l'interno), poi si apre la visuale: niente scatti entrando
IN.visible=true;sl.visible=true;try{await renderer.compileAsync(scene,cam)}catch(e){}renderer.render(scene,cam);IN.visible=false;sl.visible=false;
last=performance.now();requestAnimationFrame(frame);setTimeout(()=>Promise.resolve(K.pronto&&K.pronto()).then(cerca),120);

await new Promise(r=>onDone=r);
J.remove();J=null;lab.animate([{opacity:getComputedStyle(lab).opacity},{opacity:0}],{duration:400,fill:'forwards'}).finished.then(()=>lab.remove());
mode='door';
{const y0=yaw+lookYaw,y1=yawTo(n.clone().negate()),p0=lookPitch;yaw=y0;tYaw=lookYaw=0;tween(650,u=>{yaw=y0+angDiff(y1,y0)*u;tPitch=lookPitch=p0*(1-u)})}
await pause(350);
// la porta si apre e si entra in un solo movimento, senza fermate
creak();IN.visible=true;
const aimP=V2(BEDP.x*.6-.1,BEDP.z*.6);
const door=tween(1500,(_,l)=>{const u=ease(l);doorPivot.rotation.y=-u*1.85;doorLight.intensity=u*3;doorGlow.material.opacity=u*.9},x=>x);
await pause(800);mode='enter';
{const c=new THREE.CatmullRomCurve3([pos.clone(),Dw.clone().addScaledVector(n,1.1),Dw.clone().addScaledVector(n,-.2),inside],false,'centripetal'),y0=yaw,y1=yawTo(aimP.clone().sub(inside));
 await tween(2700,u=>{const p=c.getPointAt(u);pos.set(p.x,0,p.z);const k=outK();setOut(k);doorGlow.material.opacity=.9*k;eye=1.05+.25*k;yaw=y0+angDiff(y1,y0)*smooth(.62,1,u)})}
await door;mode='inside';
J=makeJoy();{const h=document.querySelector('#joyhint');if(h)h.style.display='none'}tip('Non svegliare il pinguino!',4500);
hintEl=document.createElement('div');hintEl.id='lookhint';hintEl.textContent='Trascina il dito per guardarti intorno';hintEl.style.fontSize='13px';document.body.append(hintEl);setTimeout(()=>hintEl.animate([{opacity:1},{opacity:0}],{duration:800,fill:'forwards'}).finished.then(()=>hintEl.remove()),5000);
setTimeout(()=>{if(stage===0&&!busy&&mode==='inside')tip('Tocca le rennette, la tisana... e lo schiaccianoci',4200)},6500);
}
