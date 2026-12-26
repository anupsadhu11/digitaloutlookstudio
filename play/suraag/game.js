import * as T from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import * as C1 from './c1/case.js';
import * as C2 from './c2/case.js';
// ---- one engine, many cases: every case module exports the same names
const CASES={1:C1,2:C2};let C,ZONES,PEOPLE,EV,SPOT,EXIT,DOC,TALK,REFUSE,TIMES,EVENTS,COURT,ENDS,RANKS,HINTS,UI,CFG,KEY='suraag1';
const bind=n=>{C=CASES[n]||C1;({ZONES,PEOPLE,EV,SPOT,EXIT,DOC,TALK,REFUSE,TIMES,EVENTS,COURT,ENDS,RANKS,HINTS,UI,CFG}=C);KEY='suraag'+CFG.id};
let pick=window.__case||0;if(!pick)try{pick=+localStorage.getItem('suraag_case')||0}catch(e){}bind(pick||window.CASE||1);
const $=i=>document.getElementById(i), touch=matchMedia('(pointer:coarse)').matches,APP=!!window.APP,lite=touch||APP;
const fresh=()=>({ev:{},met:{},broke:{},open:{},asked:{},tried:{},hints:0,fails:0,lost:0,zone:CFG.start,lang:0,snd:1,hi:touch?0:1,tl:EVENTS.map(()=>'')});
let S=fresh(),saved=null;
const recall=()=>{const o=S;S=fresh();if(o){S.lang=o.lang;S.snd=o.snd;S.hi=o.hi}saved=null;try{saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){S.lang=saved.lang|0;S.snd=saved.snd??1;S.hi=saved.hi??S.hi}else if(!o){const p=JSON.parse(localStorage.getItem(KEY=='suraag1'?'suraag2':'suraag1')||'null');if(p){S.lang=p.lang|0;S.snd=p.snd??1;S.hi=p.hi??S.hi}}}catch(e){}};S=null;recall();
const AT=k=>(CFG.own&&CFG.own.has(k)?CFG.dir:'a/')+k; // a case brings its own files and borrows the rest
const D=x=>S.lang?String(x).replace(/\d/g,c=>'০১২৩৪৫৬৭৮৯'[c]):String(x);
const L=a=>a?a[S.lang]:'', save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;
const cam=new T.PerspectiveCamera(62,1,.05,80);cam.rotation.order='YXZ';
const pm=new T.PMREMGenerator(R),tl=new T.TextureLoader(),gl=new GLTFLoader();
// models travel as base64 inside .json so that every viewer is allowed to load them
const raw=u=>(APP||window.BIN)?fetch(u.replace('_m.json','.glb').replace('_b.json','.bin')).then(r=>r.arrayBuffer()):fetch(u).then(r=>r.json()).then(j=>{const s=atob(j.b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer}),glbs=u=>raw(u).then(b=>gl.parseAsync(b,''));
let scene=new T.Scene(),Z=null,busy=true,mode='menu';
const uT={value:0},uFlash={value:0},uRef={value:null},uRefM={value:new T.Matrix4()},uRefOn={value:0},uFlick={value:1},uTorch={value:0},uTd={value:new T.Vector3()};let vo=[0,0];
const rt=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});uRef.value=rt.texture;
// resolution follows the device: it drops as soon as frames run late, and climbs back only to a level that has held
const STEPS=[.68,.76,.85,1,1.2,1.45,1.75];let lv=lite?3:5,top_=6,fA=0,fN=0,good=0,refl=1;
const cap=()=>lite?(S.hi?6:4):(S.hi?6:4);
function size(){const w=innerWidth,h=innerHeight;lv=Math.min(lv,cap());const pr=Math.min(devicePixelRatio,STEPS[lv]);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;const k=(lite?(S.hi?.42:.28):S.hi?.55:.32);rt.setSize(Math.max(64,w*k|0),Math.max(64,h*k|0));fov();refKey='';}
let was=0,nogain=0,lock=0; // lock: a lower resolution did not help (battery saver caps the frame rate), so keep the sharp picture
function pace(ms){if(ms>120||lock)return;fA+=ms;if(++fN<36)return;const a=fA/fN;fA=fN=0;
  if(a>20.5){good=0;if(was){nogain=a>was*.94?nogain+1:0;if(nogain>1){lock=1;lv=Math.min(cap(),lv+2);was=0;resize_();return}}
    if(lv>0){was=a;top_=Math.max(0,lv-1);lv--;resize_()}else if(refl)refl=0}
  else{was=nogain=0;if(a<17.6){if(++good>9&&lv<Math.min(top_,cap())&&STEPS[lv]<devicePixelRatio){good=0;lv++;resize_()}}else good=0}}
function rest(){lock=was=nogain=good=0;top_=Math.min(6,top_+1);refl=1} // each new room gets a fresh chance
function resize_(){R.setPixelRatio(Math.min(devicePixelRatio,STEPS[lv]));R.setSize(innerWidth,innerHeight,false)}
const baseFov=()=>cam.aspect<.8?74:cam.aspect<1.3?66:58;
let refKey='';let fovT=62;function fov(){fovT=baseFov();cam.fov=fovT;cam.updateProjectionMatrix()}
addEventListener('resize',size);

