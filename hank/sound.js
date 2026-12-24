// Frontline Command: every sound is made in code from noise and tones, so there are no recordings. MIT licence, see LICENSE.txt
const Sound=(()=>{
let c=null,out,wet,hiss,loops={},last={},busy=0,on=true;
function setup(ctx){ // ctx can be an offline context, which is handy for testing
  c=ctx;last={};busy=0;const lim=c.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;lim.attack.value=.002;lim.release.value=.18;
  out=c.createGain();out.gain.value=.8;const soft=c.createWaveShaper(),cu=new Float32Array(1025);for(let i=0;i<1025;i++){const x=(i-512)/512*3;cu[i]=Math.tanh(x)*.95}soft.curve=cu;const pre=c.createGain();pre.gain.value=1/3;out.connect(lim).connect(pre).connect(soft).connect(c.destination);
  const n=c.sampleRate*2;hiss=c.createBuffer(1,n,c.sampleRate);const a=hiss.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
  // open-air echo
  const m=c.sampleRate*1.5|0,ir=c.createBuffer(2,m,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<m;i++){y+=((Math.random()*2-1)-y)*.22;d[i]=y*Math.pow(1-i/m,3.2)}}
  const v=c.createConvolver();v.buffer=ir;wet=c.createGain();wet.gain.value=.5;wet.connect(v).connect(out);loops={}}
function ready(){if(!on)return false;if(!c)try{setup(new(window.AudioContext||window.webkitAudioContext)())}catch(e){return false}if(c.state==='suspended')c.resume?.()?.catch?.(()=>{});return true}
const env=(g,t,v,at,dec)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(v*.03,t+at+dec);g.gain.linearRampToValueAtTime(0,t+at+dec+.03)};
// filtered noise burst: filter type, from Hz, to Hz, loudness, attack, decay
function N(d,t,type,f0,f1,v,at,dec,q=.7){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=hiss;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+at+dec);env(g,t,v,at,dec);s.connect(f).connect(g).connect(d);s.start(t,Math.random()*1.5);s.stop(t+at+dec+.05);return s}
// tone that slides from one pitch to another
function S(d,t,type,f0,f1,v,at,dec){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(15,f1),t+at+dec);env(g,t,v,at,dec);o.connect(g).connect(d);o.start(t);o.stop(t+at+dec+.05);return o}
const R=(a,b)=>a+Math.random()*(b-a);
const FX={
 rifle:(d,t)=>{N(d,t,'highpass',R(1500,2100),900,.4,.001,.045);N(d,t,'lowpass',1500,260,.45,.001,.11);S(d,t,'sine',210,70,.3,.001,.06)},
 mg:(d,t)=>{N(d,t,'bandpass',R(850,1150),380,.75,.001,.08);S(d,t,'triangle',165,52,.42,.001,.09)},
 cannon:(d,t)=>{N(d,t,'lowpass',2600,220,.7,.001,.16);S(d,t,'sine',150,44,.6,.001,.16)},
 brrt:(d,t)=>{const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=R(62,68);f.type='lowpass';f.frequency.value=1250;env(g,t,.34,.012,.2);o.connect(f).connect(g).connect(d);o.start(t);o.stop(t+.3);N(d,t,'bandpass',760,520,.5,.01,.18)},
 vulcan:(d,t)=>{for(let i=0;i<3;i++)N(d,t+i*.032,'bandpass',R(1100,1500),600,.5,.001,.03);S(d,t,'sawtooth',98,80,.14,.004,.11)},
 tank:(d,t)=>{N(d,t,'highpass',2200,900,.4,.001,.035);N(d,t,'lowpass',1700,90,1,.002,.5);S(d,t,'sine',118,30,.95,.002,.42);N(d,t+.05,'lowpass',420,60,.35,.05,.8)},
 big:(d,t)=>{N(d,t,'lowpass',1300,55,1.1,.003,.85);S(d,t,'sine',92,24,1.1,.003,.7);N(d,t+.08,'lowpass',300,45,.45,.08,1.3)},
 rocket:(d,t)=>{N(d,t,'lowpass',900,200,.6,.002,.1);N(d,t,'bandpass',620,2300,.55,.05,.34,1.1);N(d,t+.28,'bandpass',2100,480,.32,.08,.7,.9)},
 boomS:(d,t)=>{N(d,t,'lowpass',2400,140,.7,.001,.24);S(d,t,'sine',135,40,.5,.001,.2)},
 boom:(d,t)=>{N(d,t,'lowpass',1900,70,1,.002,.75);S(d,t,'sine',88,26,1,.002,.55);N(d,t+.1,'lowpass',380,50,.4,.1,1.1);for(let i=0;i<5;i++)N(d,t+R(.15,.75),'bandpass',R(900,3200),700,R(.03,.1),.001,R(.02,.06),2)},
 boomL:(d,t)=>{N(d,t,'highpass',1700,500,.35,.001,.07);N(d,t,'lowpass',1500,42,1.25,.004,1.4);S(d,t,'sine',74,19,1.25,.004,1);N(d,t+.14,'lowpass',260,38,.6,.15,2);for(let i=0;i<11;i++)N(d,t+R(.25,1.5),'bandpass',R(700,3000),500,R(.04,.13),.001,R(.03,.09),2)},
 jet:(d,t)=>{N(d,t,'bandpass',420,1700,.7,1.25,.35,.8);N(d,t+1.2,'bandpass',1500,220,.75,.12,1.9,.7);S(d,t+.5,'sine',1500,620,.05,.1,.9)},
 // controls: short radio and metal sounds instead of beeps
 select:(d,t)=>{N(d,t,'bandpass',2400,1900,.22,.001,.03,3);S(d,t,'triangle',620,560,.06,.002,.05)},
 move:(d,t)=>{N(d,t,'bandpass',1800,1700,.16,.002,.09,5);S(d,t+.02,'triangle',520,690,.08,.004,.07)},
 attack:(d,t)=>{N(d,t,'bandpass',1500,1400,.2,.002,.12,5);S(d,t+.02,'square',330,250,.045,.004,.06);S(d,t+.1,'square',330,250,.045,.004,.07)},
 error:(d,t)=>{S(d,t,'triangle',165,118,.2,.004,.13);S(d,t+.1,'triangle',140,98,.18,.004,.15)},
 build:(d,t)=>{S(d,t,'sine',95,42,.7,.002,.2);N(d,t,'lowpass',900,150,.45,.002,.2);for(const f of[1130,1710,2560])S(d,t+.12,'sine',f,f*.99,.05,.001,.28);N(d,t+.12,'bandpass',2600,1900,.2,.001,.05,2)},
 unit:(d,t)=>{N(d,t,'bandpass',2000,1500,.2,.002,.05,4);S(d,t+.02,'sine',85,62,.35,.01,.2);S(d,t+.03,'sawtooth',62,92,.09,.05,.25)},
 alarm:(d,t)=>{for(let i=0;i<3;i++){S(d,t+i*.3,'sawtooth',430,760,.09,.03,.2);S(d,t+i*.3,'sine',430,760,.12,.03,.2)}},
 horn:(d,t)=>{for(const[f,x,l]of[[196,0,.28],[196,.32,.14],[294,.5,.9]])for(const k of[1,1.005,2,3])S(d,t+x,'sawtooth',f*k,f*k,.1/k,.03,l);for(let i=0;i<4;i++){N(d,t+i*.16,'bandpass',1900,1300,.18,.001,.09);S(d,t+i*.16,'sine',150,70,.3,.002,.12)}},
 win:(d,t)=>{for(const[f,x,l]of[[262,0,.2],[330,.2,.2],[392,.4,.2],[523,.6,1.5]])for(const k of[1,1.004,1.5,2])S(d,t+x,'sawtooth',f*k,f*k,.085/k,.025,l);S(d,t+.6,'sine',110,55,.7,.004,.6);N(d,t+.6,'highpass',5000,3000,.16,.002,1.3)},
 lose:(d,t)=>{for(const[f,x,l]of[[220,0,.45],[208,.45,.45],[165,.9,1.6]])for(const k of[1,1.006,.5])S(d,t+x,'sawtooth',f*k,f*k*.985,.085,.05,l);S(d,t+.9,'sine',70,32,.7,.01,1.2)}
};
// shortest gap between two of the same sound, so big battles stay clear
const GAP={rifle:.055,mg:.07,cannon:.09,brrt:.085,vulcan:.1,tank:.07,big:.12,rocket:.09,boomS:.06,boom:.09,boomL:.14};
// volume of each sound, balanced by measuring them
const TRIM={rifle:5.38,mg:4.1,cannon:2.5,brrt:3.19,vulcan:5.76,tank:1.55,big:0.74,rocket:3.81,boomS:2.6,boom:1.06,boomL:0.7,jet:1.68,select:12,move:5.19,attack:4.33,error:1.89,build:1.42,unit:1.31,alarm:1.41,horn:1.44,win:0.57,lose:0.46};
function play(k,{v=1,pan=0,at=0}={}){
  if(!FX[k]||!ready())return;const t=c.currentTime+at+.005;if(t-(last[k]??-9)<(GAP[k]||.03)||busy>26&&GAP[k])return;last[k]=t;
  const g=c.createGain(),p=c.createStereoPanner?c.createStereoPanner():c.createGain();g.gain.value=v*(TRIM[k]||1)*(GAP[k]?R(.88,1.1):1);if(p.pan)p.pan.value=Math.max(-.8,Math.min(.8,pan));g.connect(p).connect(out);if(GAP[k]||k==='jet')p.connect(wet);
  busy++;FX[k](g,t);setTimeout(()=>{busy=Math.max(0,busy-1);g.disconnect();p.disconnect()},3600+at*1000)}
