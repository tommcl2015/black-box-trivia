// Frontline Command: rules, battle simulation, controls and screens. MIT licence, see LICENSE.txt
"use strict";
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TS=32,MW=64,MH=44,N=MW*MH,PW=MW*TS,PH=MH*TS; // one tile is 32 map pixels, or 4 units in the 3D view
/* ---------- rules: change these numbers to rebalance the game ---------- */
// r reach in tiles, cd seconds between shots, vs = damage against [troops, vehicles, buildings], see = sight in tiles
const U={
 rifle:{n:'Rifleman',cat:'i',cost:100,hp:75,sp:46,rad:7,d:9,r:4.6,cd:.6,vs:[1,.3,.3],see:7,shot:'gun',aa:1,req:['barracks'],why:'Good against troops'},
 rocket:{n:'Javelin team',cat:'i',cost:200,hp:70,sp:42,rad:7,d:30,r:6,cd:2.1,vs:[.4,1.15,1],see:7,shot:'rocket',aa:1,req:['barracks'],why:'Good against tanks'},
 medic:{n:'Medic',cat:'i',cost:250,hp:80,sp:48,rad:7,d:0,r:3,cd:1,see:6,heal:'i',mend:16,req:['barracks'],why:'Heals nearby troops'},
 buggy:{n:'Humvee',cat:'v',cost:350,hp:190,sp:112,rad:12,d:9,r:5.2,cd:.32,vs:[1.1,.45,.35],see:10,shot:'gun',aa:1,req:['factory'],why:'Fast scout'},
 harv:{n:'Harvester',cat:'v',cost:700,hp:650,sp:52,rad:15,d:0,r:0,cd:1,see:5,req:['factory','refinery'],why:'Collects ore'},
 tank:{n:'M1 Abrams',cat:'v',cost:700,hp:430,sp:58,rad:14,d:42,r:5.6,cd:1.6,vs:[.5,1,.9],see:7,shot:'shell',req:['factory'],why:'Solid all-rounder'},
 arty:{n:'M109 Howitzer',cat:'v',cost:850,hp:170,sp:38,rad:14,d:80,r:10.5,cd:4.2,vs:[1,.6,1.5],see:6,shot:'lob',req:['factory','airbase'],why:'Huge range'},
 stryker:{n:'Stryker',cat:'v',cost:500,hp:300,sp:92,rad:14,d:13,r:5.6,cd:.34,vs:[1.1,.45,.4],see:8,shot:'gun',aa:1,req:['factory'],why:'Fast armoured carrier'},
 bradley:{n:'M2 Bradley',cat:'v',cost:800,hp:400,sp:64,rad:14,d:20,r:6.2,cd:.42,vs:[1,.75,.55],see:8,shot:'gun',aa:1,req:['factory'],why:'Rapid cannon'},
 aa:{n:'M163 Vulcan',cat:'v',cost:600,hp:260,sp:62,rad:13,d:9,r:7.6,cd:.14,vs:[.9,.25,.2],va:2.6,see:10,shot:'gun',aa:1,req:['factory'],why:'Shoots down aircraft'},
 repair:{n:'M88 Recovery',cat:'v',cost:600,hp:480,sp:52,rad:15,d:0,r:3.2,cd:.8,see:6,heal:'v',mend:26,req:['factory'],why:'Repairs vehicles'},
 himars:{n:'HIMARS',cat:'v',cost:1100,hp:180,sp:66,rad:15,d:46,r:12.5,cd:8,vs:[1,.7,1.3],see:6,shot:'salvo',req:['factory','airbase'],why:'Six-rocket volley'},
 heli:{n:'AH-64 Apache',cat:'v',cost:1300,hp:300,sp:125,rad:17,d:34,r:6.4,cd:.9,vs:[.8,1.1,.7],see:11,shot:'rocket',air:1,aa:1,req:['airbase'],why:'Flies over anything'},
 f16:{n:'F-16 Falcon',cat:'v',cost:1200,hp:260,sp:235,tr:1.9,rad:15,d:38,r:9,cd:1.3,vs:[.5,.9,.6],va:3.6,see:13,shot:'rocket',air:1,jet:1,alt:9,aa:1,req:['airbase'],why:'Fast fighter, rules the sky'},
 a10:{n:'A-10 Warthog',cat:'v',cost:1500,hp:430,sp:165,tr:1.6,rad:17,d:11,r:6.6,cd:.09,vs:[1,1.5,.6],see:11,shot:'gun',air:1,jet:1,alt:8,req:['airbase'],why:'Tank-busting cannon'},
 mq9:{n:'MQ-9 Reaper',cat:'v',cost:900,hp:130,sp:105,tr:1.5,rad:16,d:58,r:8.5,cd:3.4,vs:[.9,1.1,.8],see:13,shot:'rocket',air:1,jet:1,alt:10,req:['airbase'],why:'Cheap missile drone'},
 b52:{n:'B-52 Bomber',cat:'v',cost:2800,hp:800,sp:140,tr:.95,rad:26,d:95,r:1.6,cd:9,vs:[1,1,1.4],see:12,shot:'bombs',air:1,jet:1,alt:12.5,req:['airbase'],why:'Carpet bombing'},
 heavy:{n:'Leopard 2',cat:'v',cost:1400,hp:1000,sp:38,rad:18,d:84,r:6,cd:1.8,vs:[.6,1,1],see:7,shot:'shell',req:['factory','airbase'],why:'Armoured giant'}
};
const B={
 hq:{n:'Command HQ',w:3,h:3,hp:1800,pw:20,see:9,cost:0,req:['none']},
 power:{n:'Power plant',w:2,h:2,hp:600,pw:100,see:5,cost:300,req:['hq'],why:'Powers the base'},
 refinery:{n:'Refinery',w:3,h:2,hp:900,pw:-30,see:6,cost:1000,req:['power'],why:'Ore into credits'},
 barracks:{n:'Barracks',w:2,h:2,hp:700,pw:-20,see:6,cost:400,req:['power'],why:'Trains troops'},
 factory:{n:'Factory',w:3,h:3,hp:1100,pw:-40,see:6,cost:900,req:['refinery'],why:'Builds vehicles'},
 turret:{n:'Turret',w:1,h:1,hp:520,pw:-15,see:8,cost:400,req:['barracks'],why:'Guards the base',d:32,r:6.8,cd:1,vs:[.9,1,1],aa:1,shot:'shell'},
 airbase:{n:'Airbase',w:3,h:2,hp:800,pw:-50,see:9,cost:1200,req:['factory'],why:'Airstrikes, heavy arms'}
};
const LIST={b:['power','refinery','barracks','factory','turret','airbase'],i:['rifle','rocket','medic'],v:['harv','buggy','stryker','bradley','tank','heavy','aa','arty','himars','repair'],a:['heli','mq9','f16','a10','b52']};
const DIFF=[{n:'Easy',air:0,pow:.55,spd:.5,inc:1,first:300,gap:140,max:n=>3+n,cap:12},{n:'Normal',air:1,pow:.75,spd:.75,inc:5,first:210,gap:110,max:n=>4+n*2,cap:24},{n:'Hard',air:1,pow:1,spd:1,inc:15,first:130,gap:75,max:n=>8+n*4,cap:46}];
const STRIKE=100,LOAD=500;
const def=e=>U[e.k]||B[e.k],isB=e=>!!B[e.k],flies=e=>!!U[e.k]?.air,alt=e=>e.l===undefined&&flies(e)?U[e.k].alt||5.2:0,armor=e=>isB(e)?2:U[e.k].cat==='i'?0:1;
const TI=(x,y)=>Math.floor(y/TS)*MW+Math.floor(x/TS),inM=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;

/* ---------- campaign: each level adds new things to build ---------- */
// goal: destroy (whole base), survive (seconds), earn (credits), kill (units), target (one kind of building)
// foe = what the enemy may build, fbase and farmy = what it starts with, ai = strength, income, first attack, gap, attack size, army limit
const rep=(k,n)=>Array(n).fill(k);
const LEVELS=[
 {n:'First steps',m:1,set:'rural',cr:3200,fcr:0,add:['power','refinery','barracks','rifle'],goal:{t:'destroy'},par:6,loss:8,brief:'A small enemy outpost sits across the valley. Build a barracks, train riflemen and clear it out.',army:rep('rifle',4),fbase:['power'],farmy:rep('rifle',4),foe:[],ai:[.5,0,999,999,0,4]},
 {n:'Hold the line',m:0,set:'urban',cr:4200,fcr:1500,add:['turret','rocket','medic'],goal:{t:'survive',n:240},loss:15,brief:'The enemy is coming through the city. Dig in behind turrets and hold out for four minutes.',base:['power','barracks'],army:rep('rifle',4),fbase:['power','refinery','barracks','factory'],farmy:[...rep('rifle',6),'buggy','buggy'],foe:['power','refinery','barracks','factory','rifle','rocket','buggy','harv'],ai:[.6,5,45,42,3,14]},
 {n:'Gold rush',m:3,set:'desert',cr:3500,fcr:1000,add:['factory','harv','buggy','stryker'],goal:{t:'earn',n:9000},par:8,loss:12,brief:'The army is running out of money. Build refineries and harvesters, guard them from raids, and save up $9,000.',army:['rifle','rifle','rocket','rocket'],fbase:['power','refinery','barracks','factory','turret'],farmy:['buggy','buggy','rifle','rifle','rifle'],foe:['power','refinery','barracks','factory','rifle','rocket','buggy','harv'],ai:[.6,3,90,70,3,12]},
 {n:'Behind enemy lines',m:2,set:'forest',cr:0,fcr:0,nobase:1,add:[],goal:{t:'target',k:'power'},par:5,loss:9,brief:'No base and no backup. Sneak a small squad through the forest and knock out the power plants. Turrets stop working when the power goes.',army:[...rep('rifle',7),...rep('rocket',5),'medic','medic','stryker','stryker'],fbase:['power','barracks','power','turret','turret','power'],farmy:[...rep('rifle',7),'rocket','rocket','buggy'],foe:[],ai:[.6,0,999,999,0,10]},
 {n:'Iron fist',m:6,set:'arctic',cr:7000,fcr:2500,add:['tank','bradley','repair'],goal:{t:'destroy'},par:9,loss:20,brief:'Tanks have arrived. Lead the first armoured attack across the high plateau and flatten the enemy base.',army:['tank','tank','rifle','rifle'],fbase:['power','refinery','barracks','factory','turret','turret'],farmy:['tank','buggy','rifle','rifle','rocket','rocket'],foe:['power','refinery','barracks','factory','turret','rifle','rocket','buggy','harv','tank','stryker'],ai:[.6,3,190,120,4,16]},
 {n:'Eyes on the sky',m:5,set:'tropical',cr:7500,fcr:6000,add:['aa'],goal:{t:'survive',n:300},loss:20,brief:'Enemy helicopters and planes are heading for the coast. Tanks cannot hit them, so bring anti-air. Hold for five minutes.',base:['power','refinery','barracks','factory'],army:['rocket','rocket','rifle','rifle'],fbase:['power','refinery','barracks','factory','power','airbase'],farmy:['heli','rifle','rifle','rifle'],foe:['power','refinery','barracks','factory','airbase','harv','rifle','rocket','heli','mq9','f16','stryker'],ai:[.6,9,60,50,3,14]},
 {n:'Air cavalry',m:4,set:'arctic',cr:10500,fcr:2500,add:['airbase','heli','mq9'],goal:{t:'target',k:'refinery'},par:9,loss:18,brief:'Now you have an air force. Fly over the mountains and destroy the refineries that pay for the enemy army.',base:['power'],army:['aa','tank','tank'],fbase:['power','refinery','barracks','factory','power','turret','turret','refinery'],farmy:['tank','aa','rifle','rifle','rocket','rocket'],foe:['power','refinery','barracks','factory','turret','harv','rifle','rocket','tank','stryker','bradley','aa'],ai:[.5,1,200,140,4,12]},
 {n:'Thunder run',m:0,set:'urban',cr:9000,fcr:6000,add:['f16','a10','arty'],goal:{t:'kill',n:45},par:9,loss:28,brief:'The enemy is pouring armour into the city. Use your new jets and howitzers to destroy 45 units.',base:['power','refinery'],army:['tank','tank','aa','rocket','rocket'],fbase:['power','refinery','barracks','factory','power','turret','turret','factory'],farmy:['tank','tank','tank','bradley','rifle','rifle','rifle','rocket','rocket'],foe:['power','refinery','barracks','factory','turret','airbase','harv','rifle','rocket','medic','tank','stryker','bradley','buggy','aa','heli','mq9'],ai:[.7,12,100,60,6,26]},
 {n:'Big guns',m:2,set:'forest',cr:12500,fcr:3000,add:['himars','heavy'],goal:{t:'destroy'},par:12,loss:35,brief:'A fortress guards the forest road. Rocket launchers and heavy tanks can break it open.',base:['power','refinery'],army:['tank','tank','aa'],fbase:['power','refinery','barracks','factory','power','airbase',...rep('turret',3),'power'],farmy:['heavy','tank','bradley','aa','rocket','rocket','rifle','rifle'],foe:['power','refinery','barracks','factory','turret','airbase','harv','rifle','rocket','medic','tank','stryker','bradley','buggy','aa','heli','mq9','arty','f16'],ai:[.52,1,220,150,3,12]},
 {n:'Final command',m:4,set:'arctic',cr:15000,fcr:6000,add:['b52'],goal:{t:'destroy'},par:15,loss:50,brief:'This is the enemy headquarters, and they have everything you have. Send in the bombers and finish the war.',base:['power','refinery','barracks','factory'],army:['tank','tank','aa','aa','rocket','rocket'],fbase:['power','refinery','barracks','factory','power','airbase','refinery',...rep('turret',4),'power'],farmy:['heavy','tank','tank','aa','aa','bradley','heli','rocket','rocket','rifle','rifle'],foe:[...Object.keys(U),...Object.keys(B)],ai:[.56,2,220,130,4,15]}
];
LEVELS.forEach((l,i)=>{l.tech=l.nobase?[]:LEVELS.slice(0,i+1).flatMap(q=>q.add);const a=l.ai;DIFF[10+i]={n:'Level '+(i+1),air:i>4?1:0,pow:a[0],spd:a[0]+.15,inc:a[1],first:a[2],gap:a[3],max:n=>a[4]+n*1.6,cap:a[5]}});