const tex=(u,srgb=1)=>new Promise((ok,no)=>tl.load(u,t=>{t.flipY=false;if(srgb)t.colorSpace=T.SRGBColorSpace;ok(t)},undefined,()=>no(new Error(u))));
const matte=q=>lite&&q[2]>=.6&&!q[3];
function lit(m,floor){ // baked light only: drop the environment's diffuse part, dim reflections in dark corners
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uFlash,uRef,uRefM,uRefOn,uFlick,uTorch,uTd});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec4 vRp;varying vec3 vWn;uniform mat4 uRefM;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp_=modelMatrix*vec4(transformed,1.);vWp=wp_.xyz;vRp=uRefM*wp_;vWn=normalize(mat3(modelMatrix)*objectNormal);');
    let c=T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= [^;]+;/,'');
    c=c.replace('irradiance += lightMapIrradiance;','lightMapIrradiance*=uFlick;irradiance += lightMapIrradiance+uFlash*vec3(.9,1.15,1.6)*(.3+.7*max(vWn.y,0.));{vec3 t_=vWp-cameraPosition;float d_=length(t_);t_/=d_;irradiance+=uTorch*vec3(1.,.93,.80)*smoothstep(.80,.97,dot(t_,uTd))*max(.15,dot(-t_,vWn))*9./(.6+d_*d_);}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec4 vRp;varying vec3 vWn;uniform float uFlash,uRefOn,uFlick,uTorch;uniform vec3 uTd;uniform sampler2D uRef;')
     .replace('#include <lights_fragment_maps>',c+'\n#if defined(USE_LIGHTMAP)&&defined(USE_ENVMAP)&&defined(STANDARD)\nradiance*=clamp(dot(irradiance,vec3(.3333))*1.4+.06,0.,1.);\n#endif')
     .replace('#include <opaque_fragment>',(floor?`
      if(vWn.y>.9&&vWp.y<.08&&uRefOn>.5){vec3 V=normalize(cameraPosition-vWp);float f=${floor[2].toFixed(2)}+(1.-${floor[2].toFixed(2)})*pow(1.-max(V.y,0.),4.);vec2 q=vRp.xy/vRp.w;vec3 nw=inverseTransformDirection(normal,viewMatrix);q+=nw.xz*${floor[0]=='paving'?'.10':'.05'};
      vec3 r=vec3(0.);float lod=${floor[0]=='paving'?'2.2':floor[0]=='checker'?'1.4':'2.6'};r+=textureLod(uRef,q,lod).rgb*.5;r+=textureLod(uRef,q+vec2(.006,.0),lod+.6).rgb*.25;r+=textureLod(uRef,q-vec2(.0,.008),lod+.6).rgb*.25;outgoingLight+=min(r,vec3(6.))*f*${floor[1].toFixed(2)};}`:'')+'\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'L'+(floor?floor[0]:'');return m}

/* ---------- people ---------- */
const NP={};
const BEND=`uniform float uYaw,uPit,uNk,uTm;uniform vec2 uAx;vec3 bend(vec3 p){float w=smoothstep(uNk+.0,uNk+.095,p.y);float br=sin(uTm*1.35)*.5+.5;float c=smoothstep(uNk-.55,uNk-.22,p.y)*(1.-smoothstep(uNk-.12,uNk+.02,p.y));p.z+=c*br*.0055*step(uAx.y,p.z);p.y+=smoothstep(uNk-.5,uNk-.1,p.y)*br*.0028;
    p.x+=sin(uTm*.43)*.006*smoothstep(.2,1.4,p.y);p.z+=sin(uTm*.31+1.)*.005*smoothstep(.2,1.4,p.y);
    float a=uYaw*w,b=uPit*w;vec3 q=p-vec3(uAx.x,uNk+.05,uAx.y);q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;return q+vec3(uAx.x,uNk+.05,uAx.y);}`;
const EYEV=BEND+`uniform vec3 uC;varying vec3 vP;varying vec3 vN;varying vec3 vW;void main(){vP=position;vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec3 lp=uC+position*length(modelMatrix[0].xyz);vec3 b=bend(lp);mat4 root=modelMatrix;vec3 t=(viewMatrix*vec4(p,1.)).xyz;mat3 rt=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));vec3 w=(modelMatrix*vec4(0.,0.,0.,1.)).xyz+rt*(b-uC);vN=rt*position;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const EYEF=`uniform vec2 uG;uniform float uL;varying vec3 vP,vN,vW;
#include <common>
void main(){vec3 p=normalize(vP);vec3 g=normalize(vec3(uG,1.));float a=acos(clamp(dot(p,g),-1.,1.));vec3 c=vec3(.74,.66,.58);c=mix(c,vec3(.55,.28,.22),smoothstep(.75,1.25,a)*.7);vec2 q=p.xy-g.xy;float th=atan(q.y,q.x);float f=.8+.2*sin(th*23.)*sin(th*9.+1.);vec3 ir=mix(vec3(.16,.075,.03),vec3(.055,.025,.012),smoothstep(.2,.46,a))*f*1.5;c=mix(c,ir,1.-smoothstep(.44,.485,a));c=mix(c,vec3(.012,.008,.006),1.-smoothstep(.17,.20,a));float lid=smoothstep(.62,.05,p.y)*.75+.25;c*=uL*lid*(.6+.4*smoothstep(-.9,.2,p.y));vec3 V=normalize(cameraPosition-vW),N=normalize(vN);vec3 H1=normalize(V+normalize(vec3(-.4,.75,.6))),H2=normalize(V+normalize(vec3(.6,.3,.5)));c+=vec3(1.,.85,.65)*(pow(max(dot(N,H1),0.),900.)*2.2+pow(max(dot(N,H2),0.),600.)*.35)*step(p.y,.55);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function personMat(o){const u=o.u;const m=new T.MeshBasicMaterial({side:o.two?T.DoubleSide:T.FrontSide,map:o.map||null,vertexColors:!!o.vc});m.color.setScalar(o.sc);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uFlick,uQc:{value:o.qc||new T.Vector3()},uQs:{value:o.qs===undefined?1:o.qs}});
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   uniform float uYaw,uPit,uNk,uTm;uniform vec2 uAx;uniform vec3 uQc;uniform float uQs;
   vec3 bend(vec3 p){float w=smoothstep(uNk+.0,uNk+.095,p.y);float br=sin(uTm*1.35)*.5+.5;float c=smoothstep(uNk-.55,uNk-.22,p.y)*(1.-smoothstep(uNk-.12,uNk+.02,p.y));p.z+=c*br*.0055*step(uAx.y,p.z);p.y+=smoothstep(uNk-.5,uNk-.1,p.y)*br*.0028;
    p.x+=sin(uTm*.43)*.006*smoothstep(.2,1.4,p.y);p.z+=sin(uTm*.31+1.)*.005*smoothstep(.2,1.4,p.y);
    float a=uYaw*w,b=uPit*w;vec3 q=p-vec3(uAx.x,uNk+.05,uAx.y);q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;return q+vec3(uAx.x,uNk+.05,uAx.y);}`).replace('#include <project_vertex>','vec3 lq_=transformed*uQs+uQc;lq_=bend(lq_);transformed=(lq_-uQc)/uQs;\n#include <project_vertex>');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFlick;').replace('#include <opaque_fragment>','outgoingLight*=uFlick;\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'P'+(o.vc?1:0)+(o.map?1:0);return m}
async function person(n){const q=CFG.dir+n,[g,j,b,c,t]=await Promise.all([glbs(q+'_m.json'),fetch(q+'.json').then(r=>r.json()),tex(q+'_body.webp'),tex(q+'_cloth.webp'),tex(q+'_teeth.webp')]),hb=await raw(q+'_hair_b.json');
  const u={uYaw:{value:0},uPit:{value:0},uNk:{value:j.neck[2]+.015},uTm:uT,uAx:{value:new T.Vector2(j.neck[0],-j.neck[1]-.0)}},root=new T.Group(),P={root,u,j,mo:[],yaw:0,talk:0,blink:2};
  g.scene.updateMatrixWorld(true);const L_=[];g.scene.traverse(o=>{if(o.isMesh)L_.push(o)});
  for(const o of L_){const k=/^body/.test(o.name)?'body':/^hair/.test(o.name)?'hair':/^teeth/.test(o.name)?'teeth':'cloth';
   if(k!='hair'&&o.geometry.attributes.color)o.geometry.deleteAttribute('color');
   o.material=personMat({u,map:k=='body'?b:k=='cloth'?c:k=='teeth'?t:null,vc:k=='hair',two:k=='hair'||k=='cloth',sc:j.scale[k],qc:o.position.clone(),qs:o.scale.x});o.frustumCulled=false;if(o.morphTargetDictionary)P.mo.push(o);root.add(o)}
  {const h=new DataView(hb),nv=h.getUint32(0,true),ni=h.getUint32(4,true),lo=[8,12,16].map(o=>h.getFloat32(o,true)),sz=h.getFloat32(20,true),sc=h.getFloat32(24,true),q=new Uint16Array(hb,28,nv*4),k=new Uint8Array(hb,28+nv*8,nv*4),p=new Float32Array(nv*3),cl=new Float32Array(nv*3);
   for(let i=0;i<nv;i++)for(let a=0;a<3;a++){p[i*3+a]=q[i*4+a]/65535*sz+lo[a];cl[i*3+a]=(k[i*4+a]/255)**2}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(cl,3));g.setIndex(new T.BufferAttribute(new Uint32Array(hb.slice(28+nv*12)),1));const o=new T.Mesh(g,personMat({u,vc:1,two:1,sc}));o.frustumCulled=false;root.add(o)}
  // eyes: drawn by shader so the iris stays sharp and can follow you
  const ey=j.eyes||(await get('eyes',()=>fetch('a/eyes.json').then(r=>r.json())))[n],gz={value:new T.Vector2()};P.gz=gz.value;
  for(const e of ey){const m=new T.ShaderMaterial({uniforms:{...u,uC:{value:new T.Vector3(e[0],e[1],e[2])},uG:gz,uL:{value:j.eyel||SKIN[n]}},vertexShader:EYEV,fragmentShader:EYEF}),o=new T.Mesh(eyeGeo,m);o.scale.setScalar(e[3]*1.012);o.position.set(e[0],e[1],e[2]);o.frustumCulled=false;root.add(o)}
  b.anisotropy=8;return P}
const eyeGeo=new T.SphereGeometry(1,28,20),SKIN={dutta:.34,owner:.46,priest:.62,malati:.24,ritwik:.36};
const mor=(P,n,v)=>{for(const o of P.mo){const i=o.morphTargetDictionary[n];if(i!==undefined)o.morphTargetInfluences[i]=v}};

/* ---------- locations ---------- */
const cache={};const get=(k,f)=>cache[k]||(cache[k]=f());
async function loadZone(name,from){busy=true;$('marks').innerHTML='';mk=[];$('fade').style.opacity=1;await wait(from?420:0);
  $('load').hidden=false;$('lt').textContent=L(ZONES[name]);bar(.04);
  if(Z){Z.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose()});Z.own.forEach(t=>t.dispose());scene=new T.Scene();for(const k in NP)delete NP[k]}
  const DR=CFG.dir,J=await fetch(`${DR}z_${name}.json`).then(r=>r.json());let done=0;const P=[],step=p=>{P.push(p);return p.then(x=>{bar(.05+.9*(++done/P.length));return x})};
  const glb=step(glbs(`${DR}z_${name}_m.json`)),lm=step(tex(`${DR}l_${name}.webp`)),en=step(tex(`${DR}e_${name}.webp`));
  const mats={},own=[];for(const m in J.mats){const q=J.mats[m];if(q[0][0]!='#'){mats[m]=[step(get('t_'+q[0],()=>tex(AT(`t_${q[0]}.webp`)))),matte(q)?null:step(get('n_'+q[0],()=>tex(AT(`n_${q[0]}.webp`),0)))]}}
  const dec={};for(const d of[...J.dec,...(J.cards||[]),...(J.sky!==undefined?['sky']:[])])dec[d]=step(get(DR+'d_'+d,()=>tex(`${DR}d_${d}.webp`)));const chars=J.chars.map(c=>step(person(c.n)));
  await Promise.all(P);
  const lmT=await lm,envT=await en;envT.flipY=true;envT.mapping=T.EquirectangularReflectionMapping;envT.needsUpdate=true;const env=pm.fromEquirectangular(envT);own.push(lmT,envT,env);lmT.channel=1;lmT.anisotropy=lite?2:4;
  const root=(await glb).scene,floorMesh=[];const Q=CFG.zone[name];scene.background=new T.Color(Q.bg);if(J.fog)scene.fog=new T.Fog(new T.Color(...J.fog[0]),J.fog[1],J.fog[2]);if(J.sky!==undefined)scene.add(skyDome(await dec.sky,J.sky,Q));
  const all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});
  for(const o of all){const n=o.material.name.replace(/\.\d+$/,'');let m;
   if(n.startsWith('S_')){const t=await dec[n.slice(2)];t.anisotropy=2;m=cardMat(t,Q.card||1);o.userData.fx=1}
   else if(n.startsWith('E_')){const e=J.em[n];m=new T.MeshBasicMaterial({side:T.DoubleSide});m.color.setRGB(e[0][0],e[0][1],e[0][2]).multiplyScalar(Math.min(e[1],n=='E_flame'?9:6)*(n=='E_win'?.42:n=='E_nbr'?.3:1));if(n=='E_flame'&&CFG.id>1)flameMat(m);m.fog=false}
   else if(n.startsWith('D_')){const t=await dec[n.slice(2)];t.anisotropy=8;const e=J.em[n];if(CFG.id==1&&e){m=new T.MeshBasicMaterial({map:t});m.color.setScalar(n=='D_tv'?1.15:.9)}else m=lit(lite?new T.MeshLambertMaterial({map:t}):new T.MeshStandardMaterial({map:t,roughness:n=='D_rug'?.95:.7,envMapIntensity:J.env}));if(n=='D_poster1'||n=='D_stone'){t.wrapS=T.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide});m.color.setScalar(n=='D_stone'?.62:.2)}if(n=='D_plate')m.side=T.DoubleSide;if(n=='D_rug'||n=='D_rug2')m.polygonOffset=true;if(CFG.id>1){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2}}
   else{const q=J.mats[n],fl=Q.floor&&Q.floor[0]==n?Q.floor:null;m=matte(q)?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:q[2],metalness:q[3],envMapIntensity:J.env*(q[3]?1.15:.9)});
    if(q[0][0]=='#')m.color.set(q[0]);else{const[a,b]=await Promise.all(mats[n]);for(const t of[a,b])if(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=lite?4:8}m.map=a;if(b){m.normalMap=b;m.normalScale.setScalar(fl?.7:.9)}}
    if(n=='glass')m.emissive.set(0x050a13);if(n=='curtain'||n=='glass'||n=='leaf'||n=='gfab'||n=='denim'||CFG.id>1&&/^(tin|velvet|sheet|greenp|china|steel|silver|clay|ply|liquor|fl_|jeep)/.test(n))m.side=T.DoubleSide;lit(m,fl);if(fl){floorMesh.push(o);if(n=='paving')m.color.setScalar(.72)}if(n=='pavdry')m.color.set('#fff2d8').multiplyScalar(1.7)}
   if(!n.startsWith('E_')&&(m.isMeshStandardMaterial||m.isMeshLambertMaterial)){m.lightMap=lmT;m.lightMapIntensity=J.lm*Math.PI;if(m.isMeshStandardMaterial)m.envMap=env.texture}
   o.material=m}
  scene.add(root);
  for(let i=0;i<J.chars.length;i++){const c=J.chars[i],p=await chars[i];p.root.position.set(...c.p);p.root.rotation.y=c.r;p.r=c.r;scene.add(p.root);NP[c.n]=p}
  for(const s of J.spr){const m=new T.SpriteMaterial({map:glowTex,color:new T.Color(...s.c),transparent:true,opacity:s.a*.8,blending:T.AdditiveBlending,depthWrite:false});const sp=new T.Sprite(m);sp.position.set(...s.p);sp.scale.setScalar(s.s);scene.add(sp)}
  Z={name,J,own,scene,floorMesh};R.toneMappingExposure=Q.expo;if(Q.rain)rain(name);if(Q.mist)mist(Q.mist);
  place(name,from);marks();refKey='';
  {const used=new Set(),cull=[];scene.traverse(o=>{if(o.material){for(const k of['map','normalMap','lightMap'])if(o.material[k]){used.add(o.material[k]);R.initTexture(o.material[k])}if(o.frustumCulled){o.frustumCulled=false;cull.push(o)}}});
   if(R.compileAsync)await R.compileAsync(scene,cam).catch(()=>{});tick(0,1);for(const o of cull)o.frustumCulled=true;
   if(lite)for(const k in cache)if(/^[tnd]_/.test(k))cache[k].then(t=>{if(t.isTexture&&!used.has(t))t.dispose()})}
  fA=fN=0;rest();S.zone=name;save();amb();
  $('load').hidden=true;where();$('fade').style.opacity=0;busy=false}
// what is still unexamined here, so nobody has to hunt blindly
function where(){const h=Object.keys(Z.J.hot).filter(k=>SPOT[k]&&(SPOT[k].ev||SPOT[k].act)),d=h.filter(seen).length;$('place').innerHTML='';$('place').append(L(ZONES[Z.name]));if(h.length){const s=el('<small></small>');s.textContent=S.lang?`${D(h.length)}টির মধ্যে ${D(d)}টি প্রমাণ`:`${d} of ${h.length} clues`;$('place').append(s)}}
const seen=k=>{const s=SPOT[k];return s.ev?s.ev.every(e=>S.ev[e]):s.done?!!S.ev[s.done]:0};
/* the hills outside: a painted panorama that never moves closer */
function skyDome(t,az,Q){t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,uniforms:{t:{value:t},k:{value:Q.sky||1},a:{value:az*Math.PI/180}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'uniform sampler2D t;uniform float k,a;varying vec3 d;void main(){vec3 n=normalize(d);float z=atan(n.x,-n.z)+a,e=degrees(asin(n.y));vec3 c=texture2D(t,vec2(z/6.2831853,1.-clamp((e+25.)/65.,.002,.997))).rgb;c=mix(c,vec3(.42,.56,.74),smoothstep(34.,75.,e));gl_FragColor=vec4(c*k,1.);}'});
 const o=new T.Mesh(new T.SphereGeometry(10,48,32),m);o.frustumCulled=false;o.renderOrder=5;return o}
function cardMat(t,k){const m=new T.MeshBasicMaterial({map:t,alphaTest:.42,side:T.DoubleSide,vertexColors:true});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <color_vertex>',`#include <color_vertex>\nvColor.rgb=vColor.rgb*vColor.rgb*${(3.6*k).toFixed(2)};`).replace('#include <begin_vertex>','#include <begin_vertex>\nfloat q_=1.-uv.y;vec3 w_=(modelMatrix*vec4(position,1.)).xyz;transformed.x+=q_*q_*sin(uT*1.3+w_.x*.7+w_.z*.5)*.012;')};m.customProgramCacheKey=()=>'S'+k;return m}
function flameMat(m){m.transparent=true;m.blending=T.AdditiveBlending;m.depthWrite=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;varying float hF;').replace('#include <begin_vertex>','#include <begin_vertex>\nhF=position.y*.5+.5;transformed.y*=1.+.12*sin(uT*9.+position.x*7.);transformed.x+=hF*hF*.09*sin(uT*7.+position.y*5.+position.z*9.);transformed.z+=hF*hF*.09*sin(uT*8.3+position.y*6.+position.x*9.);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float hF;').replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(1.),vec3(.5,.12,.03),smoothstep(.2,1.,hF));diffuseColor.a=.55*(1.-smoothstep(.55,1.,hF));\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'F'}
let fogs=[];function mist(L_){fogs=[];for(const[x,y,z,w,a]of L_){const m=new T.SpriteMaterial({map:mistTex,color:0xd8d6d2,transparent:true,opacity:a,depthWrite:false,fog:false}),s=new T.Sprite(m);s.position.set(x,y,z);s.scale.set(w,w*.42,1);s.userData.x=x;scene.add(s);fogs.push(s)}}
const mistTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');for(let i=0;i<26;i++){const x=50+Math.random()*156,y=44+Math.random()*44,r=20+Math.random()*30,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,256,128)}return new T.CanvasTexture(c)})();
const wait=t=>new Promise(r=>setTimeout(r,t)),bar=v=>$('lb').style.width=v*100+'%';
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.12,'rgba(255,255,255,.5)');q.addColorStop(.4,'rgba(255,255,255,.12)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function rain(n){const N=S.hi?1500:800,g=new T.BufferGeometry(),p=new Float32Array(N*6),e=new Float32Array(N*2),B=n=='gate'?[-10,10,-.5,14]:[2.3,9.7,-8.9,-.1];
  for(let i=0;i<N;i++){const x=B[0]+Math.random()*(B[1]-B[0]),z=B[2]+Math.random()*(B[3]-B[2]),y=Math.random()*9;p.set([x,y,z,x,y,z],i*6);e[i*2]=0;e[i*2+1]=1}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT,uFlash},vertexShader:'attribute float e;uniform float uT;varying float a;void main(){vec3 p=position;float s=9.+fract(p.x*7.3)*3.;p.y=mod(p.y-uT*s,9.)+e*.34;p.x+=e*.03;vec4 v=viewMatrix*vec4(p,1.);a=smoothstep(14.,2.,-v.z)*smoothstep(.4,1.2,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'varying float a;uniform float uFlash;void main(){gl_FragColor=vec4(vec3(.62,.70,.82)*(.16+uFlash),a*.55);}'});
  const l=new T.LineSegments(g,m);l.frustumCulled=false;l.userData.fx=1;scene.add(l);
  const M=S.hi?170:80,q=new T.InstancedMesh(new T.RingGeometry(.7,1,14).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT},vertexShader:'uniform float uT;varying float a;void main(){vec4 o=instanceMatrix*vec4(0,0,0,1);float t=fract(uT*1.7+o.x*13.7+o.z*7.1);a=(1.-t)*.16;gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+position*(.01+t*.09),1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.8,.85,.9,a);}'}),M),mm=new T.Matrix4();
  for(let i=0;i<M;i++){let x,z;do{x=B[0]+Math.random()*(B[1]-B[0]);z=B[2]+Math.random()*(B[3]-B[2])}while(n=='gate'&&((Math.abs(x+4.1)<1&&Math.abs(z-5.4)<2.3)||(z<2.5&&Math.abs(x)<3.4)));mm.setPosition(x,.012,z);q.setMatrixAt(i,mm)}q.frustumCulled=false;q.userData.fx=1;scene.add(q)}

