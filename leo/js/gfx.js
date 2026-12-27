// Materials, sky, particles and the post-processing chain.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.2;}
float fb5(vec3 p){return n3(p)*.45+n3(p*2.1+7.)*.26+n3(p*4.3+3.)*.15+n3(p*8.7+1.)*.09+n3(p*17.)*.05;}\n`;
export const U = { time: { value: 0 } };

// Adds procedural grime, bump, panel lines and rim light to a standard material, so models need no texture files.
export function detail(m, o) {
  const { sc = 1, amt = .3, bump = .05, rough = .4, panel = 0, rim = null, fade = 60, wind = 0, ground = 0, wet = 0, win = 0, vein = 0 } = o, f = x => Number(x).toFixed(4), key = JSON.stringify(o);
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time;
    s.vertexShader = 'varying vec3 vO;varying vec3 vWN;uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vO=position;vWN=normal;
      #ifdef USE_INSTANCING
      ${win ? 'vO=(instanceMatrix*vec4(position,1.)).xyz;vWN=mat3(instanceMatrix)*normal;' : 'vO+=instanceMatrix[3].xyz*.37;'}
      ${wind ? `vec3 ip=instanceMatrix[3].xyz;float wv=sin(uT*1.7+ip.x*.23+ip.z*.19)+sin(uT*2.9+ip.x*.6)*.4;transformed.x+=wv*${f(wind)}*position.y*position.y;transformed.z+=wv*${f(wind * .6)}*position.y*position.y;` : ''}
      #endif`);
    s.fragmentShader = 'varying vec3 vO;varying vec3 vWN;uniform float uT;\n' + NOISE + 'float gH(vec3 p){return fb(p*.9)*.6+fb(p*3.7)*.3+n3(p*13.)*.1;}\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dn=fb(vO*${f(sc)});
        ${ground ? `float d2=fb(vO*${f(sc * 5)}),d3=fb(vO*.11);dn=dn*.55+d2*.45;diffuseColor.rgb*=.72+.56*d3;float vd=length(vViewPosition),sl=1.-normalize(vWN).y;float peb=smoothstep(.6,.7,n3(vO*7.))*smoothstep(55.,8.,vd);diffuseColor.rgb*=mix(1.,.62+.7*n3(vO*3.3),peb);float str=.5+.5*sin(vO.y*2.6+fb(vO*.6)*7.);diffuseColor.rgb*=mix(1.,.62+.6*str,smoothstep(.12,.4,sl));float pud=${wet ? 'smoothstep(.52,.6,fb(vO*vec3(.16,.02,.16)+3.))*smoothstep(.1,.03,sl)' : '0.'};diffuseColor.rgb*=1.-.55*pud;` : ''}
        ${vein ? 'float vn=1.-abs(n3(vO*4.2+fb(vO*3.)*1.6)*2.-1.);vn=pow(vn,7.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.45,.3,.42),vn*.75);diffuseColor.rgb*=.78+.45*smoothstep(.35,.7,n3(vO*11.));' : ''}
        diffuseColor.rgb*=mix(${f(1 - amt)},${f(1 + amt * .7)},dn);
        ${panel ? `vec3 q=abs(fract(vO*${f(panel)}+.13)-.5);float ln=max(smoothstep(.478,.492,q.x),smoothstep(.478,.492,q.z));diffuseColor.rgb*=1.-.45*ln;float rust=smoothstep(.56,.72,fb(vO*1.3+9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.07,.035),rust*${f(amt)});` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(dn-.5)*${f(rough)},.06,1.);${ground ? 'roughnessFactor=mix(roughnessFactor,.05,pud);' : ''}${wet && !ground ? 'roughnessFactor*=.6;' : ''}`)
      .replace('#include <normal_fragment_maps>', ground ? `#include <normal_fragment_maps>
        if(vd<90.){float e=.05,h0=gH(vO),hx=gH(vO+vec3(e,0,0))-h0,hz=gH(vO+vec3(0,0,e))-h0;float k=1.5*smoothstep(90.,6.,vd)*(1.-pud*.96);vec3 wn=normalize(normalize(vWN)-vec3(hx,0.,hz)*k/e*.28);${wet ? "wn=normalize(mix(wn,vec3(sin(vO.x*9.+uT*5.)*.012,1.,cos(vO.z*8.-uT*4.)*.012),pud*.9));" : ''}normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}` : `#include <normal_fragment_maps>
        {float fa=smoothstep(${f(fade)},4.,length(vViewPosition));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hh=dn*${f(bump)}*fa;float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;vec3 gr=sign(de)*(hx*r1+hy*r2);vec3 nn=abs(de)*normal-gr;if(dot(nn,nn)>1e-12)normal=normalize(nn);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${rim ? `totalEmissiveRadiance+=vec3(${rim.map(f)})*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);` : ''}${win ? `{vec3 an=abs(vWN);float u=an.x>an.z?vO.z:vO.x;vec2 g=vec2(u*.62,vO.y*.5),id=floor(g),q=fract(g);float r=h31(vec3(id,floor(an.x>an.z?vO.x*.05:vO.z*.05)));float on=step(.58,r)*step(an.y,.5)*step(.18,q.x)*step(q.x,.82)*step(.25,q.y)*step(q.y,.8);vec3 wc=r>.93?vec3(1.,.25,.7):r>.86?vec3(.2,.8,1.):vec3(1.,.72,.38);totalEmissiveRadiance+=wc*on*(.35+1.3*fract(r*91.));}` : ''}`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const std = (o, d) => detail(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), d);
export const MAT = {
  metal: std({ metalness: .72, roughness: .46 }, { sc: 2.2, amt: .45, bump: .035, rough: .7, panel: .9 }),
  hull: std({ metalness: .5, roughness: .34 }, { sc: 1.6, amt: .28, bump: .012, rough: .5, panel: .8 }),
  matte: std({ metalness: 0, roughness: .85 }, { sc: 2, amt: .4, bump: .07, rough: .3 }),
  rock: std({ metalness: .02, roughness: .92, flatShading: true }, { sc: 1.1, amt: .5, bump: .22, rough: .3 }),
  skin: std({ metalness: .02, roughness: .44 }, { sc: 6, amt: .5, bump: .045, rough: .5, rim: [.03, .03, .035], vein: 1 }),
  tower: std({ metalness: .35, roughness: .5 }, { sc: .5, amt: .35, bump: .02, rough: .4, win: 1 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .06, envMapIntensity: 1.6 }),
  crystal: std({ metalness: .25, roughness: .12, flatShading: true, emissive: 0xffffff, emissiveIntensity: .0 }, { sc: .8, amt: .3, bump: 0, rough: .1, rim: [.55, .35, .8] }),
  leaf: std({ metalness: 0, roughness: .8, side: THREE.DoubleSide }, { sc: 3, amt: .35, bump: 0, rough: .2, wind: .05 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
export const terrainMat = (wet = 0) => std({ metalness: .02, roughness: .95 }, { sc: .8, amt: .4, bump: .13, rough: .22, ground: 1, wet: wet ? 1 : 0 });

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
// Kit: glue primitive shapes together into one mesh per material. Keeps draw calls low.
export class Kit {
  constructor() { this.g = {}; }
  a(kind, geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1, boost = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); g.applyMatrix4(_m);
    _c.set(color); if (kind === 'glow') _c.multiplyScalar(boost === 1 ? 1.9 : boost); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([_c.r, _c.g, _c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (this.g[kind] ||= []).push(g); return this;
  }
  geo(kind) { const l = this.g[kind]; return l.length === 1 ? l[0] : mergeGeometries(l); }
  build(parent = new THREE.Group(), shadow = true) { for (const k in this.g) { const m = new THREE.Mesh(this.geo(k), MAT[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; parent.add(m); } return parent; }
  instances(list, parent, shadow = true) {  // list of {p,ry,s,c?}
    for (const k in this.g) { const m = new THREE.InstancedMesh(this.geo(k), MAT[k], list.length); list.forEach((t, i) => { _m.compose(new THREE.Vector3(...t.p), _q.setFromEuler(_e.set(t.rx || 0, t.ry || 0, t.rz || 0)), Array.isArray(t.s) ? new THREE.Vector3(...t.s) : new THREE.Vector3(t.s, t.s, t.s)); m.setMatrixAt(i, _m); if (t.c) m.setColorAt(i, t.c); }); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; m.frustumCulled = false; m.userData.inst = 1; parent.add(m); }
  }
}
export const G = {
  box: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d), cyl: (a = .5, b = .5, h = 1, n = 14, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  sph: (r = 1, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h), dome: (r = 1) => new THREE.SphereGeometry(r, 20, 10, 0, 6.2832, 0, 1.5708), cone: (r = .5, h = 1, n = 12) => new THREE.ConeGeometry(r, h, n),
  tor: (r = 1, t = .2, a = 6.2832) => new THREE.TorusGeometry(r, t, 8, 24, a), ico: (r = 1, d = 0) => new THREE.IcosahedronGeometry(r, d), oct: (r = 1) => new THREE.OctahedronGeometry(r), cap: (r = .2, h = .5) => new THREE.CapsuleGeometry(r, h, 4, 10),
  lathe: (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n),
  shape: (pts, d = .1) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .35, bevelThickness: d * .35, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return g; },
  rock: (seed = 1, d = 1) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .28 * Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 + seed * 2) + .18 * Math.sin(v.z * 5 + seed * 3); p.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } g.computeVertexNormals(); return g; },
};

export function makeSky(o) {
  const c = x => new THREE.Color(x), m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.time, top: { value: c(o.top) }, hor: { value: c(o.hor) }, bot: { value: c(o.bot) }, sd: { value: new THREE.Vector3(...o.sunDir).normalize() }, sc: { value: c(o.sun) }, stars: { value: o.stars || 0 }, neb1: { value: c(o.neb?.[0] || 0) }, neb2: { value: c(o.neb?.[1] || 0) }, neb: { value: o.neb ? 1 : 0 }, cloud: { value: o.cloud || 0 }, aur: { value: o.aurora || 0 }, disc: { value: o.disc ?? 1 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,bot,sd,sc,neb1,neb2;uniform float uT,stars,neb,cloud,aur,disc;${NOISE}
    float st(vec3 p,float s,float th){vec3 g=p*s,i=floor(g),f=fract(g)-.5;float h=h31(i);if(h<th)return 0.;vec3 o=(vec3(h31(i+3.),h31(i+7.),h31(i+11.))-.5)*.6;return smoothstep(.16,.0,length(f-o))*(.4+1.6*fract(h*713.));}
    void main(){vec3 p=normalize(d);float y=p.y;vec3 col=y>0.?mix(hor,top,pow(clamp(y*1.25,0.,1.),.55)):mix(hor,bot,pow(clamp(-y*3.,0.,1.),.6));
    float s=max(dot(p,sd),0.);
    if(neb>.5){float a=fb5(p*2.3+vec3(fb(p*3.)*1.6)),b=fb5(p*3.1+20.);float w=smoothstep(.42,.85,a);col+=neb1*w*1.5+neb2*smoothstep(.5,.85,b)*1.2;col+=mix(neb1,neb2,b)*pow(max(0.,1.-abs(p.y+.35*sin(p.x*2.))*2.6),3.)*.7;col*=.35+.9*fb5(p*7.);}
    if(stars>0.){float t=st(p,90.,.985)+st(p,170.,.982)*.7+st(p,42.,.993)*1.6;col+=vec3(.85,.92,1.)*t*stars*(neb>.5?1.6:smoothstep(-.02,.5,y));}
    if(aur>0.&&y>0.){float w=fb(vec3(p.xz/(y+.25)*1.3,uT*.05));float b=pow(max(0.,1.-abs(w-.5)*9.),2.);col+=mix(vec3(.1,1.,.55),vec3(.45,.2,1.),clamp(y*1.7,0.,1.))*b*smoothstep(.05,.35,y)*.75;}
    if(cloud>0.&&y>0.02){vec2 q=p.xz/(y+.12);float n=fb5(vec3(q*1.1+uT*.012,1.));float cl=smoothstep(.62-cloud*.24,.86-cloud*.2,n)*smoothstep(.02,.22,y);vec3 cc=mix(hor*.9+sc*.12,top*.6,smoothstep(.4,.9,n))+sc*pow(s,8.)*.5;col=mix(col,cc,cl*.85);}
    col+=sc*(pow(s,6.)*.16+pow(s,90.)*.6)*disc;col+=sc*smoothstep(.9988,.9994,s)*9.*disc;
    gl_FragColor=vec4(col,1.);}` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}

