// Frontline Command: 3D view (terrain, light, units, effects, camera). MIT licence, see LICENSE.txt
const View=(()=>{
const FOV=32,TAN=Math.tan(FOV*Math.PI/360),rad=Math.PI/180;
let R,scene,cam,sun,hemi,pm,hud,HX,W=1,H=1,dp=1,lvl=2,times=[];
let tx=128,tz=88,D=70,el=60*rad;
const T={},V=()=>new THREE.Vector3(),v1=V(),v2=V(),v3=V(),m1=new THREE.Matrix4(),m2=new THREE.Matrix4(),m3=new THREE.Matrix4(),q1=new THREE.Quaternion(),col=new THREE.Color();
const BASE={ // look of each setting: ground photos and tints, light, vehicle paint for both armies, trees
 urban:{a:'grass',b:'dirt',an:'grass_n',ta:[.46,.5,.4],tb:[.68,.62,.55],tr:[.95,.85,.72],mix:.5,sun:'#ffe9cc',si:3.6,sky:['#7fa9d6','#d9d3c4'],hi:.75,az:[-.62,.95,.5],p:[['#8f8c6a','#74714f'],['#77736e','#524f4d']],trees:['oak','palm'],tt:[.8,.9,.7],map:[[116,122,84],[140,122,98],[62,110,130],[66,92,50],0,[168,160,150]]},
 rural:{a:'grass',b:'dirt',an:'grass_n',ta:[.4,.52,.33],tb:[.6,.58,.45],tr:[.8,.8,.75],mix:.42,sun:'#fff0d6',si:3.7,sky:['#86b4e4','#d8dfce'],hi:.8,az:[-.55,.95,.6],p:[['#6f7a4c','#525c39'],['#6d6254','#4d443b']],trees:['oak'],tt:[.85,.95,.7],map:[[104,134,66],[120,118,108],[62,110,130],[58,92,44],0,[170,90,70]]},
 forest:{a:'grass',b:'leaves',an:'grass_n',ta:[.33,.41,.28],tb:[.42,.36,.29],tr:[.72,.74,.72],mix:.62,sun:'#ffeccf',si:3.5,sky:['#86a9c8','#aab59a'],hi:.75,az:[-.6,.9,.55],p:[['#66704a','#4a5336'],['#625a4f','#443d37']],trees:['pine','pine','oak'],tt:[.72,.85,.68],map:[[84,104,60],[112,110,104],[56,98,116],[40,68,40],0,[120,110,96]]},
 arctic:{a:'snow',b:'sand',an:'sand_n',ta:[1,1,1],tb:[.95,1,1.08],tr:[.72,.78,.86],mix:.2,sun:'#ffe6cf',si:3,sky:['#9dbfe0','#dfe7ef'],hi:.85,az:[-.8,.62,.5],p:[['#d9dcdc','#aeb5b6'],['#8b8a88','#615e5c']],trees:['pine'],tt:[1.25,1.4,1.45],snow:1,map:[[226,233,240],[128,136,146],[52,92,118],[110,130,126],0,[150,140,130]]},
 desert:{a:'sand',b:'dirt',an:'sand_n',ta:[2.05,1.5,.98],tb:[1.7,1.25,.85],tr:[1.5,1.02,.72],mix:.3,sun:'#fff0cf',si:4,sky:['#7fb0e0','#e8cfa6'],hi:.75,az:[-.5,.95,.62],p:[['#c2a878','#9c8358'],['#7f6a58','#5b4a3e']],trees:['bush'],tt:[.95,.85,.55],map:[[204,166,112],[150,104,72],[62,130,140],[128,124,74],0,[190,160,120]]},
 tropical:{a:'grass',b:'leaves',an:'grass_n',ta:[.33,.52,.27],tb:[.42,.42,.27],tr:[.7,.68,.6],mix:.45,sun:'#fff3da',si:3.9,sky:['#69b0ea','#d4e4d0'],hi:.8,az:[-.45,1,.5],p:[['#5f7345','#455633'],['#6b6048','#4a4131']],trees:['palm','oak','palm'],tt:[.7,1,.6],map:[[86,132,58],[112,108,92],[36,112,140],[44,94,44],0,[190,150,100]]}
};
let S=BASE.urban,setKey='',ground,gMat,gU,water,world,trees=[],dirty=false,overKey='';
const mapColors=[];
/* textures */
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function ctex(c,srgb=true,rep=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
// noise that repeats every n cells
const tn=(x,y,n,s)=>{const h=(a,b)=>{a=(a%n+n)%n;b=(b%n+n)%n;let k=Math.imul(a,374761393)+Math.imul(b,668265263)+s*1274126177|0;k=Math.imul(k^k>>>13,1274126177);return((k^k>>>16)>>>0)/4294967296},i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
function pix(w,h,f){const c=cvs(w,h),x=c.getContext('2d'),im=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=f(i,j),k=(j*w+i)*4;im.data[k]=p[0];im.data[k+1]=p[1];im.data[k+2]=p[2];im.data[k+3]=p[3]??255}x.putImageData(im,0,0);return c}
function makeTex(){
  T.snow=ctex(pix(512,512,(i,j)=>{const n=tn(i/64,j/64,8,1)*.5+tn(i/16,j/16,32,2)*.3+tn(i/2,j/2,256,3)*.2,v=222+n*30;return[v-7,v-2,v+3]}));
  T.camo=ctex(pix(512,512,(i,j)=>{const a=tn(i/85.3,j/64,6,4)*.65+tn(i/32,j/32,16,5)*.35,b=tn(i/73.1,j/64,7,8)*.65+tn(i/28.4,j/32,18,9)*.35,g=tn(i/2,j/2,256,6),d=tn(i/40,j/40,13,7);let v=a>.56?.62:b>.58?.8:1;v*=.86+g*.16+d*.1;return[v*250,v*(a>.56?244:250),v*(b>.58?226:246)].map(k=>Math.min(255,k))}));
  T.conc=ctex(pix(256,256,(i,j)=>{const v=205+tn(i/32,j/32,8,10)*30+tn(i/3,j/3,85,11)*20-(i%128<1||j%128<1?40:0);return[v,v,v-3]}));
  // building fronts: windows on a wall, tinted per building
  const f=cvs(512,512),x=f.getContext('2d');x.fillStyle='#d8d4cc';x.fillRect(0,0,512,512);for(let i=0;i<5000;i++){x.fillStyle=i%2?'#00000009':'#ffffff10';x.fillRect(Math.random()*512,Math.random()*512,5,3)}
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const X=c*64+11,Y=r*64+12,lit=(r*7+c*5)%11===0;x.fillStyle='#8f8b84';x.fillRect(X-3,Y-3,48,44);const g=x.createLinearGradient(X,Y,X+42,Y+38);g.addColorStop(0,lit?'#d8c28a':'#52687a');g.addColorStop(.5,lit?'#a98f57':'#27343e');g.addColorStop(1,'#18222a');x.fillStyle=g;x.fillRect(X,Y,42,38);x.fillStyle='#b9b4aa';x.fillRect(X+20,Y,2,38);x.fillStyle='#00000030';x.fillRect(X-3,Y+41,48,3);x.fillStyle='#ffffff22';x.fillRect(X-4,Y+38,50,3)}
  T.face=ctex(f);
  T.puff=ctex(pix(128,128,(i,j)=>{const x=(i-64)/64,y=(j-64)/64,r=Math.hypot(x,y),n=tn(i/16,j/16,8,20)*.6+tn(i/7,j/7,18,21)*.4,a=Math.max(0,1-r)*Math.max(0,Math.min(1,(1.15-r)*(.4+n)))*1.6;const v=150+n*105;return[v,v,v,Math.min(255,a*255)]}),false,false);
  T.scorch=ctex(pix(128,128,(i,j)=>{const x=(i-64)/64,y=(j-64)/64,r=Math.hypot(x,y)+(tn(i/10,j/10,12,22)-.5)*.4;return[16,13,10,Math.max(0,Math.min(1,(1-r)*1.5))*215]}),true,false);
}
/* terrain */
function buildGround(){
  if(!ground){const g=new THREE.BufferGeometry(),ix=new Uint32Array(256*176*6);let k=0;for(let j=0;j<176;j++)for(let i=0;i<256;i++){const a=j*257+i;ix.set([a,a+257,a+1,a+1,a+257,a+258],k);k+=6}
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(257*177*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(257*177*3),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(257*177*2),2));g.setIndex(new THREE.BufferAttribute(ix,1));
    gU={tA:{value:null},tB:{value:null},tR:{value:T.rock},nA:{value:null},nR:{value:T.rock_n},uS:{value:null},uM:{value:null},uO:{value:null},cA:{value:V()},cB:{value:V()},cR:{value:V()},uSnow:{value:0}};
    gMat=new THREE.MeshStandardMaterial({roughness:.96,metalness:0});
    gMat.onBeforeCompile=s=>{Object.assign(s.uniforms,gU);
      s.vertexShader='varying vec3 vW;varying vec3 vN2;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vN2=normal;');
      s.fragmentShader=`varying vec3 vW;varying vec3 vN2;uniform sampler2D tA,tB,tR,nA,nR,uS,uM,uO;uniform vec3 cA,cB,cR;uniform float uSnow;
vec3 two(sampler2D t,vec2 p,float s){vec3 a=texture2D(t,p*s).rgb,b=texture2D(t,vec2(p.y,-p.x)*s*.31+.37).rgb;return mix(a,b,.45);}
vec4 gS;float gR;
`+s.fragmentShader.replace('#include <map_fragment>',`
vec2 P=vW.xz,Q=P/vec2(256.,176.);gS=texture2D(uS,Q);vec3 mac=texture2D(uM,Q).rgb;
gR=clamp(max(smoothstep(.935,.82,vN2.y+(mac.g-.5)*.16),gS.g),0.,1.);
vec3 A=two(tA,P,.115)*cA,Bc=two(tB,P,.13)*cB;
float wx=abs(vN2.x),wz=abs(vN2.z);vec3 rk=mix(two(tR,P,.09),(two(tR,vW.zy,.09)*wx+two(tR,vW.xy,.09)*wz)/(wx+wz+.001),clamp((1.-vN2.y)*2.2,0.,1.))*cR;
vec3 c=mix(A,Bc,smoothstep(.3,.7,gS.r));c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.03,1.,.93),uSnow>.5?0.:.28);c=mix(c,rk,gR);
c*=mix(vec3(1.),mac*2.,.85);
vec3 flatc=pow(mac,vec3(2.2))*(.72+.5*texture2D(tR,P*.21).g/.32*.5);c=mix(c,flatc,gS.b);
vec4 ov=texture2D(uO,Q);c=mix(c,ov.rgb,ov.a);
diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>',`
vec3 na=texture2D(nA,vW.xz*.115).xyz*2.-1.,nr=texture2D(nR,vW.xz*.09).xyz*2.-1.;vec2 dn=mix(na.xy*.75,nr.xy*1.3,gR)*(1.-gS.b*.8);
normal=normalize(normal+(viewMatrix*vec4(dn.x,0.,-dn.y,0.)).xyz);`)};
    ground=new THREE.Mesh(g,gMat);ground.receiveShadow=true;ground.castShadow=true;scene.add(ground);
    gU.uO.value=new THREE.DataTexture(new Uint8Array(N*4),MW,MH);gU.uO.value.magFilter=THREE.NearestFilter;gU.uO.value.colorSpace=THREE.SRGBColorSpace;
    // cut-away edge around the battlefield
    const sk=new THREE.BufferGeometry();sk.setAttribute('position',new THREE.BufferAttribute(new Float32Array((257+177)*2*2*3),3));const si=[];let o=0;for(const n of[257,257,177,177]){for(let i=0;i<n-1;i++){const a=o+i*2;si.push(a,a+1,a+2,a+2,a+1,a+3)}o+=n*2}sk.setIndex(si);ground.sk=new THREE.Mesh(sk,new THREE.MeshStandardMaterial({color:'#4a4034',roughness:1,side:THREE.DoubleSide,flatShading:true}));scene.add(ground.sk)}
  lift();paintGround();
}
function lift(){const p=ground.geometry.attributes.position.array,n=ground.geometry.attributes.normal.array;
  for(let j=0;j<177;j++)for(let i=0;i<257;i++){const k=j*257+i,a=k*3;p[a]=i;p[a+1]=HG[k];p[a+2]=j;const dx=HG[j*257+Math.max(0,i-1)]-HG[j*257+Math.min(256,i+1)],dz=HG[Math.max(0,j-1)*257+i]-HG[Math.min(176,j+1)*257+i],l=Math.hypot(dx,2,dz);n[a]=dx/l;n[a+1]=2/l;n[a+2]=dz/l}
  ground.geometry.attributes.position.needsUpdate=ground.geometry.attributes.normal.needsUpdate=true;ground.geometry.computeBoundingSphere();
  const q=ground.sk.geometry.attributes.position.array;let o=0;const put=(i,j)=>{q.set([i,HG[j*257+i],j,i,-9,j],o);o+=6};for(let i=0;i<257;i++)put(i,0);for(let i=0;i<257;i++)put(i,176);for(let j=0;j<177;j++)put(0,j);for(let j=0;j<177;j++)put(256,j);ground.sk.geometry.attributes.position.needsUpdate=true;ground.sk.geometry.computeVertexNormals();dirty=false}
function paintGround(){
  const mc=cvs(2048,1408),x=mc.getContext('2d'),sc=cvs(1024,704),y=sc.getContext('2d'),r=rng(9);
  x.drawImage(pix(512,352,(i,j)=>{const n=noise2(i/60,j/60,3)*.5+noise2(i/18,j/18,4)*.3+noise2(i/5,j/5,6)*.2,v=128+(n-.5)*(g.set==='arctic'?46:112);return[v+3,v,v-5]}),0,0,2048,1408);
  const mix=S.mix;y.drawImage(pix(512,352,(i,j)=>{const X=i/8,Y=j/8;let n=noise2(X/5,Y/5,11)*.6+noise2(X/1.4,Y/1.4,12)*.4;const t=ter[Math.min(MH-1,Y|0)*MW+Math.min(MW-1,X|0)];if(t===3&&g.set!=='arctic'&&g.set!=='desert')n+=.2;if(SEA!==null&&HG[(j>>1)*257+(i>>1)]<.45)n=0;return[Math.max(0,Math.min(255,(n-1+mix+.12)*620)),0,0]}),0,0,1024,704);
  // fields, streets and yards: paint colour on one map and "use the paint" on the other
  const both=(c,f,a=1)=>{x.globalAlpha=a;x.fillStyle=x.strokeStyle=c;f(x,2048/MW);x.globalAlpha=1;y.globalAlpha=a;y.fillStyle=y.strokeStyle='#0000ff';f(y,1024/MW);y.globalAlpha=1};
  for(const[a,b,w,h,k]of plots){const c=['#76793f','#a08c52','#6f5b42','#5a6a3a'][k],c2=['#66722f','#957f3d','#574429','#46602a'][k];both(c,(q,s)=>{q.beginPath();q.roundRect((a+.1)*s,(b+.1)*s,(w-.2)*s,(h-.2)*s,s*.25);q.fill()},.74);x.fillStyle=c2;x.globalAlpha=.55;const s=32;for(let i=0;i<h*4;i++)x.fillRect((a+.15)*s,(b+.14)*s+i*s/4,(w-.3)*s,3);x.globalAlpha=1}
  const is=(a,b)=>inM(a,b)&&roads[b*MW+a],line=(q,s,wd)=>{q.lineWidth=wd*s;q.lineCap='round';q.beginPath();for(let b=0;b<MH;b++)for(let a=0;a<MW;a++)if(is(a,b)){const c=[(a+.5)*s,(b+.5)*s];q.moveTo(...c);q.lineTo(c[0]+.01,c[1]);if(is(a+1,b)){q.moveTo(...c);q.lineTo(c[0]+s,c[1])}if(is(a,b+1)){q.moveTo(...c);q.lineTo(c[0],c[1]+s)}if(roads[b*MW+a]===2)for(const e of[-1,1])if(is(a+e,b+1)&&!is(a+e,b)&&!is(a,b+1)){q.moveTo(...c);q.lineTo(c[0]+e*s,c[1]+s)}}q.stroke()};
  if(g.set==='urban'){for(const[a,b]of lots)both('#8b877f',(q,s)=>q.fillRect((a-.04)*s,(b-.04)*s,1.08*s,1.08*s),.9);both('#a19d94',(q,s)=>line(q,s,.95));both('#6f6e6b',(q,s)=>line(q,s,.7));x.setLineDash([14,14]);x.strokeStyle='#d8d2b8';line(x,32,.045);x.setLineDash([])}
  else if(plots.length)both('#8d7a58',(q,s)=>line(q,s,.5),.9);
  for(const[hx,hy]of HOME)both(g.set==='arctic'?'#b9bcbc':g.set==='desert'?'#b3905f':'#857a60',(q,s)=>{for(let i=0;i<46;i++){const a=r()*6.28,d=Math.sqrt(r())*4.6;q.beginPath();q.arc((hx+1.5+Math.cos(a)*d)*s,(hy+1.5+Math.sin(a)*d)*s,s*(.4+r()*.7),0,7);q.fill()}},.1);
  for(const u of['uM','uS']){gU[u].value?.dispose()}const f=c=>{const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t};gU.uM.value=f(mc);gU.uS.value=f(sc);gU.uO.value.flipY=false;
  gU.tA.value=T[S.a];gU.tB.value=T[S.b];gU.nA.value=T[S.an];gU.cA.value.set(...S.ta);gU.cB.value.set(...S.tb);gU.cR.value.set(...S.tr);
}
/* scenery */
const mats={};
function scenery(){
  if(world){scene.remove(world);world.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.geometry&&!o.keep)o.geometry.dispose()})}world=new THREE.Group();scene.add(world);const r=rng(21),types=[...new Set(S.trees)],lists={};for(const t of[...types,'bush'])lists[t]=[];
  const many=innerWidth<620?.6:1;
  for(let b=0;b<MH;b++)for(let a=0;a<MW;a++){const k=ter[b*MW+a];
    if(k===3){const n=g.set==='forest'||g.set==='tropical'?3:g.set==='desert'?2:2;for(let i=0;i<n;i++){if(r()>many)continue;const t=S.trees[r()*S.trees.length|0];lists[t].push([a*4+.4+r()*3.2,b*4+.4+r()*3.2,(t==='palm'?.75:t==='bush'?1.1:t==='pine'?.72:.78)*(.7+r()*.6)])}if(r()<.5&&g.set!=='arctic')lists.bush.push([a*4+r()*4,b*4+r()*4,.5+r()*.6])}
    else if(!k&&r()<(g.set==='arctic'?0:.05)&&!roads[b*MW+a]&&HOME.every(h=>Math.hypot(h[0]-a,h[1]-b)>8))lists.bush.push([a*4+r()*4,b*4+r()*4,.35+r()*.45])}
  for(const t in lists){const l=lists[t];if(!l.length)continue;const leaf=t==='pine'?'pine':t==='palm'?'ash':t==='bush'?'ash':'oak',mk=leaf+(S.snow?'s':'');
    mats.bark??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});mats[mk]??=new THREE.MeshStandardMaterial({map:T[leaf],alphaTest:.3,alphaToCoverage:true,side:THREE.DoubleSide,vertexColors:true,roughness:.85});
    const im=new THREE.InstancedMesh(mats['g'+t]??=treeGeo(t,rng(5)),[mats.bark,mats[mk]],l.length);im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;
    l.forEach(([x,z,s],i)=>{m1.compose(v1.set(x,hAt(x*8,z*8)-.08,z),q1.setFromEuler(new THREE.Euler((r()-.5)*.1,r()*6.28,(r()-.5)*.1)),v2.set(s,s*(.85+r()*.35),s));im.setMatrixAt(i,m1);const b=1.5+r()*.8;im.setColorAt(i,col.setRGB(S.tt[0]*b*(.9+r()*.25),S.tt[1]*b,S.tt[2]*b))});world.add(im)}
  // boulders
  const rl=[];for(let i=0;i<520;i++){const a=r()*MW,b=r()*MH,k=ter[(b|0)*MW+(a|0)];if(k===1||(k===0&&r()<.13&&HOME.every(h=>Math.hypot(h[0]-a,h[1]-b)>8)))rl.push([a*4,b*4,k===1?.3+r()*.9:.12+r()*.22])}
  if(rl.length){mats.rock=new THREE.MeshStandardMaterial({map:T.rock,normalMap:T.rock_n,roughness:.95,color:new THREE.Color(...S.tr)});const im=new THREE.InstancedMesh(mats.grock??=rockGeo(rng(3)),mats.rock,rl.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;rl.forEach(([x,z,s],i)=>im.setMatrixAt(i,m1.compose(v1.set(x,hAt(x*8,z*8)+s*.12,z),q1.setFromEuler(new THREE.Euler(r()*.6,r()*6,r()*.6)),v2.set(s*1.2,s,s))));world.add(im)}
  // houses and city blocks
  if(lots.length){const k=new Kit(),f={p:[],n:[],u:[],c:[]},wall=['#b9a58c','#a3907c','#c9c2b4','#9a9d9f','#8d6a55','#b5b0a2','#7f868c'],roof=['#6d6a66','#7c766e','#5a5b5c','#8a7f70'];
    for(const[a,b,h,q]of lots){const X=a*4+2,Z=b*4+2,y=Math.min(...[[-1.7,-1.7],[1.7,-1.7],[1.7,1.7],[-1.7,1.7]].map(([i,j])=>hAt((X+i)*8,(Z+j)*8)))-.05,w=wall[q*7|0];
      if(g.set==='urban'&&h>2.3){const boxf=(cx,cz,sw,sd,y0,y1)=>{const cc=col.set(w),v=[[-1,1,1,1,0,1],[1,-1,-1,-1,0,-1],[1,1,1,-1,1,0],[-1,-1,-1,1,-1,0]];for(const[ax,az,bx,bz,nx,nz]of v){const p0=[cx+ax*sw/2,cz+az*sd/2],p1=[cx+bx*sw/2,cz+bz*sd/2],L=(nx?sd:sw)/4,Ht=(y1-y0)/4.2,o=(q*8|0)/8;for(const[e,t]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const s=e?p1:p0;f.p.push(s[0],t?y1:y0,s[1]);f.n.push(nx,0,nz);f.u.push(o+e*Math.round(L*8)/8,t*Math.round(Ht*8)/8);f.c.push(cc.r,cc.g,cc.b)}}k.box(sw,.1,sd,cx,y1,cz,roof[q*4|0]);for(const s of[-1,1]){k.box(sw+.08,.32,.12,cx,y1+.12,cz+s*sd/2,w);k.box(.12,.32,sd+.08,cx+s*sw/2,y1+.12,cz,w)}};
        const s=3.3+q*.4;if(h>5&&q>.35){boxf(X,Z,s,s,y,y+h*.55);boxf(X+.3*(q-.5),Z,s*.68,s*.68,y+h*.55,y+h);k.cb(.7,.4,.7,X,y+h+.25,Z,'#9a9c9b',.05)}else{boxf(X,Z,s,s*.96,y,y+h);k.cb(.75,.42,.6,X-.8,y+h+.27,Z-.6+q,'#a5a7a5',.05);k.cb(.6,.36,.6,X+.7,y+h+.24,Z+.5-q*.6,'#8c8f8e',.05);if(q>.6){k.cyl(.32,.32,.6,X+.6,y+h+.55,Z-.9,'#7a5a3c','y',10);k.cyl(.36,.02,.22,X+.6,y+h+.95,Z-.9,'#5a4632','y',10)}}}
      else{const barn=g.set==='rural'&&q<.5,L=barn?3.4:2.7,Wd=barn?2.2:2,e=barn?1.5:1.15,z=new Kit(),wc=barn?'#8a3328':g.set==='tropical'?['#c9b48c','#9fb8ae','#c98f6b'][q*3|0]:['#d5cfc0','#b9b3a4','#c8b69a','#a8b0b2'][q*4|0],rc=g.set==='tropical'?['#8f9a9c','#9a5a3f'][q*2|0]:S.snow?'#e6ebef':['#5a4a42','#6a6560','#7a4838'][q*3|0];
        z.box(L,e,Wd,0,e/2,0,wc);z.side([-Wd/2,e,Wd/2,e,0,e+.75],L,0,wc,0);const n0=z.p.length;/* gable runs along Z, turn it to X */for(let i=(L&&12*9);i<n0;i+=3){const t=z.p[i];z.p[i]=z.p[i+2];z.p[i+2]=t;const u=z.n[i];z.n[i]=z.n[i+2];z.n[i+2]=u}
        for(const s of[-1,1]){z.box(L+.35,.07,Wd*.68,0,e+.38,s*Wd*.29,rc,s*.62);for(let i=0;i<3;i++)z.box(.34,.36,.04,-L/2+.5+i*(L-1)/2,e*.55,s*(Wd/2+.01),'#22303a')}z.box(.45,.8,.05,.25,.4,Wd/2+.02,'#4a3526');if(!barn)z.box(.3,.7,.3,L*.28,e+.75,-.3,'#7a4a3a');
        const gg=z.geo(),A=gg.attributes,an=(q*4|0)*Math.PI/2+q*.3;gg.rotateY(an);gg.translate(X,y,Z);for(let i=0;i<A.position.count;i++){k.p.push(A.position.getX(i),A.position.getY(i),A.position.getZ(i));k.n.push(A.normal.getX(i),A.normal.getY(i),A.normal.getZ(i));k.c.push(A.color.getX(i),A.color.getY(i),A.color.getZ(i));k.u.push(A.uv.getX(i),A.uv.getY(i))}}}
    mats.bld??=new THREE.MeshStandardMaterial({vertexColors:true,map:T.conc,roughness:.88,side:THREE.DoubleSide});const me=new THREE.Mesh(k.geo(),mats.bld);me.castShadow=me.receiveShadow=true;world.add(me);
    if(f.p.length){const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(f.p,3));ge.setAttribute('normal',new THREE.Float32BufferAttribute(f.n,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(f.u,2));ge.setAttribute('color',new THREE.Float32BufferAttribute(f.c,3));mats.face??=new THREE.MeshStandardMaterial({vertexColors:true,map:T.face,roughness:.6,metalness:.05,side:THREE.DoubleSide});const mf=new THREE.Mesh(ge,mats.face);mf.castShadow=mf.receiveShadow=true;world.add(mf)}}
  if(SEA!==null){const n=T.sand_n.clone();n.repeat.set(26,18);n.needsUpdate=true;water=new THREE.Mesh(new THREE.PlaneGeometry(256,176).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#0c3f52',roughness:.16,metalness:.1,transparent:true,opacity:.9,normalMap:n,normalScale:new THREE.Vector2(.35,.35)}));water.position.set(128,-.12,88);water.receiveShadow=true;world.add(water)}else water=null;
}
/* armies */
let parts={},paintKey='',bgeo={},ore,bolts,decals,rings,dN=0;const CAP=130;
function armies(){
  const key=S.p.flat().join();if(key===paintKey)return;paintKey=key;
  for(const k in parts)for(const m of parts[k].flat()){if(m&&m.isMesh){scene.remove(m);m.geometry.dispose();m.dispose()}}parts={};bgeo={};icons={};
  mats.army??=new THREE.MeshStandardMaterial({vertexColors:true,map:T.camo,roughness:.72,metalness:.12});mats.plain??=new THREE.MeshStandardMaterial({vertexColors:true,map:T.conc,roughness:.6,metalness:.2});let cur=mats.army;
  const inst=ge=>{const m=new THREE.InstancedMesh(ge,cur,CAP);m.count=0;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.setColorAt(0,col.set('#fff'));m.instanceColor.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m};
  for(const k in U){cur=k==='harv'||U[k].jet?mats.plain:mats.army;parts[k]=[0,1].map(s=>{const[Bc,Dc]=S.p[s];if(U[k].cat==='i'){const q=soldier(k,Bc,Dc,PANEL[s]);return[inst(q.h.geo()),inst(q.l.geo())]}const q=VEH[k](Bc,Dc,PANEL[s]);return[inst(q.h.geo()),q.t.p.length?inst(q.t.geo()):null,q.o?inst(q.o.geo()):null,q.r?inst(q.r.geo()):null]})}
  for(const k in B)bgeo[k]=[0,1].map(s=>{const q=BLD[k](S.p[s][0],PANEL[s]);return{k:q.k.geo(),d:q.d&&q.d.geo(),at:q.at}});
  cur=mats.plain;parts.jet=[0,1].map(s=>[inst(jet('#8b9088','#6d726b',PANEL[s]).geo(.62))]);
  for(const m of bm.values())scene.remove(m);bm.clear();
}
const bm=new Map(),wrecks=[],falls=[];
function fixed(){
  mats.ore=new THREE.MeshStandardMaterial({color:'#e8a63c',map:T.rock,normalMap:T.rock_n,roughness:.42,metalness:.45});ore=new THREE.InstancedMesh(rockGeo(rng(8)).scale(.55,.6,.55),mats.ore,1900);ore.castShadow=true;ore.receiveShadow=true;ore.frustumCulled=false;ore.count=0;scene.add(ore);
  bolts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.09,.09),new THREE.MeshBasicMaterial({color:'#ffe2a0',toneMapped:false}),200);bolts.count=0;bolts.frustumCulled=false;scene.add(bolts);
  const pg=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);decals=new THREE.InstancedMesh(pg,new THREE.MeshBasicMaterial({map:T.scorch,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),160);decals.count=0;decals.frustumCulled=false;decals.renderOrder=1;scene.add(decals);
  rings=[0,1].map(s=>{const m=new THREE.InstancedMesh(new THREE.RingGeometry(.9,1,30).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:PANEL[s],transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,toneMapped:false}),CAP*3);m.count=0;m.frustumCulled=false;m.renderOrder=2;scene.add(m);return m});
  smoke=new Sys(900,false);fire=new Sys(700,true);
  flash=new THREE.PointLight('#ffb35c',0,46,1.6);scene.add(flash);
}
/* particles */
class Sys{constructor(n,add){this.n=n;this.k=add?.27:1;this.l=[];const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);const A=(k,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a};this.p=A('iP',4);this.c=A('iC',4);this.r=A('iR',1);g.instanceCount=0;this.g=g;
    const m=new THREE.ShaderMaterial({uniforms:{t:{value:T.puff}},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,vertexShader:'attribute vec4 iP,iC;attribute float iR;varying vec2 u;varying vec4 c;void main(){u=position.xy+.5;c=iC;float s=sin(iR),k=cos(iR);vec2 q=mat2(k,s,-s,k)*position.xy*iP.w;vec4 p=modelViewMatrix*vec4(iP.xyz,1.);p.xy+=q;p.z+=iP.w*.35;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D t;varying vec2 u;varying vec4 c;void main(){vec4 a=texture2D(t,u);gl_FragColor=vec4(a.rgb*c.rgb,a.a*c.a);\n#include <colorspace_fragment>\n}'});
    const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=add?6:5;scene.add(me)}
  add(x,y,z,o){if(this.l.length<this.n)this.l.push({x,y,z,vx:0,vy:0,vz:0,s0:1,s1:2,l:1,c:[1,1,1],a:1,q:Math.random()*6.28,vq:(Math.random()-.5)*1.2,gr:0,...o,L:o.l||1})}
  step(dt){let i=0;const P=this.p.array,C=this.c.array,Q=this.r.array;this.l=this.l.filter(p=>(p.l-=dt)>0);for(const p of this.l){p.vy-=p.gr*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=1-dt*1.2;p.vz*=1-dt*1.2;p.q+=p.vq*dt;const t=1-p.l/p.L;P[i*4]=p.x;P[i*4+1]=p.y;P[i*4+2]=p.z;P[i*4+3]=p.s0+(p.s1-p.s0)*Math.sqrt(t);C[i*4]=p.c[0]*this.k;C[i*4+1]=p.c[1]*this.k;C[i*4+2]=p.c[2]*this.k;C[i*4+3]=p.a*Math.min(1,t*12)*(1-t);Q[i]=p.q;i++}this.g.instanceCount=i;this.p.needsUpdate=this.c.needsUpdate=this.r.needsUpdate=true}}
let smoke,fire,flash,tr=[];const rn=(a=1)=>(Math.random()-.5)*a,few=n=>calm?Math.min(2,n):n;
const G=(x,y)=>hAt(x,y);
function boom(x,y,z,up=0){if(!onScreen(x,y))return;const X=x/8,Z=y/8,h=G(x,y)+up,k=z/16;flash.position.set(X,h+2.5,Z);flash.intensity=60*k;
  for(let i=0;i<few(4+k*5);i++)fire.add(X+rn(k),h+.5+Math.random()*k*.8,Z+rn(k),{vx:rn(5*k),vy:1+Math.random()*4,vz:rn(5*k),s0:.9*k,s1:2.7*k,l:.28+Math.random()*.3,c:[2.2,.95+Math.random()*.4,.28],a:1});
  for(let i=0;i<few(3+k*5);i++)smoke.add(X+rn(k),h+.7,Z+rn(k),{vx:rn(3*k),vy:1.4+Math.random()*2.4,vz:rn(3*k),s0:.9*k,s1:3.6*k,l:.9+Math.random()*1.1,c:[.16,.14,.12],a:.8});
  for(let i=0;i<few(5+k*3);i++)fire.add(X,h+.4,Z,{vx:rn(14*k),vy:4+Math.random()*7,vz:rn(14*k),s0:.26,s1:.08,l:.4+Math.random()*.5,c:[2.4,1.3,.4],a:1.4,gr:16});
  for(let i=0;i<few(4);i++)smoke.add(X,h+.2,Z,{vx:rn(8*k),vy:.4,vz:rn(8*k),s0:.5*k,s1:2.4*k,l:.7,c:dustC(),a:.5})}
const dustC=()=>g.set==='arctic'?[.92,.95,1]:g.set==='desert'?[.72,.55,.36]:[.45,.38,.28];
function dust(x,y,k=1){if(!onScreen(x,y))return;smoke.add(x/8,G(x,y)+.25,y/8,{vx:rn(1),vy:.5,vz:rn(1),s0:.5*k,s1:1.9*k,l:.9,c:dustC(),a:.3})}
function muzzle(a,k,x,y){if(!onScreen(x,y))return;const h=G(x,y)+(B[a.k]?1.7:U[a.k].cat==='i'?.95:a.k==='buggy'?1.35:a.k==='himars'?2:1.2)*grow()+alt(a),big=k==='gun'?.55:k==='rocket'?.9:1.7;fire.add(x/8,h,y/8,{s0:big*.6,s1:big*1.1,l:.09,c:[2.6,1.7,.7],a:1.6});if(k!=='gun'){flash.position.set(x/8,h+1,y/8);flash.intensity=26;for(let i=0;i<few(4);i++)smoke.add(x/8,h,y/8,{vx:Math.cos(a.td)*(2+i)+rn(1),vy:.5,vz:Math.sin(a.td)*(2+i)+rn(1),s0:.4,s1:1.8,l:.7,c:[.7,.68,.64],a:.4});if(k!=='rocket')dust(x,y,1.5)}}
function tracer(a,x0,y0,e,x1,y1){const up=G(x0,y0)+(B[a.k]?1.7:U[a.k].cat==='i'?.95:1.35)+alt(a);if(tr.length<120)tr.push([x0/8,up,y0/8,x1/8,G(x1,y1)+.6+alt(e),y1/8,.075])}
const spark=(x,y)=>{if(onScreen(x,y))for(let i=0;i<few(2);i++)fire.add(x/8,G(x,y)+1,y/8,{vx:rn(6),vy:2+Math.random()*3,vz:rn(6),s0:.16,s1:.05,l:.25,c:[2.4,1.6,.7],a:1.3,gr:12})};
const heal=(x,y)=>{for(let i=0;i<3;i++)fire.add(x/8+rn(.8),G(x,y)+.6,y/8+rn(.8),{vy:1.4,s0:.3,s1:.12,l:.7,c:[.3,1.5,.6],a:.9})};
const puff=(x,y,c,n)=>{if(onScreen(x,y))for(let i=0;i<few(n);i++)dust(x+rn(40),y+rn(40),1.6)};
function scorch(x,y,r){const s=r/8*3.1,i=dN++%160;if(x<0||y<0||x>PW||y>PH||SEA!==null&&G(x,y)<.1)return;const h=G(x,y),nx=G(x-14,y)-G(x+14,y),nz=G(x,y-14)-G(x,y+14);m1.compose(v1.set(x/8,h+.07,y/8),q1.setFromUnitVectors(v3.set(0,1,0),v2.set(nx,3.5,nz).normalize()),v2.set(s,1,s));decals.setMatrixAt(i,m1);decals.count=Math.min(160,dN);decals.instanceMatrix.needsUpdate=true}
const wreck=u=>{if(!g.demo||wrecks.length<20)wrecks.push({k:u.k,s:u.s,x:u.x,y:u.y,dir:u.dir,td:u.td+rn(1.6),l:22})},fall=u=>falls.push({k:u.k,s:u.s,x:u.x,y:u.y,dir:u.dir,l:4});
function clearFx(){wrecks.length=falls.length=tr.length=0;smoke.l=[];fire.l=[]}
/* camera */
const sin=()=>Math.sin(el),pxu=()=>H/(2*TAN*D);
let fol=0;
// chase camera for fighting as one unit
function follow(x,y,d,dt){const k=fol?Math.min(1,dt*7):Math.min(1,dt*7+.02);fol=1;tx+=(x/8-tx)*k;tz+=(y/8-1-tz)*k;D+=(d-D)*Math.min(1,dt*4)}
function free(){fol=0}
function tilt(){if(fol){el+=(46*rad-el)*.12;return}const k=Math.max(0,Math.min(1,(D-45)/170));el=(54+k*k*(3-2*k)*22)*rad}
function setCam(){tilt();const s=pxu(),hw=W/2/s,hh=H/2/s/sin();tx=hw>=126?128:Math.max(hw*.8,Math.min(256-hw*.8,tx));tz=hh>=88?88+(H<620?2:0):Math.max(hh*.75,Math.min(176-hh*.75,tz));
  const y=hAt(tx*8,tz*8)*.8;cam.position.set(tx,y+Math.sin(el)*D,tz+Math.cos(el)*D);cam.lookAt(tx,y,tz);cam.near=Math.max(1,D*.12);cam.far=D*3+120;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
const fitD=()=>{const s=Math.min(W/262,H/(183*Math.sin(76*rad)));return H/(2*TAN*s)};
function project(x,y,up=0){v1.set(x/8,hAt(x,y)+up,y/8).project(cam);return[(v1.x+1)*W/2,(1-v1.y)*H/2]}
function scale(x,y){v1.set(x/8,hAt(x,y),y/8).applyMatrix4(cam.matrixWorldInverse);return H/(2*TAN*Math.max(1,-v1.z))}
const grow=()=>Math.min(1.9,Math.max(1,5.6/pxu()));
function ray(sx,sy){v2.set(sx/W*2-1,1-sy/H*2,.5).unproject(cam).sub(cam.position).normalize();return v2}
function pick(sx,sy){const d=ray(sx,sy).clone(),o=cam.position;let t=Math.max(0,(o.y-60)/-d.y),st=1.5,lt=t;for(let i=0;i<400;i++){const y=o.y+d.y*t;if(y<hAt((o.x+d.x*t)*8,(o.z+d.z*t)*8)){for(let k=0;k<8;k++){const m=(lt+t)/2;o.y+d.y*m<hAt((o.x+d.x*m)*8,(o.z+d.z*m)*8)?t=m:lt=m}break}lt=t;t+=st}
  return[Math.max(1,Math.min(PW-1,(o.x+d.x*t)*8)),Math.max(1,Math.min(PH-1,(o.z+d.z*t)*8))]}
const rc=new THREE.Raycaster();
function pickB(sx,sy){rc.set(cam.position,ray(sx,sy));rc.far=1e4;const h=rc.intersectObjects([...bm.values()],true)[0];return h?ids.get(h.object.bid):undefined}
function onScreen(x,y){if(!cam)return false;const p=project(x,y);return p[0]>-60&&p[1]>-60&&p[0]<W+60&&p[1]<H+60}
const grab=()=>[tx,tz],drag=(a,dx,dy)=>{const s=pxu();tx=a[0]-dx/s;tz=a[1]-dy/s/sin();setCam()},pan=(x,y)=>{const s=pxu();tx+=x*620/s;tz+=y*620/s;setCam()};
function zoom(f,sx,sy){const a=pick(sx,sy);D=Math.max(20,Math.min(fitD(),D*f));setCam();const b=pick(sx,sy);tx+=(a[0]-b[0])/8;tz+=(a[1]-b[1])/8;setCam()}
const center=(x,y)=>{tx=x/8;tz=y/8;setCam()},fit=()=>{D=fitD();setCam()},homeV=(x,y)=>{D=Math.min(fitD(),H<560?56:68);center(x,y)};
const frame=()=>[[0,0],[W,0],[W,H],[0,H]].map(p=>pick(...p));
/* light */
function light(){sun.color.set(S.sun);sun.intensity=S.si;hemi.color.set(S.sky[0]);hemi.groundColor.set(S.sky[1]);hemi.intensity=S.hi;
  const sc=new THREE.Scene(),sp=new THREE.SphereGeometry(10,24,16),c=[],p=sp.attributes.position,a=new THREE.Color(S.sky[0]),b=new THREE.Color(S.sky[1]);for(let i=0;i<p.count;i++){const y=p.getY(i)/10;y>0?col.copy(b).lerp(a,Math.pow(y,.5)).multiplyScalar(1.15):col.copy(b).multiplyScalar(.35);c.push(col.r,col.g,col.b)}sp.setAttribute('color',new THREE.Float32BufferAttribute(c,3));sc.add(new THREE.Mesh(sp,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));const s=new THREE.Mesh(new THREE.SphereGeometry(.9),new THREE.MeshBasicMaterial({color:new THREE.Color(16,14,11)}));s.position.set(...S.az).normalize().multiplyScalar(8);sc.add(s);
  scene.environment?.dispose();scene.environment=pm.fromScene(sc,.03).texture}
function newMap(){S=BASE[g.set];setKey=g.set;mapColors.length=0;S.map.forEach(c=>mapColors.push(c));light();buildGround();armies();scenery();oreT=0;for(const m of bm.values())scene.remove(m);bm.clear();clearFx();dN=0;decals.count=0;overKey='-';flash.intensity=0}
/* drawing */
let oreT=0,lt=0,NOW=0;const cnt=new Map();
const Y=new THREE.Vector3(0,1,0),fx=V(),fy=V(),fz=V();
function stand(x,y,dir,s,up=0,tl=true){ // matrix for something standing on the ground
  const h=hAt(x,y);if(tl){const d=10;fy.set(hAt(x-d,y)-hAt(x+d,y),d/4,hAt(x,y-d)-hAt(x,y+d)).normalize()}else fy.copy(Y);fx.set(Math.cos(dir),0,Math.sin(dir));fz.crossVectors(fx,fy).normalize();fx.crossVectors(fy,fz);m1.makeBasis(fx,fy,fz);m1.scale(v1.set(s,s,s));m1.setPosition(x/8,h+up,y/8);return m1}
function put(m,mat,c){const i=m.count;if(i>=CAP)return;m.setMatrixAt(i,mat);m.setColorAt(i,c);m.count=i+1}
const WH=new THREE.Color(1,1,1),HIT=new THREE.Color(1.5,1.35,1.2),BURN=new THREE.Color(.1,.09,.085);
function unitAt(u,c,z){const p=parts[u.k][u.s],i=U[u.k].cat==='i';
  if(i){const s=.72*z,m=stand(u.x,u.y,u.td,s,0,false);put(p[0],m,c);const sw=u.mv>0?Math.sin((u.w||0)*.42)*.65:0;for(const q of[-1,1]){m2.makeRotationZ(sw*q);m2.setPosition(0,.88,q*.12);put(p[1],m3.multiplyMatrices(m,m2),c)}return}
  const s=VS[u.k]*z,up=alt(u),jt=U[u.k].jet,m=stand(u.x,u.y,u.dir,s,up?up+(jt?0:Math.sin(NOW*1.7+u.id)*.12):0,!up);if(up){jt?m2.makeRotationX(u.bk||0):m2.makeRotationZ(u.mv>0?-.13:0);m.multiply(m2)}put(p[0],m,c);if(p[1]){m2.makeRotationY(-(u.td-u.dir));if(u.fl>0)m2.setPosition(-Math.cos(u.td-u.dir)*.22,0,-Math.sin(u.td-u.dir)*.22);put(p[1],m3.multiplyMatrices(m,m2),c)}
  if(p[3]){m2.makeRotationY(up?NOW*(calm?6:31)+u.id:.4);m2.setPosition(...HUB);put(p[3],m3.multiplyMatrices(m,m2),c)}
  if(p[2]){const f=Math.min(1,(u.load||0)/LOAD);if(f>.03){m2.makeScale(1,.35+f*.95,1);m2.setPosition(0,1.5,0);put(p[2],m3.multiplyMatrices(m,m2),c)}}}
function draw(t,dt){
  if(!g||!W)return;NOW=t;const z=grow();
  // slow device: drop detail step by step
  if(!View.lock&&dt>0){const n=performance.now();if(lt)times.push(n-lt);lt=n;if(times.length>50){const a=times.sort((a,b)=>a-b)[25];times=[];if(a>30&&lvl>0){lvl--;quality()}}}
  if(dirty)lift();setCam();
  if(shake>0)cam.position.x+=rn(1.6)*shake,cam.updateMatrixWorld();
  const span=Math.min(150,W/2/pxu()*1.25+8,1e9),sx=Math.round(tx*2)/2,sz=Math.round(tz*2)/2;v1.set(...S.az).normalize();sun.target.position.set(sx,0,sz);sun.position.set(sx+v1.x*200,v1.y*200,sz+v1.z*200);const c=sun.shadow.camera;if(Math.abs(c.right-span)>1){c.left=c.bottom=-span;c.right=c.top=span;c.near=40;c.far=400;c.updateProjectionMatrix()}
  for(const k in parts)for(const a of parts[k])for(const m of a)if(m)m.count=0;rings[0].count=rings[1].count=0;
  // troops and vehicles
  for(const u of g.units){unitAt(u,WH,z);const r=(U[u.k].rad+1.5)/8*z,q=rings[u.s];m1.copy(stand(u.x,u.y,0,r,.1));q.setMatrixAt(q.count++,m1);
    if(u.k==='f16'&&dt&&Math.random()<dt*40&&onScreen(u.x,u.y))fire.add(u.x/8-Math.cos(u.dir)*2.6*z,hAt(u.x,u.y)+alt(u),u.y/8-Math.sin(u.dir)*2.6*z,{s0:.55,s1:.15,l:.12,c:[2,1,.4],a:.9});
    if(u.mv>0&&U[u.k].cat==='v'&&!flies(u)&&Math.random()<dt*7)dust(u.x-Math.cos(u.dir)*16,u.y-Math.sin(u.dir)*16,1.1);if(u.hp<u.max*.4&&U[u.k].cat==='v'&&Math.random()<dt*5&&onScreen(u.x,u.y))smoke.add(u.x/8,hAt(u.x,u.y)+1.3+alt(u),u.y/8,{vy:1.8,vx:.5,s0:.4,s1:1.9,l:1.3,c:[.13,.12,.11],a:.6})}
  for(let i=wrecks.length;i--;){const w=wrecks[i];w.l-=dt;if(w.l<=0){wrecks.splice(i,1);continue}w.mv=0;unitAt(w,BURN,z);if(w.l>5&&Math.random()<dt*6&&onScreen(w.x,w.y)){smoke.add(w.x/8+rn(1),hAt(w.x,w.y)+1.2,w.y/8+rn(1),{vy:2.2,vx:.6,s0:.6,s1:3,l:1.8,c:[.1,.09,.085],a:.65});if(w.l>12)fire.add(w.x/8+rn(1.4),hAt(w.x,w.y)+.9,w.y/8+rn(1.4),{vy:1.8,s0:.9,s1:.3,l:.5,c:[2,.8,.2],a:.9})}}
  for(let i=falls.length;i--;){const w=falls[i];w.l-=dt;if(w.l<=0){falls.splice(i,1);continue}const m=stand(w.x,w.y,w.dir,.72*z,.14-Math.max(0,1-w.l)*.4,false);m2.makeRotationZ(-1.5*Math.min(1,(4-w.l)*5));put(parts[w.k][w.s][0],m3.multiplyMatrices(m,m2),WH)}
  // aircraft and bombs
  for(const p of g.planes){const f=p.s?-1:1,x=p.x+f*(p.t-1.6)*520,h=hAt(p.x,p.y)+15;m1.makeRotationY(p.s?Math.PI:0);m1.setPosition(x/8,h,p.y/8);put(parts.jet[p.s][0],m1,WH)}
  let bn=0;const bolt=(ax,ay,az,bx,by,bz,w=1)=>{if(bn>=200)return;v1.set(ax,ay,az);v2.set(bx,by,bz);const L=v1.distanceTo(v2)||.01;q1.setFromUnitVectors(v3.set(1,0,0),fx.copy(v2).sub(v1).divideScalar(L));m1.compose(v1.add(v2).multiplyScalar(.5),q1,fy.set(L,w,w));bolts.setMatrixAt(bn++,m1)};
  for(const b of g.bombs)if(b.t<.75){const h=hAt(b.x,b.y)+b.t*20;bolt(b.x/8-.6,h+.4,b.y/8,b.x/8,h,b.y/8,3)}
  for(const s of g.shots){if(s.t<0)continue;const q=Math.min(1,s.t),x=s.x0+(s.x1-s.x0)*q,y=s.y0+(s.y1-s.y0)*q,h0=hAt(s.x0,s.y0)+1.25*z+(s.a0||0),h1=hAt(s.x1,s.y1)+.7+(s.a1||0),h=h0+(h1-h0)*q+(s.kind==='lob'?Math.sin(q*Math.PI)*13:0),a=Math.atan2(s.y1-s.y0,s.x1-s.x0),L=s.kind==='shell'?2.4:s.kind==='rocket'?1:.7;bolt(x/8-Math.cos(a)*L,h,y/8-Math.sin(a)*L,x/8,h,y/8,s.kind==='shell'?1.5:2.4);
    if((s.kind==='rocket'||s.trail)&&dt&&onScreen(x,y)){smoke.add(x/8,h,y/8,{s0:.35,s1:1.3,l:.9,c:[.85,.84,.8],a:.55});fire.add(x/8,h,y/8,{s0:.7,s1:.2,l:.12,c:[2.4,1.2,.4]})}}
  tr=tr.filter(p=>(p[6]-=dt)>0);for(const p of tr){const k=1-p[6]/.075,L=(a,b)=>p[a]+(p[b]-p[a])*k,L2=(a,b)=>p[a]+(p[b]-p[a])*Math.min(1,k+.35);bolt(L(0,3),L(1,4),L(2,5),L2(0,3),L2(1,4),L2(2,5),.8)}
  bolts.count=bn;bolts.instanceMatrix.needsUpdate=true;
  for(const k in parts)for(const a of parts[k])for(const m of a)if(m){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}for(const m of rings)m.instanceMatrix.needsUpdate=true;
  // buildings
  for(const[id,m]of bm)if(!ids.has(id)){scene.remove(m);bm.delete(id)}
  for(const b of g.blds){let m=bm.get(b.id);const d=B[b.k];if(!m){const q=bgeo[b.k][b.s];mats.base??=new THREE.MeshStandardMaterial({vertexColors:true,map:T.conc,roughness:.8,metalness:.08});m=new THREE.Group();const a=new THREE.Mesh(q.k,mats.base);a.castShadow=a.receiveShadow=true;a.bid=b.id;m.add(a);if(q.d){const e=new THREE.Mesh(q.d,mats.base);e.castShadow=e.receiveShadow=true;e.bid=b.id;e.position.set(...q.at);m.add(e);m.head=e}scene.add(m);bm.set(b.id,m)}
    m.position.set(b.tx*4,hAt((b.tx+d.w/2)*TS,(b.ty+d.h/2)*TS),b.ty*4);m.scale.y=Math.max(.02,b.born);if(m.head)m.head.rotation.y=b.k==='turret'?-b.td:calm?0:t*.6;
    const q=b.hp/b.max,cx=b.tx*4+d.w*2,cz=b.ty*4+d.h*2;if(dt&&onScreen(cx*8,cz*8)){if(q<.62&&Math.random()<dt*(1-q)*16){const X=cx+rn(d.w*2.4),Z=cz+rn(d.h*2.4);smoke.add(X,m.position.y+2.2,Z,{vy:2.4,vx:.7,s0:.8,s1:4,l:2.1,c:[.12,.11,.1],a:.6});if(q<.35)fire.add(X,m.position.y+1.8,Z,{vy:2,s0:1.3,s1:.4,l:.6,c:[2,.85,.22]})}
      if(b.k==='power'&&Math.random()<dt*3)smoke.add(b.tx*4+(Math.random()<.5?2.1:5.7),m.position.y+4.8,b.ty*4+2.3,{vy:1.6,vx:.5,s0:1,s1:3.4,l:2.6,c:[.95,.95,.95],a:.3});if(b.k==='refinery'&&Math.random()<dt*2)smoke.add(b.tx*4+6,m.position.y+6.2,b.ty*4+6.4,{vy:1.5,vx:.6,s0:.5,s1:2.2,l:2.2,c:[.35,.33,.31],a:.4})}}
  // ore piles shrink as they are dug
  if((oreT-=Math.max(dt,.016))<=0){oreT=1;let n=0;for(let i=0;i<N&&n<1890;i++){const a=g.ore[i];if(a<=0)continue;const x=i%MW,y=i/MW|0,k=2+Math.ceil(a/140);for(let j=0;j<k;j++){const px=x*4+.5+(x*31+y*17+j*41)%30/10,pz=y*4+.5+(x*13+y*29+j*23)%30/10,s=.4+((x*7+y*5+j*11)%10)/13+a/1700;m1.compose(v1.set(px,hAt(px*8,pz*8)+.1,pz),q1.setFromEuler(new THREE.Euler(j*1.3+x,y+j,x*.7)),v2.set(s,s*.75,s));ore.setMatrixAt(n++,m1)}}ore.count=n;ore.instanceMatrix.needsUpdate=true}
  overlay();ghost();if(water){water.material.normalMap.offset.set(t*.006,t*.004)}
  if(setKey==='arctic'&&dt&&!calm&&Math.random()<dt*40)smoke.add(tx+rn(110),hAt(tx*8,tz*8)+14,tz+rn(80),{vx:2.5,vy:-3.4,s0:.16,s1:.16,l:4,c:[1,1,1],a:2.4});
  smoke.step(dt);fire.step(dt);flash.intensity=Math.max(0,flash.intensity-dt*900);
  R.render(scene,cam);drawHud(z)}
function overlay(){const k=mode&&mode.k&&!g.demo?[mode.k,ptr&&B[mode.k]?Math.round(ptr[0]/TS-B[mode.k].w/2)+'_'+Math.round(ptr[1]/TS-B[mode.k].h/2):'',g.blds.length].join():'';if(k===overKey)return;overKey=k;const a=gU.uO.value.image.data;a.fill(0);
  if(k){for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(!blk[y*MW+x]&&zone(x*TS+16,y*TS+16))a.set([110,255,90,52],(y*MW+x)*4);const d=B[mode.k];if(d&&ptr){const X=Math.round(ptr[0]/TS-d.w/2),Y=Math.round(ptr[1]/TS-d.h/2),ok=canPlace(mode.k,0,X,Y);for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++)if(inM(X+x,Y+y))a.set(ok?[90,255,70,150]:[255,40,24,170],((Y+y)*MW+X+x)*4)}}gU.uO.value.needsUpdate=true}
let gh=null;
function ghost(){const k=mode&&mode.k&&ptr&&!g.demo?mode.k:null;if(gh&&gh.k!==k+paintKey){scene.remove(gh);gh=null}if(!k)return;const z=grow();
  if(!gh){mats.gh??=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.72,roughness:.8});gh=new THREE.Group();gh.k=k+paintKey;const add=(ge,at)=>{const m=new THREE.Mesh(ge,mats.gh);if(at)m.position.set(...at);gh.add(m)};if(B[k]){const q=bgeo[k][0];add(q.k);if(q.d)add(q.d,q.at)}else{add(parts[k][0][0].geometry);if(U[k].cat==='i'){add(parts[k][0][1].geometry,[0,.88,.12]);add(parts[k][0][1].geometry,[0,.88,-.12])}else{if(parts[k][0][1])add(parts[k][0][1].geometry);if(parts[k][0][3])add(parts[k][0][3].geometry,HUB)}}scene.add(gh)}
  if(B[k]){const d=B[k],X=Math.round(ptr[0]/TS-d.w/2),Y=Math.round(ptr[1]/TS-d.h/2);mats.gh.color.set(canPlace(k,0,X,Y)?'#ffffff':'#ff7a66');gh.position.set(X*4,hAt((X+d.w/2)*TS,(Y+d.h/2)*TS)+.1,Y*4)}
  else{mats.gh.color.set(canDrop(...ptr)?'#ffffff':'#ff7a66');const s=(U[k].cat==='i'?.72:VS[k])*z;gh.scale.setScalar(s);gh.rotation.y=-facing(0);gh.position.set(ptr[0]/8,hAt(...ptr),ptr[1]/8)}}
function drawHud(z){const c=HX;c.setTransform(dp,0,0,dp,0,0);c.clearRect(0,0,W,H);if(g.demo)return;
  const bar=(x,y,w,q)=>{c.fillStyle='#0b0e0acc';c.fillRect(x-w/2-1,y-1,w+2,6);c.fillStyle=q>.55?'#8fe04f':q>.25?'#ffc93c':'#ff5340';c.fillRect(x-w/2,y,w*Math.max(0,q),4)};
  for(const b of g.blds){const s=sel.has(b.id),q=b.hp/b.max;if(!s&&q>=1)continue;const d=B[b.k],X=(b.tx+d.w/2)*TS,Y=(b.ty+d.h/2)*TS,k=scale(X,Y),p=project(X,b.ty*TS,b.k==='turret'?2.6:4);bar(p[0],p[1]-6,Math.max(18,d.w*3*k),q);
    if(s){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();const e=[[b.tx,b.ty,1,1],[b.tx+d.w,b.ty,-1,1],[b.tx+d.w,b.ty+d.h,-1,-1],[b.tx,b.ty+d.h,1,-1]];for(const[a,f,i,j]of e){const o=project(a*TS,f*TS,.2),m=project((a+i*.4)*TS,f*TS,.2),n=project(a*TS,(f+j*.4)*TS,.2);c.moveTo(...m);c.lineTo(...o);c.lineTo(...n)}c.stroke()}}
  for(const u of g.units){const s=sel.has(u.id);if(!s&&u.hp>=u.max)continue;const p=project(u.x,u.y,alt(u));if(p[0]<-30||p[0]>W+30||p[1]<-30||p[1]>H+30)continue;const k=scale(u.x,u.y)*z,r=U[u.k].rad/8*k+4;if(s){c.strokeStyle='#fff';c.lineWidth=1.8;c.beginPath();c.ellipse(p[0],p[1],r*1.15,r*1.15*sin(),0,0,7);c.stroke()}bar(p[0],p[1]-r*sin()-10-(U[u.k].cat==='i'?k*.7:k*.6),Math.max(12,r*2),u.hp/u.max)}
  if(mark&&mark.l>0){const p=project(mark.x,mark.y,.1);c.strokeStyle=mark.c;c.lineWidth=2.5;c.beginPath();c.ellipse(p[0],p[1],5+mark.l*40,(5+mark.l*40)*sin(),0,0,7);c.stroke()}
  if(mode&&ptr){const p=project(...ptr,0),k=scale(...ptr);if(mode==='air'){c.fillStyle='#ff8a2b55';c.strokeStyle='#ff8a2b';c.lineWidth=2;c.beginPath();c.ellipse(p[0],p[1],19*k,7.5*k*sin(),0,0,7);c.fill();c.stroke()}else if(mode==='am'){c.strokeStyle='#ff6a52';c.lineWidth=2.5;c.beginPath();c.arc(p[0],p[1],11,0,7);c.moveTo(p[0]-17,p[1]);c.lineTo(p[0]+17,p[1]);c.moveTo(p[0],p[1]-17);c.lineTo(p[0],p[1]+17);c.stroke()}else if(mode.k&&B[mode.k]?.r){c.strokeStyle='#ffffff99';c.lineWidth=1.5;const r=B[mode.k].r*4*k;c.beginPath();c.ellipse(p[0],p[1],r,r*sin(),0,0,7);c.stroke()}}
  if(ctl)ctlHud(c,W,H);
  if(drag&&drag.box&&ptr){const p=project(...ptr,0),a=drag.s;c.fillStyle='#ffffff22';c.strokeStyle='#fff';c.lineWidth=1.5;c.fillRect(a[0],a[1],p[0]-a[0],p[1]-a[1]);c.strokeRect(a[0],a[1],p[0]-a[0],p[1]-a[1])}}
/* sidebar pictures: the real models, photographed once */
let icons={},is,ic,rt;
function icon(cnv,k){const x=cnv.getContext('2d'),w=136,h=96;if(!icons[k]){
    if(!is){is=new THREE.Scene();ic=new THREE.PerspectiveCamera(24,w/h,.1,200);const l=new THREE.DirectionalLight('#fff3dd',3.4);l.position.set(-3,6,4);is.add(l,new THREE.HemisphereLight('#cfe0f0','#8a8070',1.5));rt=new THREE.WebGLRenderTarget(w*2,h*2,{samples:4})}
    is.environment=scene.environment;const G1=new THREE.Group(),add=(ge,at)=>{const m=new THREE.Mesh(ge,B[k]?mats.base??=new THREE.MeshStandardMaterial({vertexColors:true,map:T.conc,roughness:.8,metalness:.08}):k==='harv'||U[k].jet?mats.plain:mats.army);if(at)m.position.set(...at);G1.add(m)};
    if(B[k]){const q=bgeo[k][0];add(q.k);if(q.d)add(q.d,q.at)}else{const p=parts[k][0];add(p[0].geometry);if(U[k].cat==='i'){add(p[1].geometry,[0,.88,.12]);add(p[1].geometry,[0,.88,-.12])}else if(p[1])add(p[1].geometry);if(p[2])add(p[2].geometry,[0,1.5,0]);if(p[3])add(p[3].geometry,HUB)}
    is.add(G1);const bx=new THREE.Box3().setFromObject(G1),c=bx.getCenter(V()),s=bx.getSize(V()),r=Math.max(s.x*.62,s.y*.95,s.z*.62)*(U[k]?.cat==='i'?.72:k==='tank'||k==='heavy'||k==='arty'?.82:k==='heli'||U[k]?.jet?.7:.98),d=r/Math.tan(12*rad)*1.02;ic.position.set(c.x+d*.5,c.y+d*.55,c.z+d*.67);ic.lookAt(c);
    const al=R.getClearAlpha(),cc=R.getClearColor(new THREE.Color()),sh=R.shadowMap.enabled;R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(is,ic);const px=new Uint8Array(w*h*16);R.readRenderTargetPixels(rt,0,0,w*2,h*2,px);R.setRenderTarget(null);R.setClearColor(cc,al);is.remove(G1);
    const o=cvs(w*2,h*2),y=o.getContext('2d'),im=y.createImageData(w*2,h*2);for(let j=0;j<h*2;j++)for(let i=0;i<w*2;i++){const a=((h*2-1-j)*w*2+i)*4,b=(j*w*2+i)*4,A=px[a+3];for(let q=0;q<3;q++)im.data[b+q]=A?255*Math.pow(Math.min(1,px[a+q]/A*1.05),1/2.2):0;im.data[b+3]=A}y.putImageData(im,0,0);icons[k]=o}
  x.clearRect(0,0,w,h);x.drawImage(icons[k],0,0,w,h)}
function quality(){R.setPixelRatio(dp=lvl===2?Math.min(1.75,devicePixelRatio||1):lvl===1?1:.8);R.shadowMap.enabled=lvl>0;sun.castShadow=lvl>0;scene.traverse(o=>{if(o.material)for(const m of[o.material].flat())m.needsUpdate=true});size()}
function size(){const r=$('stage').getBoundingClientRect();W=r.width;H=r.height;if(!R||!W||!H)return;R.setSize(W,H,false);const q=Math.min(2,devicePixelRatio||1);dp=q;hud.width=W*q;hud.height=H*q;cam.aspect=W/H;View.w=W;View.h=H;if(g)g.fit?fit():setCam()}
async function init(prog){
  const cv=$('cv');hud=$('hud');HX=hud.getContext('2d');R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.setPixelRatio(Math.min(1.75,devicePixelRatio||1));R.setClearColor('#0e120d',1);
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(FOV,1,1,900);pm=new THREE.PMREMGenerator(R);sun=new THREE.DirectionalLight('#fff',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;scene.add(sun,sun.target);hemi=new THREE.HemisphereLight('#fff','#888',.8);scene.add(hemi);
  const names=['grass','dirt','leaves','sand','rock','grass_n','sand_n','rock_n','pine','oak','ash'];let n=0;const ld=new THREE.TextureLoader();
  await Promise.all(names.map(k=>ld.loadAsync('tex/'+k+(/pine|oak|ash/.test(k)?'.png':'.jpg')).then(t=>{t.wrapS=t.wrapT=/pine|oak|ash/.test(k)?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;if(!/_n$/.test(k))t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());T[k]=t;prog(++n/names.length)})));
  makeTex();fixed();const ro=new ResizeObserver(size);ro.observe($('stage'));size();cv.addEventListener('webglcontextlost',e=>e.preventDefault())}
return{follow,free,init,newMap,groundChanged(){dirty=true},wreck,fall,tracer,spark,muzzle,heal,dust,onScreen,puff,scorch,boom,pick,pickB,project,scale,grow,grab,drag,zoom,pan,center,home:homeV,fit,frame,draw,icon,clearFx,mapColors,w:1,h:1,lock:false}
})();
