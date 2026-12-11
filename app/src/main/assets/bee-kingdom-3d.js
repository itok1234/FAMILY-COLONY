(() => {
"use strict";
const statusEl=document.getElementById("status"), errorEl=document.getElementById("error");
const fail=message=>{errorEl.style.display="block";errorEl.textContent=message;statusEl.textContent="3D tidak dapat dimulai";};
if(!window.BABYLON){fail("Babylon.js lokal tidak termuat. Periksa aset APK.");return;}
// GLB assets require Meshopt + KTX2. Resolve every decoder from the APK, never the public CDN.
try{
 if(BABYLON.MeshoptCompression)BABYLON.MeshoptCompression.Configuration.decoder.url="./decoders/meshopt_decoder.js";
 if(BABYLON.KhronosTextureContainer2)BABYLON.KhronosTextureContainer2.URLConfig={
  jsDecoderModule:"./decoders/babylon.ktx2Decoder.js",
  wasmUASTCToASTC:"./decoders/ktx2Transcoders/1/uastc_astc.wasm",
  wasmUASTCToBC7:"./decoders/ktx2Transcoders/1/uastc_bc7.wasm",
  wasmUASTCToR8_UNORM:null,
  wasmUASTCToRG8_UNORM:null,
  wasmUASTCToRGBA_UNORM:"./decoders/ktx2Transcoders/1/uastc_rgba8_unorm_v2.wasm",
  wasmUASTCToRGBA_SRGB:"./decoders/ktx2Transcoders/1/uastc_rgba8_srgb_v2.wasm",
  jsMSCTranscoder:"./decoders/ktx2Transcoders/1/msc_basis_transcoder.js",
  wasmMSCTranscoder:"./decoders/ktx2Transcoders/1/msc_basis_transcoder.wasm",
  wasmZSTDDecoder:"./decoders/zstddec.wasm"
 };
}catch(decoderConfigError){console.error("Offline decoder configuration failed",decoderConfigError);}
const canvas=document.getElementById("renderCanvas");
let engine,scene,camera,avatar,interior=false,houseInterior=[],houseExterior=[],wings=[],move={x:0,y:0};
const assetHealth={humanoid:"pending",bee:"pending",palace:"pending"};
const reportAssetHealth=()=>{const ready=Object.values(assetHealth).filter(v=>v==="loaded").length;const failed=Object.values(assetHealth).filter(v=>v.startsWith("failed")).length;statusEl.textContent=`Aset 3D ${ready}/3 aktif${failed?` · ${failed} fallback`:""}`;console.info("FC3D_ASSET_STATUS "+JSON.stringify(assetHealth));};
try{
 engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,adaptToDeviceRatio:true},true);
 scene=new BABYLON.Scene(engine);scene.clearColor=new BABYLON.Color4(.40,.72,.88,1);
 camera=new BABYLON.ArcRotateCamera("kingdomCamera",Math.PI/2,1.12,25,new BABYLON.Vector3(0,1.8,-1.8),scene);
 camera.attachControl(canvas,true);camera.lowerRadiusLimit=14;camera.upperRadiusLimit=42;camera.lowerBetaLimit=.62;camera.upperBetaLimit=1.38;camera.wheelPrecision=65;camera.panningSensibility=0;
 // Keep the kingdom composition readable in portrait; do not request/force landscape.
 const applyResponsiveCamera=()=>{const portrait=canvas.clientHeight>=canvas.clientWidth;const target=interior?new BABYLON.Vector3(8,1,-3):new BABYLON.Vector3(0,2.15,-1.8);camera.setTarget(target);camera.radius=interior?11:(portrait?21.5:24);camera.beta=portrait?1.22:1.18;};
 applyResponsiveCamera();
 const hemi=new BABYLON.HemisphericLight("softSky",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.82;hemi.groundColor=new BABYLON.Color3(.26,.34,.22);
 const sun=new BABYLON.DirectionalLight("goldenSun",new BABYLON.Vector3(-.5,-1,.35),scene);sun.position=new BABYLON.Vector3(12,18,-8);sun.intensity=1.15;
 const mat=(name,color,rough=.8)=>{const m=new BABYLON.StandardMaterial(name,scene);m.diffuseColor=BABYLON.Color3.FromHexString(color);m.specularColor=new BABYLON.Color3(.12,.12,.12);m.roughness=rough;return m;};
 const grass=mat("emerald grass","#5e9b55"),path=mat("warm stone path","#d7bd8b"),navy=mat("royal navy","#174578"),gold=mat("royal gold","#e9b84e"),cream=mat("honey cream","#f2dfae"),wood=mat("warm wood","#98613b"),leaf=mat("leaf green","#34794a"),water=mat("pond water","#53b6d2",.25),white=mat("cloud","#f7f5e8");
 const ground=BABYLON.MeshBuilder.CreateGround("island", {width:44,height:38},scene);ground.position.y=-.18;ground.material=grass;
 // Distant layered ridgelines give the island a readable horizon and stronger sense of scale.
 const ridgeMat=mat("distant forest ridge","#477b69"),ridgeLight=mat("sunlit ridge","#6f9b79"),ridgeShadow=mat("ridge shadow","#365f58");
 for(let i=0;i<9;i++){
  const x=-24+i*6,z=-20-(i%3)*2,h=5.5+(i%4)*1.45,r=4.2+(i%3)*.7;
  const ridge=BABYLON.MeshBuilder.CreateCylinder("distantRidge",{diameterTop:0,diameterBottom:r*2,height:h,tessellation:7},scene);
  ridge.position.set(x,h*.48-0.12,z);ridge.rotation.y=(i%2)*.22;ridge.material=i%3===0?ridgeLight:(i%3===1?ridgeMat:ridgeShadow);
 }
 for(let i=0;i<6;i++){
  const x=-21+i*8,z=19+(i%2)*2,h=4.5+(i%3)*1.2;
  const hill=BABYLON.MeshBuilder.CreateCylinder("outerHill",{diameterTop:0,diameterBottom:9,height:h,tessellation:8},scene);
  hill.position.set(x,h*.48-.12,z);hill.material=ridgeMat;
 }
 const platform=BABYLON.MeshBuilder.CreateCylinder("islandEdge",{diameter:44,height:1.2,tessellation:64},scene);platform.position.y=-.95;platform.material=mat("island earth","#73533c");
 const road=BABYLON.MeshBuilder.CreateGround("royalPath",{width:5,height:27},scene);road.position.set(0,-.12,4);road.material=path;
 const cross=BABYLON.MeshBuilder.CreateGround("crossPath",{width:25,height:3.2},scene);cross.position.set(0,-.11,1);cross.material=path;
 const pond=BABYLON.MeshBuilder.CreateCylinder("royalPond",{diameter:7,height:.18,tessellation:48},scene);pond.position.set(-12,-.05,-5);pond.material=water;
 const palace=BABYLON.MeshBuilder.CreateBox("honeyCastle",{width:5.4,height:3.1,depth:3.6},scene);palace.position.set(0,1.42,-12);palace.material=cream;
 const roof=BABYLON.MeshBuilder.CreateCylinder("castleRoof",{diameterTop:0,diameterBottom:6.4,height:1.9,tessellation:4},scene);roof.rotation.y=Math.PI/4;roof.position.set(0,3.92,-12);roof.material=navy;
 // Architectural detailing: entrance, framed windows, gold cornices and front columns.
 const facadeDark=mat("castle entrance shadow","#102a4b"),castleGold=mat("castle gilded trim","#dca43d"),glass=mat("castle stained glass","#70bfd0",.22);
 const gate=BABYLON.MeshBuilder.CreateBox("castleGate",{width:1.28,height:2.05,depth:.16},scene);gate.position.set(0,1.05,-10.13);gate.material=facadeDark;
 const gateInset=BABYLON.MeshBuilder.CreateBox("gateInset",{width:.88,height:1.55,depth:.06},scene);gateInset.position.set(0,1.05,-10.23);gateInset.material=navy;
 const gateKnob=BABYLON.MeshBuilder.CreateSphere("gateKnob",{diameter:.16,segments:10},scene);gateKnob.position.set(.42,1.05,-10.29);gateKnob.material=gold;
 for(const x of [-1.78,1.78]){const win=BABYLON.MeshBuilder.CreateBox("castleWindow",{width:.72,height:1.0,depth:.12},scene);win.position.set(x,2.0,-10.14);win.material=glass;const frame=BABYLON.MeshBuilder.CreateBox("castleWindowFrame",{width:.9,height:1.18,depth:.09},scene);frame.position.set(x,2.0,-10.22);frame.material=castleGold;const mullion=BABYLON.MeshBuilder.CreateBox("castleWindowMullion",{width:.08,height:1.0,depth:.1},scene);mullion.position.set(x,2.0,-10.28);mullion.material=navy;}
 for(const x of [-2.35,2.35]){const pillar=BABYLON.MeshBuilder.CreateCylinder("castleFrontColumn",{height:2.7,diameter:.42,tessellation:12},scene);pillar.position.set(x,1.35,-10.18);pillar.material=castleGold;const capital=BABYLON.MeshBuilder.CreateBox("castleColumnCapital",{width:.7,height:.2,depth:.48},scene);capital.position.set(x,2.72,-10.18);capital.material=gold;}
 const cornice=BABYLON.MeshBuilder.CreateBox("castleCornice",{width:5.65,height:.22,depth:.22},scene);cornice.position.set(0,2.9,-10.18);cornice.material=castleGold;
 const plinth=BABYLON.MeshBuilder.CreateBox("castlePlinth",{width:5.65,height:.24,depth:3.82},scene);plinth.position.set(0,-.12,-12);plinth.material=castleGold;
 for(let i=-2;i<=2;i++){const step=BABYLON.MeshBuilder.CreateBox("castleStep"+i,{width:2.4-i*.18,height:.18,depth:.55},scene);step.position.set(0,.09+i*.01,-9.72+i*.5);step.material=path;}
 for(let i=-1;i<=1;i++){const tower=BABYLON.MeshBuilder.CreateCylinder("tower"+i,{diameter:1.15,height:4.2,tessellation:12},scene);tower.position.set(i*2.05,1.95,-12);tower.material=gold;const cap=BABYLON.MeshBuilder.CreateCylinder("towerCap"+i,{diameterTop:0,diameterBottom:1.55,height:1.35,tessellation:12},scene);cap.position.set(i*2.05,4.05,-12);cap.material=navy;}
 // Decorative trees: low-poly trunks and layered foliage.
 for(let i=0;i<18;i++){const a=i*Math.PI*2/18,r=15+(i%3)*1.3,x=Math.cos(a)*r,z=Math.sin(a)*r;const trunk=BABYLON.MeshBuilder.CreateCylinder("treeTrunk"+i,{height:2.1,diameter:.48},scene);trunk.position.set(x,.9,z);trunk.material=wood;for(let k=0;k<3;k++){const crown=BABYLON.MeshBuilder.CreateSphere("treeCrown"+i+"_"+k,{diameter:2.5-k*.35,segments:8},scene);crown.position.set(x,.9+k*.8,z);crown.material=leaf;}}
 // Four distinct walk-up colony landmarks give the kingdom a real explorable village layout.
 const villageTrim=mat("village gold trim","#d8a747"),villageStone=mat("village warm stone","#d8bd8b"),villageBlue=mat("village blue glass","#4e9dbb",.25),villageRoof=mat("village deep blue roof","#153c70");
 function createColonyBuilding(name,x,z,accent,roofMaterial){
  const root=new BABYLON.TransformNode(name+"Root",scene);root.position.set(x,0,z);
  const body=BABYLON.MeshBuilder.CreateBox(name+"Facade",{width:3.8,height:2.35,depth:2.9},scene);body.parent=root;body.position.y=1.18;body.material=villageStone;
  const base=BABYLON.MeshBuilder.CreateBox(name+"Foundation",{width:4.05,height:.24,depth:3.12},scene);base.parent=root;base.position.y=.12;base.material=villageTrim;
  const roofMesh=BABYLON.MeshBuilder.CreateCylinder(name+"Roof",{diameterTop:0,diameterBottom:4.8,height:1.55,tessellation:4},scene);roofMesh.parent=root;roofMesh.rotation.y=Math.PI/4;roofMesh.position.y=3.05;roofMesh.material=roofMaterial;
  const roofEdge=BABYLON.MeshBuilder.CreateBox(name+"RoofEdge",{width:4.1,height:.16,depth:3.15},scene);roofEdge.parent=root;roofEdge.position.y=2.32;roofEdge.material=villageTrim;
  const doorMesh=BABYLON.MeshBuilder.CreateBox(name+"Door",{width:.9,height:1.65,depth:.13},scene);doorMesh.parent=root;doorMesh.position.set(0,.95,1.49);doorMesh.material=wood;
  const doorFrame=BABYLON.MeshBuilder.CreateBox(name+"DoorFrame",{width:1.15,height:1.88,depth:.09},scene);doorFrame.parent=root;doorFrame.position.set(0,1,1.55);doorFrame.material=villageTrim;
  for(const wx of [-1.2,1.2]){
   const glassMesh=BABYLON.MeshBuilder.CreateBox(name+"WindowGlass",{width:.62,height:.72,depth:.08},scene);glassMesh.parent=root;glassMesh.position.set(wx,1.65,1.49);glassMesh.material=villageBlue;
   const sill=BABYLON.MeshBuilder.CreateBox(name+"WindowSill",{width:.82,height:.12,depth:.18},scene);sill.parent=root;sill.position.set(wx,1.22,1.55);sill.material=villageTrim;
   const mullion=BABYLON.MeshBuilder.CreateBox(name+"WindowMullion",{width:.07,height:.68,depth:.1},scene);mullion.parent=root;mullion.position.set(wx,1.65,1.56);mullion.material=villageTrim;
  }
  for(const px of [-1.62,1.62]){const post=BABYLON.MeshBuilder.CreateCylinder(name+"PorchPost",{height:2.2,diameter:.18,tessellation:10},scene);post.parent=root;post.position.set(px,1.12,1.42);post.material=villageTrim;}
  const step=BABYLON.MeshBuilder.CreateBox(name+"EntranceStep",{width:2.1,height:.16,depth:.65},scene);step.parent=root;step.position.set(0,.08,1.9);step.material=path;
  const plaque=BABYLON.MeshBuilder.CreateBox(name+"RoyalPlaque",{width:1.5,height:.34,depth:.1},scene);plaque.parent=root;plaque.position.set(0,2.42,1.52);plaque.material=accent;
  const crest=BABYLON.MeshBuilder.CreateSphere(name+"Crest",{diameter:.34,segments:10},scene);crest.parent=root;crest.position.set(0,2.9,1.54);crest.material=villageTrim;
  return root;
 }
 createColonyBuilding("CommunityChatHouse",-9,-7,mat("chat house amber","#d39b45"),villageRoof);
 createColonyBuilding("ColonyHall",9,-8,mat("colony hall royal","#e4c36e"),navy);
 createColonyBuilding("ArcadeMiniGame",-10,2,mat("arcade house teal","#3c9a9c"),mat("arcade roof","#263d79"));
 createColonyBuilding("MusicHouse",10,2,mat("music house rose","#c77b83"),mat("music roof","#3c315f"));
 // Branching stone walkways and lanterns connect the landmarks to the central avenue.
 for(const [x,z,w,d] of [[-7,-2,2.1,8],[7,-2,2.1,8],[-7,4,5,1.8],[7,4,5,1.8]]){
  const branch=BABYLON.MeshBuilder.CreateGround("villageWalkway",{width:w,height:d},scene);branch.position.set(x,-.105,z);branch.material=path;
 }
 for(const [x,z] of [[-7,-4],[7,-4],[-8,5],[8,5]]){
  const pole=BABYLON.MeshBuilder.CreateCylinder("royalLanternPost",{height:2.25,diameter:.12},scene);pole.position.set(x,1.1,z);pole.material=wood;
  const lampGlass=BABYLON.MeshBuilder.CreateSphere("royalLantern",{diameter:.48,segments:10},scene);lampGlass.position.set(x,2.32,z);lampGlass.material=gold;
  const lampLight=new BABYLON.PointLight("lanternGlow",new BABYLON.Vector3(x,2.35,z),scene);lampLight.diffuse=new BABYLON.Color3(1,.72,.3);lampLight.intensity=.32;lampLight.range=5;
 }
 // House exterior and enterable interior are real 3D meshes.
 const house=BABYLON.MeshBuilder.CreateBox("memberHouse",{width:4.1,height:2.8,depth:3.3},scene);house.position.set(8,1.32,-3);house.material=cream;houseExterior.push(house);
 const houseRoof=BABYLON.MeshBuilder.CreateCylinder("memberHouseRoof",{diameterTop:0,diameterBottom:5.6,height:1.9,tessellation:4},scene);houseRoof.rotation.y=Math.PI/4;houseRoof.position.set(8,3.65,-3);houseRoof.material=gold;houseExterior.push(houseRoof);
 const door=BABYLON.MeshBuilder.CreateBox("houseDoor",{width:.9,height:1.7,depth:.16},scene);door.position.set(8,.82,-1.3);door.material=wood;houseExterior.push(door);
 const windowMat=mat("warm window glass","#8cc9d6",.25),trimMat=mat("honey trim","#d99b37");
 for(const x of [6.75,9.25]){const win=BABYLON.MeshBuilder.CreateBox("houseWindow",{width:.72,height:.82,depth:.12},scene);win.position.set(x,1.75,-1.31);win.material=windowMat;houseExterior.push(win);const sill=BABYLON.MeshBuilder.CreateBox("windowSill",{width:1.02,height:.12,depth:.22},scene);sill.position.set(x,1.28,-1.34);sill.material=trimMat;houseExterior.push(sill);}
 const porch=BABYLON.MeshBuilder.CreateBox("housePorch",{width:2.6,height:.18,depth:1.1},scene);porch.position.set(8,.18,-.85);porch.material=path;houseExterior.push(porch);
 const houseBadge=BABYLON.MeshBuilder.CreateSphere("houseHoneyBadge",{diameter:.62,segments:12},scene);houseBadge.position.set(8,2.85,-1.29);houseBadge.scaling.y=.72;houseBadge.material=gold;houseExterior.push(houseBadge);
 const floor=BABYLON.MeshBuilder.CreateGround("houseInteriorFloor",{width:8,height:7},scene);floor.position.set(8,-.02,-3);floor.material=path;houseInterior.push(floor);
 // Three open-sided interior walls leave the front readable from the doorway.
 for(const [x,z,w,d] of [[8,-6,8,.25],[4,-3,.25,6],[12,-3,.25,6]]){const wall=BABYLON.MeshBuilder.CreateBox("interiorWall",{width:w,height:3,depth:d},scene);wall.position.set(x,1.5,z);wall.material=cream;houseInterior.push(wall);}
 const rug=BABYLON.MeshBuilder.CreateGround("honeyRug",{width:3.8,height:2.5},scene);rug.position.set(8,.035,-3.5);rug.material=mat("rug deep blue","#174578");houseInterior.push(rug);
 const bedBase=BABYLON.MeshBuilder.CreateBox("bedBase",{width:2.1,height:.42,depth:2.5},scene);bedBase.position.set(6.2,.25,-4.5);bedBase.material=wood;houseInterior.push(bedBase);
 const mattress=BABYLON.MeshBuilder.CreateBox("bedMattress",{width:2.0,height:.28,depth:2.35},scene);mattress.position.set(6.2,.58,-4.5);mattress.material=cream;houseInterior.push(mattress);
 const pillow=BABYLON.MeshBuilder.CreateBox("bedPillow",{width:1.25,height:.18,depth:.55},scene);pillow.position.set(6.2,.79,-5.25);pillow.material=white;houseInterior.push(pillow);
 const shelf=BABYLON.MeshBuilder.CreateBox("wallShelf",{width:2.1,height:.16,depth:.42},scene);shelf.position.set(9.8,2.0,-5.72);shelf.material=wood;houseInterior.push(shelf);
 for(let k=0;k<3;k++){const book=BABYLON.MeshBuilder.CreateBox("shelfBook"+k,{width:.28,height:.58,depth:.3},scene);book.position.set(9.15+k*.55,2.35,-5.72);book.material=k===1?gold:navy;houseInterior.push(book);}
 const lamp=BABYLON.MeshBuilder.CreateCylinder("floorLamp",{height:1.55,diameter:.12},scene);lamp.position.set(10.8,.78,-1.8);lamp.material=gold;houseInterior.push(lamp);
 const shade=BABYLON.MeshBuilder.CreateCylinder("lampShade",{height:.42,diameterTop:.28,diameterBottom:.72,tessellation:12},scene);shade.position.set(10.8,1.62,-1.8);shade.material=gold;houseInterior.push(shade);
 const chair=BABYLON.MeshBuilder.CreateBox("readingChair",{width:.9,height:.85,depth:.9},scene);chair.position.set(9.2,.48,-1.8);chair.material=wood;houseInterior.push(chair);
 const table=BABYLON.MeshBuilder.CreateBox("honeyTable",{width:2.2,height:.25,depth:1.2},scene);table.position.set(8,.9,-3);table.material=wood;houseInterior.push(table);
 const leg=BABYLON.MeshBuilder.CreateCylinder("tableLeg",{height:1,diameter:.18},scene);leg.position.set(8,.4,-3);leg.material=wood;houseInterior.push(leg);
 // A few small room details make the interior feel furnished rather than like an empty test room.
 for(const [x,z] of [[4.18,-4.55],[11.82,-4.55]]){
  const panel=BABYLON.MeshBuilder.CreateBox("interiorWallPanel",{width:.9,height:1.15,depth:.08},scene);panel.position.set(x,1.85,z);panel.material=trimMat;houseInterior.push(panel);
  const artwork=BABYLON.MeshBuilder.CreateBox("interiorWallArt",{width:.68,height:.9,depth:.045},scene);artwork.position.set(x,1.85,z+.055);artwork.material=navy;houseInterior.push(artwork);
 }
 const sideCabinet=BABYLON.MeshBuilder.CreateBox("bedsideCabinet",{width:.72,height:.82,depth:.72},scene);sideCabinet.position.set(7.45,.42,-5.15);sideCabinet.material=wood;houseInterior.push(sideCabinet);
 const cabinetKnob=BABYLON.MeshBuilder.CreateSphere("cabinetKnob",{diameter:.12,segments:8},scene);cabinetKnob.position.set(7.45,.48,-4.77);cabinetKnob.material=gold;houseInterior.push(cabinetKnob);
 const plantPot=BABYLON.MeshBuilder.CreateCylinder("interiorPlantPot",{height:.42,diameter:.42,tessellation:12},scene);plantPot.position.set(11.1,.21,-5.15);plantPot.material=wood;houseInterior.push(plantPot);
 const plantLeaves=BABYLON.MeshBuilder.CreateSphere("interiorPlantLeaves",{diameter:.78,segments:8},scene);plantLeaves.position.set(11.1,.72,-5.15);plantLeaves.scaling.y=1.25;plantLeaves.material=leaf;houseInterior.push(plantLeaves);
 const ceilingLamp=BABYLON.MeshBuilder.CreateSphere("interiorCeilingLamp",{diameter:.42,segments:12},scene);ceilingLamp.position.set(8,2.75,-3);ceilingLamp.material=gold;houseInterior.push(ceilingLamp);
 const interiorGlow=new BABYLON.PointLight("interiorWarmLight",new BABYLON.Vector3(8,2.45,-3),scene);interiorGlow.diffuse=new BABYLON.Color3(1,.78,.48);interiorGlow.intensity=.8;interiorGlow.range=9;interiorGlow.setEnabled(false);

 houseInterior.forEach(m=>m.setEnabled(false));
 // Human player avatar + anatomically structured bee companion.
 // Keep all meshes grouped under roots so the existing movement, pet follow, wardrobe and RPG systems remain intact.
 avatar=new BABYLON.TransformNode("memberHumanAvatar3D",scene);
 const skinPalette=["#e8b58f","#c98762","#f0c9a5","#9c6248"];
 const hairPalette=["#30251f","#4b2d20","#202a3d","#9a6030"];
 const outfitPalette=["#174578","#7b3151","#23634e","#493b78"];
 const savedLook=(()=>{try{return JSON.parse(localStorage.getItem("fc3dHumanLook")||"{}");}catch(e){return {};}})();
 let look={skin:Math.max(0,Math.min(3,Number(savedLook.skin)||0)),hair:Math.max(0,Math.min(3,Number(savedLook.hair)||0)),outfit:Math.max(0,Math.min(3,Number(savedLook.outfit)||0))};
 const skinMat=mat("human avatar skin",skinPalette[look.skin]),hairMat=mat("human avatar hair",hairPalette[look.hair]),outfitMat=mat("human avatar outfit",outfitPalette[look.outfit]),shoeMat=mat("human avatar shoes","#202b3b"),eyeHumanMat=mat("human avatar eyes","#17243a"),lipMat=mat("human avatar smile","#9b514d");
 const humanPart=(name,shape,parent,pos,scale,material,rotation)=>{const m=shape();m.name=name;m.parent=parent;m.position.set(pos[0],pos[1],pos[2]);if(scale)m.scaling.set(scale[0],scale[1],scale[2]);if(rotation)m.rotation.set(rotation[0],rotation[1],rotation[2]);m.material=material;return m;};
 // Torso uses shaped chest, waist and pelvis volumes rather than a stack of round primitives.
 humanPart("humanPelvis",()=>BABYLON.MeshBuilder.CreateBox("humanPelvisMesh",{width:.72,height:.42,depth:.39},scene),avatar,[0,.91,0],[1,1,1],outfitMat);
 humanPart("humanWaist",()=>BABYLON.MeshBuilder.CreateCylinder("humanWaistMesh",{height:.46,diameterTop:.57,diameterBottom:.68,tessellation:20},scene),avatar,[0,1.25,0],[1,1,.72],outfitMat);
 humanPart("humanChest",()=>BABYLON.MeshBuilder.CreateCylinder("humanChestMesh",{height:.78,diameterTop:.78,diameterBottom:.58,tessellation:24},scene),avatar,[0,1.72,0],[1,1,.72],outfitMat);
 humanPart("humanShoulderLeft",()=>BABYLON.MeshBuilder.CreateSphere("humanShoulderMesh",{diameter:.32,segments:16},scene),avatar,[-.43,1.98,0],[1,.9,.85],outfitMat);
 humanPart("humanShoulderRight",()=>BABYLON.MeshBuilder.CreateSphere("humanShoulderMesh",{diameter:.32,segments:16},scene),avatar,[.43,1.98,0],[1,.9,.85],outfitMat);
 humanPart("humanNeck",()=>BABYLON.MeshBuilder.CreateCylinder("humanNeckMesh",{height:.27,diameterTop:.22,diameterBottom:.27,tessellation:16},scene),avatar,[0,2.18,0],[1,1,1],skinMat);
 const humanHead=humanPart("humanHead",()=>BABYLON.MeshBuilder.CreateSphere("humanHeadMesh",{diameter:1,segments:32},scene),avatar,[0,2.62,.035],[.69,.84,.65],skinMat);
 // Hair cap, back hair and swept fringe frame a recognizably human face.
 humanPart("humanHairBack",()=>BABYLON.MeshBuilder.CreateSphere("humanHairBackMesh",{diameter:1,segments:20},scene),avatar,[0,2.64,-.20],[.73,.91,.69],hairMat);
 humanPart("humanHairCap",()=>BABYLON.MeshBuilder.CreateSphere("humanHairCapMesh",{diameter:1,segments:24},scene),avatar,[0,2.99,-.045],[.72,.48,.68],hairMat);
 humanPart("humanFringe",()=>BABYLON.MeshBuilder.CreateSphere("humanFringeMesh",{diameter:.55,segments:16},scene),avatar,[.10,2.86,.40],[1.15,.34,.42],hairMat,[0,0,-.12]);
 for(const side of [-1,1]){
  humanPart("humanEar",()=>BABYLON.MeshBuilder.CreateSphere("humanEarMesh",{diameter:.19,segments:12},scene),avatar,[side*.34,2.59,.015],[.72,1,1],skinMat);
  humanPart("humanEye",()=>BABYLON.MeshBuilder.CreateSphere("humanEyeMesh",{diameter:.09,segments:16},scene),avatar,[side*.145,2.67,.585],[1,.88,.55],eyeHumanMat);
  humanPart("humanBrow",()=>BABYLON.MeshBuilder.CreateCylinder("humanBrowMesh",{height:.20,diameterTop:.035,diameterBottom:.055,tessellation:10},scene),avatar,[side*.15,2.80,.57],[1,1,1],[hairMat][0],[0,0,side*.18]);
  humanPart("humanUpperArm",()=>BABYLON.MeshBuilder.CreateCylinder("humanUpperArmMesh",{height:.55,diameterTop:.19,diameterBottom:.25,tessellation:16},scene),avatar,[side*.53,1.66,0],[1,1,1],[outfitMat][0],[0,0,side*-.13]);
  humanPart("humanForearm",()=>BABYLON.MeshBuilder.CreateCylinder("humanForearmMesh",{height:.48,diameterTop:.14,diameterBottom:.19,tessellation:16},scene),avatar,[side*.58,1.18,.025],[1,1,1],skinMat,[0,0,side*-.08]);
  humanPart("humanPalm",()=>BABYLON.MeshBuilder.CreateBox("humanPalmMesh",{width:.20,height:.25,depth:.12},scene),avatar,[side*.60,.86,.045],[1,1,1],skinMat);
  for(let f=0;f<4;f++)humanPart("humanFinger",()=>BABYLON.MeshBuilder.CreateCylinder("humanFingerMesh",{height:.13,diameterTop:.035,diameterBottom:.045,tessellation:8},scene),avatar,[side*(.525+f*.05),.68,.075],[1,1,1],skinMat,[0,0,side*.03]);
  humanPart("humanThigh",()=>BABYLON.MeshBuilder.CreateCylinder("humanThighMesh",{height:.58,diameterTop:.29,diameterBottom:.23,tessellation:18},scene),avatar,[side*.20,.61,0],[1,1,1],outfitMat);
  humanPart("humanKnee",()=>BABYLON.MeshBuilder.CreateSphere("humanKneeMesh",{diameter:.23,segments:14},scene),avatar,[side*.20,.30,.015],[.92,1,.9],outfitMat);
  humanPart("humanCalf",()=>BABYLON.MeshBuilder.CreateCylinder("humanCalfMesh",{height:.43,diameterTop:.18,diameterBottom:.14,tessellation:16},scene),avatar,[side*.20,.08,0],[1,1,1],outfitMat);
  humanPart("humanShoe",()=>BABYLON.MeshBuilder.CreateBox("humanShoeMesh",{width:.29,height:.16,depth:.48},scene),avatar,[side*.20,-.07,.10],[1,1,1],shoeMat);
 }
 humanPart("humanNose",()=>BABYLON.MeshBuilder.CreateSphere("humanNoseMesh",{diameter:.105,segments:12},scene),avatar,[0,2.53,.62],[.72,1.2,.72],skinMat);
 humanPart("humanSmile",()=>BABYLON.MeshBuilder.CreateTorus("humanSmileMesh",{diameter:.16,thickness:.018,tessellation:20},scene),avatar,[0,2.39,.59],[1,.42,1],lipMat,[Math.PI/2,0,0]);
 // Bee Kingdom character finish: layered collar, tailored seams, belt hardware and expressive eye details.
 const clothTrim=mat("avatar royal tailoring trim","#e7c16b",.42),clothLight=mat("avatar collar ivory","#f4e8c9"),irisMat=mat("avatar warm iris","#8a633b");
 humanPart("avatarLeftCollar",()=>BABYLON.MeshBuilder.CreateBox("avatarLeftCollarMesh",{width:.22,height:.27,depth:.10},scene),avatar,[-.16,2.02,.285],[1,1,1],clothLight,[0,0,-.48]);
 humanPart("avatarRightCollar",()=>BABYLON.MeshBuilder.CreateBox("avatarRightCollarMesh",{width:.22,height:.27,depth:.10},scene),avatar,[.16,2.02,.285],[1,1,1],clothLight,[0,0,.48]);
 humanPart("avatarRoyalPlacket",()=>BABYLON.MeshBuilder.CreateBox("avatarRoyalPlacketMesh",{width:.055,height:.55,depth:.035},scene),avatar,[0,1.72,.292],[1,1,1],clothTrim);
 for(let y=1.48;y<1.95;y+=.19)humanPart("avatarGoldButton",()=>BABYLON.MeshBuilder.CreateSphere("avatarGoldButtonMesh",{diameter:.065,segments:10},scene),avatar,[0,y,.32],[1,1,.45],clothTrim);
 humanPart("avatarBelt",()=>BABYLON.MeshBuilder.CreateBox("avatarBeltMesh",{width:.72,height:.095,depth:.405},scene),avatar,[0,1.02,.015],[1,1,1],shoeMat);
 humanPart("avatarBeltClasp",()=>BABYLON.MeshBuilder.CreateBox("avatarBeltClaspMesh",{width:.14,height:.13,depth:.045},scene),avatar,[0,1.02,.235],[1,1,1],clothTrim);
 for(const side of [-1,1]){
  humanPart("humanIris",()=>BABYLON.MeshBuilder.CreateSphere("humanIrisMesh",{diameter:.047,segments:12},scene),avatar,[side*.145,2.67,.632],[1,1,.45],irisMat);
  humanPart("humanEyeCatchlight",()=>BABYLON.MeshBuilder.CreateSphere("humanEyeCatchlightMesh",{diameter:.018,segments:8},scene),avatar,[side*.155,2.69,.65],[1,1,.4],clothLight);
  humanPart("avatarCuff",()=>BABYLON.MeshBuilder.CreateTorus("avatarCuffMesh",{diameter:.22,thickness:.035,tessellation:16},scene),avatar,[side*.58,1.0,.025],[1,1,.8],clothTrim,[Math.PI/2,0,0]);
 }
 // Original paired-wing relationship emblem: a wearable Bee Kingdom cosmetic, not a rope or ring.
 const relationshipRoot=new BABYLON.TransformNode("relationshipTwinWings",scene);relationshipRoot.parent=avatar;relationshipRoot.position.set(0,2.18,-.42);
 const emblemGold=mat("relationship emblem gold","#f4cf78",.3),emblemGlow=mat("relationship honey crystal","#ffdf8a",.22);
 for(const side of [-1,1]){
  const wing=humanPart("relationshipGoldenWing",()=>BABYLON.MeshBuilder.CreateSphere("relationshipGoldenWingMesh",{diameter:.42,segments:18},scene),relationshipRoot,[side*.20,.08,0],[.72,.13,1.18],emblemGold,[0,0,side*-.34]);
  wing.rotation.y=side*.18;
  humanPart("relationshipWingEtching",()=>BABYLON.MeshBuilder.CreateCylinder("relationshipWingEtchingMesh",{height:.27,diameter:.018,tessellation:8},scene),relationshipRoot,[side*.22,.10,.025],[1,1,1],clothLight,[Math.PI/2,0,side*.34]);
 }
 const relationshipCrystal=humanPart("relationshipHoneyCrystal",()=>BABYLON.MeshBuilder.CreatePolyhedron("relationshipHoneyCrystalMesh",{type:1,size:.16},scene),relationshipRoot,[0,.10,.12],[1,1,1],emblemGlow,[0,0,Math.PI/4]);
 relationshipCrystal.material.emissiveColor=new BABYLON.Color3(.45,.27,.06);

 avatar.position.set(0,.15,5.5);avatar.scaling.setAll(.92);
 // Load the inspected, locally packaged rigged humanoid. Keep the procedural model as a safe fallback.
 const proceduralAvatarMeshes=avatar.getChildMeshes(false);
 let humanoidAnimationGroups=[],humanoidMotion="idle",humanoidAssetLoaded=false,humanoidModelRoot=null,humanoidGender="male";
 const setHumanoidMotion=(motion)=>{
  if(!humanoidAssetLoaded||humanoidMotion===motion)return;
  const target=humanoidAnimationGroups.find(g=>g.name.toLowerCase().includes(motion))||humanoidAnimationGroups[0];
  if(!target)return;
  humanoidAnimationGroups.forEach(g=>{if(g!==target)g.stop();});
  if(!target.isPlaying)target.start(true);
  humanoidMotion=motion;
 };
 const loadHumanoidAsset=async()=>{
  if(!BABYLON.SceneLoader||!BABYLON.SceneLoader.IsPluginForExtensionAvailable(".glb")){assetHealth.humanoid="failed: GLB loader unavailable";reportAssetHealth();return;}
  const gender=(localStorage.getItem("fc3dAvatarGender")||"male").toLowerCase()==="female"?"female":"male";
  humanoidGender=gender;
  const file=gender==="female"?"human_female_candidate.glb":"human_male_candidate.glb";
  try{
   const imported=await BABYLON.SceneLoader.ImportMeshAsync(null,"./models/",file,scene);
   const modelRoot=new BABYLON.TransformNode("riggedHumanoidAssetRoot",scene);
   const roots=[...(imported.transformNodes||[]),...(imported.meshes||[])].filter(n=>!n.parent&&n!==scene);
   roots.forEach(n=>{n.parent=modelRoot;});
   modelRoot.computeWorldMatrix(true);
   const bounds=modelRoot.getHierarchyBoundingVectors(true);
   const height=Math.max(.001,bounds.max.y-bounds.min.y);
   const factor=3.45/height;
   modelRoot.scaling.setAll(factor);
   modelRoot.position.y=-bounds.min.y*factor;
   modelRoot.parent=avatar;humanoidModelRoot=modelRoot;
   proceduralAvatarMeshes.forEach(m=>m.setEnabled(false));
   relationshipRoot.setEnabled(true);
   humanoidAnimationGroups=imported.animationGroups||[];
   humanoidAnimationGroups.forEach(g=>{g.stop();g.speedRatio=1;});
   humanoidAssetLoaded=true;
   humanoidMotion="";
   setHumanoidMotion("idle");
   assetHealth.humanoid="loaded";reportAssetHealth();
  }catch(error){
   console.error("Humanoid GLB load failed; procedural fallback retained",error);
   assetHealth.humanoid="failed: "+(error&&error.message?error.message:String(error));reportAssetHealth();
  }
 };
 loadHumanoidAsset();
 // Bee pet: distinct head, thorax, striped abdomen, six articulated legs, antennae, stinger and paired veined wings.
 const petRoot=new BABYLON.TransformNode("personalBeePet",scene);
 let riggedBeeLoaded=false,riggedBeeAnimations=[],riggedBeeMotion="",riggedBeeRenderableMeshes=[],riggedBeeRoot=null,riggedBeeBaseScale=1;
 (async()=>{
  try{
   const importedBee=await BABYLON.SceneLoader.ImportMeshAsync(null,"./models/","honey_bee_rigged_candidate.glb",scene);
   const beeRoot=new BABYLON.TransformNode("riggedBeeRoot",scene);riggedBeeRoot=beeRoot;
   const importedMeshes=new Set(importedBee.meshes);
   // GLB hierarchies commonly place renderable meshes below a root TransformNode.
   // Attach every unparented transform/mesh root, not only unparented meshes.
   const beeNodes=[...(importedBee.transformNodes||[]),...(importedBee.meshes||[])];
   beeNodes.filter(n=>!n.parent&&n!==scene).forEach(n=>{n.parent=beeRoot;});
   // Normalize the imported GLB while its root is still at the scene origin.
   // Measuring after parenting to the moving petRoot included the pet's world offset
   // in the bounds and could push the bee far below the camera.
   beeRoot.computeWorldMatrix(true);
   const bounds=beeRoot.getHierarchyBoundingVectors(true);
   const height=Math.max(.01,bounds.max.y-bounds.min.y);
   const beeScale=.55/height;riggedBeeBaseScale=beeScale;
   beeRoot.scaling.setAll(beeScale);
   beeRoot.position.y=-bounds.min.y*beeScale;
   beeRoot.parent=petRoot;
   beeRoot.computeWorldMatrix(true);
   const renderables=importedBee.meshes.filter(m=>m.getTotalVertices&&m.getTotalVertices()>0);
   if(!renderables.length)throw new Error("Rigged bee has no renderable mesh");
   riggedBeeRenderableMeshes=renderables;renderables.forEach(m=>{m.setEnabled(true);m.isVisible=true;m.visibility=1;});
   riggedBeeAnimations=importedBee.animationGroups||[];
   const idle=riggedBeeAnimations.find(a=>/idle/i.test(a.name));
   if(idle){idle.start(true);riggedBeeMotion="idle";}
   // Hide only the procedural fallback. Imported GLB mesh names are authored by the model
   // and must never be filtered by a guessed naming prefix.
   petRoot.getChildMeshes().forEach(m=>{if(!importedMeshes.has(m))m.setEnabled(false);});
   riggedBeeLoaded=true;
   assetHealth.bee="loaded";reportAssetHealth();
  }catch(error){assetHealth.bee="failed: "+(error&&error.message?error.message:String(error));console.warn("Rigged bee candidate unavailable; procedural pet remains active",error);reportAssetHealth();}
 })();
 const petLegs=[];
 const petBodyMat=mat("pet honey gold","#f2bd45"),petStripeMat=mat("pet charcoal stripes","#292d36"),petWingMat=mat("pet translucent wings","#dff6ff",.18),petEyeMat=mat("pet eyes","#18253a");
 const petHead=humanPart("petBeeHead",()=>BABYLON.MeshBuilder.CreateSphere("petBeeHeadMesh",{diameter:.38,segments:20},scene),petRoot,[0,.12,.48],[1,.94,.92],petBodyMat);
 humanPart("petBeeThorax",()=>BABYLON.MeshBuilder.CreateSphere("petBeeThoraxMesh",{diameter:.43,segments:20},scene),petRoot,[0,0,.12],[1,.92,1],petBodyMat);
 humanPart("petBeeAbdomen",()=>BABYLON.MeshBuilder.CreateSphere("petBeeAbdomenMesh",{diameter:.57,segments:24},scene),petRoot,[0,-.015,-.34],[.92,.82,1.28],petBodyMat);
 for(const z of [-.22,-.48,-.70])humanPart("petBeeAbdomenStripe",()=>BABYLON.MeshBuilder.CreateTorus("petBeeStripeMesh",{diameter:.49,thickness:.055,tessellation:20},scene),petRoot,[0,0,z],[.94,.82,1.08],petStripeMat,[Math.PI/2,0,0]);
 humanPart("petBeeStinger",()=>BABYLON.MeshBuilder.CreateCylinder("petBeeStingerMesh",{height:.22,diameterTop:0,diameterBottom:.10,tessellation:12},scene),petRoot,[0,-.02,-.79],[1,1,1],[petStripeMat][0],[Math.PI/2,0,0]);
 for(const side of [-1,1]){
  const eye=humanPart("petBeeEye",()=>BABYLON.MeshBuilder.CreateSphere("petBeeEyeMesh",{diameter:.10,segments:12},scene),petRoot,[side*.14,.20,.77],[1,1,.75],petEyeMat);
  humanPart("petBeeEyeGlint",()=>BABYLON.MeshBuilder.CreateSphere("petBeeEyeGlintMesh",{diameter:.035,segments:8},scene),petRoot,[side*.16,.23,.81],[1,1,.7],petWingMat);
  humanPart("petBeeAntenna",()=>BABYLON.MeshBuilder.CreateCylinder("petBeeAntennaMesh",{height:.22,diameterTop:.018,diameterBottom:.028,tessellation:10},scene),petRoot,[side*.10,.40,.54],[1,1,1],petStripeMat,[0,0,side*.22]);
  humanPart("petBeeAntennaTip",()=>BABYLON.MeshBuilder.CreateSphere("petBeeAntennaTipMesh",{diameter:.055,segments:8},scene),petRoot,[side*.15,.51,.54],[1,1,1],petBodyMat);
  // Three legs on each side; tapered segments give the bee a recognizable insect silhouette.
  for(let leg=0;leg<3;leg++){
   const z=.28-leg*.34,hipX=side*.22, kneeX=side*(.34+leg*.035),footX=side*(.43+leg*.04);
   const upper=humanPart("petBeeLegUpper",()=>BABYLON.MeshBuilder.CreateCylinder("petBeeLegUpperMesh",{height:.27,diameterTop:.035,diameterBottom:.05,tessellation:8},scene),petRoot,[side*.28,-.19,z],[1,1,1],petStripeMat,[0,0,side*.72]);
   const lower=humanPart("petBeeLegLower",()=>BABYLON.MeshBuilder.CreateCylinder("petBeeLegLowerMesh",{height:.23,diameterTop:.025,diameterBottom:.04,tessellation:8},scene),petRoot,[side*.39,-.37,z-.04],[1,1,1],petStripeMat,[0,0,-side*.28]);
   petLegs.push({upper,lower,side,phase:leg*Math.PI/1.5});
  }
  const w=humanPart("petBeeWing",()=>BABYLON.MeshBuilder.CreateSphere("petBeeWingMesh",{diameter:.55,segments:16},scene),petRoot,[side*.30,.32,-.04],[.72,.09,1.28],petWingMat,[side*.12,0,side*.24]);wings.push(w);
  const vein=humanPart("petBeeWingVein",()=>BABYLON.MeshBuilder.CreateCylinder("petBeeWingVeinMesh",{height:.48,diameter:.012,tessellation:8},scene),petRoot,[side*.34,.39,-.03],[1,1,1],petWingMat,[Math.PI/2,0,side*.18]);
 }
 petRoot.position.set(1.15,1.8,6.15);
 const petTypes=[
  {id:"royal",name:"Royal Bee",buff:"Bonus EXP +10%",skill:"Royal Radiance",skillDesc:"Aura kerajaan · bonus EXP sementara",color:"#f2bd45"},
  {id:"swift",name:"Speed Bee",buff:"Kecepatan +8%",skill:"Sonic Flutter",skillDesc:"Sayap cepat · dorongan gerak sementara",color:"#64c9ef"},
  {id:"guardian",name:"Guardian Bee",buff:"Perlindungan +8%",skill:"Honey Shield",skillDesc:"Perisai madu · efek perlindungan visual",color:"#9b9fe9"},
  {id:"lucky",name:"Lucky Bee",buff:"Peluang hadiah +5%",skill:"Golden Fortune",skillDesc:"Kilau keberuntungan · bonus hadiah konsep",color:"#79cf91"},
  {id:"melody",name:"Music Bee",buff:"Bonus aktivitas musik +10%",skill:"Melody Pulse",skillDesc:"Gelombang nada · efek musik sementara",color:"#e99ac4"},
  {id:"explorer",name:"Explorer Bee",buff:"Bonus eksplorasi +10%",skill:"Trail Seeker",skillDesc:"Jejak penjelajah · sorot eksplorasi",color:"#d6b77b"}
 ];
 const petProgress={xp:0,level:1};
 let petIndex=0,petStyle=0,petWingStyle=0,skillReadyAt=0,skillUntil=0,lastPetSave=0;
 const petPanel=document.createElement("div");petPanel.id="petPanel";petPanel.innerHTML='<b>🐝 BEE COMPANION</b><strong id="petName">Royal Bee · Lv.1</strong><small id="petStage">LARVA BEE</small><div class="petXpTrack"><i id="petXpFill"></i></div><small id="petXpText">0 / 100 XP</small><small id="petBuff">Bonus EXP +10%</small><small id="petSkillText">Skill terkunci · buka di Lv.3</small><div><button id="petSkillBtn" type="button" disabled>SKILL 🔒</button><button id="petTypeBtn" type="button">JENIS</button></div><div><button id="petLookBtn" type="button">WARNA</button><button id="petWingBtn" type="button">SAYAP</button></div><small id="petSaved">Jelajahi dunia untuk mendapat XP</small>';
 document.getElementById("hud").appendChild(petPanel);
 const petAuraMat=mat("pet evolution aura","#ffe28a",.72);
 const petAura=BABYLON.MeshBuilder.CreateSphere("petEvolutionAura",{diameter:1.55,segments:12},scene);petAura.parent=petRoot;petAura.position.y=.05;petAura.scaling.set(1,1.15,1);petAura.material=petAuraMat;petAura.isVisible=false;
 const crownMat=mat("royal bee crown","#ffdc76",.22);
 const petCrown=BABYLON.MeshBuilder.CreateTorus("royalBeeCrown",{diameter:.56,thickness:.09,tessellation:16},scene);petCrown.parent=petRoot;petCrown.position.set(0,.48,.08);petCrown.rotation.x=Math.PI/2;petCrown.material=crownMat;petCrown.setEnabled(false);
 const crownPoints=[];for(let i=0;i<3;i++){const jewel=BABYLON.MeshBuilder.CreateSphere("royalBeeCrownJewel"+i,{diameter:.13,segments:8},scene);jewel.parent=petRoot;jewel.position.set((i-1)*.18,.62,.08);jewel.material=crownMat;jewel.setEnabled(false);crownPoints.push(jewel);}
 const xpForLevel=level=>Math.floor(75*level+25*Math.pow(level-1,1.35));
 const levelFromXp=xp=>{let level=1,remaining=xp;while(level<50&&remaining>=xpForLevel(level)){remaining-=xpForLevel(level);level++;}return {level,into:remaining,need:xpForLevel(level)};};
 const stageForLevel=level=>level>=15?2:level>=5?1:0;
 const stageNames=["LARVA BEE","YOUNG BEE","ROYAL BEE"];
 const skillUnlock=level=>level>=15?3:level>=8?2:level>=3?1:0;
 const savePet=()=>{try{localStorage.setItem("fc3dBeePet",JSON.stringify({petIndex,petStyle,petWingStyle,xp:petProgress.xp}));}catch(e){}};
 const refreshPet=()=>{
  const p=petTypes[petIndex],state=levelFromXp(petProgress.xp),stage=stageForLevel(state.level),unlocked=skillUnlock(state.level);
  petProgress.level=state.level;
  document.getElementById("petName").textContent=p.name+" · Lv."+state.level;
  document.getElementById("petStage").textContent=stageNames[stage]+(stage===2?" ✦ EVOLVED":"");
  document.getElementById("petXpText").textContent=state.into+" / "+state.need+" XP";
  document.getElementById("petXpFill").style.width=(100*state.into/state.need)+"%";
  document.getElementById("petBuff").textContent="Pasif: "+p.buff;
  document.getElementById("petSkillText").textContent=unlocked===0?"Skill terbuka di Lv.3":unlocked===1?p.skill+" · Lv.3":unlocked===2?p.skill+"+ · Lv.8":p.skill+" EX · Lv.15";
  const skillBtn=document.getElementById("petSkillBtn");skillBtn.disabled=unlocked===0||Date.now()<skillReadyAt;skillBtn.textContent=unlocked===0?"SKILL 🔒":Date.now()<skillReadyAt?"PULIH "+Math.ceil((skillReadyAt-Date.now())/1000)+"s":"AKTIFKAN SKILL";
  petBodyMat.diffuseColor=BABYLON.Color3.FromHexString(p.color);petBodyMat.emissiveColor=BABYLON.Color3.FromHexString(p.color).scale(stage===2?.2:.08);
  petWingMat.alpha=.78;petRoot.scaling.setAll((1+petStyle*.08)*(stage===0?.84:stage===1?1.03:1.22));if(riggedBeeRoot){const parentScale=petRoot.scaling.x||1;riggedBeeRoot.scaling.setAll(riggedBeeBaseScale/parentScale);}
  wings.forEach(w=>{w.scaling.x=(petWingStyle===0?.8:1.2)*(stage===2?1.18:1);w.scaling.z=(petWingStyle===0?1.35:.85)*(stage===2?1.16:1);});
  petCrown.setEnabled(stage===2);crownPoints.forEach(m=>m.setEnabled(stage===2));
  petAura.isVisible=stage===2||Date.now()<skillUntil;
  try{savePet();}catch(e){}
 };
 try{const p=JSON.parse(localStorage.getItem("fc3dBeePet")||"{}");petIndex=Math.max(0,Math.min(petTypes.length-1,Number(p.petIndex)||0));petStyle=Math.max(0,Math.min(2,Number(p.petStyle)||0));petWingStyle=Math.max(0,Math.min(1,Number(p.petWingStyle)||0));petProgress.xp=Math.max(0,Math.floor(Number(p.xp)||0));}catch(e){}
 document.getElementById("petTypeBtn").addEventListener("click",()=>{petIndex=(petIndex+1)%petTypes.length;refreshPet();});
 document.getElementById("petLookBtn").addEventListener("click",()=>{petStyle=(petStyle+1)%3;refreshPet();});
 document.getElementById("petWingBtn").addEventListener("click",()=>{petWingStyle=(petWingStyle+1)%2;refreshPet();});
 document.getElementById("petSkillBtn").addEventListener("click",()=>{const state=levelFromXp(petProgress.xp);if(state.level<3||Date.now()<skillReadyAt)return;skillUntil=Date.now()+6500;skillReadyAt=Date.now()+30000;petAura.isVisible=true;document.getElementById("petSaved").textContent=petTypes[petIndex].skill+" diaktifkan!";refreshPet();});
 refreshPet();
 document.getElementById("petSaved").textContent="Jelajahi dunia 3D untuk menaikkan level pet";
 // Lightweight avatar wardrobe controls, saved locally without touching member/auth data.
 const wardrobe=document.createElement("div");wardrobe.id="avatarPanel";wardrobe.innerHTML='<b>✦ AVATAR MANUSIA</b><button id="genderBtn" type="button">GENDER</button><button id="skinBtn" type="button">KULIT</button><button id="hairBtn" type="button">RAMBUT</button><button id="outfitBtn" type="button">PAKAIAN</button>';
 document.getElementById("hud").appendChild(wardrobe);
 // Keep exploration unobstructed: avatar and pet editors start collapsed and can be reopened on demand.
 const panelToggle=document.getElementById("togglePanels");
 document.body.classList.add("panels-collapsed");
 panelToggle.addEventListener("click",()=>{const collapsed=document.body.classList.toggle("panels-collapsed");panelToggle.textContent=collapsed?"EDIT AVATAR & PET":"TUTUP PANEL";panelToggle.setAttribute("aria-expanded",String(!collapsed));});
 document.getElementById("genderBtn").addEventListener("click",()=>{const next=(localStorage.getItem("fc3dAvatarGender")||"male")==="male"?"female":"male";localStorage.setItem("fc3dAvatarGender",next);location.reload();});
 const saveLook=()=>{
  const skinColor=BABYLON.Color3.FromHexString(skinPalette[look.skin]),hairColor=BABYLON.Color3.FromHexString(hairPalette[look.hair]),outfitColor=BABYLON.Color3.FromHexString(outfitPalette[look.outfit]);
  skinMat.diffuseColor=skinColor;hairMat.diffuseColor=hairColor;outfitMat.diffuseColor=outfitColor;
  // Apply wardrobe choices to the imported rigged GLB too; the procedural fallback is hidden after a successful import.
  if(humanoidModelRoot)humanoidModelRoot.getChildMeshes(false).forEach(mesh=>{
   const label=(mesh.name+" "+(mesh.material?.name||"")).toLowerCase();
   const color=/skin|face|body|hand|arm|leg|foot|neck/i.test(label)?skinColor:/hair|brow|beard/i.test(label)?hairColor:/cloth|shirt|jacket|pants|trouser|dress|outfit|shoe/i.test(label)?outfitColor:null;
   if(!color||!mesh.material)return;
   const material=mesh.material.clone(mesh.material.name+"_"+mesh.name+"_wardrobe");
   if(material.diffuseColor)material.diffuseColor=color.clone();
   if(material.albedoColor)material.albedoColor=color.clone();
   mesh.material=material;
  });
  document.getElementById("skinBtn").textContent="KULIT "+(look.skin+1)+"/"+skinPalette.length;
  document.getElementById("hairBtn").textContent="RAMBUT "+(look.hair+1)+"/"+hairPalette.length;
  document.getElementById("outfitBtn").textContent="PAKAIAN "+(look.outfit+1)+"/"+outfitPalette.length;
  try{localStorage.setItem("fc3dHumanLook",JSON.stringify(look));}catch(e){}
 };
 document.getElementById("skinBtn").addEventListener("click",()=>{look.skin=(look.skin+1)%skinPalette.length;saveLook();});
 document.getElementById("hairBtn").addEventListener("click",()=>{look.hair=(look.hair+1)%hairPalette.length;saveLook();});
 document.getElementById("outfitBtn").addEventListener("click",()=>{look.outfit=(look.outfit+1)%outfitPalette.length;saveLook();});
 saveLook();
 // Premium environment detail pass: layered stonework, royal banners, garden beds and tiled paths.
 const detailGold=mat("ornamental polished gold","#f1ca70",.34),stoneLight=mat("limestone highlights","#ead8ad"),stoneDark=mat("limestone seams","#8e744e"),bannerBlue=mat("royal banner blue","#173d78"),bannerRed=mat("royal banner burgundy","#8e3546"),flowerPink=mat("flower petals rose","#e88da7"),flowerIvory=mat("flower petals ivory","#fff0c2"),flowerCenter=mat("flower centers","#f7c94d"),hedge=mat("clipped emerald hedge","#286b42");
 // Palace layered cornices, corner pilasters and battlements make its silhouette less primitive.
 for(const y of [.12,.34,2.72,2.92]){
  const band=BABYLON.MeshBuilder.CreateBox("palaceMasonryBand",{width:5.72,height:.105,depth:3.92},scene);
  band.position.set(0,y,-12);band.material=y>2?detailGold:stoneLight;
 }
 for(const x of [-2.52,2.52]){
  const pilaster=BABYLON.MeshBuilder.CreateBox("palacePilaster",{width:.22,height:2.45,depth:.22},scene);
  pilaster.position.set(x,1.42,-10.12);pilaster.material=detailGold;
  for(const y of [.38,2.48]){const cap=BABYLON.MeshBuilder.CreateBox("pilasterCapital",{width:.42,height:.16,depth:.34},scene);cap.position.set(x,y,-10.12);cap.material=stoneLight;}
 }
 for(let i=0;i<7;i++){
  const crenel=BABYLON.MeshBuilder.CreateBox("palaceParapet",{width:.38,height:.34,depth:.3},scene);
  crenel.position.set(-2.25+i*.75,3.12,-10.08);crenel.material=stoneLight;
 }
 // Tall royal standards on the palace front.
 for(const [x,bannerMaterial] of [[-3.35,bannerBlue],[3.35,bannerRed]]){
  const pole=BABYLON.MeshBuilder.CreateCylinder("royalStandardPole",{height:3.5,diameter:.09},scene);pole.position.set(x,3.45,-10.15);pole.material=detailGold;
  const cloth=BABYLON.MeshBuilder.CreatePlane("royalStandard",{width:.95,height:1.45},scene);cloth.position.set(x+.42,4.15,-10.15);cloth.material=bannerMaterial;
  const emblem=BABYLON.MeshBuilder.CreateDisc("standardEmblem",{radius:.22,tessellation:12},scene);emblem.position.set(x+.42,4.15,-10.12);emblem.material=detailGold;
 }
 // Stone pavers break up the broad blank avenue with visible scale and rhythm.
 for(let row=0;row<12;row++)for(let col=-1;col<=1;col++){
  const tile=BABYLON.MeshBuilder.CreateBox("avenuePaver",{width:1.48,height:.045,depth:1.12},scene);
  tile.position.set(col*1.55,-.065, -7+row*1.55);tile.material=(row+col)%3===0?stoneLight:path;
 }
 // Formal clipped hedges and flower beds flank the central plaza.
 for(const [x,z,scale] of [[-6,-1,1],[6,-1,1],[-13,5,.8],[13,5,.8],[-5,8,.72],[5,8,.72]]){
  const bush=BABYLON.MeshBuilder.CreateSphere("royalHedge",{diameter:2.1,segments:10},scene);bush.position.set(x,.68,z);bush.scaling.y=.72;bush.material=hedge;
  for(let n=0;n<5;n++){
   const stem=BABYLON.MeshBuilder.CreateCylinder("flowerStem",{height:.42,diameter:.045},scene);stem.position.set(x-.55+n*.27,1.05,z+.35);stem.material=leaf;
   const petal=BABYLON.MeshBuilder.CreateSphere("gardenFlower",{diameter:.28,segments:8},scene);petal.position.set(x-.55+n*.27,1.3,z+.35);petal.material=n%2?flowerPink:flowerIvory;
   const center=BABYLON.MeshBuilder.CreateSphere("flowerHeart",{diameter:.12,segments:8},scene);center.position.set(x-.55+n*.27,1.31,z+.35);center.material=flowerCenter;
  }
 }
 // Low stone balustrades and gold finials define the approach to the palace.
 for(const side of [-1,1])for(let i=0;i<8;i++){
  const x=side*(3.5+i*.12),z=-8+i*1.45;
  const post=BABYLON.MeshBuilder.CreateBox("avenueBaluster",{width:.18,height:.72,depth:.18},scene);post.position.set(x,.34,z);post.material=stoneLight;
  const finial=BABYLON.MeshBuilder.CreateSphere("balusterFinial",{diameter:.22,segments:8},scene);finial.position.set(x,.78,z);finial.material=detailGold;
 }
 // Distinct warm interior lighting and richer surface response.
 const palaceGlow=new BABYLON.PointLight("palaceWelcomeGlow",new BABYLON.Vector3(0,2.1,-9.65),scene);palaceGlow.diffuse=new BABYLON.Color3(1,.72,.32);palaceGlow.intensity=.55;palaceGlow.range=9;
 scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogColor=new BABYLON.Color3(.42,.69,.78);scene.fogDensity=.0025;
 scene.imageProcessingConfiguration.toneMappingEnabled=true;
 scene.imageProcessingConfiguration.toneMappingType=BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
 scene.imageProcessingConfiguration.exposure=1.12;
 scene.imageProcessingConfiguration.contrast=1.18;
 // Clouds and glowing beacon add environmental depth.
 for(let i=0;i<6;i++){const cloud=BABYLON.MeshBuilder.CreateSphere("cloud"+i,{diameter:1.7,segments:8},scene);cloud.position.set(-18+i*7,15+(i%2)*1.5,-24-(i%3)*2);cloud.scaling.set(1.35,.35,.65);cloud.material=white;}
 const beacon=BABYLON.MeshBuilder.CreateSphere("kingdomBeacon",{diameter:.6},scene);beacon.position.set(0,5.05,-12);beacon.material=gold;
 const shadows=new BABYLON.ShadowGenerator(1024,sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;[palace,house,houseRoof,door,avatar.getChildMeshes()[0],...scene.meshes.filter(m=>m.name.startsWith("treeTrunk"))].forEach(m=>shadows.addShadowCaster(m));
 ground.receiveShadows=true;platform.receiveShadows=true;road.receiveShadows=true;cross.receiveShadows=true;
 // Living-world pass: floating nectar motes and a breathing royal beacon add motion without external assets.
 const nectarMotes=[];
 const moteMat=mat("nectar mote glow","#ffe6a0",.18);moteMat.emissiveColor=new BABYLON.Color3(.8,.52,.16);
 for(let i=0;i<22;i++){
  const mote=BABYLON.MeshBuilder.CreateSphere("nectarMote"+i,{diameter:.055+(i%3)*.018,segments:8},scene);
  mote.position.set(-10+(i%6)*4,.55+(i%5)*.42,-7+Math.floor(i/6)*4);
  mote.material=moteMat;nectarMotes.push({mesh:mote,phase:i*.73,baseY:mote.position.y,baseX:mote.position.x});
 }
 const beaconBase=beacon.scaling.clone();
 const animatedStandards=scene.meshes.filter(m=>m.name==="royalStandard");
 scene.onBeforeRenderObservable.add(()=>{const dt=Math.min(engine.getDeltaTime()/1000,.05);const before=avatar.position.clone();if((Math.abs(move.x)+Math.abs(move.y)>.02)){const forward=new BABYLON.Vector3(Math.sin(camera.alpha),0,Math.cos(camera.alpha));const right=new BABYLON.Vector3(forward.z,0,-forward.x);const dir=forward.scale(-move.y).add(right.scale(move.x));if(dir.lengthSquared()>.001){
 dir.normalize();const step=dir.scale(dt*(interior?3.25:4.2));
 const obstacles=scene.meshes.filter(m=>interior?/^(bedBase|bedsideCabinet|readingChair|honeyTable|tableLeg|floorLamp|interiorPlantPot)/i.test(m.name):/^(honeyCastle|castleGate|castleFrontColumn|castleStep|treeTrunk|treeCrown|memberHouse|houseDoor|housePorch|royalPond|royalHedge|palacePilaster)/i.test(m.name));\n const blocked=(x,z)=>{if(interior&&(x<4.55||x>11.45||z< -5.55||z> .18))return true;return obstacles.some(m=>{m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;return x>b.minimumWorld.x-.48&&x<b.maximumWorld.x+.48&&z>b.minimumWorld.z-.48&&z<b.maximumWorld.z+.48;});};
 const nx=avatar.position.x+step.x,nz=avatar.position.z+step.z;
 if(!blocked(nx,avatar.position.z))avatar.position.x=nx;
 if(!blocked(avatar.position.x,nz))avatar.position.z=nz;
 avatar.rotation.y=Math.atan2(dir.x,dir.z);
}}setHumanoidMotion((Math.abs(move.x)+Math.abs(move.y)>.02)?"walk":"idle");const distance=BABYLON.Vector3.Distance(before,avatar.position);if(distance>.001){petProgress.xp+=distance*2.2;const now=Date.now();if(now-lastPetSave>2500){lastPetSave=now;refreshPet();}}const t=performance.now()*.001;beacon.scaling.setAll(1+Math.sin(t*2.1)*.12);nectarMotes.forEach((m,i)=>{m.mesh.position.x=m.baseX+Math.sin(t*.65+m.phase)*.34;m.mesh.position.y=m.baseY+Math.sin(t*1.35+m.phase)*.22;m.mesh.position.z+=Math.sin(t*.45+m.phase)*.0008;});animatedStandards.forEach((flag,i)=>{flag.rotation.z=Math.sin(t*1.4+i)*.035;});wings.forEach((wing,i)=>{wing.rotation.z=Math.sin(t*22+i*Math.PI)*.58;wing.rotation.x=Math.sin(t*22+i*Math.PI)*.12;});
 petLegs.forEach((leg,i)=>{const swing=Math.sin(t*8+leg.phase+(leg.side<0?Math.PI:0))*.12;leg.upper.rotation.z=leg.side*(.72+swing);leg.lower.rotation.z=leg.side*(-.28-swing*.7);});
 petHead.rotation.x=Math.sin(t*2.1)*.035;petHead.rotation.y=Math.sin(t*1.4)*.06;
 const petMoving=Math.abs(move.x)+Math.abs(move.y)>.02;const desiredBeeMotion=petMoving?"fly":"idle";if(riggedBeeLoaded&&desiredBeeMotion!==riggedBeeMotion){const nextBee=riggedBeeAnimations.find(a=>a.name.toLowerCase().includes(desiredBeeMotion));if(nextBee){riggedBeeAnimations.forEach(a=>{if(a!==nextBee)a.stop();});nextBee.start(true);riggedBeeMotion=desiredBeeMotion;}}const petOffset=new BABYLON.Vector3(.72+Math.sin(t*1.2)*.12,1.58+Math.sin(t*3)*.08,.12);const petTarget=avatar.position.add(petOffset);petRoot.position=BABYLON.Vector3.Lerp(petRoot.position,petTarget,Math.min(1,dt*5));petRoot.position.y+=Math.sin(t*5.2)*.035;petRoot.rotation.y=avatar.rotation.y+Math.sin(t*1.1)*.18;if(Math.abs(move.x)+Math.abs(move.y)>.02){avatar.position.y=.035+Math.abs(Math.sin(t*8))*.045;}else{avatar.position.y=Math.sin(t*1.4)*.012;}if(Date.now()<skillUntil){petAura.isVisible=true;petAura.scaling.setAll(1.35+Math.sin(t*7)*.12);}else if(stageForLevel(petProgress.level||1)<2){petAura.isVisible=false;}const skillButton=document.getElementById("petSkillBtn");if(Date.now()<skillReadyAt){skillButton.disabled=true;if(Math.floor(Date.now()/1000)!==Math.floor((Date.now()-dt*1000)/1000))skillButton.textContent="PULIH "+Math.ceil((skillReadyAt-Date.now())/1000)+"s";}else if(skillButton.disabled&&petProgress.level>=3){skillButton.disabled=false;skillButton.textContent="AKTIFKAN SKILL";}});
 document.getElementById("enterHouse").addEventListener("click",()=>{interior=!interior;houseExterior.forEach(m=>m.setEnabled(!interior));houseInterior.forEach(m=>m.setEnabled(interior));interiorGlow.setEnabled(interior);if(interior){avatar.position.set(8,0,-.15);camera.setTarget(new BABYLON.Vector3(8,1.35,-3));camera.radius=12.5;document.getElementById("enterHouse").textContent="KELUAR RUMAH";statusEl.textContent="Di dalam Rumah Anggota";}else{avatar.position.set(0,0,5.5);camera.alpha=Math.PI/2;applyResponsiveCamera();document.getElementById("enterHouse").textContent="MASUK RUMAH";statusEl.textContent="Unity Empire · Bee Kingdom";}});
 document.getElementById("resetCamera").addEventListener("click",()=>{camera.alpha=Math.PI/2;camera.beta=1.18;applyResponsiveCamera();});
 const joy=document.getElementById("joystick"),stick=document.getElementById("stick");let pointer=null;
 joy.addEventListener("pointerdown",e=>{pointer=e.pointerId;joy.setPointerCapture(pointer);updateJoy(e);});
 joy.addEventListener("pointermove",e=>{if(pointer===e.pointerId)updateJoy(e);});
 const release=e=>{if(pointer===e.pointerId){pointer=null;move={x:0,y:0};stick.style.transform="translate(0,0)";}};joy.addEventListener("pointerup",release);joy.addEventListener("pointercancel",release);
 function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,42/len),x=dx*scale,y=dy*scale;stick.style.transform="translate("+x+"px,"+y+"px)";move={x:x/42,y:y/42};}
 // Release integration checkpoint: castle GLB is vendored locally; no runtime network dependency.
 // Replace the blockout palace with a real stylized GLB landmark. Keep the old meshes as a safe fallback if loading fails.
 let palaceAssetLoaded=false,palaceAssetRoot=null;
 (async()=>{
  try{
   const importedPalace=await BABYLON.SceneLoader.ImportMeshAsync(null,"./models/","cartoon_castle_cc0.glb",scene);
   const root=new BABYLON.TransformNode("familyColonyCartoonPalaceRoot",scene);
   const nodes=[...(importedPalace.transformNodes||[]),...(importedPalace.meshes||[])];
   nodes.filter(n=>!n.parent&&n!==scene).forEach(n=>{n.parent=root;});
   root.computeWorldMatrix(true);
   const bounds=root.getHierarchyBoundingVectors(true);
   const height=Math.max(.01,bounds.max.y-bounds.min.y);
   const scale=7.2/height;
   root.scaling.setAll(scale);
   root.position.set(0,-bounds.min.y*scale,-12);
   palaceAssetRoot=root;
   // Hide only the handmade palace blockout and its attached decorative pieces.
   const blockout=/^(honeyCastle|castleRoof|castleGate|gateInset|gateKnob|castleWindow|castleWindowFrame|castleWindowMullion|castleFrontColumn|castleColumnCapital|castleCornice|castlePlinth|castleStep|tower-?\d|towerCap|palaceMasonryBand|palacePilaster|palaceParapet|royalStandard)/i;
   scene.meshes.forEach(m=>{if(blockout.test(m.name))m.setEnabled(false);});
   palaceAssetLoaded=true;
   assetHealth.palace="loaded";reportAssetHealth();
  }catch(error){assetHealth.palace="failed: "+(error&&error.message?error.message:String(error));console.warn("Stylized palace GLB unavailable; blockout fallback retained",error);reportAssetHealth();}
 })();
 engine.runRenderLoop(()=>{if(scene&&scene.activeCamera)scene.render();});
 window.addEventListener("resize",()=>{engine.resize();applyResponsiveCamera();});
 window.FC3D={engine,scene,camera,avatar,get interior(){return interior;},get objectCount(){return scene.meshes.length;},get humanoidAssetLoaded(){return humanoidAssetLoaded;},get humanoidGender(){return humanoidGender;},get humanoidAnimations(){return humanoidAnimationGroups.map(g=>g.name);},get humanoidMotion(){return humanoidMotion;},get petFlightRig(){return {wings:wings.length,articulatedLegs:petLegs.length,animated:true};},get riggedBeeLoaded(){return riggedBeeLoaded;},get riggedBeeAnimations(){return riggedBeeAnimations.map(a=>a.name);},get riggedBeeVisibleMeshes(){return riggedBeeRenderableMeshes.filter(m=>m.isEnabled()).length;},get riggedBeeMotion(){return riggedBeeMotion;},get palaceAssetLoaded(){return palaceAssetLoaded;},get assetHealth(){return {...assetHealth};}};
 statusEl.textContent="Dunia 3D aktif · "+scene.meshes.length+" objek";
}catch(error){console.error(error);fail("Gagal memulai Babylon.js: "+error.message);}
})();