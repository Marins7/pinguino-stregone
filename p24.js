// Giorno 24 (prova): il sentiero fino all'igloo e l'igloo in vero 3D, in prima persona.
import * as THREE from './three.module.min.js';

export async function start(K){
const {makeJoy,creak,openNote,pengSVG,R}=K;
const DEG=Math.PI/180;
// stessa pianta dell'igloo degli altri giorni (coordinate del vecchio disegno: z verso il fondo)
const RD=2.2,DH=2.1,CZ=-1.45;
const domeR=y=>RD*Math.sqrt(Math.max(0,1-(y/DH)**2));
const wallT=(az,r)=>{const c=Math.cos(az);return -CZ*c+Math.sqrt(CZ*CZ*c*c-(CZ*CZ-r*r))};
const atAz=(azDeg,{inset=0,d=null,y=0}={})=>{const a=azDeg*DEG,t=d??wallT(a,domeR(y))-inset;return [t*Math.sin(a),y,CZ+t*Math.cos(a)]};
const W=p=>new THREE.Vector3(p[0],p[1],-p[2]); // vecchie coordinate -> mondo 3D

// ---------- renderer ----------
const mob=matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,mob?1.6:2));
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const cv=renderer.domElement;cv.id='w24';cv.setAttribute('role','img');
cv.setAttribute('aria-label','Paesaggio innevato in 3D: un sentiero illuminato porta all\'igloo del pinguino stregone.');
document.body.append(cv);
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.05,400);
scene.add(cam);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?70:58;cam.updateProjectionMatrix()});
cam.fov=innerWidth<innerHeight?70:58;cam.updateProjectionMatrix();

// ---------- utilità ----------
const canvasTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t};
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,metalness:0,...o});
const basic=(color,o={})=>new THREE.MeshBasicMaterial({color,...o});
const mesh=(g,m,p,parent)=>{const x=new THREE.Mesh(g,m);if(p)x.position.set(...p);(parent||scene).add(x);return x};
const group=(p,parent)=>{const g=new THREE.Group();if(p)g.position.copy(p);(parent||scene).add(g);return g};
const glowTex=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
const glow=(color,size,p,parent,op=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.set(size,size,1);s.position.set(...p);(parent||scene).add(s);return s};
const shadowTex=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(40,25,15,.55)');g.addColorStop(.6,'rgba(40,25,15,.25)');g.addColorStop(1,'rgba(40,25,15,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
const blob=(x,z,rx,rz,parent,op=1)=>{const m=mesh(new THREE.PlaneGeometry(1,1),basic(0xffffff,{map:shadowTex,transparent:true,opacity:op,depthWrite:false}),[x,.012,z],parent);m.rotation.x=-Math.PI/2;m.scale.set(rx*2,rz*2,1);return m};
// mette un oggetto appoggiato al muro, con il davanti (+z) verso il centro dell'igloo
const faceCenter=g=>{g.rotation.y=Math.atan2(-g.position.x,-g.position.z)};

// blocchi di ghiaccio
const iceTex=(base,line,hi)=>canvasTex(512,256,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);c.strokeStyle=line;c.lineWidth=5;
 for(let r=0;r<4;r++){const y=r*h/4;c.beginPath();c.moveTo(0,y+2);c.lineTo(w,y+2);c.stroke();const off=r%2?w/8:0;for(let k=0;k<4;k++){const x=off+k*w/4;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+h/4);c.stroke()}}
 c.strokeStyle=hi;c.lineWidth=3;for(let r=0;r<4;r++){const y=r*h/4+10,off=r%2?w/8:0;for(let k=0;k<4;k++){c.beginPath();c.moveTo(off+k*w/4+10,y);c.lineTo(off+k*w/4+w/4-14,y);c.stroke()}}},[1,1]);

// ================= FUORI =================
const sky=canvasTex(8,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#050b22');g.addColorStop(.35,'#0d1d4a');g.addColorStop(.5,'#2a4a86');g.addColorStop(.56,'#8fa9d6');g.addColorStop(1,'#cfdcf0');c.fillStyle=g;c.fillRect(0,0,w,h)});
const skyM=mesh(new THREE.SphereGeometry(300,32,16),basic(0xffffff,{map:sky,side:THREE.BackSide,fog:false,depthWrite:false}));skyM.renderOrder=-10;
// stelle
{const N=700,P=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*Math.PI*2,e=(8+Math.random()*80)*DEG,r=280;P[i*3]=r*Math.cos(e)*Math.sin(a);P[i*3+1]=r*Math.sin(e);P[i*3+2]=r*Math.cos(e)*Math.cos(a)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 const st=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.4,sizeAttenuation:false,fog:false,transparent:true,opacity:.9,depthWrite:false}));st.renderOrder=-9;scene.add(st)}
// aurora: nastri verdi trasparenti
const auroraTex=canvasTex(512,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(80,255,170,0)');g.addColorStop(.6,'rgba(80,255,170,.5)');g.addColorStop(1,'rgba(80,255,170,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
 const g2=c.createLinearGradient(0,0,w,0);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.15,'rgba(0,0,0,0)');g2.addColorStop(.85,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');c.globalCompositeOperation='destination-out';c.fillStyle=g2;c.fillRect(0,0,w,h)});
const auroras=[];
for(const [a,y,len,col] of [[200,70,260,0x66ffbb],[160,95,220,0x7fd9ff],[230,55,200,0xa07dff]]){const geo=new THREE.PlaneGeometry(len,40,40,1),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(x/40)*25)}
 const m=mesh(geo,basic(col,{map:auroraTex,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}),[0,y,0]);
 m.position.set(Math.sin(a*DEG)*200,y,Math.cos(a*DEG)*200);m.lookAt(0,y,0);m.renderOrder=-8;auroras.push(m)}
// luna
{const moonT=canvasTex(256,256,(c,w)=>{const g=c.createRadialGradient(110,110,10,128,128,120);g.addColorStop(0,'#fffbe8');g.addColorStop(1,'#f0e2b0');c.fillStyle=g;c.beginPath();c.arc(128,128,120,0,7);c.fill();c.fillStyle='rgba(200,180,120,.35)';[[90,100,18],[160,150,24],[120,180,12],[170,80,10]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()})});
 const mp=new THREE.Vector3(-90,120,-200);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:moonT,fog:false,depthWrite:false}));s.scale.set(18,18,1);s.position.copy(mp);s.renderOrder=-7;scene.add(s);
 const g=glow(0xfff1c4,70,[mp.x,mp.y,mp.z],null,.35);g.material.fog=false;g.renderOrder=-7}