/* ---------- moving ---------- */
const me={x:0,y:0,z:0,yaw:0,pit:0,vx:0,vz:0,step:0,auto:null},keys={},joy={x:0,y:0};
function ground(x,z){const n=Z.name;if(CFG.id>1){for(const f of Z.J.floor||[])if(x>f[0]&&x<f[2]&&-z>f[1]&&-z<f[3])return f[4];return 0}if(n=='gate')return Math.abs(x)<3.2&&z<2.5?Math.min(.45,Math.max(0,(2.5-z)/.8*.45)):0;
  if(n=='court'){const y=-z;if(y>9.2)return .75;if(y>7.95&&Math.abs(x-6)<2.8)return(y-7.95)/1.25*.75;if(x<2.2||x>9.8||y<.12)return .18}return 0}
function blocked(x,z){const b=Z.J.bounds,r=.27;if(x<b[0]||x>b[2]||z<b[1]||z>b[3])return 1;for(const c of Z.J.col)if(x>c[0]-r&&x<c[2]+r&&z>c[1]-r&&z<c[3]+r)return 1;
  for(const c of Z.J.chars){const dx=x-c.p[0],dz=z-c.p[2];if(dx*dx+dz*dz<.3)return 1}
  if(Z.name=='court'&&CFG.id==1){const y=-z,s=y>7.95&&y<9.3;if(s&&Math.abs(x-6)>2.7&&x>2.3&&x<9.7)return 1}return 0}