/* ---------- places and settings ---------- */
let g=null,ter=new Uint8Array(N),blk=new Uint8Array(N),vis=new Uint8Array(N),fields=new Map(),ids=new Map(),sel=new Set(),groups={},HOME=[[7,34],[54,7]],mode=null;
let HG=new Float32Array(257*177),SEA=null,lots=[],roads=new Uint8Array(N),plots=[];
// real places: the elevation data for each is in terrain.js
const PLACES=[
 {k:'la',n:'San Gabriel foothills',c:'California, USA',at:[34.3,-118.3],set:'urban',home:[[6,17],[53,36]],ve:1},
 {k:'tenn',n:'Cumberland Mountains',c:'Tennessee, USA',at:[36.6,-84.3],set:'rural',ve:1.5},
 {k:'helens',n:'Mount St. Helens',c:'Washington, USA',at:[46.15,-122.2],set:'forest',ve:1},
 {k:'utah',n:'Green River',c:'Utah, USA',at:[38.9,-110.3],set:'desert',ve:2.2},
 {k:'svalbard',n:'Svalbard',c:'Norway',at:[78.05,16],set:'arctic',ve:1.1},
 {k:'taal',n:'Batangas coast',c:'Philippines',at:[13.8,120.9],set:'tropical',home:[[25,7],[52,33]],ve:1.6,sea:1},
 {k:'tibet',n:'Tibetan Plateau',c:'high mountains',at:[30.9,85.2],set:'arctic',ve:1.3}
];
const SETS={urban:'Urban',rural:'Rural',forest:'Forest',arctic:'Arctic',desert:'Desert',tropical:'Tropical'};
const facing=s=>Math.atan2(HOME[1-s][1]-HOME[s][1],HOME[1-s][0]-HOME[s][0]);
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const noise2=(x,y,s=1)=>{const h=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263)+s*1274126177|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
// ground height in world units (8 map pixels = 1 unit) at a map pixel
function hAt(px,py){const x=Math.max(0,Math.min(255.999,px/8)),y=Math.max(0,Math.min(175.999,py/8)),i=x|0,j=y|0,u=x-i,v=y-j,k=j*257+i;return(HG[k]*(1-u)+HG[k+1]*u)*(1-v)+(HG[k+257]*(1-u)+HG[k+258]*u)*v}
function flatten(cx,cy,r0,r1,h){for(let j=0;j<177;j++)for(let i=0;i<257;i++){const d=Math.hypot(i-cx,j-cy);if(d>=r1)continue;let w=d<=r0?1:1-(d-r0)/(r1-r0);w=w*w*(3-2*w);const k=j*257+i;HG[k]=HG[k]*(1-w)+h*w}}
// level the ground under a building
function levelFor(b){const d=B[b.k],x0=b.tx*4,y0=b.ty*4,x1=x0+d.w*4,y1=y0+d.h*4;let h=0,n=0;for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){h+=HG[j*257+i];n++}h/=n;
  for(let j=Math.max(0,y0-4);j<=Math.min(176,y1+4);j++)for(let i=Math.max(0,x0-4);i<=Math.min(256,x1+4);i++){const q=Math.max(x0-i,i-x1,y0-j,j-y1,0);if(q>=4)continue;const w=1-q/4,k=j*257+i;HG[k]=HG[k]*(1-w)+h*w}View.groundChanged()}
const demCache={};
function dem(k){if(demCache[k])return demCache[k];const s=atob(DEM[k].z),a=new Float32Array(257*177);for(let i=0;i<a.length;i++)a[i]=(s.charCodeAt(i*2)|s.charCodeAt(i*2+1)<<8)/65535;return demCache[k]=a}
// ground types: 0 open, 1 too steep or rock, 2 water, 3 trees, 5 houses
function makeMap(m,set){
  const p=PLACES[m],D=DEM[p.k],z=dem(p.k),sc=(D.hi-D.lo)*256/(D.km*1000)*p.ve;HOME=p.home||[[7,34],[54,7]];
  for(let t=0;t<14;t++){
    const R=rng(77+m*13+t*7),ore=new Array(N).fill(0);ter=new Uint8Array(N);roads=new Uint8Array(N);lots=[];plots=[];
    for(let i=0;i<z.length;i++)HG[i]=z[i]*sc;
    SEA=p.sea?.25:null;const wet=(x,y)=>{if(SEA===null)return false;let n=0;for(let b=0;b<5;b++)for(let a=0;a<5;a++)if(z[(y*4+b)*257+x*4+a]*(D.hi-D.lo)<1.2)n++;return n>9};
    if(p.sea)for(let i=0;i<z.length;i++)if(z[i]*(D.hi-D.lo)<1.2)HG[i]=-1.6;
    for(const[hx,hy]of HOME){const cx=(hx+1.5)*4,cy=(hy+1.5)*4;let h=0,n=0;for(let j=-16;j<=16;j+=4)for(let i=-16;i<=16;i+=4){const X=cx+i,Y=cy+j;if(X>=0&&Y>=0&&X<257&&Y<177){h+=HG[(Y|0)*257+(X|0)];n++}}flatten(cx,cy,24,44,Math.max(h/n,SEA===null?-9:1.2))}
    const th=.42+t*.07;
    const dH=(x,y)=>Math.min(...HOME.map(([a,b])=>Math.hypot(x-a-1,y-b-1)));
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){let g2=0;for(let b=0;b<4;b++)for(let a=0;a<4;a++){const k=(y*4+b)*257+x*4+a;g2+=Math.hypot(HG[k+1]-HG[k],HG[k+257]-HG[k])}const i=y*MW+x;if(wet(x,y)&&dH(x,y)>6)ter[i]=2;else if(g2/16>th&&dH(x,y)>8)ter[i]=1}
    // ore: two fields by each base, then neutral ones
    const spots=[],find=(cx,cy,r0,r1)=>{let b=null,bv=1e9;for(let y=3;y<MH-3;y++)for(let x=3;x<MW-3;x++){const d=Math.hypot(x-cx,y-cy);if(d<r0||d>r1||spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<8)||dH(x,y)<8.5)continue;let v=R()*.8;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)if(ter[(y+j)*MW+x+i])v++;if(v<bv){bv=v;b=[x,y]}}if(b)spots.push(b);return b};
    const put=(c,r,a)=>{if(!c)return;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const X=c[0]+x,Y=c[1]+y;if(!inM(X,Y)||Math.hypot(x,y)>r+R()*.8-.4)continue;const i=Y*MW+X;if(ter[i]===2)continue;ter[i]=0;ore[i]=a}};
    for(const h of HOME){put(find(h[0]+1,h[1]+1,9.5,12.5),3,420);put(find(h[0]+1,h[1]+1,10,15),2,420)}
    put(find(MW/2,MH/2,0,8),3,560);put(find(MW*.3,MH*.25,0,14),3,560);put(find(MW*.72,MH*.75,0,14),3,560);
    const dO=(x,y)=>Math.min(...spots.map(s=>Math.hypot(x-s[0],y-s[1]))),open=(x,y)=>inM(x,y)&&!ter[y*MW+x]&&dH(x,y)>9&&dO(x,y)>4.4;
    const trees=(d,sz,sd)=>{for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(open(x,y)&&!roads[y*MW+x]&&noise2(x/sz,y/sz,sd)*.75+noise2(x/2,y/2,sd+1)*.25>1-d&&t<11)ter[y*MW+x]=3};
    if(set==='urban'){
      const blocks=new Set();for(let b=-1;b<9;b++)for(let a=-1;a<11;a++){let n=0;for(let j=0;j<4;j++)for(let i=0;i<5;i++)if(open(a*6+3+i,b*5+2+j))n++;if(n>12&&noise2(a/2.2,b/2.2,5)>.24)blocks.add(a+','+b)}
      const inB=(x,y)=>blocks.has(Math.floor((x-3)/6)+','+Math.floor((y-2)/5));
      for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(open(x,y)&&(x%6===2||y%5===1)&&(inB(x-1,y)||inB(x+1,y)||inB(x,y-1)||inB(x,y+1)||inB(x-1,y-1)||inB(x+1,y+1)||inB(x-1,y+1)||inB(x+1,y-1)))roads[y*MW+x]=1;
      for(let i=MW+1;i<N-MW-1;i++)if(roads[i]&&roads[i-1]+roads[i+1]+roads[i-MW]+roads[i+MW]===0)roads[i]=0;
      for(let y=0;y<MH;y+=1)for(let x=0;x<MW;x+=1)if(x%6!==2&&y%5!==1&&open(x,y)&&inB(x,y)){if(t>9)continue;if(R()<.8-t*.05){ter[y*MW+x]=5;lots.push([x,y,Math.pow(noise2(x/9,y/9,9),2.2)*9+1.6+R()*1.6,R()])}}
      trees(.2,4,20)}
    if(set==='rural'){
      for(let y=0;y<MH;y+=1)for(let x=0;x<MW;x+=1)if(open(x,y)&&(Math.abs(y-(22+Math.sin(x/7)*5))<.6||Math.abs(x-(30+Math.sin(y/6)*4))<.6))roads[y*MW+x]=2;
      for(let y=1;y<MH-5;y+=6)for(let x=1;x<MW-7;x+=8){let ok=0;for(let b=0;b<5;b++)for(let a=0;a<7;a++)if(!ter[(y+b)*MW+x+a])ok++;if(ok>30&&R()<.8)plots.push([x,y,7,5,R()*4|0,R()]);if(ok>24&&R()<.35&&open(x+3,y+5)&&!roads[(y+5)*MW+x+3]){ter[(y+5)*MW+x+3]=5;lots.push([x+3,y+5,1.8,R()])}
        for(let a=0;a<8;a++)if(R()<.5&&open(x+a,y+5)&&!roads[(y+5)*MW+x+a])ter[(y+5)*MW+x+a]=3}
      trees(.24,6,31)}
    if(set==='forest')trees(.47,7,42);if(set==='tropical'){trees(.43,6,52);for(let i=0;i<14;i++){const x=R()*MW|0,y=R()*MH|0;if(open(x,y)){ter[y*MW+x]=5;lots.push([x,y,1.3,R()])}}}
    if(set==='arctic')trees(.17,5,62);if(set==='desert')trees(.15,3,72);
    for(let i=0;i<N;i++)blk[i]=ter[i]?1:0;fields.clear();
    const f=field('chk',[TI2(HOME[0])]);let bad=f[TI2(HOME[1])]>=1e9;for(const s of spots)if(f[s[1]*MW+s[0]]>=1e9)bad=true;fields.clear();
    if(!bad||t===13)return ore;
  }
}
const TI2=h=>(h[1]+4)*MW+h[0];
function reblock(){for(let i=0;i<N;i++)blk[i]=ter[i]?1:0;for(const b of g.blds){const d=B[b.k];for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++)blk[(b.ty+y)*MW+b.tx+x]=1}fields.clear()}
// distance to a goal from every tile, shared by all units going there
function field(key,goals){
  let f=fields.get(key);if(f)return f;
  f=new Int32Array(N).fill(1e9);const q=[[],[],[],[],[],[],[],[]];
  for(const i of goals){f[i]=0;q[0].push(i)}
  for(let c=0,empty=0;empty<9;c++){const l=q[c&7];if(!l.length){empty++;continue}empty=0;
    for(let n=0;n<l.length;n++){const i=l[n];if(f[i]!==c)continue;const x=i%MW,y=i/MW|0;
      for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy||!inM(x+dx,y+dy))continue;const j=i+dy*MW+dx;if(blk[j])continue;if(dx&&dy&&(blk[i+dx]||blk[i+dy*MW]))continue;const v=c+(dx&&dy?7:5);if(v<f[j]){f[j]=v;q[v&7].push(j)}}}
    l.length=0}
  if(fields.size>90)fields.delete(fields.keys().next().value);
  fields.set(key,f);return f;
}
function freeTile(tx,ty,ok=i=>!blk[i]){
  for(let r=0;r<20;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.max(Math.abs(x),Math.abs(y))===r&&inM(tx+x,ty+y)&&ok((ty+y)*MW+tx+x))return[tx+x,ty+y];
  return[tx,ty];
}
function clear(x0,y0,x1,y1,w){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/10)||1,px=-(y1-y0)/d*w,py=(x1-x0)/d*w;
  for(let i=1;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;if(blk[TI(x+px,y+py)]||blk[TI(x-px,y-py)])return false}return true}

