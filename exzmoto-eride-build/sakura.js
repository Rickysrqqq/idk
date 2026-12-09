// Procedural cherry-blossom (sakura) tree for the ad backdrop: gnarled trunk, wide spreading limbs,
// instanced blossom clusters, petals on the ground and petals drifting down (deterministic in time).
import * as THREE from 'three';
import {mergeGeometries} from './lib/addons/utils/BufferGeometryUtils.js';

function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const UP=V(0,0,1),YA=V(0,1,0);

function petalGeo(s){
  const sh=new THREE.Shape();
  sh.moveTo(0,0);sh.bezierCurveTo(.55*s,.25*s,.62*s,.8*s,.28*s,1.05*s);sh.lineTo(0,.92*s);sh.lineTo(-.28*s,1.05*s);
  sh.bezierCurveTo(-.62*s,.8*s,-.55*s,.25*s,0,0);
  const g=new THREE.ShapeGeometry(sh,5);g.translate(0,-.5*s,0);return g;
}

export function buildSakura({base,seed=11,scale=1,trunkLen=150,ground,groundKeep=()=>true,fall={}}){
  const R=rng(seed),rr=(a,b)=>a+(b-a)*R();
  const grp=new THREE.Group();grp.name='sakura';
  const segs=[],tips=[];
  function seg(p0,p1,r0,r1){
    const d=p1.clone().sub(p0),L=d.length();
    const c=new THREE.CylinderGeometry(r1,r0,L,9,2,true);c.translate(0,L/2,0);
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(YA,d.normalize()));c.translate(p0.x,p0.y,p0.z);segs.push(c);
    const k=new THREE.SphereGeometry(r1,9,6);k.translate(p1.x,p1.y,p1.z);segs.push(k);
  }
  // a branch is drawn as a few slightly kinked sub-segments
  function limb(p,dir,len,r0,r1,depth,nSub){
    let q=p.clone(),d=dir.clone();
    for(let i=0;i<nSub;i++){
      d.add(V(rr(-.22,.22),rr(-.22,.22),rr(-.12,.14))).normalize();
      if(depth>=4)d.z-=.06*(depth-3);                   // outer twigs droop a little
      d.normalize();
      const q2=q.clone().addScaledVector(d,len/nSub);
      seg(q,q2,r0+(r1-r0)*i/nSub,r0+(r1-r0)*(i+1)/nSub);
      if(depth>=3)tips.push({p:q2.clone(),d:d.clone(),w:depth});
      q=q2;
    }
    return {end:q,dir:d};
  }
  const MAXD=6;
  function grow(p,dir,len,r,depth){
    const rEnd=depth===0?r*.72:r*.68;
    const {end,dir:d}=limb(p,dir,len,r,rEnd,depth,depth===0?5:depth<3?3:2);
    if(depth>=MAXD)return;
    const n=depth===0?3:(R()<.45?3:2);
    const az0=rr(0,Math.PI*2);
    for(let i=0;i<n;i++){
      // spread children around the parent, pulled toward horizontal so the crown is wide like a sakura
      const az=az0+i*2*Math.PI/n+rr(-.4,.4);
      const side=new THREE.Vector3().crossVectors(d,Math.abs(d.z)<.95?UP:V(1,0,0)).normalize().applyAxisAngle(d,az);
      const ang=depth===0?rr(.75,1.0):rr(.35,.7);
      const nd=d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(side,Math.sin(ang));
      nd.z=nd.z*(depth<2?.8:.55)+.08;nd.normalize();
      grow(end,nd,len*(depth===0?.78:rr(.7,.82)),rEnd*(depth===0?.78:rr(.6,.72)),depth+1);
    }
  }
  grow(V(0,0,0),V(-.12,-.05,1).normalize(),trunkLen,17,0);
  // root flare
  for(let i=0;i<5;i++){const a=i*1.256+rr(-.3,.3);seg(V(Math.cos(a)*30,Math.sin(a)*30,-2),V(0,0,24),3.5,9);}
  const wood=mergeGeometries(segs);segs.forEach(g=>g.dispose());
  const bark=new THREE.MeshStandardMaterial({color:0x1f1715,roughness:.92,metalness:0});
  const trunk=new THREE.Mesh(wood,bark);trunk.name='sakura_wood';grp.add(trunk);

  // blossoms: clusters of soft blobs around every outer branch point
  const pinks=[0xffc6d9,0xffb3cb,0xf7a3c2,0xffd8e6,0xffeaf2,0xf393b8,0xffc0d0].map(c=>new THREE.Color(c));
  const blobs=[];
  for(const t of tips){
    const n=t.w>=5?19:t.w>=4?12:6,cr=t.w>=5?13:10;
    for(let i=0;i<n;i++){
      const o=V(rr(-1,1),rr(-1,1),rr(-.6,1)).multiplyScalar(cr);
      blobs.push({p:t.p.clone().add(o),s:rr(2.0,4.0),c:pinks[Math.floor(R()*pinks.length)]});
    }
  }
  const bGeo=new THREE.SphereGeometry(1,7,5);
  const bMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.75,metalness:0,emissive:0xff6f9f,emissiveIntensity:.28});
  const bl=new THREE.InstancedMesh(bGeo,bMat,blobs.length);bl.name='sakura_blossom';
  const m=new THREE.Matrix4(),qq=new THREE.Quaternion(),sc=new THREE.Vector3();
  blobs.forEach((b,i)=>{qq.setFromEuler(new THREE.Euler(rr(0,3),rr(0,3),rr(0,3)));sc.set(b.s,b.s*rr(.75,1),b.s*rr(.6,.9));
    m.compose(b.p,qq,sc);bl.setMatrixAt(i,m);bl.setColorAt(i,b.c);});
  grp.add(bl);

  grp.scale.setScalar(scale);grp.position.copy(base);

  // petals lying on the ground (world space, under the crown and thinning out toward the bike)
  const pg=petalGeo(3.2);
  const pMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,side:THREE.DoubleSide,emissive:0xff7aa8,emissiveIntensity:.18});
  const gp=[];
  while(gp.length<2400){
    const a=rr(0,Math.PI*2),rad=Math.pow(R(),.6)*330*scale;
    const p=V(base.x+Math.cos(a)*rad,base.y+Math.sin(a)*rad,ground+.15);if(groundKeep(p.x,p.y))gp.push(p);
  }
  const gm=new THREE.InstancedMesh(pg,pMat,gp.length);gm.name='sakura_ground';
  gp.forEach((p,i)=>{qq.setFromEuler(new THREE.Euler(rr(-.25,.25),rr(-.25,.25),rr(0,6.28)));sc.setScalar(rr(.7,1.2));m.compose(p,qq,sc);gm.setMatrixAt(i,m);
    gm.setColorAt(i,pinks[Math.floor(R()*pinks.length)].clone().multiplyScalar(rr(.55,.85)));});
  const world=new THREE.Group();world.add(gm);

  // petals drifting down: each loops over a fixed fall height, positions are a pure function of t
  const {x0=-260,x1=520,y0=-340,y1=380,top=ground+420,keep=()=>true,count=650}=fall;
  const drift=[];
  while(drift.length<count){
    const d={x:rr(x0,x1),y:rr(y0,y1),ph:R(),v:rr(14,26),ax:rr(6,16),ay:rr(6,16),fx:rr(.3,.8),fy:rr(.3,.8),o:rr(0,6.28),sp:rr(.8,2.4),ex:V(rr(-1,1),rr(-1,1),rr(-1,1)).normalize(),s:rr(.8,1.25),c:pinks[Math.floor(R()*pinks.length)]};
    if(keep(d.x,d.y))drift.push(d);
  }
  const fm=new THREE.InstancedMesh(pg,pMat,drift.length);fm.name='sakura_falling';fm.frustumCulled=false;
  drift.forEach((d,i)=>fm.setColorAt(i,d.c));world.add(fm);
  const H=top-ground;
  function update(t){
    drift.forEach((d,i)=>{
      const z=top-((d.ph*H+d.v*t)%H);
      const p=V(d.x+d.ax*Math.sin(d.fx*t+d.o),d.y+d.ay*Math.cos(d.fy*t+d.o*1.3),z);
      qq.setFromAxisAngle(d.ex,d.o+d.sp*t);sc.setScalar(d.s*(z<ground+3?0:1));m.compose(p,qq,sc);fm.setMatrixAt(i,m);
    });
    fm.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return {tree:grp,world,update,count:{blossoms:blobs.length,tips:tips.length,ground:gp.length,falling:drift.length}};
}