function place(n,from){const b=Z.J.bounds;me.auto=null;me.vx=me.vz=0;me.pit=0;let x=0,z=10.6,yaw=0;if(CFG.id>1){[x,z,yaw]=Z.J.spawn;const k=from&&Object.keys(EXIT[n]).find(k=>EXIT[n][k]==from);if(k&&Z.J.hot[k].sp)[x,z,yaw]=Z.J.hot[k].sp;from=0}
  if(from&&EXIT[n]){const k=Object.keys(EXIT[n]).find(k=>EXIT[n][k]==from),h=Z.J.hot[k].p,d=[Math.abs(h[0]-b[0]),Math.abs(h[2]-b[1]),Math.abs(h[0]-b[2]),Math.abs(h[2]-b[3])],i=d.indexOf(Math.min(...d));x=h[0];z=h[2];
   if(i==0){x=b[0]+.6;yaw=-Math.PI/2}if(i==1){z=b[1]+.6;yaw=Math.PI}if(i==2){x=b[2]-.6;yaw=Math.PI/2}if(i==3){z=b[3]-.6;yaw=0}}
  Object.assign(me,{x,z,yaw,y:0});me.y=ground(x,z)}
const canvas=$('c');let drag=null;
canvas.addEventListener('pointerdown',e=>{audio();if(mode!='play')return;if(e.pointerType=='touch'&&e.clientX<innerWidth*.42&&sj===null){sj=e.pointerId;canvas.setPointerCapture(sj);Object.assign(st.style,{left:e.clientX-60+'px',top:e.clientY-60+'px',bottom:'auto'});sm(e);return}if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===sj){sm(e);return}if(!drag||drag.id!=e.pointerId||mode!='play')return;const k=e.pointerType=='mouse'?-.0036:.0052;me.yaw-=(e.clientX-drag.x)*k;me.pit=Math.max(-1.25,Math.min(1.1,me.pit-(e.clientY-drag.y)*k));drag.x=e.clientX;drag.y=e.clientY});
for(const t of['pointerup','pointercancel'])canvas.addEventListener(t,e=>{if(e.pointerId===sj){offStick();return}if(drag&&drag.id==e.pointerId)drag=null});
const st=$('stick');let sj=null;const sm=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-60)/46,y=(e.clientY-r.top-60)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;st.firstChild.style.transform=`translate(${x*36}px,${y*36}px)`;me.auto=null};
st.addEventListener('pointerdown',e=>{audio();sj=e.pointerId;st.setPointerCapture(sj);sm(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===sj)sm(e)});for(const t of['pointerup','pointercancel'])st.addEventListener(t,offStick);function offStick(){sj=null;joy.x=joy.y=0;st.firstChild.style.transform='';st.style.left=st.style.top=st.style.bottom=''}
addEventListener('keydown',e=>{if(/SELECT|INPUT/.test(e.target.tagName))return;keys[e.code]=1;if(e.code=='Escape'){if(mode=='sheet')closeSheet();else if(mode=='talk')endTalk()}if(e.code=='KeyN'&&mode=='play')notebook()});addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
function walk(dt){let f=-joy.y+(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=joy.x+(keys.KeyD?1:0)-(keys.KeyA?1:0);me.yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*1.8;
  if(f||s)me.auto=null;let sp=2.15,wx=0,wz=0;const l=Math.hypot(f,s);if(l>.05){const k=Math.min(1,l)/l*sp,sn=Math.sin(me.yaw),cs=Math.cos(me.yaw);wx=(-sn*f+cs*s)*k;wz=(-cs*f-sn*s)*k}
  if(me.auto){const a=me.auto,dx=a.p[0]-me.x,dz=a.p[2]-me.z,d=Math.hypot(dx,dz);a.t+=dt;const ty=Math.atan2(-dx,-dz);me.yaw+=wrap(ty-me.yaw)*Math.min(1,dt*4);me.pit+=(Math.atan2(a.p[1]-me.y-1.58,Math.max(d,.4))-me.pit)*Math.min(1,dt*3);
   if(d<a.reach||a.t>5||a.stuck>.5){me.auto=null;a.fn();return}wx=dx/d*2.5;wz=dz/d*2.5;const ox=me.x,oz=me.z;a.chk=()=>{a.stuck=Math.hypot(me.x-ox,me.z-oz)<.25*2.5*dt?(a.stuck||0)+dt:0}}
  const k=Math.min(1,dt*9);me.vx+=(wx-me.vx)*k;me.vz+=(wz-me.vz)*k;const nx=me.x+me.vx*dt,nz=me.z+me.vz*dt;if(!blocked(nx,me.z))me.x=nx;else me.vx=0;if(!blocked(me.x,nz))me.z=nz;else me.vz=0;if(me.auto&&me.auto.chk)me.auto.chk();
  me.y+=(ground(me.x,me.z)-me.y)*Math.min(1,dt*10);const v=Math.hypot(me.vx,me.vz);const o=me.step;me.step+=v*dt*1.45;if(v>.4&&(o|0)!=(me.step|0))foot()}
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};

/* ---------- marks on things ---------- */
let mk=[];const V=new T.Vector3();
function marks(){const box=$('marks');box.innerHTML='';mk=[];for(const id in Z.J.hot){const h=Z.J.hot[id];let c='',lb,reach=1.75;
   if(id[0]=='x'&&id[1]=='_'){c='ex';lb=`${L(UI.go)}: ${L(ZONES[EXIT[Z.name][id]])}`;if(S.lang)lb=L(ZONES[EXIT[Z.name][id]]);reach=1.5}else if(id.startsWith('n_')){c='np';lb=L(PEOPLE[id.slice(2)].n);reach=1.7}else{lb=L(SPOT[id].l);reach=CFG.reach[id]||reach}
   const b=el(`<button class="mk ${c}"><i></i><span></span></button>`);b.lastChild.textContent=lb;b.setAttribute('aria-label',lb);b.onclick=()=>{if(mode!='play'||busy)return;audio();const go=()=>act(id),d=Math.hypot(h.p[0]-me.x,h.p[2]-me.z);if(d<reach+.5)go();else me.auto={p:h.p,reach,fn:go,t:0}};box.append(b);mk.push({id,h,b,c})}doneMarks()}