/* ---------- state ---------- */
const mid=e=>isB(e)?[(e.tx+B[e.k].w/2)*TS,(e.ty+B[e.k].h/2)*TS]:[e.x,e.y];
function dist(x,y,e){if(!isB(e))return Math.hypot(e.x-x,e.y-y);const d=B[e.k];return Math.hypot(Math.max(e.tx*TS-x,0,x-(e.tx+d.w)*TS),Math.max(e.ty*TS-y,0,y-(e.ty+d.h)*TS))}
function addU(k,s,x,y){const u={id:g.id++,k,s,x,y,hp:U[k].hp,max:U[k].hp,dir:facing(s),td:facing(s),cd:0,sc:Math.random()*.4,o:k==='harv'?{t:'harv'}:null,tg:0,load:0,w:0,stk:0,fl:0};g.units.push(u);ids.set(u.id,u);return u}
function addB(k,s,tx,ty,instant){
  const b={id:g.id++,k,s,tx,ty,hp:B[k].hp,max:B[k].hp,born:instant?1:0,cd:0,td:facing(s),sc:0,tg:0,fl:0,rep:0,ral:null};g.blds.push(b);ids.set(b.id,b);levelFor(b);reblock();
  for(const u of g.units)if(blk[TI(u.x,u.y)]&&!flies(u)){const[a,c]=freeTile(u.x/TS|0,u.y/TS|0);u.x=(a+.5)*TS;u.y=(c+.5)*TS}
  if(k==='refinery'){const[x,y]=freeTile(tx+1,ty+2);addU('harv',s,(x+.5)*TS,(y+.5)*TS)}
  return b;
}
function newGame(m,d,demo,set,lv){
  const L=lv?LEVELS[lv-1]:null;if(L){m=L.m;d=9+lv;set=L.set}
  set=set||PLACES[m].set;
  sel.clear();groups={};ids.clear();mode=null;ctl=null;swap=0;View.free();
  g={v:3,m,set,d,demo:!!demo,t:0,id:1,lv:lv||0,bl:0,prep:!demo,cr:L?[L.cr,L.fcr]:[demo?3500:8000,[2500,4000,6000][demo?0:d]],units:[],blds:[],shots:[],bombs:[],planes:[],seen:new Array(N).fill(0),
    q:[{b:[],i:[],v:[]},{b:[],i:[],v:[]}],pr:[{b:0,i:0,v:0},{b:0,i:0,v:0}],air:[STRIKE,STRIKE],ai:[{},{}],over:0,lost:0,kill:0,ping:null};
  g.ore=makeMap(m,set);g.ore0=g.ore.slice();
  for(const s of[0,1]){const[x,y]=HOME[s];if(s||!L||!L.nobase)addB('hq',s,x,y,1);g.ai[s]={wave:DIFF[d].first,n:0,def:0,th:s*.5};if(L)continue;
    const a=facing(s),at=(q,r)=>[(x+1.5+Math.cos(a+q)*r)*TS,(y+1.5+Math.sin(a+q)*r)*TS];for(let i=0;i<3;i++)addU('rifle',s,...at(.35+i*.2,3.6));addU('buggy',s,...at(-.3,4))}
  if(L){
    for(const s of[0,1]){for(const k of(s?L.fbase:L.base)||[]){const p=spot(k,s);if(p)addB(k,s,...p,1)}
      const h=HOME[s],a=facing(s),l=(s?L.farmy:L.army)||[];l.forEach((k,i)=>{const w=Math.ceil(Math.sqrt(l.length)),q=(i%w-(w-1)/2)*1.7,r=6+(i/w|0)*1.6,X=(h[0]+1.5+Math.cos(a)*r-Math.sin(a)*q)|0,Y=(h[1]+1.5+Math.sin(a)*r+Math.cos(a)*q)|0,[x,y]=freeTile(Math.max(1,Math.min(MW-2,X)),Math.max(1,Math.min(MH-2,Y)));addU(k,s,(x+.5)*TS,(y+.5)*TS)})}}
  else if(!demo){ // the enemy base is already standing when you arrive
    for(const k of['power','refinery','barracks','factory',...Array([2,4,6][d]).fill('turret'),'power']){const p=spot(k,1);if(p)addB(k,1,...p,1)}
    const h=HOME[1];['rifle','rocket','rifle','tank','rocket','rocket','tank','rifle','tank','heavy'].slice(0,[3,6,10][d]).forEach((k,i)=>{const[x,y]=freeTile(h[0]+1+Math.round(Math.cos(facing(1))*6)+i%4-2,h[1]+1+Math.round(Math.sin(facing(1))*6)+(i/4|0));addU(k,1,(x+.5)*TS,(y+.5)*TS)})}
  look();View.newMap();
  if(!demo&&innerWidth>620)whole(true);else home(demo?1:0);
}
const has=(s,k)=>g.blds.filter(b=>b.s===s&&b.k===k).length;
const power=s=>{let a=0,u=0;for(const b of g.blds)if(b.s===s){const p=B[b.k].pw;p>0?a+=p*(.4+.6*b.hp/b.max):u-=p}return[Math.round(a),u]};
const low=s=>{const[a,u]=power(s);return u>a};
const LVL=()=>g&&g.lv?LEVELS[g.lv-1]:null;
// what each side may use: everything in a single battle, a growing list in the campaign
const tech=(s,k)=>{const l=LVL();return !l||(s?l.foe:l.tech).includes(k)};
const can=(s,k)=>tech(s,k)&&(U[k]||B[k]).req.every(r=>has(s,r));
function canPlace(k,s,tx,ty){
  const d=B[k];let nearB=false;
  for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++){const X=tx+x,Y=ty+y,i=Y*MW+X;if(!inM(X,Y)||blk[i]||ter[i]===4||g.ore[i]>0||(!s&&!g.demo&&!g.seen[i]))return false}
  for(const b of g.blds){const e=B[b.k],gx=Math.max(b.tx-tx-d.w,tx-b.tx-e.w),gy=Math.max(b.ty-ty-d.h,ty-b.ty-e.h),gap=Math.max(gx,gy);
    if(gap<1&&k!=='turret'&&b.k!=='turret')return false; // leave a lane between buildings
    if(b.s===s&&gap<=5)nearB=true}
  return nearB;
}

/* ---------- simulation ---------- */
function step(dt){
  if(g.over||g.prep)return;g.t+=dt;
  for(const s of[0,1]){if(s||g.demo)think(s,dt);produce(s,dt);if(has(s,'airbase')&&!low(s))g.air[s]=Math.max(0,g.air[s]-dt)}
  for(const u of g.units)unit(u,dt);
  separate();
  for(const b of g.blds){
    b.born=Math.min(1,b.born+dt*1.6);b.fl=Math.max(0,b.fl-dt);
    if(b.rep){const c=dt*B[b.k].hp*.03;if(b.hp>=b.max)b.rep=0;else if(g.cr[b.s]>c*.5){g.cr[b.s]-=c*.5;b.hp=Math.min(b.max,b.hp+c)}}
    if(b.k==='turret'&&b.born>=1&&!low(b.s)){b.cd-=dt;b.sc-=dt;if(b.sc<=0){b.sc=.3;b.tg=scan(b,B.turret.r*TS)?.id||0}const e=ids.get(b.tg);if(e&&e.hp>0&&reach(b,e)){aim(b,e,dt)&&fire(b,e)}else b.tg=0}
  }
  for(const p of g.shots){p.t+=dt/p.dur;const e=ids.get(p.e);if(p.kind!=='lob'&&e&&e.hp>0&&!isB(e)){p.x1=e.x;p.y1=e.y}
    if(p.t>=1){if(p.kind==='lob'){blast(p.x1,p.y1,46,p.d,p.vs,p.s,p.src);boom(p.x1,p.y1,30)}else{if(e)hurt(e,p.d*p.vs[armor(e)],p.src);else if(p.sp)blast(p.x1,p.y1,p.sp,p.d*.85,p.vs,p.s,p.src);boom(p.x1,p.y1,p.kind==='rocket'?13:15)}}}
  g.shots=g.shots.filter(p=>p.t<1);
  for(const p of g.planes)p.t+=dt;g.planes=g.planes.filter(p=>p.t<5);
  for(const b of g.bombs){b.t-=dt;if(b.t<=0){blast(b.x,b.y,58,b.d||130,[1,1,1.3],b.s,b.src||0);boom(b.x,b.y,42);shake=calm?0:.3}}g.bombs=g.bombs.filter(b=>b.t>0);
  let dead=false;
  for(const u of g.units)if(u.hp<=0){dead=true;ids.delete(u.id);sel.delete(u.id);u.s?g.kill++:g.lost++;if(U[u.k].cat==='v'){boom(u.x,u.y,u.k==='heavy'||u.k==='b52'?40:28,alt(u));scorch(u.x,u.y,18);View.wreck(u)}else View.fall(u)}
  if(dead)g.units=g.units.filter(u=>u.hp>0);
  const db=g.blds.filter(b=>b.hp<=0);
  if(db.length){for(const b of db){ids.delete(b.id);sel.delete(b.id);const d=B[b.k];for(let i=0;i<d.w*d.h*2;i++)boom((b.tx+Math.random()*d.w)*TS,(b.ty+Math.random()*d.h)*TS,26);scorch(...mid(b),d.w*20);shake=calm?0:.4;if(!b.s&&!g.demo){g.bl++;say(B[b.k].n+' lost')}}
    g.blds=g.blds.filter(b=>b.hp>0);reblock();
    judge()}
  g.lt=(g.lt||0)-dt;if(g.lt<=0){g.lt=.25;look();regrow();if(g.lv)judge()}
}
// has anyone won yet?
function judge(){
  if(g.over)return;const L=LVL(),alive=s=>g.blds.some(b=>b.s===s);let w=0;
  if(!L||L.goal.t==='destroy')w=alive(1)?0:1;else if(progress()>=1||!alive(1)&&L.goal.t!=='earn')w=1;
  if(!w&&(L&&L.nobase?!g.units.some(u=>!u.s&&U[u.k].d):!alive(0)))w=-1;
  if(w){g.over=w;const G=g;setTimeout(()=>{if(g===G)g.demo?demo():finish()},1800)}
}
function progress(){const G=LVL().goal;return G.t==='survive'?g.t/G.n:G.t==='earn'?g.cr[0]/G.n:G.t==='kill'?g.kill/G.n:G.t==='target'?(g.blds.some(b=>b.s&&b.k===G.k)?0:1):0}
function regrow(){for(let n=0;n<4;n++){const i=Math.random()*N|0;if(g.ore0[i]&&g.ore[i]<g.ore0[i])g.ore[i]=Math.min(g.ore0[i],g.ore[i]+25)}}
// before the battle starts only the harvesters work
function setup(dt){for(const u of g.units)if(u.k==='harv')unit(u,dt);else if(U[u.k].jet)fly(u,dt,1);else if(ctl&&ctl.id===u.id)drive(u,dt);separate();g.lt=(g.lt||0)-dt;if(g.lt<=0){g.lt=.25;regrow()}}
function look(){
  vis.fill(1);g.seen.fill(1)}
// no fog: the whole map is always visible
const seenE=e=>{if(!e.s||g.demo)return true;if(!isB(e))return !!vis[TI(e.x,e.y)];const d=B[e.k];for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++)if(vis[(e.ty+y)*MW+e.tx+x])return true;return false};
const reach=(a,e)=>{const[x,y]=mid(a);return dist(x,y,e)<=def(a).r*TS+(isB(e)?4:0)};
function scan(a,R,at){const[x,y]=at||mid(a);let best=null,bv=1e9;const w=def(a).vs;
  for(const e of g.units)if(e.s!==a.s&&e.hp>0){if(flies(e)&&!def(a).aa)continue;const d=Math.hypot(e.x-x,e.y-y);if(d>R||!a.s&&!vis[TI(e.x,e.y)])continue;const v=d/(.4+w[armor(e)]*(flies(e)?(def(a).va||1)*1.4:1))*(U[e.k].d?1:1.5);if(v<bv){bv=v;best=e}}
  if(!isB(a)||a.k==='turret')for(const e of g.blds)if(e.s!==a.s&&e.hp>0){const d=dist(x,y,e);if(d>R||!seenE(e))continue;const v=(d+30)*(e.k==='turret'?1.2:3)/(.4+w[2]);if(v<bv){bv=v;best=e}}
  return best}