// neve a terra
const snowTex=canvasTex(256,256,(c,w)=>{c.fillStyle='#eef4fb';c.fillRect(0,0,w,w);for(let i=0;i<900;i++){c.fillStyle=`rgba(${170+Math.random()*60|0},${190+Math.random()*50|0},230,${Math.random()*.18})`;c.fillRect(Math.random()*w,Math.random()*w,2+Math.random()*3,1+Math.random()*2)}},[40,40]);
const ground=mesh(new THREE.CircleGeometry(160,48),std(0xffffff,{map:snowTex,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.position.y=-.002;
// colline e montagne
for(let i=0;i<14;i++){const a=i/14*Math.PI*2+Math.random()*.2,d=55+Math.random()*25,h=14+Math.random()*16,r=h*1.1;
 const m=mesh(new THREE.ConeGeometry(r,h,6+(i%3),1),std(0x6d82ad,{flatShading:true,roughness:1}),[Math.sin(a)*d,h/2-.5,Math.cos(a)*d]);m.rotation.y=Math.random()*3;
 const cap=mesh(new THREE.ConeGeometry(r*.42,h*.42,6+(i%3),1),std(0xf4f8ff,{flatShading:true}),[0,h*.29+.01,0],m);cap.scale.set(1.04,1,1.04)}
for(let i=0;i<10;i++){const a=Math.random()*Math.PI*2,d=28+Math.random()*16;const m=mesh(new THREE.SphereGeometry(10+Math.random()*6,20,10,0,Math.PI*2,0,Math.PI/2),std(0xf2f6fc),[Math.sin(a)*d,-4,Math.cos(a)*d]);m.scale.y=.45}

// abeti con la neve
const treeG=[new THREE.ConeGeometry(1,1.1,10),new THREE.CylinderGeometry(.12,.15,.5,8)];
const treeM=std(0x1f6b45,{flatShading:true}),trunkM=std(0x6b3f1f),snowM=std(0xffffff);
function pine(x,z,s=1,deco=false){const g=group(new THREE.Vector3(x,0,z));g.scale.setScalar(s);
 mesh(treeG[1],trunkM,[0,.25,0],g);
 for(let k=0;k<3;k++){const r=1.05-k*.27,y=.85+k*.55;const t=mesh(treeG[0],treeM,[0,y,0],g);t.scale.set(r,1,r);const sn=mesh(treeG[0],snowM,[0,y+.32,0],g);sn.scale.set(r*.55,.45,r*.55)}
 if(deco){const st=mesh(new THREE.OctahedronGeometry(.16),basic(0xffd84a),[0,2.35,0],g);glow(0xffd84a,.9,[0,2.35,0],g,.6);
  const C=[0xff4d5e,0x4ac8ff,0xffd84a,0x5fe08a];for(let i=0;i<14;i++){const a=i*2.4,y=.6+(i%7)*.22,r=.95-(y-.5)*.42;mesh(new THREE.SphereGeometry(.05,8,6),basic(C[i%4]),[Math.cos(a)*r,y,Math.sin(a)*r],g)}}
 blob(x,z,1.2*s,1.2*s,null,.5);return g}

// ---------- igloo ----------
const D0=atAz(-29),Dw=W(D0),aDoor=Math.atan2(Dw.x,Dw.z);
const n=new THREE.Vector3(Math.sin(aDoor),0,Math.cos(aDoor)),side=new THREE.Vector3(n.z,0,-n.x);
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// calotta (con il buco della porta)
function dome(rx,ry,mat,holeHalf){const g=new THREE.SphereGeometry(1,96,28,0,Math.PI*2,0,Math.PI/2),pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++){pos.setXYZ(i,pos.getX(i)*rx,pos.getY(i)*ry,pos.getZ(i)*rx);uv.setXY(i,uv.getX(i)*14,uv.getY(i)*5)}
 const ix=g.index.array,keep=[];
 for(let i=0;i<ix.length;i+=3){let cx=0,cy=0,cz=0;for(let k=0;k<3;k++){cx+=pos.getX(ix[i+k]);cy+=pos.getY(ix[i+k]);cz+=pos.getZ(ix[i+k])}cx/=3;cy/=3;cz/=3;
  const r=Math.hypot(cx,cz);if(cy<1.24&&Math.abs(angDiff(Math.atan2(cx,cz),aDoor))*r<holeHalf)continue;keep.push(ix[i],ix[i+1],ix[i+2])}
 g.setIndex(keep);g.computeVertexNormals();return mesh(g,mat)}
const blocksOut=iceTex('#e9f2fc','#9fb6d4','#ffffff');blocksOut.repeat.set(1,1);
const blocksIn=iceTex('#d9e7f6','#a7bedb','#eef5fd');
const outer=dome(RD+.22,DH+.2,std(0xffffff,{map:blocksOut,roughness:.6}),.5);
const inner=dome(RD,DH,std(0xdfeaff,{map:blocksIn,side:THREE.BackSide,roughness:.7}),.5);
// cornice di neve alla base
{const r=mesh(new THREE.TorusGeometry(RD+.24,.16,8,64),std(0xf6faff),[0,.02,0]);r.rotation.x=Math.PI/2;r.scale.z=.6}
blob(0,0,RD+1.2,RD+1.2,null,.35);

// tunnel d'ingresso ad arco
const TL=1.0,TI=.5,TO=.7,TH=.8; // lunghezza, raggio interno/esterno, altezza dei lati
const archShape=(r,h)=>{const s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(-r,h);s.absarc(0,h,r,Math.PI,0,true);s.lineTo(r,0);s.lineTo(-r,0);return s};
const tunnel=group(Dw.clone().addScaledVector(n,-.15));tunnel.rotation.y=aDoor;
{const sh=archShape(TO,TH);sh.holes.push(archShape(TI,TH));
 const tg=new THREE.ExtrudeGeometry(sh,{depth:TL+.15,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:24});
 const t=mesh(tg,std(0xf2f7fd,{roughness:.6}),null,tunnel);
 const fl=mesh(new THREE.PlaneGeometry(TI*2,TL+.3),std(0xc9d6e8),[0,.008,(TL+.15)/2],tunnel);fl.rotation.x=-Math.PI/2;
 // neve sopra il tunnel
 const cap=mesh(new THREE.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2),std(0xffffff,{roughness:.9}),[0,TH+TO-.08,(TL+.15)/2+.05],tunnel);cap.scale.set(TO+.06,.22,(TL+.2)/2);
 // ghiaccioli
 for(let i=0;i<7;i++){const a=Math.PI*(.12+i*.127),x=Math.cos(a)*(TO+.02),y=TH+Math.sin(a)*(TO+.02);const ic=mesh(new THREE.ConeGeometry(.03,.14+.1*((i*7)%3)/2,6),std(0xdff2ff,{roughness:.2,transparent:true,opacity:.9}),[x*.96,y-.1,TL+.2],tunnel);ic.rotation.x=Math.PI}
}
// porta di legno sull'uscita del tunnel, con i cardini a sinistra
const woodTex=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#7a4a26';c.fillRect(0,0,w,h);for(let k=0;k<4;k++){const x=k*w/4;const g=c.createLinearGradient(x,0,x+w/4,0);g.addColorStop(0,'#6b3f1f');g.addColorStop(.5,'#94603a');g.addColorStop(1,'#6b3f1f');c.fillStyle=g;c.fillRect(x+2,0,w/4-4,h);
 c.strokeStyle='rgba(60,30,10,.35)';c.lineWidth=2;for(let j=0;j<6;j++){c.beginPath();c.moveTo(x+8+j*9,0);c.bezierCurveTo(x+14+j*9,h*.3,x+2+j*9,h*.6,x+10+j*9,h);c.stroke()}}
 c.fillStyle='#3e220e';for(let k=1;k<4;k++)c.fillRect(k*w/4-2,0,4,h)});
const doorPivot=group(new THREE.Vector3(-TI+.02,0,TL+.17),tunnel);
const doorM=[];
{const sh=archShape(TI-.03,TH);const dg=new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false,curveSegments:24});
 dg.computeBoundingBox();const uv=dg.attributes.uv,p=dg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)+TI)/(2*TI),p.getY(i)/(TH+TI));
 const d=mesh(dg,std(0xffffff,{map:woodTex,roughness:.75}),[TI-.02,0,-.03],doorPivot);doorM.push(d);
 const band=std(0x2b2b38,{metalness:.6,roughness:.4});
 for(const y of [.25,.9]){mesh(new THREE.BoxGeometry(TI*2-.1,.06,.02),band,[TI-.02,y,.045],doorPivot)}
 const wr=mesh(new THREE.TorusGeometry(.13,.04,10,24),std(0x1f7a4d,{roughness:.6}),[TI-.02,.98,.07],doorPivot);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;mesh(new THREE.SphereGeometry(.022,8,6),basic([0xd62839,0xffd84a][i%2]),[TI-.02+Math.cos(a)*.13,.98+Math.sin(a)*.13,.11],doorPivot)}
 const bow=mesh(new THREE.ConeGeometry(.04,.1,6),std(0xd62839),[TI-.02,.84,.1],doorPivot);
 mesh(new THREE.SphereGeometry(.035,12,10),std(0xe9c46a,{metalness:.8,roughness:.25}),[TI*2-.14,.62,.07],doorPivot);
}
// luce calda che esce quando si apre
const doorLight=new THREE.PointLight(0xffb45a,0,6,1.6);doorLight.position.copy(tunnel.localToWorld(new THREE.Vector3(0,.8,.4)));scene.add(doorLight);
const doorGlow=glow(0xffc070,3,[0,.75,TL+.05],tunnel,0);

