// Assembles the MakerWorld E Ride Pro SS print-kit parts (each laid flat on the print bed)
// into a riding-position bike, then adds the EXZMOTO upgrades built in code:
// Ultra Bee front brake (EXZMOTO bracket + rotor guard + caliper), EBMX V3 controller, titanium hardware.
// Units: millimetres of the print kit. World: +Y forward, +Z up, +X = rider's right.
import * as THREE from 'three';
import {toCreasedNormals,mergeVertices} from './lib/addons/utils/BufferGeometryUtils.js';
import {DecalGeometry} from './lib/addons/geometries/DecalGeometry.js';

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
// post pass: swiftshader can emit NaN on sub-pixel spokes; bloom would smear that over the frame
export const NanScrub={uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);bool bad=!(c.r>=0.&&c.r<1e5)||!(c.g>=0.&&c.g<1e5)||!(c.b>=0.&&c.b<1e5);gl_FragColor=bad?vec4(0.,0.,0.,1.):c;}'};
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
  M.ctrlBody=new THREE.MeshPhysicalMaterial({color:0x0e0f13,metalness:.55,roughness:.5,clearcoat:.15});
  M.ctrlFin=new THREE.MeshStandardMaterial({color:0x2a2d33,metalness:.9,roughness:.4,envMapIntensity:1.3});
  M.ctrlX=new THREE.MeshStandardMaterial({color:0xc9cdd5,metalness:.55,roughness:.38,envMapIntensity:1.6});
  M.bracket=new THREE.MeshPhysicalMaterial({color:0x2448e0,metalness:.95,roughness:.22,clearcoat:.3}); // anodised blue (like the bike)
  M.screen=new THREE.MeshStandardMaterial({color:0x05070d,emissive:0xdfe8ff,emissiveIntensity:1.2,roughness:.2});
  M.barAlu=new THREE.MeshStandardMaterial({color:0xd4d8de,metalness:1,roughness:.2});
  M.plateMat=new THREE.MeshPhysicalMaterial({color:0x0a0b0e,metalness:0,roughness:.58,clearcoat:.2,clearcoatRoughness:.45,envMapIntensity:.6});
  M.chain=new THREE.MeshStandardMaterial({color:0x5d6168,metalness:.9,roughness:.5,envMapIntensity:.6});
  M.pegAlu=new THREE.MeshStandardMaterial({color:0x9da1a8,metalness:1,roughness:.42,envMapIntensity:.8});
  M.fbBlack=new THREE.MeshPhysicalMaterial({color:0x15171c,metalness:.75,roughness:.3,clearcoat:.6,clearcoatRoughness:.18,envMapIntensity:1.25}); // satin black anodised billet (foot brake)
  M.skid=new THREE.MeshStandardMaterial({color:0x0d0e10,metalness:.35,roughness:.55});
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


// ---- user-supplied CAD (EXZMOTO parts), real millimetres -> kit scale ----
const KIT=0.093;                       // real mm -> kit units (rear tyre R28.9 kit ~ 310 mm real)
// bracket_v8 print coordinates (mm): C = axle hole, A/B = caliper bolts, D = anti-rotation slot, small holes = fin bolts
const BR={C:[49.45,-27.68],A:[-56.41,52.19],B:[13.76,44.35],D:[10,-30],T:11.8,fin:[[-17.14,-56.83],[2.17,-54.12],[21.48,-51.4]]};
const FIN={holes:[[-71.52,-20.81],[-59.78,-5.25],[-48.01,10.41]],T:5};

// split a (non-indexed) geometry into two by a per-triangle test on its centroid
// turn an inside-out STL (negative volume: every triangle wound inward) the right way out
function flipWinding(g){const p=g.attributes.position.array,n=g.attributes.normal.array;
  for(let i=0;i<p.length;i+=9)for(let k=0;k<3;k++){const a=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=a;const b=n[i+3+k];n[i+3+k]=n[i+6+k];n[i+6+k]=b;}
  for(let i=0;i<n.length;i++)n[i]=-n[i];g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;return g;}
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

// ---- rear disc: drilled one-piece rotor with 6 curved arms (built to the 220 mm Ultra Bee rear size) ----
function drilledRotor(M,R=10.6){
  const sh=new THREE.Shape();sh.absarc(0,0,R,0,Math.PI*2,false);
  const circ=(x,y,r)=>{const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,true);return p;};
  sh.holes.push(circ(0,0,2.75));
  const N=6,rin=4.6,rout=8.25,w=1.1,tw=.5,th=(i,r)=>i/N*Math.PI*2+tw*(r-rin)/(rout-rin);
  for(let i=0;i<N;i++){const pts=[];
    for(let k=0;k<=8;k++){const r=rin+(rout-rin)*k/8,a=th(i,r)+w/2/r;pts.push([r*Math.cos(a),r*Math.sin(a)]);}
    const a1=th(i,rout)+w/2/rout,a2=th(i+1,rout)-w/2/rout;for(let k=1;k<10;k++){const a=a1+(a2-a1)*k/10;pts.push([rout*Math.cos(a),rout*Math.sin(a)]);}
    for(let k=8;k>=0;k--){const r=rin+(rout-rin)*k/8,a=th(i+1,r)-w/2/r;pts.push([r*Math.cos(a),r*Math.sin(a)]);}
    const b1=th(i+1,rin)-w/2/rin,b2=th(i,rin)+w/2/rin;for(let k=1;k<8;k++){const a=b1+(b2-b1)*k/8;pts.push([rin*Math.cos(a),rin*Math.sin(a)]);}
    const p=new THREE.Path();p.moveTo(...pts[0]);for(const q of pts.slice(1))p.lineTo(...q);p.closePath();sh.holes.push(p);}
  for(let ring=0;ring<2;ring++){const r=ring?9.95:9.05,n=30;for(let i=0;i<n;i++){const a=(i+(ring?.5:0))/n*Math.PI*2;sh.holes.push(circ(r*Math.cos(a),r*Math.sin(a),.27));}}
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;sh.holes.push(circ(3.6*Math.cos(a),3.6*Math.sin(a),.38));}
  const geo=new THREE.ExtrudeGeometry(sh,{depth:.34,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:1,curveSegments:40});
  geo.translate(0,0,-.2);return geo;   // centred on z=0, thickness .4
}

// geometry helpers in a rotor-plane frame: shape x -> world Y, shape y -> world Z, extrude -> world X
const PLANE_YZ=()=>new THREE.Matrix4().makeBasis(V(0,1,0),V(0,0,1),V(1,0,0));
function sector(r0,r1,a0,a1,n=28){const s=new THREE.Shape();
  for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;i?s.lineTo(r1*Math.cos(a),r1*Math.sin(a)):s.moveTo(r1*Math.cos(a),r1*Math.sin(a));}
  for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;s.lineTo(r0*Math.cos(a),r0*Math.sin(a));}s.closePath();return s;}
function slabX(shape,x0,x1,mat,bev=.25){ // extrude a Y/Z-plane shape between world x0..x1
  const geo=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.04,x1-x0-2*bev),bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev*.8,bevelSegments:3,curveSegments:24});
  const m=new THREE.Mesh(geo,mat);m.matrixAutoUpdate=false;m.matrix.copy(PLANE_YZ()).setPosition(x0+bev,0,0);m.castShadow=m.receiveShadow=true;return m;}

