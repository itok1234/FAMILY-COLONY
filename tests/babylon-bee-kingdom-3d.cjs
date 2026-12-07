const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
 try{
  const shell=await browser.newPage({viewport:{width:390,height:844}});
  await shell.goto("http://127.0.0.1:4173/app/src/main/assets/index.html",{waitUntil:"domcontentloaded"});
  const home=shell.frameLocator("iframe.bee-home-frame");
  await home.locator("#openBeeKingdom3D").click();
  await shell.waitForFunction(()=>[...document.querySelector("iframe.bee-home-frame").contentWindow.location.href].join("").includes("bee-kingdom-3d.html"),{timeout:15000});
  await shell.frameLocator("iframe.bee-home-frame").locator("#status").waitFor();
  await shell.frameLocator("iframe.bee-home-frame").locator("#backHome").click();
  await shell.frameLocator("iframe.bee-home-frame").locator(".world-art").waitFor({state:"visible"});
  await shell.close();
  const page=await browser.newPage({viewport:{width:412,height:915},deviceScaleFactor:1});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("http://127.0.0.1:4173/app/src/main/assets/bee-kingdom-3d.html",{waitUntil:"load"});
  await page.waitForFunction(()=>!!window.FC3D,{timeout:30000});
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
  const after=await page.evaluate(()=>({x:window.FC3D.avatar.position.x,z:window.FC3D.avatar.position.z}));
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>.15,"Virtual joystick must move the 3D avatar");
  await page.locator("#resetCamera").click();
  await page.screenshot({path:"artifacts/babylon-bee-kingdom-3d.png"});
  assert.deepEqual(errors,[],"Browser runtime must not emit uncaught errors");
  console.log("PASS: Babylon.js WebGL scene, "+initial.objects+" 3D meshes, avatar joystick movement, enter/exit house, camera reset.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