// ---------- sentiero con i lampioni ----------
const stopP=Dw.clone().addScaledVector(n,TL+1.35);
const P0=stopP.clone().addScaledVector(n,17).addScaledVector(side,5),P1=stopP.clone().addScaledVector(n,8).addScaledVector(side,-3.5);
const curve=new THREE.QuadraticBezierCurve3(P0,P1,stopP);
const PL=curve.getLength();
{const N=80,pos=[],idx=[];for(let i=0;i<=N;i++){const t=i/N,p=curve.getPointAt(t),tg=curve.getTangentAt(t),sd=new THREE.Vector3(tg.z,0,-tg.x).normalize(),w=1.1-.3*t;
  pos.push(p.x+sd.x*w,.01,p.z+sd.z*w,p.x-sd.x*w,.01,p.z-sd.z*w);if(i<N)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const path=mesh(g,std(0xc4d3e8,{roughness:1,side:THREE.DoubleSide}));
 // bordi di neve
 for(const sg of [1,-1]){const pts=[];for(let i=0;i<=N;i++){const t=i/N,p=curve.getPointAt(t),tg=curve.getTangentAt(t),sd=new THREE.Vector3(tg.z,0,-tg.x).normalize();pts.push(p.clone().addScaledVector(sd,sg*(1.15-.3*t)))}
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.09,6),std(0xffffff))}
 const postM=std(0x2b2b38,{metalness:.5,roughness:.4}),lampM=basic(0xffd27a);
 for(let i=0;i<6;i++){const t=.05+i*.17;for(const sg of [1,-1]){const p=curve.getPointAt(t),tg=curve.getTangentAt(t),sd=new THREE.Vector3(tg.z,0,-tg.x).normalize(),q=p.clone().addScaledVector(sd,sg*(1.55-.3*t));
  const g=group(q);mesh(new THREE.CylinderGeometry(.035,.05,1.5,8),postM,[0,.75,0],g);mesh(new THREE.BoxGeometry(.2,.26,.2),postM,[0,1.6,0],g);mesh(new THREE.BoxGeometry(.15,.2,.21),lampM,[0,1.6,0],g);mesh(new THREE.BoxGeometry(.21,.2,.15),lampM,[0,1.6,0],g);
  mesh(new THREE.ConeGeometry(.17,.14,4),postM,[0,1.8,0],g).rotation.y=Math.PI/4;mesh(new THREE.ConeGeometry(.15,.08,4),snowM,[0,1.86,0],g).rotation.y=Math.PI/4;
  glow(0xffc46a,1.3,[0,1.6,0],g,.8);const pool=blob(q.x,q.z,.9,.9,null,0);pool.material=basic(0xffd49a,{map:glowTex,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false})}}
}
// abeti sparsi (lontani dal sentiero)
{const pts=curve.getSpacedPoints(30);let k=0;
 for(let i=0;i<46;i++){const a=Math.random()*Math.PI*2,d=6+Math.random()*24,x=Math.sin(a)*d,z=Math.cos(a)*d;
  if(Math.hypot(x,z)<RD+2.5)continue;if(pts.some(p=>Math.hypot(p.x-x,p.z-z)<3))continue;pine(x,z,.8+Math.random()*1.3,k++%5===0)}}
pine(Dw.x+side.x*2.6+n.x*.4,Dw.z+side.z*2.6+n.z*.4,1.05,true);

// neve che cade
const SN=mob?500:900,snowP=new Float32Array(SN*3),snowV=new Float32Array(SN);
for(let i=0;i<SN;i++){snowP[i*3]=(Math.random()-.5)*40;snowP[i*3+1]=Math.random()*14;snowP[i*3+2]=(Math.random()-.5)*40;snowV[i]=.4+Math.random()*.6}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowP,3));
const flake=canvasTex(32,32,(c)=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32)});
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({size:.12,map:flake,transparent:true,depthWrite:false,color:0xffffff}));scene.add(snow);

// ================= DENTRO =================
const IN=group(new THREE.Vector3());IN.visible=false; // l'interno si accende solo quando si apre la porta
// pavimento in legno chiaro con tappeto
{const ft=canvasTex(512,512,(c,w)=>{c.fillStyle='#d9c3a3';c.fillRect(0,0,w,w);for(let i=0;i<8;i++){c.fillStyle=i%2?'#d2bb99':'#dcc7a8';c.fillRect(0,i*w/8,w,w/8-3);c.fillStyle='#b89c78';c.fillRect(0,i*w/8+w/8-3,w,3);c.fillRect(((i*137)%w),i*w/8,3,w/8)}},[3,3]);
 const f=mesh(new THREE.CircleGeometry(RD+.05,64),std(0xffffff,{map:ft,roughness:.8}),[0,.004,0],IN);f.rotation.x=-Math.PI/2}
const rug=(x,z,rx,rz,col,edge)=>{const t=canvasTex(256,256,(c,w)=>{c.fillStyle=edge;c.beginPath();c.ellipse(128,128,126,126,0,0,7);c.fill();c.fillStyle=col;c.beginPath();c.ellipse(128,128,112,112,0,0,7);c.fill();c.setLineDash([10,8]);c.strokeStyle=edge;c.lineWidth=4;c.beginPath();c.ellipse(128,128,96,96,0,0,7);c.stroke()});
 const m=mesh(new THREE.PlaneGeometry(rx*2,rz*2),basic(0xffffff,{map:t,transparent:true}),[x,.012,z],IN);m.rotation.x=-Math.PI/2;m.material=std(0xffffff,{map:t,transparent:true,roughness:1});return m};
{const p=W(atAz(-21,{d:2.45}));rug(p.x,p.z,.62,.42,'#b3202c','#ffc94a')}
rug(0,.5,1.05,.68,'#f1e8dc','#d8c9b5');

// luci
const hemi=new THREE.HemisphereLight(0xa9c2ff,0xe8eef8,1.3);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xc8d8ff,1.0);moon.position.set(-40,60,-30);scene.add(moon);
const warm=new THREE.PointLight(0xfff4e6,0,8,1.2);warm.position.set(0,1.75,0);scene.add(warm);
const fireL=new THREE.PointLight(0xff8a3a,0,5,1.4);scene.add(fireL);

// camino
{const p=W(atAz(-12.5,{inset:.32}));const g=group(p,IN);faceCenter(g);
 const stone=canvasTex(256,256,(c,w)=>{c.fillStyle='#8c8f98';c.fillRect(0,0,w,w);for(let r=0;r<8;r++)for(let k=0;k<5;k++){const x=k*w/4-(r%2)*w/8,y=r*w/8;c.fillStyle=`hsl(225,6%,${50+Math.random()*16}%)`;c.fillRect(x+3,y+3,w/4-6,w/8-6)}});
 const sm=std(0xffffff,{map:stone,roughness:.95});
 mesh(new THREE.BoxGeometry(1.0,1.05,.36),sm,[0,.525,0],g);
 mesh(new THREE.BoxGeometry(.56,.5,.2),basic(0x1b0f08),[0,.3,.09],g);
 const mant=mesh(new THREE.BoxGeometry(1.16,.08,.46),std(0x6b3f1f),[0,1.08,.03],g);
 mesh(new THREE.BoxGeometry(.6,.9,.3),sm,[0,1.55,-.05],g);
 // calze
 for(const [x,c] of [[-.32,0xd62839],[0,0x1f7a4d],[.32,0xd62839]]){const s=group(new THREE.Vector3(x,.98,.2),g);mesh(new THREE.BoxGeometry(.1,.2,.05),std(c),[0,-.08,0],s);mesh(new THREE.BoxGeometry(.15,.07,.05),std(c),[.03,-.19,0],s);mesh(new THREE.BoxGeometry(.12,.05,.06),std(0xffffff),[0,.01,0],s)}
 // legna e fiamme
 for(const r of [-.4,.4])mesh(new THREE.CylinderGeometry(.045,.045,.42,8),std(0x5a3418),[0,.1,.12],g).rotation.set(0,r,Math.PI/2);
 const flames=[];for(const [x,h,c] of [[-.08,.28,0xff7a1f],[.07,.24,0xff9a2f],[0,.36,0xffc23a],[0,.18,0xfff0a0]]){const f=mesh(new THREE.ConeGeometry(.08,h,8),basic(c,{transparent:true,opacity:.9}),[x,.14+h/2,.12],g);flames.push(f)}
 const fg=glow(0xff9a40,1.1,[0,.32,.25],g,.9);
 fireL.position.copy(g.localToWorld(new THREE.Vector3(0,.4,.5)));
 K.fire={flames,fg};
 blob(p.x,p.z,.6,.35,IN,.6)}
