const E=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=t=>t*t*(3-2*t);
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const CH=[{w:"Matcha",t:"Matcha & Espresso",d:"Matcha whisked smooth, then a slow shot of espresso on top.",bg:[10,20,12],ac:[155,196,106],p:.06,f:"leaf",i:"M5 19C5 9 11 5 19 5c0 8-4 14-14 14Zm0 0L13 11"},
 {w:"Espresso",t:"Dark Espresso",d:"A slow, deep shot poured over the milk.",bg:[24,13,8],ac:[214,140,82],p:.9,f:"bean",i:"M12 4c4 0 7 3.5 7 8s-3 8-7 8-7-3.5-7-8 3-8 7-8Zm-1 2c2 2-2 4 0 6s-1 4 0 6"},
 {w:"Milk",t:"Steamed Milk",d:"Silky and sweet, the soft middle of every cup.",bg:[26,21,17],ac:[240,224,198],p:.36,f:"drop",i:"M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"},
 {w:"Ice",t:"Crystal Ice",d:"Clear ice keeps it cold to the last sip.",bg:[8,19,28],ac:[143,208,240],p:.74,f:"ice",i:"M5 8l7-3 7 3v8l-7 3-7-3V8Zm0 0 7 3 7-3m-7 3v8"}];
const ITEMS=[["Iced matcha espresso","Matcha, milk, espresso",165,0],["Brown sugar cold brew","Slow-steeped, over ice",145,1],["Spanish latte","Condensed milk, espresso",150,2],["Iced americano","Espresso over clear ice",110,3]];
let chap=0;
const pick=$("pick");CH.forEach((c,i)=>{const b=document.createElement("button");b.type="button";b.className="th";b.setAttribute("aria-label",c.w);b.setAttribute("aria-pressed",i===0);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+c.i+'"/></svg>';b.onclick=()=>setChap(i);pick.appendChild(b)});
const menu=$("menu");function buildMenu(list){menu.innerHTML="";list.forEach((d,i)=>{const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.className="item";
 b.innerHTML='<span><b>'+E(d[0])+'</b><span>'+E(d[1])+'</span></span><em>₱'+(+d[2])+'</em>';
 const on=()=>{setChap(d[3],true);menu.querySelectorAll(".item").forEach((x,k)=>x.classList.toggle("on",k===i))};
 b.onpointerenter=on;b.onfocus=on;b.onclick=on;
 b.onpointermove=e=>{const r=b.getBoundingClientRect();b.style.setProperty("--ry",((e.clientX-r.left)/r.width-.5)*10+"deg");b.style.setProperty("--rx",(.5-(e.clientY-r.top)/r.height)*10+"deg")};
 b.onpointerleave=()=>{b.style.setProperty("--rx","0deg");b.style.setProperty("--ry","0deg")};li.appendChild(b);menu.appendChild(li)})}
buildMenu(ITEMS);
fetch("/api/menu").then(r=>r.json()).then(d=>{if(d.items&&d.items.length)buildMenu(d.items.slice(0,4).map(m=>[m.name,m.blurb,m.price,m.theme]))}).catch(()=>{});
function setChap(i){chap=i;pick.querySelectorAll(".th").forEach((b,k)=>b.setAttribute("aria-pressed",k===i));
 const t=$("ct"),d=$("cd");[t,d].forEach(e=>e.classList.add("o"));setTimeout(()=>{t.textContent=CH[i].t;d.textContent=CH[i].d;[t,d].forEach(e=>e.classList.remove("o"))},260)}