function doneMarks(){if(Z&&!busy)where();for(const m of mk){const s=SPOT[m.id];m.b.classList.toggle('done',!!(s&&((s.ev&&s.ev.every(e=>S.ev[e]))||(s.done&&S.ev[s.done])||(!s.ev&&!s.act&&S.asked[m.id]))||m.id.startsWith('n_')&&S.met[m.id.slice(2)]&&TALK[m.id.slice(2)].s.every(q=>S.broke[q.id])&&TALK[m.id.slice(2)].q.every((q,i)=>S.asked[m.id.slice(2)+i])))}}
function drawMarks(){const w=innerWidth,h=innerHeight,on=mode=='play'&&!busy;for(const m of mk){const p=m.h.p;V.set(...p);const d=Math.hypot(p[0]-cam.position.x,p[2]-cam.position.z);V.project(cam);const far=m.c=='ex'?14:m.c=='np'?12:CFG.zone[Z.name].far||5.5,v=on&&V.z<1&&Math.abs(V.x)<1.05&&Math.abs(V.y)<1.05&&d<far;m.b.style.display=v?'':'none';if(v){m.b.style.transform=`translate(${(V.x*.5+.5)*w}px,${(-V.y*.5+.5)*h}px)`;m.b.style.opacity=Math.min(1,(far-d)/1.5+.15);m.b.classList.toggle('near',d<(m.c?6:3)&&Math.abs(V.x)<.72)}}}
function act(id){me.vx=me.vz=0;if(id.startsWith('x_')){sfx('door');loadZone(EXIT[Z.name][id],Z.name);return}if(id.startsWith('n_')){talk(id.slice(2));return}
  const s=SPOT[id];S.asked[id]=1;if(s.act){if(S.ev[s.done])examine(s.done);else C.ACT[s.act](api);return}
  if(!s.ev){focus(id,L(s.l),L(s.t));save();doneMarks();return}
  const e=s.ev[0],isNew=!S.ev[e];note(e,1);if(EV[e].i)examine(e,s.t,isNew);else focus(id,L(EV[e].n),L(EV[e].d))}
function note(e,quiet){if(S.ev[e])return;S.ev[e]=Object.keys(S.ev).length+1;save();sfx('note');toast(`${L(UI.newev)}: ${L(EV[e].n)}`);hud();doneMarks()}
let tt;function toast(t){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),1900)}
function hud(){$('bn').innerHTML=`${L(UI.note)}<b>${D(Object.keys(S.ev).length)}</b>`;$('bh').textContent=L(UI.hint)}

/* ---------- camera shots ---------- */
let shot=null,torch=0;const cp=new T.Vector3(),cq=new T.Quaternion(),mtx=new T.Matrix4(),tmpc=new T.PerspectiveCamera();
function focus(id,title,text){const p=Z.J.hot[id].p,d=new T.Vector3(me.x-p[0],0,me.z-p[2]).normalize();let pos=new T.Vector3(p[0]+d.x*1.15,Math.max(p[1]+.12,.4),p[2]+d.z*1.15);const look=new T.Vector3(...p),F=CFG.focus[id]||{};if(F.p)pos.set(p[0]+F.p[0],F.y??p[1]+F.p[1],p[2]+F.p[2]);if(F.d)pos.set(p[0]+d.x*F.d,p[1]+(F.h||.02),p[2]+d.z*F.d);if(F.l)look.set(p[0]+F.l[0],F.ly??p[1]+F.l[1],p[2]+F.l[2]);torch=F.t?1:0;shoot(pos,look,F.f||46);mode='talk';ui();$('who').textContent=title;$('say').textContent=text;$('opt').innerHTML='';row([[L(UI.close),endTalk,'p']])}
function shoot(pos,look,f){tmpc.position.copy(pos);tmpc.up.set(0,1,0);tmpc.lookAt(look);shot={pos,q:tmpc.quaternion.clone(),f:f*(cam.aspect<.8?1.28:1)}}
function row(a){const r=$('trow');r.innerHTML='';for(const[t,f,c]of a){const b=el(`<button class="btn ${c||''}"></button>`);b.textContent=t;b.onclick=f;r.append(b)}}
function ui(){$('talk').hidden=mode!='talk';$('hud').hidden=mode!='play';if(mode=='talk')$('opt').scrollTop=0}
function endTalk(){mode='play';shot=null;now=null;torch=0;$('layer').innerHTML='';ui();doneMarks()}

/* ---------- questioning ---------- */
let now=null,typ=null;
function talk(n){now=n;mode='talk';ui();const P=NP[n],c=Z.J.chars.find(c=>c.n==n).p,r=P.r+.22,y=c[1]+P.j.eyez,D=cam.aspect<.8?1.35:1.2,side=innerHeight<=480&&innerWidth>innerHeight;torch=0;shoot(new T.Vector3(c[0]+Math.sin(r)*D,y+.0,c[2]+Math.cos(r)*D),new T.Vector3(c[0],y-.07,c[2]),side?38:36);
  $('who').innerHTML='';$('who').append(L(PEOPLE[n].n),el(`<small>${L(PEOPLE[n].r)}</small>`));const first=!S.met[n];S.met[n]=1;save();say(L(first?TALK[n].hi:['Yes? What else would you like to know?','বলুন, আর কী জানতে চান?']));topics()}
function say(t){clearInterval(typ);const b=$('say');let i=0;const a=[...t];b.textContent='';b.scrollTop=0;if(NP[now])NP[now].talk=Math.min(6,a.length*.032);typ=setInterval(()=>{i+=2;b.textContent=a.slice(0,i).join('');if(i%8==0&&now)blip();if(i>=a.length)clearInterval(typ)},32);b.onclick=()=>{clearInterval(typ);b.textContent=t}}
function topics(){const o=$('opt');o.innerHTML='';TALK[now].q.forEach((q,i)=>{const b=el(`<button class="btn ${S.asked[now+i]?'seen':''}"></button>`);b.textContent=L(q.q);b.onclick=()=>{S.asked[now+i]=1;save();b.classList.add('seen');say(L(q.a))};o.append(b)});
  const s=TALK[now].s;row([...(s.length?[[L(UI.chal),statements,'p']]:[]),[L(UI.leave),endTalk]])}
const stm=n=>TALK[n].s.filter(q=>!q.hid||S.open[q.id]);
function statements(){const o=$('opt');o.innerHTML='';for(const q of stm(now)){const b=el(`<button class="btn stm ${S.broke[q.id]?'bk':''}"></button>`);b.textContent=`“${L(q.t)}”`;if(S.broke[q.id])b.append(el(`<small style="display:block">${L(UI.broken)}</small>`));b.onclick=()=>{if(S.broke[q.id])say(L(q.a));else pickEv(L(UI.pick),`“${L(q.t)}”`,e=>challenge(q,e))};o.append(b)}row([[L(UI.back),topics],[L(UI.leave),endTalk]])}
function challenge(q,e){closeSheet('talk');const P=NP[now];if(q.by.includes(e)){S.broke[q.id]=1;(q.open||[]).forEach(k=>S.open[k]=1);sfx('hit');P&&(P.wor=1);say(L(q.a));(q.give||[]).forEach(g=>setTimeout(()=>note(g),900));save();statements()}
  else{const k=q.id+e;if(!S.tried[k]&&!(q.soft&&q.soft[e])){S.tried[k]=1;S.fails++}save();sfx('no');say(L(q.soft&&q.soft[e]||REFUSE[now]))}}