const turn=(a,b,m)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+Math.max(-m,Math.min(m,d))},off=(a,b)=>Math.abs(turn(0,a-b,9));
function aim(a,e,dt){const[x,y]=mid(a),[ex,ey]=mid(e),q=Math.atan2(ey-y,ex-x);a.td=turn(a.td,q,dt*(U[a.k]?.cat==='i'?20:5));if(a.k==='arty'||flies(a))a.dir=turn(a.dir,q,dt*3),a.td=flies(a)?a.td:a.dir;if(U[a.k]?.cat==='i')a.dir=a.td;return off(a.td,q)<.15}
const SPOT={k:'rifle',l:1}; // stands in for the ground when a shot has no target
// jets are hard to hit without proper anti-air weapons
const skyHit=(d,e)=>flies(e)?d.va||(U[e.k].jet?.34:1):1;
function fire(a,e,pt){
  if(a.cd>0)return;const d=def(a);a.cd=d.cd*(.93+Math.random()*.14);a.fl=.12;
  const[x,y]=mid(a),L={gun:12,rocket:10,shell:isB(a)?20:a.k==='heavy'?32:24,lob:30,salvo:6}[d.shot],x0=x+Math.cos(a.td)*L,y0=y+Math.sin(a.td)*L-(isB(a)?8:0);let[x1,y1]=e?mid(e):pt;
  if(e&&isB(e)){const b=B[e.k];x1+=(Math.random()-.5)*b.w*16;y1+=(Math.random()-.5)*b.h*16}
  if(d.shot==='gun'){if(e)hurt(e,d.d*d.vs[armor(e)]*skyHit(d,e),a.id);View.tracer(a,x0,y0,e||SPOT,x1+(Math.random()-.5)*8,y1+(Math.random()-.5)*8);if(!e||armor(e))View.spark(x1,y1)}
  else if(d.shot==='salvo'){for(let i=0;i<6;i++){const X=x1+(Math.random()-.5)*96,Y=y1+(Math.random()-.5)*96;g.shots.push({kind:'lob',trail:1,x0,y0,x1:X,y1:Y,t:-i*.16,dur:Math.max(.7,Math.hypot(X-x0,Y-y0)/300),d:d.d,vs:d.vs,e:0,s:a.s,src:a.id})}}
  else{if(d.shot==='lob'){x1+=(Math.random()-.5)*30;y1+=(Math.random()-.5)*30}const D=Math.hypot(x1-x0,y1-y0);g.shots.push({kind:d.shot,x0,y0,x1,y1,t:0,dur:Math.max(.08,D/(d.shot==='shell'?620:d.shot==='rocket'?270:230)),d:d.d*(e?skyHit(d,e):1),vs:d.vs,e:e?e.id:0,sp:e?0:40,s:a.s,src:a.id,a0:alt(a),a1:e?alt(e):0})}
  View.muzzle(a,d.shot,x0,y0);if(d.shot==='salvo')for(let i=0;i<6;i++)setTimeout(()=>sfxAt('rocket',x,y,.8),i*160);else sfxAt(d.shot==='rocket'?'rocket':GUNS[a.k]||'mg',x,y,a.k==='rifle'?.55:.75);
}
function hurt(e,d,src){
  if(e.hp<=0)return;if(!e.s&&!g.demo)d*=DIFF[g.d].pow;if(ctl){if(src===ctl.id)d*=2.2;if(e.id===ctl.id){d*=.26;ctl.hit=g.t}}e.hp-=d;const a=ids.get(src);
  if(!e.s&&!g.demo){if(!g.ping||g.t-g.ping.t>12){if(isB(e)||e.k==='harv'){const[x,y]=mid(e);g.ping={x,y,t:g.t};say(isB(e)?'Your base is under attack':'Harvester under attack');sfx('alarm')}}}
  if((e.s||g.demo)&&a&&(isB(e)||e.k==='harv')&&g.t>(g.ai[e.s].def||0)){g.ai[e.s].def=g.t+4;const[x,y]=mid(a);for(const u of g.units)if(u.s===e.s&&U[u.k].d&&!u.o&&Math.hypot(u.x-x,u.y-y)<900)u.o={t:'am',x,y}}
  if(a&&!isB(e)&&U[e.k].d&&!e.o&&!e.tg&&seenE(a)&&(!flies(a)||U[e.k].aa)&&!U[e.k].jet)e.o={t:'atk',e:a.id,auto:1,bx:e.x,by:e.y};
}
function blast(x,y,r,d,vs,s,src){for(const l of[g.units,g.blds])for(const e of l)if(e.s!==s&&!flies(e)){const q=dist(x,y,e);if(q<r)hurt(e,d*vs[armor(e)]*(1-q/r*.6),src)}scorch(x,y,9)}
function go(u,x,y,key,goals,dt){ // returns true on arrival
  const d=U[u.k],D=Math.hypot(x-u.x,y-u.y);if(!goals&&D<5)return true;
  if(d.air){const a=Math.atan2(y-u.y,x-u.x),D2=isFinite(D)?D:0,m=Math.min(d.sp*dt*Math.max(.15,1-off(u.dir,a)*.7),D2);u.dir=turn(u.dir,a,dt*3);u.x=Math.max(8,Math.min(PW-8,u.x+Math.cos(a)*m));u.y=Math.max(8,Math.min(PH-8,u.y+Math.sin(a)*m));u.w+=m;u.mv=.2;return D2<6}
  let tx=x,ty=y;
  if(goals||!clear(u.x,u.y,x,y,d.rad*.7)){
    const f=field(key,goals||[TI(x,y)]);let i=TI(u.x,u.y),ok=0;
    if(blk[i]){const[a,b]=freeTile(u.x/TS|0,u.y/TS|0);tx=(a+.5)*TS;ty=(b+.5)*TS;ok=1}
    else for(let n=0;n<5;n++){let bi=-1,bv=f[i];const X=i%MW,Y=i/MW|0;
      for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&inM(X+a,Y+b)){const j=i+b*MW+a;if(f[j]<bv&&!(blk[j]&&f[j])&&!(a&&b&&(blk[i+a]||blk[i+b*MW]))){bv=f[j];bi=j}}
      if(bi<0)break;const cx=(bi%MW+.5)*TS,cy=((bi/MW|0)+.5)*TS;if(n&&(blk[bi]||!clear(u.x,u.y,cx,cy,d.rad*.7)))break;tx=cx;ty=cy;ok=1;i=bi}
    if(!ok)return true;
  }
  const a=Math.atan2(ty-u.y,tx-u.x);let v=d.sp*dt;
  if(d.cat==='i'){u.dir=turn(u.dir,a,dt*12)}else{u.dir=turn(u.dir,a,dt*4.5);v*=Math.max(u.k==='harv'?.3:0,1-off(u.dir,a)*1.1)}
  const m=Math.min(v,Math.hypot(tx-u.x,ty-u.y)),h=d.cat==='i'?a:u.dir,nx=u.x+Math.cos(h)*m,ny=u.y+Math.sin(h)*m;
  const px=u.lx??u.x,py=u.ly??u.y;u.stt=(u.stt||0)+dt;
  if(u.stt>.8){const mv=Math.hypot(u.x-px,u.y-py);u.stk=mv<d.sp*.2?u.stk+1:0;u.lx=u.x;u.ly=u.y;u.stt=0}
  if(!blk[TI(nx,ny)]||blk[TI(u.x,u.y)]){u.x=nx;u.y=ny}else if(!blk[TI(nx,u.y)])u.x=nx;else if(!blk[TI(u.x,ny)])u.y=ny;
  u.w+=m;u.mv=.12;
  if(!goals&&u.stk>=2&&D<130){u.stk=0;return true}
  return false;
}
const goalsB=b=>{const d=B[b.k],l=[];for(let y=0;y<d.h;y++)for(let x=0;x<d.w;x++)l.push((b.ty+y)*MW+b.tx+x);return l};
function chase(u,e,dt){return isB(e)?go(u,...mid(e),'b'+e.id,goalsB(e),dt):go(u,e.x,e.y,'t'+TI(e.x,e.y),null,dt)}
function unit(u,dt){
  const d=U[u.k];u.cd-=dt;u.fl=Math.max(0,u.fl-dt);u.mv=Math.max(0,(u.mv||0)-dt);
  if(ctl&&ctl.id===u.id)return drive(u,dt);
  if(u.k==='harv')return harvest(u,dt);
  if(d.jet)return fly(u,dt);
  const o=u.o;
  if(d.heal){
    u.sc-=dt;if(u.sc<=0){u.sc=.4;let b=null;for(const f of g.units)if(f.s===u.s&&f!==u&&U[f.k].cat===d.heal&&!U[f.k].jet&&f.hp<f.max&&Math.hypot(f.x-u.x,f.y-u.y)<(o?d.r:7)*TS&&(!b||f.hp<b.hp))b=f;u.tg=b?.id||0}
    const f=ids.get(u.tg);if(f&&f.hp<f.max&&u.cd<=0&&Math.hypot(f.x-u.x,f.y-u.y)<d.r*TS){u.cd=d.cd;f.hp=Math.min(f.max,f.hp+d.mend);View.heal(f.x,f.y)}
    if(o){if(o.t==='atk'){u.o=null}else if(go(u,o.x,o.y,'t'+TI(o.x,o.y),null,dt))u.o=null}else if(f&&Math.hypot(f.x-u.x,f.y-u.y)>d.r*TS*.8)go(u,f.x,f.y,'t'+TI(f.x,f.y),null,dt);return}
  if(o&&o.t==='atk'){
    const e=ids.get(o.e);
    if(!e||e.hp<=0||(!u.s&&!isB(e)&&!seenE(e))||(o.auto&&Math.hypot(u.x-o.bx,u.y-o.by)>260)){u.o=null;u.tg=0;return}
    if(reach(u,e)){aim(u,e,dt)&&fire(u,e)}else{chase(u,e,dt);rest(u,dt)}return}
  u.sc-=dt;let e=ids.get(u.tg);
  if(u.sc<=0||e&&e.hp<=0){u.sc=.35;e=scan(u,(o&&o.t==='mv'?d.r:Math.max(d.r,d.see)+1)*TS);u.tg=e?.id||0}
  if(o&&o.t==='mv'){if(e&&u.k!=='arty'&&u.k!=='himars'&&reach(u,e)){aim2(u,e,dt)&&fire(u,e)}else rest(u,dt);if(go(u,o.x,o.y,'t'+TI(o.x,o.y),null,dt))u.o=null;return}
  if(e){if(reach(u,e)){aim(u,e,dt)&&fire(u,e);return}if(o||dist(u.x,u.y,e)<(d.r+1.6)*TS){chase(u,e,dt);rest(u,dt);return}}
  rest(u,dt);if(o&&go(u,o.x,o.y,'t'+TI(o.x,o.y),null,dt))u.o=null;
}
function bombs(u){const d=U[u.k];u.cd=d.cd;for(let i=0;i<12;i++)g.bombs.push({x:u.x+Math.cos(u.dir)*(i*19-52)+(Math.random()-.5)*26,y:u.y+Math.sin(u.dir)*(i*19-52)+(Math.random()-.5)*26,t:.5+i*.07,s:u.s,d:d.d,src:u.id})}

/* ---------- fighting as one unit ---------- */
// ctl holds what the player is doing with the unit they took over: mx,my = move, sx,sy = pointer on screen, fire = trigger held
let ctl=null,role='cmd',swap=0;
const fighter=u=>u&&!u.s&&!isB(u)&&U[u.k].d>0&&u.hp>0;
function drive(u,dt){
  const d=U[u.k];u.o=null;u.tg=0;
  if(g.t-(ctl.hit??-9)>4&&u.hp>0&&u.hp<u.max)u.hp=Math.min(u.max,u.hp+u.max*.035*dt); // catches its breath out of trouble
  const m=Math.hypot(ctl.mx,ctl.my),ang=Math.atan2(ctl.my,ctl.mx),ax=ctl.ax??u.x+Math.cos(u.dir)*90,ay=ctl.ay??u.y+Math.sin(u.dir)*90,q=Math.atan2(ay-u.y,ax-u.x),aimD=Math.hypot(ax-u.x,ay-u.y);
  if(d.jet){
    const Rt=d.sp/(d.tr*1.25);if(aimD<Rt*.5)ctl.ext=1;else if(aimD>Rt*1.9)ctl.ext=0; // too close to turn onto the target: fly past, then come round
    let want=m>.2?ang:ctl.ext?u.dir:q;if(u.x<50&&Math.cos(u.dir)<0||u.x>PW-50&&Math.cos(u.dir)>0||u.y<50&&Math.sin(u.dir)<0||u.y>PH-50&&Math.sin(u.dir)>0)want=Math.atan2(PH/2-u.y,PW/2-u.x);
    const r=d.tr*1.25*dt,n=turn(u.dir,want,r);u.bk=(u.bk||0)+((n-u.dir)/(r||1)*.75-(u.bk||0))*Math.min(1,dt*4);u.dir=n;u.td=off(q,n)<.55?q:n;u.x=Math.max(10,Math.min(PW-10,u.x+Math.cos(n)*d.sp*dt));u.y=Math.max(10,Math.min(PH-10,u.y+Math.sin(n)*d.sp*dt));u.hx=u.x;u.hy=u.y;u.mv=.2;u.w+=d.sp*dt}
  else{
    if(d.cat==='i')u.td=u.dir=q;else if(d.air){u.dir=turn(u.dir,q,dt*3.4);u.td=turn(u.td,q,dt*7)}else u.td=turn(u.td,q,dt*(u.k==='arty'?2.6:5.5));
    if(m>.15){let v=d.sp*(d.cat==='i'?1.45:1.15)*Math.min(1,m)*dt,h=ang;if(d.cat==='v'&&!d.air){u.dir=turn(u.dir,ang,dt*4);h=u.dir;v*=Math.max(0,1-off(u.dir,ang)*.9)}
      const nx=Math.max(8,Math.min(PW-8,u.x+Math.cos(h)*v)),ny=Math.max(8,Math.min(PH-8,u.y+Math.sin(h)*v));
      if(d.air||!blk[TI(nx,ny)]){u.x=nx;u.y=ny}else if(!blk[TI(nx,u.y)])u.x=nx;else if(!blk[TI(u.x,ny)])u.y=ny;u.w+=v;u.mv=.12}
    if(!d.air&&blk[TI(u.x,u.y)]){const[a,b]=freeTile(u.x/TS|0,u.y/TS|0);u.x=(a+.5)*TS;u.y=(b+.5)*TS}}
  if(ctl.fire&&!g.prep&&u.cd<=0)shoot(u,q,aimD,ax,ay);
}
function shoot(u,q,aimD,ax,ay){
  const d=U[u.k];if(d.shot==='bombs'){if(aimD<75)bombs(u);return}if(off(u.td,q)>.22)return;
  const R=d.r*TS*1.15,hits=e=>e.s&&e.hp>0&&(!flies(e)||d.aa);
  // what the pointer is on comes first, then the first enemy in the line of fire
  let e=ctl.over&&ids.get(ctl.over);if(e&&!(hits(e)&&dist(u.x,u.y,e)<=R))e=null;
  if(!e&&d.shot!=='lob'&&d.shot!=='salvo'){let bt=d.shot==='gun'?R:Math.min(R,aimD+26);const c=Math.cos(q),s=Math.sin(q);
    for(const f of g.units)if(hits(f)){const x=f.x-u.x,y=f.y-u.y,t=x*c+y*s;if(t>0&&t<bt&&Math.abs(y*c-x*s)<U[f.k].rad+(flies(f)?18:7)){bt=t;e=f}}
    for(const b of g.blds)if(b.s)for(let t=10;t<bt;t+=12)if(dist(u.x+c*t,u.y+s*t,b)<2){bt=t;e=b;break}}
  const L=Math.min(R,d.shot==='gun'?R:Math.max(40,aimD));fire(u,e,[u.x+Math.cos(q)*L,u.y+Math.sin(q)*L]);if(d.cat==='i')u.cd*=.75;
}
function takeOver(u){if(!fighter(u))return false;const f=ctl&&ctl.follow;ctl={id:u.id,mx:0,my:0,sx:ctl?.sx??View.w/2,sy:ctl?.sy??View.h*.3,fire:false,follow:!!f,z:ctl?.z||1,hit:-9};u.o=null;u.tg=0;mode=null;drag=null;sel.clear();sel.add(u.id);g.fit=false;return true}
function release(msg){if(!ctl)return;const u=ids.get(ctl.id);ctl=null;swap=0;View.free();if(u){u.hx=u.x;u.hy=u.y;if(g)View.home(u.x,u.y)}else if(g&&!g.demo)home(0);if(msg)say(msg)}
// the best unit to become: the selected one, else a good one of the wanted kind near the middle of the view
function candidate(cat){const s=mine().find(fighter);if(s&&!cat)return s;const l=g.units.filter(u=>fighter(u)&&(!cat||U[u.k].cat===cat));if(!l.length)return null;if(cat)return l.sort((a,b)=>(U[b.k].jet?-1:U[b.k].cost)-(U[a.k].jet?-1:U[a.k].cost)||a.id-b.id)[0];const[x,y]=View.pick(View.w/2,View.h/2);return l.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]}
function nextUnit(){const l=g.units.filter(fighter).sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:a.id-b.id);if(!l.length)return;const i=l.findIndex(u=>u.id===ctl.id),k=l[i]?.k;const n=l[(i+1)%l.length];takeOver(n);say('You are now: '+U[n.k].n)}
const howTo=k=>matchMedia('(pointer:coarse)').matches?(U[k].jet?'Left thumb steers, tap the right side to fire':'Left thumb moves, tap where you want to shoot'):U[k].jet?k==='b52'?'Your plane follows the mouse. Hold the button to drop bombs when you reach it':'Your plane follows the mouse. Hold the button to fire':'WASD to move, aim with the mouse, hold the button to fire';
function control(dt){ // once per frame: read the controls, move the camera, and swap units if yours is lost
  if(!ctl)return;if(g.over)return release();let u=ids.get(ctl.id);
  if(!u){swap+=dt;ctl.fire=false;if(swap<1.3)return;swap=0;const k=ctl.cat,l=g.units.filter(fighter),n=l.filter(v=>U[v.k].cat===k).sort((a,b)=>Math.hypot(a.x-ctl.lx,a.y-ctl.ly)-Math.hypot(b.x-ctl.lx,b.y-ctl.ly))[0]||l[0];if(n){takeOver(n);say('You are now: '+U[n.k].n)}else release('No fighters left. You are the commander again');return}
  const d=U[u.k];ctl.cat=d.cat;ctl.lx=u.x;ctl.ly=u.y;
  if(!ctl.stick){ctl.mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);ctl.my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);const m=Math.hypot(ctl.mx,ctl.my);if(m>1){ctl.mx/=m;ctl.my/=m}}
  if(!(ctl.touch&&!ctl.fire)){const p=View.pick(ctl.sx,ctl.sy),e=pickE(...p,ctl.sx,ctl.sy);ctl.over=e&&e.s?e.id:0;[ctl.ax,ctl.ay]=ctl.over?mid(e):p}else if(Math.hypot(ctl.mx,ctl.my)>.2){ctl.over=0;ctl.ax=u.x+ctl.mx*120;ctl.ay=u.y+ctl.my*120}
  const lead=d.jet?0:.16;View.follow(u.x+(ctl.ax-u.x)*lead*(ctl.touch?0:1),u.y+(ctl.ay-u.y)*lead*(ctl.touch?0:1),(d.cat==='i'?31:d.jet?74:d.air?56:u.k==='arty'||u.k==='himars'?64:45)*ctl.z,dt);
  if(ctl.follow&&!g.prep&&(ctl.ft=(ctl.ft||0)-dt)<=0){ctl.ft=.9;let i=0;for(const f of g.units){if(f===u||!fighter(f)&&!(U[f.k].heal&&!f.s)||U[f.k].jet)continue;i++;if(Math.hypot(f.x-u.x,f.y-u.y)<130||f.tg&&ids.has(f.tg)&&!U[f.k].heal)continue;const a=i*2.4,r=50+(i%4)*22,X=Math.max(20,Math.min(PW-20,u.x+Math.cos(a)*r)),Y=Math.max(20,Math.min(PH-20,u.y+Math.sin(a)*r)),[p,q]=blk[TI(X,Y)]?freeTile(X/TS|0,Y/TS|0).map(v=>(v+.5)*TS):[X,Y];f.o={t:'am',x:p,y:q}}}
}
// crosshair, health, reload and the thumb stick
function ctlHud(c,W,H){const u=ids.get(ctl.id);if(!u){c.fillStyle='#fff';c.font='800 22px Barlow,sans-serif';c.textAlign='center';c.fillText('Your unit was lost',W/2,H*.42);return}
  const d=U[u.k],w=Math.min(230,W*.5),x=W/2-w/2,y=H<470?64:H-92,q=u.hp/u.max;
  c.fillStyle='#0b0e0acc';c.beginPath();c.roundRect(x-10,y-26,w+20,50,8);c.fill();c.fillStyle='#fff';c.font='700 15px Barlow,sans-serif';c.textAlign='left';c.fillText(d.n,x,y-8);c.textAlign='right';c.fillText(Math.ceil(q*100)+'%',x+w,y-8);
  c.fillStyle='#3c4735';c.fillRect(x,y,w,9);c.fillStyle=q>.55?'#8fe04f':q>.25?'#ffc93c':'#ff5340';c.fillRect(x,y,w*q,9);const r=Math.max(0,Math.min(1,1-u.cd/d.cd));c.fillStyle='#3c4735';c.fillRect(x,y+13,w,4);c.fillStyle='#ff8a2b';c.fillRect(x,y+13,w*r,4);
  if(!ctl.touch||ctl.fire){const X=ctl.sx,Y=ctl.sy,h=ctl.over?'#ff5340':'#ffffff',far=Math.hypot(ctl.ax-u.x,ctl.ay-u.y)>d.r*TS*1.15&&!d.jet;c.strokeStyle='#000a';for(const[l,s]of[[4,'#0009'],[2,far?'#ffffff77':h]]){c.lineWidth=l;c.strokeStyle=s;c.beginPath();c.arc(X,Y,11,0,7);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(X+a*7,Y+b*7);c.lineTo(X+a*17,Y+b*17)}c.stroke()}}
  if(ctl.touch){const s=ctl.stick,X=s?s.x:78,Y=s?s.y:H-150;c.globalAlpha=s?.8:.4;c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(X,Y,44,0,7);c.stroke();c.fillStyle='#ffffffbb';c.beginPath();c.arc(X+ctl.mx*34,Y+ctl.my*34,18,0,7);c.fill();c.globalAlpha=1}
}