export function planetMat(b, hueShift = 0) {
  const c = x => { const k = new THREE.Color(x); if (hueShift) k.offsetHSL(hueShift, 0, 0); return k; }, L = b.liquid;
  return new THREE.ShaderMaterial({
    uniforms: { uT: U.time, a: { value: c(b.g1) }, b: { value: c(b.g2) }, c2: { value: c(b.cliff) }, l: { value: c(L ? L.c : b.g2) }, em: { value: L ? Math.min(L.e, 1.6) : 0 }, li: { value: L ? .47 : 0 }, at: { value: c(b.hor) }, cl: { value: b.cloud } },
    vertexShader: 'varying vec3 o,n,w;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 o,n,w;uniform vec3 a,b,c2,l,at;uniform float uT,em,li,cl;${NOISE}
    void main(){vec3 L=normalize(-w),V=normalize(cameraPosition-w);float h=fb5(o*2.6+4.),h2=fb5(o*9.);float hh=h*.75+h2*.25;vec3 g=mix(l,mix(b,a,smoothstep(.45,.65,hh)),smoothstep(li-.015,li+.02,hh));g=mix(g,c2,smoothstep(.56,.7,h2)*.6);
    float bump=(fb5(o*9.+L*.02)-h2)*9.;float df=dot(n,L);float lit=smoothstep(-.12,.5,df+bump*.18*step(0.,df));
    float ocean=1.-smoothstep(li-.015,li+.02,hh);vec3 col=g*lit*2.3;col+=l*em*ocean*1.1;col+=vec3(1.,.9,.75)*pow(max(dot(reflect(-L,n),V),0.),40.)*ocean*lit*.8;
    float cd=smoothstep(.72-cl*.25,.95-cl*.25,fb5(o*3.4+vec3(uT*.006,0.,0.)+fb(o*5.)*.6));col=mix(col,(vec3(1.)*.75+at*.35)*lit*1.7,cd*.75);
    float f=pow(clamp(1.-dot(n,V),0.,1.),2.6);col+=at*f*(lit*1.6+.05);gl_FragColor=vec4(col,1.);}` });
}
export function atmosphere(color) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'varying vec3 n,w;uniform vec3 c;void main(){vec3 V=normalize(cameraPosition-w),L=normalize(-w);float f=pow(clamp(-dot(n,V)*1.7,0.,1.),2.4);gl_FragColor=vec4(c*f*1.7*smoothstep(-.3,.5,dot(n,L)),f);}' });
}
export function liquidMat(c, e) {
  const m = new THREE.ShaderMaterial({
    fog: true, transparent: e < 1, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { c: { value: new THREE.Color(c) }, e: { value: e }, hor: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() } }]),
    vertexShader: '#include <fog_pars_vertex>\nvarying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <fog_pars_fragment>\nvarying vec3 w;uniform vec3 c,hor,sd;uniform float uT,e;${NOISE}
    void main(){vec3 p=vec3(w.xz*.09,uT*.09);float a=fb5(p+fb(p*2.+uT*.03)),b=fb(vec3(w.xz*.9,uT*.7));vec3 V=normalize(cameraPosition-w);vec3 N=normalize(vec3((fb(vec3(w.xz*.7+.3,uT*.6))-b)*.6,1.,(fb(vec3(w.xz*.7,uT*.6+.4))-b)*.6));float f=pow(clamp(1.-dot(N,V),0.,1.),4.);
    vec3 hot=c*(.25+2.6*pow(smoothstep(.3,.75,a),2.))*e+vec3(1.,.8,.3)*smoothstep(.66,.82,a)*e*.5;vec3 wat=mix(c*.35,hor,f*.85)+vec3(1.)*pow(max(dot(reflect(-V,N),sd),0.),120.)*3.+c*e*smoothstep(.55,.8,a);
    gl_FragColor=vec4(${e >= 1 ? 'hot' : 'wat'},${e >= 1 ? '1.' : '.88'});\n#include <fog_fragment>\n}` });
  m.uniforms.uT = U.time; return m;
}