// lanterna per terra
{const p=W(atAz(-21.5,{inset:.3}));const g=group(p,IN);const m=std(0x2b2b38,{metalness:.5,roughness:.4});
 mesh(new THREE.BoxGeometry(.14,.2,.14),m,[0,.12,0],g);mesh(new THREE.BoxGeometry(.11,.16,.15),basic(0xffd27a),[0,.12,0],g);mesh(new THREE.ConeGeometry(.11,.08,4),m,[0,.26,0],g).rotation.y=Math.PI/4;mesh(new THREE.TorusGeometry(.04,.008,6,12),m,[0,.33,0],g);glow(0xffc46a,.6,[0,.13,0],g,.8)}

// renne
function reindeer(lying){const g=new THREE.Group();const fur=std(0x9c6a3c),light=std(0xead7bb),dark=std(0x5a3a22);
 const by=lying?.2:.55;
 const body=mesh(new THREE.SphereGeometry(.2,16,12),fur,[0,by,0],g);body.scale.set(1,1,1.7);
 mesh(new THREE.SphereGeometry(.15,14,10),light,[0,by-.06,.02],g).scale.set(1,.7,1.5);
 const neck=mesh(new THREE.CylinderGeometry(.07,.09,.3,10),fur,[0,by+.18,.25],g);neck.rotation.x=.5;
 const head=group(new THREE.Vector3(0,by+.35,.36),g);
 mesh(new THREE.SphereGeometry(.1,14,10),fur,[0,0,0],head).scale.set(.9,.9,1.2);
 mesh(new THREE.SphereGeometry(.07,12,8),light,[0,-.03,.1],head);
 mesh(new THREE.SphereGeometry(.04,12,8),basic(0xff2a2a),[0,-.01,.17],head);glow(0xff3030,.25,[0,-.01,.19],head,.8);
 for(const s of [-1,1]){mesh(new THREE.SphereGeometry(.018,8,6),basic(0x1b1b1b),[s*.05,.04,.08],head);
  const e=mesh(new THREE.ConeGeometry(.035,.1,8),fur,[s*.1,.07,-.02],head);e.rotation.z=-s*1.1;
  const an=group(new THREE.Vector3(s*.05,.09,-.02),head);an.rotation.z=-s*.3;
  mesh(new THREE.CylinderGeometry(.012,.016,.22,6),dark,[0,.11,0],an);
  for(const [y,r] of [[.12,.9],[.18,.7]]){const b=mesh(new THREE.CylinderGeometry(.01,.012,.1,6),dark,[s*.04,y,0],an);b.rotation.z=-s*r}}
 // sciarpa e campanello
 const sc=mesh(new THREE.TorusGeometry(.085,.025,8,16),std(0xd62839),[0,by+.12,.2],g);sc.rotation.x=1.1;
 mesh(new THREE.SphereGeometry(.03,10,8),std(0xffd84a,{metalness:.7,roughness:.3}),[0,by+.04,.27],g);
 if(lying){for(const [x,z] of [[-.13,.2],[.13,.2],[-.14,-.22],[.14,-.22]]){const l=mesh(new THREE.CylinderGeometry(.035,.03,.25,8),fur,[x,.05,z+.05],g);l.rotation.x=Math.PI/2}}
 else for(const [x,z] of [[-.1,.2],[.1,.2],[-.1,-.2],[.1,-.2]]){mesh(new THREE.CylinderGeometry(.035,.03,.45,8),fur,[x,.23,z],g);mesh(new THREE.CylinderGeometry(.034,.034,.05,8),dark,[x,.025,z],g)}
 const tail=mesh(new THREE.SphereGeometry(.05,8,6),light,[0,by+.08,-.34],g);
 return g}
{const p=W(atAz(-21,{d:2.45}));const r=reindeer(true);r.position.copy(p);r.rotation.y=Math.atan2(-p.x,-p.z)+.9;IN.add(r);blob(p.x,p.z,.4,.4,IN,.5)}
{const p=W(atAz(-40,{d:2.2}));const r=reindeer(false);r.position.copy(p);r.rotation.y=Math.atan2(-p.x,-p.z)-.6;IN.add(r);blob(p.x,p.z,.3,.4,IN,.6)}
K.deers=[];

// albero di Natale
const TREEP=W(atAz(19,{inset:.5}));
{const g=group(TREEP,IN);g.scale.setScalar(.72);mesh(treeG[1],trunkM,[0,.25,0],g);
 const lv=std(0x23824f,{flatShading:true});for(let k=0;k<4;k++){const r=1-k*.22,y=.75+k*.45;const t=mesh(treeG[0],lv,[0,y,0],g);t.scale.set(r,.95,r)}
 mesh(new THREE.OctahedronGeometry(.17),basic(0xffd84a),[0,2.35,0],g);glow(0xffe28a,1.1,[0,2.35,0],g,.7);
 const C=[0xff4d5e,0x4ac8ff,0xffd84a,0x5fe08a,0xffffff];K.treeLights=[];
 for(let i=0;i<34;i++){const y=.4+i*.055,r=(1.02-(y-.3)*.43)*.95,a=i*1.9;const b=mesh(new THREE.SphereGeometry(.045,8,6),basic(C[i%5]),[Math.cos(a)*r,y,Math.sin(a)*r],g);K.treeLights.push(b)}
 // ghirlanda dorata a spirale
 const sp=[];for(let i=0;i<=90;i++){const t=i/90,y=.35+t*1.75,r=(1.05-(y-.3)*.43)*1.0,a=t*Math.PI*7;sp.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r))}
 mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp),200,.015,5),std(0xffd84a,{metalness:.7,roughness:.3}),null,g);
 blob(TREEP.x,TREEP.z,.6,.6,IN,.6)}
// pacchi sotto l'albero
function gift(w,h,d,col,rib,p,parent){const g=group(p,parent);mesh(new THREE.BoxGeometry(w,h,d),std(col,{roughness:.6}),[0,h/2,0],g);const r=std(rib,{roughness:.4,metalness:.2});
 mesh(new THREE.BoxGeometry(w+.004,h+.004,d*.18),r,[0,h/2,0],g);mesh(new THREE.BoxGeometry(w*.18,h+.004,d+.004),r,[0,h/2,0],g);
 for(const s of [-1,1]){const b=mesh(new THREE.TorusGeometry(Math.min(w,d)*.16,Math.min(w,d)*.05,6,12),r,[s*w*.1,h+.02,0],g);b.rotation.y=Math.PI/2;b.rotation.x=s*.5}return g}
{const sides=[[.32,.16,-.05,0xd62839,0xffc94a,.22],[.55,.0,.25,0x1f7a4d,0xffffff,.18],[.05,-.1,.48,0xf2a6c8,0xd62839,.2],[-.3,.1,.42,0x4a7bd1,0xffd84a,.16]];
 for(const [x,y,z,c,r,s] of sides){const v=new THREE.Vector3(x,0,z).applyAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-TREEP.x,-TREEP.z));const g=gift(s,s*.8,s,c,r,TREEP.clone().add(v),IN);g.rotation.y=x*3}}
