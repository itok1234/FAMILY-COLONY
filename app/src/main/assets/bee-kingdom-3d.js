(() => {
"use strict";
const statusEl=document.getElementById("status"), errorEl=document.getElementById("error");
const fail=message=>{errorEl.style.display="block";errorEl.textContent=message;statusEl.textContent="3D tidak dapat dimulai";};
if(!window.BABYLON){fail("Babylon.js lokal tidak termuat. Periksa aset APK.");return;}
const canvas=document.getElementById("renderCanvas");
let engine,scene,camera,avatar,interior=false,houseInterior=[],houseExterior=[],wings=[],move={x:0,y:0};
try{
 engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,adaptToDeviceRatio:true},true);
 scene=new BABYLON.Scene(engine);scene.clearColor=new BABYLON.Color4(.40,.72,.88,1);
 camera=new BABYLON.ArcRotateCamera("kingdomCamera",Math.PI/2,1.12,25,new BABYLON.Vector3(0,1.8,-1.8),scene);
 camera.attachControl(canvas,true);camera.lowerRadiusLimit=14;camera.upperRadiusLimit=42;camera.lowerBetaLimit=.62;camera.upperBetaLimit=1.38;camera.wheelPrecision=65;camera.panningSensibility=0;
 // Keep the kingdom composition readable in portrait; do not request/force landscape.
 const applyResponsiveCamera=()=>{const portrait=canvas.clientHeight>=canvas.clientWidth;const target=interior?new BABYLON.Vector3(8,1,-3):new BABYLON.Vector3(0,2.15,-1.8);camera.setTarget(target);camera.radius=interior?11:(portrait?32:25);camera.beta=portrait?1.22:1.18;};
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
 // Stylized bee avatar built from meshes; all parts follow one root.
 avatar=new BABYLON.TransformNode("memberAvatar3D",scene);
 const body=BABYLON.MeshBuilder.CreateSphere("avatarBody",{diameter:1.25,segments:16},scene);body.parent=avatar;body.position.y=.95;body.scaling.z=1.25;body.material=gold;
 const head=BABYLON.MeshBuilder.CreateSphere("avatarHead",{diameter:.85,segments:16},scene);head.parent=avatar;head.position.set(0,1.75,.12);head.material=gold;
 const stripeMat=mat("beeStripe","#252b36");for(const z of [-.28,.25]){const stripe=BABYLON.MeshBuilder.CreateBox("beeStripe",{width:1.05,height:.16,depth:.9},scene);stripe.parent=avatar;stripe.position.set(0,.9,z);stripe.material=stripeMat;}
 const eyeMat=mat("eyes","#17243a");for(const x of [-.18,.18]){const eye=BABYLON.MeshBuilder.CreateSphere("eye",{diameter:.09},scene);eye.parent=avatar;eye.position.set(x,1.82,.49);eye.material=eyeMat;}
 const wingMat=mat("wings","#e5f6ff",.2);for(const x of [-.68,.68]){const wing=BABYLON.MeshBuilder.CreateSphere("wing",{diameter:.65},scene);wing.parent=avatar;wing.position.set(x,1.35,-.22);wing.scaling.set(.55,.15,1);wing.material=wingMat;wings.push(wing);}
 avatar.position.set(0,0,5.5);avatar.scaling.setAll(.88);
 // A crown and antennae make the player bee distinct from a plain sphere.
 const crownBase=BABYLON.MeshBuilder.CreateCylinder("avatarCrownBase",{diameter:.62,height:.12,tessellation:16},scene);crownBase.parent=avatar;crownBase.position.set(0,2.2,.1);crownBase.material=castleGold;
 for(let i=0;i<3;i++){const point=BABYLON.MeshBuilder.CreateCylinder("avatarCrownPoint",{diameterTop:0,diameterBottom:.16,height:.42,tessellation:6},scene);point.parent=avatar;point.position.set((i-1)*.22,2.45,.1);point.material=gold;}
 for(const x of [-.16,.16]){const antenna=BABYLON.MeshBuilder.CreateCylinder("avatarAntenna",{diameter:.045,height:.38},scene);antenna.parent=avatar;antenna.position.set(x,2.18,.2);antenna.rotation.z=x<0?-.28:.28;antenna.material=stripeMat;const tip=BABYLON.MeshBuilder.CreateSphere("avatarAntennaTip",{diameter:.13,segments:8},scene);tip.parent=avatar;tip.position.set(x*1.3,2.38,.2);tip.material=gold;}
 // Character silhouette pass: articulated arms, legs, gloves and boots improve readability at mobile scale.
 const suitMat=mat("royal avatar tunic","#174578"),bootMat=mat("avatar boots","#252b36"),gloveMat=mat("avatar gloves","#f4dfb0"),cheekMat=mat("avatar cheeks","#e98e72");
 for(const side of [-1,1]){
  const upperArm=BABYLON.MeshBuilder.CreateCapsule("avatarUpperArm",{height:.78,radius:.17,tessellation:10,subdivisions:4},scene);upperArm.parent=avatar;upperArm.position.set(side*.62,1.18,.08);upperArm.rotation.z=side*-.38;upperArm.material=suitMat;
  const glove=BABYLON.MeshBuilder.CreateSphere("avatarGlove",{diameter:.32,segments:10},scene);glove.parent=avatar;glove.position.set(side*.78,.82,.13);glove.material=gloveMat;
  const leg=BABYLON.MeshBuilder.CreateCapsule("avatarLeg",{height:.62,radius:.16,tessellation:10,subdivisions:4},scene);leg.parent=avatar;leg.position.set(side*.28,.28,.02);leg.material=suitMat;
  const boot=BABYLON.MeshBuilder.CreateSphere("avatarBoot",{diameter:.42,segments:10},scene);boot.parent=avatar;boot.position.set(side*.3,.08,.16);boot.scaling.set(1,.58,1.25);boot.material=bootMat;
  const cheek=BABYLON.MeshBuilder.CreateSphere("avatarCheek",{diameter:.16,segments:8},scene);cheek.parent=avatar;cheek.position.set(side*.29,1.65,.43);cheek.material=cheekMat;
 }
 const tunic=BABYLON.MeshBuilder.CreateSphere("avatarRoyalTunic",{diameter:1.18,segments:16},scene);tunic.parent=avatar;tunic.position.set(0,.91,.02);tunic.scaling.set(.91,.72,.78);tunic.material=suitMat;
 const smile=BABYLON.MeshBuilder.CreateTorus("avatarSmile",{diameter:.24,thickness:.035,tessellation:16},scene);smile.parent=avatar;smile.position.set(0,1.57,.49);smile.rotation.x=Math.PI/2;smile.material=stripeMat;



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
 scene.onBeforeRenderObservable.add(()=>{const dt=Math.min(engine.getDeltaTime()/1000,.05);if(!interior&&(Math.abs(move.x)+Math.abs(move.y)>.02)){const forward=new BABYLON.Vector3(Math.sin(camera.alpha),0,Math.cos(camera.alpha));const right=new BABYLON.Vector3(forward.z,0,-forward.x);const dir=forward.scale(-move.y).add(right.scale(move.x));if(dir.lengthSquared()>.001){dir.normalize();avatar.position.addInPlace(dir.scale(dt*4.2));avatar.rotation.y=Math.atan2(dir.x,dir.z);}}const t=performance.now()*.01;head.position.y=1.75+Math.sin(t*.4)*.035;wings.forEach((wing,i)=>{wing.rotation.z=Math.sin(t*1.8+i*Math.PI)*.22;});if(Math.abs(move.x)+Math.abs(move.y)>.02){avatar.position.y=.035+Math.abs(Math.sin(t*1.4))*.055;}else{avatar.position.y=Math.sin(t*.7)*.018;}});
 document.getElementById("enterHouse").addEventListener("click",()=>{interior=!interior;houseExterior.forEach(m=>m.setEnabled(!interior));houseInterior.forEach(m=>m.setEnabled(interior));interiorGlow.setEnabled(interior);if(interior){avatar.position.set(8,0,-3);camera.setTarget(new BABYLON.Vector3(8,1,-3));camera.radius=11;document.getElementById("enterHouse").textContent="KELUAR RUMAH";statusEl.textContent="Di dalam Rumah Anggota";}else{avatar.position.set(0,0,5.5);camera.alpha=Math.PI/2;camera.setTarget(new BABYLON.Vector3(0,1.8,-1.8));camera.radius=25;document.getElementById("enterHouse").textContent="MASUK RUMAH";statusEl.textContent="Unity Empire · Bee Kingdom";}});
 document.getElementById("resetCamera").addEventListener("click",()=>{camera.alpha=Math.PI/2;camera.beta=1.18;applyResponsiveCamera();});
 const joy=document.getElementById("joystick"),stick=document.getElementById("stick");let pointer=null;
 joy.addEventListener("pointerdown",e=>{pointer=e.pointerId;joy.setPointerCapture(pointer);updateJoy(e);});
 joy.addEventListener("pointermove",e=>{if(pointer===e.pointerId)updateJoy(e);});
 const release=e=>{if(pointer===e.pointerId){pointer=null;move={x:0,y:0};stick.style.transform="translate(0,0)";}};joy.addEventListener("pointerup",release);joy.addEventListener("pointercancel",release);
 function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,42/len),x=dx*scale,y=dy*scale;stick.style.transform="translate("+x+"px,"+y+"px)";move={x:x/42,y:y/42};}
 engine.runRenderLoop(()=>{if(scene&&scene.activeCamera)scene.render();});
 window.addEventListener("resize",()=>{engine.resize();applyResponsiveCamera();});
 window.FC3D={engine,scene,camera,avatar,get interior(){return interior;},get objectCount(){return scene.meshes.length;}};
 statusEl.textContent="Dunia 3D aktif · "+scene.meshes.length+" objek";
}catch(error){console.error(error);fail("Gagal memulai Babylon.js: "+error.message);}
})();