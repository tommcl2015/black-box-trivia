// Frontline Command: vehicles, troops, buildings and trees. MIT licence, see LICENSE.txt
// Everything here is modelled in code. Vehicles follow the published shapes and sizes of the real ones, in metres,
// facing +X with Y up, then get scaled for the game.
const T3=THREE,V3=T3.Vector3;
class Kit{ // collects shaped, coloured parts into one mesh
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.m=new T3.Matrix4()}
  add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,uv=.32){
    g=g.index?g.toNonIndexed():g;const m=new T3.Matrix4().makeRotationFromEuler(new T3.Euler(rx,ry,rz));m.setPosition(x,y,z);g.applyMatrix4(m);
    const a=g.attributes.position.array,b=g.attributes.normal.array,c=new T3.Color(col),flat=uv<0;
    for(let i=0;i<a.length;i+=3){this.p.push(a[i],a[i+1],a[i+2]);this.n.push(b[i],b[i+1],b[i+2]);this.c.push(c.r,c.g,c.b);
      const nx=Math.abs(b[i]),ny=Math.abs(b[i+1]),nz=Math.abs(b[i+2]),k=Math.abs(uv);if(ny>=nx&&ny>=nz)this.u.push(a[i]*k,a[i+2]*k);else if(nx>nz)this.u.push(a[i+2]*k,a[i+1]*k);else this.u.push(a[i]*k,a[i+1]*k)}
    g.dispose();return this}
  box(w,h,d,x,y,z,col,rx,ry,rz){return this.add(new T3.BoxGeometry(w,h,d),col,x,y,z,rx,ry,rz)}
  // box with chamfered edges, so it catches the light
  cb(w,h,d,x,y,z,col,b=.05,rx,ry,rz){const s=new T3.Shape();const a=w/2-b,e=h/2-b;s.moveTo(-a,-e);s.lineTo(a,-e);s.lineTo(a,e);s.lineTo(-a,e);const g=new T3.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1});g.translate(0,0,-(d/2-b));return this.add(g,col,x,y,z,rx,ry,rz)}
  cyl(r1,r2,l,x,y,z,col,ax='x',n=14){const g=new T3.CylinderGeometry(r2,r1,l,n);return this.add(g,col,x,y,z,ax==='z'?Math.PI/2:0,0,ax==='x'?-Math.PI/2:0)}
  // side profile [x,y...] pushed out across Z, centred
  side(pts,d,z,col,b=.04){const s=new T3.Shape();for(let i=0;i<pts.length;i+=2)i?s.lineTo(pts[i],pts[i+1]):s.moveTo(pts[i],pts[i+1]);const g=new T3.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1});g.translate(0,0,z-d/2+b);return this.add(g,col)}
  // plan outline [x,z...] pushed up from y, with the top pulled in by t for sloped armour
  plan(pts,h,y,col,t=.12,under=false){const n=pts.length/2,top=[],v=[];for(let i=0;i<n;i++){top.push(pts[i*2]*(1-t),pts[i*2+1]*(1-t*.8))}
    const q=(...a)=>v.push(...a);for(let i=0;i<n;i++){const j=(i+1)%n,a=[pts[i*2],y,pts[i*2+1]],b=[pts[j*2],y,pts[j*2+1]],c=[top[j*2],y+h,top[j*2+1]],d=[top[i*2],y+h,top[i*2+1]];q(...a,...c,...b,...a,...d,...c)}
    for(let i=1;i<n-1;i++)q(top[0],y+h,top[1],top[i*2+2],y+h,top[i*2+3],top[i*2],y+h,top[i*2+1]);
    let g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(v,3));g.computeVertexNormals();
    // outline order may run either way: make sure the roof faces up
    const na=g.attributes.normal.array;if(na[na.length-2]<0){for(let i=0;i<v.length;i+=9)for(let k=0;k<3;k++){const s=v[i+3+k];v[i+3+k]=v[i+6+k];v[i+6+k]=s}g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(v,3));g.computeVertexNormals()}
    if(under){const lo=[];for(let i=1;i<n-1;i++)lo.push(pts[0],y,pts[1],pts[i*2],y,pts[i*2+1],pts[i*2+2],y,pts[i*2+3]);const u=()=>{const b=new T3.BufferGeometry();b.setAttribute('position',new T3.Float32BufferAttribute(lo,3));b.computeVertexNormals();return b};let b=u();if(b.attributes.normal.array[1]>0){for(let i=0;i<lo.length;i+=9)for(let k=0;k<3;k++){const q=lo[i+3+k];lo[i+3+k]=lo[i+6+k];lo[i+6+k]=q}b=u()}this.add(b,col)}
    return this.add(g,col)}
  geo(s=1){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T3.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T3.Float32BufferAttribute(this.u,2));if(s!==1)g.scale(s,s,s);g.computeBoundingSphere();return g}
}
const RUB='#1b1a18',GUNM='#2b2d2e',STEEL='#5c5e5d',GLASS='#16242b',CANV='#6b6247';
const PANEL=['#1f74ff','#ff2a1a'];
// one continuous track with road wheels
function track(k,z,len,r,n,wr,w,h){const s=[],a=len/2-r;for(let i=0;i<=8;i++){const t=-Math.PI/2+i*Math.PI/8;s.push(a+.25+Math.cos(t)*r*.9,h/2+Math.sin(t)*h/2)}for(let i=0;i<=8;i++){const t=Math.PI/2+i*Math.PI/8;s.push(-a-.25+Math.cos(t)*r*.9,h/2+Math.sin(t)*h/2)}
  k.side(s,w,z,RUB,.03);const sg=Math.sign(z);
  for(let i=0;i<n;i++){const x=-a+.1+i*(2*a-.2)/(n-1);k.cyl(wr,wr,.1,x,wr+.06,z+sg*(w/2+.03),STEEL,'z',14);k.cyl(wr*.4,wr*.4,.16,x,wr+.06,z+sg*(w/2+.04),GUNM,'z',8)}
  for(let i=0;i<len/.3;i++){k.box(.07,.05,w+.02,-len/2+.4+i*.3*.95,h+.01,z,'#2a2826')}}