/* ---------- sheets ---------- */
let back='play';
function sheet(id,html){back=mode=='sheet'?back:mode;mode='sheet';ui();if(back=='talk')$('talk').hidden=true;$('layer').innerHTML=`<div class="sheet" id="${id}"><div class="box">${html}</div></div>`;const x=$('layer').querySelector('.x');if(x)x.onclick=()=>closeSheet();return $('layer').querySelector('.box')}
function closeSheet(to){$('layer').innerHTML='';exOff();mode=to||back;back='play';ui();doneMarks()}
const head=t=>`<div class="bar"><h2>${t}</h2><button class="btn x">${L(UI.close)}</button></div>`;
const evs=()=>Object.keys(S.ev).sort((a,b)=>S.ev[a]-S.ev[b]);
function evGrid(box,fn){const g=el('<div class="grid"></div>');for(const e of evs()){const b=el(`<button class="btn ev ${EV[e].lab?'res':''}"><b></b><small></small></button>`);b.firstChild.textContent=L(EV[e].n);b.lastChild.textContent=L(EV[e].d);b.onclick=()=>fn(e);g.append(b)}if(!evs().length)g.append(el(`<p>${L(UI.none)}</p>`));box.append(g)}
function pickEv(t,sub,fn){const b=sheet('pk',head(t)+`<p style="margin-bottom:12px;color:var(--gold)">${sub}</p>`);evGrid(b,fn)}
let tab='evid';
function notebook(t){tab=t||tab;const b=sheet('nb',head(L(UI.note))+`<div class="tabs">${['evid','said','time','accuse'].map(k=>`<button data-k="${k}" class="${k==tab?'on':''}">${L(UI[k])}</button>`).join('')}</div><div id="tb"></div>`);b.querySelectorAll('[data-k]').forEach(q=>q.onclick=()=>notebook(q.dataset.k));const B=$('tb');
  if(tab=='evid')evGrid(B,e=>examine(e,null,0,1));
  if(tab=='said'){let any=0;for(const n in TALK){if(!S.met[n])continue;const s=stm(n);if(!s.length)continue;any=1;B.append(el(`<h3 style="margin:14px 0 6px;font-size:21px">${L(PEOPLE[n].n)}</h3>`));for(const q of s)B.append(el(`<div class="btn stm" style="margin-bottom:7px;border-left:4px solid ${S.broke[q.id]?'#6c8f55':'var(--red)'}">“${L(q.t)}”${S.broke[q.id]?`<small style="display:block;color:#a9c58f">${L(UI.broken)}: ${L(q.a)}</small>`:''}</div>`))}if(!any)B.append(el(`<p>${L(UI.nostm)}</p>`))}
  if(tab=='time')timeline(B);
  if(tab=='accuse'){const ok=evs().length>=10&&Object.keys(TALK).every(n=>S.met[n]);B.append(el(`<p>${L(ok?UI.warn:UI.few)}</p>`));for(const[e,r]of Object.entries(C.LABS))if(S.ev[e]&&!S.ev[r]){const w=el(`<button class="btn" style="margin-top:10px;width:100%;border-color:var(--gold)">${L(['Not tested yet: ','এখনও পরীক্ষা হয়নি: '])}${L(EV[e].n)}</button>`);w.onclick=()=>examine(e,null,0,1);B.append(w)}{const g=[...new Set(COURT.filter(q=>q.type=='ev'&&!q.ok.some(e=>S.ev[e])&&!q.ok.some(e=>Object.entries(C.LABS).some(([a,b])=>b==e&&S.ev[a]))).map(q=>C.WHERE[q.ok[0]]))].filter(Boolean);if(ok&&g.length)B.append(el(`<p style="margin-top:10px;color:var(--gold)">${L(['Some proof is still missing. Look or ask again in: ','এখনও কিছু প্রমাণ বাকি। আবার দেখুন বা জিজ্ঞেস করুন: '])}${g.map(z=>L(ZONES[z])).join(', ')}</p>`))}if(ok){const r=el(`<div class="row"><button class="btn p">${L(UI.court)}</button></div>`);r.firstChild.onclick=()=>court(0,[]);B.append(r)}}
  const o=el(`<div class="row" style="margin-top:20px;border-top:1px solid var(--line);padding-top:12px"><button class="btn">${L(UI.lang)}</button><button class="btn">${L(UI.sound)}: ${S.snd?'✓':'–'}</button><button class="btn">${L(UI.hi)}: ${S.hi?'✓':'–'}</button></div>`);const[a,c,d]=o.children;a.onclick=()=>{S.lang^=1;save();relabel();notebook()};c.onclick=()=>{S.snd^=1;save();vol();notebook()};d.onclick=()=>{S.hi^=1;save();size();notebook()};
  const z=el(`<button class="btn">${L(UI.again)}</button>`);z.onclick=()=>{if(!z.dataset.sure){z.dataset.sure=1;z.classList.add('p');z.textContent=L(['Erase progress and start over?','সব মুছে নতুন করে শুরু?']);return}restart()};o.append(z);b.append(o)}
function restart(){const o=S;S=fresh();S.lang=o.lang;S.snd=o.snd;S.hi=o.hi;save();closeSheet('play');hud();loadZone(CFG.start)}
function relabel(){document.documentElement.lang=S.lang?'bn':'en';hud();if(Z){marks();where()}}
function timeline(B){B.append(el(`<p>${L(UI.tl)}</p>`));const f=el('<div class="slots"></div>');EVENTS.forEach((e,i)=>{const l=el(`<label><span>${L(e.t)}</span><select id="tl${i}"><option value="">?</option>${TIMES.map((t,j)=>`<option value="${j}">${L(t)}</option>`).join('')}</select></label>`);const s=l.lastChild;s.value=S.tl[i];s.onchange=()=>{S.tl[i]=s.value;save()};f.append(l)});B.append(f);
  const r=el(`<div class="row"><button class="btn p">${L(UI.check)}</button></div><p></p>`),p=el('<p style="margin-top:10px;color:var(--gold)"></p>');if(S.ev.time)p.textContent=L(UI.tlok)+' '+L(EV.time.d);r.firstChild.onclick=()=>{if(S.tl.some(v=>v===''))return;const ok=EVENTS.every((e,i)=>+S.tl[i]==e.k);if(ok){note('time');p.textContent=L(UI.tlok)+' '+L(EV.time.d);sfx('hit')}else{p.textContent=L(UI.tlno);S.fails+=.5;save();sfx('no')}};B.append(r,p)}

/* examine: a real 3D object, or a paper */
let X=null,items=null;
function exOff(){if(X){X.on=0;X.ro.disconnect()}X=null}
let R2=null;
async function examine(e,extra,isNew,fromBook){const E=EV[e],i=E.i||'',doc=i.startsWith('doc:');const b=sheet('ex',head(L(E.n))+(doc?DOC[i.slice(4)](L):i?`<div id="cv"></div><p class="sp">${L(UI.spin)}</p>`:'')+`<p class="d"></p><div class="row"></div>`);b.querySelector('.d').textContent=(extra?L(extra)+' ':'')+L(E.d);if(doc)b.querySelector('.d').style.color='var(--dim)';
  const rw=b.querySelector('.row');if(E.lab&&!S.ev[C.LABS[E.lab]]){const t=el(`<button class="btn p">${L(UI.test)}</button>`);t.onclick=()=>lab(E.lab);rw.append(t)}
  if(fromBook){back='play';const q=el(`<button class="btn">${L(UI.back)}</button>`);q.onclick=()=>{exOff();notebook()};rw.append(q)}
  if(i&&!doc)model(i,b.querySelector('#cv'))}
async function model(n,box){if(!R2){R2=new T.WebGLRenderer({antialias:true,alpha:true});R2.toneMapping=T.ACESFilmicToneMapping;R2.toneMappingExposure=1.15}
  box.append(R2.domElement);if(!items)items=glbs(CFG.dir+'items_m.json').then(g=>g.scene);const[src,mt]=await Promise.all([items,get(CFG.dir+'mt',()=>fetch(CFG.dir+'mt.json').then(r=>r.json()))]);if(!box.isConnected)return;exOff();
  const o=src.getObjectByName(n).clone(true),sc=new T.Scene(),c=new T.PerspectiveCamera(32,1,.1,30);c.position.z=CFG.itemZ[n]||4.9;const P2=X2env();sc.environment=P2;sc.environmentIntensity=.9;const k=new T.DirectionalLight(0xffd9a0,3.2);k.position.set(-2,3,4);const f=new T.DirectionalLight(0x8fb4ff,1.2);f.position.set(3,-1,2);sc.add(k,f);
  for(const m of o.children.flatMap(q=>q.isMesh?[q]:q.children)){const q=mt[m.material.name]||['#888',0,.5,0],M=new T.MeshPhysicalMaterial({roughness:q[2],metalness:q[3],side:T.DoubleSide});if(q[0][0]=='#')M.color.set(q[0]);else get('t_'+q[0],()=>tex(AT(`t_${q[0]}.webp`))).then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;M.map=t;M.needsUpdate=true});if(m.material.name.startsWith('gem')){M.clearcoat=1;M.emissive.set(q[0]);M.emissiveIntensity=.35}if(m.material.name=='wax'){M.color.set('#e9d9b2');M.roughness=.5}m.material=M}
  const g=new T.Group();g.add(o);sc.add(g);g.rotation.set(.12,-.5,0);const cv=R2.domElement,x=X={on:1,ro:null};let dr=null,vx=.35,vy=0;
  cv.onpointerdown=e=>{dr=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!dr)return;vx=(e.clientX-dr[0])*.6;vy=(e.clientY-dr[1])*.6;g.rotation.y+=(e.clientX-dr[0])*.011;g.rotation.x+=(e.clientY-dr[1])*.011;dr=[e.clientX,e.clientY]};cv.onpointerup=cv.onpointercancel=()=>dr=null;cv.onwheel=e=>{e.preventDefault();c.position.z=Math.max(2.2,Math.min(8,c.position.z+e.deltaY*.003))};
  const sz=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;R2.setPixelRatio(Math.min(2,devicePixelRatio));R2.setSize(w,h,false);c.aspect=w/h;c.updateProjectionMatrix()};x.ro=new ResizeObserver(sz);x.ro.observe(cv);sz();let l=performance.now();(function fr(t){if(!x.on)return;const dt=Math.min(.05,(t-l)/1000||0);l=t;if(!dr){vx+=(.35-vx)*dt*1.5;g.rotation.y+=vx*dt}R2.render(sc,c);requestAnimationFrame(fr)})(l)}