// schiaccianoci accanto all'albero
{const p=TREEP.clone().add(new THREE.Vector3(.55,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-TREEP.x,-TREEP.z)));const g=group(p,IN);faceCenter(g);g.scale.setScalar(1.1);
 const red=std(0xc8102e,{roughness:.5}),blue=std(0x1d3b8a,{roughness:.5}),blk=std(0x15151c,{roughness:.4}),skin=std(0xf3cfae),gold=std(0xffcc4a,{metalness:.7,roughness:.3}),wh=std(0xffffff);
 for(const s of [-1,1]){mesh(new THREE.CylinderGeometry(.035,.035,.2,10),blue,[s*.045,.12,0],g);mesh(new THREE.BoxGeometry(.07,.05,.1),blk,[s*.045,.025,.015],g)}
 mesh(new THREE.CylinderGeometry(.09,.085,.2,14),red,[0,.31,0],g);mesh(new THREE.CylinderGeometry(.092,.092,.03,14),blk,[0,.22,0],g);mesh(new THREE.BoxGeometry(.02,.2,.01),gold,[0,.31,.088],g);
 for(const s of [-1,1]){const a=mesh(new THREE.CylinderGeometry(.025,.025,.18,8),red,[s*.11,.32,0],g);a.rotation.z=s*.12;mesh(new THREE.SphereGeometry(.03,8,6),wh,[s*.12,.22,0],g);mesh(new THREE.SphereGeometry(.03,8,6),gold,[s*.1,.41,0],g)}
 mesh(new THREE.SphereGeometry(.075,16,12),skin,[0,.48,0],g);
 mesh(new THREE.BoxGeometry(.09,.035,.04),wh,[0,.45,.06],g);mesh(new THREE.BoxGeometry(.05,.035,.03),wh,[0,.42,.065],g);
 for(const s of [-1,1])mesh(new THREE.SphereGeometry(.01,6,6),blk,[s*.028,.5,.068],g);mesh(new THREE.SphereGeometry(.015,8,6),std(0xe89a8a),[0,.48,.075],g);
 mesh(new THREE.CylinderGeometry(.075,.08,.16,14),blk,[0,.6,0],g);mesh(new THREE.SphereGeometry(.022,8,6),gold,[0,.6,.075],g);mesh(new THREE.SphereGeometry(.025,8,6),std(0xd62839),[0,.7,0],g);
 blob(p.x,p.z,.15,.15,IN,.6)}

// divano
{const sp=W(atAz(34,{inset:.45}));const g=group(sp,IN);faceCenter(g);const fab=std(0xb3202c,{roughness:.9}),dk=std(0x8e1822,{roughness:.9});
 mesh(new THREE.BoxGeometry(1.1,.25,.55),fab,[0,.24,0],g);mesh(new THREE.BoxGeometry(1.1,.45,.16),dk,[0,.5,-.22],g);
 for(const s of [-1,1])mesh(new THREE.BoxGeometry(.14,.38,.55),dk,[s*.55,.32,0],g);
 for(const s of [-1,1]){const c=mesh(new THREE.BoxGeometry(.47,.1,.45),fab,[s*.25,.41,.03],g);}
 for(const x of [-.4,.4])for(const z of [-.2,.2])mesh(new THREE.CylinderGeometry(.03,.02,.1,6),std(0x5a3418),[x,.05,z],g);
 const cu=mesh(new THREE.BoxGeometry(.25,.22,.08),std(0x1f7a4d),[-.3,.55,-.11],g);cu.rotation.set(-.2,0,.15);
 const cu2=mesh(new THREE.BoxGeometry(.22,.2,.08),std(0xf4ede3),[.32,.54,-.11],g);cu2.rotation.set(-.2,0,-.12);
 // coperta a quadri
 blob(sp.x,sp.z,.7,.4,IN,.6)}
// cesto della legna
{const p=W(atAz(46,{inset:.3}));const g=group(p,IN);faceCenter(g);mesh(new THREE.CylinderGeometry(.2,.16,.22,14),std(0xa87443,{roughness:.9}),[0,.11,0],g);
 for(let i=0;i<5;i++){const l=mesh(new THREE.CylinderGeometry(.04,.04,.34,8),std(0x6b4423),[-.1+i*.05,.25+(i%2)*.05,0],g);l.rotation.x=Math.PI/2+.2*(i-2)}blob(p.x,p.z,.25,.25,IN,.5)}

// tavolo con la sfera
const TBL=new THREE.Vector3(0,0,.62),TY=.45;
{const g=group(TBL,IN);const wood=std(0x7a4520,{roughness:.6});
 mesh(new THREE.CylinderGeometry(.45,.45,.05,40),wood,[0,TY-.025,0],g);mesh(new THREE.CylinderGeometry(.06,.07,TY-.05,12),wood,[0,(TY-.05)/2,0],g);mesh(new THREE.CylinderGeometry(.24,.26,.04,24),wood,[0,.02,0],g);
 const cl=canvasTex(256,256,(c)=>{c.fillStyle='#b3202c';c.beginPath();c.arc(128,128,126,0,7);c.fill();c.setLineDash([12,10]);c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(128,128,112,0,7);c.stroke()});
 const cloth=mesh(new THREE.CircleGeometry(.38,40),std(0xffffff,{map:cl,transparent:true}),[0,TY+.002,0],g);cloth.rotation.x=-Math.PI/2;
 // sfera di cristallo
 mesh(new THREE.CylinderGeometry(.06,.09,.06,20),std(0xe0b040,{metalness:.8,roughness:.25}),[0,TY+.03,-.2],g);
 const ball=mesh(new THREE.SphereGeometry(.11,32,24),new THREE.MeshPhysicalMaterial({color:0x8a5cff,emissive:0x3a1a99,emissiveIntensity:.6,roughness:.05,metalness:0,clearcoat:1,transparent:true,opacity:.9}),[0,TY+.16,-.2],g);
 glow(0xa07dff,.7,[0,TY+.16,-.2],g,.6);K.ball=ball;
 // tazze
 for(const [x,z] of [[.27,-.22],[-.29,.24]]){mesh(new THREE.CylinderGeometry(.045,.04,.1,16),std(0xf4ede3,{roughness:.4}),[x,TY+.05,z],g);const h=mesh(new THREE.TorusGeometry(.03,.008,6,12),std(0xf4ede3),[x+.05,TY+.05,z],g);h.rotation.y=Math.PI/2;mesh(new THREE.CircleGeometry(.04,16),std(0x6b3a1a),[x,TY+.095,z],g).rotation.x=-Math.PI/2}
 // regali già aperti sul tavolo
 gift(.12,.09,.12,0xd62839,0xffc94a,new THREE.Vector3(-.22,TY,-.1),g).rotation.y=.4;
 gift(.1,.08,.1,0xf2a6c8,0xffffff,new THREE.Vector3(.18,TY,.12),g).rotation.y=-.3;
 blob(TBL.x,TBL.z,.55,.55,IN,.5)}
// il fogliettino
const NOTEP=new THREE.Vector3(.16,TY+.006,-.3+0).add(new THREE.Vector3(0,0,0));NOTEP.z=.3;NOTEP.x=.16;
const note=group(NOTEP,IN);
{const nt=canvasTex(256,190,(c,w,h)=>{c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.strokeStyle='#9fb8d6';c.lineWidth=5;c.lineCap='round';for(let i=0;i<5;i++){c.beginPath();c.moveTo(30,40+i*28);c.lineTo(i===4?140:226,40+i*28);c.stroke()}c.fillStyle='#d62839';c.font='bold 30px Georgia';c.fillText('♥',200,170)});
 const pm=mesh(new THREE.PlaneGeometry(.16,.12),std(0xffffff,{map:nt,roughness:.9,side:THREE.DoubleSide}),[0,.003,0],note);pm.rotation.x=-Math.PI/2;note.rotation.y=.5;
 const hit=mesh(new THREE.BoxGeometry(.3,.2,.3),basic(0,{visible:false}),[0,.05,0],note);hit.name='notehit';
 K.noteGlow=glow(0xfff2b0,.35,[0,.06,0],note,.0)}