function mg(k,x,y,z,l=1.3,sh){k.cyl(.09,.09,.3,x,y-.15,z,GUNM,'y',8).box(.6,.16,.14,x+.05,y+.06,z,GUNM).cyl(.03,.03,l,x+.3+l/2,y+.08,z,GUNM,'x',6).box(.25,.2,.18,x,y+.05,z+.2,'#4a4a36');if(sh)k.box(.05,.5,.9,x+.4,y+.12,z,sh,0,0,-.15)}
const VEH={
 tank(B,D,P){ // M1 Abrams: 7.93 m hull, 3.66 m wide, 2.44 m tall
  const h=new Kit(),t=new Kit();for(const z of[-1.45,1.45])track(h,z,7.3,.62,7,.32,.62,1.12);
  h.side([-3.7,.45,3.1,.45,3.95,.95,3.55,1.18,1.7,1.52,-3.75,1.55,-3.85,1],2.25,0,D);
  h.side([-3.75,1.12,3.45,1.12,3.55,1.2,1.75,1.52,-3.78,1.56],3.55,0,B);
  for(const z of[-1.8,1.8]){for(let i=0;i<6;i++)h.cb(1.08,.62,.07,2.75-i*1.1,.88,z,i%2?B:D,.025)}
  h.box(.06,.4,2.9,-3.86,1.24,0,GUNM);for(let i=0;i<9;i++)h.box(.05,.34,.06,-3.9,1.24,-1.3+i*.325,STEEL);for(let i=0;i<3;i++)h.cb(.9,.05,.85,-2.95,1.585,-1.05+i*1.05,D,.02);for(let i=0;i<12;i++)h.box(.04,.03,2.8,-3.5+i*.1,1.6,0,GUNM);
  h.cyl(.28,.28,.06,2.5,1.42,0,D,'y',12);h.box(.3,.09,.12,2.75,1.4,.0,GLASS);for(const z of[-1.35,1.35]){h.box(.12,.16,.3,3.45,1.32,z,GUNM);h.cyl(.07,.07,.05,3.53,1.32,z,'#e8e2c8','x',8)}
  h.cyl(.05,.05,.5,3.85,.7,-.7,GUNM,'z',6);h.cyl(.05,.05,.5,3.85,.7,.7,GUNM,'z',6);
  t.plan([2.35,-.55,2.1,-1.55,.4,-1.75,-1.9,-1.62,-2.35,-1.3,-2.35,1.3,-1.9,1.62,.4,1.75,2.1,1.55,2.35,.55],.78,1.58,B,.13);t.cb(.8,.5,.75,2.3,1.98,0,D,.08);
  t.cyl(.12,.1,4.7,4.9,2.02,0,D,'x',16);t.cyl(.17,.17,.95,4.6,2.02,0,B,'x',16);t.cyl(.11,.11,.16,7.2,2.02,0,GUNM,'x',12);
  t.cyl(.42,.4,.24,-.15,2.46,.72,D,'y',16);t.cyl(.36,.36,.06,-.15,2.6,.72,B,'y',14);mg(t,.25,2.68,.72,1.4);t.cyl(.38,.36,.14,-.15,2.41,-.68,D,'y',14);mg(t,.2,2.52,-.7,.8);
  t.cyl(.2,.2,.42,.95,2.52,-.72,GUNM,'y',12);t.box(.08,.2,.24,1.13,2.58,-.72,GLASS);t.cb(.5,.34,.62,1.05,2.48,.78,D,.05);t.box(.04,.2,.4,1.31,2.5,.78,GLASS);
  t.box(.9,.05,2.7,-2.75,1.66,0,GUNM);for(const z of[-1.35,1.35])t.box(.9,.38,.05,-2.75,1.85,z,GUNM);t.box(.05,.38,2.7,-3.18,1.85,0,GUNM);t.cb(.65,.4,.9,-2.72,1.9,-.75,CANV,.09);t.cb(.6,.34,.8,-2.72,1.87,.25,'#4f5238',.09);t.cyl(.2,.2,.7,-2.75,1.9,.95,CANV,'z',10);
  for(const z of[-1.72,1.72])for(let i=0;i<4;i++)t.cyl(.06,.06,.26,1+i*.16,2.05,z,GUNM,'y',6);for(const z of[-1.1,1.1])t.cyl(.015,.008,2.4,-1.9,3.5,z,GUNM,'y',4);
  t.box(1.15,.03,1.1,-1.3,2.385,0,P);return{h,t}},
 heavy(B,D,P){ // Leopard 2 pattern: 7.7 m hull, wedge armour, long 120 mm gun
  const h=new Kit(),t=new Kit();for(const z of[-1.5,1.5])track(h,z,7.4,.6,7,.35,.64,1.12);
  h.side([-3.8,.5,3.3,.5,3.95,1.02,2.2,1.6,-3.7,1.66,-3.95,1.1],2.3,0,D);h.side([-3.85,1.15,3.6,1.15,2.3,1.62,-3.75,1.68],3.7,0,B);
  for(const z of[-1.92,1.92]){h.cb(2.9,.78,.2,2,.98,z,B,.05);h.cb(4.3,.62,.08,-1.75,.98,z,D,.03);for(let i=0;i<5;i++)h.box(.03,.6,.1,-3.4+i*.85,.98,z,GUNM)}
  for(const z of[-1,1]){h.cyl(.52,.52,.05,-2.75,1.71,z,GUNM,'y',18);for(let i=0;i<6;i++)h.box(.95,.03,.04,-2.75,1.75,z,STEEL,0,i*Math.PI/6);}h.box(.05,.3,3,-3.98,1.35,0,GUNM);
  for(const z of[-1.4,1.4]){h.cyl(.09,.09,.08,3.3,1.42,z,'#e8e2c8','x',8)}h.cyl(.3,.3,.06,2.1,1.66,.75,D,'y',12);
  for(const s of[-1,1])t.plan([3.05,s*.42,1.35,s*1.72,1.1,s*1.78,1.1,s*.42],.66,1.72,B,.03);
  t.plan([1.5,-1.35,1.1,-1.55,-2.7,-1.5,-2.85,-1.2,-2.85,1.2,-2.7,1.5,1.1,1.55,1.5,1.35],.84,1.68,B,.07);t.cb(1,.55,.8,2,2.05,0,D,.08);
  t.cyl(.13,.1,5.7,5.4,2.08,0,D,'x',16);t.cyl(.18,.18,1.05,5,2.08,0,B,'x',16);t.cyl(.12,.12,.14,8.2,2.08,0,GUNM,'x',12);
  t.cyl(.44,.42,.22,-.35,2.6,.68,D,'y',16);mg(t,-.1,2.82,.68,1);t.cyl(.38,.36,.13,-.3,2.56,-.68,D,'y',14);t.cyl(.24,.24,.5,.5,2.74,.35,GUNM,'y',12);t.box(.06,.22,.26,.75,2.82,.35,GLASS);t.cb(.62,.36,.6,.95,2.62,-.55,D,.05);t.box(.04,.2,.4,1.27,2.64,-.55,GLASS);
  for(const z of[-1.6,1.6]){for(let i=0;i<8;i++)t.cyl(.055,.055,.24,-.9-(i%4)*.17,2.1+(i>3?.17:0),z,GUNM,'z',6);t.cb(1.3,.5,.18,-2,2.1,z,D,.04)}t.cb(.45,.5,2.5,-3.05,2.05,0,CANV,.1);
  for(const z of[-1.2,1.2])t.cyl(.015,.008,2.6,-2.4,3.8,z,GUNM,'y',4);t.box(1.2,.03,1.3,-1.75,2.54,0,P);return{h,t}},
 arty(B,D,P){ // M109 self-propelled howitzer: big rear turret, 155 mm gun
  const h=new Kit(),t=new Kit();for(const z of[-1.28,1.28])track(h,z,6.2,.52,7,.3,.42,.98);
  h.side([-3.05,.45,2.6,.45,3.2,.9,2.9,1.3,1.6,1.82,-3.05,1.86],2.1,0,D);h.side([-3.05,1.02,3.1,1.02,2.95,1.28,1.6,1.8,-3.05,1.84],3,0,B);h.cyl(.3,.3,.08,1.5,1.86,-.85,D,'y',12);h.box(.9,.04,.95,1.85,1.77,.6,GUNM,0,0,-.35);for(let i=0;i<7;i++)h.box(.05,.05,.95,1.5+i*.13,1.86-i*.047,.6,STEEL,0,0,-.35);
  h.cb(.1,.6,2.4,-3.3,.65,0,GUNM,.02,0,0,.3);for(const z of[-1.15,1.15])h.cyl(.09,.09,.08,3.1,1.18,z,'#e8e2c8','x',8);h.box(.7,.35,.9,2.75,1.75,0,GUNM,0,0,.2);
  t.plan([1.2,-.7,.85,-1.45,-2.55,-1.5,-2.75,-1.3,-2.75,1.3,-2.55,1.5,.85,1.45,1.2,.7],1.22,1.88,B,.1);t.cb(.7,.7,.9,1.25,2.45,0,D,.09);
  const g=new Kit();g.cyl(.17,.13,5.6,2.8,0,0,D,'x',16).cyl(.2,.2,.75,2.9,0,0,B,'x',14).cyl(.24,.22,.5,5.75,0,0,GUNM,'x',12).box(.12,.34,.5,5.65,0,0,GUNM).box(.12,.34,.5,5.88,0,0,GUNM);
  const m=g.geo();m.rotateZ(.2);m.translate(1.5,2.5,0);const a=m.attributes;for(let i=0;i<a.position.count;i++){t.p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));t.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));t.c.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));t.u.push(a.uv.getX(i),a.uv.getY(i))}
  t.cyl(.42,.4,.24,-.5,3.2,.7,D,'y',14);mg(t,-.2,3.44,.7,1.3);t.cyl(.36,.36,.08,-.5,3.13,-.7,D,'y',12);t.cb(.5,.55,2,-2.95,2.5,0,D,.06);for(const z of[-1.6,1.6])t.cb(1.5,.6,.22,-1.2,2.4,z,D,.05);t.cyl(.015,.008,2.4,-2.2,4.2,1,GUNM,'y',4);t.box(1.1,.03,1.2,-1.75,3.115,0,P);return{h,t}},
 buggy(B,D,P){ // M1025 HMMWV: 4.6 m long, 2.2 m wide
  const h=new Kit(),t=new Kit();for(const x of[1.6,-1.65])for(const z of[-.95,.95]){h.cyl(.46,.46,.32,x,.46,z,RUB,'z',18);h.cyl(.24,.24,.34,x,.46,z,B,'z',10);h.cyl(.09,.09,.37,x,.46,z,GUNM,'z',8);for(let i=0;i<14;i++){const q=i/14*6.283;h.box(.08,.05,.32,x+Math.cos(q)*.47,.46+Math.sin(q)*.47,z,'#262422',0,0,q+1.57)}}
  h.side([-2.3,.6,2.25,.6,2.3,.98,2.1,1.12,1,1.24,-2.3,1.22],1.5,0,D);h.side([-1.15,.62,1.08,.62,1.1,1.22,-1.15,1.22],2.12,0,B);
  h.side([.98,1.05,2.28,1,2.28,1.1,.98,1.25],2.12,0,B);h.box(.05,.34,1.5,2.31,.86,0,GUNM);for(let i=0;i<7;i++)h.box(.04,.3,.06,2.34,.86,-.54+i*.18,B);for(const z of[-.82,.82])h.cyl(.11,.11,.05,2.32,.9,z,'#f0ead2','x',10);h.cb(.14,.22,2.1,2.42,.62,0,GUNM,.03);
  h.side([-1.1,1.2,1.12,1.2,.62,1.78,-1.1,1.8],1.92,0,B);h.box(.03,.44,.78,.89,1.5,.45,GLASS,0,0,.72);h.box(.03,.44,.78,.89,1.5,-.45,GLASS,0,0,.72);for(const z of[-.98,.98]){h.box(.62,.34,.03,.12,1.52,z,GLASS);h.box(.62,.34,.03,-.68,1.52,z,GLASS);h.box(.03,.5,.04,-.27,1.2,z*1.1,GUNM)}
  h.side([-2.35,.95,-1.1,.95,-1.1,1.78,-2.35,1.28],2.1,0,B);h.box(.8,.05,1.7,-1.75,1.58,0,D,0,0,.38);h.cyl(.4,.4,.24,-2.5,1,.35,RUB,'x',14);h.cb(.2,.5,.35,-2.46,.98,-.6,'#4b4c33',.03);for(const z of[-1.12,1.12]){h.box(1.05,.06,.3,1.6,1.02,z*.92,D);h.box(1.05,.06,.3,-1.65,1.02,z*.92,D);h.box(.06,.2,.2,1,1.4,z*1.05,GUNM)}
  h.cyl(.015,.008,2,-2.2,2.2,-.9,GUNM,'y',4);h.box(.7,.03,.8,1.55,1.2,0,P,0,0,-.07);
  t.cyl(.5,.5,.12,-.25,1.86,0,GUNM,'y',16);mg(t,-.1,2.14,0,1.4,B);for(const z of[-.42,.42])t.box(.6,.42,.04,-.25,2.08,z,B);return{h,t}},
 stryker(B,D,P){ // Stryker: 6.95 m, eight wheels, sloped hull
  const h=new Kit(),t=new Kit();for(const x of[2.35,1.05,-.75,-2.05])for(const z of[-1.12,1.12]){h.cyl(.52,.52,.36,x,.52,z,RUB,'z',18);h.cyl(.27,.27,.39,x,.52,z,D,'z',10);h.cyl(.09,.09,.42,x,.52,z,GUNM,'z',8);for(let i=0;i<12;i++){const q=i/12*6.283;h.box(.09,.05,.36,x+Math.cos(q)*.52,.52+Math.sin(q)*.52,z,'#262422',0,0,q+1.57)}}
  h.side([-3.3,.7,2.7,.55,3.5,1.05,2.7,1.45,-3.35,1.5],1.8,0,D);h.side([-3.35,1.12,3.35,1.08,3.45,1.18,1.9,1.98,-3.3,2.05],2.5,0,B);for(const z of[-1.34,1.34])for(let i=0;i<6;i++)h.cb(.95,.6,.07,2.1-i*1,1.52,z,i%2?B:D,.02);
  h.box(1.4,.04,1,1.9,1.95,-.6,GUNM,0,0,-.2);h.cyl(.32,.32,.08,1.1,2.06,.65,D,'y',14);h.box(.25,.12,.4,1.45,2.08,.65,GLASS);for(const z of[-.6,.6])h.cb(1.1,.06,.7,-2.2,2.08,z,D,.02);h.cb(.5,.35,2,-3.45,1.75,0,CANV,.08);for(const z of[-1,1]){h.cyl(.09,.09,.08,3.25,1.3,z,'#f0ead2','x',10);h.cyl(.015,.008,2.2,-2.9,3.1,z,GUNM,'y',4)}h.box(1.3,.03,1.3,-.9,2.075,0,P);
  t.cyl(.32,.36,.22,0,2.17,0,GUNM,'y',14);t.cb(.45,.4,.5,0,2.42,0,D,.05);mg(t,.15,2.5,.1,1.5);t.cb(.3,.3,.25,.1,2.5,-.38,GUNM,.03);t.box(.03,.18,.18,.27,2.52,-.38,GLASS);for(let i=0;i<4;i++)t.cyl(.05,.05,.22,-.1+i*.12,2.3,.48,GUNM,'y',6);return{h,t}},
 bradley(B,D,P){ // M2 Bradley: 6.5 m, 25 mm cannon and twin missile box
  const h=new Kit(),t=new Kit();for(const z of[-1.3,1.3])track(h,z,6.1,.52,6,.31,.5,1);h.side([-3.05,.5,2.6,.5,3.25,1,1.9,1.75,-3.1,1.85],2.1,0,D);h.side([-3.15,1.1,3.15,1.05,3.2,1.15,1.7,1.88,-3.1,2],3.05,0,B);
  for(const z of[-1.6,1.6])for(let i=0;i<5;i++)h.cb(1.12,.62,.08,2.2-i*1.16,1.0,z,i%2?D:B,.03);h.box(1.1,.04,1.1,1.75,1.83,.6,GUNM,0,0,-.42);h.cyl(.32,.32,.1,1.35,1.96,-.75,D,'y',12);h.box(.08,1.1,2.2,-3.2,1.3,0,D);for(const z of[-.8,.8])h.cb(1.2,.35,.6,-2.3,2.15,z,CANV,.1);h.box(1,.04,.9,-1.9,2.02,0,D);for(const z of[-1.2,1.2])h.cyl(.09,.09,.08,3,1.25,z,'#e8e2c8','x',8);
  t.plan([1.15,-.5,.75,-.95,-1.1,-1,-1.45,-.7,-1.45,.7,-1.1,1,.75,.95,1.15,.5],.72,1.95,B,.13);t.cb(.5,.36,.45,1.15,2.3,0,D,.05);t.cyl(.055,.045,2.5,2.5,2.32,0,GUNM,'x',10);t.cyl(.08,.08,.25,3.7,2.32,0,GUNM,'x',8);t.cyl(.03,.03,.7,1.6,2.32,.22,GUNM,'x',6);t.cb(1.35,.5,.42,-.1,2.5,-1.2,D,.04);for(const y of[2.4,2.6])t.cyl(.1,.1,.04,.6,y,-1.2,GUNM,'x',10);
  t.cyl(.33,.33,.1,-.3,2.72,.42,D,'y',14);t.cyl(.3,.3,.1,-.3,2.72,-.4,D,'y',14);t.cb(.35,.3,.35,.4,2.8,.4,GUNM,.03);t.box(.03,.18,.25,.59,2.82,.4,GLASS);for(const z of[-.7,.7])for(let i=0;i<4;i++)t.cyl(.05,.05,.22,.9+i*.08,2.5,z+i*.05*Math.sign(z),GUNM,'y',6);t.box(.8,.03,1,-.95,2.69,0,P);for(const z of[-.8,.8])t.cyl(.015,.008,2.2,-1.3,3.7,z,GUNM,'y',4);return{h,t}},
 aa(B,D,P){ // M163: six-barrel 20 mm Vulcan on an M113 hull
  const h=new Kit(),t=new Kit();for(const z of[-1.12,1.12])track(h,z,4.9,.46,5,.31,.4,.92);h.side([-2.4,.45,2.1,.45,2.5,.9,1.85,1.85,-2.45,1.85],1.8,0,D);h.side([-2.45,1,2.42,.95,1.85,1.86,-2.45,1.86],2.65,0,B);h.box(.05,.8,1.6,2.22,1.35,0,D,0,0,.62);h.cyl(.3,.3,.1,1.4,1.9,-.75,D,'y',12);h.box(.8,.04,.8,1.3,1.88,.6,GUNM);for(const z of[-1,1])h.cyl(.09,.09,.08,2.4,1.1,z,'#e8e2c8','x',8);for(const z of[-1.36,1.36])h.cb(3.6,.3,.1,-.2,1.25,z,D,.03);h.box(.7,.03,1.7,-2,1.88,0,P);
  t.cyl(.95,.95,.16,-.25,1.95,0,GUNM,'y',20);for(const z of[-.72,.72])t.cb(1.5,.75,.12,-.35,2.35,z,B,.04);t.cb(.12,.75,1.4,-1.1,2.35,0,B,.04);t.cb(.7,.4,.5,.3,2.4,0,GUNM,.04);for(let i=0;i<6;i++){const q=i/6*6.283;t.cyl(.035,.035,1.9,1.5,2.42+Math.sin(q)*.1,Math.cos(q)*.1,GUNM,'x',6)}for(const x of[1.1,1.7,2.35])t.cyl(.16,.16,.06,x,2.42,0,STEEL,'x',12);t.cyl(.38,.38,.55,-.3,2.3,.32,'#4a4a36','x',14);
  t.cyl(.06,.06,.5,.15,2.85,.72,GUNM,'y',6);t.add(new T3.SphereGeometry(.42,14,7,0,6.283,0,1.2).scale(1,.45,1),'#d8d6cc',.25,3.05,.72,0,0,1.57);t.cb(.35,.35,.35,.15,2.9,-.72,GUNM,.03);t.box(.03,.2,.2,.34,2.92,-.72,GLASS);return{h,t}},
 repair(B,D,P){ // M88 recovery vehicle: boom crane, winch and front blade
  const h=new Kit(),t=new Kit();for(const z of[-1.45,1.45])track(h,z,7.4,.6,6,.34,.6,1.12);h.side([-3.8,.5,3.2,.5,3.8,1,3.1,1.6,-3.8,1.6],2.3,0,D);h.cb(4.6,1.35,2.9,1,2.15,0,B,.14);h.cb(2.6,.5,3.4,-2.5,1.75,0,D,.08);for(const z of[-1.8,1.8]){h.cb(5.8,.6,.09,-.1,1,z,D,.03);h.cb(1.5,.5,.35,1.2,1.75,z,CANV,.05)}
  h.box(.04,.4,.9,3.33,2.45,-.75,GLASS);h.box(.04,.4,.9,3.33,2.45,.75,GLASS);h.side([4.05,.3,4.35,.3,4.5,.75,4.35,1.2,4.05,1.2],3.2,0,GUNM,.03);for(const z of[-1.1,1.1])h.box(.9,.15,.15,3.75,.75,z,STEEL);h.cyl(.4,.38,.25,.8,2.95,.3,D,'y',14);mg(h,1.1,3.15,.3,1.2);
  for(const z of[-1,1]){const g=new Kit();h.box(4.2,.2,.2,-.6,3.1,z*.75,'#d0a02a',0,z*.14,.12)}h.box(.2,.2,1.1,-2.7,2.85,0,'#d0a02a');h.cyl(.16,.16,.9,1.45,3.35,0,STEEL,'z',12);h.cyl(.025,.025,1.4,-2.72,2.1,0,GUNM,'y',5);h.cyl(.3,.3,1,-2.6,2.2,0,STEEL,'z',14);for(let i=0;i<8;i++)h.box(.42,.02,.18,-3.55+i*.32,2.01,1.55,i%2?'#d8b21e':GUNM);h.box(.05,.02,.5,.0,2.84,-.8,'#fff');h.box(.9,.03,.9,-.35,2.84,-.75,P);h.cyl(.08,.08,.16,2.6,2.92,-.9,'#ff8a1a','y',10);return{h,t}},
 himars(B,D,P){ // M142: 6x6 truck with a six-rocket pod
  const h=new Kit(),t=new Kit();for(const x of[2.35,-1.3,-2.65])for(const z of[-1,1]){h.cyl(.56,.56,.38,x,.56,z,RUB,'z',18);h.cyl(.28,.28,.41,x,.56,z,D,'z',10);for(let i=0;i<12;i++){const q=i/12*6.283;h.box(.09,.05,.38,x+Math.cos(q)*.56,.56+Math.sin(q)*.56,z,'#262422',0,0,q+1.57)}}
  h.cb(7,.32,1.1,-.1,1.02,0,GUNM,.04);h.side([1.35,1.05,3.45,1.05,3.5,1.6,3.1,2.65,1.35,2.75],2.35,0,B,.07);h.box(.04,.62,.95,3.3,2.15,-.55,GLASS,0,0,.36);h.box(.04,.62,.95,3.3,2.15,.55,GLASS,0,0,.36);for(const z of[-1.19,1.19]){h.box(.75,.5,.03,2.35,2.15,z,GLASS);h.cyl(.1,.1,.06,3.5,1.35,z*.8,'#f0ead2','x',10)}h.cb(.2,.35,2.4,3.6,1.05,0,GUNM,.03);h.box(.05,.25,1.3,3.51,1.62,0,GUNM);h.cb(.6,.9,2.1,.9,1.65,0,D,.06);h.box(4,.1,2.2,-1.6,1.25,0,D);h.box(1.1,.03,1.2,2.2,2.76,0,P);
  t.cyl(.7,.75,.25,-1.6,1.42,0,GUNM,'y',18);const g=new Kit();g.cb(4,.95,1.35,0,0,0,B,.05);for(let r=0;r<2;r++)for(let c=0;c<3;c++){g.cyl(.17,.17,.03,2.01,-.22+r*.44,-.42+c*.42,'#17181a','x',14);g.cyl(.17,.17,.03,-2.01,-.22+r*.44,-.42+c*.42,STEEL,'x',14)}for(const x of[-1.3,0,1.3])g.box(.1,1,1.4,x,0,0,D);for(let i=0;i<g.p.length;i+=3)for(const q of[g.p,g.n]){const a=q[i],b=q[i+1];q[i]=a*.966-b*.259;q[i+1]=a*.259+b*.966}
  for(let i=0;i<g.p.length;i+=3){t.p.push(g.p[i]-1.5,g.p[i+1]+2.35,g.p[i+2]);t.n.push(g.n[i],g.n[i+1],g.n[i+2]);t.c.push(g.c[i],g.c[i+1],g.c[i+2])}t.u.push(...g.u);for(const z of[-.55,.55])t.box(.9,.8,.1,-1.9,1.85,z,D);return{h,t}},
 heli(B,D,P){ // AH-64: tandem cockpit, stub wings, chin gun
  const h=new Kit(),t=new Kit(),r=new Kit();h.side([4.4,.95,4.9,1.25,4.7,1.55,3.4,1.75,1.5,2.35,-1.6,2.4,-3.2,2.05,-3.2,1.3,-1.8,.7,2.6,.6],1.15,0,B,.14);h.side([3.7,1.68,2.7,2.2,1.9,2.3,1.7,2.85,.6,2.95,.4,2.3,1.5,1.8],.82,0,GLASS,.08);for(const x of[2.1,.62])h.box(.06,.7,.92,x,2.4,0,B);
  for(const z of[-.85,.85]){h.cyl(.4,.36,2.4,-.9,2.15,z,D,'x',14);h.cyl(.3,.3,.06,.33,2.15,z,GUNM,'x',12);h.cyl(.26,.32,.4,-2.2,2.2,z,GUNM,'x',12);h.cb(1.1,.14,1.9,-.1,1.45,z*2.1,D,.04);for(const q of[1.55,2.35]){const Z=Math.sign(z)*q;if(q<2){for(let i=0;i<4;i++)h.cyl(.08,.08,1.55,.05,1.02+(i>>1)*.2,Z-.1+(i%2)*.2,'#3b3d33','x',8)}else{h.cyl(.3,.3,1.5,0,1.1,Z,'#4b4e3e','x',14);h.cyl(.24,.24,.04,.77,1.1,Z,GUNM,'x',12)}}h.box(.12,.9,.12,1.3,.5,z*.95,D);h.cyl(.32,.32,.2,1.45,.3,z*1.15,RUB,'z',14)}
  const bm=new T3.CylinderGeometry(.2,.48,6.2,12);h.add(bm,B,-6,1.95,0,0,0,1.57);h.side([-8.6,1.8,-9.7,3.8,-9.1,3.85,-7.9,2.1],.18,0,D,.03);h.box(.9,.08,2.8,-9.2,1.95,0,D);h.cyl(.18,.18,.1,-8.7,.8,0,RUB,'z',12);h.box(.08,1,.08,-8.6,1.3,0,D);for(const q of[.4,1.97])h.box(.14,2.5,.05,-9.25,3.3,.32,GUNM,0,0,q);h.cyl(.16,.24,.7,HUB[0],2.75,0,GUNM,'y',12);h.box(1.1,.03,.7,-1.6,2.56,0,P);h.cyl(.24,.24,.3,4.75,1.45,0,GUNM,'y',12);
  t.cyl(.16,.16,.3,2.6,.42,0,GUNM,'y',10);t.cyl(.05,.05,1.5,3.4,.32,0,GUNM,'x',8);for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;r.box(7.1,.05,.42,Math.cos(a)*3.6,0,-Math.sin(a)*3.6,'#1d1f1f',0,a,0)}r.cyl(.3,.3,.18,0,0,0,GUNM,'y',12);return{h,t,r}},
 harv(B,D,P){ // mining haul truck with a loading bucket
  const Y='#d79a1c',YD='#9c6c12',h=new Kit(),t=new Kit();for(const[x,r]of[[2.1,.72],[-1.1,.78],[-2.75,.78]])for(const z of[-1.42,1.42]){h.cyl(r,r,.62,x,r,z,RUB,'z',20);h.cyl(r*.5,r*.5,.65,x,r,z,Y,'z',12);h.cyl(r*.18,r*.18,.7,x,r,z,GUNM,'z',8);for(let i=0;i<18;i++){const q=i/18*6.283;h.box(.12,.07,.6,x+Math.cos(q)*r,r+Math.sin(q)*r,z,'#262422',0,0,q+1.57)}}
  h.cb(7,.45,1.5,-.3,1.15,0,GUNM,.05);h.cb(1.9,1.1,2.5,2.35,1.85,0,Y,.1);h.cb(1.5,1.1,1.5,1.75,2.85,-.45,Y,.08);h.box(.04,.7,1.25,2.52,2.95,-.45,GLASS);h.box(1.1,.6,.04,1.8,2.98,-1.22,GLASS);h.box(1.1,.6,.04,1.8,2.98,.32,GLASS);h.cyl(.1,.1,1.1,1.5,3.1,.85,GUNM,'y',10);
  for(let i=0;i<5;i++)h.box(.05,.08,1.7,3.32,1.55+i*.16,0,GUNM);h.cb(.12,.5,2.9,3.5,1,0,YD,.03);for(const z of[-1,1])h.cyl(.12,.12,.06,3.34,2.2,z,'#fff3cf','x',10);h.cyl(.09,.09,.16,1.2,3.5,-.45,'#ff8a1a','y',10);
  h.side([-3.7,1.5,.85,1.5,.95,2.95,.8,3,-3.85,2.6],.14,-1.48,Y,.03);h.side([-3.7,1.5,.85,1.5,.95,2.95,.8,3,-3.85,2.6],.14,1.48,Y,.03);h.box(4.55,.12,2.9,-1.45,1.52,0,YD);h.box(.12,1.45,2.9,.86,2.25,0,Y);for(let i=0;i<6;i++)for(const z of[-1.6,1.6])h.box(.1,1.2,.1,-3.4+i*.78,2.1,z,YD);h.box(1,.04,1.1,2.6,2.42,.5,P);
  for(const z of[-.95,.95])h.cb(1.5,.18,.16,3.9,1.1,z,YD,.03,0,0,-.35);h.side([4.35,.15,5.2,.12,4.75,.4,4.55,1.05,4.3,1.05],2.9,0,YD,.03);for(let i=0;i<8;i++)h.box(.28,.07,.12,5.3,.16,-1.25+i*.357,STEEL);
  const o=new Kit();let sd=3;const r=()=>(sd=sd*16807%2147483647)/2147483647;for(let i=0;i<46;i++)o.add(new T3.DodecahedronGeometry(.22+r()*.24),r()<.5?'#e0a02c':'#8d6a35',-3.3+r()*3.8,.1+r()*.75,-1.15+r()*2.3,r()*3,r()*3,0);return{h,t,o}},
};
const HUB=[.35,3.1,0],VS={f16:.4,a10:.38,mq9:.4,b52:.2,stryker:.58,bradley:.6,aa:.62,repair:.56,himars:.58,heli:.44,tank:.56,heavy:.63,arty:.6,buggy:.6,harv:.58};
// airplanes, in metres, painted air force grey. The enemy's are darker and browner
const GREY=(P,a,b,c,d)=>P===PANEL[0]?[a,b]:[c,d];
const NONE=()=>new Kit();
VEH.a10=(B,D,P)=>({h:jet(...GREY(P,'#7d868a','#5f676b','#6b625c','#4f4844'),P),t:NONE()});
VEH.f16=(B,D,P)=>{[B,D]=GREY(P,'#a3acb2','#7f888e','#7d746d','#5b534e');const k=new Kit();k.cyl(.62,.7,6.5,-1.6,0,0,B,'x',16);k.cyl(.7,.42,3.4,3.35,0,0,B,'x',16);k.cyl(.42,.03,2.3,6.2,0,0,D,'x',14);k.cyl(.02,.02,.9,7.6,0,0,GUNM,'x',5);k.cyl(.7,.55,1.3,-5.5,0,0,GUNM,'x',16);k.cyl(.46,.46,.1,-6.16,0,0,'#ff9a3c','x',14);
  k.add(new T3.SphereGeometry(.52,14,10).scale(2.6,1,.92),GLASS,3.1,.62,0,0,0,0);k.cb(2.4,.7,1,1.8,-.75,0,D,.12);k.box(.06,.42,.8,3.02,-.75,0,GUNM);k.side([-1.2,.55,2,.6,1.4,.95,-3.5,.8],.55,0,B,.08);
  const w=(pts,y,t,c)=>{for(const s of[-1,1]){const q=[];for(let i=0;i<pts.length;i+=2)q.push(pts[i],pts[i+1]*s);k.plan(q,t,y,c,0,true)}};w([2.6,.5,-.9,4.7,-2.3,4.7,-2.7,.5],-.06,.13,B);w([4.6,.35,2.4,.95,1.5,.6],-.02,.1,B);w([-4,.55,-5.4,2.8,-6.3,2.8,-6.2,.55],-.06,.1,D);
  k.side([-3,.6,-5.1,3.3,-6.3,3.3,-5.9,.6],.13,0,D,.02);k.box(.9,.5,.02,-5.6,2.85,.09,P);k.box(.9,.5,.02,-5.6,2.85,-.09,P);for(const z of[-1,1]){k.cyl(.09,.09,2.9,-.7,.02,z*4.78,'#dcdcd4','x',8);k.cyl(.11,.11,2.6,-.4,-.35,z*3.1,'#cfcfc6','x',8);k.cyl(.32,.32,3.6,-.4,-.5,z*1.9,D,'x',12);k.box(1.3,.03,1.2,-1.2,.09,z*2.6,P)}return{h:k,t:NONE()}};
