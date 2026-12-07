// Assembles the MakerWorld E Ride Pro SS print-kit parts (each laid flat on the print bed)
// into a riding-position bike, then adds the EXZMOTO upgrades built in code:
// Ultra Bee front brake (EXZMOTO bracket + rotor guard + caliper), EBMX V3 controller, titanium hardware.
// Units: millimetres of the print kit. World: +Y forward, +Z up, +X = rider's right.
import * as THREE from 'three';
import {GLTFLoader} from './lib/addons/loaders/GLTFLoader.js';
import {mergeVertices} from './lib/addons/utils/BufferGeometryUtils.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export async function loadSTL(url){
  const buf=await (await fetch(url)).arrayBuffer();const dv=new DataView(buf);
  const n=dv.getUint32(80,true);const pos=new Float32Array(n*9);
  for(let i=0;i<n;i++){const o=84+i*50+12;for(let k=0;k<9;k++)pos[i*9+k]=dv.getFloat32(o+k*4,true);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g=mergeVertices(g,1e-3);g.computeVertexNormals();return g;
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
const R_REAR=28.9,R_FRONT=30.5;
export const REAR_AXLE=V(25,-49,4.05);
const GROUND=REAR_AXLE.z-R_REAR;
const U_AXLE=(GROUND+R_FRONT-HEAD_C.z-7.5*F.z)/A.z; // fork-u of front axle (axle 7.5 ahead of leg axis)
export const FRONT_AXLE=fork(0,7.5,U_AXLE);
export const GROUND_Z=GROUND;
export {fork,A as STEER_AXIS,F as FORK_FWD};

export function materials(){
  const M={};
  M.frame=new THREE.MeshPhysicalMaterial({color:0x0c0d12,metalness:.85,roughness:.32,clearcoat:.6,clearcoatRoughness:.25});
  M.blue=new THREE.MeshPhysicalMaterial({color:0x1d4ed8,metalness:.9,roughness:.25,clearcoat:.5});
  M.chrome=new THREE.MeshStandardMaterial({color:0xe8ebf0,metalness:1,roughness:.08});
  M.gold=new THREE.MeshStandardMaterial({color:0xd4a64a,metalness:1,roughness:.18});
  M.steel=new THREE.MeshStandardMaterial({color:0xb9bec7,metalness:1,roughness:.22});
  M.rubber=new THREE.MeshStandardMaterial({color:0x141416,metalness:0,roughness:.85});
  M.rim=new THREE.MeshStandardMaterial({color:0x101114,metalness:.8,roughness:.3});
  M.seat=new THREE.MeshPhysicalMaterial({color:0x0b0b0d,metalness:0,roughness:.72,sheen:.35,sheenColor:new THREE.Color(0x667799)});
  M.plastic=new THREE.MeshPhysicalMaterial({color:0x0e0f14,metalness:.1,roughness:.25,clearcoat:1,clearcoatRoughness:.08});
  M.ti=new THREE.MeshPhysicalMaterial({color:0x9aa0b4,metalness:1,roughness:.18,iridescence:1,iridescenceIOR:1.9,iridescenceThicknessRange:[260,520]});
  M.bronze=new THREE.MeshPhysicalMaterial({color:0x8a6a3a,metalness:.95,roughness:.3,clearcoat:.4});
  M.ctrlBody=new THREE.MeshPhysicalMaterial({color:0x15171d,metalness:.85,roughness:.38});
  M.screen=new THREE.MeshStandardMaterial({color:0x05070d,emissive:0x2563eb,emissiveIntensity:.6,roughness:.2});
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
    const half=new THREE.Mesh(geo,M.bronze);half.rotation.y=Math.PI/2;half.position.x=s>0?.75:-2.45;g.add(half);
    for(const pz of[-2.6,2.6]){const p=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.9,24),M.bronze);p.rotation.z=Math.PI/2;p.position.set(s*3.05,0,pz);g.add(p);}
  }
  const bridge=new THREE.Mesh(new THREE.BoxGeometry(5.6,1.4,w*.8),M.bronze);bridge.position.set(0,h/2-.2,0);g.add(bridge);
  // banjo + bleed nipple
  const banjo=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.6,16),M.chrome);banjo.position.set(-2.9,h/2+.9,3.4);g.add(banjo);
  const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.9,h/2+1.7,3.4),V(-3.2,h/2+6,3),V(-4,h/2+14,-1)]),16,.55,8),M.rubber);g.add(hose);
  const nip=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,1.6,12),M.chrome);nip.position.set(-2.9,h/2+.8,-3.6);g.add(nip);
  // logo
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.fillStyle='rgba(0,0,0,0)';x.fillRect(0,0,256,64);x.fillStyle='#1a1206';x.font='italic bold 46px Arial';x.textBaseline='middle';x.fillText('SurRon',20,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const lg=new THREE.Mesh(new THREE.PlaneGeometry(7,1.75),new THREE.MeshStandardMaterial({map:t,transparent:true,metalness:.6,roughness:.4}));
  lg.rotation.y=-Math.PI/2;lg.position.set(-2.82-.35,0,0);g.add(lg);
  return g;
}