let x2=null;function X2env(){if(x2)return x2;const p=new T.PMREMGenerator(R2),s=new T.Scene();s.background=new T.Color(0x1a120c);const add=(c,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...c),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};add([14,9,5],-4,3,3,2,2);add([5,6,9],5,1,2,1.4,3);add([9,6,3],0,5,-2,4,1);add([3,2,1.2],0,-4,1,6,3);x2=p.fromScene(s,.03).texture;return x2}

/* laboratory and locks live in the case file; this is what they may use */
function btn(t,f,c){const q=el(`<button class="btn ${c||''}"></button>`);q.textContent=t;q.onclick=()=>f(q);return q}
const api={el,btn,D,L:a=>L(a),get S(){return S},get lang(){return S.lang},sfx:k=>sfx(k),toast:t=>toast(t),note:(e,q)=>note(e,q),examine:(e,x,n,b)=>examine(e,x,n,b),sheet:(i,h)=>sheet(i,h),head:t=>head(t),save:()=>save(),
  fail(n=1){S.fails+=n;save();sfx('no')},win(e){sfx('hit');note(e);examine(e,null,0,1)}};
function lab(k){exOff();back='play';const b=sheet('lb2',head(L(EV[k].n))+'<div id="lab"></div>');C.LAB(k,api,$('lab'),b)}

/* hints */
function hint(){const b=sheet('hn',head(L(UI.hint))+`<p>${L(UI.hintask)}</p><div class="row"><button class="btn p">${L(UI.yes)}</button></div>`);b.querySelector('.p').onclick=()=>{const i=HINTS.findIndex(h=>h[0](S));if(S.lastHint!==i){S.hints++;S.lastHint=i}save();b.querySelector('p').textContent=L(HINTS[i][1]);b.querySelector('.row').remove()}}

/* court */
function court(i,ans){const q=COURT[i];back='play';const nx=a=>{ans[i]=a;i+1<COURT.length?court(i+1,ans):verdict(ans)};const b=sheet('ct',`<div class="bar"><p class="sp" style="flex:1;text-align:left">${L(UI.q)} ${D(i+1)} ${L(UI.of)} ${D(COURT.length)}</p><button class="btn x">${L(['Back to the investigation','তদন্তে ফিরুন'])}</button></div><h2 style="font-size:26px;margin:4px 0 16px">${L(q.q)}</h2>`);sfx('hit');
  if(q.type=='ev')return evGrid(b,nx);const g=el('<div class="grid"></div>');const opt=q.type=='who'?Object.keys(PEOPLE).map(p=>[p,L(PEOPLE[p].n),L(PEOPLE[p].r)]):q.o.map((o,k)=>[k,L(o),'']);for(const[k,t,d]of opt){const x=el('<button class="btn ev"><b></b><small></small></button>');x.firstChild.textContent=t;x.lastChild.textContent=d;x.onclick=()=>nx(k);g.append(x)}b.append(g)}
function verdict(ans){const bad=COURT.filter((q,i)=>!q.ok.includes(ans[i])).length,who=ans[0];let e,extra='';if(who!=CFG.culprit)e=ENDS[who];else if(bad){e=ENDS.weak;extra=D(bad)+(S.lang?'।':'.')}else e=ENDS.win;const win=e==ENDS.win;if(!win)S.lost++;save();const sc=S.hints+S.fails*.5+S.lost*3,rk=sc<=1?0:sc<=4?1:sc<=9?2:3;
  const b=sheet('en',`<h2 style="font-size:36px;color:${win?'var(--gold)':'var(--red)'}">${L(e.h)}</h2><p style="margin:14px 0">${L(e.t)}${extra}</p>${win?`<p style="margin:14px 0">${L(ENDS.tail)}</p><p><b>${L(UI.rank)}: ${L(RANKS[rk])}</b></p><p class="s" style="color:var(--dim)">${L(UI.stat)}: ${D(S.hints)}, ${D(Math.ceil(S.fails))}, ${D(S.lost)}</p>`:''}<div class="row"><button class="btn p">${L(win?UI.again:UI.reopen)}</button></div>`);sfx(win?'win':'lose');b.querySelector('.p').onclick=()=>{if(win){const o=S;S=fresh();S.lang=o.lang;S.snd=o.snd;S.hi=o.hi;save();closeSheet('play');hud();loadZone(CFG.start)}else closeSheet('play')}}

/* ---------- sound, all synthesised ---------- */
let A=null,G,rainG,clockT=0,nbuf;
function audio(){if(A){A.state=='suspended'&&A.resume();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}G=A.createGain();G.connect(A.destination);vol();nbuf=A.createBuffer(1,A.sampleRate*3,A.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=A.createBufferSource();s.buffer=nbuf;s.loop=true;const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=900;rainG=A.createGain();rainG.gain.value=0;rainG.f=f;s.connect(f).connect(rainG).connect(G);s.start();amb()}
const vol=()=>{if(G)G.gain.value=S.snd?.8:0};
function amb(){if(!A||!Z)return;const[g,f]=CFG.zone[Z.name].amb;rainG.gain.setTargetAtTime(g,A.currentTime,.5);rainG.f.frequency.setTargetAtTime(f,A.currentTime,.5)}
function tone(f,t,v=.1,ty='sine',at=0,f2){if(!A)return;const o=A.createOscillator(),g=A.createGain(),n=A.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.012);g.gain.exponentialRampToValueAtTime(.0004,n+t);o.connect(g).connect(G);o.start(n);o.stop(n+t+.05)}
function hiss(t,v,fr,ty='lowpass',at=0){if(!A)return;const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain(),n=A.currentTime+at;s.buffer=nbuf;f.type=ty;f.frequency.value=fr;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.02);g.gain.exponentialRampToValueAtTime(.0004,n+t);s.connect(f).connect(g).connect(G);s.start(n,Math.random());s.stop(n+t+.05)}
const foot=()=>hiss(.09,CFG.zone[Z.name].foot?.16:.11,CFG.zone[Z.name].foot||420),blip=()=>tone(CFG.voice[now]||125,.05,.014,'triangle');
function sfx(k){if(k=='note'){tone(660,.5,.07);tone(990,.7,.05,'sine',.09)}if(k=='hit'){tone(110,1.4,.2,'triangle');tone(165,1.4,.1,'triangle',.02);hiss(.5,.12,300)}if(k=='no'){tone(150,.3,.09,'triangle',0,95)}if(k=='door'){hiss(.5,.12,260);tone(75,.35,.16,'sine',.25,45)}if(k=='tick')tone(1500,.03,.05,'square');if(k=='drop')tone(700,.25,.12,'sine',0,240);if(k=='win')[220,277,330,440].forEach((f,i)=>tone(f,2.4,.09,'triangle',i*.22));if(k=='lose')[220,208,165].forEach((f,i)=>tone(f,1.8,.09,'triangle',i*.3))}

/* ---------- frame ---------- */
let last=0,flashT=9,flash=0;const vc=new T.PerspectiveCamera(),up=new T.Vector3(),fw=new T.Vector3(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function reflect(){const fl=Z.floorMesh;if(!fl.length)return;if(!refl){uRefOn.value=0;return}cam.updateMatrixWorld();if(lite){const e=cam.matrixWorld.elements,k=[0,1,2,8,9,10,12,13,14].map(i=>e[i].toFixed(3)).join()+cam.fov.toFixed(1)+(uFlash.value>.004?uT.value:'');if(k===refKey)return;refKey=k}vc.fov=cam.fov;vc.aspect=cam.aspect;vc.near=cam.near;vc.far=cam.far;vc.position.copy(cam.position);vc.position.y*=-1;fw.set(0,0,-1).applyQuaternion(cam.quaternion);fw.y*=-1;up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1;vc.up.copy(up);vc.lookAt(fw.add(vc.position));vc.updateMatrixWorld();vc.projectionMatrix.copy(cam.projectionMatrix);uRefM.value.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse.copy(vc.matrixWorld).invert());
  for(const o of fl)o.visible=false;const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;uRefOn.value=0;R.setRenderTarget(rt);R.clear();R.render(scene,vc);R.setRenderTarget(null);R.toneMapping=tm;for(const o of fl)o.visible=true;uRefOn.value=1}