VEH.mq9=(B,D,P)=>{const k=new Kit(),G='#b4b8b6',H='#8e9391';k.cyl(.42,.5,6.5,0,0,0,G,'x',14);k.cyl(.5,.2,2.6,-4.5,.05,0,G,'x',12);k.add(new T3.SphereGeometry(.62,14,10).scale(1.9,1,1),G,3.2,.22,0);k.box(1,.1,19,-.3,.22,0,G);for(const z of[-1,1]){k.box(.6,.09,2.4,-.4,.3,z*9.9,H,z*-.12);k.box(1.1,.08,3.4,-4.6,.75,z*1.4,H,z*-.62);k.box(1,.03,1.8,-.3,.29,z*4.5,P);for(const q of[2,3])k.cyl(.09,.09,1.6,.1,-.12,z*q,'#4b4e3e','x',8)}k.box(1,1.3,.08,-4.7,-.6,0,H);k.add(new T3.SphereGeometry(.28,10,8),GUNM,3.1,-.42,0);k.cyl(.18,.05,.5,-6,.05,0,GUNM,'x',8);for(const a of[0,2.09,4.19])k.box(.05,1.5,.16,-6,.05+Math.cos(a)*.75,Math.sin(a)*.75,GUNM,a,0,0);return{h:k,t:NONE()}};
VEH.b52=(B,D,P)=>{[B,D]=GREY(P,'#6d7477','#545b5e','#5f5650','#463f3b');const k=new Kit();k.cb(38,3.4,3,0,0,0,B,.9);k.add(new T3.SphereGeometry(1.75,16,12).scale(2.3,1,.9),B,19,-.1,0);k.cyl(1.5,.5,8,-22.5,.4,0,B,'x',14);k.box(.8,.9,2.4,20.2,1.15,0,GLASS,0,0,.7);
  for(const s of[-1,1]){k.plan([8,s*1.4,-10.5,s*27,-13.5,s*27,-3.5,s*1.4],.55,1,B,0,true);k.plan([-19,s*.8,-24.6,s*8.2,-27,s*8.2,-26,s*.8],.35,.8,D,0,true);for(const[x,z]of[[1.6,9.5],[-4.6,17.5]]){k.box(3.4,1.4,.25,x-.6,.2,z*s,D);for(const o of[-.75,.75]){k.cyl(.68,.6,4.6,x+1.6,-.7,z*s+o,D,'x',14);k.cyl(.55,.55,.1,x+3.95,-.7,z*s+o,GUNM,'x',12)}}k.cyl(.5,.3,4,-10.5,.8,s*24.5,D,'x',10);k.box(4,.05,4,-2.5,1.6,s*11,P)}
  k.side([-18.5,1.2,-23.5,11,-27,11,-26,1.2],.4,0,D,.05);k.box(2.4,2,.05,-25,8.5,.24,P);k.box(2.4,2,.05,-25,8.5,-.24,P);k.box(8,.05,1.6,6,1.74,0,D);return{h:k,t:NONE()}};