function brakeLever(M,side){ // perch + master cylinder + blade; side +1 = right
  const g=new THREE.Group();
  const perch=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,3.2,20).rotateZ(Math.PI/2),M.blue);g.add(perch);
  const res=new THREE.Mesh(new THREE.BoxGeometry(3.4,3.6,2.4),M.blue);res.position.set(side*-1.2,-0.6,2.6);g.add(res);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(3.6,3.8,.5),M.ti);cap.position.set(side*-1.2,-0.6,3.95);g.add(cap);
  const blade=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,3,0),V(side*4,7,-.5),V(side*10,8.5,-1.4),V(side*16,7.6,-2.2)]),24,.75,10),M.blue);g.add(blade);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(.95,14,10),M.blue);tip.position.set(side*16,7.6,-2.2);g.add(tip);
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
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,len*.55,24).rotateX(Math.PI/2),M.gold);tube.position.z=len*.62;body.add(tube);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,len*.5,16).rotateX(Math.PI/2),M.chrome);rod.position.z=len*.28;body.add(rod);
  const pts=[];for(let i=0;i<=220;i++){const t=i/220,a2=t*Math.PI*2*7;pts.push(V(Math.cos(a2)*2.35,Math.sin(a2)*2.35,len*.16+t*len*.62));}
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),440,.42,8),M.blue));
  const res=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,len*.45,20).rotateX(Math.PI/2),M.gold);res.position.set(0,2.9,len*.66);body.add(res);
  const knob=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,.9,18).rotateX(Math.PI/2),M.blue);knob.position.set(0,2.9,len*.9);body.add(knob);
  body.traverse(o=>{if(o.isMesh)o.castShadow=true});
  g.add(body);g.position.copy(a);g.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());
  return g;
}