const secs=[...document.querySelectorAll(".sec")];
/* ---- 3D ---- */
const R=new THREE.WebGLRenderer({canvas:$("gl"),alpha:true,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,100);cam.position.z=12;
sc.add(new THREE.HemisphereLight(0xffffff,0x222222,.75));const dl=new THREE.DirectionalLight(0xffffff,1.15);dl.position.set(3,5,8);sc.add(dl);
const tc=document.createElement("canvas");tc.width=540;tc.height=960;const tx=tc.getContext("2d"),tex=new THREE.CanvasTexture(tc);tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;
const cupM=new THREE.Mesh(new THREE.PlaneGeometry(2.925,5.2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));const root=new THREE.Group();root.add(cupM);cupM.visible=false;const shd=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.4,depthWrite:false}));shd.scale.set(1.25,.16,1);shd.position.set(0,-2.55,-.02);root.add(shd);shd.visible=false;sc.add(root);
const N=120,imgs=[],frameSrc=i=>"/assets/frames/f"+String(i).padStart(3,"0")+".webp";
for(let i=0;i<N;i++)imgs.push(new Image());
imgs[0].src=frameSrc(0);
/* stream the rest of the scroll animation in the background, 4 at a time, in scroll order */
(()=>{let next=1;const pump=()=>{if(next>=N)return;const im=imgs[next];im.onload=im.onerror=pump;im.src=frameSrc(next++)};setTimeout(()=>{for(let k=0;k<4;k++)pump()},300)})();
const drinkCanvas=document.getElementById("drink-layer");
const drinkCtx=drinkCanvas.getContext("2d",{alpha:true});
function paintDrink(progress){
 const finalTop=document.getElementById("s4").getBoundingClientRect().top;
 const fade=clamp((finalTop/innerHeight-.80)/.30,0,1);
 const dim=mob?1-.85*clamp(1-Math.abs(document.getElementById("s3").getBoundingClientRect().top)/(innerHeight*.6),0,1):1;
 drinkCanvas.style.opacity=String(fade*fade*(3-2*fade)*dim);
 const width=innerWidth,height=innerHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(drinkCanvas.width!==Math.round(width*dpr)||drinkCanvas.height!==Math.round(height*dpr)){
  drinkCanvas.width=Math.round(width*dpr);drinkCanvas.height=Math.round(height*dpr);
 }
 const g=drinkCtx;g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingQuality="high";g.clearRect(0,0,width,height);
 const f=frameFor(progress);
 let fi=Math.round(f),first=imgs[fi];if(!first.complete||!first.naturalWidth){while(fi>0&&!(imgs[fi].complete&&imgs[fi].naturalWidth))fi--;first=imgs[fi]}if(!first.naturalWidth)return;
 // Project the same world position and scale used by the rest of the scene.
 const point=root.position.clone().project(cam);
 const cx=(point.x*.5+.5)*width,cy=(-point.y*.5+.5)*height;
 const viewHeight=2*cam.position.z*Math.tan(THREE.MathUtils.degToRad(cam.fov/2));
 const scale=height/viewHeight*root.scale.x,w=2.925*scale,h=5.2*scale;
 g.save();
 // A soft contact shadow anchors the transparent cup in the scene.
 g.translate(cx,cy+h*(mob?.02:.36));g.scale(w*(mob?.24:.4),h*.02);
 const shadow=g.createRadialGradient(0,0,0,0,0,1);
 shadow.addColorStop(0,"rgba(0,0,0,.27)");shadow.addColorStop(.55,"rgba(0,0,0,.12)");shadow.addColorStop(1,"rgba(0,0,0,0)");
 g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
 g.save();g.translate(cx,cy);
 if(!RM)g.transform(1,0,px*.012,1,0,0);
 const k=h*(mob?.38:.62)/440;g.drawImage(first,-450*k,h*(mob?-.17:.05)-320*k,900*k,640*k);
 
 g.restore();
}

const std=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.45,metalness:.05},o));
const MK={leaf:()=>{const sh=new THREE.Shape();sh.moveTo(0,0);sh.bezierCurveTo(.1,.17,.38,.15,.55,0);sh.bezierCurveTo(.38,-.15,.1,-.17,0,0);
  const g=new THREE.ShapeGeometry(sh,14);g.translate(-.27,0,0);const q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);q.setZ(i,Math.abs(y)*.9+x*x*.9)}g.computeVertexNormals();
  const m=new THREE.Group();m.add(new THREE.Mesh(g,std("#4f7d33",{side:THREE.DoubleSide,roughness:.7})));const v=new THREE.Mesh(new THREE.PlaneGeometry(.5,.012),new THREE.MeshBasicMaterial({color:"#8fb860",side:THREE.DoubleSide}));v.position.z=.008;m.add(v);m.scale.setScalar(1.25);return m},
 bean:()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),std("#4a2a1a",{roughness:.6}));m.scale.set(1,.7,.55);return m},
 drop:()=>new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),std("#fff6e6",{roughness:.15})),
 ice:()=>new THREE.Mesh(new THREE.BoxGeometry(.38,.38,.38),std("#cfeeff",{transparent:true,opacity:.5,roughness:.05,depthWrite:false}))};
const fl=[];for(const k in MK)for(let i=0;i<10;i++){const m=MK[k]();const u={k,nx:(Math.random()*2-1),y:(Math.random()-.5)*7,z:-4+Math.random()*7.2,sp:.3+Math.random()*.5,ph:Math.random()*6,rs:Math.random()*.8+.2,sc:0,ox:0,oy:0,vx:0,vy:0,bs:.7+Math.random()*.9};
 m.userData=u;m.scale.multiplyScalar(0);u.s0=MK[k]().scale.clone();sc.add(m);fl.push(m)}