// airplanes never stop: they circle a point, or line up attack runs
function fly(u,dt,calmly){
  const d=U[u.k],R=d.sp/d.tr*1.3,o=u.o;u.hx??=u.x;u.hy??=u.y;u.ex=Math.max(0,(u.ex||0)-dt);let e=null,want;
  if(!calmly){
    if(o&&o.t==='atk'){e=ids.get(o.e);if(!e||e.hp<=0){u.o=null;e=null}else{u.hx=mid(e)[0];u.hy=mid(e)[1]}}
    else if(!o||o.t==='am'){u.sc-=dt;e=ids.get(u.tg);if(u.sc<=0||e&&e.hp<=0){u.sc=.4;e=scan(u,9*TS,o?[o.x,o.y]:[u.hx,u.hy]); // only fight near where they were sent
      u.tg=e?.id||0}}
    else u.tg=0}
  if(e){const[x,y]=mid(e),D=Math.hypot(x-u.x,y-u.y),q=Math.atan2(y-u.y,x-u.x);want=u.ex>0?u.dir:q;
    if(d.shot==='bombs'){if(u.cd<=0&&D<52){u.ex=R*2.2/d.sp;bombs(u)}else if(D<40&&!u.ex)u.ex=R*2.2/d.sp}
    else{if(reach(u,e)&&off(u.dir,q)<.3){u.td=q;fire(u,e)}if(D<R*.62&&!u.ex)u.ex=R*1.5/d.sp}}
  else if(o&&(o.t==='mv'||o.t==='am')){want=Math.atan2(o.y-u.y,o.x-u.x);if(Math.hypot(o.x-u.x,o.y-u.y)<R*.8){u.hx=o.x;u.hy=o.y;u.o=null}}
  else{const f=Math.atan2(u.y-u.hy,u.x-u.hx),D=Math.hypot(u.x-u.hx,u.y-u.hy);want=f+Math.PI/2+Math.max(-1,Math.min(1,(D-R)/R))*1.4;
    if(u.hp<u.max&&g.blds.some(b=>b.s===u.s&&b.k==='airbase'&&dist(u.x,u.y,b)<9*TS))u.hp=Math.min(u.max,u.hp+dt*14)} // patched up while circling an airbase
  if(u.x<50&&Math.cos(u.dir)<0||u.x>PW-50&&Math.cos(u.dir)>0||u.y<50&&Math.sin(u.dir)<0||u.y>PH-50&&Math.sin(u.dir)>0)want=Math.atan2(PH/2-u.y,PW/2-u.x);
  const n=turn(u.dir,want,d.tr*dt),r=(n-u.dir)/(d.tr*dt||1);u.bk=(u.bk||0)+(r*.75-(u.bk||0))*Math.min(1,dt*4);u.dir=n;if(!e)u.td=n;
  u.x=Math.max(10,Math.min(PW-10,u.x+Math.cos(n)*d.sp*dt));u.y=Math.max(10,Math.min(PH-10,u.y+Math.sin(n)*d.sp*dt));u.mv=.2;u.w+=d.sp*dt;
}
const aim2=(u,e,dt)=>{if(U[u.k].cat==='i'){u.td=Math.atan2(mid(e)[1]-u.y,mid(e)[0]-u.x);return true}return aim(u,e,dt)};
const rest=(u,dt)=>u.td=U[u.k].cat==='i'?u.dir:turn(u.td,u.dir,dt*4);
function harvest(u,dt){
  let o=u.o;if(!o||o.t==='hold')o=u.o={t:'harv'};u.td=u.dir; // never parked: always back to the ore
  if(o.t==='mv'||o.t==='am'){if(go(u,o.x,o.y,'t'+TI(o.x,o.y),null,dt))u.o={t:'harv'};return}
  if(u.load>=LOAD||o.back){
    const r=ids.get(o.r)||g.blds.filter(b=>b.s===u.s&&b.k==='refinery').sort((a,b)=>dist(u.x,u.y,a)-dist(u.x,u.y,b))[0];if(!r)return;o.r=r.id;o.back=1;
    const[x,y]=mid(r);if(dist(u.x,u.y,r)<26){u.dir=turn(u.dir,Math.atan2(y-u.y,x-u.x),dt*3);const m=Math.min(u.load,600*dt);u.load-=m;g.cr[u.s]+=m;if(u.load<=0){o.back=0;o.i=o.li??-1;o.r=0}}else go(u,x,y,'b'+r.id,goalsB(r),dt);return}
  if(!(g.ore[o.i]>0)){ // pick the nearest ore that no other harvester is on
    o.sr=(o.sr||0)-dt;if(o.sr>0)return;o.sr=0;const tk=new Set(g.units.filter(h=>h!==u&&h.k==='harv'&&h.o).map(h=>h.o.i)),c=o.i>=0?o.i:TI(u.x,u.y);let b=-1,bv=1e9;
    const f=field('h'+TI(u.x,u.y),[TI(u.x,u.y)]);
    for(let i=0;i<N;i++)if(g.ore[i]>0&&!tk.has(i)&&f[i]<1e9&&(u.s||g.demo||g.seen[i])){const v=f[i]/5+Math.hypot(i%MW-c%MW,(i/MW|0)-(c/MW|0));if(v<bv){bv=v;b=i}}
    if(b<0){o.sr=1;if(u.load)o.back=1;return}o.i=o.li=b}
  const x=(o.i%MW+.5)*TS,y=((o.i/MW|0)+.5)*TS;
  if(Math.hypot(x-u.x,y-u.y)<(o.dg===o.i?26:12)){o.dg=o.i; // circles over the ore while it digs
    u.dir+=dt*1.7;const hx=u.x+Math.cos(u.dir)*17*dt,hy=u.y+Math.sin(u.dir)*17*dt;if(!blk[TI(hx,hy)]){u.x=hx;u.y=hy}u.w+=17*dt;
    const m=Math.min(g.ore[o.i],70*dt,LOAD-u.load);g.ore[o.i]-=m;if(g.ore[o.i]<1)g.ore[o.i]=0;u.load+=m+.01;u.dig=.2;if(Math.random()<dt*9)View.dust(u.x+Math.cos(u.dir)*20,u.y+Math.sin(u.dir)*20,1.3)}
  else{go(u,x,y,'t'+o.i,null,dt);if(u.stk>3){u.stk=0;o.i=-1;o.sr=0}}
}
function separate(){const l=g.units;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=b.x-a.x,dy=b.y-a.y,r=U[a.k].rad+U[b.k].rad+1;if(Math.abs(dx)>r||Math.abs(dy)>r)continue;const d=Math.hypot(dx,dy)||.1;if(d>=r)continue;
  if(flies(a)!==flies(b))continue;
  const p=(r-d)*.35,ma=U[a.k].rad,mb=U[b.k].rad,q=mb/(ma+mb),nx=dx/d||1,ny=dy/d;shove(a,-nx*p*q*2,-ny*p*q*2);shove(b,nx*p*(1-q)*2,ny*p*(1-q)*2)}}
function shove(u,x,y){const a=Math.max(8,Math.min(PW-8,u.x+x)),b=Math.max(8,Math.min(PH-8,u.y+y));if(flies(u)||!blk[TI(a,b)]){u.x=a;u.y=b}}
function produce(s,dt){
  const q=g.q[s],pr=g.pr[s],lo=(low(s)?.5:1)*(s&&!g.demo?DIFF[g.d].spd:1);
  for(const c of'biv'){const k=q[c][0];if(!k)continue;const d=U[k]||B[k];
    if(pr[c]>=1){if(c!=='b')finishU(s,c,k);continue}
    if(!can(s,k))continue;
    const n=c==='b'?1:has(s,c==='i'?'barracks':'factory'),T=Math.max(3,d.cost/70),st=Math.min(1-pr[c],dt/T*lo*(1+.5*(n-1))),pay=st*d.cost;
    if(g.cr[s]>=pay){g.cr[s]-=pay;pr[c]+=st;if(pr[c]>.9999){pr[c]=1;}}}
}
function finishU(s,c,k){
  const b=g.blds.filter(b=>b.s===s&&b.k===(c==='i'?'barracks':'factory')&&b.born>=1);if(!b.length)return;
  const f=b.find(x=>sel.has(x.id))||b[g.id%b.length],d=B[f.k],[x,y]=freeTile(f.tx+(d.w>>1),f.ty+d.h),u=addU(k,s,(x+.5)*TS,(y+.5)*TS);u.dir=u.td=1.57;
  g.q[s][c].shift();g.pr[s][c]=0;
  if(k!=='harv'){const r=f.ral||(s||g.demo?null:[(x+.5)*TS+(Math.random()-.5)*60,(y+1.8)*TS]);if(r){const[a,e]=freeTile(r[0]/TS|0,r[1]/TS|0);u.o={t:'mv',x:blk[TI(...r)]?(a+.5)*TS:r[0],y:blk[TI(...r)]?(e+.5)*TS:r[1]}}}
  if(!s&&!g.demo){say(U[k].n+' ready');sfx('unit')}
}
function strike(s,x,y){g.air[s]=s&&g.lv?STRIKE*2.5:STRIKE;const a=s?Math.PI:0;g.planes.push({x,y,t:0,s});for(let i=0;i<8;i++)g.bombs.push({x:x+(i-3.5)*30*(s?-1:1),y:y+(Math.random()-.5)*34,t:1.35+i*.08,s});sfx('jet',{pan:s?.3:-.3})}

