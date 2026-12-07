// Assembles the MakerWorld E Ride Pro SS print-kit parts (each laid flat on the print bed)
// into a riding-position bike, then adds the EXZMOTO upgrades built in code:
// Ultra Bee front brake (EXZMOTO bracket + rotor guard + caliper), EBMX V3 controller, titanium hardware.
// Units: millimetres of the print kit. World: +Y forward, +Z up, +X = rider's right.
import * as THREE from 'three';
import {toCreasedNormals} from './lib/addons/utils/BufferGeometryUtils.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export async function loadSTL(url){
  const buf=await (await fetch(url)).arrayBuffer();const dv=new DataView(buf);
  const n=dv.getUint32(80,true);const pos=new Float32Array(n*9);
  for(let i=0;i<n;i++){const o=84+i*50+12;for(let k=0;k<9;k++)pos[i*9+k]=dv.getFloat32(o+k*4,true);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g=toCreasedNormals(g,Math.PI/7);return g;
}
// matrix: print axes X,Y,Z -> world vectors ex,ey,ez ; print point `pivot` lands on world `at`
function place(mesh,{pivot=[0,0,0],ex=V(1,0,0),ey=V(0,1,0),ez=V(0,0,1),at=V(0,0,0)}){
  const m=new THREE.Matrix4().makeBasis(ex,ey,ez);
  const p=V(...pivot).applyMatrix4(m);
  m.setPosition(at.clone().sub(p));
  mesh.matrixAutoUpdate=false;mesh.matrix.copy(m);return mesh;
}

// ---- geometry constants derived from the STLs ----
const HEAD_C=V(25,49.07,61.7);                 // head-tube centre (frame STL)
const A=V(0,-0.422,0.907).normalize();          // steering axis, up (24.9° rake)
const F=V(0,0.907,0.422).normalize();           // fork-plane forward
const L=V(1,0,0);                               // lateral (right)
const fork=(l,f,u)=>HEAD_C.clone().addScaledVector(L,l).addScaledVector(F,f).addScaledVector(A,u);
const R_REAR=28.9,R_FRONT=27.6;   // 17" supermoto wheels both ends: 140/70-17-ish rear, 110/70-17 front
export const REAR_AXLE=V(25,-49,4.05);
const GROUND=REAR_AXLE.z-R_REAR;
const U_AXLE=(GROUND+R_FRONT-HEAD_C.z-7.5*F.z)/A.z; // fork-u of front axle (axle 7.5 ahead of leg axis)
export const FRONT_AXLE=fork(0,7.5,U_AXLE);
export const GROUND_Z=GROUND;
export {fork,A as STEER_AXIS,F as FORK_FWD};

export function materials(){
  // colours taken from the real bike photos: metal-flake blue frame, gold fork tubes, black lowers/wheels/seat,
  // polished-silver bars + pegs + foot brake, black EBMX controller, titanium hardware
  const M={};
  M.frame=new THREE.MeshPhysicalMaterial({color:0x0f2690,metalness:.6,roughness:.34,clearcoat:1,clearcoatRoughness:.05});
  M.black=new THREE.MeshPhysicalMaterial({color:0x111216,metalness:.35,roughness:.42,clearcoat:.5,clearcoatRoughness:.2});
  M.anoBlack=new THREE.MeshPhysicalMaterial({color:0x0d0e12,metalness:.8,roughness:.36});
  M.blue=M.frame;
  M.chrome=new THREE.MeshStandardMaterial({color:0xe8ebf0,metalness:1,roughness:.08});
  M.gold=new THREE.MeshPhysicalMaterial({color:0xc9962f,metalness:1,roughness:.16,clearcoat:.6});
  M.steel=new THREE.MeshStandardMaterial({color:0xc3c8d0,metalness:1,roughness:.2});
  M.alu=new THREE.MeshStandardMaterial({color:0xa9adb4,metalness:1,roughness:.34});
  M.rotor=new THREE.MeshStandardMaterial({color:0x8d9198,metalness:1,roughness:.38});
  M.rubber=new THREE.MeshStandardMaterial({color:0x121214,metalness:0,roughness:.78});
  M.rim=new THREE.MeshPhysicalMaterial({color:0x0e0f12,metalness:.6,roughness:.35,clearcoat:.4});
  M.seat=new THREE.MeshPhysicalMaterial({color:0x0b0b0d,metalness:0,roughness:.8,sheen:.25,sheenColor:new THREE.Color(0x555a66)});
  M.plastic=new THREE.MeshPhysicalMaterial({color:0x0b0c0f,metalness:0,roughness:.62,envMapIntensity:.5});
  M.ti=new THREE.MeshPhysicalMaterial({color:0xa4a9b8,metalness:1,roughness:.2,iridescence:.45,iridescenceIOR:1.6,iridescenceThicknessRange:[300,420]});
  M.bronze=M.anoBlack;
  M.caliper=new THREE.MeshPhysicalMaterial({color:0x121316,metalness:.7,roughness:.33,clearcoat:.5});
  M.ctrlBody=new THREE.MeshPhysicalMaterial({color:0x131419,metalness:.6,roughness:.48});
  M.bracket=new THREE.MeshPhysicalMaterial({color:0x2448e0,metalness:.95,roughness:.22,clearcoat:.3}); // anodised blue (like the bike)
  M.screen=new THREE.MeshStandardMaterial({color:0x05070d,emissive:0xdfe8ff,emissiveIntensity:1.2,roughness:.2});
  return M;
}

// ---- code-built parts ----
function tiBolt(M,r=1.1,h=1.0){ // socket-cap bolt head, axis +Z
  const g=new THREE.Group();
  const head=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24).rotateX(Math.PI/2).translate(0,0,h/2),M.ti);
  const sock=new THREE.Mesh(new THREE.CylinderGeometry(r*.45,r*.45,h*.4,6).rotateX(Math.PI/2).translate(0,0,h*.85),new THREE.MeshStandardMaterial({color:0x08080a,roughness:.6}));
  g.add(head,sock);return g;
}
function orient(obj,pos,dir){obj.position.copy(pos);obj.quaternion.setFromUnitVectors(V(0,0,1),dir.clone().normalize());return obj;}

