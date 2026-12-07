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
const R_REAR=28.9,R_FRONT=30.5;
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
  M.frame=new THREE.MeshPhysicalMaterial({color:0x1433a8,metalness:.7,roughness:.3,clearcoat:1,clearcoatRoughness:.03});
  M.black=new THREE.MeshPhysicalMaterial({color:0x111216,metalness:.35,roughness:.42,clearcoat:.5,clearcoatRoughness:.2});
  M.anoBlack=new THREE.MeshPhysicalMaterial({color:0x0d0e12,metalness:.8,roughness:.36});
  M.blue=M.frame;
  M.chrome=new THREE.MeshStandardMaterial({color:0xe8ebf0,metalness:1,roughness:.08});
  M.gold=new THREE.MeshPhysicalMaterial({color:0xc9962f,metalness:1,roughness:.16,clearcoat:.6});
  M.steel=new THREE.MeshStandardMaterial({color:0xc3c8d0,metalness:1,roughness:.2});
  M.alu=new THREE.MeshStandardMaterial({color:0xbfc3c9,metalness:1,roughness:.32});
  M.rotor=new THREE.MeshStandardMaterial({color:0x8d9198,metalness:1,roughness:.38});
  M.rubber=new THREE.MeshStandardMaterial({color:0x121214,metalness:0,roughness:.78});
  M.rim=new THREE.MeshPhysicalMaterial({color:0x0e0f12,metalness:.6,roughness:.35,clearcoat:.4});
  M.seat=new THREE.MeshPhysicalMaterial({color:0x0b0b0d,metalness:0,roughness:.8,sheen:.25,sheenColor:new THREE.Color(0x555a66)});
  M.plastic=new THREE.MeshPhysicalMaterial({color:0x101115,metalness:0,roughness:.5,clearcoat:.3});
  M.ti=new THREE.MeshPhysicalMaterial({color:0xa4a9b8,metalness:1,roughness:.2,iridescence:.45,iridescenceIOR:1.6,iridescenceThicknessRange:[300,420]});
  M.bronze=M.anoBlack;
  M.caliper=new THREE.MeshPhysicalMaterial({color:0x121316,metalness:.7,roughness:.33,clearcoat:.5});
  M.ctrlBody=new THREE.MeshPhysicalMaterial({color:0x16181d,metalness:.75,roughness:.4});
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
  const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.9,h/2+1.7,3.4),V(-3.2,h/2+6,3),V(-4,h/2+14,-1)]),16,.55,8),M.rubber);g.add(hose);
  const nip=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,1.6,12),M.chrome);nip.position.set(-2.9,h/2+.8,-3.6);g.add(nip);
  // logo
  const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
  x.fillStyle='rgba(0,0,0,0)';x.fillRect(0,0,256,64);x.fillStyle='#e9ecf2';x.font='italic bold 46px Arial';x.textBaseline='middle';x.fillText('SurRon',20,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const lg=new THREE.Mesh(new THREE.PlaneGeometry(7,1.75),new THREE.MeshStandardMaterial({map:t,transparent:true,metalness:.6,roughness:.4}));
  lg.rotation.y=-Math.PI/2;lg.position.set(-2.82-.35,0,0);g.add(lg);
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
const KIT=0.093;                       // real mm -> kit units (rear wheel R28.9 kit ~ 310 mm real)
// bracket_v8 print coordinates (mm): C = axle hole, A/B = caliper bolts, D = anti-rotation slot, small holes = fin bolts
const BR={C:[49.45,-27.68],A:[-56.41,52.19],B:[13.76,44.35],D:[10,-30],T:11.8,fin:[[-17.14,-56.83],[2.17,-54.12],[21.48,-51.4]]};
const FIN={holes:[[-71.52,-20.81],[-59.78,-5.25],[-48.01,10.41]],T:5};

function numberPlate(M){
  const g=new THREE.Group();
  const sh=new THREE.Shape();const w=8.2,h=10.5,r=2.4;
  sh.moveTo(-w+r,-h);sh.lineTo(w-r,-h);sh.quadraticCurveTo(w,-h,w,-h+r);sh.lineTo(w*.92,h-r);sh.quadraticCurveTo(w*.9,h,w*.9-r,h);
  sh.lineTo(-w*.9+r,h);sh.quadraticCurveTo(-w*.9,h,-w*.92,h-r);sh.lineTo(-w,-h+r);sh.quadraticCurveTo(-w,-h,-w+r,-h);
  const plate=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.6,bevelEnabled:true,bevelThickness:.2,bevelSize:.2,bevelSegments:2}),M.plastic);g.add(plate);
  const c=document.createElement('canvas');c.width=256;c.height=320;const x=c.getContext('2d');
  x.fillStyle='#1d3bd1';x.font='bold italic 250px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('1',128,180);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const num=new THREE.Mesh(new THREE.PlaneGeometry(9,11.2),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.4}));num.position.set(0,-2.6,.85);g.add(num);
  // twin LED headlight pod on top
  const pod=new THREE.Mesh(new THREE.BoxGeometry(9,3.4,2.6),M.anoBlack);pod.position.set(0,h+.4,1);g.add(pod);
  for(const sx of[-2.2,2.2]){const l=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.35,.4,24).rotateX(Math.PI/2),M.screen);l.position.set(sx,h+.4,2.35);g.add(l);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