export async function buildBike(base='split/'){
  const M=materials();
  const G=new THREE.Group();G.name='bike';
  const names=['Eride_RAW_Model','Seat','battery_holder','motor','top_clamp','bottom_clamp','tube_a','tube_b','cap_a','cap_b','fork_lowers',
    'fw_half_a','fw_half_b','rw_half_a','rw_half_b','axle_a','axle_b','bar','lever_a','lever_b','grip_a','grip_b','Brake_Rotor','sprock','screen'];
  const geo={};await Promise.all(names.map(async n=>geo[n]=await loadSTL(base+n+'.stl')));
  const add=(n,mat,opts,name)=>{const m=new THREE.Mesh(geo[n],mat);m.name=name||n;m.castShadow=m.receiveShadow=true;place(m,opts);G.add(m);return m;};
  const parts={};
  // frame (already in riding pose)
  parts.frame=add('Eride_RAW_Model',M.frame,{});
  // ---- front end ----
  const Fw=F,Aw=A,Lw=L;
  parts.topClamp=add('top_clamp',M.blue,{pivot:[210.1,152.1,0],ex:Fw.clone().negate(),ey:Lw.clone().negate(),ez:Aw,at:fork(0,0,7.0)});
  parts.botClamp=add('bottom_clamp',M.blue,{pivot:[193.3,165.1,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,-11.4)});
  parts.tubeA=add('tube_a',M.gold,{pivot:[191.35,89.95,0],ex:Fw,ey:Lw,ez:Aw,at:fork(10,0,-38)});
  parts.tubeB=add('tube_b',M.gold,{pivot:[191.15,101.5,0],ex:Fw,ey:Lw,ez:Aw,at:fork(-10,0,-38)});
  parts.capA=add('cap_a',M.blue,{pivot:[147.3,110,0],ex:Fw,ey:Lw,ez:Aw,at:fork(10,0,17)});
  parts.capB=add('cap_b',M.blue,{pivot:[136.15,110,0],ex:Fw,ey:Lw,ez:Aw,at:fork(-10,0,17)});
  parts.lowers=add('fork_lowers',M.frame,{pivot:[191,131,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,U_AXLE-3.5)});
  // ---- wheels ----
  const wheelHalf=(n,c,center,side)=>add(n,M.rim,{pivot:[c[0],c[1],0],ex:V(0,1,0),ey:V(0,0,side),ez:V(side,0,0),at:center});
  wheelHalf('fw_half_a',[83,96.55],FRONT_AXLE,1);wheelHalf('fw_half_b',[147.65,151.8],FRONT_AXLE,-1);
  wheelHalf('rw_half_a',[85.8,160.2],REAR_AXLE,1);wheelHalf('rw_half_b',[145.05,87.3],REAR_AXLE,-1);
  // tyres: rubber overlay torus on each wheel for a proper tread look
  for(const [c,r,w] of[[FRONT_AXLE,R_FRONT,5.4],[REAR_AXLE,R_REAR,5.2]]){
    const t=new THREE.Mesh(new THREE.TorusGeometry(r-2.4,2.75,20,96),M.rubber);t.scale.set(1,1,w/5.5);t.rotation.y=Math.PI/2;t.position.copy(c);t.castShadow=true;G.add(t);
    // knobs
    const kn=new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,1.1,1.1),M.rubber,140);const d=new THREE.Object3D();
    for(let i=0;i<140;i++){const a=i/140*Math.PI*2,row=i%2;d.position.set(c.x+(row?1.3:-1.3),c.y+Math.cos(a)*(r-.1),c.z+Math.sin(a)*(r-.1));d.rotation.set(-a,0,0);d.updateMatrix();kn.setMatrixAt(i,d.matrix);}
    kn.castShadow=true;G.add(kn);
  }
  // axles (titanium)
  add('axle_a',M.ti,{pivot:[190.5,186.3,10.85],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:FRONT_AXLE},'ti_axle_front');
  add('axle_b',M.ti,{pivot:[178.7,187.4,12.5],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:REAR_AXLE},'ti_axle_rear');
  // rear sprocket (left) + rear rotor (right)
  add('sprock',M.blue,{pivot:[12.5,12.45,.5],ex:V(0,1,0),ey:V(0,0,-1),ez:V(-1,0,0),at:REAR_AXLE.clone().add(V(-5.2,0,0))});
  add('Brake_Rotor',M.steel,{pivot:[13.65,13.65,.5],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:REAR_AXLE.clone().add(V(5.0,0,0))},'rear_rotor');
  // ---- front brake: Ultra Bee kit on the left fork leg, outboard ----
  const fRot=add('Brake_Rotor',M.steel,{pivot:[13.65,13.65,.5],ex:V(0,1,0),ey:V(0,0,-1),ez:V(-1,0,0),at:FRONT_AXLE.clone().add(V(-15.6,0,0))},'front_rotor');
  fRot.matrix.multiply(new THREE.Matrix4().makeScale(1.05,1.05,1));
  // bracket + guard GLB
  const gl=await new GLTFLoader().loadAsync('assets/exzmoto-bracket-silver.glb');
  const br=gl.scene;const bb=new THREE.Box3().setFromObject(br);const bs=bb.getSize(V());const bc=bb.getCenter(V());
  const brWrap=new THREE.Group();br.position.sub(bc);brWrap.add(br);
  const k=30/Math.max(bs.x,bs.y);brWrap.scale.setScalar(k);
  // photo plane is XY facing +Z: face it outward (-X), keep "up" along the fork
  const brHold=new THREE.Group();brHold.add(brWrap);
  brHold.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Fw.clone().negate(),Aw,V(-1,0,0)));
  brHold.position.copy(FRONT_AXLE).add(V(-17.6,0,0)).addScaledVector(Aw,3.5).addScaledVector(Fw,-3.2);
  brHold.traverse(o=>{if(o.isMesh){o.castShadow=true;}});brHold.name='ultrabee_bracket';G.add(brHold);parts.bracket=brHold;
  const cal=ultraBeeCaliper(M);cal.name='ultrabee_caliper';
  // caliper straddles rotor at the rear-upper edge (behind leg)
  const calPos=FRONT_AXLE.clone().add(V(-15.6,0,0)).addScaledVector(Fw,-9.4).addScaledVector(Aw,8.2);
  cal.position.copy(calPos);cal.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),Fw.clone().multiplyScalar(-1).applyAxisAngle(V(1,0,0),.62).negate(),Fw.clone().applyAxisAngle(V(1,0,0),.62).cross(V(1,0,0)).negate()));
  cal.lookAt(cal.position.clone().add(V(0,0,1)));cal.rotateX(0);
  // simpler, explicit: caliper local Y = radial direction from axle, local Z = tangent
  {const rad=calPos.clone().sub(FRONT_AXLE.clone().add(V(-15.6,0,0)));rad.x=0;rad.normalize();const tan=V(1,0,0).cross(rad).normalize();
   cal.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),rad,tan));
   cal.position.copy(FRONT_AXLE.clone().add(V(-15.6,0,0))).addScaledVector(rad,12.1);}
  cal.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(cal);parts.caliper=cal;
  // titanium bolts: bracket to leg, caliper to bracket
  const tiList=[];
  const bolt=(p,d,r=1.1,h=1)=>{const b=tiBolt(M,r,h);orient(b,p,d);b.name='ti_bolt';G.add(b);tiList.push(b);return b;};
  // ---- cockpit ----
  parts.bar=add('bar',M.steel,{pivot:[155.5,92.5,40],ex:Fw,ey:Aw,ez:V(1,0,0),at:fork(0,-5.5,11.0)});
  add('grip_a',M.rubber,{pivot:[439.5,99.6,0],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:fork(31.5,-5.5,11.0).add(V(0,0,0))});
  add('grip_b',M.rubber,{pivot:[427.1,99.7,16],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:fork(-31.5,-5.5,11.0)});
  for(const s of[-1,1]){const lv=brakeLever(M,s);lv.position.copy(fork(s*22.5,-5.5,11.0));lv.name='lever';G.add(lv);}
  add('screen',M.screen,{pivot:[5,5.6,0],ex:V(1,0,0),ey:Fw,ez:Aw,at:fork(0,-7,17.5)});
  // ---- body ----
  parts.seat=add('Seat',M.seat,{pivot:[9.9,22.9,18.5],
    ex:V(-1,0,0), ey:V(0,-Math.cos(.661+.2),Math.sin(.661+.2)).normalize(), ez:V(0,Math.sin(.661+.2),Math.cos(.661+.2)).normalize(),
    at:V(25,-5,60.5)});
  parts.cover=add('battery_holder',M.plastic,{pivot:[10.87,13.7,5.4],ex:V(1,0,0),ey:V(0,1,0),ez:V(0,0,1),at:V(25,17,54)});
  parts.motor=add('motor',M.frame,{pivot:[14.5,11.5,8.9],ex:V(1,0,0),ey:V(0,1,0),ez:V(0,0,1),at:V(25,12,12)});
  const sh=coilover(M,V(25,-19.3,34.6),V(25,-4.8,41.6));sh.name='shock';G.add(sh);
  // footpegs
  for(const s of[-1,1]){const pg=footpeg(M,s);pg.position.set(25+s*12.6,-1,4.2);pg.name='footpeg';G.add(pg);}
  // ---- EBMX V3 controller (left side, under the seat, on the frame) ----
  const ctrl=ebmxController(M);ctrl.name='ebmx_v3';
  ctrl.position.set(11.2,-6,40);ctrl.rotation.set(-.12,0,0);ctrl.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(ctrl);parts.ctrl=ctrl;
  // ---- titanium hardware ----
  for(const l of[-10,10])bolt(fork(l,-4.6,12),Fw.clone().negate(),.95,1);   // top clamp pinch
  for(const l of[-10,10])bolt(fork(l,-4.6,-9),Fw.clone().negate(),.95,1);   // bottom clamp pinch
  bolt(fork(0,0,17.1),Aw,1.5,1.1);                                          // stem nut
  bolt(FRONT_AXLE.clone().add(V(14.6,0,0)),V(1,0,0),1.7,1.3);                // axle ends
  bolt(FRONT_AXLE.clone().add(V(-19.2,0,0)),V(-1,0,0),1.7,1.3);
  bolt(REAR_AXLE.clone().add(V(9.3,0,0)),V(1,0,0),1.7,1.3);
  bolt(REAR_AXLE.clone().add(V(-9.3,0,0)),V(-1,0,0),1.7,1.3);
  for(const s of[-1,1])bolt(V(25+s*12.9,1.5,11.2),V(s,0,0),1.5,1.1);       // swing-arm pivot
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;                                 // rotor bolts
    bolt(FRONT_AXLE.clone().add(V(-16.3,Math.cos(a)*4.6,Math.sin(a)*4.6)),V(-1,0,0),.62,.55);
    bolt(REAR_AXLE.clone().add(V(5.6,Math.cos(a)*4.6,Math.sin(a)*4.6)),V(1,0,0),.62,.55);}
  for(const [df,du] of[[-3,-1.5],[-8,6.5]])bolt(FRONT_AXLE.clone().add(V(-18.4,0,0)).addScaledVector(Fw,df).addScaledVector(Aw,du+3.5),V(-1,0,0),1.0,.9); // bracket to leg
  G.userData={parts,M,tiList,FRONT_AXLE,REAR_AXLE,GROUND_Z:GROUND,fork};
  return G;
}