function tick(dt,force){uT.value+=dt;
  if(mode=='menu'){const t=uT.value*.05;const M=Z.J.menu;if(M){cam.position.set(M.p[0]+Math.sin(t)*.9,M.p[1]+.05,M.p[2]-Math.sin(t*.7)*.6);cam.rotation.set(M.pit-(cam.aspect<.9?.16:0),M.yaw+Math.sin(t*.8)*.05+(cam.aspect>1?M.shift||0:0),0)}else{cam.position.set(1.2+Math.sin(t)*1.4,1.55,10.2-Math.sin(t*.7)*.8);cam.rotation.set(.10,-.02+Math.sin(t*.8)*.05+(cam.aspect>1?.16:.0),0);if(cam.aspect<.9)cam.rotation.x=-.10}}
  else if(shot){const k=force?1:Math.min(1,dt*4.2);cam.position.lerp(shot.pos,k);cam.quaternion.slerp(shot.q,k);cam.fov+=(shot.f-cam.fov)*k;cam.updateProjectionMatrix()}
  else{if(mode=='play'&&!busy)walk(dt);const k=force?1:Math.min(1,dt*(mode=='play'?14:4));cp.set(me.x,me.y+1.58+Math.sin(me.step*Math.PI*2)*.014,me.z);if(cam.position.distanceTo(cp)>1.2&&!force)cam.position.lerp(cp,Math.min(1,dt*5));else cam.position.lerp(cp,k);tmpc.rotation.order='YXZ';tmpc.rotation.set(me.pit,me.yaw,0);cam.quaternion.slerp(tmpc.quaternion,force?1:Math.min(1,dt*22));if(Math.abs(cam.fov-fovT)>.05){cam.fov+=(fovT-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix()}}
  {const on=(mode=='talk'||(mode=='sheet'&&back=='talk')),side=innerHeight<=480&&innerWidth>innerHeight,k=force?1:Math.min(1,dt*5),tx=on&&side?.235:0,ty=on&&!side?.17:0;vo[0]+=(tx-vo[0])*k;vo[1]+=(ty-vo[1])*k;if(Math.abs(vo[0])+Math.abs(vo[1])>.001)cam.setViewOffset(innerWidth,innerHeight,vo[0]*innerWidth,vo[1]*innerHeight,innerWidth,innerHeight);else if(cam.view)cam.clearViewOffset();
   uTorch.value+=(torch-uTorch.value)*k;cam.getWorldDirection(uTd.value)}
  const n=Z.name;if(CFG.zone[n].rain){flashT-=dt;if(flashT<0){flashT=9+Math.random()*14;flash=1;if(A&&S.snd){hiss(3.2,.3,140,'lowpass',.7+Math.random());hiss(1.6,.16,420,'lowpass',.8)}}flash=Math.max(0,flash-dt*2.4);uFlash.value=flash*flash*(.55+.45*Math.sin(uT.value*55))*.42;scene.background.setRGB(.004+uFlash.value*.5,.007+uFlash.value*.62,.018+uFlash.value*.85)}else uFlash.value=0;
  for(const f of fogs){f.position.x=f.userData.x+Math.sin(uT.value*.05+f.userData.x)*3.5}bird(dt);
  uFlick.value=CFG.zone[n].fire?1+.018*Math.sin(uT.value*8)+.014*Math.sin(uT.value*21.3):n=='court'?1+.03*Math.sin(uT.value*9)+.025*Math.sin(uT.value*23.3):1;
  if(CFG.zone[n].tick&&A&&S.snd&&(clockT+=dt)>1){clockT=0;tone(1900,.02,.014,'square')}
  for(const k in NP){const P=NP[k],p=P.root.position,a=Math.atan2(cam.position.x-p.x,cam.position.z-p.z),d=cam.position.distanceTo(p),w=d<4.5?Math.max(-.75,Math.min(.75,wrap(a-P.r))):0;P.yaw+=(w-P.yaw)*Math.min(1,dt*2.6);P.u.uYaw.value=P.yaw+Math.sin(uT.value*.6+p.x)*.03;P.u.uPit.value=Math.sin(uT.value*.47+p.z)*.022+(P.talk>0?Math.sin(uT.value*5.1)*.018:0);
   P.blink-=dt;if(P.blink<-.16)P.blink=1.6+Math.random()*3.6;mor(P,'blink',P.blink<0?Math.sin(Math.min(1,-P.blink/.16)*Math.PI):0);P.talk=Math.max(0,P.talk-dt);const o=P.talk>0?Math.max(0,.42*Math.sin(uT.value*17)+.3*Math.sin(uT.value*11.3)+.12):0;P.op=(P.op||0)+(o-(P.op||0))*Math.min(1,dt*18);mor(P,'open',P.op*.8);P.wv=(P.wv||0)+((P.wor&&now==k?1:0)-(P.wv||0))*Math.min(1,dt*3);mor(P,'worry',P.wv);if(P.gz){const e=wrap(a-P.r)-P.yaw;P.gz.set(Math.max(-.4,Math.min(.4,d<4.5?e:0))+Math.sin(uT.value*.9+p.x*5)*.03,Math.max(-.2,Math.min(.2,(cam.position.y-p.y-P.j.eyez)/Math.max(d,1))))};if(now!=k)P.wor=0}
  reflect();R.render(scene,cam);drawMarks()}
function loop(t){requestAnimationFrame(loop);const rawMs=t-last,dt=Math.min(.05,rawMs/1000);last=t;if(!Z||busy||window.__stop)return;if(mode=='sheet'&&back!='menu'){fA=fN=0;return}pace(Math.min(200,rawMs));tick(dt)}

let birdT=5;function bird(dt){if(!CFG.zone[Z.name].birds||!A||!S.snd)return;if((birdT-=dt)<0){birdT=4+Math.random()*9;const f=1900+Math.random()*1500,n=2+(Math.random()*4|0);for(let i=0;i<n;i++)tone(f*(1+.08*Math.random()),.11,.010+.008*Math.random(),'sine',i*.15,f*(1.15+.3*Math.random()))}}

/* ---------- start ---------- */
async function setCase(n){if(CFG.id==n||busy)return;save_();bind(n);try{localStorage.setItem('suraag_case',n)}catch(e){}fogs=[];items=null;recall();await loadZone(CFG.start);menu()}
const save_=()=>{};
function menu(){mode='menu';ui();const has=saved&&Object.keys(saved.ev||{}).length+Object.keys(saved.met||{}).length>0;$('layer').innerHTML=`<div class="sheet" id="menu"><div class="m"><h1>${L(UI.title)}</h1><div class="cases">${Object.keys(CASES).map(n=>`<button data-c="${n}" class="${n==CFG.id?'on':''}">${L(['Case ','মামলা '])}${D(n)}</button>`).join('')}</div><h2>${L(UI.sub)}</h2><p>${L(UI.case)}</p><p>${L(UI.intro)}</p><p class="s">${L(touch?UI.how:UI.howpc)}</p><div class="row">${has?`<button class="btn p" id="mc">${L(UI.cont)}</button>`:''}<button class="btn ${has?'':'p'}" id="ms">${L(has?UI.again:UI.begin)}</button><button class="btn" id="ml">${L(UI.lang)}</button></div></div></div>`;
  const go=()=>{audio();try{localStorage.setItem('suraag_case',CFG.id)}catch(e){}$('layer').innerHTML='';mode='play';ui();hud();document.documentElement.lang=S.lang?'bn':'en'};
  $('layer').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>setCase(+b.dataset.c));
  $('ml').onclick=()=>{S.lang^=1;if(saved)saved.lang=S.lang;menu()};$('ms').onclick=()=>{const o=S;S=fresh();S.lang=o.lang;S.hi=o.hi;S.snd=o.snd;save();go();place(Z.name);marks();where();tick(0,1)};
  if(has)$('mc').onclick=()=>{const l=S.lang;S={...fresh(),...saved,lang:l};if(!ZONES[S.zone])S.zone=CFG.start;go();if(S.zone!=CFG.start)loadZone(S.zone,Object.values(EXIT[S.zone])[0]);else{place(CFG.start);marks();where();tick(0,1)}}}
window.__back=()=>{if(mode=='sheet'){closeSheet();return 1}if(mode=='talk'){endTalk();return 1}return 0};
document.addEventListener('visibilitychange',()=>{if(A)document.hidden?A.suspend():A.resume();last=performance.now();for(const k in keys)keys[k]=0});
$('bn').onclick=()=>notebook();$('bh').onclick=hint;
R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
window.__g={setCase,get CFG(){return CFG},pace,get lv(){return lv},get refl(){return refl},blocked,ground,place,get EXIT(){return EXIT},get S(){return S},set S(v){S=v},me,loadZone,act,talk,notebook,tick,cam,get Z(){return Z},NP,R,challenge,get TALK(){return TALK},get EV(){return EV},get COURT(){return COURT},get SPOT(){return SPOT},get EVENTS(){return EVENTS},get HINTS(){return HINTS},court,verdict,get mode(){return mode},shootAt:(p,l,f)=>{shot={pos:new T.Vector3(...p),q:(tmpc.position.set(...p),tmpc.up.set(0,1,0),tmpc.lookAt(...l),tmpc.quaternion.clone()),f:f||60}},unshoot:()=>shot=null};
size();loadZone(window.__z||CFG.start).then(()=>{menu();requestAnimationFrame(loop)}).catch(e=>{$('lt').textContent='Could not load. Please reload the page.';console.error(e)});