function ebmxController(M){
  // EBMX X-9000 V3 style: finned billet body, anodised end caps, label plate, phase + signal leads
  const g=new THREE.Group();
  const Lx=6.2,Ly=20,Lz=6.4;
  g.add(new THREE.Mesh(new THREE.BoxGeometry(Lx,Ly,Lz*0.62),M.ctrlBody).translateZ(-Lz*.19));
  for(let i=0;i<9;i++){ // fins
    const f=new THREE.Mesh(new THREE.BoxGeometry(0.42,Ly*.92,Lz*.42),M.ctrlBody);f.position.set(-Lx/2+0.45+i*(Lx-0.9)/8,0,Lz*.26);g.add(f);
  }
  for(const s of[-1,1]){const cap=new THREE.Mesh(new THREE.BoxGeometry(Lx+.5,1.6,Lz+.4),M.blue);cap.position.set(0,s*(Ly/2+.8),0);g.add(cap);
    for(const bx of[-1,1])for(const bz of[-1,1]){const b=tiBolt(M,.38,.3);orient(b,V(bx*2.2,s*(Ly/2+1.6),bz*2.1),V(0,s,0));g.add(b);}}
  // label plate
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');
  x.fillStyle='#0b0d12';x.fillRect(0,0,512,128);x.fillStyle='#e8ecff';x.font='bold 78px Arial';x.textBaseline='middle';x.fillText('EBMX',22,64);
  x.fillStyle='#3b82f6';x.font='bold 40px Arial';x.fillText('X-9000 V3',262,66);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.center.set(.5,.5);tex.rotation=Math.PI;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(Ly*.62,Ly*.155),new THREE.MeshStandardMaterial({map:tex,metalness:.4,roughness:.35}));
  plate.rotation.set(0,-Math.PI/2,Math.PI/2);plate.position.set(-Lx/2-.02,0,-.6);g.add(plate);
  // phase leads (blue/yellow/green) out of front cap
  const cols=[0x2563eb,0xf5c518,0x22aa55];
  cols.forEach((cl,i)=>{const curve=new THREE.CatmullRomCurve3([V(-1.6+i*1.6,Ly/2+1.6,0),V(-1.6+i*1.6,Ly/2+5,-1),V(-2+i*1.6,Ly/2+8,-4.5)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,.42,8),new THREE.MeshStandardMaterial({color:cl,roughness:.45})));});
  g.userData.size=V(Lx,Ly,Lz);return g;
}

function ultraBeeCaliper(M){
  // 4-piston radial-style caliper body, axis: X = across rotor
  const g=new THREE.Group();
  const shape=new THREE.Shape();const w=11,h=4.6,r=2.1;
  shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
  shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
  for(const s of[-1,1]){
    const geo=new THREE.ExtrudeGeometry(shape,{depth:1.7,bevelEnabled:true,bevelThickness:.35,bevelSize:.35,bevelSegments:3,curveSegments:12});
    const half=new THREE.Mesh(geo,M.caliper);half.rotation.y=Math.PI/2;half.position.x=s>0?.75:-2.45;g.add(half);
    for(const pz of[-2.6,2.6]){const p=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.9,24),M.caliper);p.rotation.z=Math.PI/2;p.position.set(s*3.05,0,pz);g.add(p);}
  }
  const bridge=new THREE.Mesh(new THREE.BoxGeometry(5.6,1.4,w*.8),M.caliper);bridge.position.set(0,h/2-.2,0);g.add(bridge);
  // banjo + bleed nipple
  const banjo=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.6,16),M.chrome);banjo.position.set(-2.9,h/2+.9,3.4);g.add(banjo);
  const nip=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,1.6,12),M.chrome);nip.position.set(-2.9,h/2+.8,-3.6);g.add(nip);
  return g;
}

function brakeLever(M,side){ // perch + master cylinder + blade; side +1 = right
  const g=new THREE.Group();
  const perch=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,3.2,20).rotateZ(Math.PI/2),M.anoBlack);g.add(perch);
  const res=new THREE.Mesh(new THREE.BoxGeometry(3.4,3.6,2.4),M.anoBlack);res.position.set(side*-1.2,-0.6,2.6);g.add(res);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(3.6,3.8,.5),M.ti);cap.position.set(side*-1.2,-0.6,3.95);g.add(cap);
  const blade=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,3,0),V(side*4,7,-.5),V(side*10,8.5,-1.4),V(side*16,7.6,-2.2)]),24,.75,10),M.alu);g.add(blade);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(.95,14,10),M.alu);tip.position.set(side*16,7.6,-2.2);g.add(tip);
  const b=tiBolt(M,.5,.4);orient(b,V(0,3,1.2),V(0,0,1));g.add(b);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  // local +Y should point forward-ish (blade ahead of bar), +Z up along steering
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),F.clone(),A.clone()));
  return g;
}
function footpeg(M,side){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(9,4.6,1.3),M.blue);body.position.x=side*5.2;g.add(body);
  for(let i=0;i<5;i++)for(const y of[-1.9,1.9]){const t=new THREE.Mesh(new THREE.ConeGeometry(.42,.9,4),M.blue);t.position.set(side*(1.6+i*1.8),y,1.05);t.rotation.x=Math.PI/2*0;g.add(t);}
  for(const y of[-.9,.9]){const slot=new THREE.Mesh(new THREE.BoxGeometry(6.5,.55,1.4),new THREE.MeshStandardMaterial({color:0x05070b,roughness:.7}));slot.position.set(side*5.4,y,0);g.add(slot);}
  const clevis=new THREE.Mesh(new THREE.BoxGeometry(2.2,4.2,3.4),M.blue);clevis.position.x=side*.2;g.add(clevis);
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,5.6,14),M.ti);pin.position.x=side*.2;g.add(pin);
  for(const y of[-2.9,2.9]){const b=tiBolt(M,.75,.5);orient(b,V(side*.2,y,0),V(0,Math.sign(y),0));g.add(b);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
function coilover(M,a,b){ // shock between two eyes a (swing-arm rocker) and b (frame)
  const g=new THREE.Group();const d=b.clone().sub(a);const len=d.length();
  const body=new THREE.Group();
  const eye=(z)=>{const e=new THREE.Mesh(new THREE.TorusGeometry(1.3,.55,10,24),M.chrome);e.rotation.y=Math.PI/2;e.position.z=z;return e;};
  body.add(eye(0),eye(len));
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,len*.55,24).rotateX(Math.PI/2),M.alu);tube.position.z=len*.62;body.add(tube);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,len*.5,16).rotateX(Math.PI/2),M.chrome);rod.position.z=len*.28;body.add(rod);
  const pts=[];for(let i=0;i<=220;i++){const t=i/220,a2=t*Math.PI*2*7;pts.push(V(Math.cos(a2)*2.35,Math.sin(a2)*2.35,len*.16+t*len*.62));}
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),440,.42,8),M.black));
  const res=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,len*.45,20).rotateX(Math.PI/2),M.alu);res.position.set(0,2.9,len*.66);body.add(res);
  const knob=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,.9,18).rotateX(Math.PI/2),M.anoBlack);knob.position.set(0,2.9,len*.9);body.add(knob);
  body.traverse(o=>{if(o.isMesh)o.castShadow=true});
  g.add(body);g.position.copy(a);g.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());
  return g;
}