// ---- Ultra Bee style 2-piece caliper, bodies follow the rotor arc; ears land on the bracket_v8 A/B holes ----
function ultraBeeCaliper2(M,{RX,aA,aB,rA,rB}){
  const g=new THREE.Group();const ac=(aA+aB)/2,half=Math.abs(aA-aB)/2+.13;
  g.add(slabX(sector(7.85,11.9,ac-half,ac+half),RX-2.15,RX-.33,M.caliper,.3));        // outboard half (bolts to bracket)
  g.add(slabX(sector(8.1,11.9,ac-half+.05,ac+half-.05),RX+.33,RX+1.45,M.caliper,.28)); // inboard half
  g.add(slabX(sector(10.9,11.9,ac-half+.09,ac+half-.09),RX-1.9,RX+1.3,M.caliper,.22)); // bridge over the disc
  const pad=new THREE.MeshStandardMaterial({color:0x2a2b2e,metalness:.3,roughness:.8});
  g.add(slabX(sector(8.5,10.5,ac-half+.12,ac+half-.12),RX-.33,RX-.21,pad,0),slabX(sector(8.5,10.5,ac-half+.12,ac+half-.12),RX+.21,RX+.33,pad,0));
  const P=(r,a,x)=>V(x,r*Math.cos(a),r*Math.sin(a));
  for(const [r,a] of[[rA,aA],[rB,aB]]){ // mounting ears
    const e=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.0,1.3,28).rotateZ(Math.PI/2),M.caliper);e.position.copy(P(r,a,RX-1.5));e.castShadow=true;g.add(e);}
  for(const da of[-.17,.17]){ // piston caps on the inboard face
    const c=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,.22,32).rotateZ(Math.PI/2),M.alu);c.position.copy(P(9.55,ac+da,RX+1.55));g.add(c);}
  // pad pin + clip across the bridge
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,4.2,12).rotateZ(Math.PI/2),M.steel);pin.position.copy(P(11.35,ac,RX-.3));g.add(pin);
  // bleed nipple (trailing end) and banjo (leading end)
  const ab=ac+half-.16,an=ac-half+.16,rad=a=>V(0,Math.cos(a),Math.sin(a));
  const nip=new THREE.Mesh(new THREE.CylinderGeometry(.24,.32,1.2,14),M.steel);nip.position.copy(P(12.4,ab,RX-1));nip.quaternion.setFromUnitVectors(V(0,1,0),rad(ab));g.add(nip);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.35,14),M.rubber);cap.position.copy(P(13.05,ab,RX-1));cap.quaternion.copy(nip.quaternion);g.add(cap);
  const banjo=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,1.25,20),M.alu);banjo.position.copy(P(12.45,an,RX-1.1));banjo.quaternion.setFromUnitVectors(V(0,1,0),rad(an));g.add(banjo);
  const bb=tiBolt(M,.5,.45);orient(bb,P(13.05,an,RX-1.1),rad(an));g.add(bb);
  g.userData.banjo=P(12.45,an,RX-1.1).add(V(-.75,0,0));g.userData.banjoDir=rad(an);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}

// tube with a radius that varies along the curve (fat-bar taper)
function varTube(pts,radFn,mat,tub=160,radial=28){
  const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');const fr=c.computeFrenetFrames(tub,false);const pos=[],idx=[];
  for(let i=0;i<=tub;i++){const p=c.getPointAt(i/tub),r=radFn(p),N=fr.normals[i],B=fr.binormals[i];
    for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);pos.push(p.x+r*(ca*N.x+sa*B.x),p.y+r*(ca*N.y+sa*B.y),p.z+r*(ca*N.z+sa*B.z));}}
  for(let i=0;i<tub;i++)for(let j=0;j<radial;j++){const a=i*(radial+1)+j,b=a+radial+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.castShadow=true;return m;}
// lathe along an arbitrary axis: profile [[r,h],...], from point p0 along unit dir
function latheAlong(prof,p0,dir,mat,seg=40){const g=new THREE.LatheGeometry(prof.map(([r,h])=>new THREE.Vector2(r,h)),seg);
  const m=new THREE.Mesh(g,mat);m.position.copy(p0);m.quaternion.setFromUnitVectors(V(0,1,0),dir.clone().normalize());m.castShadow=true;return m;}

// ---- twin-projector LED headlight (sits on top of the plate) — local: x lateral, y up, z forward ----
function headlight(M){
  const g=new THREE.Group();const w=12.6,h=5.0,cr=1.6,d=2.7,LX=[-2.95,2.95],LR=1.95;
  const rr=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
    s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;};
  const fs=rr(w,h,cr);for(const x of LX){const p=new THREE.Path();p.absarc(x,0,LR,0,Math.PI*2,true);fs.holes.push(p);}
  const bez=new THREE.Mesh(new THREE.ExtrudeGeometry(fs,{depth:.6,bevelEnabled:true,bevelThickness:.22,bevelSize:.22,bevelSegments:3,curveSegments:36}),M.anoBlack);bez.position.z=d-.6;g.add(bez);
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(rr(w-.5,h-.5,cr*.85),{depth:d-.9,bevelEnabled:true,bevelThickness:.45,bevelSize:.25,bevelSegments:4,curveSegments:24}),M.plastic);body.position.z=.45;g.add(body);
  const glow=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xe8f0ff,emissiveIntensity:3.2,roughness:.3});
  const glass=new THREE.MeshPhysicalMaterial({color:0x101622,emissive:0x8fb0ff,emissiveIntensity:.35,metalness:0,roughness:.04,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6});
  for(const x of LX){
    const refl=new THREE.Mesh(new THREE.LatheGeometry([[LR-.02,0],[LR-.2,-.35],[1.45,-.8],[.95,-1.25],[.5,-1.5],[.01,-1.55]].map(([r,y])=>new THREE.Vector2(r,y)),48).rotateX(Math.PI/2),
      new THREE.MeshStandardMaterial({color:0xdfe3ea,metalness:1,roughness:.12,side:THREE.DoubleSide}));refl.position.set(x,0,d-.05);g.add(refl);
    const lens=new THREE.Mesh(new THREE.SphereGeometry(1.0,40,20),glass);lens.position.set(x,0,d-.75);lens.scale.z=.75;g.add(lens);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.55,.13,10,64),glow);ring.position.set(x,0,d-.25);g.add(ring);
    const led=new THREE.Mesh(new THREE.CircleGeometry(.42,24),glow);led.position.set(x,0,d-.1-.02+.0);led.position.z=d-.0-1.62;g.add(led);
    const cover=new THREE.Mesh(new THREE.CircleGeometry(LR,48),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.08,roughness:0,clearcoat:1,envMapIntensity:2}));cover.position.set(x,0,d+.02);g.add(cover);}
  const visor=new THREE.Mesh(new THREE.BoxGeometry(w-1.6,.32,1.5),M.anoBlack);visor.position.set(0,h/2+.18,d-.5);visor.rotation.x=-.18;g.add(visor);
  for(const s of[-1,1]){const b=tiBolt(M,.42,.32);orient(b,V(s*(w/2+.05),0,d*.45),V(s,0,0));g.add(b);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}