function soldier(k,B,D,P){ // about 1.8 m tall
  const b=new Kit(),SK='#a97c5c',BT='#2b241d',V=k==='medic'?'#6d6a52':D;
  b.cb(.3,.62,.46,0,1.2,0,B,.08);b.cb(.38,.46,.5,.01,1.22,0,V,.05);for(let i=0;i<3;i++)b.box(.1,.17,.12,.21,1.08,-.16+i*.16,GUNM);b.box(.34,.09,.44,0,.9,0,BT);
  b.cb(.26,.5,.4,-.3,1.24,0,k==='medic'?'#e9e6da':CANV,.07);if(k==='medic'){b.box(.02,.3,.09,-.445,1.24,0,'#cf2318');b.box(.02,.09,.3,-.445,1.24,0,'#cf2318')}
  b.add(new T3.SphereGeometry(.125,10,8),SK,.02,1.64,0);b.add(new T3.SphereGeometry(.17,12,8,0,6.283,0,1.7),k==='medic'?'#dedbd0':D,0,1.68,0);b.box(.06,.07,.2,.15,1.72,0,GUNM);if(k==='medic'){b.box(.2,.01,.06,0,1.855,0,'#cf2318');b.box(.06,.01,.2,0,1.855,0,'#cf2318')}else b.box(.16,.012,.16,-.02,1.852,0,P);
  for(const z of[-.28,.28])b.box(.14,.13,.16,0,1.44,z,P);
  const arm=(x0,y0,z0,x1,y1,z1)=>{const d=new V3(x1-x0,y1-y0,z1-z0),l=d.length(),g=new T3.CylinderGeometry(.06,.07,l,7);g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()));b.add(g,B,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);b.add(new T3.SphereGeometry(.06,6,5),SK,x1,y1,z1)};
  if(k==='rocket'){b.cyl(.09,.09,1.35,.1,1.62,.24,'#3f4630','x',12);b.cyl(.13,.13,.2,.75,1.62,.24,GUNM,'x',12);b.cyl(.13,.13,.2,-.55,1.62,.24,GUNM,'x',12);b.box(.24,.26,.2,.3,1.5,.02,GUNM);arm(0,1.4,.27,.3,1.48,.22);arm(0,1.4,-.27,.38,1.45,.02)}
  else if(k==='medic'){b.cb(.42,.26,.16,.12,.92,.4,'#e9e6da',.03);b.box(.05,.16,.02,.12,.92,.49,'#cf2318');b.box(.16,.05,.02,.12,.92,.49,'#cf2318');arm(0,1.4,.28,.1,1.05,.4);arm(0,1.4,-.28,.22,1.1,-.24)}
  else{b.box(.62,.08,.05,.42,1.33,.08,GUNM);b.cyl(.018,.018,.4,.9,1.34,.08,GUNM,'x',6);b.box(.24,.12,.05,.05,1.32,.08,GUNM);b.box(.07,.2,.04,.38,1.2,.08,GUNM,0,0,.2);b.box(.14,.06,.04,.36,1.41,.08,GUNM);arm(0,1.4,.27,.25,1.26,.1);arm(0,1.4,-.27,.62,1.3,.06)}
  const l=new Kit();l.cyl(.085,.11,.72,0,-.4,0,B,'y',8);l.cb(.13,.16,.17,.02,-.42,0,GUNM,.03);l.cb(.28,.12,.14,.05,-.82,0,BT,.03);l.cyl(.085,.085,.16,0,-.7,0,BT,'y',8);return{h:b,l}}