// ---- user-supplied CAD (EXZMOTO parts), real millimetres -> kit scale ----
const KIT=0.093;                       // real mm -> kit units (rear tyre R28.9 kit ~ 310 mm real)
// bracket_v8 print coordinates (mm): C = axle hole, A/B = caliper bolts, D = anti-rotation slot, small holes = fin bolts
const BR={C:[49.45,-27.68],A:[-56.41,52.19],B:[13.76,44.35],D:[10,-30],T:11.8,fin:[[-17.14,-56.83],[2.17,-54.12],[21.48,-51.4]]};
const FIN={holes:[[-71.52,-20.81],[-59.78,-5.25],[-48.01,10.41]],T:5};

// split a (non-indexed) geometry into two by a per-triangle test on its centroid
function splitGeo(g,test){
  const p=g.attributes.position.array,n=g.attributes.normal.array;const A=[[],[]],B=[[],[]];
  for(let i=0;i<p.length;i+=9){const cx=(p[i]+p[i+3]+p[i+6])/3,cy=(p[i+1]+p[i+4]+p[i+7])/3,cz=(p[i+2]+p[i+5]+p[i+8])/3;
    const T=test(cx,cy,cz)?A:B;for(let k=0;k<9;k++){T[0].push(p[i+k]);T[1].push(n[i+k]);}}
  const mk=([pp,nn])=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));return q;};
  return [mk(A),mk(B)];
}
// mesh helper: cylinder between two points
function rod(a,b,r,mat,seg=12){const d=b.clone().sub(a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),seg),mat);
  m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.castShadow=true;return m;}

// 17" spoked supermoto wheel built to scale. Axis = world X. hubL/hubR: hub flange x positions relative to centre.
function wheel(M,{R,rimR=20.1,tyreW,hubL,hubR}){
  const g=new THREE.Group();
  // tyre: street profile, rounded crown
  const h=R-rimR,pts=[];
  for(let i=0;i<=48;i++){const ph=-2.75+5.5*i/48;pts.push(new THREE.Vector2(rimR+h*.5+h*.5*Math.cos(ph)*1.0,(tyreW/2)*Math.sin(ph)*(Math.abs(ph)>1.57?1:1)));}
  const tg=new THREE.LatheGeometry(pts,120);tg.rotateZ(-Math.PI/2);
  const tyre=new THREE.Mesh(tg,M.rubber);tyre.castShadow=tyre.receiveShadow=true;g.add(tyre);
  // tread grooves (street pattern: swept grooves each side of the crown)
  const gm=new THREE.MeshStandardMaterial({color:0x030304,roughness:1});const N=40;
  const gr=new THREE.InstancedMesh(new THREE.BoxGeometry(.35,.12,2.6),gm,N*2);const d=new THREE.Object3D();
  for(let i=0;i<N*2;i++){const s=i%2?1:-1,a=(Math.floor(i/2)+(s>0?.5:0))/N*Math.PI*2;const x=s*tyreW*.2;
    const rr=Math.sqrt(Math.max(0,1-(x/(tyreW/2))**2));const r=rimR+h*.5+h*.5*rr+.02;
    d.position.set(x,Math.cos(a)*r,Math.sin(a)*r);d.rotation.set(-a,0,0);d.rotateY(s*.5);d.updateMatrix();gr.setMatrixAt(i,d.matrix);}
  g.add(gr);
  // rim (black, polished lip)
  const rw=tyreW*.62,rp=[[rimR-.1,-rw/2-.25],[rimR+.55,-rw/2-.2],[rimR+.6,-rw/2],[rimR,-rw/2+.2],[rimR-.4,-rw/4],[rimR-.4,rw/4],[rimR,rw/2-.2],[rimR+.6,rw/2],[rimR+.55,rw/2+.2],[rimR-.1,rw/2+.25],[rimR-1.5,rw/2-.3],[rimR-1.8,0],[rimR-1.5,-rw/2+.3],[rimR-.1,-rw/2-.25]].map(([r,x])=>new THREE.Vector2(r,x));
  const rg=new THREE.LatheGeometry(rp,120);rg.rotateZ(-Math.PI/2);const rim=new THREE.Mesh(rg,M.rim);rim.castShadow=true;g.add(rim);
  // hub
  const hubLen=hubR-hubL,hc=(hubR+hubL)/2;
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,hubLen,32).rotateZ(Math.PI/2),M.anoBlack);hub.position.x=hc;g.add(hub);
  for(const fx of[hubL+.35,hubR-.35]){const f=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.2,.6,40).rotateZ(Math.PI/2),M.anoBlack);f.position.x=fx;g.add(f);}
  // 36 spokes, 3-cross style
  const sp=new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.16,1,6),M.anoBlack,36);
  const ni=new THREE.InstancedMesh(new THREE.CylinderGeometry(.28,.28,.8,8),M.alu,36);
  for(let i=0;i<36;i++){const side=i%2?1:-1,a=i/36*Math.PI*2,trail=(Math.floor(i/2)%2?1:-1)*.55;
    const p0=V(side>0?hubR-.35:hubL+.35,Math.cos(a)*3.9,Math.sin(a)*3.9),p1=V(side*.35,Math.cos(a+trail)*(rimR-1.7),Math.sin(a+trail)*(rimR-1.7));
    const dd=p1.clone().sub(p0);d.position.copy(p0).add(p1).multiplyScalar(.5);d.quaternion.setFromUnitVectors(V(0,1,0),dd.clone().normalize());d.scale.set(1,dd.length(),1);d.updateMatrix();sp.setMatrixAt(i,d.matrix);
    d.position.copy(p1).addScaledVector(dd.normalize(),-.4);d.scale.set(1,1,1);d.updateMatrix();ni.setMatrixAt(i,d.matrix);}
  sp.castShadow=true;g.add(sp,ni);
  return g;
}