// finestrella rotonda
{const p=W(atAz(8,{y:1.38,inset:.03}));const g=group(p,IN);faceCenter(g);g.rotation.x=0;
 const n2=canvasTex(256,256,(c,w)=>{const gr=c.createLinearGradient(0,0,0,w);gr.addColorStop(0,'#0b1a44');gr.addColorStop(1,'#2a4a86');c.fillStyle=gr;c.beginPath();c.arc(128,128,124,0,7);c.fill();c.fillStyle='#fff';for(let i=0;i<30;i++){c.globalAlpha=Math.random();c.fillRect(Math.random()*w,Math.random()*w*.7,2,2)}c.globalAlpha=1;c.fillStyle='#ffe7a3';c.beginPath();c.arc(160,80,26,0,7);c.fill();c.fillStyle='#16264f';c.beginPath();c.arc(172,72,22,0,7);c.fill()});
 mesh(new THREE.CircleGeometry(.2,32),basic(0xffffff,{map:n2}),[0,0,.02],g);
 mesh(new THREE.TorusGeometry(.21,.035,10,32),std(0xeef6ff,{roughness:.4}),[0,0,.03],g);
 for(const r of [0,Math.PI/2])mesh(new THREE.BoxGeometry(.4,.02,.02),std(0xeef6ff),[0,0,.03],g).rotation.z=r}
// lucine colorate e festone sotto la cupola
K.bulbs=[];
{const y=1.64,r=domeR(y)-.03,C=[0xff4d5e,0x4ac8ff,0xffd84a,0x5fe08a],pts=[];
 for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;pts.push(new THREE.Vector3(Math.sin(a)*r,y-.06*Math.sin(a*15)**2,Math.cos(a)*r))}
 mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),240,.006,4,true),basic(0x3a4257),null,IN);
 for(let i=0;i<30;i++){const a=(i+.5)/30*Math.PI*2,p=[Math.sin(a)*r,y-.09,Math.cos(a)*r];const b=mesh(new THREE.SphereGeometry(.03,8,6),basic(C[i%4]),p,IN);const gl=glow(C[i%4],.22,p,IN,.6);K.bulbs.push([b,gl,i])}}
{const y=1.95,r=domeR(y)-.02,FC=[0xd62839,0x1f7a4d,0xffc94a,0xf4f9ff],N=36;
 const pos=[],col=[];const cc=new THREE.Color();
 for(let i=0;i<N;i++){const a1=i/N*Math.PI*2,a2=(i+.8)/N*Math.PI*2,am=(a1+a2)/2;cc.set(FC[i%4]);
  pos.push(Math.sin(a1)*r,y,Math.cos(a1)*r,Math.sin(a2)*r,y,Math.cos(a2)*r,Math.sin(am)*(r-.02),y-.14,Math.cos(am)*(r-.02));for(let k=0;k<3;k++)col.push(cc.r,cc.g,cc.b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8}),null,IN)}
// vischio
{const g=group(new THREE.Vector3(0,1.75,-.1),IN);mesh(new THREE.CylinderGeometry(.003,.003,.4),basic(0x5a4636),[0,.2,0],g);
 for(let i=0;i<6;i++){const l=mesh(new THREE.SphereGeometry(.05,8,6),std(0x2e8b57),[Math.cos(i)*.05,-.02,Math.sin(i)*.05],g);l.scale.set(1,.4,.5);l.rotation.y=i}
 for(let i=0;i<3;i++)mesh(new THREE.SphereGeometry(.018,8,6),std(0xffffff,{roughness:.3}),[(i-1)*.03,-.05,.02],g);
 mesh(new THREE.TorusGeometry(.03,.012,6,10),std(0xd62839),[0,.03,0],g)}

// ---------- letto con il pinguino stregone che dorme ----------
const BEDP=W([0,0,-1.78]);
const bed=group(BEDP,IN);faceCenter(bed);
const Zs=[];
{const wood=std(0x8a5a32,{roughness:.6}),L=1.25,Wd=.62;
 // il letto va lungo la parete: la lunghezza è sull'asse x locale
 mesh(new THREE.BoxGeometry(L,.2,Wd),wood,[0,.2,0],bed);
 for(const x of [-L/2+.03,L/2-.03])for(const z of [-Wd/2+.03,Wd/2-.03])mesh(new THREE.BoxGeometry(.06,.14,.06),wood,[x,.07,z],bed);
 const hb=mesh(new THREE.BoxGeometry(.07,.62,Wd+.04),wood,[-L/2,.38,0],bed);mesh(new THREE.SphereGeometry(.045,10,8),std(0xe0b040,{metalness:.6,roughness:.3}),[-L/2,.72,-Wd/2],bed);mesh(new THREE.SphereGeometry(.045,10,8),std(0xe0b040,{metalness:.6,roughness:.3}),[-L/2,.72,Wd/2],bed);
 mesh(new THREE.BoxGeometry(.07,.4,Wd+.04),wood,[L/2,.3,0],bed);
 mesh(new THREE.BoxGeometry(L-.08,.12,Wd-.04),std(0xf6f1ea),[0,.36,0],bed);
 const pil=mesh(new THREE.SphereGeometry(.16,16,10),std(0xffffff,{roughness:.9}),[-L/2+.2,.45,0],bed);pil.scale.set(.75,.4,1.4);
 // coperta rossa con le stelle
 const bt=canvasTex(256,256,(c,w)=>{c.fillStyle='#c8202f';c.fillRect(0,0,w,w);c.fillStyle='#fff6e0';const star=(x,y,r)=>{c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.fill()};[[60,70,18],[180,60,14],[120,150,20],[200,200,16],[50,210,12]].forEach(s=>star(...s));c.fillStyle='#fff';c.fillRect(0,0,24,w)});
 const blanket=group(new THREE.Vector3(.1,.42,0),bed);
 const bk=mesh(new THREE.BoxGeometry(L-.36,.1,Wd+.04),std(0xffffff,{map:bt,roughness:.95}),[.06,0,0],blanket);
 const bump=mesh(new THREE.SphereGeometry(.22,20,12),std(0xffffff,{map:bt,roughness:.95}),[-.12,.05,0],blanket);bump.scale.set(1.5,.6,1.15);
 K.breath=bump;
 // il pinguino: testa sul cuscino
 const P=group(new THREE.Vector3(-L/2+.26,.58,0),bed);P.rotation.z=-1.15;
 const blk=std(0x1b2230,{roughness:.5}),wh=std(0xffffff,{roughness:.6});
 mesh(new THREE.SphereGeometry(.13,20,16),blk,[0,0,0],P);
 const face=mesh(new THREE.SphereGeometry(.105,20,16),wh,[0,-.01,.045],P);face.scale.set(1,1,.9);
 // occhi chiusi
 for(const s of [-1,1]){const e=mesh(new THREE.TorusGeometry(.022,.006,6,12,Math.PI),blk,[s*.04,.02,.135],P);e.rotation.z=Math.PI}
 const beak=mesh(new THREE.ConeGeometry(.03,.07,10),std(0xf4a024),[0,-.03,.15],P);beak.rotation.x=Math.PI/2;
 for(const s of [-1,1])mesh(new THREE.SphereGeometry(.02,8,6),std(0xff8fa3,{transparent:true,opacity:.7}),[s*.07,-.03,.11],P);
 // barba da stregone
 const bd=mesh(new THREE.ConeGeometry(.07,.12,12),std(0xeef1f6),[0,-.12,.1],P);bd.rotation.x=Math.PI+.3;
 // cappello da mago con stelle
 const hat=group(new THREE.Vector3(0,.1,-.01),P);hat.rotation.z=.35;hat.rotation.x=-.2;
 const ht=canvasTex(128,128,(c,w)=>{c.fillStyle='#3b2a8f';c.fillRect(0,0,w,w);c.fillStyle='#ffd84a';for(let i=0;i<12;i++){c.font='18px serif';c.fillText(i%3?'★':'☾',Math.random()*w,Math.random()*w)}});
 mesh(new THREE.ConeGeometry(.13,.3,20),std(0xffffff,{map:ht,roughness:.6}),[0,.15,0],hat);
 mesh(new THREE.TorusGeometry(.13,.025,8,24),std(0x5b3fd0),[0,.01,0],hat).rotation.x=Math.PI/2;
 mesh(new THREE.SphereGeometry(.03,10,8),basic(0xffd84a),[0,.31,0],hat);
 // sciarpa verde
 const sc=mesh(new THREE.TorusGeometry(.1,.03,8,20),std(0x1f7a4d),[0,-.1,0],P);sc.rotation.x=Math.PI/2;
 // ala fuori dalla coperta
 const wing=mesh(new THREE.SphereGeometry(.06,12,8),blk,[-.2,.5,.2],bed);wing.scale.set(1.6,.5,.7);
 // comodino con lampada
 const ns=group(new THREE.Vector3(-L/2-.25,0,0),bed);mesh(new THREE.BoxGeometry(.3,.4,.3),wood,[0,.2,0],ns);mesh(new THREE.BoxGeometry(.24,.02,.02),std(0xe0b040,{metalness:.6}),[0,.28,.155],ns);
 mesh(new THREE.CylinderGeometry(.04,.05,.04,12),std(0xe0b040,{metalness:.6,roughness:.3}),[0,.42,0],ns);mesh(new THREE.CylinderGeometry(.06,.06,.13,12),basic(0xffd27a),[0,.5,0],ns);mesh(new THREE.ConeGeometry(.08,.05,12),std(0x2b2b38),[0,.59,0],ns);glow(0xffc46a,.8,[0,.5,0],ns,.8);
 // tappetino
 const rb=mesh(new THREE.PlaneGeometry(.9,.4),std(0x5b3fd0,{roughness:1}),[.05,.013,.52],bed);rb.rotation.x=-Math.PI/2;
 blob(BEDP.x,BEDP.z,.9,.5,IN,.55);
 // le zeta che salgono dal pinguino
 const zt=canvasTex(128,128,(c)=>{c.font="bold 100px 'Mountains of Christmas',Georgia,serif";c.textAlign='center';c.textBaseline='middle';c.lineWidth=10;c.strokeStyle='#3b2a8f';c.strokeText('z',64,64);c.fillStyle='#ffffff';c.fillText('z',64,64)});
 for(let i=0;i<4;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:zt,transparent:true,opacity:0,depthWrite:false}));const sz=.06+i*.022;s.scale.set(sz,sz,1);bed.add(s);Zs.push({s,base:new THREE.Vector3(-L/2+.3+i*.055,.74+i*.065,.08+i*.02),i})}
}
// il quadro con il certificato, sopra il letto
{const fy=1.12,r=domeR(fy)-.05,xa=new THREE.Vector3(Math.cos(bed.rotation.y),0,-Math.sin(bed.rotation.y));
 const p=BEDP.clone().addScaledVector(xa,.32);p.y=0;p.normalize().multiplyScalar(r);p.y=fy;
 const g=group(p,IN);faceCenter(g);g.rotation.order='YXZ';
 const certTex=await certificate();
 const fw=.42,fh=.56;
 mesh(new THREE.BoxGeometry(fw+.05,fh+.05,.035),std(0xb8862b,{metalness:.5,roughness:.35}),[0,0,0],g);
 mesh(new THREE.PlaneGeometry(fw,fh),std(0xffffff,{map:certTex,roughness:.8}),[0,0,.019],g);
 const tilt=Math.atan2(fy*RD*RD,DH*DH*Math.sqrt(Math.max(.01,RD*RD-r*r)))*0;g.rotation.x=Math.atan(RD*(fy/DH/DH)/Math.sqrt(1-(fy/DH)**2))}