/* ---------- computer commander ---------- */
const PLAN=['power','refinery','barracks','turret','factory','power','turret','refinery','turret','airbase','power','turret','barracks','factory','turret','power','turret'];
function think(s,dt){
  const A=g.ai[s],D=DIFF[g.d];g.cr[s]+=D.inc*dt;A.th-=dt;if(A.th>0)return;A.th=1;
  const q=g.q[s],army=g.units.filter(u=>u.s===s&&U[u.k].d),foe=g.blds.filter(b=>b.s!==s);
  if(q.b.length&&g.pr[s].b>=1){const p=spot(q.b[0],s);if(p){addB(q.b[0],s,...p);q.b=[];g.pr[s].b=0}else{q.b=[];g.pr[s].b=0;g.cr[s]+=200}}
  if(!q.b.length&&has(s,'hq')){const n={};let k=low(s)&&can(s,'power')?'power':null;if(!k)for(const p of PLAN){if(!tech(s,p))continue;n[p]=(n[p]||0)+1;if(s&&g.lv&&n[p]>Math.max(1,LVL().fbase.filter(q=>q===p).length))continue; // in the campaign it only rebuilds what it had
      if(has(s,p)<n[p]){if(can(s,p))k=p;break}}if(k&&(D.air||k!=='airbase'))q.b=[k]}
  const hv=g.units.filter(u=>u.s===s&&u.k==='harv').length,cap=Math.min(D.cap,6+g.t/22);
  if(hv<Math.min(4,has(s,'refinery')*(g.d?2:1))&&!q.v.includes('harv')&&can(s,'harv')&&g.pr[s].v===0)q.v=['harv'];
  if(army.length<cap){
    if(!q.i.length&&has(s,'barracks')&&(has(s,'refinery')||g.t>60)){q.i=[Math.random()<.55?'rifle':Math.random()<.85?'rocket':'medic'];if(!can(s,q.i[0]))q.i=can(s,'rifle')?['rifle']:[]}
    if(!q.v.length&&has(s,'factory')){const r=Math.random();const air=g.units.filter(u=>u.s!==s&&flies(u)).length,mine=g.units.filter(u=>u.s===s&&u.k==='aa').length;const jr=Math.random();q.v=[air>mine&&Math.random()<.6?'aa':can(s,'heavy')&&r<.15?'heavy':D.air&&can(s,'b52')&&jr<.03?'b52':D.air&&can(s,'a10')&&jr<.09?'a10':D.air&&can(s,'f16')&&jr<.16?'f16':D.air&&can(s,'mq9')&&jr<.22?'mq9':can(s,'heli')&&D.air&&r<.25?'heli':can(s,'himars')&&r<.32?'himars':can(s,'arty')&&r<.4?'arty':r<.48?'buggy':r<.6?'stryker':r<.74?'bradley':r<.78?'repair':'tank'];if(!can(s,q.v[0])){const c=LIST.v.concat(LIST.a).filter(k=>k!=='harv'&&can(s,k));q.v=c.length?[c[Math.random()*c.length|0]]:[]}}}
  if(g.d)for(const b of g.blds)if(b.s===s&&b.hp<b.max*.7)b.rep=1;
  if(!foe.length)return;const hq=g.blds.find(b=>b.s===s);
  if(g.t>A.wave&&hq){const idle=army.filter(u=>!u.o);if(idle.length>3){A.n++;A.wave=g.t+D.gap;const near=foe.slice().sort((a,b)=>dist(...mid(hq),a)-dist(...mid(hq),b)),t=near[Math.random()*Math.min(3,near.length)|0],[x,y]=mid(t),[a,b]=freeTile(x/TS|0,(y/TS|0)+2);
    const send=idle.slice(0,Math.max(4,D.max(A.n)|0));order(send,'am',(a+.5)*TS,(b+.5)*TS);for(const m of g.units)if(m.s===s&&U[m.k].heal&&!m.o)m.o={t:'am',x:(a+.5)*TS,y:(b+.5)*TS}}}
  if(D.air&&has(s,'airbase')&&g.air[s]<=0){const t=foe[Math.random()*foe.length|0];strike(s,...mid(t))}
}
function spot(k,s){const h=g.blds.find(b=>b.s===s&&b.k==='hq')||g.blds.find(b=>b.s===s);if(!h)return null;const c=[],fa=facing(s),fx=Math.cos(fa),fy=Math.sin(fa);
  for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++)if(canPlace(k,s,h.tx+x,h.ty+y)){const w=k==='turret'?-(x*fx+y*fy)*1.6+Math.abs(Math.hypot(x,y)-7)*1.4:Math.hypot(x,y)+(x*fx+y*fy)*(k==='refinery'?-.25:.2);let cl=0;if(k==='turret')for(const b of g.blds)if(b.k==='turret'&&b.s===s)cl+=Math.max(0,5-Math.hypot(b.tx-h.tx-x,b.ty-h.ty-y))*3;c.push([w+cl+Math.random()*2,h.tx+x,h.ty+y])}
  c.sort((a,b)=>a[0]-b[0]);return c[0]?c[0].slice(1):null}
function order(us,t,x,y,e){
  us.sort((a,b)=>U[b.k].rad-U[a.k].rad);let n=0,ring=0,at=0;const big=us.some(u=>U[u.k].cat==='v')?38:22;
  for(const u of us){u.tg=0;u.stk=0;u.sc=0;
    if(e){u.o=U[u.k].d&&(U[u.k].aa||!flies(ids.get(e)||{}))?{t:'atk',e}:u.k==='harv'?u.o:{t:'mv',x,y};continue}
    let px=x,py=y;for(let k=0;k<30&&n;k++){if(at>=ring*6){ring++;at=0}const a=at++/(ring*6)*6.283;px=x+Math.cos(a)*ring*big;py=y+Math.sin(a)*ring*big;if(px>8&&py>8&&px<PW-8&&py<PH-8&&!blk[TI(px,py)])break}n++;
    if(blk[TI(px,py)]){const[a,b]=freeTile(px/TS|0,py/TS|0);px=(a+.5)*TS;py=(b+.5)*TS}
    u.o={t,x:px,y:py}}
}

/* ---------- sound and effects ---------- */
let shake=0,engT=0;
const sfx=(k,o)=>{if(g&&!g.demo)Sound.play(k,o)};
// a sound at a place on the map: left or right, and quieter when zoomed far out
function sfxAt(k,x,y,v=1){if(!g||g.demo||!onS(x,y))return;const p=View.project(x,y);Sound.play(k,{pan:p[0]/View.w*1.5-.75,v:v*(View.grow()>1.3?.6:1)})}
const GUNS={rifle:'rifle',buggy:'mg',stryker:'mg',bradley:'cannon',aa:'vulcan',a10:'brrt',tank:'tank',heavy:'tank',turret:'tank',arty:'big'};
function engines(){const n={rotor:0,jets:0,engine:0};if(g&&!g.demo&&!paused&&!g.over)for(const u of g.units){if(!onS(u.x,u.y))continue;if(u.k==='heli')n.rotor++;else if(U[u.k].jet)n.jets+=u.k==='mq9'?.3:1;else if(U[u.k].cat==='v'&&u.mv>0)n.engine++}
  const z=View.grow()>1.3?.5:1,q=(a,m)=>Math.min(m,Math.sqrt(a)*m*.45)*z;Sound.engines({rotor:q(n.rotor,.34),jets:q(n.jets,.2),engine:q(n.engine,.4),wind:g&&!g.demo&&!paused?.035:0})}
const onS=(x,y)=>View.onScreen(x,y);
const puff=(x,y,c,n)=>View.puff(x,y,c,n),scorch=(x,y,r)=>View.scorch(x,y,r);
function boom(x,y,z,up){View.boom(x,y,z,up);sfxAt(z<20?'boomS':z<36?'boom':'boomL',x,y,z<20?.55:.9)}
/* ---------- radar and view helpers ---------- */
const cv=$('cv'),mini=$('mini'),MX=mini.getContext('2d'),bg=document.createElement('canvas');bg.width=MW;bg.height=MH;const BX=bg.getContext('2d'),TEAM=[['#2f86ff','#9cc7ff'],['#ff3b28','#ffa093']];
let rt=0,mark=null,ptr=null,drag=null,paused=false,msgT=0,keys={},edge=null,lastClick={t:0};
const center=(x,y)=>View.center(x,y);
function whole(on){g.fit=on;if(on)View.fit()}
function home(s){g.fit=false;const b=g.blds.find(b=>b.s===s)||g.units.find(u=>u.s===s);View.home(...(b?mid(b):[PW/2,PH/2]))}
const fitOff=()=>g.fit=false;
function radar(){
  MX.imageSmoothingEnabled=true;if(!(rt++%20)){const im=BX.createImageData(MW,MH),C=View.mapColors;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x,px=x*TS+16,py=y*TS+16,l=Math.max(.45,Math.min(1.5,1+(hAt(px+20,py+20)-hAt(px-20,py-20))*.13));let c=g.ore[i]>0?[238,170,50]:roads[i]?[120,118,110]:C[ter[i]]||C[0];im.data.set([c[0]*l,c[1]*l,c[2]*l,255],i*4)}BX.putImageData(im,0,0)}
  MX.drawImage(bg,0,0,256,176);
  for(const b of g.blds){MX.fillStyle=TEAM[b.s][0];MX.fillRect(b.tx*4,b.ty*4,B[b.k].w*4,B[b.k].h*4)}
  for(const u of g.units){MX.fillStyle=TEAM[u.s][1];MX.fillRect(u.x/8-2,u.y/8-2,4,4)}
  MX.strokeStyle='#fff';MX.lineWidth=2;MX.beginPath();for(const[x,y]of View.frame())MX.lineTo(x/8,y/8);MX.closePath();MX.stroke();
  if(g.ping&&g.t-g.ping.t<5){MX.strokeStyle='#ff5340';MX.beginPath();MX.arc(g.ping.x/8,g.ping.y/8,6+(g.t*20%16),0,7);MX.stroke()}
}
/* ---------- input ---------- */
const W2=e=>{const r=cv.getBoundingClientRect();return View.pick(e.clientX-r.left,e.clientY-r.top)},SC=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const mine=()=>[...sel].map(i=>ids.get(i)).filter(Boolean),mineU=()=>mine().filter(e=>!isB(e));
// what is under a point on the screen
const pickE=(x,y,sx,sy)=>{let b=null,bd=1e9;for(const u of g.units){const p=View.project(u.x,u.y,.5+alt(u)),d=Math.hypot(p[0]-sx,p[1]-sy),r=Math.max(U[u.k].jet?24:13,U[u.k].rad/8*View.scale(u.x,u.y)*View.grow()+4);if(d<r&&d<bd){b=u;bd=d}}return b||g.blds.find(b=>dist(x,y,b)<=1)||View.pickB(sx,sy)};
cv.oncontextmenu=e=>e.preventDefault();
// while you are one unit: left thumb is a stick, everything else aims and fires
const ctlDown=e=>{if(mode)return false;const[x,y]=SC(e);ctl.touch=e.pointerType==='touch';try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(ctl.touch&&x<View.w*.42&&y>View.h*.35&&!ctl.stick)ctl.stick={id:e.pointerId,x,y};else{ctl.sx=x;ctl.sy=y;if(!e.button){ctl.fire=true;ctl.fid=e.pointerId}}return true},
 ctlMove=e=>{const[x,y]=SC(e),s=ctl.stick;if(s&&s.id===e.pointerId){const a=(x-s.x)/42,b=(y-s.y)/42,m=Math.max(1,Math.hypot(a,b));ctl.mx=a/m;ctl.my=b/m}else if(e.pointerType!=='touch'||ctl.fire){ctl.touch=e.pointerType==='touch';ctl.sx=x;ctl.sy=y}},
 ctlUp=e=>{if(ctl.stick&&ctl.stick.id===e.pointerId){ctl.stick=null;ctl.mx=ctl.my=0}else if(ctl.fid===e.pointerId)ctl.fire=false};
cv.onpointerdown=e=>{if(g.demo||g.over||paused)return;if(ctl&&ctlDown(e))return;if(drag)return;ptr=W2(e);drag={b:e.button,x:e.clientX,y:e.clientY,wx:ptr[0],wy:ptr[1],s:SC(e),cam:View.grab(),touch:e.pointerType==='touch',m:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}};
cv.onpointermove=e=>{if(g.demo)return;if(ctl){ctlMove(e);if(!mode)return}ptr=W2(e);const r=cv.getBoundingClientRect();edge=e.pointerType==='mouse'?[e.clientX-r.left,e.clientY-r.top]:null;
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>8)drag.m=1;if(!drag.m)return;
  if(drag.b===2||drag.b===1||(drag.touch&&mode!=='box')){if(drag.touch&&mode&&mode.k)return;View.drag(drag.cam,dx,dy);fitOff()}else if(!mode||mode==='box')drag.box=1};
cv.onpointerleave=()=>edge=null;cv.onpointercancel=e=>{drag=null;if(ctl)ctlUp(e)};
cv.onpointerup=e=>{if(ctl)ctlUp(e);if(!drag)return;if(ctl)drag.m=0;const d=drag;drag=null;ptr=W2(e);const[x,y]=ptr,s=SC(e);
  if(d.box){boxSel(...d.s,...s,e.shiftKey);if(mode==='box')mode=null;return}
  if(d.m&&!(mode&&mode.k))return;if(d.m&&!d.touch&&d.b)return;if(d.b===2&&mode){mode=null;return}act(x,y,e.shiftKey,d.b===2,s)};