function frontPlate(M){
  // moulded MX number plate: curved, tapered, with recessed number field + twin LED headlight pod on top
  const g=new THREE.Group();const W=8.6,Hb=-11,Ht=9.5;
  const sh=new THREE.Shape();
  sh.moveTo(-W*.72,Hb);sh.quadraticCurveTo(0,Hb-1.6,W*.72,Hb);sh.quadraticCurveTo(W*.95,Hb+.3,W,Hb+3);sh.lineTo(W*.86,Ht-3);
  sh.quadraticCurveTo(W*.8,Ht,W*.5,Ht+.3);sh.lineTo(-W*.5,Ht+.3);sh.quadraticCurveTo(-W*.8,Ht,-W*.86,Ht-3);sh.lineTo(-W,Hb+3);sh.quadraticCurveTo(-W*.95,Hb+.3,-W*.72,Hb);
  const bend=(geo,Rb)=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)-x*x/(2*Rb));}geo.computeVertexNormals();return geo;};
  const plate=new THREE.Mesh(bend(new THREE.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:true,bevelThickness:.25,bevelSize:.3,bevelSegments:3,curveSegments:24}),16),M.plastic);plate.castShadow=true;g.add(plate);
  // raised rim around the number field
  const f=new THREE.Shape();const fw=W*.7;f.moveTo(-fw,Hb+2);f.lineTo(fw,Hb+2);f.lineTo(fw*.92,Ht-5.3);f.lineTo(-fw*.92,Ht-5.3);f.lineTo(-fw,Hb+2);
  const hole=new THREE.Path();const hw=fw-.6;hole.moveTo(-hw,Hb+2.6);hole.lineTo(hw,Hb+2.6);hole.lineTo(hw*.92,Ht-5.9);hole.lineTo(-hw*.92,Ht-5.9);hole.lineTo(-hw,Hb+2.6);f.holes.push(hole);
  const rimM=new THREE.Mesh(bend(new THREE.ExtrudeGeometry(f,{depth:.3,bevelEnabled:false}),16),M.plastic);rimM.position.z=.75;g.add(rimM);
  // number decal
  const c=document.createElement('canvas');c.width=512;c.height=640;const x=c.getContext('2d');
  x.fillStyle='#0d0f14';x.fillRect(0,0,512,640);
  x.font='italic 900 520px Arial Black, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=26;x.strokeStyle='#eef2ff';x.strokeText('1',262,350);x.fillStyle='#1d43d8';x.fillText('1',262,350);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const dg=bend(new THREE.PlaneGeometry(2*hw*.95,(Ht-5.9)-(Hb+2.6),24,1),16);
  const dec=new THREE.Mesh(dg,new THREE.MeshPhysicalMaterial({map:t,roughness:.35,clearcoat:1,clearcoatRoughness:.1}));dec.position.set(0,(Ht-5.9+Hb+2.6)/2,.8);g.add(dec);
  // LED headlight pod: black housing, two round reflectors with lenses
  const pod=new THREE.Mesh(new THREE.BoxGeometry(10.4,3.8,2.2,1,1,1),M.anoBlack);pod.position.set(0,Ht-2.6,1.1);pod.castShadow=true;g.add(pod);
  for(const sx of[-2.55,2.55]){
    const bez=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.75,.5,36).rotateX(Math.PI/2),M.alu);bez.position.set(sx,Ht-2.6,2.3);g.add(bez);
    const refl=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.2,.4,36).rotateX(Math.PI/2),M.chrome);refl.position.set(sx,Ht-2.6,2.45);g.add(refl);
    const led=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.3,24).rotateX(Math.PI/2),M.screen);led.position.set(sx,Ht-2.6,2.65);g.add(led);
    const lens=new THREE.Mesh(new THREE.SphereGeometry(1.5,32,12,0,Math.PI*2,0,.45).rotateX(Math.PI/2),new THREE.MeshPhysicalMaterial({color:0xffffff,transmission:.9,roughness:.05,thickness:.2,transparent:true,opacity:.35}));lens.position.set(sx,Ht-2.6,1.4);g.add(lens);}
  return g;
}