async function certificate(){await document.fonts.ready;
 const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');
 x.fillStyle='#e9c46a';x.fillRect(0,0,600,800);x.fillStyle='#fbf4e2';x.fillRect(22,22,556,756);
 x.setLineDash([10,8]);x.strokeStyle='#c9a24a';x.lineWidth=3;x.strokeRect(40,40,520,720);x.setLineDash([]);
 x.textAlign='center';x.fillStyle='#8a1c2b';x.font="700 84px 'Mountains of Christmas',Georgia,serif";x.fillText('Certificato',300,140);
 x.font="700 58px 'Mountains of Christmas',Georgia,serif";x.fillText('di attestazione',300,205);
 x.strokeStyle='#c9a24a';x.lineWidth=3;x.beginPath();x.moveTo(150,232);x.lineTo(450,232);x.stroke();
 x.fillStyle='#2b2257';x.font="700 76px 'Mountains of Christmas',Georgia,serif";x.fillText('Asia Scialanca',300,310);
 x.fillStyle='#4a3b2a';x.font="800 36px Nunito,sans-serif";x.fillText('ha adottato un pinguino',300,362);
 try{const img=await pengSVG();x.drawImage(img,180,385,240,254)}catch(e){}
 // sigillo
 x.fillStyle='#c8202f';x.beginPath();x.arc(470,680,44,0,7);x.fill();x.fillStyle='#ffd84a';x.font='bold 46px serif';x.fillText('★',470,696);
 x.fillStyle='#c8202f';x.beginPath();x.moveTo(445,715);x.lineTo(430,770);x.lineTo(455,755);x.lineTo(465,720);x.fill();x.beginPath();x.moveTo(495,715);x.lineTo(510,770);x.lineTo(485,755);x.lineTo(475,720);x.fill();
 x.strokeStyle='#4a3b2a';x.lineWidth=2;x.beginPath();x.moveTo(80,700);x.lineTo(330,700);x.stroke();x.fillStyle='#4a3b2a';x.font="italic 600 30px Georgia,serif";x.fillText('Il pinguino stregone',205,690);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

// ================= GIOCO =================
const lab=document.createElement('div');lab.id='seek';lab.textContent='Cerca il pinguino';document.body.append(lab);
lab.animate([{opacity:0,transform:'translate(-50%,-12px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:R?1:900,easing:'ease-out'});

// vista: direzione + sguardo spostabile col dito
let yaw=0,pitch=-.04,lookYaw=0,lookPitch=0;
const look={id:null,x:0,y:0,moved:0};
cv.style.touchAction='none';
cv.addEventListener('pointerdown',e=>{if(look.id!==null&&e.pointerId!==look.id&&e.isPrimary===false)return;look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;look.moved=0;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==look.id)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);
 const k=2.6/Math.max(innerWidth,innerHeight)*Math.PI*.5;lookYaw+=dx*k;lookPitch=Math.max(-.75,Math.min(.6,lookPitch-dy*k))});
const endLook=e=>{if(e.pointerId!==look.id)return;look.id=null;if(look.moved<10)tap(e)};
cv.addEventListener('pointerup',endLook);cv.addEventListener('pointercancel',e=>{if(e.pointerId===look.id)look.id=null});cv.addEventListener('lostpointercapture',e=>{if(e.pointerId===look.id)look.id=null});
const ray=new THREE.Raycaster();
let mode='walk',noteOpen=()=>{};
function tap(e){if(mode!=='inside')return;const v=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v,cam);
 const h=ray.intersectObject(note,true);if(h.length&&h[0].distance<4.5)noteOpen()}
cv.addEventListener('pointermove',e=>{if(mode!=='inside'||look.id!==null)return;const v=new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(v,cam);cv.style.cursor=ray.intersectObject(note,true).length?'pointer':''});

// posizione
const pos=new THREE.Vector3();let eye=1.3,tPath=0;
const setView=()=>{cam.position.set(pos.x,eye,pos.z);const y=yaw+lookYaw,p=pitch+lookPitch;cam.rotation.set(0,0,0);cam.rotation.order='YXZ';cam.rotation.y=y;cam.rotation.x=p};
const yawTo=(dir)=>Math.atan2(-dir.x,-dir.z); // la camera guarda verso -z
{const p=curve.getPointAt(0);pos.copy(p);yaw=yawTo(curve.getTangentAt(0))}
setView();

// animazione continua
let J=makeJoy(),last=performance.now(),T=0;
const fireK=K.fire;
const ostacoli=[[TBL.x,TBL.z,.72],[BEDP.x,BEDP.z,.72],[TREEP.x,TREEP.z,.6]];
{const add=(p,r)=>ostacoli.push([p.x,p.z,r]);add(W(atAz(34,{inset:.45})),.65);add(W(atAz(-12.5,{inset:.32})),.6);add(W(atAz(-21,{d:2.45})),.45);add(W(atAz(-40,{d:2.2})),.42);add(W(atAz(46,{inset:.3})),.35)}
let onDone=null;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;
 // neve
 if(snow.visible){const a=snowGeo.attributes.position.array;for(let i=0;i<SN;i++){a[i*3+1]-=snowV[i]*dt;a[i*3]+=Math.sin(T+i)*.08*dt;if(a[i*3+1]<0){a[i*3+1]=14;a[i*3]=pos.x+(Math.random()-.5)*40;a[i*3+2]=pos.z+(Math.random()-.5)*40}}snowGeo.attributes.position.needsUpdate=true}
 auroras.forEach((m,i)=>m.material.opacity=.4+.2*Math.sin(T*.4+i*2));
 // fuoco
 if(mode==='inside'||mode==='enter'){fireK.flames.forEach((f,i)=>{f.scale.y=.8+.35*Math.abs(Math.sin(T*(7+i*1.7)+i));f.scale.x=f.scale.z=.9+.15*Math.sin(T*9+i)});fireK.fg.material.opacity=.75+.2*Math.sin(T*11);fireL.intensity=fireBase*(.85+.15*Math.sin(T*13)*Math.sin(T*7.3))
  K.bulbs.forEach(([b,g,i])=>{g.material.opacity=.35+.35*(.5+.5*Math.sin(T*2+i*1.3))});
  K.ball.material.emissiveIntensity=.5+.25*Math.sin(T*2);
  K.breath.scale.y=.6+.06*Math.sin(T*1.7);
  for(const z of Zs){const c=((T*.55+ (3-z.i)*-.12)%1.6)/1.6,ph=(T%3.2)/3.2,st=z.i*.12,u=Math.max(0,Math.min(1,(ph-st)/.5));
   z.s.position.set(z.base.x+u*.05,z.base.y+u*.06,z.base.z);z.s.material.opacity=ph<st?0:ph<st+.15?(ph-st)/.15:ph<.75?1:Math.max(0,1-(ph-.75)/.2)}
  if(K.noteGlow)K.noteGlow.material.opacity=noteSeen?0:.35+.3*Math.sin(T*3)}
 // movimento
 const [jx,jy]=J?J.get():[0,0];
 if(mode==='walk'){if(Math.abs(jy)>.12){tPath=Math.min(1,Math.max(0,tPath-jy*3.6*dt/PL))}
  const p=curve.getPointAt(tPath);pos.set(p.x,0,p.z);const tg=curve.getTangentAt(Math.min(.999,tPath));const target=yawTo(tg);yaw+=angDiff(target,yaw)*Math.min(1,dt*4);
  if(Math.abs(jx)>.2)lookYaw-=jx*1.6*dt;
  if(tPath>=1&&onDone){const f=onDone;onDone=null;f()}}
 else if(mode==='inside'){const mag=Math.hypot(jx,jy);if(mag>.12){const fw=-jy,st=jx,sp=1.9*dt,y=yaw+lookYaw;
   let nx=pos.x+(-Math.sin(y)*fw+Math.cos(y)*st)*sp,nz=pos.z+(-Math.cos(y)*fw-Math.sin(y)*st)*sp;
   for(const [ox,oz,r] of ostacoli){const dx=nx-ox,dz=nz-oz,d=Math.hypot(dx,dz);if(d<r){nx=ox+dx/d*r;nz=oz+dz/d*r}}
   const rr=Math.hypot(nx,nz),RM=RD-.55;if(rr>RM){nx*=RM/rr;nz*=RM/rr}
   pos.x=nx;pos.z=nz}}
 setView();renderer.render(scene,cam);requestAnimationFrame(frame)}