function jet(B,D,P){ // A-10 pattern: straight wings, twin tail, two high engines
  const k=new Kit();k.cyl(.55,.62,8,0,0,0,B,'x',14);k.add(new T3.SphereGeometry(.62,14,10),B,4,0,0);k.cyl(.62,.18,4.2,-6,0,0,B,'x',14);k.add(new T3.SphereGeometry(.45,12,8),GLASS,2.9,.5,0,0,0,0);k.cyl(.12,.12,1,4.9,-.25,0,GUNM,'x',8);
  k.box(2.1,.18,15.5,.3,-.25,0,B);for(const z of[-1,1]){k.box(1.3,.12,2.6,-.1,-.1,z*8.2,D,z*-.12);k.cyl(.62,.55,2.8,-2.9,1.25,z*1.35,D,'x',14);k.cyl(.5,.5,.1,-1.5,1.25,z*1.35,GUNM,'x',14);k.box(1.4,2,.14,-7.4,.75,z*2.6,D);k.box(2.6,.4,.5,.1,-.45,z*2.6,D);for(const q of[3.8,5,6.2])k.cyl(.17,.17,1.9,.4,-.55,z*q,'#5a5d44','x',8);k.box(1.2,.03,1.6,.3,-.14,z*5,P)}k.box(1.3,.14,5.4,-7.4,.05,0,B);return k}