function realShock(M,a,b){ // coil-over: body + reservoir at the top eye, black spring, red preload collar
  const g=new THREE.Group();const d=b.clone().sub(a);const L=d.length();const B=new THREE.Group();
  const eye=(z)=>{const e=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,2.6,24).rotateZ(Math.PI/2),M.alu);e.position.z=z;const bush=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,2.9,16).rotateZ(Math.PI/2),M.ti);bush.position.z=z;B.add(e,bush);};
  eye(0);eye(L);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,L*.5,16).rotateX(Math.PI/2),M.chrome);shaft.position.z=L*.3;B.add(shaft);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.35,L*.52,32).rotateX(Math.PI/2),M.anoBlack);body.position.z=L*.66;B.add(body);
  const bump=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.5,32).rotateX(Math.PI/2),M.alu);bump.position.z=L*.4;B.add(bump);
  const red=new THREE.MeshPhysicalMaterial({color:0xc0141e,metalness:.85,roughness:.3});
  const coll=new THREE.Mesh(new THREE.CylinderGeometry(2.25,2.25,.8,32).rotateX(Math.PI/2),red);coll.position.z=L*.8;B.add(coll);
  const seat=new THREE.Mesh(new THREE.CylinderGeometry(2.25,2.25,.5,32).rotateX(Math.PI/2),M.alu);seat.position.z=L*.17;B.add(seat);
  const pts=[];const z0=L*.19,z1=L*.78,turns=7.5;for(let i=0;i<=300;i++){const t=i/300,an=t*Math.PI*2*turns;pts.push(V(Math.cos(an)*1.85,Math.sin(an)*1.85,z0+t*(z1-z0)));}
  B.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),600,.36,10),M.black));
  const res=new THREE.Mesh(new THREE.CylinderGeometry(.95,.95,L*.36,24).rotateX(Math.PI/2),M.anoBlack);res.position.set(0,2.6,L*.74);B.add(res);
  const rc=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.5,24).rotateX(Math.PI/2),red);rc.position.set(0,2.6,L*.56);B.add(rc);
  B.traverse(o=>{if(o.isMesh)o.castShadow=true});
  g.add(B);g.position.copy(a);g.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());return g;
}

function chainLoop(M,c1,r1,c2,r2,x){ // roller chain around two sprockets (centres in Y,Z) at plane x
  const g=new THREE.Group();const P1=new THREE.Vector2(c1.y,c1.z),P2=new THREE.Vector2(c2.y,c2.z);
  const D=P2.clone().sub(P1);const dist=D.length();const u=D.clone().normalize();const nrm=new THREE.Vector2(-u.y,u.x);
  const al=Math.asin((r2-r1)/dist);
  // tangent points (external tangents)
  const rot=(v,a)=>new THREE.Vector2(v.x*Math.cos(a)-v.y*Math.sin(a),v.x*Math.sin(a)+v.y*Math.cos(a));
  const nA=rot(nrm,al),nB=rot(nrm.clone().negate(),-al);
  const path=[];const arc=(C,r,a0,a1,n)=>{for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;path.push(new THREE.Vector2(C.x+Math.cos(a)*r,C.y+Math.sin(a)*r));}};
  const ang=v=>Math.atan2(v.y,v.x);
  let a1s=ang(nA),a1e=ang(nB);while(a1e<a1s)a1e+=Math.PI*2;            // small sprocket wraps the back side
  let a2s=ang(nB),a2e=ang(nA);while(a2e<a2s)a2e+=Math.PI*2;
  arc(P1,r1,a1s,a1e,24);arc(P2,r2,a2s,a2e,60);path.push(path[0].clone());
  // resample at link pitch
  let total=0;const seg=[];for(let i=1;i<path.length;i++){const l=path[i].distanceTo(path[i-1]);seg.push(l);total+=l;}
  const pitch=.62,N=Math.floor(total/pitch);const plates=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,.62,.28),M.anoBlack,N);
  const rollers=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.2,.75,8).rotateZ(Math.PI/2),M.steel,N);const o=new THREE.Object3D();
  let si=0,acc=0;for(let k=0;k<N;k++){const s=k*total/N;while(si<seg.length-1&&acc+seg[si]<s){acc+=seg[si];si++;}
    const t=(s-acc)/seg[si];const p=path[si].clone().lerp(path[si+1],t);const dir=path[si+1].clone().sub(path[si]).normalize();
    o.position.set(x,p.x,p.y);o.rotation.set(Math.atan2(dir.y,dir.x),0,0);o.updateMatrix();plates.setMatrixAt(k,o.matrix);rollers.setMatrixAt(k,o.matrix);}
  plates.castShadow=true;g.add(plates,rollers);return g;
}