// faceted (single-chamfer) slab: Y/Z shape extruded between x0..x1, outline kept exact, caps shrunk by the chamfer
function facetSlabX(shape,x0,x1,mat,bt=1.5,bs=1.2){
  const geo=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.04,x1-x0-2*bt),bevelEnabled:true,bevelThickness:bt,bevelSize:bs,bevelOffset:-bs,bevelSegments:1,curveSegments:16});
  const g2=toCreasedNormals(geo.toNonIndexed(),Math.PI/7);
  const m=new THREE.Mesh(g2,mat);m.matrixAutoUpdate=false;m.matrix.copy(PLANE_YZ()).setPosition(x0+bt,0,0);m.castShadow=m.receiveShadow=true;return m;}
const shapeOf=pts=>{const q=new THREE.Shape();q.moveTo(...pts[0]);for(const t of pts.slice(1))q.lineTo(...t);q.closePath();return q;};

// ---- battery lid: chunky chamfered black cover on top of the frame from the seat to the head tube (like the real bike).
//      its rear tucks under the seat nose, a raised hump just ahead of the seat, top falls away to the head tube ----
function batteryLid(M){
  const g=new THREE.Group();
  const prof=[[-6,51.6],[-6,59.0],[-4.5,60.4],[3.4,61.0],[5.2,63.4],[7.6,64.9],[15,65.2],[22,64.6],[26.6,63.0],[29.8,60.4],[31.4,56.8],[31.2,52.6],[29.8,51.6]];
  g.add(facetSlabX(shapeOf(prof),25-8.3,25+8.3,M.plastic,1.7,1.35));
  // raised centre panel on top
  g.add(facetSlabX(shapeOf([[8.6,64.6],[15,64.9],[21.4,64.3],[21.4,65.3],[15,65.95],[8.6,65.65]]),25-3.6,25+3.6,M.black,.45,.35));
  const groove=new THREE.MeshStandardMaterial({color:0x020203,roughness:1});
  for(const sx of[-1,1]){
    // shut line along each flank and a vent cluster at the front
    const seam=new THREE.Mesh(new THREE.BoxGeometry(.08,23,.22),groove);seam.position.set(25+sx*8.32,17.5,59.4);seam.rotation.x=.035;g.add(seam);
    for(let i=0;i<4;i++){const v=new THREE.Mesh(new THREE.BoxGeometry(.1,2.6,.42),groove);v.position.set(25+sx*8.32,26.4-i*.45,57.6-i*1.0);v.rotation.x=-.35;g.add(v);}
    // two ti bolts holding the lid down
    for(const y of[3.5,21.0]){const b=tiBolt(M,.42,.32);orient(b,V(25+sx*8.32,y,55.0),V(sx,0,0));g.add(b);}}
  // key ignition on the left flank of the cover, up high (as on the real bike), key in
  const KY=12.5,KZ=60.3;
  const port=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,.7,32).rotateZ(Math.PI/2),M.black);port.position.set(16.45,KY,KZ);g.add(port);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.16,10,40).rotateY(Math.PI/2),M.alu);ring.position.set(16.1,KY,KZ);g.add(ring);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.3,24).rotateZ(Math.PI/2),M.alu);cap.position.set(16.0,KY,KZ);g.add(cap);
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.9,.22,1.05),M.alu);blade.position.set(15.45,KY,KZ);g.add(blade);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.5,1.0,2.1),M.black);head.position.set(14.8,KY,KZ);g.add(head);
  g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});return g;
}

// triangle-perforated alpha texture (EBMX-style skid / guard panels)
function perfTex(w,h){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';const s=c.width/ (w/1.6);
  for(let j=1;j*s*.9<c.height-s*.6;j++)for(let i=1;i*s<c.width-s*.6;i++){const cx=i*s+(j%2?s/2:0),cy=j*s*.9;if(cx>c.width-s*.6)continue;const up=(i+j)%2;
    x.beginPath();if(up){x.moveTo(cx,cy-s*.32);x.lineTo(cx+s*.33,cy+s*.26);x.lineTo(cx-s*.33,cy+s*.26);}else{x.moveTo(cx,cy+s*.32);x.lineTo(cx+s*.33,cy-s*.26);x.lineTo(cx-s*.33,cy-s*.26);}x.fill();}
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}

function perfTexPoly(poly,x0,y0,w,h,pitch=1.3,margin=.8){const S=40;const c=document.createElement('canvas');c.width=Math.round(w*S);c.height=Math.round(h*S);const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
  const inside=(px,py)=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>py)!=(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))r=!r;}return r;};
  const edgeD=(px,py)=>{let m=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,ay]=poly[j],[bx,by]=poly[i];const dx=bx-ax,dy=by-ay;const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));m=Math.min(m,Math.hypot(px-ax-t*dx,py-ay-t*dy));}return m;};
  const s=pitch;for(let j=0;j*s*.9<h;j++)for(let i=0;i*s<w;i++){const cx=x0+i*s+(j%2?s/2:0),cy=y0+j*s*.9;if(!inside(cx,cy)||edgeD(cx,cy)<margin)continue;const up=(i+j)%2;
    const X=(cx-x0)*S,Y=c.height-(cy-y0)*S,q=s*S;x.beginPath();if(up){x.moveTo(X,Y-q*.3);x.lineTo(X+q*.31,Y+q*.24);x.lineTo(X-q*.31,Y+q*.24);}else{x.moveTo(X,Y+q*.3);x.lineTo(X+q*.31,Y-q*.24);x.lineTo(X-q*.31,Y-q*.24);}x.fill();}
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}

function chainLoop(M,c1,r1,c2,r2,x1,x2=x1){ // roller chain around two sprockets (centres in Y,Z); x blends x1 -> x2 front to rear
  const g=new THREE.Group();const P1=new THREE.Vector2(c1.y,c1.z),P2=new THREE.Vector2(c2.y,c2.z);
  const D=P2.clone().sub(P1);const dist=D.length();const u=D.clone().normalize();const nrm=new THREE.Vector2(-u.y,u.x);
  const al=Math.asin((r2-r1)/dist);const rot=(v,a)=>new THREE.Vector2(v.x*Math.cos(a)-v.y*Math.sin(a),v.x*Math.sin(a)+v.y*Math.cos(a));
  const nA=rot(nrm,al),nB=rot(nrm.clone().negate(),-al);const path=[];
  const arc=(C,r,a0,a1,n)=>{for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;path.push(new THREE.Vector2(C.x+Math.cos(a)*r,C.y+Math.sin(a)*r));}};const ang=v=>Math.atan2(v.y,v.x);
  let a1s=ang(nA),a1e=ang(nB);while(a1e<a1s)a1e+=Math.PI*2;let a2s=ang(nB),a2e=ang(nA);while(a2e<a2s)a2e+=Math.PI*2;
  arc(P1,r1,a1s,a1e,24);arc(P2,r2,a2s,a2e,60);path.push(path[0].clone());
  let total=0;const seg=[];for(let i=1;i<path.length;i++){const l=path[i].distanceTo(path[i-1]);seg.push(l);total+=l;}
  const pitch=.62,N=Math.floor(total/pitch);const plates=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,.62,.28),M.anoBlack,N);
  const rollers=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.2,.75,8).rotateZ(Math.PI/2),M.chain,N);const o=new THREE.Object3D();
  let si=0,acc=0;for(let k=0;k<N;k++){const s=k*total/N;while(si<seg.length-1&&acc+seg[si]<s){acc+=seg[si];si++;}
    const t=(s-acc)/seg[si];const p=path[si].clone().lerp(path[si+1],t);const dir=path[si+1].clone().sub(path[si]).normalize();
    const f=THREE.MathUtils.clamp((p.x-c1.y)/(c2.y-c1.y),0,1);
    o.position.set(x1+(x2-x1)*f,p.x,p.y);o.rotation.set(Math.atan2(dir.y,dir.x),0,0);o.updateMatrix();plates.setMatrixAt(k,o.matrix);rollers.setMatrixAt(k,o.matrix);}
  plates.castShadow=true;g.add(plates,rollers);return g;
}

