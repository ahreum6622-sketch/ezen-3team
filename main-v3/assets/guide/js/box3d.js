/* 부피무게 계산기 — 실시간 3D 골판지 상자 (Three.js) */
import * as THREE from './three.module.min.js';
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js';
import {RoomEnvironment} from './RoomEnvironment.js';
const stage=document.querySelector('.vx-stage');
if(stage){try{init()}catch(e){console.warn('3D box fallback',e)}}
function init(){
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=document.createElement('canvas');cv.className='b3-cv';cv.setAttribute('aria-hidden','true');
const ov=document.createElement('div');ov.className='b3-ov';ov.setAttribute('aria-hidden','true');
ov.innerHTML='<span class="b3-t" data-i="0"></span><span class="b3-t" data-i="1"></span><span class="b3-t" data-i="2"></span>';
stage.appendChild(cv);stage.appendChild(ov);
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.VSMShadowMap;
R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.NoToneMapping;
stage.classList.add('b3-on');
const S=new THREE.Scene();
const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
const cam=new THREE.PerspectiveCamera(28,2,.1,200);
/* 빛: 미니어처처럼 부드럽게 */
S.add(new THREE.HemisphereLight(0xffffff,0xe6ddcc,.5));
const sun=new THREE.DirectionalLight(0xfffaf0,1.25);sun.position.set(-6,12,8);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=14;sun.shadow.blurSamples=16;sun.shadow.bias=-.0004;
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:60});S.add(sun);
const fill=new THREE.DirectionalLight(0xfff4e6,.85);fill.position.set(10,5,3);S.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.ShadowMaterial({opacity:.13}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);
/* 골판지 질감 (코드로 생성) */
function noiseCanvas(top){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  g.fillStyle=top?'#d9ad70':'#cc9a5c';g.fillRect(0,0,512,512);
  /* 큰 얼룩 */
  for(let k=0;k<90;k++){const x=Math.random()*512,y=Math.random()*512,r=20+Math.random()*70,gr=g.createRadialGradient(x,y,0,x,y,r);
    const dark=Math.random()>.5;gr.addColorStop(0,dark?'rgba(120,80,35,.07)':'rgba(255,240,215,.08)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  /* 섬유 */
  const im=g.getImageData(0,0,512,512),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*14;d[i]+=n;d[i+1]+=n*.85;d[i+2]+=n*.6}g.putImageData(im,0,0);
  g.globalAlpha=.06;g.strokeStyle='#6b4520';for(let k=0;k<160;k++){g.lineWidth=Math.random()*.8+.2;g.beginPath();const x=Math.random()*512,y=Math.random()*512;g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*30,y+(Math.random()-.5)*6);g.stroke()}
  g.globalAlpha=1;return c}
function heightToNormal(fluteDir){const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');
  const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const t=fluteDir?y:x;h[y*n+x]=Math.sin(t/n*Math.PI*2*24)*.5+(Math.random()-.5)*.35}
  const im=g.createImageData(n,n),d=im.data,s=1.2;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const l=h[y*n+((x-1+n)%n)],r=h[y*n+((x+1)%n)],u=h[((y-1+n)%n)*n+x],b=h[((y+1)%n)*n+x];
    let nx=(l-r)*s,ny=(u-b)*s,nz=1;const len=Math.hypot(nx,ny,nz);const i=(y*n+x)*4;d[i]=(nx/len*.5+.5)*255;d[i+1]=(ny/len*.5+.5)*255;d[i+2]=(nz/len*.5+.5)*255;d[i+3]=255}
  g.putImageData(im,0,0);return c}