function boxSel(a,b,c,d,add){if(!add)sel.clear();const x0=Math.min(a,c),x1=Math.max(a,c),y0=Math.min(b,d),y1=Math.max(b,d);let l=g.units.filter(u=>{if(u.s)return false;const p=View.project(u.x,u.y,.5+alt(u));return p[0]>x0-4&&p[0]<x1+4&&p[1]>y0-4&&p[1]<y1+4});if(l.some(u=>u.k!=='harv'))l=l.filter(u=>u.k!=='harv');for(const u of l)sel.add(u.id);if(l.length)sfx('select')}
const zone=(x,y)=>g.blds.some(b=>!b.s&&dist(x,y,b)<=6*TS),canDrop=(x,y)=>x>0&&y>0&&x<PW&&y<PH&&!blk[TI(x,y)]&&zone(x,y);
function roomFor(k,x,y){const r=U[k].rad;for(let n=0;n<90;n++){const a=n*2.4,q=Math.sqrt(n)*9,p=x+Math.cos(a)*q,o=y+Math.sin(a)*q;if(canDrop(p,o)&&!g.units.some(u=>Math.hypot(u.x-p,u.y-o)<r+U[u.k].rad))return[p,o]}return null}
const ping=(x,y,c)=>mark={x,y,c,l:.45};
function act(x,y,add,right,s){
  if(mode&&mode.k&&U[mode.k]){const k=mode.k,d=U[k];
    if(!canDrop(x,y)){say('Place units in the green area near your base');sfx('error');return}
    const p=roomFor(k,x,y);if(!p)return say('No room there');
    g.cr[0]-=d.cost;const u=addU(k,0,...p);if(k==='harv')u.o={t:'harv'};puff(p[0],p[1],'#fff',6);sfx('unit');if(g.cr[0]<d.cost){mode=null;say('Out of credits for more')}return}
  if(mode&&mode.k){const d=B[mode.k],tx=Math.round(x/TS-d.w/2),ty=Math.round(y/TS-d.h/2);if(g.cr[0]<d.cost){mode=null;return say('Not enough credits')}if(canPlace(mode.k,0,tx,ty)){g.cr[0]-=d.cost;addB(mode.k,0,tx,ty,1);mode=null;say(d.n+' built');sfx('build')}else{say('Place it on clear ground, near your base');sfx('error')}return}
  if(mode==='air'){strike(0,x,y);mode=null;say('Airstrike on its way');return}
  const us=mineU(),e=pickE(x,y,...s);
  if(mode==='am'){mode=null;if(us.length){order(us,'am',x,y);ping(x,y,'#ff6a52')}return}
  if(e&&e.s===0&&!right){
    const n=performance.now();if(!isB(e)&&lastClick.id===e.id&&n-lastClick.t<350){sel.clear();for(const u of g.units)if(!u.s&&u.k===e.k&&onS(u.x,u.y))sel.add(u.id)}
    else{if(!add)sel.clear();add&&sel.has(e.id)?sel.delete(e.id):sel.add(e.id)}lastClick={t:n,id:e.id};sfx('select');return}
  if(e&&e.s===1){if(us.length){order(us,'atk',x,y,e.id);ping(x,y,'#ff6a52');sfx('attack')}return}
  if(us.length){const hv=us.filter(u=>u.k==='harv'),rs=us.filter(u=>u.k!=='harv'),i=TI(x,y);
    if(hv.length){if(g.ore[i]>0||e&&e.k==='refinery')hv.forEach(u=>u.o=e?{t:'harv',back:1,r:e.id}:{t:'harv',i,li:i});else order(hv,'mv',x,y)}
    if(rs.length)order(rs,'mv',x,y);ping(x,y,'#b8ff8a');sfx('move');return}
  sel.clear();
}
cv.addEventListener('wheel',e=>{e.preventDefault();if(g.demo||paused)return;if(ctl){ctl.z=Math.max(.65,Math.min(1.9,ctl.z*(e.deltaY>0?1.1:.91)));return}const s=SC(e);View.zoom(e.deltaY>0?1.13:.885,...s);fitOff()},{passive:false});
const mm=e=>{if(!g||g.demo)return;const r=mini.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*PW,y=(e.clientY-r.top)/r.height*PH;return[x,y]};
mini.oncontextmenu=e=>{e.preventDefault();const p=mm(e),us=mineU();if(p&&us.length)order(us,'mv',...p)};
mini.onpointerdown=e=>{if(e.button)return;const p=mm(e);if(p&&!ctl){if(g.fit)whole(false);center(...p);mini.setPointerCapture(e.pointerId)}};mini.onpointermove=e=>{if(e.buttons&1){const p=mm(e);p&&!ctl&&center(...p)}};
const live=()=>g&&!g.demo&&!g.over&&!paused;
$('c-map').onclick=()=>g&&!g.demo&&g.fit?home(0):whole(true);
$('start').onclick=()=>{if(!live()||!g.prep)return;g.prep=false;mode=null;say('The battle has begun!');if(role!=='cmd'&&!ctl){const u=candidate(role)||candidate(role==='i'?'v':'i');if(u){takeOver(u);ctl.follow=true;say(howTo(u.k),6)}}sfx('horn')};
$('c-ctl').onclick=()=>{if(!live())return;if(ctl)return release('You are the commander again');const u=candidate();if(!u)return say('You need a soldier or an armed vehicle first');takeOver(u);say(howTo(u.k),6)};
$('c-next').onclick=()=>live()&&ctl&&nextUnit();
$('c-fol').onclick=()=>{if(!live()||!ctl)return;ctl.follow=!ctl.follow;ctl.ft=0;say(ctl.follow?'Your army is following you':'Your army will stay where it is')};
$('c-all').onclick=()=>{if(!live())return;sel.clear();for(const u of g.units)if(!u.s&&u.k!=='harv')sel.add(u.id);say(sel.size?sel.size+' units selected':'No army yet')};
$('c-box').onclick=()=>live()&&(mode=mode==='box'?null:'box');
$('c-am').onclick=()=>{if(!live())return;if(!mineU().length)return say('Select some units first');mode=mode==='am'?null:'am';if(mode)say('Pick a spot: units will fight anything on the way')};
$('c-stop').onclick=()=>live()&&mineU().forEach(u=>{if(u.k!=='harv'){u.o=null;u.tg=0;u.hx=u.x;u.hy=u.y}});
$('c-x').onclick=()=>{mode=null;sel.clear()};
$('c-rep').onclick=()=>mine().filter(isB).forEach(b=>b.rep=b.rep?0:1);
$('c-sell').onclick=()=>{for(const b of mine().filter(isB)){g.cr[0]+=B[b.k].cost*.5*b.hp/b.max;g.blds=g.blds.filter(x=>x!==b);ids.delete(b.id);sel.delete(b.id);puff(...mid(b),'#cfcab8',14)}reblock();judge()};
$('c-air').onclick=()=>{if(live()&&g.air[0]<=0){mode=mode==='air'?null:'air';if(mode)say('Pick the airstrike target')}};
const sndLabel=()=>$('snd').textContent=Sound.on?'Sound on':'Sound off';
$('snd').onclick=()=>{Sound.on=!Sound.on;sndLabel();store.mute=!Sound.on;keep();sfx('select')};
$('pause').onclick=()=>{if(g.over)return;if(g.demo)return;paused?resume():pause()};
addEventListener('keydown',e=>{if(!live()){if(paused&&(e.key==='Escape'||e.key==='p'))resume();return}if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase(),n=/^Digit([1-9])$/.exec(e.code);
  if(k==='c'&&!e.repeat)return $('c-ctl').click();
  if(ctl){if(/^arrow|^[wasd]$/.test(k)){keys[k]=1;e.preventDefault()}else if(k===' '){ctl.fire=true;e.preventDefault()}else if(k==='tab'||k==='e'){e.preventDefault();if(!e.repeat)nextUnit()}else if(k==='f')$('c-fol').click();else if(k==='escape'){mode?mode=null:release('You are the commander again')}else if(k==='p')pause();return}
  if(k.startsWith('arrow')){keys[k]=1;e.preventDefault()}else if(n){if(e.shiftKey){groups[n[1]]=[...sel];say('Group '+n[1]+' saved')}else if(groups[n[1]]){sel=new Set(groups[n[1]].filter(i=>ids.has(i)))}}
  else if(k==='escape'){if(mode||sel.size){mode=null;sel.clear()}else pause()}else if(k==='p')pause();else if(k==='m')$('c-map').click();else if(k==='q')$('c-all').click();else if(k==='a')$('c-am').click();else if(k==='s')$('c-stop').click();else if(k==='h'){home(0)}});
addEventListener('keyup',e=>{delete keys[e.key.toLowerCase()];if(e.key===' '&&ctl)ctl.fire=false});addEventListener('blur',()=>{keys={};edge=null;if(ctl){ctl.fire=false;ctl.stick=null}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&live())pause()});

/* ---------- sidebar ---------- */
let tab='b';const txt=(e,s)=>{if(e.textContent!==s)e.textContent=s};
function icon(c,k){c.width=136;c.height=96;View.icon(c,k)}
const shown=t=>LIST[t].filter(k=>!g||g.demo||tech(0,k));
function setTab(t){tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
  $('items').innerHTML=!shown(t).length?`<p>${LVL()?.nobase?'No base in this level. Win with the units you have.':'You unlock these in a later level.'}</p>`:shown(t).map(k=>{const d=U[k]||B[k];return`<button id="k-${k}" title="${d.why}"><canvas></canvas><span>${d.n}</span><small></small><em></em><u></u></button>`}).join('');
  for(const k of shown(t)){const b=$('k-'+k);icon(b.querySelector('canvas'),k);b.onclick=()=>want(k);b.oncontextmenu=e=>{e.preventDefault();unwant(k)}}ui()}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
function want(k){if(!live())return;if(!can(0,k))return;
  // nothing has a build time: pick it, tap the ground, and it is there
  if(mode&&mode.k===k){mode=null;return}
  const d=U[k]||B[k];if(g.cr[0]<d.cost)return say(`You need $${Math.ceil(d.cost-g.cr[0])} more`);
  if(ctl&&!g.prep){const h=ids.get(ctl.id);if(!h||!zone(h.x,h.y))release()}
  sel.clear();mode={k};say(U[k]?'Tap the ground for each one you want':'Tap the ground to place it')}
function unwant(k){if(mode&&mode.k===k)mode=null}
const GOALS=[['power','Build a power plant: tap it under Base, then tap the ground near your HQ to place it.'],['refinery','Build a refinery. Its harvester brings in ore, and ore becomes credits.'],['barracks','Build a barracks so you can place troops.'],['factory','Build a factory to unlock tanks and more harvesters.']];
function ui(){
  if(!g)return;const D=g.demo;txt($('cr'),String(D?0:Math.floor(g.cr[0])));const[a,u]=D?[0,0]:power(0);txt($('pwt'),D?'Power':u>a?'Low power':`Power ${a-u}`);$('pwt').className=u>a?'low':'';const p=$('pw').firstChild;p.style.width=(a?Math.min(100,u/a*100):0)+'%';p.style.background=u>a?'var(--bad)':'var(--ok)';
  for(const k of shown(tab)){const b=$('k-'+k);if(!b)continue;const d=U[k]||B[k],c=B[k]?'b':U[k].cat,q=g.q[0][c],n=D?0:q.filter(x=>x===k).length,ok=!D&&can(0,k),f=!D&&q[0]===k?g.pr[0][c]:0,rd=!!(mode&&mode.k===k);
    b.disabled=!ok&&!n;b.classList.toggle('rdy',rd);txt(b.querySelector('small'),rd?'Place it':ok||D?'$'+d.cost:'Needs '+(B[d.req.find(r=>!has(0,r))]?.n||'').replace('Power plant','power').replace('Command ','').toLowerCase().replace('hq','HQ'));
    txt(b.querySelector('em'),n&&c!=='b'?String(n):'');b.querySelector('u').style.width=f*100+'%'}
  const sb=mine().some(isB);$('cmd').hidden=D;$('c-rep').hidden=$('c-sell').hidden=!sb;$('c-rep').setAttribute('aria-pressed',mine().some(b=>b.rep));$('c-air').hidden=!has(0,'airbase')||D;$('c-air').disabled=g.air[0]>0;txt($('c-air'),g.air[0]>0?`Airstrike in ${Math.ceil(g.air[0])}s`:'Airstrike');
  $('c-x').hidden=!mode&&!sel.size;txt($('c-x'),mode&&mode.k&&U[mode.k]?'Done placing':'Cancel');$('start').hidden=D||!g.prep||paused;$('c-map').setAttribute('aria-pressed',!!g.fit);$('c-box').setAttribute('aria-pressed',mode==='box');$('c-am').setAttribute('aria-pressed',mode==='am');
  if(!D&&g.lv)txt($('goal'),mission());else if(!D){const t=GOALS.find(q=>!has(0,q[0])),e=g.blds.filter(b=>b.s).length;txt($('goal'),t&&g.t<600?t[1]:g.prep?'Add troops, tanks and turrets. Your harvester is already earning. The fight waits until you press Start battle.':low(0)?'Low power: turrets are off and production is slow. Build a power plant.':`Destroy every enemy building. ${g.blds.some(b=>b.s&&g.seen[b.ty*MW+b.tx])?e+' left.':'Their base is marked red on the radar.'}`)}$('goal').hidden=D||paused;
  const F=!!ctl;for(const i of['c-map','c-all','c-box','c-am','c-stop'])$(i).hidden=F;if(F){$('c-rep').hidden=$('c-sell').hidden=true;$('c-x').hidden=!mode;if(!mode&&ids.has(ctl.id)&&!sel.size)sel.add(ctl.id)}
  $('c-next').hidden=$('c-fol').hidden=!F;$('c-ctl').hidden=D||!F&&!g.units.some(fighter);txt($('c-ctl'),F?'Back to commander':'Take control');$('c-fol').setAttribute('aria-pressed',!!(F&&ctl.follow));
  cv.style.cursor=mode?'crosshair':F?'none':'default';
}
const clock=s=>{s=Math.max(0,Math.ceil(s));return(s/60|0)+':'+String(s%60).padStart(2,'0')};
function mission(){const L=LVL(),G=L.goal,t=g.lv<4&&!L.nobase&&GOALS.find(q=>tech(0,q[0])&&!has(0,q[0]));if(t)return t[1];
  if(!g.prep&&!L.nobase&&low(0))return'Low power: turrets are off. Build a power plant.';
  const n=g.blds.filter(b=>b.s&&(!G.k||b.k===G.k)).length;
  return(g.prep?'Get ready, then press Start battle. ':'')+(G.t==='survive'?`Hold out for ${clock(G.n-g.t)}.`:G.t==='earn'?`Save up $${G.n}. You have $${Math.floor(g.cr[0])}.`:G.t==='kill'?`Destroy ${G.n} enemy units. ${Math.min(g.kill,G.n)} so far.`:G.t==='target'?`Destroy every enemy ${B[G.k].n.toLowerCase()}. ${n} left.`:`Destroy every enemy building. ${n} left.`)}