/* ---- state ---- */
let mob=false,aspW=10,px=0,py=0,pc=0,pz=0,cur={x:0,y:0,s:.01},sec=0,loginOn=false,lastI=-1,th={bg:[10,20,12],ac:[155,196,106]},vc=[10,20,12],ac=[155,196,106];
const KX=[0,0,-1.7,-2.7,0];
const frameFor=p=>clamp((p-.06)/.84,0,1)*(N-1);
function resize(){const W=innerWidth,h=innerHeight;mob=W<900;R.setSize(W,h,false);cam.aspect=W/h;cam.updateProjectionMatrix();aspW=2*12*Math.tan(.2618)*cam.aspect/2}
function centers(){return secs.map(s=>s.offsetTop+s.offsetHeight/2)}
function state(){if(loginOn)return{x:mob?0:-2.7,y:mob?1.5:0,s:mob?.62:1,p:.9,sec:5};
 const vcn=scrollY+innerHeight/2,c=centers();let i=0;while(i<c.length-1&&vcn>c[i+1])i++;
 const j=Math.min(i+1,4),u=i===j?0:sm(clamp((vcn-c[i])/(c[j]-c[i])*1.5-.25,0,1));
 const hp=CH[chap].p,P=[hp,Math.max(hp,.58),Math.max(hp,.8),Math.max(hp,.9),.93],X=k=>mob?0:KX[k],S=k=>mob?.62:(k==3?.95:k==4?.8:1.04),Y=k=>mob?1.5:0;
 sec=u>.5?j:i;return{x:X(i)+(X(j)-X(i))*u,y:Y(i)+(Y(j)-Y(i))*u,s:S(i)+(S(j)-S(i))*u,p:P[i]+(P[j]-P[i])*u,sec}}
function themeFor(s){const k=[chap,1,0,chap,0][s]??0;return k}
const WORDS=[()=>CH[chap].w,()=>"Layers",()=>"Beans",()=>CH[chap].w,()=>"",()=>""];let gw="";
addEventListener("pointermove",e=>{px=e.clientX/innerWidth*2-1;py=-(e.clientY/innerHeight*2-1)},{passive:true});
let t0=performance.now();
function frame(now){requestAnimationFrame(frame);if(document.hidden)return;const t=(now-t0)/1000,e=RM?1:.07,S=state();
 for(const k of["x","y","s"])cur[k]+=(S[k]-cur[k])*e;pc+=(S.p-pc)*(RM?1:.05);
 const ti=CH[themeFor(S.sec)];for(let k=0;k<3;k++){vc[k]+=(ti.bg[k]-vc[k])*.06;ac[k]+=(ti.ac[k]-ac[k])*.06}
 const st=document.documentElement.style;st.setProperty("--bg",vc.map(Math.round).join(" "));st.setProperty("--ac",ac.map(Math.round).join(" "));
 const w=WORDS[S.sec]();if(w!==gw){gw=w;$("ghost").style.opacity=0;setTimeout(()=>{$("ghost").textContent=w;$("ghost").style.opacity=1},300)}
 $("ghost").style.transform="translate("+(px*-24)+"px,-50%)";
  root.position.set(cur.x,cur.y+(RM?0:Math.sin(t*.9)*.06),0);root.scale.setScalar(Math.max(cur.s,.001));
 cupM.rotation.y=px*.3;cupM.rotation.x=-py*.1;
 // floaters
 mw.set(px,py,.5).unproject(cam).sub(cam.position).normalize();mw.multiplyScalar(-cam.position.z/mw.z).add(cam.position);
 const act=loginOn?0:themeFor(S.sec),ak=CH[act].f;
 fl.forEach(m=>{const u=m.userData,on=(u.k===ak||(S.sec===4&&(u.k==="leaf"||u.k==="bean")))?1:0;u.sc+=(on-u.sc)*.06;
  const dep=(u.z+5)/7.2,bx=u.nx*aspW*1.05+px*(dep-.4)*-.9+(mob?0:0),by=u.y*(mob?1.1:.8)+Math.sin(t*u.sp+u.ph)*.35;
  const dx=bx+u.ox-mw.x,dy=by+u.oy-mw.y,d2=dx*dx+dy*dy;if(d2<2.5&&!RM){const dd=Math.sqrt(d2)||1,f=(1-dd/1.58)*.05;u.vx+=dx/dd*f;u.vy+=dy/dd*f}
  u.vx-=u.ox*.03;u.vy-=u.oy*.03;u.vx*=.9;u.vy*=.9;u.ox+=u.vx;u.oy+=u.vy;
  m.position.set(S.sec===4?(u.nx<0?-1:1)*aspW*(.67+Math.abs(u.nx)*.22):bx+u.ox,by+u.oy,u.z);m.rotation.set(RM?u.ph:t*u.rs+u.ph,t*u.rs*.7,u.ph);
  m.scale.copy(u.s0).multiplyScalar(u.bs*u.sc*(mob?.45:1)*(.5+dep*.9)+.0001);m.visible=(u.k==="leaf"||u.k==="bean")&&S.sec!==3&&u.sc>.01});
 R.render(sc,cam);paintDrink(pc)}
const mw=new THREE.Vector3();
addEventListener("resize",resize);resize();
if(matchMedia("(pointer:coarse)").matches)$("h0").textContent="Swipe to explore";
Promise.all(imgs.slice(0,1).map(i=>i.decode().catch(()=>0))).then(()=>requestAnimationFrame(frame));
/* header button follows the visitor's session */
fetch("/api/auth/me").then(r=>r.json()).then(d=>{if(!d.user)return;const p=document.getElementById("acct");p.textContent="My portal";p.href="/portal/"+d.user.role}).catch(()=>{});