function tex(c,srgb){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function kraft(top){return tex(noiseCanvas(top),true)}
const nSide=heightToNormal(true),nTop=heightToNormal(false);
const side=kraft(false),topT=kraft(true);
const TL=new THREE.TextureLoader(),IMG=n=>new URL('../img/box/'+n,import.meta.url).href;
function ld(n,fn){return TL.load(IMG(n),t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;fn&&fn(t);setTimeout(()=>{try{kick()}catch(e){}},0)})}
const yT=ld('yellow.jpg',t=>{t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping});
/* 면마다 캔버스에 노란 종이 + 테이프 + 운송장 + 로고를 직접 그림 → 표면에 딱 붙음 */
const FC=[0,1,2,3,4,5].map(()=>{const c=document.createElement('canvas');c.width=c.height=8;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return{c,t}});
const mats=FC.map(f=>new THREE.MeshPhysicalMaterial({map:f.t,color:0xffffff,roughness:.62,metalness:0,clearcoat:.3,clearcoatRoughness:.5,envMapIntensity:.5}));
const box=new THREE.Mesh(new RoundedBoxGeometry(1,1,1,3,.05),mats);box.castShadow=true;box.receiveShadow=true;S.add(box);
/* 모서리 살짝 진하게 */
/* 바닥 접촉 그늘 */
const cc=document.createElement('canvas');cc.width=cc.height=128;{const g=cc.getContext('2d'),gr=g.createRadialGradient(64,64,10,64,64,64);gr.addColorStop(0,'rgba(60,40,20,.55)');gr.addColorStop(.55,'rgba(60,40,20,.18)');gr.addColorStop(1,'rgba(60,40,20,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)}
const contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cc),transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=.002;S.add(contact);
let gkey='',pkey='';
function paint(l,w,h){const lbT=label.material.map;const ok=yT.image&&tapeT.image&&lbT.image&&logoT.image;const k=[l,w,h].map(x=>x.toFixed(1)).join()+(ok?1:0);if(k===pkey)return;pkey=k;
  const PX=Math.min(150,1400/Math.max(l,w,h));const tw=Math.min(w*.2,.85),fold=Math.min(h*.42,1.2);
  /* 면 크기 (가로 u, 세로 v) — 순서: +x, -x, +y, -y, +z, -z */
  const dims=[[w,h],[w,h],[l,w],[l,w],[l,h],[l,h]];
  FC.forEach((f,i)=>{const[uw,vh]=dims[i],c=f.c;c.width=Math.max(8,Math.round(uw*PX));c.height=Math.max(8,Math.round(vh*PX));const g=c.getContext('2d');
    if(yT.image){const im=yT.image,s=PX*4/im.width;g.save();g.scale(s,s);g.fillStyle=g.createPattern(im,'repeat');g.fillRect(0,0,c.width/s,c.height/s);g.restore()}else{g.fillStyle='#FBC004';g.fillRect(0,0,c.width,c.height)}
    const tp=tapeT.image;
    if(i===2&&tp){/* 윗면: 테이프 가로 + 운송장 */
      const bw=tw*PX,y0=c.height/2-bw/2;g.save();g.translate(0,y0);const sc=bw/tp.height;g.scale(sc,sc);g.fillStyle=g.createPattern(tp,'repeat-x');g.fillRect(0,0,c.width/sc,tp.height);g.restore();
      const lb=lbT.image;if(lb){const lw=Math.min(l*.42,w*.55,2.2)*PX,lh=lw*BR;g.save();g.translate(c.width*.36,c.height*.40);g.rotate(-.04);g.shadowColor='rgba(0,0,0,.12)';g.shadowBlur=PX*.03;g.drawImage(lb,-lw/2,-lh/2,lw,lh);g.restore()}}
    if((i===0||i===1)&&tp){/* 양옆: 테이프가 위에서 내려옴 */
      const bw=tw*PX,fh=fold*PX;g.save();g.translate(c.width/2+bw/2,0);g.rotate(Math.PI/2);const sc=bw/tp.height;g.scale(sc,sc);g.fillStyle=g.createPattern(tp,'repeat-x');g.fillRect(0,0,fh/sc,tp.height);g.restore()}
    if(i===4&&logoT.image){/* 앞면 로고만 */
      const gw=Math.min(l*.72,3.4)*PX,gh=gw*LR;g.drawImage(logoT.image,(c.width-gw)/2,c.height*.62-gh/2,gw,gh)}
    f.t.dispose();f.t.image=c;f.t.needsUpdate=true});
}
/* 테이프: 윗면 가운데 + 앞뒤로 접힘 */
const tapeT=ld('tape.webp',t=>{t.wrapS=THREE.RepeatWrapping});
const tapeM=new THREE.MeshPhysicalMaterial({map:tapeT,color:0xffffff,roughness:.35,metalness:0,clearcoat:.7,clearcoatRoughness:.3,transparent:true,alphaTest:.05,envMapIntensity:.8});
const tapeTop=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),tapeM),tapeF=tapeTop.clone(),tapeB=tapeTop.clone();
[tapeTop,tapeF,tapeB].forEach(t=>{t.castShadow=false;t.visible=false});
/* 운송장 라벨 */
function labelTex(){const c=document.createElement('canvas');c.width=320;c.height=220;const g=c.getContext('2d');
  g.fillStyle='#fbfaf7';g.fillRect(0,0,320,220);g.fillStyle='#D40511';g.fillRect(0,0,320,38);
  g.fillStyle='#fff';g.font='bold 20px Pretendard, sans-serif';g.fillText('EXPRESS',14,26);
  g.fillStyle='#bdbdbd';[62,82,102].forEach((y,i)=>g.fillRect(16,y,i==2?120:190,8));
  g.fillStyle='#222';for(let x=16;x<300;x+=3){if(Math.random()>.35)g.fillRect(x,140,Math.random()>.6?2:1,58)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const label=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:ld('label.webp'),transparent:true,alphaTest:.05,roughness:.6,envMapIntensity:.45,polygonOffset:true,polygonOffsetFactor:-2}));label.visible=false;