export async function buildBike(base='split/',mountBase='mount/'){
  const M=materials();
  const G=new THREE.Group();G.name='bike';
  const names=['Eride_RAW_Model','Seat','battery_holder','motor','top_clamp','bottom_clamp','tube_a','tube_b','cap_a','cap_b','fork_lowers',
    'bar','grip_a','grip_b','sprock','peg_a','peg_b'];
  const geo={};await Promise.all(names.map(async n=>geo[n]=await loadSTL(base+n+'.stl')));
  const [gBr,gFin,gCtrl,gFb]=await Promise.all([mountBase+'bracket_v8.stl',mountBase+'fin_v8.stl',mountBase+'contrloer_stls/obj_1_contrloer.stl',mountBase+'footbrake_stls/obj_1_footbrake%20(3).stl'].map(loadSTL));
  const add=(g,mat,opts,name)=>{const m=new THREE.Mesh(typeof g==='string'?geo[g]:g,mat);m.name=name||g;m.castShadow=m.receiveShadow=true;place(m,opts);G.add(m);return m;};
  const parts={};const tiList=[];
  const bolt=(p,d,r=1.1,h=1)=>{const b=tiBolt(M,r,h);orient(b,p,d);b.name='ti_bolt';b.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(b);tiList.push(b);return b;};

  // ---- frame (riding pose). The swing-arm's moulded hugger is black plastic like the real bike ----
  const [gHug,gFrame]=splitGeo(geo.Eride_RAW_Model,(x,y,z)=>z>25.2&&y<-9.6&&y>-23.5&&x>17&&x<33);
  parts.frame=add(gFrame,M.frame,{},'frame');parts.hugger=add(gHug,M.plastic,{},'hugger');

  // ---- fork: kit crowns/stanchions/lowers, black anodised crowns, gold stanchions, black lowers ----
  const Fw=F,Aw=A,Lw=L;
  parts.topClamp=add('top_clamp',M.anoBlack,{pivot:[210.1,152.1,0],ex:Fw.clone().negate(),ey:Lw.clone().negate(),ez:Aw,at:fork(0,0,7.0)});
  parts.botClamp=add('bottom_clamp',M.anoBlack,{pivot:[193.3,165.1,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,-11.4)});
  parts.tubeA=add('tube_a',M.gold,{pivot:[191.35,89.95,0],ex:Fw,ey:Lw,ez:Aw,at:fork(10,0,-38)});
  parts.tubeB=add('tube_b',M.gold,{pivot:[191.15,101.5,0],ex:Fw,ey:Lw,ez:Aw,at:fork(-10,0,-38)});
  parts.capA=add('cap_a',M.anoBlack,{pivot:[147.3,110,0],ex:Fw,ey:Lw,ez:Aw.clone().multiplyScalar(.45),at:fork(10,0,17)});
  parts.capB=add('cap_b',M.anoBlack,{pivot:[136.15,110,0],ex:Fw,ey:Lw,ez:Aw.clone().multiplyScalar(.45),at:fork(-10,0,17)});
  parts.lowers=add('fork_lowers',M.black,{pivot:[191,131,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,U_AXLE-3.5)});
  for(const l of[-10,10]){ // dust seals + top-out ring where the stanchion enters the lower
    const seal=new THREE.Mesh(new THREE.CylinderGeometry(3.25,3.6,1.2,32),M.black);seal.quaternion.setFromUnitVectors(V(0,1,0),Aw);seal.position.copy(fork(l,0,U_AXLE-3.5+44.6));seal.castShadow=true;G.add(seal);}
  // ---- wheels: 17" both ends ----
  const fWheel=wheel(M,{R:R_FRONT,rimR:20.1,tyreW:9.2,hubL:-4.6,hubR:4.6});fWheel.position.copy(FRONT_AXLE);fWheel.name='front_wheel';G.add(fWheel);
  const RX=21.2;                                                  // rear rotor plane (LEFT side, like the real bike)
  const rWheel=wheel(M,{R:R_REAR,rimR:20.1,tyreW:11,hubL:RX+.2-25,hubR:30.4-25});rWheel.position.copy(REAR_AXLE);rWheel.name='rear_wheel';G.add(rWheel);
  // axles (titanium) with nuts
  G.add(rod(FRONT_AXLE.clone().add(V(-13.6,0,0)),FRONT_AXLE.clone().add(V(13.6,0,0)),.75,M.ti));
  G.add(rod(REAR_AXLE.clone().add(V(-9.6,0,0)),REAR_AXLE.clone().add(V(9.6,0,0)),.75,M.ti));

  // ---- drive (RIGHT side): rear sprocket, chain to the motor sprocket ----
  const CX=31.1;
  add('sprock',M.anoBlack,{pivot:[12.5,12.45,.5],ex:V(0,1,0),ey:V(0,0,-1),ez:V(-.6,0,0),at:V(CX,REAR_AXLE.y,REAR_AXLE.z)},'rear_sprocket');
  const MS=V(CX,10.3,10.0);                                             // motor output shaft
  {G.add(rod(V(27.5,10.3,10),MS,.7,M.steel));const fs=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,.6,24).rotateZ(Math.PI/2),M.anoBlack);fs.position.copy(MS);G.add(fs);
   G.add(chainLoop(M,MS,2.9,REAR_AXLE,12.2,CX));}

  // ---- REAR BRAKE (LEFT side): Ultra Bee caliper on the EXZMOTO bracket_v8 + fin_v8 ----
  const RR=10.6/13.65;
  const rotorG=await loadSTL(base+'Brake_Rotor.stl');
  parts.rearRotor=add(rotorG,M.rotor,{pivot:[13.65,13.65,.5],ex:V(0,RR,0),ey:V(0,0,-RR),ez:V(-.4,0,0),at:V(RX,REAR_AXLE.y,REAR_AXLE.z)},'rear_rotor');
  const SA_PIVOT=V(25,-.8,16.5);
  const dW=SA_PIVOT.clone().sub(REAR_AXLE);dW.x=0;dW.normalize();     // along the swing-arm (forward)
  const nW=V(1,0,0).cross(dW).normalize();                            // perpendicular, up
  const C=BR.C;const sl=[BR.D[0]-C[0],BR.D[1]-C[1]];const sn=Math.hypot(...sl);const sH=[sl[0]/sn,sl[1]/sn];
  const pH=[sH[1],-sH[0]];
  const exB=dW.clone().multiplyScalar(sH[0]).addScaledVector(nW,pH[0]).multiplyScalar(KIT);
  const eyB=dW.clone().multiplyScalar(sH[1]).addScaledVector(nW,pH[1]).multiplyScalar(KIT);
  const ezB=V(-KIT,0,0);                                             // print +Z faces outboard (left)
  const CAL_HW=2.2,BR_IN=RX-CAL_HW;                                  // bracket inboard face = caliper outboard face
  const basis=new THREE.Matrix4().makeBasis(exB,eyB,ezB);
  const brMat=basis.clone();brMat.setPosition(V(BR_IN,REAR_AXLE.y,REAR_AXLE.z).sub(V(C[0],C[1],0).applyMatrix4(basis)));
  const brW=(p,z=0)=>V(p[0],p[1],z).applyMatrix4(brMat);
  const bracket=new THREE.Mesh(gBr,M.bracket);bracket.name='exz_bracket';bracket.castShadow=bracket.receiveShadow=true;bracket.matrixAutoUpdate=false;bracket.matrix.copy(brMat);G.add(bracket);parts.bracket=bracket;
  {const gm=FIN.holes.reduce((a,h)=>[a[0]+h[0]/3,a[1]+h[1]/3],[0,0]),bm=BR.fin.reduce((a,h)=>[a[0]+h[0]/3,a[1]+h[1]/3],[0,0]);
   const m=new THREE.Matrix4().makeTranslation(bm[0],bm[1],-FIN.T).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI/4)).multiply(new THREE.Matrix4().makeTranslation(-gm[0],-gm[1],0));
   const fin=new THREE.Mesh(gFin,M.bracket);fin.name='exz_fin';fin.castShadow=fin.receiveShadow=true;fin.matrixAutoUpdate=false;fin.matrix.copy(brMat.clone().multiply(m));G.add(fin);parts.fin=fin;
   for(const h of BR.fin)bolt(brW(h,BR.T),V(-1,0,0),.42,.35);}
  let calTop;
  {const pa=brW(BR.A),pb=brW(BR.B);const mid=pa.clone().add(pb).multiplyScalar(.5);
   const ax=REAR_AXLE.clone();ax.x=RX;const radial=mid.clone();radial.x=RX;radial.sub(ax);const rad=radial.length();radial.normalize();
   const tan=V(1,0,0).cross(radial).normalize();
   const cal=ultraBeeCaliper(M);cal.name='ultrabee_caliper';
   const holder=new THREE.Group();holder.add(cal);cal.scale.set(.62,.82,.8);
   holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),radial,tan));  // banjo side faces outboard (left)
   holder.position.copy(ax).addScaledVector(radial,Math.max(rad,9.6));
   cal.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(holder);parts.caliper=holder;
   calTop=holder.position.clone().addScaledVector(radial,2.4).add(V(-1.6,0,0));
   bolt(brW(BR.A,BR.T),V(-1,0,0),.62,.5);bolt(brW(BR.B,BR.T),V(-1,0,0),.62,.5);
   const stop=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.6,16).rotateZ(Math.PI/2),M.anoBlack);stop.position.copy(brW(BR.D,BR.T/2));G.add(stop);}
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;bolt(V(RX-.2,REAR_AXLE.y+Math.cos(a)*3.6,REAR_AXLE.z+Math.sin(a)*3.6),V(-1,0,0),.42,.35);}

  // ---- cockpit: tall silver risers on the top crown, silver bar ABOVE the fork, grips, levers ----
  const BAR=fork(0,-2.2,25.6);
  for(const l of[-3.4,3.4]){const r=rod(fork(l,-1.4,17),fork(l,-2.2,24.2),1.25,M.alu,24);G.add(r);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(2.6,4.2,1.6),M.alu);cap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),Fw,Aw));cap.position.copy(BAR.clone().add(V(l,0,0)).addScaledVector(Aw,1.9));cap.castShadow=true;G.add(cap);
    bolt(BAR.clone().add(V(l,0,0)).addScaledVector(Aw,2.7).addScaledVector(Fw,1.3),Aw,.4,.35);bolt(BAR.clone().add(V(l,0,0)).addScaledVector(Aw,2.7).addScaledVector(Fw,-1.3),Aw,.4,.35);}
  parts.bar=add('bar',M.alu,{pivot:[155.5,92.5,40],ex:Fw,ey:Aw,ez:V(1,0,0),at:BAR});
  add('grip_a',M.rubber,{pivot:[439.5,99.6,0],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:BAR.clone().add(V(31.5,0,0))});
  add('grip_b',M.rubber,{pivot:[427.1,99.7,16],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:BAR.clone().add(V(-31.5,0,0))});
  for(const s of[-1,1]){const lv=brakeLever(M,s);lv.position.copy(BAR.clone().add(V(s*22.5,0,0)));lv.name='lever';G.add(lv);}
  {const np=frontPlate(M);np.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),Aw,Fw));np.position.copy(fork(0,5.2,-3.5));np.name='number_plate';G.add(np);
   for(const u of[-8,3])for(const l of[-10,10]){const st=new THREE.Mesh(new THREE.TorusGeometry(3.15,.32,8,24),M.rubber);st.quaternion.setFromUnitVectors(V(0,0,1),Aw);st.position.copy(fork(l,0,u));G.add(st);}}

  // ---- body: seat behind the battery lid (lid sits in front of the seat like the real bike) ----
  {const a=1.08;parts.seat=add('Seat',M.seat,{pivot:[9.9,22.9,18.5],ex:V(-1,0,0),ey:V(0,-Math.cos(a),Math.sin(a)),ez:V(0,Math.sin(a),Math.cos(a)),at:V(25,-23.47,66.22)});}
  parts.cover=add('battery_holder',M.plastic,{pivot:[10.87,13.7,5.4],ex:V(1,0,0),ey:V(0,1,0),ez:V(0,0,1),at:V(25,17.6,54)});
  // rear fender under the seat tail
  {const sh=new THREE.Shape();const pts=[[-26,63.4],[-35,65.0],[-44,67.6],[-51,70.6],[-54.5,72.0],[-55.2,70.9],[-51.5,69.0],[-44.5,66.0],[-35.5,63.6],[-26,62.0]];
   sh.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))sh.lineTo(p[0],p[1]);
   const fg=new THREE.ExtrudeGeometry(sh,{depth:11,bevelEnabled:true,bevelThickness:.4,bevelSize:.4,bevelSegments:3,curveSegments:8});
   const fen=new THREE.Mesh(fg,M.plastic);fen.matrixAutoUpdate=false;fen.matrix.makeBasis(V(0,1,0),V(0,0,1),V(1,0,0)).setPosition(19.5,0,0);
   fen.castShadow=true;fen.name='rear_fender';G.add(fen);parts.fender=fen;}
  // motor: lateral axis, round cover on the left, inside the lower frame in front of the swing-arm pivot
  parts.motor=add('motor',M.anoBlack,{pivot:[0,0,0],ex:V(0,1,0),ey:V(0,0,-1),ez:V(-.69,0,0),at:V(28.2,1,20)});
  {const cov=new THREE.Mesh(new THREE.CylinderGeometry(5.4,5.4,.5,48).rotateZ(Math.PI/2),M.alu);cov.position.set(15.9,10.3,10);G.add(cov);
   for(let i=0;i<6;i++){const a=i/6*Math.PI*2;bolt(V(15.6,10.3+Math.cos(a)*4.6,10+Math.sin(a)*4.6),V(-1,0,0),.35,.3);}}
  // skid plate under the motor
  {const sk=new THREE.Mesh(new THREE.BoxGeometry(17,30,.7),M.black);sk.position.set(25,13,1.9);sk.rotation.x=.04;sk.castShadow=sk.receiveShadow=true;G.add(sk);}
  // rear shock: swing-arm tab -> frame mount under the seat
  {const sh=realShock(M,V(25,-7.6,28.2),V(25,12.6,40.6));sh.name='shock';G.add(sh);parts.shock=sh;}

  // ---- EBMX V3 controller (user STL) INSIDE the frame bay, along the front down-member, finned face out (left) ----
  {const k=.34,th=.42;const d=V(0,Math.sin(th),Math.cos(th)),p=V(0,Math.cos(th),-Math.sin(th));
   const at=V(25,26.6,22.6);  // bottom-front edge, just behind the down-member's inner face
   const m=add(gCtrl,M.ctrlBody,{pivot:[127.9,110.1,0],ex:V(-k,0,0),ey:p.clone().multiplyScalar(-k),ez:d.clone().multiplyScalar(k),at},'ebmx_v3');parts.ctrl=m;
   const cols=[0x1d4ed8,0xf5c518,0x22aa55];
   cols.forEach((cl,i)=>{const s=at.clone().addScaledVector(p,-2-i*2.4).add(V(-1.2+i*1.2,0,0));
     const c=new THREE.CatmullRomCurve3([s,s.clone().add(V(0,-1,-2.2)),V(23+i*1.5,18,19),V(22.5+i*1.5,14,16.4)]);
     G.add(new THREE.Mesh(new THREE.TubeGeometry(c,24,.42,10),new THREE.MeshStandardMaterial({color:cl,roughness:.5})));});}

  // ---- foot controls ----
  // LEFT: user foot-brake (mirrored for the left side): polished hanger + pedal, BLACK master cylinder, with a footpeg
  {const isMC=(x,y,z)=>z>20.2;
   const [gMC,gHang]=splitGeo(gFb,isMC);
   const k=.65,opts={pivot:[120.22,125.4,1.3],ex:V(-k,0,0),ey:V(0,k,0),ez:V(0,0,k),at:V(12.65,-1,.9)};
   const h=add(gHang,M.alu,opts,'footbrake');const mc=add(gMC,M.anoBlack,opts,'footbrake_mc');parts.footbrake=h;
   bolt(V(12.6,-4.5,9.5),V(-1,0,0),.7,.5);bolt(V(12.6,3.5,9.5),V(-1,0,0),.7,.5);
   // brake line: master cylinder -> along the swing-arm -> caliper banjo
   const hose=new THREE.CatmullRomCurve3([V(7,-6,18.6),V(9,-10,19.5),V(15.6,-22,20.5),V(16.4,-33,15.5),V(17,-40,14.5),calTop]);
   G.add(new THREE.Mesh(new THREE.TubeGeometry(hose,60,.36,10),M.rubber));}
  parts.pegL=add('peg_a',M.alu,{pivot:[177.9,194,0],ex:V(.75,0,0),ey:V(0,.75,0),ez:V(0,0,.75),at:V(4.6,-1.1,.9)},'peg_left');
  parts.pegR=add('peg_b',M.alu,{pivot:[144.8,194,0],ex:V(.75,0,0),ey:V(0,.75,0),ez:V(0,0,.75),at:V(45.4,-1.1,.9)},'peg_right');
  {const sh=new THREE.Shape();sh.moveTo(-4.5,0);sh.lineTo(4.5,0);sh.lineTo(3.2,9.5);sh.lineTo(-2.5,10.5);sh.lineTo(-4.5,4);sh.lineTo(-4.5,0);
   const hg=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:1.1,bevelEnabled:true,bevelThickness:.2,bevelSize:.2,bevelSegments:2}),M.alu);
   hg.matrixAutoUpdate=false;hg.matrix.makeBasis(V(0,1,0),V(0,0,1),V(1,0,0)).setPosition(37.3,-1,.9);hg.castShadow=true;G.add(hg);
   const arm=new THREE.Mesh(new THREE.BoxGeometry(8.2,3.6,2.4),M.alu);arm.position.set(41.6,-1.1,2.1);arm.castShadow=true;G.add(arm);
   bolt(V(38.6,-3,7),V(1,0,0),.7,.5);bolt(V(38.6,1.5,8.5),V(1,0,0),.7,.5);}
  // ---- titanium hardware ----
  for(const l of[-10,10])bolt(fork(l,-4.6,15),Fw.clone().negate(),.85,.9);
  for(const l of[-10,10])bolt(fork(l,-4.6,-9),Fw.clone().negate(),.85,.9);
  bolt(fork(0,0,17.1),Aw,1.4,1.0);
  bolt(FRONT_AXLE.clone().add(V(13.6,0,0)),V(1,0,0),1.5,1.1);
  bolt(FRONT_AXLE.clone().add(V(-13.6,0,0)),V(-1,0,0),1.5,1.1);
  bolt(REAR_AXLE.clone().add(V(9.6,0,0)),V(1,0,0),1.5,1.1);
  bolt(REAR_AXLE.clone().add(V(-9.6,0,0)),V(-1,0,0),1.5,1.1);
  for(const s of[-1,1])bolt(V(25+s*12.3,-.8,16.5),V(s,0,0),1.4,1.0);
  G.userData={parts,M,tiList,FRONT_AXLE,REAR_AXLE,GROUND_Z:GROUND,fork,brW};
  return G;
}