let fireBase=0,noteSeen=false;
window.__p24={get mode(){return mode},get t(){return tPath},get pos(){return pos},get yaw(){return yaw+lookYaw},noteXY(){const v=note.getWorldPosition(new THREE.Vector3()).project(cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,v.z]}};
requestAnimationFrame(frame);

// arriva alla porta
await new Promise(r=>onDone=r);
J.remove();J=null;lab.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).finished.then(()=>lab.remove());
mode='door';
// si gira verso la porta
const ease=u=>u*u*(3-2*u);
const tween=(ms,f)=>new Promise(ok=>{const a=performance.now();const st=n=>{const u=Math.min(1,(n-a)/ms);f(ease(u));if(u<1)requestAnimationFrame(st);else ok()};requestAnimationFrame(st)});
{const y0=yaw,y1=yawTo(n.clone().negate()),l0=lookYaw,p0=lookPitch;await tween(R?1:600,u=>{yaw=y0+angDiff(y1,y0)*u;lookYaw=l0*(1-u);lookPitch=p0*(1-u)})}
await new Promise(r=>setTimeout(r,R?1:200));
creak();
fireBase=0;IN.visible=true;
await tween(R?1:1500,u=>{const k=u<.25?u/.25*.15:.15+(u-.25)/.75*.85;doorPivot.rotation.y=-k*1.9;doorLight.intensity=u*3;doorGlow.material.opacity=u*.9});
// entra nel tunnel (abbassandosi un po') e dentro l'igloo
mode='enter';
const inside=W(atAz(-29,{inset:.85})),aimP=new THREE.Vector3(BEDP.x*.6,0,BEDP.z*.6);
{const a=pos.clone(),b=Dw.clone().addScaledVector(n,.9),c=Dw.clone().addScaledVector(n,-.1);
 await tween(R?1:1300,u=>{pos.lerpVectors(a,b,u);eye=1.3-.25*u;hemi.intensity=1.3-.5*u});
 await tween(R?1:900,u=>{pos.lerpVectors(b,c,u);fireBase=u*2.6;warm.intensity=u*.6;hemi.color.lerpColors(new THREE.Color(0xa9c2ff),new THREE.Color(0xeef3ff),u);hemi.groundColor.lerpColors(new THREE.Color(0xe8eef8),new THREE.Color(0xc8b49c),u);hemi.intensity=.8+.35*u;moon.intensity=1-u;doorLight.intensity=3*(1-u);snow.visible=u<.6;scene.fog=null});
 const y0=yaw,y1=yawTo(aimP.clone().sub(inside));
 await tween(R?1:1300,u=>{pos.lerpVectors(c,inside,u);eye=1.05+.0*u;yaw=y0+angDiff(y1,y0)*u})}
mode='inside';
const tip=document.createElement('div');tip.id='seek';tip.style.fontSize='clamp(22px,6vw,36px)';Object.assign(tip.style,{whiteSpace:'normal',width:'min(84vw,640px)',textAlign:'center',top:'max(64px,4%)'});
tip.textContent='Shhh... il pinguino stregone dorme. Sul tavolo c\'è un fogliettino!';document.body.append(tip);setTimeout(()=>tip.animate([{opacity:1},{opacity:0}],{duration:800,fill:'forwards'}).finished.then(()=>tip.remove()),5500);
J=makeJoy();
const hint=document.createElement('div');hint.id='lookhint';hint.textContent='Trascina il dito per guardarti intorno';document.body.append(hint);setTimeout(()=>hint.animate([{opacity:1},{opacity:0}],{duration:800,fill:'forwards'}).finished.then(()=>hint.remove()),6000);
noteOpen=()=>{noteSeen=true;openNote()};
}