const LR=216/1400,BR=628/1024;const logoT=ld('logo.webp');
const logoM=new THREE.MeshStandardMaterial({map:logoT,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2});
const logoF=new THREE.Mesh(new THREE.PlaneGeometry(1,1),logoM),logoR=new THREE.Mesh(new THREE.PlaneGeometry(1,1),logoM);logoR.rotation.y=Math.PI/2;
/* 치수선 */
const dimM=new THREE.LineBasicMaterial({color:0x9a9a9a});
const dims=[0,1,2].map(()=>{const l=new THREE.LineSegments(new THREE.BufferGeometry(),dimM);S.add(l);return l});
if(stage.dataset.nodim)dims.forEach(l=>l.visible=false);
const labs=[...ov.children];
/* 크기 반영 (cm → 화면 단위 1/10) */
let cur=null,tgt=[40,30,20],focus=-1;
function read(){const v=['vL','vW','vH'].map(id=>+$(id).value);if(v.every(x=>x>0))tgt=v.map(x=>Math.min(Math.max(x,1),300))}
function apply([L,W,H]){const l=L/10,w=W/10,h=H/10;
  const rad=Math.min(.32,Math.min(l,w,h)*.11);const key=[l,w,h].map(x=>x.toFixed(2)).join();
  if(key!==gkey){gkey=key;box.geometry.dispose();box.geometry=new RoundedBoxGeometry(l,h,w,5,rad)}box.position.set(0,h/2,0);paint(l,w,h);
  contact.scale.set(l*1.18,w*1.25,1);
  /* 질감은 늘이지 않고 반복 */
  
  const tw=Math.min(w*.2,.85),th=.012,fold=Math.min(h*.42,1.2);
  tapeT.repeat.set(Math.max(1,(l+fold*2)/(tw*8.5)),1);tapeTop.scale.set(l+.01,th,tw);tapeTop.position.set(0,h+th/2,0);
  tapeF.scale.set(th,fold,tw);tapeF.position.set(l/2+th/2,h-fold/2,0);
  tapeB.scale.set(th,fold,tw);tapeB.position.set(-l/2-th/2,h-fold/2,0);
  const lw=Math.min(l*.42,w*.55,2.2),lh=lw*BR;label.scale.set(lw,lh,1);label.rotation.set(-Math.PI/2,0,0);label.position.set(-l*.12,h+th+.003,-w*.12);
  const gw=Math.min(l*.72,3.4);logoF.scale.set(gw,gw*LR,1);logoF.position.set(0,Math.max(h*.3,gw*LR*.8),w/2+.004);
  const gs=Math.min(w*.72,3.4);logoR.scale.set(gs,gs*LR,1);logoR.position.set(l/2+.004,Math.max(h*.3,gs*LR*.8),0);
  const o=.45,t=.18;const seg=(a,b,n)=>[...a,...b,...a.map((v,i)=>v+n[i]*t),...a.map((v,i)=>v-n[i]*t),...b.map((v,i)=>v+n[i]*t),...b.map((v,i)=>v-n[i]*t)];
  const set=(ln,arr)=>{ln.geometry.dispose();ln.geometry=new THREE.BufferGeometry();ln.geometry.setAttribute('position',new THREE.Float32BufferAttribute(arr,3))};
  set(dims[0],seg([-l/2,0,w/2+o],[l/2,0,w/2+o],[0,0,1]));
  set(dims[1],seg([l/2+o,0,w/2],[l/2+o,0,-w/2],[1,0,0]));
  set(dims[2],seg([-l/2-o,0,w/2],[-l/2-o,h,w/2],[1,0,0]));
  apply.mid=[[0,0,w/2+o+.55],[l/2+o+.6,0,0],[-l/2-o-.75,h/2,w/2]];apply.val=[L,W,H];
  /* 카메라: 기준 크기(60cm 정육면체)까지는 고정, 넘으면 물러남 */
  const r=Math.max(.5*Math.hypot(l,w,h),.5*Math.hypot(4.6,4.6,4.6));const d=r/Math.sin(THREE.MathUtils.degToRad(cam.fov/2))*1.02;
  const dir=new THREE.Vector3(.95,.78,1.25).normalize();cam.position.copy(dir.multiplyScalar(d)).add(new THREE.Vector3(0,Math.max(h,3)*.35,0));
  cam.lookAt(0,Math.max(h,3)*.38,0)}