// engines that keep running while units are in view
function loop(k){if(loops[k])return loops[k];const g=c.createGain(),s=c.createBufferSource(),f=c.createBiquadFilter(),q=c.createGain();g.gain.value=0;s.buffer=hiss;s.loop=true;s.connect(f).connect(q).connect(g).connect(out);
  const lfo=(hz,depth)=>{const o=c.createOscillator(),a=c.createGain();o.type='sine';o.frequency.value=hz;a.gain.value=depth;o.connect(a).connect(q.gain);o.start()},hum=(type,hz,v)=>{const o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.value=hz;a.gain.value=v;o.connect(a).connect(q);o.start()};
  if(k==='rotor'){f.type='lowpass';f.frequency.value=480;q.gain.value=.5;lfo(12.5,.5);hum('triangle',44,.35)}
  if(k==='jets'){f.type='bandpass';f.frequency.value=900;f.Q.value=.6;q.gain.value=.55;lfo(.7,.12)}
  if(k==='engine'){f.type='lowpass';f.frequency.value=150;q.gain.value=.9;lfo(17,.35);hum('sawtooth',38,.12);hum('sawtooth',51,.08)}
  if(k==='wind'){f.type='bandpass';f.frequency.value=330;f.Q.value=.5;q.gain.value=.5;lfo(.13,.3)}
  s.start();return loops[k]=g}
function engines(l){if(!c||c.state==='closed')return;for(const k in l)if(l[k]>0||loops[k])loop(k).gain.setTargetAtTime(on?l[k]:0,c.currentTime,.25)}
return{play,engines,setup,FX,TRIM,get on(){return on},set on(v){on=v;if(c)out.gain.setTargetAtTime(v?.8:0,c.currentTime,.03)}}
})();