// base buildings: footprint in game units, 4 to a tile, origin at the footprint's north-west corner
const CON='#a9a59a',COD='#86827a',COL='#c4c0b3',ROOF='#6d6f68',MET='#8f9490',DK='#33383a';
function pad(k,w,h){k.cb(w-.15,.3,h-.15,w/2,.02,h/2,'#8d8a80',.05)}
function rails(k,x,z,w,d,y,c=STEEL){for(let i=0;i<=w/1;i++)for(const q of[0,d])k.box(.05,.4,.05,x+i*w/Math.round(w),y+.2,z+q,c);for(const q of[0,d])k.box(w,.05,.05,x+w/2,y+.4,z+q,c);for(const q of[0,w])k.box(.05,.05,d,x+q,y+.4,z+d/2,c)}
function win(k,x0,x1,y,z,n,w=.5,h=.34){for(let i=0;i<n;i++)k.box(w,h,.05,x0+(x1-x0)*i/(n-1||1),y,z,GLASS)}
function bags(k,x,z,n,dx,dz){for(let r=0;r<3;r++)for(let i=0;i<n-r%2;i++)k.add(new T3.SphereGeometry(.3,7,5).scale(1.15,.5,.75),'#a08a5e',x+dx*(i+r%2*.5)*.6,.25+r*.24,z+dz*(i+r%2*.5)*.6,0,dz?1.57:0,0)}
const BLD={
 hq(T,P){const k=new Kit(),d=new Kit();pad(k,12,12);k.cb(9.5,2.3,6.5,6,1.3,7.6,CON,.12);k.cb(5.6,2.2,4.6,4.2,3.5,6.8,COL,.1);k.cb(9.7,.25,6.7,6,2.5,7.6,ROOF,.05);k.cb(5.8,.22,4.8,4.2,4.65,6.8,ROOF,.05);win(k,2.3,9.8,1.5,10.87,8,.65);win(k,2,6.4,3.7,9.12,6,.5);
  k.box(1.6,1.5,.1,6,.95,10.9,DK);k.cb(2.4,.15,1,6,1.85,11.2,T,.03);k.box(5,.05,1.1,4.2,4.78,7.9,P);rails(k,1.5,4.6,5.4,4.4,4.75);k.cb(1.1,.6,.9,3,5,5.8,MET,.05);k.cb(.9,.5,.9,8.4,2.85,5.6,MET,.05);k.cb(1.4,.6,.9,9.6,2.9,8.6,MET,.05);k.cyl(.26,.26,.1,9.6,3.24,8.6,DK,'y',12);
  for(let i=0;i<9;i++){const y=.5+i*1.05,s=.75-i*.06;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])k.box(.08,1.1,.08,10.3+a*s/2,y,2+b*s/2,STEEL);k.box(s,.06,.06,10.3,y+.5,2-s/2,STEEL);k.box(s,.06,.06,10.3,y+.5,2+s/2,STEEL);k.box(.06,.06,s,10.3-s/2,y+.5,2,STEEL);k.box(.06,.06,s,10.3+s/2,y+.5,2,STEEL)}k.cyl(.04,.03,1.6,10.3,10.6,2,'#c8372b','y',6);
  k.cyl(.8,.9,1.4,3.6,1,2.3,CON,'y',14);bags(k,8,3.4,5,1,0);bags(k,1,10.9,5,1,0);k.cyl(.06,.05,5.4,1.2,2.8,1.5,'#ddd','y',6);k.box(1.7,1,.05,2.1,4.9,1.5,P);
  d.cyl(.14,.14,.5,0,.1,0,DK,'y',8);d.add(new T3.SphereGeometry(1.5,18,8,0,6.283,0,.75).scale(1,.7,1),'#e4e2d8',-.35,1.15,0,0,0,1.15+Math.PI);d.cyl(.03,.03,.9,.55,.85,0,DK,'x',5);return{k,d,at:[3.6,1.75,2.3]}},
 power(T,P){const k=new Kit();pad(k,8,8);k.cb(6.4,1.9,3,4,1.1,5.8,CON,.1);k.cb(6.6,.2,3.2,4,2.12,5.8,ROOF,.05);win(k,1.8,6.2,1.3,7.33,5);for(const x of[2.1,5.7]){const pts=[];for(let i=0;i<=10;i++){const y=i/10;pts.push(new T3.Vector2(1.45-.62*Math.sin(y*2.35)*.95+(y>.8?(y-.8)*.3:0),y*4.6))}k.add(new T3.LatheGeometry(pts,24),COL,x,.15,2.3);k.cyl(.95,.95,.05,x,4.2,2.3,'#2b2b2a','y',20);k.cyl(1.08,1.02,.3,x,3.1,2.3,T,'y',24)}
  for(let i=0;i<3;i++){k.cb(1.1,.9,.9,1.9+i*1.7,2.6,5.7,MET,.06);for(let j=0;j<5;j++)k.box(.06,.75,.95,1.55+i*1.7+j*.18,2.6,5.7,DK)}k.box(1.6,.04,1,6.1,2.25,6.6,P);k.cyl(.16,.16,3.2,3.9,1.2,3.9,MET,'x',10);return{k}},
 refinery(T,P){const k=new Kit();pad(k,12,8);k.cb(5,3,4.2,3.2,1.6,4.6,MET,.1);for(let i=0;i<9;i++)k.box(.08,2.8,4.3,.9+i*.58,1.6,4.6,COD);k.cb(5.2,.2,4.4,3.2,3.2,4.6,ROOF,.05);k.box(2.6,.05,1.6,3.2,3.33,5,P);k.box(3,1.9,.1,3.2,1.1,6.72,DK);k.box(3.3,.2,.3,3.2,2.2,6.8,T);
  for(const[x,z,r,h]of[[7.6,2.3,1.35,3.4],[10.3,2.6,1.25,2.6],[9.9,5.8,1,2]]){k.cyl(r,r,h,x,h/2+.15,z,COL,'y',22);k.cyl(r,.2,.4,x,h+.35,z,COD,'y',22);k.cyl(r+.03,r+.03,.18,x,h*.72,z,T,'y',22);k.cyl(r+.03,r+.03,.06,x,h*.3,z,STEEL,'y',22)}
  k.cyl(.3,.24,6,6,3,6.4,COD,'y',12);k.cyl(.27,.27,.5,6,5.8,6.4,'#b2382c','y',12);for(const y of[1.2,1.6])k.cyl(.11,.11,5.4,8.4,y,4.2,MET,'x',8);k.cyl(.11,.11,3,8,2.4,3.8,MET,'z',8);k.side([5.4,3.1,8.4,.7,8.4,.95,5.4,3.4],.9,7,DK,.02);k.cb(2.4,.9,1.6,9.6,.6,7,'#6b5526',.05);for(let i=0;i<14;i++)k.add(new T3.DodecahedronGeometry(.26),i%2?'#e0a02c':'#8d6a35',8.7+(i*.37%1.8),1.1+(i*.13%.3),6.5+(i*.29%1));return{k}},
 barracks(T,P){const k=new Kit();pad(k,8,8);for(const z of[2.1,5.9]){const g=new T3.CylinderGeometry(1.55,1.55,6.8,24,1,false,0,Math.PI);k.add(g,z<4?'#6f7358':'#72765b',4,.15,z,0,0,Math.PI/2);for(let i=0;i<9;i++)k.add(new T3.CylinderGeometry(1.59,1.59,.1,24,1,true,0,Math.PI),'#575b45',.8+i*.8,.15,z,0,0,Math.PI/2);k.box(.08,1.3,.8,7.44,.8,z,DK);for(const q of[-.9,.9])k.box(.08,.4,.4,7.44,1,z+q,GLASS);k.box(1.6,.05,.9,4,1.74,z,P);k.cyl(.07,.07,.8,1.6,1.9,z+.5,DK,'y',8)}
  bags(k,7.6,3.3,4,0,1);k.cb(.9,.6,.6,.6,.45,4,'#5c5a3c',.04);k.cb(.7,.5,.6,1.5,.4,4,'#6b6844',.04);k.cyl(.04,.04,3.6,7.6,1.9,.5,'#ddd','y',6);k.box(1.1,.7,.04,7.05,3.3,.5,P);return{k}},
 factory(T,P){const k=new Kit();pad(k,12,12);k.cb(10.8,3.2,8.6,6,1.75,5,MET,.1);for(let i=0;i<19;i++){k.box(.08,3,8.7,.75+i*.58,1.75,5,'#7a7f7c')}for(let i=0;i<4;i++){k.side([.8+i*2.65,3.3,3.35+i*2.65,3.3,3.35+i*2.65,4.4],8.4,5,ROOF,.03);k.box(.05,.9,7.8,3.42+i*2.65,3.85,5,'#a8c4cc')}
  for(const x of[3.6,8.4]){k.box(3.6,2.5,.15,x,1.4,9.33,DK);for(let i=0;i<7;i++)k.box(3.5,.05,.05,x,.4+i*.35,9.42,STEEL);k.box(3.9,.25,.3,x,2.8,9.4,T)}k.box(10.8,.45,.1,6,3.1,9.38,P);for(let i=0;i<14;i++)k.box(.5,.02,.35,.9+i*.8,.2,10.2,i%2?'#d8b21e':DK);
  k.cyl(.34,.28,3,10.6,4.9,1.6,COD,'y',12);k.cyl(.34,.28,3,9.7,4.9,1.6,COD,'y',12);k.cb(1.2,.9,1.6,1.4,.6,10.9,'#5c5a3c',.05);for(let i=0;i<4;i++)k.cyl(.28,.28,.8,9+i*.6,.55,11,i%2?'#33506e':'#7a3a28','y',10);return{k}},
 turret(T,P){const k=new Kit(),d=new Kit();k.cb(3.7,.35,3.7,2,.1,2,'#8d8a80',.05);k.cyl(1.55,1.35,1,2,.6,2,CON,'y',8);for(let i=0;i<8;i++){const a=i/8*6.283;k.add(new T3.SphereGeometry(.34,7,5).scale(1.1,.55,.8),'#a08a5e',2+Math.cos(a)*1.62,.35,2+Math.sin(a)*1.62,0,-a+1.57,0)}
  d.cyl(.95,.95,.2,0,.05,0,DK,'y',18);d.plan([1.15,-.5,.7,-.85,-1,-.8,-1.15,-.5,-1.15,.5,-1,.8,.7,.85,1.15,.5],.75,.12,T,.16);for(const z of[-.26,.26]){d.cyl(.09,.075,2.6,2.2,.52,z,GUNM,'x',10);d.cyl(.12,.12,.35,3.35,.52,z,DK,'x',10)}d.box(1,.03,.8,-.35,.885,0,P);d.cyl(.2,.2,.35,.1,1.05,.42,DK,'y',10);return{k,d,at:[2,1.1,2]}},
 airbase(T,P){const k=new Kit();k.cb(11.9,.3,7.9,6,.02,4,'#55585a',.05);for(let i=0;i<7;i++)k.box(.9,.02,.16,1.2+i*1.3,.185,6.7,'#e6e6e0');k.add(new T3.RingGeometry(1.75,2,32),'#e6e6e0',2.7,.19,2.7,-1.57);for(const z of[-.6,.6])k.box(.28,.02,2,2.7+z,.19,2.7,'#e6e6e0');k.box(1,.02,.28,2.7,.19,2.7,'#e6e6e0');
  k.cb(3,1.9,3,10,1.1,2,CON,.08);k.cb(1.7,2.7,1.7,10,3.3,2,COL,.08);k.cb(2.7,.9,2.7,10,5,2,GLASS,.1);k.cb(2.9,.22,2.9,10,5.55,2,T,.05);k.box(1.6,.04,1.6,10,5.68,2,P);k.cyl(.03,.02,1.6,10.6,6.3,2.6,DK,'y',5);win(k,9,11,1.2,3.53,3);
  const j=jet('#7d8279','#5f645c',P).geo(.3);j.translate(6.4,.75,5.1);const a=j.attributes;for(let i=0;i<a.position.count;i++){k.p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));k.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));k.c.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));k.u.push(a.uv.getX(i),a.uv.getY(i))}return{k}}
};
// trees: a real leaf photo on crossed cards, lit as one round crown
function cards(list,ctr,col){const p=[],n=[],u=[],c=[];for(const q of list){const m=new T3.Matrix4().compose(new V3(...q.p),new T3.Quaternion().setFromEuler(new T3.Euler(...q.r,'YXZ')),new V3(q.s,q.s*(q.l||1),1)),v=[[-.5,0],[.5,0],[.5,1],[-.5,1]].map(([x,y])=>new V3(x,y,0).applyMatrix4(m));for(const i of[0,1,2,0,2,3]){const a=v[i];p.push(a.x,a.y,a.z);const d=new V3(a.x-ctr[0],(a.y-ctr[1])*.8+.35,a.z-ctr[2]).normalize();n.push(d.x,d.y,d.z);u.push(i===0||i===3?0:1,i<2?0:1);const o=q.o??1;c.push(o*col[0],o*col[1],o*col[2])}}
  return{p,n,u,c}}
