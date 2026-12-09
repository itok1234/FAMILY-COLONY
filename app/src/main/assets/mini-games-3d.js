(() => {
"use strict";
if(!window.BABYLON||!document.getElementById("pageContent"))return;
const B=window.BABYLON,active=new Map();
const css=document.createElement("style");
css.textContent=".fc3d-mini-stage{position:relative;width:100%;height:clamp(168px,28vw,230px);margin:0 0 16px;overflow:hidden;border:1px solid rgba(232,189,98,.55);border-radius:17px;background:linear-gradient(145deg,#142d48,#071322);box-shadow:inset 0 0 35px #0008,0 12px 28px #0005;isolation:isolate}.fc3d-mini-stage canvas{display:block;width:100%;height:100%;touch-action:pan-y;outline:none}.fc3d-mini-stage .fc3d-label{position:absolute;left:12px;top:10px;z-index:2;padding:5px 9px;border:1px solid #e8bd6266;border-radius:999px;background:#071322c9;color:#f7df9c;font:800 10px/1.2 system-ui;letter-spacing:.12em;pointer-events:none}.fc3d-mini-stage .fc3d-hint{position:absolute;right:12px;bottom:9px;z-index:2;color:#fff9;font:600 10px/1.2 system-ui;pointer-events:none}.fc3d-mini-stage .fc3d-status{position:absolute;left:12px;bottom:9px;z-index:2;color:#f7df9c;font:600 10px/1.2 system-ui;pointer-events:none}.fc3d-equipped{border-color:#e8bd6299}";
document.head.appendChild(css);
const C={gold:"#e8bd62",honey:"#d99a31",navy:"#142d48",blue:"#4b91c6",cream:"#f4dfaa",green:"#4b9a70",red:"#c74b45",dark:"#101a2a"};
function material(s,n,c){const m=new B.StandardMaterial(n,s);m.diffuseColor=B.Color3.FromHexString(c);m.specularColor=new B.Color3(.35,.3,.2);return m;}
function box(s,n,p,z,m){const o=B.MeshBuilder.CreateBox(n,{width:z[0],height:z[1],depth:z[2]},s);o.position.set(...p);o.material=m;return o;}
function sphere(s,n,p,z,m){const o=B.MeshBuilder.CreateSphere(n,{diameter:1,segments:16},s);o.position.set(...p);o.scaling.set(...z);o.material=m;return o;}
function cyl(s,n,p,h,d,m,top=d){const o=B.MeshBuilder.CreateCylinder(n,{height:h,diameter:d,diameterTop:top,tessellation:24},s);o.position.set(...p);o.material=m;return o;}
function mount(type,host){
 const stage=document.createElement("section");stage.className="fc3d-mini-stage";stage.dataset.game3d=type;
 stage.innerHTML='<span class="fc3d-label">BABYLON.JS · 3D ARENA</span><canvas aria-label="Arena mini game 3D interaktif"></canvas><span class="fc3d-status">Memuat arena 3D…</span><span class="fc3d-hint">Geser untuk memutar · Ketuk objek</span>';
 host.prepend(stage);host.classList.add("fc3d-equipped");
 const canvas=stage.querySelector("canvas"),status=stage.querySelector(".fc3d-status");let engine,scene,ro,dead=false;
 try{
  engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,antialias:true,adaptToDeviceRatio:true},true);engine.setHardwareScalingLevel(Math.min(1.6,Math.max(1,devicePixelRatio||1)));
  scene=new B.Scene(engine);scene.clearColor=new B.Color4(.025,.055,.095,1);
  const camera=new B.ArcRotateCamera("miniCamera",Math.PI/2.1,1.08,9,new B.Vector3(0,1,0),scene);camera.attachControl(canvas,true);camera.lowerRadiusLimit=6;camera.upperRadiusLimit=13;camera.wheelPrecision=100;camera.panningSensibility=0;camera.lowerBetaLimit=.55;camera.upperBetaLimit=1.42;
  const hemi=new B.HemisphericLight("miniSky",new B.Vector3(0,1,0),scene);hemi.intensity=.85;const key=new B.DirectionalLight("miniKey",new B.Vector3(-.5,-1,.35),scene);key.position=new B.Vector3(4,8,-5);key.intensity=.9;
  const gold=material(scene,"gold",C.gold),honey=material(scene,"honey",C.honey),navy=material(scene,"navy",C.navy),blue=material(scene,"blue",C.blue),cream=material(scene,"cream",C.cream),green=material(scene,"green",C.green),red=material(scene,"red",C.red),dark=material(scene,"dark",C.dark);
  const floor=B.MeshBuilder.CreateGround("arenaFloor",{width:14,height:10},scene);floor.position.y=-.15;floor.material=navy;cyl(scene,"arenaRing",[0,-.04,0],.13,7,gold,7).scaling.z=.72;
  const animated=[],pickable=[];
  if(type==="guess"){
   for(let i=0;i<3;i++){const x=(i-1)*2.15;const pod=cyl(scene,"memberPodium"+i,[x,.15,0],.3,1.25,gold);pod.scaling.z=.82;const body=sphere(scene,"beeBody"+i,[x,.95,0],[.82,1.08,.62],i===1?gold:honey);const head=sphere(scene,"beeHead"+i,[x,1.68,0],[.65,.65,.62],cream);sphere(scene,"beeEyeL"+i,[x-.14,1.72,.29],[.08,.09,.06],dark);sphere(scene,"beeEyeR"+i,[x+.14,1.72,.29],[.08,.09,.06],dark);const w1=sphere(scene,"beeWingL"+i,[x-.52,1.18,-.05],[.58,.22,.15],blue),w2=sphere(scene,"beeWingR"+i,[x+.52,1.18,-.05],[.58,.22,.15],blue);w1.rotation.z=-.28;w2.rotation.z=.28;animated.push({mesh:body,base:.95,phase:i*.8},{mesh:head,base:1.68,phase:i*.8});pickable.push(head,body,pod);}
   status.textContent="3 karakter misterius siap ditebak";
  }else if(type==="bomb"){
   cyl(scene,"battleTable",[0,.28,0],.34,5.4,green).scaling.z=.76;const bomb=sphere(scene,"royalBomb",[0,1.18,0],[1.18,1.18,1.18],dark);const fuse=cyl(scene,"bombFuse",[0,2.02,0],.55,.16,gold,.1);fuse.rotation.z=-.3;const spark=sphere(scene,"bombSpark",[.12,2.33,0],[.22,.22,.22],red);animated.push({mesh:bomb,spin:true},{mesh:spark,pulse:true});for(let i=0;i<4;i++){const card=box(scene,"battleCard"+i,[(i-1.5)*1.25,.65,1.75],[.72,.12,1.12],i%2?blue:cream);card.rotation.x=-.12;pickable.push(card);}pickable.push(bomb);status.textContent="Meja Honey Blast · bom dan kartu 3D";
  }else if(type==="murder"){
   const dais=box(scene,"palaceDais",[0,.1,0],[5.6,.35,3.6],gold);box(scene,"palaceFloor",[0,.31,0],[5.2,.12,3.2],navy);for(let i=0;i<4;i++){const x=i%2?2.15:-2.15,z=i<2?-1.1:1.1;const col=cyl(scene,"palaceColumn"+i,[x,1.2,z],1.65,.35,cream);cyl(scene,"columnCap"+i,[x,2.05,z],.16,.58,gold);pickable.push(col);}const evidence=sphere(scene,"evidenceSeal",[0,.92,0],[.62,.2,.62],red),crown=sphere(scene,"royalSeal",[0,2.45,0],[.55,.35,.55],gold);crown.scaling.y=.65;animated.push({mesh:evidence,spin:true},{mesh:crown,pulse:true});pickable.push(evidence,crown,dais);status.textContent="Royal Palace · tempat bukti 3D";
  }else{
   const board=box(scene,"diceBoard",[0,.12,0],[5.6,.25,3.5],green);for(let n=0;n<2;n++){const d=box(scene,"royalDie"+n,[n?1.05:-1.05,1.05,0],[1.15,1.15,1.15],n?cream:gold);d.rotation.set(.3+n*.2,.25+n*.3,.12);const pip=material(scene,"pip"+n,C.dark);for(let i=0;i<5;i++)sphere(scene,"diePip"+n+"_"+i,[d.position.x+(i-2)*.12,1.64,.58],[.1,.1,.08],pip);pickable.push(d);animated.push({mesh:d,spin:true,phase:n*1.2});}cyl(scene,"diceCrown",[0,1.2,-1.35],.28,.65,gold,.28).scaling.z=.6;pickable.push(board);status.textContent="Royal Dice · dadu 3D siap dilempar";
  }
  scene.onPointerObservable.add(info=>{if(info.type!==B.PointerEventTypes.POINTERPICK||!info.pickInfo?.hit)return;const mesh=info.pickInfo.pickedMesh;if(!pickable.includes(mesh))return;mesh.scaling.scaleInPlace(1.08);status.textContent="Objek dipilih: "+mesh.name;});
  let tick=0;engine.runRenderLoop(()=>{if(dead||!stage.isConnected)return;tick+=.016;for(const a of animated){if(a.spin)a.mesh.rotation.y+=.008;if(a.pulse)a.mesh.scaling.y=1+Math.sin(tick*3+(a.phase||0))*.09;if(a.base!==undefined)a.mesh.position.y=a.base+Math.sin(tick*2+(a.phase||0))*.07;}scene.render();});
  ro=new ResizeObserver(()=>{if(!dead)engine.resize()});ro.observe(stage);status.textContent=status.textContent.replace("Memuat arena 3D…","");
  const rec={stage,scene,engine,dispose(){if(dead)return;dead=true;ro?.disconnect();engine?.stopRenderLoop();scene?.dispose();engine?.dispose();host.classList.remove("fc3d-equipped");active.delete(stage);}};active.set(stage,rec);
 }catch(e){status.textContent="Arena 3D gagal dimuat";console.error("[FC mini game 3D]",e);try{engine?.dispose()}catch(_){}}
}
function detect(root){if(root.querySelector(".rb-shell"))return"bomb";if(root.querySelector(".rm-shell"))return"murder";if(root.querySelector(".rd-shell"))return"dice";if(root.querySelector(".game-question"))return"guess";const guessHero=[...root.querySelectorAll(".game-hero")].find(el=>(el.innerText||"").toUpperCase().includes("GUESS WHO"));if(guessHero)return"guess";return null;}
function scan(){const root=document.getElementById("pageContent");if(!root)return;for(const [stage,rec] of [...active])if(!stage.isConnected)rec.dispose();const type=detect(root);if(!type)return;let host=type==="bomb"?root.querySelector(".rb-shell"):type==="murder"?root.querySelector(".rm-shell"):type==="dice"?root.querySelector(".rd-shell"):null;if(type==="guess"){const question=root.querySelector(".game-question");if(question)host=question;else{const hs=[...root.querySelectorAll(".game-hero")];host=hs.find(el=>(el.innerText||"").toUpperCase().includes("GUESS WHO"))||null;}}if(host&&!host.querySelector(":scope > .fc3d-mini-stage"))mount(type,host);}
let queued=false;const obs=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;scan();});});obs.observe(document.getElementById("pageContent"),{childList:true,subtree:true});scan();
window.FC_MINIGAMES_3D={version:"1.0.0",get activeGames(){return [...active.values()].map(x=>({type:x.stage.dataset.game3d,meshes:x.scene.meshes.length,engine:!!x.engine,canvas:!!x.stage.querySelector("canvas")}));},rescan:scan};
})();