function say(s,t=3){$('msg').textContent=s;msgT=t}

/* ---------- screens and saving ---------- */
const KEY='frontline-command-3d';let store={w:{}},pm=0,pd=0,ps='urban';
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.w)store=s}catch(e){}
if(store.mute){Sound.on=false;sndLabel()}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};
const pack=()=>({...g,ore:g.ore.map(v=>Math.round(v))});
function load(s){ctl=null;View.free();makeMap(s.m,s.set);g=s;ids.clear();for(const b of g.blds)levelFor(b);for(const e of[...g.units,...g.blds])ids.set(e.id,e);sel.clear();groups={};mode=null;reblock();look();View.newMap();home(0);setTab('b');pause()}
function show(h){$('over').innerHTML='<div>'+h+'</div>';$('over').hidden=false}
function demo(){newGame(pm,1,1,ps);for(let i=0;i<900;i++)step(.1);g.over=0;View.clearFx();home(1)}
function atlas(){const c=$('atlas');if(!c)return;c.width=720;c.height=330;const x=c.getContext('2d'),X=l=>(l+180)*2,Y=l=>(84-l)*2.35;x.fillStyle='#15222b';x.fillRect(0,0,720,330);x.strokeStyle='#ffffff12';for(let i=30;i<720;i+=60){x.beginPath();x.moveTo(i,0);x.lineTo(i,330);x.stroke()}x.fillStyle='#5f6d4b';x.strokeStyle='#8a9870';x.lineWidth=.7;for(const p of WORLD){let o=0,q=p[0],lo=90;const l=[];for(let i=0;i<p.length;i+=2){if(p[i]-q>180)o-=360;if(p[i]-q<-180)o+=360;q=p[i];lo=Math.min(lo,p[i+1]);l.push([p[i]+o,p[i+1]])}if(lo<-70)continue;for(const s of[-360,0,360]){x.beginPath();for(const[a,b]of l)x.lineTo(X(a+s),Y(b));x.closePath();x.fill();x.stroke()}}}
const stars=i=>(store.c||[])[i]||0,modeBar=c=>`<h1>Frontline Command</h1><div class="pick two"><button id="m-c" aria-pressed="${c}">Campaign levels</button><button id="m-s" aria-pressed="${!c}">Single battle</button></div>`;
let page='c',pl=-1;role=store.role||'cmd';
const roleRow=()=>`<h3>Play as</h3><div class="pick" id="pr">${[['cmd','Commander'],['i','Troop'],['v','Vehicle']].map(([k,n])=>`<button data-k="${k}" aria-pressed="${k===role}">${n}</button>`).join('')}</div><p class="rn">${{cmd:'Lead the whole army from above.',i:'Fight as one soldier. Your army follows you once the battle starts.',v:'Fight as one vehicle. Your army follows you once the battle starts.'}[role]}</p>`;
function modes(){$('pr').querySelectorAll('button').forEach(b=>b.onclick=()=>{role=b.dataset.k;store.role=role;keep();const t=$('over').scrollTop;menu();$('over').scrollTop=t});$('m-c').onclick=()=>{page='c';menu()};$('m-s').onclick=()=>{page='s';menu()};if($('cont'))$('cont').onclick=()=>load(JSON.parse(JSON.stringify(store.g)))}
function startLevel(i){newGame(0,0,0,null,i+1);paused=false;$('over').hidden=true;setTab(LEVELS[i].nobase?'i':'b');say('Level '+(i+1)+': '+LEVELS[i].n)}
const starText=L=>['Win the level',L.goal.t==='survive'?'Lose no buildings':`Win in under ${L.par} minutes`,`Lose fewer than ${L.loss} units`];
const row3=n=>[0,1,2].map(i=>`<i class="${i<n?'on':''}">★</i>`).join('');
function campaign(){
  paused=false;if(!g||!g.demo)demo();const open=LEVELS.findIndex((l,i)=>!stars(i)),top=open<0?LEVELS.length-1:open;if(pl<0||pl>top)pl=top;const L=LEVELS[pl],nw=L.add.map(k=>(U[k]||B[k]).n);
  show(`${modeBar(true)}<div id="lv">${LEVELS.map((l,i)=>`<button data-i="${i}" aria-pressed="${i===pl}" ${i>top?'disabled':''} aria-label="Level ${i+1}, ${l.n}, ${i>top?'locked':stars(i)+' of 3 stars'}"><b>${i+1}</b><span>${i>top?'Locked':row3(stars(i))}</span></button>`).join('')}</div>
  <h2>${L.n}</h2><p>${PLACES[L.m].n}, ${PLACES[L.m].c}. ${L.brief}</p>
  <ul class="st">${starText(L).map(t=>`<li>${t}</li>`).join('')}</ul>${nw.length?`<p><b>New:</b> ${nw.join(', ')}</p>`:''}
  ${roleRow()}
  <div class="row"><button id="lic">Open source credits</button>${store.g?'<button id="cont">Continue battle</button>':''}<button class="go" id="play">Play level ${pl+1}</button></div>`);
  modes();$('lv').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{pl=i;campaign()});$('lic').onclick=credits;$('play').onclick=()=>startLevel(pl);
}
function menu(){
  if(page==='c')return campaign();
  paused=false;if(!g||!g.demo||g.m!==pm||g.set!==ps)demo();const P=PLACES[pm];
  show(`${modeBar(false)}<p>Pick a real place on the map. The hills and valleys come from survey and satellite measurements.</p>
  <div id="world"><canvas id="atlas"></canvas>${PLACES.map((p,i)=>`<button data-i="${i}" aria-pressed="${i===pm}" aria-label="${p.n}, ${p.c}" title="${p.n}, ${p.c}" style="left:${(p.at[1]+180)/3.6}%;top:${(84-p.at[0])*2.35/3.3}%"></button>`).join('')}</div>
  <div class="place"><b>${P.n}</b> ${P.c}. The battlefield is ${DEM[P.k].km.toFixed(1)} km wide, with ${Math.round(DEM[P.k].hi-DEM[P.k].lo)} m between its lowest and highest points.</div>
  <h3>Setting</h3><div class="pick" id="ps">${Object.keys(SETS).map(k=>`<button data-k="${k}" aria-pressed="${k===ps}">${SETS[k]}</button>`).join('')}</div>
  <h3>Difficulty</h3><div class="pick" id="pd">${DIFF.slice(0,3).map((d,i)=>`<button data-i="${i}" aria-pressed="${i===pd}">${d.n}${store.w[pm+'-'+i]?' (won)':''}</button>`).join('')}</div>
  ${roleRow()}
  <div class="row"><button id="lic">Open source credits</button>${store.g?'<button id="cont">Continue battle</button>':''}<button class="go" id="play">Play</button></div>`);
  atlas();const top=$('over').scrollTop;
  $('world').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{pm=i;ps=PLACES[i].set;menu();$('over').scrollTop=top});
  $('ps').querySelectorAll('button').forEach(b=>b.onclick=()=>{ps=b.dataset.k;menu()});
  $('pd').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{pd=i;menu()});
  $('lic').onclick=credits;
  $('play').onclick=()=>{newGame(pm,pd,0,ps);paused=false;$('over').hidden=true;setTab('b');say(PLACES[pm].n)};
  modes();
}
function credits(){show(`<h2>Open source credits</h2><p>The game code and all vehicle and building models are under the MIT licence: anyone can use, change and share them. The models are original work that follows the shapes of real vehicles. They are not made or endorsed by the manufacturers.</p>
  <ul><li>Ground photo textures: ambientCG, public domain (CC0)</li><li>Leaf photos: EZ-Tree by Daniel Greenheck, MIT licence</li><li>3D engine: three.js, MIT licence</li><li>Coastlines: Natural Earth, public domain</li><li>US elevation: US Geological Survey, NASA SRTM and NCALM lidar (C. Speed, 2020, OpenTopography, doi.org/10.5069/G9J964J3)</li><li>Philippines and Tibetan Plateau elevation: NASA SRTM, public domain</li><li>Svalbard elevation: © Norwegian Polar Institute, CC BY 4.0, resampled</li></ul>
  <p>Ground near bases is levelled for building, some places have their height exaggerated, and trees, towns, fields and ore are invented.</p><div class="row"><button class="go" id="bk">Back</button></div>`);$('bk').onclick=menu}
function pause(){paused=true;store.g=pack();keep();show(`<h2>Paused</h2><p>Click a unit or drag a box to select. Click the ground to move, or an enemy to attack. Right-drag, arrow keys or the screen edge scroll the map, and the wheel zooms. Trees, water, houses and steep slopes block the way. On a phone, drag to scroll and use Box select.</p><p>Keys: Q all army, A attack move, S stop, H home, Shift+1 to 9 saves a group and 1 to 9 recalls it, Esc clears. M shows the whole map. Right-click stops placing.</p><p>Take control (C) lets you fight as one unit: WASD moves, the mouse aims, hold the button to fire, E switches unit, F makes your army follow, and C goes back to commander.</p><div class="row"><button id="quit">Main menu</button><button class="go" id="res2">Resume</button></div>`);$('res2').onclick=resume;$('quit').onclick=menu}
function resume(){paused=false;$('over').hidden=true}
function finishLevel(){
  const L=LVL(),i=g.lv-1,w=g.over>0,ok=[w,w&&(L.goal.t==='survive'?!g.bl:g.t<L.par*60),w&&g.lost<L.loss],n=ok.filter(Boolean).length,t=Math.floor(g.t),end=i===LEVELS.length-1;
  if(w){store.c=LEVELS.map((l,j)=>j===i?Math.max(n,stars(j)):stars(j))}delete store.g;keep();
  show(`<h2>${w?end?'You won the campaign!':'Level '+(i+1)+' complete':'Level '+(i+1)+' failed'}</h2>${w?`<div class="big">${row3(n)}</div>`:''}<p>${w?'':L.nobase?'Your squad was wiped out. ':'Your base was destroyed. '}Time ${clock(t)}. You destroyed ${g.kill} enemy unit${g.kill===1?'':'s'} and lost ${g.lost}.</p>
  <ul class="st">${starText(L).map((s,j)=>`<li class="${ok[j]?'on':''}">${s}${ok[j]?' (done)':''}</li>`).join('')}</ul>
  <div class="row"><button id="mm2">All levels</button><button id="again" class="${w&&!end?'':'go'}">Play again</button>${w&&!end?'<button class="go" id="next">Next level</button>':''}</div>`);
  $('mm2').onclick=()=>{pl=-1;page='c';menu()};$('again').onclick=()=>startLevel(i);if($('next'))$('next').onclick=()=>{pl=i+1;campaign()};
  sfx(w?'win':'lose')}
function finish(){if(g.lv)return finishLevel();const w=g.over>0;if(w)store.w[g.m+'-'+g.d]=1;delete store.g;keep();const m=g.m,d=g.d,t=Math.floor(g.t);
  show(`<h2>${w?'Victory':'Defeat'}</h2><p>${w?'The enemy base is rubble.':'Your base has been destroyed.'} The battle lasted ${t/60|0} min ${t%60} s. You destroyed ${g.kill} enemy unit${g.kill===1?'':'s'} and lost ${g.lost}.</p><div class="row"><button id="again">Play again</button><button class="go" id="mm2">Main menu</button></div>`);
  const st=g.set;$('again').onclick=()=>{newGame(m,d,0,st);$('over').hidden=true;setTab('b')};$('mm2').onclick=menu;sfx(w?'win':'lose')}

let last=0,acc=0,sv=0;
function frame(n){
  const dt=Math.min(.1,(n-last)/1000||0);last=n;
  if(g){
    if(!paused){acc+=dt;while(acc>=.033){g.prep?setup(.033):step(.033);acc-=.033}
      shake=Math.max(0,shake-dt);if(mark)mark.l-=dt;
      if(live()&&ctl)control(dt);
      else if(live()){let x=(keys.arrowright|0)-(keys.arrowleft|0),y=(keys.arrowdown|0)-(keys.arrowup|0);if(edge&&!drag){if(edge[0]<14)x=-1;if(edge[0]>View.w-14)x=1;if(edge[1]<14)y=-1;if(edge[1]>View.h-14)y=1}if(x||y){View.pan(x*dt,y*dt);fitOff()}
        }
      if(live()&&(sv+=dt)>15){sv=0;store.g=pack();keep()}}
    if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';
    if((engT-=dt)<=0){engT=.2;engines()}
    View.draw(n/1000,paused?0:dt);if(!(rt%3))ui();radar();
  }
  requestAnimationFrame(frame);
}
const hot=window.claude?.hot;hot?.snapshot?.(()=>g&&!g.demo&&!g.over?{g:pack()}:{});
async function boot(d){
  try{await View.init(p=>{$('ld').style.width=p*100+'%'})}catch(e){console.error(e);$('wait').innerHTML='<div>This game needs WebGL 3D graphics, which this browser or device has turned off. Try another browser, or turn on hardware acceleration.</div>';return}
  $('wait').remove();if(d&&d.g&&d.g.v===3)load(d.g);else{menu();setTab('b')}requestAnimationFrame(frame)}
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