function treeGeo(type,R){
  const L=[],trunk=new Kit();let ctr=[0,2.2,0],col=[1,1,1];
  if(type==='pine'){const H=4.6;trunk.cyl(.13,.03,H,0,H/2,0,'#4a3828','y',6);for(let l=0;l<9;l++){const y=.7+l*.44,r=1.35*(1-l/10),m=Math.max(4,8-(l>>1));for(let i=0;i<m;i++){const a=i/m*6.283+l*.7+R()*.3;L.push({p:[Math.cos(a)*.05,y,Math.sin(a)*.05],r:[-1.25-R()*.2,-a+1.57+Math.PI,0],s:r*1.15,l:1.15,o:.55+l*.055+R()*.1})}}L.push({p:[0,3.9,0],r:[0,0,0],s:.7,l:1.4},{p:[0,3.9,0],r:[0,1.57,0],s:.7,l:1.4});ctr=[0,1.6,0];
    for(const q of L){const a=q.r[1];q.r=[Math.PI/2-.18-R()*.12,a,0]}}
  else if(type==='palm'){trunk.cyl(.14,.09,3.6,0,1.8,0,'#7a6448','y',7);for(let i=0;i<13;i++){const a=i/13*6.283+R()*.2;L.push({p:[0,3.55,0],r:[1.15+R()*.75,a,0],s:.95,l:2.1,o:.75+R()*.3})}ctr=[0,2.9,0];col=[.95,1.05,.7]}
  else if(type==='bush'){for(let i=0;i<14;i++){const a=R()*6.283;L.push({p:[(R()-.5)*.5,0,(R()-.5)*.5],r:[.2+R()*1.1,a,(R()-.5)*.6],s:.9,l:.95,o:.6+R()*.4})}ctr=[0,.1,0]}
  else{trunk.cyl(.17,.09,2.1,0,1.05,0,'#54432f','y',7);for(let i=0;i<58;i++){const a=R()*6.283,ph=Math.acos(1-1.55*R()),r=.95+R()*.45,x=Math.sin(ph)*Math.cos(a)*r,y=Math.cos(ph)*r*.95,z=Math.sin(ph)*Math.sin(a)*r;L.push({p:[x*.75,2.35+y*.8,z*.75],r:[ph*.9+(R()-.5)*.7,1.57-a+(R()-.5)*.5,(R()-.5)*1.2],s:1.25,l:1.05,o:.5+.3*(y/r+.6)+R()*.25})}ctr=[0,2.1,0]}
  const f=cards(L,ctr,col),g=new T3.BufferGeometry(),np=trunk.p.length/3,all=(a,b)=>new T3.Float32BufferAttribute([...a,...b],a===trunk.u?2:3);
  g.setAttribute('position',all(trunk.p,f.p));g.setAttribute('normal',all(trunk.n,f.n));g.setAttribute('color',all(trunk.c,f.c));g.setAttribute('uv',all(trunk.u,f.u));g.addGroup(0,np,0);g.addGroup(np,f.p.length/3,1);return g}
function rockGeo(R){const g=new T3.IcosahedronGeometry(1,2),p=g.attributes.position,h={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();const s=h[k]??=.72+R()*.42;p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*.7,p.getZ(i)*s)}g.computeVertexNormals();return g}