// Pooled bolts, sparks and flash lights. One FX lives in whichever scene is active.
export class FX {
  constructor() {
    this.group = new THREE.Group(); this.N = 2600; this.i = 0; const N = this.N;
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.siz = new Float32Array(N); this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N).fill(1); this.s0 = new Float32Array(N); this.gr = new Float32Array(N); this.c0 = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1));
    this.pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute float size;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(size*h/max(-p.z,.1),220.);}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(c*a*a,a);}' });
    this.pts = new THREE.Points(g, this.pm); this.pts.frustumCulled = false; this.group.add(this.pts);
    this.bm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.5, 1, 3, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({}), 260); this.bm.frustumCulled = false; this.bm.setColorAt(0, new THREE.Color(1, 1, 1)); this.group.add(this.bm); this.bolts = [];
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 24, 1.8); this.group.add(l); return l; }); this.li = 0;
    this.beams = []; this.bmat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); this.bgeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5);
    this.rings = []; const M = this.M = 420; this.sp = new Float32Array(M * 3); this.sv = new Float32Array(M * 3); this.sl = new Float32Array(M); this.sm = new Float32Array(M).fill(1); this.sz = new Float32Array(M); this.ss = new Float32Array(M); this.sc = new Float32Array(M * 4); this.sb = new Float32Array(M * 4); this.si = 0;
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); h.setAttribute('col', new THREE.BufferAttribute(this.sc, 4)); h.setAttribute('size', new THREE.BufferAttribute(this.sz, 1)); this.sg = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: this.pm.uniforms.h, uT: U.time }, vertexShader: 'attribute float size;attribute vec4 col;varying vec4 c;varying float s;uniform float h;void main(){c=col;s=position.x*3.1+position.z*1.7;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(size*h/max(-p.z,.1),420.);}', fragmentShader: `varying vec4 c;varying float s;uniform float uT;${NOISE}void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float n=fb(vec3(q*4.+s,uT*.3+s));float a=smoothstep(1.,.15,d+(n-.5)*.9)*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb*(.65+n*.8),a);}` })); this.sg.frustumCulled = false; this.sg.renderOrder = 3; this.group.add(this.sg);
    const D = this.D = 60; this.dm = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 u;varying float s;void main(){u=position.xz;s=instanceMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying float s;${NOISE}void main(){float d=length(u);float a=smoothstep(1.,.2,d+(fb(vec3(u*4.,s))-.5)*.8);gl_FragColor=vec4(.015,.012,.01,a*.8);}` }), D); this.dm.frustumCulled = false; for (let i = 0; i < D; i++) this.dm.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.di = 0; this.group.add(this.dm);
  }
  smoke(x, y, z, vx, vy, vz, life, size, color, a = .5) { const i = this.si = (this.si + 1) % this.M, j = i * 3, k = i * 4; this.sp[j] = x; this.sp[j + 1] = y; this.sp[j + 2] = z; this.sv[j] = vx; this.sv[j + 1] = vy; this.sv[j + 2] = vz; this.sl[i] = this.sm[i] = life; this.ss[i] = size; _c.set(color); this.sb[k] = _c.r; this.sb[k + 1] = _c.g; this.sb[k + 2] = _c.b; this.sb[k + 3] = a; }
  puff(v, n, r, color, life = 1.6, a = .5) { for (let i = 0; i < n; i++) this.smoke(v.x + (Math.random() - .5) * r, v.y + Math.random() * r * .5, v.z + (Math.random() - .5) * r, (Math.random() - .5) * r * 1.6, .5 + Math.random() * r * .7, (Math.random() - .5) * r * 1.6, life * (.6 + Math.random() * .8), r * (.6 + Math.random() * .7), color, a); }
  scorch(x, y, z, r, n) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n || new THREE.Vector3(0, 1, 0)); this.dm.setMatrixAt(this.di = (this.di + 1) % this.D, _m.compose(new THREE.Vector3(x, y + .04, z), q, new THREE.Vector3(r, 1, r))); this.dm.instanceMatrix.needsUpdate = true; }
  p(x, y, z, vx, vy, vz, life, size, color, k = 2, grav = 0) { const i = this.i = (this.i + 1) % this.N, j = i * 3; this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz; this.life[i] = this.max[i] = life; this.s0[i] = size; this.gr[i] = grav; _c.set(color); this.c0[j] = _c.r * k; this.c0[j + 1] = _c.g * k; this.c0[j + 2] = _c.b * k; }
  burst(v, n, sp, size, color, life = .6, grav = 9, k = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), s = sp * (.3 + Math.random()); this.p(v.x, v.y, v.z, Math.cos(a) * r * s, z * s, Math.sin(a) * r * s, life * (.5 + Math.random() * .7), size * (.5 + Math.random()), color, k, grav); } }
  flash(v, color, int = 30, dist = 24, decay = 9) { const l = this.lights[this.li = (this.li + 1) % 3]; l.position.copy(v); l.color.set(color); l.intensity = int; l.distance = dist; l.userData.d = decay; }
  boom(v, r, color) { this.burst(v, 46, r * 3.2, r * .36, color, .7, 3, 2.4); this.burst(v, 26, r * 1.6, r * .7, 0xff9a50, .5, 0, 1); this.puff(v, 14, r * 1.1, 0x2c2826, 2.4, .62); this.puff(v, 6, r * .8, 0xb06a38, .7, .5); this.flash(v, color, r * 40, r * 9, 5); this.ring(v, r, color); }
  ring(v, r, color, flat = false) { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); m.material.color.multiplyScalar(2); m.position.copy(v); if (flat) m.rotation.x = -Math.PI / 2; m.userData = { t: 0, r, flat }; this.group.add(m); this.rings.push(m); }
  beam(a, b, w, color, life = .12, k = 3) { const m = new THREE.Mesh(this.bgeo, this.bmat.clone()); m.material.color.set(color).multiplyScalar(k); m.position.copy(a); m.lookAt(b); m.scale.set(w, w, a.distanceTo(b)); m.userData = { t: life, m: life, w }; this.group.add(m); this.beams.push(m); }
  zap(a, b, color) { let p = a.clone(); const n = 5, d = b.clone().sub(a); for (let i = 1; i <= n; i++) { const q = a.clone().addScaledVector(d, i / n); if (i < n) q.add(new THREE.Vector3((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(d.length() * .12)); this.beam(p, q, .035, color, .1, 4); p = q; } }
  slash(cam, color, dir, size) { const g = new THREE.RingGeometry(.55, 1, 40, 1, dir > 0 ? .15 : .7, 2.3), n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(color); for (let i = 0; i < n; i++) { const u = (i % 41) / 40, e = i > 40 ? 1 : .15, f = Math.pow(dir > 0 ? 1 - u : u, 1.6) * e * 2.2; c.set([k.r * f, k.g * f, k.b * f], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })), q = new THREE.Vector3(0, -.75, -.5).applyQuaternion(cam.quaternion); m.position.copy(cam.position).add(q); m.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, dir > 1 ? .9 : dir * -.35, 0))); m.scale.setScalar(size * .7); m.userData = { t: .5, r: size, flat: true, slash: 1 }; this.group.add(m); this.rings.push(m); }
  bolt(o) { if (this.bolts.length < 258) this.bolts.push(o); return o; }  // {p,v,life,color,len,w,dmg,foe,...}
  update(dt, cam) {
    const { pos, vel, life, max, col, c0, siz, s0, gr } = this;
    for (let i = 0; i < this.N; i++) { if (life[i] <= 0) { siz[i] = 0; continue; } const j = i * 3; life[i] -= dt; const k = Math.max(0, life[i] / max[i]); vel[j + 1] -= gr[i] * dt; const dr = 1 - 1.4 * dt; vel[j] *= dr; vel[j + 2] *= dr; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt; col[j] = c0[j] * k; col[j + 1] = c0[j + 1] * k; col[j + 2] = c0[j + 2] * k; siz[i] = s0[i] * (.4 + .6 * k); }
    for (let i = 0; i < this.M; i++) { if (this.sl[i] <= 0) { this.sz[i] = 0; continue; } const j = i * 3, k = i * 4; this.sl[i] -= dt; const q = Math.max(0, this.sl[i] / this.sm[i]), dr = 1 - 1.6 * dt; for (let c = 0; c < 3; c++) { this.sv[j + c] *= dr; this.sp[j + c] += this.sv[j + c] * dt; this.sc[k + c] = this.sb[k + c]; } this.sp[j + 1] += .5 * dt; this.sc[k + 3] = this.sb[k + 3] * Math.min(1, q * 1.6) * Math.min(1, (1 - q) * 9); this.sz[i] = this.ss[i] * (1.9 - q); } { const a = this.sg.geometry.attributes; a.position.needsUpdate = a.col.needsUpdate = a.size.needsUpdate = true; }
    const a = this.pts.geometry.attributes; a.position.needsUpdate = a.color.needsUpdate = a.size.needsUpdate = true;
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), f = new THREE.Vector3(0, 0, 1); let n = 0;
    for (const b of this.bolts) { v.copy(b.v).normalize(); q.setFromUnitVectors(f, v); s.set(b.w, b.w, b.len); _m.compose(b.p, q, s); this.bm.setMatrixAt(n, _m); _c.set(b.color).multiplyScalar(b.k || 4); this.bm.setColorAt(n, _c); n++; }
    this.bm.count = n; this.bm.instanceMatrix.needsUpdate = true; if (this.bm.instanceColor) this.bm.instanceColor.needsUpdate = true;
    for (const l of this.lights) l.intensity *= Math.exp(-(l.userData.d || 9) * dt);
    this.beams = this.beams.filter(b => { b.userData.t -= dt; const k = b.userData.t / b.userData.m; if (k <= 0) { this.group.remove(b); b.material.dispose(); return false; } b.scale.x = b.scale.y = b.userData.w * k; return true; });
    this.rings = this.rings.filter(r => { const u = r.userData; u.t += dt * 2.6; if (u.t >= 1) { this.group.remove(r); r.geometry.dispose(); r.material.dispose(); return false; } if (u.slash) { u.t += dt * .6; r.material.opacity = (1 - u.t) * 1.6; return true; } r.scale.setScalar(u.r * (.2 + 1.5 * Math.sqrt(u.t))); r.material.opacity = 1 - u.t; if (!u.flat && cam) r.quaternion.copy(cam.quaternion); return true; });
  }
  clear() { this.bolts.length = 0; this.life.fill(0); this.sl.fill(0); for (let i = 0; i < this.D; i++) this.dm.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.dm.instanceMatrix.needsUpdate = true; this.beams.forEach(b => this.group.remove(b)); this.rings.forEach(b => this.group.remove(b)); this.beams = []; this.rings = []; }
}

export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.7; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = true;
    this.cam = new THREE.PerspectiveCamera(74, 1, .06, 30000); this.pm = new THREE.PMREMGenerator(r); this.scale = 1;
    // The scene is drawn to its own target with a depth texture, so later passes can add contact shadows, sun shafts and ground mist.
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })); this.srt = null; this.ao = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.rp = { scene: new THREE.Scene(), camera: this.cam };
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pos = 'vec3 vp(vec2 q){float z=texture2D(tD,q).x;vec4 p=ip*vec4(q*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}';
    this.aoM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: null }, tS: { value: null }, ip: { value: new THREE.Matrix4() }, pr: { value: new THREE.Matrix4() }, sun: { value: new THREE.Vector3() }, aoOn: { value: 1 }, res: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: `varying vec2 u;uniform sampler2D tD,tS;uniform mat4 ip,pr;uniform vec3 sun;uniform float aoOn;uniform vec2 res;${pos}
      void main(){float ig=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));float d0=texture2D(tD,u).x,ao=0.;
      if(aoOn>.5&&d0<1.){vec3 P=vp(u);if(P.z>-70.&&P.z<-.9){vec2 e=1./res;vec3 px=vp(u+vec2(e.x,0.))-P,mx=P-vp(u-vec2(e.x,0.)),py=vp(u+vec2(0.,e.y))-P,my=P-vp(u-vec2(0.,e.y));vec3 dx=abs(px.z)<abs(mx.z)?px:mx,dy=abs(py.z)<abs(my.z)?py:my;vec3 N=normalize(cross(dx,dy));float R=1.1,sr=R*pr[1][1]*.5/-P.z;sr=min(sr,.22);
      for(int i=0;i<12;i++){float k=(float(i)+ig)/12.,a=float(i)*2.4+ig*6.283;vec2 q=u+vec2(cos(a)*res.y/res.x,sin(a))*sr*k;vec3 v=vp(q)-P;float l=length(v);ao+=max(0.,dot(N,v)/(l+.001)-.12)*smoothstep(R*1.6,R*.3,l);}ao=clamp(ao/12.*2.6,0.,1.)*smoothstep(70.,40.,-P.z);}}
      float ray=0.;if(sun.z>0.){vec2 st=(sun.xy-u)/18.;vec2 q=u+st*ig;for(int i=0;i<18;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture2D(tD,q).x>=1.){vec3 c=texture2D(tS,q).rgb;ray+=smoothstep(.8,3.5,dot(c,vec3(.33)));}q+=st;}ray=ray/18.*sun.z;}
      gl_FragColor=vec4(ao,ray,0.,1.);}` }); this.aoQ = new FullScreenQuad(this.aoM);
    this.fuse = new ShaderPass({ uniforms: { tS: { value: null }, tA: { value: null }, tD: { value: null }, ip: { value: new THREE.Matrix4() }, iv: { value: new THREE.Matrix4() }, sc: { value: new THREE.Color(1, 1, 1) }, mc: { value: new THREE.Color(1, 1, 1) }, mist: { value: 0 }, res: { value: new THREE.Vector2() } }, vertexShader: vs, fragmentShader: `varying vec2 u;uniform sampler2D tS,tA,tD;uniform mat4 ip,iv;uniform vec3 sc,mc;uniform float mist;uniform vec2 res;${pos}
      void main(){vec3 c=texture2D(tS,u).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);c=clamp(c,0.,24.);vec2 a=vec2(0.);for(int x=0;x<4;x++)for(int y=0;y<4;y++)a+=texture2D(tA,u+(vec2(float(x),float(y))-1.5)/res).xy;a/=16.;c*=1.-a.x*.8*(1.-smoothstep(1.,4.,dot(c,vec3(.33))));
      if(mist>0.){vec3 P=vp(u);float z=texture2D(tD,u).x;if(z<1.){vec3 w=(iv*vec4(P,1.)).xyz;float m=(1.-exp(-length(P)*.018))*smoothstep(7.,-5.,w.y)*mist;c=mix(c,mc,clamp(m,0.,.85));}}
      c+=sc*a.y*.55;gl_FragColor=vec4(c,1.);}` }); this.comp.addPass(this.fuse); this.look = { sunDir: null, sun: null, mist: 0, mc: null };
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .55, .92); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, warp: { value: 0 }, white: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float hurt,warp,t,white;void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c;float a=.0022+warp*.03;c.r=texture2D(tDiffuse,u-d*r*a*4.).r;c.g=texture2D(tDiffuse,u).g;c.b=texture2D(tDiffuse,u+d*r*a*4.).b;if(warp>.01){for(int i=1;i<9;i++)c+=texture2D(tDiffuse,.5+d*(1.-float(i)*.035*warp)).rgb;c/=9.;c+=vec3(.6,.85,1.)*warp*warp*.8;}
      float l=dot(c,vec3(.3,.6,.1));c=max(mix(vec3(l),c,1.42),0.);c=pow(c,vec3(1.18));c=mix(c,c*c*(3.-2.*c),.3);c*=1.-r*.75;c=mix(c,vec3(.75,.06,.03),hurt*smoothstep(.08,.5,r));c+=(fract(sin(dot(u*vec2(917.,613.)+t,vec2(12.98,78.2)))*43758.5)-.5)*.018;c=mix(c,vec3(1.,.97,.9),white*white);gl_FragColor=vec4(c,1.);}` }); this.comp.addPass(this.grade);
  }
  quality(q) { this.q = q; this.bloom.enabled = q !== 'low'; this.r.shadowMap.enabled = q !== 'low'; this.maxDpr = { low: .8, medium: 1.1, high: 1.6, ultra: 2 }[q]; this.scale = 1; this.srt?.dispose(); this.srt?.depthTexture?.dispose(); this.srt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q === 'low' ? 0 : 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.resize(); this.rp.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
  resize() { const w = innerWidth || 800, h = innerHeight || 600, d = Math.max(.45, Math.min(devicePixelRatio || 1, this.maxDpr || 1) * this.scale), W = Math.round(w * d), H = Math.round(h * d); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.srt?.setSize(W, H); const k = this.q === 'ultra' ? 1 : .5; this.ao.setSize(Math.max(2, W * k | 0), Math.max(2, H * k | 0)); this.aoM.uniforms.res.value.set(this.ao.width, this.ao.height); this.fuse.uniforms.res.value.set(this.ao.width, this.ao.height); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.h = H; }
  env(sky) { const s = new THREE.Scene(), old = sky.parent; s.add(sky); const t = this.pm.fromScene(s, 0, .1, 10); if (old) old.add(sky); else s.remove(sky); return t; }
  render(scene, cam, t) {
    this.rp.scene = scene; const r = this.r, L = this.look, a = this.aoM.uniforms, f = this.fuse.uniforms, D = this.srt.depthTexture; r.setRenderTarget(this.srt); r.clear(); r.render(scene, cam); let s = 0; if (L.sunDir && this.q !== 'low') { const v = L.sunDir.clone().multiplyScalar(1000).add(cam.position), fw = cam.getWorldDirection(new THREE.Vector3()).dot(L.sunDir); v.project(cam); s = Math.max(0, Math.min(1, (fw - .25) * 2)) * (L.ray ?? 1); a.sun.value.set(v.x * .5 + .5, v.y * .5 + .5, s); } else a.sun.value.z = 0;
    a.tD.value = f.tD.value = D; a.tS.value = f.tS.value = this.srt.texture; a.ip.value.copy(cam.projectionMatrixInverse); f.ip.value.copy(cam.projectionMatrixInverse); a.pr.value.copy(cam.projectionMatrix); f.iv.value.copy(cam.matrixWorld); a.aoOn.value = L.ao && this.q !== 'low' ? 1 : 0; f.tA.value = this.ao.texture; if (L.sun) f.sc.value.set(L.sun); if (L.mc) f.mc.value.set(L.mc).multiplyScalar(.9); f.mist.value = L.mist || 0;
    r.setRenderTarget(this.ao); this.aoQ.render(r); r.setRenderTarget(null); this.grade.uniforms.t.value = t % 10; this.comp.render();
  }
}