function barClamp(M){ // stem / bar-clamp block, axis X = bar
  const g=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(9,4.6,3.2),M.alu);base.position.z=-1.6;g.add(base);
  for(const sx of[-2.6,2.6]){const cp=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,2.6,24,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(Math.PI/2),M.alu);cp.position.x=sx;g.add(cp);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}

export async function buildBike(base='split/',mountBase='mount/'){
  const M=materials();
  const G=new THREE.Group();G.name='bike';
  const names=['Eride_RAW_Model','Seat','battery_holder','motor','top_clamp','bottom_clamp','tube_a','tube_b','cap_a','cap_b','fork_lowers',
    'fw_half_a','fw_half_b','rw_half_a','rw_half_b','axle_a','axle_b','bar','grip_a','grip_b','Brake_Rotor','sprock','peg_b'];
  const geo={};await Promise.all(names.map(async n=>geo[n]=await loadSTL(base+n+'.stl')));
  const [gBr,gFin,gCtrl,gFb]=await Promise.all([mountBase+'bracket_v8.stl',mountBase+'fin_v8.stl',mountBase+'contrloer_stls/obj_1_contrloer.stl',mountBase+'footbrake_stls/obj_1_footbrake%20(3).stl'].map(loadSTL));
  const add=(g,mat,opts,name)=>{const m=new THREE.Mesh(typeof g==='string'?geo[g]:g,mat);m.name=name||g;m.castShadow=m.receiveShadow=true;place(m,opts);G.add(m);return m;};
  const parts={};const tiList=[];
  const bolt=(p,d,r=1.1,h=1)=>{const b=tiBolt(M,r,h);orient(b,p,d);b.name='ti_bolt';b.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(b);tiList.push(b);return b;};

  // frame (already in riding pose)
  parts.frame=add('Eride_RAW_Model',M.frame,{});

  // ---- front end ----
  const Fw=F,Aw=A,Lw=L;
  parts.topClamp=add('top_clamp',M.alu,{pivot:[210.1,152.1,0],ex:Fw.clone().negate(),ey:Lw.clone().negate(),ez:Aw,at:fork(0,0,7.0)});
  parts.botClamp=add('bottom_clamp',M.alu,{pivot:[193.3,165.1,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,-11.4)});
  parts.tubeA=add('tube_a',M.gold,{pivot:[191.35,89.95,0],ex:Fw,ey:Lw,ez:Aw,at:fork(10,0,-38)});
  parts.tubeB=add('tube_b',M.gold,{pivot:[191.15,101.5,0],ex:Fw,ey:Lw,ez:Aw,at:fork(-10,0,-38)});
  parts.capA=add('cap_a',M.anoBlack,{pivot:[147.3,110,0],ex:Fw,ey:Lw,ez:Aw,at:fork(10,0,17)});
  parts.capB=add('cap_b',M.anoBlack,{pivot:[136.15,110,0],ex:Fw,ey:Lw,ez:Aw,at:fork(-10,0,17)});
  parts.lowers=add('fork_lowers',M.black,{pivot:[191,131,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,U_AXLE-3.5)});

  // ---- wheels (hubs narrowed so the rotor + caliper have real clearance) ----
  const wheelHalf=(n,c,center,side,k)=>add(n,M.rim,{pivot:[c[0],c[1],0],ex:V(0,1,0),ey:V(0,0,side),ez:V(side*k,0,0),at:center});
  wheelHalf('fw_half_a',[83,96.55],FRONT_AXLE,1,.72);wheelHalf('fw_half_b',[147.65,151.8],FRONT_AXLE,-1,.72);
  wheelHalf('rw_half_a',[85.8,160.2],REAR_AXLE,1,.6);wheelHalf('rw_half_b',[145.05,87.3],REAR_AXLE,-1,.6);
  // street tyres like the real bike (smooth crown + tread grooves)
  for(const [c,r] of[[FRONT_AXLE,R_FRONT],[REAR_AXLE,R_REAR]]){
    const t=new THREE.Mesh(new THREE.TorusGeometry(r-2.6,2.85,28,128),M.rubber);t.scale.set(1,1,1.02);t.rotation.y=Math.PI/2;t.position.copy(c);t.castShadow=t.receiveShadow=true;G.add(t);
    const gm=new THREE.MeshStandardMaterial({color:0x050506,roughness:.95});
    const gr=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,2.2,.25),gm,72);const d=new THREE.Object3D();
    for(let i=0;i<72;i++){const a=i/72*Math.PI*2,sd=i%2?1:-1;d.position.set(c.x+sd*1.15,c.y+Math.cos(a)*(r-.2),c.z+Math.sin(a)*(r-.2));d.rotation.set(a,0,sd*.55);d.updateMatrix();gr.setMatrixAt(i,d.matrix);}
    G.add(gr);
  }
  add('axle_a',M.ti,{pivot:[190.5,186.3,10.85],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:FRONT_AXLE},'ti_axle_front');
  add('axle_b',M.ti,{pivot:[178.7,187.4,12.5],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:REAR_AXLE},'ti_axle_rear');
  // chain side (left): sprocket on hub
  add('sprock',M.anoBlack,{pivot:[12.5,12.45,.5],ex:V(0,1,0),ey:V(0,0,-1),ez:V(-1,0,0),at:REAR_AXLE.clone().add(V(-4.3,0,0))});

  // ---- REAR BRAKE (right side): Ultra Bee caliper on the EXZMOTO bracket_v8 + fin_v8 ----
  const RX=28.8;                                                  // rotor plane
  const RR=10.6/13.65;                                            // kit rotor scaled to ~228 mm real
  const rr=add('Brake_Rotor',M.rotor,{pivot:[13.65,13.65,.5],ex:V(0,RR,0),ey:V(0,0,RR),ez:V(.4,0,0),at:V(RX,REAR_AXLE.y,REAR_AXLE.z)},'rear_rotor');
  parts.rearRotor=rr;
  const SA_PIVOT=V(25,1.5,11.2);
  const dW=SA_PIVOT.clone().sub(REAR_AXLE);dW.x=0;dW.normalize();     // along the swing-arm (forward)
  const nW=V(1,0,0).cross(dW).normalize();                            // perpendicular, up
  const C=BR.C;const sl=[BR.D[0]-C[0],BR.D[1]-C[1]];const sn=Math.hypot(...sl);const sH=[sl[0]/sn,sl[1]/sn];
  const pH=[sH[1],-sH[0]];                                           // print perpendicular (towards A/B)
  const exB=dW.clone().multiplyScalar(sH[0]).addScaledVector(nW,pH[0]).multiplyScalar(KIT);
  const eyB=dW.clone().multiplyScalar(sH[1]).addScaledVector(nW,pH[1]).multiplyScalar(KIT);
  const ezB=V(-KIT,0,0);                                             // print +Z = inboard
  const BR_OUT=32.05;                                                // outboard face sits on swing-arm inner face
  const brMat=new THREE.Matrix4().makeBasis(exB,eyB,ezB);
  brMat.setPosition(V(BR_OUT,REAR_AXLE.y,REAR_AXLE.z).sub(V(C[0],C[1],0).applyMatrix4(new THREE.Matrix4().makeBasis(exB,eyB,ezB))));
  const brW=(p,z=0)=>V(p[0],p[1],z).applyMatrix4(brMat);           // bracket print -> world
  const bracket=new THREE.Mesh(gBr,M.bracket);bracket.name='exz_bracket';bracket.castShadow=bracket.receiveShadow=true;bracket.matrixAutoUpdate=false;bracket.matrix.copy(brMat);G.add(bracket);parts.bracket=bracket;
  // fin: its 3 holes on the bracket's 3 small holes (rotate -45° about the hole pattern), stacked on the inboard face
  {const gm=FIN.holes.reduce((a,h)=>[a[0]+h[0]/3,a[1]+h[1]/3],[0,0]),bm=BR.fin.reduce((a,h)=>[a[0]+h[0]/3,a[1]+h[1]/3],[0,0]);
   const m=new THREE.Matrix4().makeTranslation(bm[0],bm[1],BR.T).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI/4)).multiply(new THREE.Matrix4().makeTranslation(-gm[0],-gm[1],0));
   const fin=new THREE.Mesh(gFin,M.bracket);fin.name='exz_fin';fin.castShadow=fin.receiveShadow=true;fin.matrixAutoUpdate=false;fin.matrix.copy(brMat.clone().multiply(m));G.add(fin);parts.fin=fin;
   for(const h of BR.fin)bolt(brW(h,0),V(1,0,0),.42,.35);}
  // caliper: bolted on A/B, straddling the rotor
  {const pa=brW(BR.A),pb=brW(BR.B);const mid=pa.clone().add(pb).multiplyScalar(.5);
   const ax=REAR_AXLE.clone();ax.x=RX;const radial=mid.clone();radial.x=RX;radial.sub(ax);const rad=radial.length();radial.normalize();
   const tan=V(1,0,0).cross(radial).normalize();
   const cal=ultraBeeCaliper(M);cal.name='ultrabee_caliper';
   const holder=new THREE.Group();holder.add(cal);cal.scale.set(.62,.82,.8);
   // local X -> world -X so the logo + banjo face outboard
   holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),radial,tan.clone().negate()));
   holder.position.copy(ax).addScaledVector(radial,Math.max(rad,9.6));
   cal.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(holder);parts.caliper=holder;
   bolt(pa,V(1,0,0),.62,.5);bolt(pb,V(1,0,0),.62,.5);
   // anti-rotation stop on the swing-arm, sitting in slot D
   const stop=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.6,16).rotateZ(Math.PI/2),M.anoBlack);stop.position.copy(brW(BR.D,BR.T/2));stop.position.x=BR_OUT+.2;G.add(stop);}
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;bolt(V(RX+.2,REAR_AXLE.y+Math.cos(a)*3.6,REAR_AXLE.z+Math.sin(a)*3.6),V(1,0,0),.42,.35);} // rotor bolts

  // ---- front brake (stock, left side) ----
  const FX=FRONT_AXLE.x-5.6;
  add('Brake_Rotor',M.rotor,{pivot:[13.65,13.65,.5],ex:V(0,RR,0),ey:V(0,0,-RR),ez:V(-.4,0,0),at:V(FX,FRONT_AXLE.y,FRONT_AXLE.z)},'front_rotor');
  {const radial=Aw.clone();const tan=V(1,0,0).cross(radial).normalize();
   const cal=ultraBeeCaliper(M);cal.scale.set(.6,.78,.7);const h=new THREE.Group();h.add(cal);
   h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),radial,tan));h.position.copy(FRONT_AXLE).setX(FX).addScaledVector(radial,9.4);
   cal.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(h);parts.frontCaliper=h;}
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;bolt(V(FX-.2,FRONT_AXLE.y+Math.cos(a)*3.6,FRONT_AXLE.z+Math.sin(a)*3.6),V(-1,0,0),.42,.35);}

  // ---- cockpit: silver bars, clamp, grips, levers, number plate ----
  parts.bar=add('bar',M.alu,{pivot:[155.5,92.5,40],ex:Fw,ey:Aw,ez:V(1,0,0),at:fork(0,-5.5,11.0)});
  {const bc=barClamp(M);bc.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),Fw,Aw));bc.position.copy(fork(0,-5.5,11.0));bc.name='bar_clamp';G.add(bc);}
  add('grip_a',M.rubber,{pivot:[439.5,99.6,0],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:fork(31.5,-5.5,11.0)});
  add('grip_b',M.rubber,{pivot:[427.1,99.7,16],ex:V(0,1,0),ey:V(0,0,1),ez:V(1,0,0),at:fork(-31.5,-5.5,11.0)});
  for(const s of[-1,1]){const lv=brakeLever(M,s);lv.position.copy(fork(s*22.5,-5.5,11.0));lv.name='lever';G.add(lv);}
  {const np=numberPlate(M);np.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),Aw,Fw));np.position.copy(fork(0,6.2,-6));np.name='number_plate';G.add(np);}

  // ---- body ----
  parts.seat=add('Seat',M.seat,{pivot:[9.9,22.9,18.5],
    ex:V(-1,0,0), ey:V(0,-Math.cos(.661+.2),Math.sin(.661+.2)).normalize(), ez:V(0,Math.sin(.661+.2),Math.cos(.661+.2)).normalize(),
    at:V(25,-5,60.5)});
  parts.cover=add('battery_holder',M.plastic,{pivot:[10.87,13.7,5.4],ex:V(1,0,0),ey:V(0,1,0),ez:V(0,0,1),at:V(25,17,54)});
  parts.motor=add('motor',M.anoBlack,{pivot:[14.5,11.5,8.9],ex:V(1,0,0),ey:V(0,1,0),ez:V(0,0,1),at:V(25,12,12)});
  const sh=coilover(M,V(25,-19.3,34.6),V(25,-4.8,41.6));sh.name='shock';G.add(sh);

  // ---- EBMX V3 controller (user STL): upright at the front of the frame, fins + X facing forward, like the real bike ----
  {const k=.47,tilt=.2;const up=V(0,Math.sin(tilt),Math.cos(tilt)),fw=V(0,Math.cos(tilt),-Math.sin(tilt));
   const m=add(gCtrl,M.ctrlBody,{pivot:[121.3,128,0],ex:fw.clone().multiplyScalar(k),ey:V(-k,0,0),ez:up.clone().multiplyScalar(k),at:V(25,29.9,2.2)},'ebmx_v3');parts.ctrl=m;
   // phase leads to the motor
   const cols=[0x1d4ed8,0xf5c518,0x22aa55];
   cols.forEach((cl,i)=>{const x=21+i*4;const top=V(x,31.2,1.2).addScaledVector(up,30);
     const c=new THREE.CatmullRomCurve3([V(x,31.2,4).addScaledVector(up,2),V(x,28.5,6),V(x-.5*(i-1),24,9),V(25+(i-1)*2.5,20,12)]);
     G.add(new THREE.Mesh(new THREE.TubeGeometry(c,20,.55,10),new THREE.MeshStandardMaterial({color:cl,roughness:.45})));});
   // black skid plate under motor + controller, and two mounting straps to the frame (like the real install)
   const sk=new THREE.Shape();sk.moveTo(0,0);sk.lineTo(36,0);sk.lineTo(39,3.5);sk.lineTo(-2,3.5);sk.lineTo(0,0);
   const skid=new THREE.Mesh(new THREE.ExtrudeGeometry(sk,{depth:19,bevelEnabled:true,bevelThickness:.3,bevelSize:.3,bevelSegments:2}),M.black);
   skid.rotation.set(Math.PI/2,Math.PI/2,0);skid.position.set(15.5,2,.6);skid.castShadow=skid.receiveShadow=true;skid.name='skid';G.add(skid);
   for(const z of[10,30]){const st=new THREE.Mesh(new THREE.BoxGeometry(18.5,3.2,.7),M.anoBlack);st.position.copy(V(25,29.9,2.2).addScaledVector(up,z)).addScaledVector(fw,-.4);st.rotation.x=-tilt;st.castShadow=true;G.add(st);}
   for(const z of[6,34])bolt(V(25,31.4,1.2).addScaledVector(up,z).add(V(-7,0,0)),V(-1,0,0),.55,.45),bolt(V(25,31.4,1.2).addScaledVector(up,z).add(V(7,0,0)),V(1,0,0),.55,.45);}

  // ---- foot controls: user foot-brake STL on the right (its own peg + pedal + master cylinder), kit peg on the left ----
  {const m=add(gFb,M.alu,{pivot:[120.22,125.4,1.3],at:V(37.35,-1,.9)},'footbrake');parts.footbrake=m;
   bolt(V(37.4,-4.5,9.5),V(1,0,0),.7,.5);bolt(V(37.4,3.5,9.5),V(1,0,0),.7,.5);
   const hose=new THREE.CatmullRomCurve3([V(39.6,-11,24),V(36,-16,22),V(34,-26,16),V(33.2,-38,13),V(31.5,-44,14.5)]);
   G.add(new THREE.Mesh(new THREE.TubeGeometry(hose,40,.38,8),M.rubber));}
  parts.pegL=add('peg_b',M.alu,{pivot:[144.8,194,0],ex:V(-1,0,0),ey:V(0,-1,0),ez:V(0,0,1),at:V(12.7,-1,.9)},'peg_left');

  // ---- titanium hardware ----
  for(const l of[-10,10])bolt(fork(l,-4.6,12),Fw.clone().negate(),.95,1);
  for(const l of[-10,10])bolt(fork(l,-4.6,-9),Fw.clone().negate(),.95,1);
  bolt(fork(0,0,17.1),Aw,1.5,1.1);
  bolt(FRONT_AXLE.clone().add(V(14.6,0,0)),V(1,0,0),1.7,1.3);
  bolt(FRONT_AXLE.clone().add(V(-14.6,0,0)),V(-1,0,0),1.7,1.3);
  bolt(REAR_AXLE.clone().add(V(9.3,0,0)),V(1,0,0),1.7,1.3);
  bolt(REAR_AXLE.clone().add(V(-9.3,0,0)),V(-1,0,0),1.7,1.3);
  for(const s of[-1,1])bolt(V(25+s*12.9,1.5,11.2),V(s,0,0),1.5,1.1);
  G.userData={parts,M,tiList,FRONT_AXLE,REAR_AXLE,GROUND_Z:GROUND,fork,brW};
  return G;
}