export async function buildBike(base='split/',mountBase='mount/'){
  const M=materials();
  const G=new THREE.Group();G.name='bike';
  const names=['Eride_RAW_Model','Seat','top_clamp','bottom_clamp','tube_a','tube_b','cap_a','cap_b','fork_lowers','sprock','peg_b'];
  const geo={};await Promise.all(names.map(async n=>geo[n]=await loadSTL(base+n+'.stl')));
  const [gBr,gFin,gCtrl,gFb,gPlate,gMot]=await Promise.all(['bracket_v8.stl','fin_v8.stl','contrloer_stls/obj_1_contrloer.stl','footbrake_stls/obj_1_footbrake%20(3).stl','plate.stl','motor_mod.stl'].map(f=>loadSTL(mountBase+f)));
  const add=(g,mat,opts,name)=>{const m=new THREE.Mesh(typeof g==='string'?geo[g]:g,mat);m.name=name||g;m.castShadow=m.receiveShadow=true;place(m,opts);G.add(m);return m;};
  const parts={};const tiList=[];
  const bolt=(p,d,r=1.1,h=1)=>{const b=tiBolt(M,r,h);orient(b,p,d);b.name='ti_bolt';b.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(b);tiList.push(b);return b;};
  const grp=(o,name)=>{o.name=name;G.add(o);return o;};

  // ---- frame (the swing-arm's moulded hugger is black plastic like the real bike) ----
  const [gHug,gFrame]=splitGeo(geo.Eride_RAW_Model,(x,y,z)=>z>25.2&&y<-9.6&&y>-23.5&&x>17&&x<33);
  parts.frame=add(gFrame,M.frame,{},'frame');parts.hugger=add(gHug,M.plastic,{},'hugger');
  // black side panels filling the frame's front window + the dark battery bay behind it (as on the real bike); outlines traced from the frame STL
  {const sh=pts=>{const q=new THREE.Shape();q.moveTo(...pts[0]);for(const t of pts.slice(1))q.lineTo(...t);q.closePath();return q;};
   const win=[[31.75,49.12],[32.75,49.12],[33.88,48.0],[33.88,47.25],[31.12,41.75],[28.38,33.25],[26.88,26.75],[25.5,25.38],[16.5,22.62],[14.25,22.38],[12.75,23.12],[11.5,23.12],[9.88,24.5],[21.88,43.25],[24.75,45.38]];
   const bay=[[-1.75,51.38],[2.75,49.12],[5.0,48.62],[6.0,47.88],[13.0,45.38],[15.12,43.25],[15.12,42.5],[14.5,41.88],[13.25,42.62],[11.62,40.25],[11.62,39.75],[12.88,38.75],[12.0,37.38],[10.62,35.25],[9.25,34.38],[7.38,36.0],[-3.62,49.0]];
   M.panel=new THREE.MeshPhysicalMaterial({color:0x08090b,metalness:0,roughness:.6,clearcoat:.15,clearcoatRoughness:.5,envMapIntensity:.35});
   M.bay=new THREE.MeshStandardMaterial({color:0x08090b,metalness:.2,roughness:.8});
   for(const [x0,x1] of [[14.3,14.9],[35.1,35.7]]){const a=slabX(sh(win),x0,x1,M.panel,.12);a.name='side_panel';G.add(a);}
   for(const [x0,x1] of [[15.4,15.8],[34.2,34.6]]){const b=slabX(sh(bay),x0,x1,M.bay,.08);b.name='battery_bay';G.add(b);}}

  // ---- fork: black crowns, gold stanchions, black lowers ----
  const Fw=F,Aw=A,Lw=L;
  parts.topClamp=add('top_clamp',M.anoBlack,{pivot:[210.1,152.1,0],ex:Fw.clone().negate(),ey:Lw.clone().negate(),ez:Aw,at:fork(0,0,7.0)});
  parts.botClamp=add('bottom_clamp',M.anoBlack,{pivot:[193.3,165.1,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,-11.4)});
  parts.tubeA=add('tube_a',M.gold,{pivot:[191.35,89.95,0],ex:Fw,ey:Lw,ez:Aw,at:fork(10,0,-38)});
  parts.tubeB=add('tube_b',M.gold,{pivot:[191.15,101.5,0],ex:Fw,ey:Lw,ez:Aw,at:fork(-10,0,-38)});
  parts.capA=add('cap_a',M.anoBlack,{pivot:[147.3,110,0],ex:Fw,ey:Lw,ez:Aw.clone().multiplyScalar(.45),at:fork(10,0,17)});
  parts.capB=add('cap_b',M.anoBlack,{pivot:[136.15,110,0],ex:Fw,ey:Lw,ez:Aw.clone().multiplyScalar(.45),at:fork(-10,0,17)});
  parts.lowers=add('fork_lowers',M.black,{pivot:[191,131,0],ex:Fw,ey:Lw,ez:Aw,at:fork(0,0,U_AXLE-3.5)});
  for(const l of[-10,10]){const seal=new THREE.Mesh(new THREE.CylinderGeometry(3.25,3.6,1.2,32),M.black);seal.quaternion.setFromUnitVectors(V(0,1,0),Aw);seal.position.copy(fork(l,0,U_AXLE-3.5+44.6));seal.castShadow=true;G.add(seal);}

  // ---- wheels: 17" both ends ----
  const fWheel=wheel(M,{R:R_FRONT,rimR:20.1,tyreW:9.2,hubL:-4.6,hubR:4.6});fWheel.position.copy(FRONT_AXLE);grp(fWheel,'front_wheel');
  const RX=21.2;                                                  // rear rotor plane (LEFT side, like the real bike)
  const rWheel=wheel(M,{R:R_REAR,rimR:20.1,tyreW:11,hubL:RX+.2-25,hubR:30.4-25});rWheel.position.copy(REAR_AXLE);grp(rWheel,'rear_wheel');
  G.add(rod(FRONT_AXLE.clone().add(V(-13.6,0,0)),FRONT_AXLE.clone().add(V(13.6,0,0)),.75,M.ti));
  G.add(rod(REAR_AXLE.clone().add(V(-9.6,0,0)),REAR_AXLE.clone().add(V(9.6,0,0)),.75,M.ti));

  // ---- motor (user's motor mod: finned motor + bash guard + cover), output on the RIGHT like the real bike ----
  const MK=.85,MOT_PIV=[-81.1,-114.5,0],MOT_AT=V(24,5.5,-3);
  {const [gShaftEnd,gMotor]=splitGeo(gMot,(x,y,z)=>x<-94.2);
   parts.motor=add(gMotor,M.anoBlack,{pivot:MOT_PIV,ex:V(-MK,0,0),ey:V(0,MK,0),ez:V(0,0,MK),at:MOT_AT},'motor');}
  const motW=(p)=>V(MOT_AT.x-MK*(p[0]-MOT_PIV[0]),MOT_AT.y+MK*(p[1]-MOT_PIV[1]),MOT_AT.z+MK*(p[2]-MOT_PIV[2]));
  const MS=motW([-93.2,-101.2,3.3]);                                   // output shaft / front sprocket
  {const cc=motW([-71.1,-101.2,9.8]);const cg=new THREE.Group();cg.name='motor_cover';
   const blk=M.anoBlack.clone();blk.side=THREE.DoubleSide;const pol=M.alu.clone();pol.side=THREE.DoubleSide;
   const lath=(pts,mat)=>{const g=new THREE.LatheGeometry(pts.map(([r,h])=>new THREE.Vector2(r,h)),80);g.rotateZ(Math.PI/2);const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;cg.add(m);};
   lath([[0,1.05],[1.3,1.02],[1.55,.92],[1.62,.8]],pol);                       // polished centre cap
   lath([[1.62,.8],[2.1,.78],[2.25,.66],[4.7,.55],[4.9,.5]],blk);              // black anodised dish
   lath([[4.9,.5],[5.25,.42],[5.75,.18],[5.95,0]],pol);                        // machined chamfer ring
   lath([[5.95,0],[5.95,-.7]],blk);
   cg.position.set(cc.x-.05,cc.y,cc.z);G.add(cg);
   for(let i=0;i<6;i++){const a=(i+.5)/6*Math.PI*2;bolt(V(cc.x-.6,cc.y+Math.cos(a)*3.9,cc.z+Math.sin(a)*3.9),V(-1,0,0),.3,.26);}}
  // ---- drive (RIGHT side) ----
  const CX=31.1;
  add('sprock',M.anoBlack,{pivot:[12.5,12.45,.5],ex:V(0,1,0),ey:V(0,0,-1),ez:V(-.6,0,0),at:V(CX,REAR_AXLE.y,REAR_AXLE.z)},'rear_sprocket');
  {const fs=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,.6,24).rotateZ(Math.PI/2),M.anoBlack);fs.position.copy(MS);G.add(fs);
   const nut=new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,.5,6).rotateZ(Math.PI/2),M.ti);nut.position.copy(MS).add(V(.5,0,0));G.add(nut);
   G.add(chainLoop(M,MS,2.9,REAR_AXLE,12.2,MS.x,CX));}

  // ---- REAR BRAKE (LEFT side): Ultra Bee caliper on the EXZMOTO bracket_v8 + fin_v8, drilled rotor ----
  {const rot=new THREE.Mesh(drilledRotor(M,10.6),M.rotor);rot.matrixAutoUpdate=false;rot.matrix.copy(PLANE_YZ()).setPosition(RX,REAR_AXLE.y,REAR_AXLE.z);rot.castShadow=true;rot.name='rear_rotor';G.add(rot);parts.rearRotor=rot;}
  const SA_PIVOT=V(25,-.8,16.5);
  const dW=SA_PIVOT.clone().sub(REAR_AXLE);dW.x=0;dW.normalize();const nW=V(1,0,0).cross(dW).normalize();
  const C=BR.C;const sl=[BR.D[0]-C[0],BR.D[1]-C[1]];const sn=Math.hypot(...sl);const sH=[sl[0]/sn,sl[1]/sn];const pH=[sH[1],-sH[0]];
  const exB=dW.clone().multiplyScalar(sH[0]).addScaledVector(nW,pH[0]).multiplyScalar(KIT);
  const eyB=dW.clone().multiplyScalar(sH[1]).addScaledVector(nW,pH[1]).multiplyScalar(KIT);
  const ezB=V(-KIT,0,0);const BR_IN=RX-2.2;
  const basis=new THREE.Matrix4().makeBasis(exB,eyB,ezB);
  const brMat=basis.clone();brMat.setPosition(V(BR_IN,REAR_AXLE.y,REAR_AXLE.z).sub(V(C[0],C[1],0).applyMatrix4(basis)));
  const brW=(p,z=0)=>V(p[0],p[1],z).applyMatrix4(brMat);
  const bracket=new THREE.Mesh(gBr,M.bracket);bracket.name='exz_bracket';bracket.castShadow=bracket.receiveShadow=true;bracket.matrixAutoUpdate=false;bracket.matrix.copy(brMat);G.add(bracket);parts.bracket=bracket;
  {const gm=FIN.holes.reduce((a,h)=>[a[0]+h[0]/3,a[1]+h[1]/3],[0,0]),bm=BR.fin.reduce((a,h)=>[a[0]+h[0]/3,a[1]+h[1]/3],[0,0]);
   const m=new THREE.Matrix4().makeTranslation(bm[0],bm[1],-FIN.T).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI/4)).multiply(new THREE.Matrix4().makeTranslation(-gm[0],-gm[1],0));
   const fin=new THREE.Mesh(gFin,M.bracket);fin.name='exz_fin';fin.castShadow=fin.receiveShadow=true;fin.matrixAutoUpdate=false;fin.matrix.copy(brMat.clone().multiply(m));G.add(fin);parts.fin=fin;
   for(const h of BR.fin)bolt(brW(h,BR.T),V(-1,0,0),.42,.35);}
  let calTop,calDir;
  {const pa=brW(BR.A),pb=brW(BR.B);const rel=p=>[p.y-REAR_AXLE.y,p.z-REAR_AXLE.z];
   const [ya,za]=rel(pa),[yb,zb]=rel(pb);let aA=Math.atan2(za,ya),aB=Math.atan2(zb,yb);if(aA-aB>Math.PI)aB+=Math.PI*2;if(aB-aA>Math.PI)aA+=Math.PI*2;
   const cal=ultraBeeCaliper2(M,{RX,aA,aB,rA:Math.hypot(ya,za),rB:Math.hypot(yb,zb)});cal.position.set(0,REAR_AXLE.y,REAR_AXLE.z);cal.name='ultrabee_caliper';G.add(cal);parts.caliper=cal;
   calTop=cal.userData.banjo.clone().add(cal.position);calDir=cal.userData.banjoDir;
   bolt(brW(BR.A,BR.T),V(-1,0,0),.62,.5);bolt(brW(BR.B,BR.T),V(-1,0,0),.62,.5);
   const stop=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.6,16).rotateZ(Math.PI/2),M.anoBlack);stop.position.copy(brW(BR.D,BR.T/2));G.add(stop);}
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;bolt(V(RX-.2,REAR_AXLE.y+Math.cos(a)*3.6,REAR_AXLE.z+Math.sin(a)*3.6),V(-1,0,0),.42,.35);}

  // ---- cockpit: silver direct-mount stem on the top crown, EMX-style fat bar, grips, levers, throttle ----
  const W=(l,f,u)=>fork(0,.3,20.2).addScaledVector(L,l).addScaledVector(F,f).addScaledVector(A,u); // bar-centre frame
  {const stem=new THREE.Group();stem.name='direct_mount_stem';
   const rr=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;};
   const bodyG=new THREE.ExtrudeGeometry(rr(9.4,5.6,1.4),{depth:1.2,bevelEnabled:true,bevelThickness:.3,bevelSize:.3,bevelSegments:3,curveSegments:16});
   const body=new THREE.Mesh(bodyG,M.alu);body.matrixAutoUpdate=false;body.matrix.makeBasis(L,F,A).setPosition(fork(0,-.2,17.3));stem.add(body);
   for(const s of[-1,1]){const lc=s*2.5;
     const tower=new THREE.Mesh(new THREE.BoxGeometry(2.0,3.4,1.7),M.alu);tower.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L,F,A));tower.position.copy(W(lc,0,-1.25));stem.add(tower);
     const col=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,2.0,40).rotateZ(Math.PI/2),M.alu);col.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L,F,A));col.position.copy(W(lc,0,0));stem.add(col);
     const gap=new THREE.Mesh(new THREE.BoxGeometry(2.04,.12,.5),new THREE.MeshStandardMaterial({color:0x050506,roughness:1}));gap.quaternion.copy(col.quaternion);gap.position.copy(W(lc,1.8,0));stem.add(gap);
     for(const du of[-1.05,1.05])bolt(W(lc,1.85,du),F,.38,.4);
     for(const df of[-1.9,1.9])bolt(fork(s*3.9,-.2+df,18.9),A,.42,.38);}
   stem.traverse(o=>{if(o.isMesh)o.castShadow=true});G.add(stem);parts.stem=stem;}
  const barHalf=[[0,0,0],[6.5,0,0],[9.6,-.1,.35],[13,-.55,1.9],[16.4,-1.25,4.1],[19.4,-1.9,5.7],[22.4,-2.4,6.5],[29.2,-3.05,7.0],[36,-3.7,7.5]];const GA=[22.4,-2.4,6.5],GB=[36,-3.7,7.5];
  const barPts=[...barHalf.slice(1).reverse().map(([l,f,u])=>W(-l,f,u)),...barHalf.map(([l,f,u])=>W(l,f,u))];
  const C0=W(0,0,0);
  parts.bar=varTube(barPts,p=>{const l=Math.abs(p.clone().sub(C0).dot(L));return l<10.5?1.33:l<15?1.33-(l-10.5)/4.5*.31:1.02;},M.barAlu,260,32);parts.bar.name='handlebar';G.add(parts.bar);
  { // "EMX" printed on the fat section of the bar either side of the clamp (as on the real bars), reads from the front
   const c=document.createElement('canvas');c.width=512;c.height=170;const x=c.getContext('2d');x.fillStyle='#141518';x.font='900 150px "DejaVu Sans", Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('EMX',256,92);
   const tx=new THREE.CanvasTexture(c);tx.anisotropy=8;tx.colorSpace=THREE.SRGBColorSpace;
   const dm=new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4}); // printed ink: stays black under the chrome highlights
   parts.bar.updateMatrixWorld(true);
   for(const sx of[-1,1]){const l=sx*7.6;const Pc=W(l,-.03,.11);const T=W(l+.5,-.04,.14).sub(W(l-.5,-.02,.08)).normalize();if(T.x>0)T.negate();
     const n0=F.clone().multiplyScalar(.9).addScaledVector(A,.42);const n=n0.addScaledVector(T,-n0.dot(T)).normalize();const yv=n.clone().cross(T);
     const e=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(T,yv,n));
     const dg=new DecalGeometry(parts.bar,Pc.clone().addScaledVector(n,.75),e,V(4.8,1.6,1.3));const dec=new THREE.Mesh(dg,dm);dec.name='bar_logo';G.add(dec);}}
    const gripAx=s=>{const a=W(s*GA[0],GA[1],GA[2]),b=W(s*GB[0],GB[1],GB[2]);return [a,b.clone().sub(a).normalize()];};
  const atL=(s,l)=>{const [a,d]=gripAx(s);const dl=d.dot(L)*s;return a.clone().addScaledVector(d,(l-GA[0])/dl);};
  for(const s of[-1,1]){const [,d]=gripAx(s);
    // grip: lock-on collar, waffle body, flange
    const prof=[[0,0],[1.95,0],[1.95,.55],[1.6,.6]];for(let i=0;i<23;i++){const h=.8+i*.34;prof.push([i%2?1.52:1.62,h],[i%2?1.52:1.62,h+.17]);}prof.push([1.6,8.8],[1.45,9.05],[0,9.1]);
    const g0=s>0?27.3:26.8;const grip=latheAlong(prof,atL(s,g0),d,M.rubber,40);grip.name='grip';G.add(grip);
    const lock=latheAlong([[0,0],[1.75,0],[1.75,.55],[0,.55]],atL(s,g0),d,M.alu,36);G.add(lock);
    // lever: clamp, master cylinder w/ round reservoir, polished blade
    const up=V(0,0,1).addScaledVector(d,-d.z).normalize();const fw=d.clone().cross(up).multiplyScalar(s).normalize();if(fw.y<0)fw.negate();
    const pc=atL(s,23.4);
    G.add(latheAlong([[0,-.7],[1.55,-.7],[1.55,.7],[0,.7]],pc,d,M.anoBlack,32));
    const mcC=pc.clone().addScaledVector(fw,1.45).addScaledVector(up,.25).addScaledVector(d,-1.0);
    const mc=new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,3.6,24),M.anoBlack);mc.position.copy(mcC);mc.quaternion.setFromUnitVectors(V(0,1,0),d);mc.castShadow=true;G.add(mc);
    const resC=mcC.clone().addScaledVector(up,1.25).addScaledVector(d,-.4);
    const res=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.05,1.3,32),M.anoBlack);res.position.copy(resC);res.quaternion.setFromUnitVectors(V(0,1,0),up);res.castShadow=true;G.add(res);
    const rc=new THREE.Mesh(new THREE.CylinderGeometry(1.18,1.18,.22,32),M.alu);rc.position.copy(resC).addScaledVector(up,.72);rc.quaternion.copy(res.quaternion);G.add(rc);
    for(let i=0;i<3;i++){const sc=tiBolt(M,.16,.12);orient(sc,resC.clone().addScaledVector(up,.83).addScaledVector(fw,Math.cos(i*2.1)*.8).addScaledVector(d,Math.sin(i*2.1)*.8),up);G.add(sc);}
    const piv=mcC.clone().addScaledVector(fw,.95).addScaledVector(d,1.5);
    const blade=varTube([piv,piv.clone().addScaledVector(d,2.2).addScaledVector(fw,1.2).addScaledVector(up,-.25),piv.clone().addScaledVector(d,6.5).addScaledVector(fw,1.35).addScaledVector(up,-.75),piv.clone().addScaledVector(d,11.2).addScaledVector(fw,.85).addScaledVector(up,-1.15),piv.clone().addScaledVector(d,12.4).addScaledVector(fw,.35).addScaledVector(up,-1.2)],()=>.46,M.barAlu,60,14);
    blade.scale.set(1,1,1);G.add(blade);const tip=new THREE.Mesh(new THREE.SphereGeometry(.62,16,12),M.barAlu);tip.position.copy(piv.clone().addScaledVector(d,12.4).addScaledVector(fw,.35).addScaledVector(up,-1.2));G.add(tip);
    const pv=tiBolt(M,.38,.3);orient(pv,piv.clone().addScaledVector(up,.5),up);G.add(pv);
    // hose from the master cylinder down behind the plate
    const h0=mcC.clone().addScaledVector(d,-1.9);
    G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([h0,h0.clone().addScaledVector(d,-1.6).add(V(0,.6,-1.4)),fork(s*6.5,3.4,10),fork(s*5.2,2.4,0),fork(s*4,0,-9)]),48,.34,10),M.rubber));
    if(s>0){ // throttle housing + display (right)
      G.add(latheAlong([[0,0],[2.0,0],[2.05,.3],[2.05,1.5],[1.9,1.75],[0,1.75]],atL(s,25.45),d,M.anoBlack,36));
      const disp=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.0,1.8),M.anoBlack);disp.position.copy(atL(s,26.3)).addScaledVector(up,2.1);disp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d,up,d.clone().cross(up)));G.add(disp);
      const scr=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.7),M.screen);scr.position.copy(disp.position).addScaledVector(up,.51);scr.quaternion.setFromUnitVectors(V(0,0,1),up);G.add(scr);
      G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([atL(s,26.3).addScaledVector(up,-1.6),atL(s,25).addScaledVector(up,-3.5),fork(7,2.8,6),fork(5,1.5,-6)]),40,.3,8),M.rubber));}
  }

  // ---- number plate (user's Motocutz plate STL: clamp rings on the stanchions) + twin LED headlight + "1" ----
  {const PS=.124;const gp=gPlate.clone();gp.deleteAttribute('normal');const gps=mergeVertices(gp,1e-3);gps.computeVertexNormals();const pl=add(gps,M.plateMat,{pivot:[127.95,141.7,0],ex:V(-PS,0,0),ey:Fw.clone().multiplyScalar(-PS),ez:Aw.clone().multiplyScalar(PS),at:fork(0,0,-11.5)},'number_plate');parts.plate=pl;
   pl.updateMatrixWorld(true);
   const ray=new THREE.Raycaster(fork(0,30,1.5),Fw.clone().negate());const hit=ray.intersectObject(pl,false)[0];
   if(hit){const c=document.createElement('canvas');c.width=512;c.height=640;const x=c.getContext('2d');
     x.font='italic 900 560px Arial Black, Arial';x.textAlign='center';x.textBaseline='middle';
     x.lineJoin='round';x.lineWidth=34;x.strokeStyle='#081440';x.strokeText('1',270,345);x.fillStyle='#1f45ff';x.fillText('1',256,335);
     const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
     const ori=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),Aw,Fw));
     const dg=new DecalGeometry(pl,hit.point,ori,V(9.5,12,8));
     const dec=new THREE.Mesh(dg,new THREE.MeshPhysicalMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,roughness:.35,clearcoat:.8}));dec.name='plate_number';G.add(dec);}
   const hl=headlight(M);hl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),Aw,Fw));hl.position.copy(fork(0,4.3,13.4));hl.name='headlight';G.add(hl);parts.headlight=hl;}

  // ---- body: battery lid stands proud in front of the seat; seat sits on the frame, tail over the rear wheel ----
  parts.cover=grp(batteryLid(M),'battery_lid');
  // seat (kit STL): wide padded end FORWARD resting on the back of the battery lid, narrow tail at the BACK kicking up over the rear wheel (as in the photos)
  {const a=27*Math.PI/180;parts.seat=add('Seat',M.seat,{pivot:[0,0,0],ex:V(1,0,0),ey:V(0,Math.cos(a),Math.sin(a)),ez:V(0,-Math.sin(a),Math.cos(a)),at:V(15.1,-34.89,39.5)});}
  {const base=facetSlabX(shapeOf([[-20,57.6],[-20,59.6],[-26,62.2],[-32,64.8],[-38,67.2],[-44,69.6],[-49,71.4],[-50.2,70.4],[-49,67.6]]),20.7,29.3,M.seat,.9,.6);base.name='seat_base';G.add(base);}
  // rear shock: swing-arm tab -> frame mount
  {const sh=realShock(M,V(25,-7.6,28.2),V(25,12.6,40.6));sh.name='shock';G.add(sh);parts.shock=sh;}

  // ---- EBMX X-9000 V3 controller (user STL): slim, X face toward the forks, back face flush on the frame's front face.
  //      Ray-cast: that face is a plane leaning 15.6 deg, y = 31.1 + .28 (z - 25.5), from the pocket up to the top beam. No bracket. ----
  {const t=Math.atan(.28),k=.343,kx=.2;const d=V(0,Math.sin(t),Math.cos(t)),p=V(0,Math.cos(t),-Math.sin(t));
   const H=77.5*k,Th=13.4*kx;const zb=15.6;const at=V(25,31.1+.28*(zb-25.5)+.12,zb); // back face, bottom centre
   flipWinding(gCtrl); // the controller STL is saved inside-out
   const [gX,gRest]=splitGeo(gCtrl,(x)=>x>134.3);const [gFin2,gBody]=splitGeo(gRest,(x)=>x>133.95);
   // print x (back 121.3 -> X fins 134.7) -> forward, print y (width) -> across the bike, print z -> up the lean
   const cOpts={pivot:[121.3,128.0,0],ex:p.clone().multiplyScalar(kx),ey:V(-k,0,0),ez:d.clone().multiplyScalar(k),at};
   const cl=add(gBody,M.ctrlBody,cOpts,'ebmx_v3');add(gFin2,M.ctrlFin,cOpts,'ebmx_v3_fins');add(gX,M.ctrlX,cOpts,'ebmx_v3_x');parts.ctrl=cl;
   const cW=(py,pz,px=134.7)=>at.clone().addScaledVector(p,kx*(px-121.3)).add(V(-k*(py-128.0),0,0)).addScaledVector(d,k*pz); // print -> world
   for(const [py,pz] of[[111.6,2.2],[144.4,2.2],[111.6,74.6],[144.4,74.6]]){const sc=tiBolt(M,.26,.18);orient(sc,cW(py,pz,134.75),p);sc.name='ebmx_screw';G.add(sc);}
   // two black leads out of the top, straight back into the frame under the top beam
   const top=at.clone().addScaledVector(d,H).addScaledVector(p,Th*.5);
   for(const sx of[-1,1]){const c0=top.clone().add(V(sx*2.6,0,0));
     G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([c0.clone().addScaledVector(d,-.4),c0.clone().addScaledVector(d,.9),c0.clone().addScaledVector(d,2.0).addScaledVector(p,-1.5),c0.clone().addScaledVector(d,2.6).addScaledVector(p,-4.5)]),20,.3,8),M.anoBlack));}
   // the kit frame hangs three saw-tooth tabs under the lower beam (y 20-27.5, z 12.3-17.5, outer face x 13.9 / 36.1);
   // skin them with a thin frame-coloured web that has one smooth lower edge, so it reads as part of the casting
   const inf=new THREE.Shape();inf.moveTo(27.6,19.4);inf.lineTo(27.6,14.9);inf.splineThru([[26.4,13.3],[24.6,12.35],[22.4,12.35],[20.9,13.1],[20.05,14.8],[19.7,17.2]].map(([u,v])=>new THREE.Vector2(u,v)));inf.closePath();
   for(const [x0,x1] of[[13.45,13.95],[36.05,36.55]]){const m=facetSlabX(inf,x0,x1,M.frame,.12,.12);m.name='frame_infill';G.add(m);}
   // skid plate: wraps under the controller and the motor, triangle-perforated side flanges
   const prof=[[-1,-4.4],[27,-4.4],[31.5,-2.6],[33.6,1.5],[33.0,1.6],[31.0,-2.0],[26.8,-3.8],[-1,-3.8]]; // belly + front ramp
   const ss=new THREE.Shape();ss.moveTo(...prof[0]);for(const q of prof.slice(1))ss.lineTo(...q);ss.closePath();
   const sk=slabX(ss,25-7.8,25+7.8,M.skid,.15);sk.name='skid';G.add(sk);
   const tex=perfTex(31,5.2);const fm=new THREE.MeshStandardMaterial({color:0x0d0e10,metalness:.35,roughness:.55,alphaMap:tex,alphaTest:.5,side:THREE.DoubleSide});
   // front guard rising to the controller: triangle-perforated (you see the dark motor through it), framed by solid rims
   {const segs=[[[33.3,1.4],[33.1,8.0]],[[33.1,8.0],[31.45,14.2]]];
    for(const [[y1,z1],[y2,z2]] of segs){const L=Math.hypot(y2-y1,z2-z1),ey=V(0,(y2-y1)/L,(z2-z1)/L),ex=V(1,0,0),ez=ex.clone().cross(ey);
     const ft=perfTex(15.6,L);const pm=fm.clone();pm.alphaMap=ft;
     const pl=new THREE.Mesh(new THREE.PlaneGeometry(15.0,L),pm);pl.matrixAutoUpdate=false;pl.matrix.makeBasis(ex,ey,ez).setPosition(25,(y1+y2)/2,(z1+z2)/2);pl.castShadow=true;pl.name='skid_front';G.add(pl);
     for(const sx of[-1,1]){const r=new THREE.Mesh(new THREE.BoxGeometry(.6,L+.3,.45),M.skid);r.matrixAutoUpdate=false;r.matrix.makeBasis(ex,ey,ez).setPosition(25+sx*7.5,(y1+y2)/2,(z1+z2)/2);r.castShadow=true;G.add(r);}}
    const lip=new THREE.Mesh(new THREE.BoxGeometry(15.6,.45,.7),M.skid);const d2=V(0,-1.65,6.2).normalize();lip.matrixAutoUpdate=false;lip.matrix.makeBasis(V(1,0,0),d2,V(1,0,0).cross(d2)).setPosition(25,31.45,14.2);G.add(lip);}
   for(const s of[-1,1]){const fl=new THREE.Mesh(new THREE.PlaneGeometry(31,5.2),fm);fl.rotation.set(Math.PI/2,s*Math.PI/2,0);fl.position.set(25+s*7.75,14.5,-1.6);fl.castShadow=true;G.add(fl);}}

  // ---- foot controls ----
  // LEFT: user's foot brake at full kit scale: polished hanger + peg, BLACK master cylinder + pedal; arch sits under the swing-arm pivot
  {const isMC=(x,y,z)=>y<121.7&&z>12.4,isPeg=(x,y,z)=>x>128.35&&y>121.4&&y<129.6&&z<5.3,isPedal=(x,y,z)=>x>128.35&&!isMC(x,y,z)&&!isPeg(x,y,z);
   const [gMC,r1]=splitGeo(gFb,isMC);const [gPed,r2]=splitGeo(r1,isPedal);
   const FK=.8,opts={pivot:[120.2,126.45,13.8],ex:V(-FK,0,0),ey:V(0,FK,0),ez:V(0,0,FK),at:V(13.3,-.8,13.9)};
   parts.footbrake=add(r2,M.pegAlu,opts,'footbrake');add(gMC,M.fbBlack,opts,'footbrake_mc');add(gPed,M.fbBlack,opts,'footbrake_pedal');
   const fbW=(x,y,z)=>V(13.3-FK*(x-120.2),-.8+FK*(y-126.45),13.9+FK*(z-13.8));
   bolt(fbW(130.2,124.4,11.5),V(-1,0,0),.45,.38);
   // brake line: master cylinder -> under the swing-arm -> caliper banjo
   const hose=new THREE.CatmullRomCurve3([fbW(129,118,13),V(7.6,-12.5,11.8),V(14.4,-19,10.4),V(14.8,-31,8.6),V(15.6,-38,10.2),calTop.clone().addScaledVector(calDir,2.2).add(V(-.6,0,0)),calTop.clone().addScaledVector(calDir,.6)]);
   G.add(new THREE.Mesh(new THREE.TubeGeometry(hose,80,.36,10),M.rubber));}
  // RIGHT: kit footpeg at the same height
  parts.pegR=add('peg_b',M.pegAlu,{pivot:[144.8,194,0],ex:V(.8,0,0),ey:V(0,.8,0),ez:V(0,0,.8),at:V(36.6,-2.16,3.66)},'peg_right');
  // ---- titanium hardware ----
  for(const l of[-10,10])bolt(fork(l,-4.6,15),Fw.clone().negate(),.85,.9);
  for(const l of[-10,10])bolt(fork(l,-4.6,-9),Fw.clone().negate(),.85,.9);
  bolt(FRONT_AXLE.clone().add(V(13.6,0,0)),V(1,0,0),1.5,1.1);
  bolt(FRONT_AXLE.clone().add(V(-13.6,0,0)),V(-1,0,0),1.5,1.1);
  bolt(REAR_AXLE.clone().add(V(9.6,0,0)),V(1,0,0),1.5,1.1);
  bolt(REAR_AXLE.clone().add(V(-9.6,0,0)),V(-1,0,0),1.5,1.1);
  for(const s of[-1,1])bolt(V(25+s*12.3,-.8,16.5),V(s,0,0),1.4,1.0);
  G.userData={parts,M,tiList,FRONT_AXLE,REAR_AXLE,GROUND_Z:GROUND,fork,brW};
  return G;
}
