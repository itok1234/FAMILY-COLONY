const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
 try{
  const shell=await browser.newPage({viewport:{width:390,height:844}});
  await shell.goto("http://127.0.0.1:4173/app/src/main/assets/index.html",{waitUntil:"domcontentloaded"});
  const home=shell.frameLocator("iframe.bee-home-frame");
  await home.locator(".tag-hall").click();
  await home.locator("#title").waitFor({state:"visible",timeout:15000});
  assert.equal(await home.locator("#title").innerText(),"🐝 BEE KINGDOM 3D","Beranda entry must open the Babylon scene");
  await home.locator("#status").waitFor();
  await shell.frameLocator("iframe.bee-home-frame").locator("#backHome").click();
  const homeFrame=shell.frameLocator("iframe.bee-home-frame");
  await homeFrame.locator("iframe.world-3d-frame").waitFor({state:"visible"});
  await homeFrame.frameLocator("iframe.world-3d-frame").locator("#renderCanvas").waitFor({state:"visible"});
  const embeddedHud=homeFrame.frameLocator("iframe.world-3d-frame");
  const embeddedPanels=await embeddedHud.locator("body").evaluate(()=>({pet:getComputedStyle(document.querySelector("#petPanel")).display,avatar:getComputedStyle(document.querySelector("#avatarPanel")).display}));
  assert.equal(embeddedPanels.pet,"none","Pet progression/editor panel must not cover the home kingdom viewport.");
  assert.equal(embeddedPanels.avatar,"none","Avatar customization controls must not cover the home kingdom viewport.");
  assert.equal(await homeFrame.locator(".world").getAttribute("data-render-mode"),"3d","Home must return to the active Babylon 3D renderer");
  await shell.close();
  const page=await browser.newPage({viewport:{width:412,height:915},deviceScaleFactor:1});
  const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>requests.push(r.url()));
  await page.goto("http://127.0.0.1:4173/app/src/main/assets/bee-kingdom-3d.html",{waitUntil:"load"});
  await page.waitForFunction(()=>!!window.FC3D,{timeout:30000});
  await page.waitForFunction(()=>Object.values(window.FC3D.assetHealth).every(v=>v!=="pending"),{timeout:30000});
  const assetHealth=await page.evaluate(()=>window.FC3D.assetHealth);
  assert.deepEqual(assetHealth,{humanoid:"loaded",bee:"loaded",palace:"loaded"},"All three production GLB assets must load, not procedural placeholders.");
  const decoderRequests=requests.filter(u=>u.includes("/decoders/"));
  for(const decoder of ["meshopt_decoder.js","babylon.ktx2Decoder.js","msc_basis_transcoder.js"]) assert.ok(decoderRequests.some(u=>u.includes(decoder)),"Packaged offline decoder must be requested: "+decoder);
  assert.equal(requests.filter(u=>/cdn\\.babylonjs\\.com/.test(u)).length,0,"3D asset loading must not call the public Babylon CDN.");
  await page.waitForFunction(()=>window.FC3D.humanoidAssetLoaded===true,{timeout:20000});
  const humanoid=await page.evaluate(()=>({loaded:window.FC3D.humanoidAssetLoaded,animations:window.FC3D.humanoidAnimations,motion:window.FC3D.humanoidMotion}));
  assert.ok(humanoid.loaded,"A rigged humanoid GLB must load; procedural fallback alone is not accepted.");
  assert.ok(humanoid.animations.some(x=>x.toLowerCase().includes("idle")),"Humanoid idle animation must be imported.");
  assert.ok(humanoid.animations.some(x=>x.toLowerCase().includes("walk")),"Humanoid walk animation must be imported.");
  assert.equal(humanoid.motion,"idle","Humanoid must begin in its idle animation.");
  const petRig=await page.evaluate(()=>window.FC3D.petFlightRig);
  await page.waitForFunction(()=>window.FC3D.riggedBeeLoaded===true,{timeout:20000});
  assert.ok(await page.evaluate(()=>window.FC3D.palaceAssetLoaded),"Stylized palace GLB must load; the blockout fallback is not accepted.");
  const bee=await page.evaluate(()=>({loaded:window.FC3D.riggedBeeLoaded,animations:window.FC3D.riggedBeeAnimations,visibleMeshes:window.FC3D.riggedBeeVisibleMeshes,motion:window.FC3D.riggedBeeMotion}));
  assert.ok(bee.loaded,"Skinned bee GLB must load from packaged local assets.");
  assert.ok(bee.visibleMeshes>0,"Imported bee GLB must have visible renderable meshes; a loaded-but-hidden model is not accepted.");
  assert.equal(bee.motion,"idle","Rigged bee must begin in its idle animation.");
  for(const clip of ["idle","walk","fly"]) assert.ok(bee.animations.some(name=>name.toLowerCase().includes(clip)),"Rigged bee must include "+clip+" animation.");
  assert.deepEqual(petRig,{wings:2,articulatedLegs:6,animated:true},"Bee companion must have two animated wings and six articulated legs.");
  const initial=await page.evaluate(()=>({objects:window.FC3D.objectCount,canvas:!!document.querySelector("#renderCanvas"),engine:!!window.FC3D.engine,scene:!!window.FC3D.scene,webgl:!!window.FC3D.engine._gl}));
  assert.ok(initial.canvas&&initial.engine&&initial.scene&&initial.webgl,"Babylon must create a real WebGL scene and canvas");
  assert.ok(initial.objects>=45,"3D kingdom must contain a populated scene, not a blank canvas");
  await page.locator("#enterHouse").click();
  assert.equal(await page.evaluate(()=>window.FC3D.interior),true,"House entry must switch to interior meshes");
  assert.equal(await page.locator("#enterHouse").innerText(),"KELUAR RUMAH");
  await page.locator("#enterHouse").click();
  assert.equal(await page.evaluate(()=>window.FC3D.interior),false,"Exit must return to the kingdom");
  const before=await page.evaluate(()=>({x:window.FC3D.avatar.position.x,z:window.FC3D.avatar.position.z}));
  const joy=page.locator("#joystick"),box=await joy.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();await page.mouse.move(box.x+box.width/2+36,box.y+box.height/2-4,{steps:4});await page.waitForTimeout(450);await page.mouse.up();
  await page.waitForFunction(()=>window.FC3D.riggedBeeMotion==="fly",{timeout:5000});
  const after=await page.evaluate(()=>({x:window.FC3D.avatar.position.x,z:window.FC3D.avatar.position.z}));
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>.15,"Virtual joystick must move the 3D avatar");
  const hud=await page.evaluate(()=>{const a=document.querySelector("#title").getBoundingClientRect(),b=document.querySelector("#backHome").getBoundingClientRect();return {title:{top:a.top,bottom:a.bottom,left:a.left,right:a.right},back:{top:b.top,bottom:b.bottom,left:b.left,right:b.right}};});
  assert.ok(hud.back.bottom<=hud.title.top||hud.back.top>=hud.title.bottom,"Back-to-home control must not overlap the title: "+JSON.stringify(hud));
  await page.locator("#resetCamera").click();
  const framing=await page.evaluate(()=>{const s=window.FC3D.scene,c=window.FC3D.camera,a=window.FC3D.avatar;const p=BABYLON.Vector3.Project(a.position.add(new BABYLON.Vector3(0,1.2,0)),BABYLON.Matrix.Identity(),s.getTransformMatrix(),c.viewport.toGlobal(s.getEngine().getRenderWidth(),s.getEngine().getRenderHeight()));return {x:p.x/s.getEngine().getRenderWidth(),y:p.y/s.getEngine().getRenderHeight()};});
  assert.ok(framing.x>.2&&framing.x<.8&&framing.y>.15&&framing.y<.85,"Bee avatar must be framed inside the central visible area: "+JSON.stringify(framing));
  await page.screenshot({path:"artifacts/babylon-bee-kingdom-3d.png"});
  const female=await browser.newPage({viewport:{width:412,height:915},deviceScaleFactor:1});
  await female.addInitScript(()=>localStorage.setItem("fc3dAvatarGender","female"));
  await female.goto("http://127.0.0.1:4173/app/src/main/assets/bee-kingdom-3d.html",{waitUntil:"load"});
  await female.waitForFunction(()=>window.FC3D?.humanoidAssetLoaded===true,{timeout:20000});
  const femaleLoaded=await female.evaluate(()=>({loaded:window.FC3D.humanoidAssetLoaded,gender:document.querySelector("#status").innerText.toLowerCase()}));
  assert.ok(femaleLoaded.loaded&&femaleLoaded.gender.includes("female"),"Female rigged humanoid GLB must load from the local asset bundle.");
  await female.close();
  assert.deepEqual(errors,[],"Browser runtime must not emit uncaught errors");
  // Verify each 3D arena mount independently of member-owned question/account data.
  // Navigation and game entry routes are covered by bee-kingdom-smoke.cjs.
  const games=await browser.newPage({viewport:{width:390,height:844}});
  const gameErrors=[];games.on("pageerror",e=>gameErrors.push(e.message));
  await games.goto("http://127.0.0.1:4173/app/src/main/assets/index.html",{waitUntil:"domcontentloaded"});
  await games.waitForFunction(()=>typeof window.FC_MINIGAMES_3D!=="undefined",{timeout:15000});
  const cases=[
   ["guess","<div class='game-question'><h2>Guess Who test arena</h2></div>"],
   ["bomb","<div class='rb-shell'><h2>Royal Bomb test arena</h2></div>"],
   ["murder","<div class='rm-shell'><h2>Royal Murder test arena</h2></div>"],
   ["dice","<div class='rd-shell'><h2>Royal Dice test arena</h2></div>"]
  ];
  for(const [kind,fixture] of cases){
   await games.evaluate(({kind,fixture})=>{
    const root=document.getElementById("pageContent");
    // The smoke test intentionally bypasses login; expose the app workspace
    // so visibility checks measure the Babylon arena, not a hidden shell.
    root.closest("#workspace")?.classList.remove("hidden");
    root.classList.remove("hidden");
    root.removeAttribute("hidden");
    root.innerHTML=fixture;
    window.FC_MINIGAMES_3D.rescan();
   },{kind,fixture});
   await games.waitForFunction(kind=>window.FC_MINIGAMES_3D.activeGames.some(x=>x.type===kind&&x.engine&&x.canvas&&x.meshes>=8),kind,{timeout:12000});
   const result=await games.evaluate(kind=>window.FC_MINIGAMES_3D.activeGames.find(x=>x.type===kind),kind);
   assert.ok(result&&result.meshes>=8,"Each "+kind+" screen must contain a populated Babylon 3D scene");
   assert.match(await games.locator("#pageContent .fc3d-mini-stage .fc3d-label").innerText(),/3D VISUAL STAGE/,"The Babylon layer must be clearly identified as visual staging, not falsely presented as game logic.");
   const arena=games.locator("#pageContent .fc3d-mini-stage");
   await arena.waitFor({state:"visible",timeout:5000});
   assert.equal(await arena.locator("canvas").count(),1,"Only one active 3D arena should be mounted per game screen");
   const arenaBox=await arena.boundingBox();
   assert.ok(arenaBox&&arenaBox.height>=270,"Portrait mini-game arena must be at least 270px tall: "+JSON.stringify(arenaBox));
   assert.ok(arenaBox.width>0&&arenaBox.width<=390,"Portrait mini-game arena must fit the phone viewport: "+JSON.stringify(arenaBox));
  }
  assert.deepEqual(gameErrors,[],"Mini game Babylon scenes must not emit uncaught browser errors");
  await games.close();
  console.log("PASS: four Babylon.js mini-game arenas (Guess Who, Royal Bomb, Royal Murder Mystery, Royal Dice) plus the main 3D kingdom.");
  console.log("PASS: Babylon.js WebGL scene, "+initial.objects+" 3D meshes, avatar joystick movement, enter/exit house, camera reset.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