function size(){const w=stage.clientWidth,h=Math.round(Math.min(300,Math.max(220,w*.56)));R.setSize(w,h,false);cv.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix()}
const v=new THREE.Vector3();
function place(){if(!apply.mid)return;const w=cv.clientWidth,h=cv.clientHeight;
  apply.mid.forEach((p,i)=>{v.set(...p).project(cam);const e=labs[i];e.style.transform=`translate(${(v.x*.5+.5)*w}px,${(-v.y*.5+.5)*h}px) translate(-50%,-50%)`;
    e.textContent=Math.round(tgt[i]*10)/10+' cm';e.classList.toggle('on',focus===i)})}
let raf=0,last=0;
function loop(){raf=0;let moving=false;
  if(!cur)cur=tgt.slice();cur=cur.map((c,i)=>{const d=tgt[i]-c;if(Math.abs(d)>.05&&!reduce){moving=true;return c+d*.16}return tgt[i]});
  apply(cur);R.render(S,cam);place();if(moving)raf=requestAnimationFrame(loop)}
const kick=()=>{if(!raf)raf=requestAnimationFrame(loop)};
['vL','vW','vH'].forEach((id,i)=>{const e=$(id);e.addEventListener('input',()=>{read();kick()});e.addEventListener('focus',()=>{focus=i;kick()});e.addEventListener('blur',()=>{focus=-1;kick()})});
new ResizeObserver(()=>{size();kick()}).observe(stage);
read();size();kick();
}
