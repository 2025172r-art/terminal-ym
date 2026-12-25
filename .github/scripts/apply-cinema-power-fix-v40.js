const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
const indexPath="public/index.html";
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(a,b,label){const n=html.split(a).length-1;if(n!==1)throw new Error(label+": expected one match, got "+n);html=html.replace(a,b);}
function range(a,b,replacement,label){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw new Error(label+": range not found");html=html.slice(0,i)+replacement+html.slice(j);}

// A) The entrance wall is a shared structural wall. Keep it beige on terminal side;
// apply black, one-sided planes only on the cinema-facing (+Z) surface.
once(
"  const cinemaEntranceWallMaterial=mat(0x030407,.99,0);addBox(world,19.7,12,.35,-11.15,6,16,cinemaEntranceWallMaterial,false,true);addBox(world,19.7,12,.35,11.15,6,16,cinemaEntranceWallMaterial,false,true);",
[
"  const cinemaEntranceWallMaterial=wallMat;",
"  addBox(world,19.7,12,.35,-11.15,6,16,wallMat,false,true);addBox(world,19.7,12,.35,11.15,6,16,wallMat,false,true);",
"  const cinemaEntranceFaceMaterial=new THREE.MeshStandardMaterial({color:0x030407,roughness:.99,metalness:0,side:THREE.FrontSide});",
"  for(const entranceX of [-11.15,11.15]){const cinemaFace=new THREE.Mesh(new THREE.PlaneGeometry(19.7,12),cinemaEntranceFaceMaterial);cinemaFace.position.set(entranceX,6,16.184);cinemaFace.userData.nonCollidingDecoration=true;cinemaFace.userData.cinemaOnlyFinish=true;world.add(cinemaFace);}"
].join("\n"),
"separate cinema entrance wall finish from terminal side"
);

// B) Register the room root before the dimming function runs, and reset its per-build cache.
once(
'  const cinemaRoomRoot=new THREE.Group();cinemaRoomRoot.name="CinemaRoom";world.add(cinemaRoomRoot);',
'  const cinemaRoomRoot=new THREE.Group();cinemaRoomRoot.name="CinemaRoom";state.cinemaRoomRoot=cinemaRoomRoot;state.cinemaDimMaterials=[];state.cinemaDimMaterialsReady=false;world.add(cinemaRoomRoot);',
'register cinema root for lighting control'
);
once(
"cinemaGroundY:0,",
"cinemaGroundY:0, cinemaRoomRoot:null, cinemaDimMaterials:[], cinemaDimMaterialsReady:false, cinemaPowerButton:null, cinemaPowerRing:null,",
"add cinema lighting state fields"
);

// C) Place a clear front-facing push button on the cinema side, to the right of the door.
// A larger transparent target makes the button easy to hit with the world raycaster.
range(
"  const cinemaSwitch=new THREE.Group();",
"  const cinemaSeatMat=",
[
"  const cinemaSwitch=new THREE.Group();cinemaSwitch.name='CinemaPowerSwitch';cinemaSwitch.position.set(2.12,1.72,16.43);cinemaRoomRoot.add(cinemaSwitch);",
"  const cinemaSwitchPlate=addBox(cinemaSwitch,.78,1.08,.12,0,0,0,mat(0x171b22,.38,.55),false,false);cinemaSwitchPlate.userData.nonCollidingDecoration=true;",
"  const cinemaPowerRing=new THREE.Mesh(new THREE.TorusGeometry(.255,.035,12,36),mat(0x9aa7b4,.34,.65));cinemaPowerRing.position.set(0,.10,.075);cinemaPowerRing.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaPowerRing);state.cinemaPowerRing=cinemaPowerRing;",
"  const powerButtonMaterial=new THREE.MeshStandardMaterial({color:0x328d5b,roughness:.22,metalness:.38,emissive:0x165a31,emissiveIntensity:.65});",
"  const cinemaPowerButton=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,.085,36),powerButtonMaterial);cinemaPowerButton.rotation.x=Math.PI/2;cinemaPowerButton.position.set(0,.10,.12);cinemaPowerButton.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaPowerButton);state.cinemaPowerButton=cinemaPowerButton;state.cinemaSwitchLever=cinemaPowerButton;",
"  const cinemaSwitchIndicatorMaterial=new THREE.MeshStandardMaterial({color:0x58d68d,emissive:0x42d987,emissiveIntensity:1.2,roughness:.2});",
"  const cinemaSwitchIndicator=new THREE.Mesh(new THREE.SphereGeometry(.065,16,12),cinemaSwitchIndicatorMaterial);cinemaSwitchIndicator.position.set(0,-.25,.09);cinemaSwitchIndicator.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaSwitchIndicator);state.cinemaSwitchIndicator=cinemaSwitchIndicator;",
"  addTextSign(cinemaSwitch,'POWER',0,-.43,.075,0,.48,.13,'#dce4eb','#20252c');",
"  const cinemaSwitchHitArea=new THREE.Mesh(new THREE.PlaneGeometry(.94,1.2),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));cinemaSwitchHitArea.position.set(0,0,.17);cinemaSwitchHitArea.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaSwitchHitArea);",
"  state.cinemaLightSwitch=cinemaSwitch;"
].join("\n"),
"rebuild wall-mounted power button"
);

// D) Fix room-blackout implementation. Include Basic materials (signs and other unlit geometry),
// exclude screen/projector/switch so content, projector and power button remain visible.
range(
"function prepareCinemaDimMaterials(){",
"function toggleCinemaLights(){",
[
"function prepareCinemaDimMaterials(){",
"  if(state.cinemaDimMaterialsReady||!state.cinemaRoomRoot)return;",
"  state.cinemaDimMaterials=[];",
"  state.cinemaRoomRoot.traverse(object=>{",
"    if(!object.isMesh||object===state.cinemaScreen||state.cinemaProjector?.getObjectById(object.id)||state.cinemaLightSwitch?.getObjectById(object.id))return;",
"    const source=object.material;if(!source)return;",
"    const prepare=material=>{",
"      if(!material||(!material.isMeshStandardMaterial&&!material.isMeshPhysicalMaterial&&!material.isMeshBasicMaterial))return material;",
"      const clone=material.clone();",
"      state.cinemaDimMaterials.push({material:clone,color:clone.color?.clone?.()||null,emissive:clone.emissive?.clone?.()||null,emissiveIntensity:clone.emissiveIntensity??0});",
"      return clone;",
"    };",
"    object.material=Array.isArray(source)?source.map(prepare):prepare(source);",
"  });",
"  state.cinemaDimMaterialsReady=true;",
"}",
"function setCinemaLights(on,notify=true){",
"  state.cinemaLightsOn=Boolean(on);",
"  prepareCinemaDimMaterials();",
"  for(const item of state.cinemaRoomLights||[])item.light.intensity=state.cinemaLightsOn?item.intensity:0;",
"  if(state.cinemaBaseLight)state.cinemaBaseLight.intensity=state.cinemaLightsOn?.9:0;",
"  if(state.cinemaProjectorLight)state.cinemaProjectorLight.intensity=state.cinemaLightsOn?.48:0;",
"  for(const material of state.cinemaLightMaterials||[])material.emissiveIntensity=state.cinemaLightsOn?(material===state.cinemaLightMaterials[0]?.38:.62):0;",
"  for(const entry of state.cinemaDimMaterials||[]){",
"    if(entry.color){if(state.cinemaLightsOn)entry.material.color.copy(entry.color);else entry.material.color.copy(entry.color).multiplyScalar(.012);}",
"    if(entry.emissive){if(state.cinemaLightsOn){entry.material.emissive.copy(entry.emissive);entry.material.emissiveIntensity=entry.emissiveIntensity;}else{entry.material.emissive.setRGB(0,0,0);entry.material.emissiveIntensity=0;}}",
"  }",
"  if(state.cinemaSwitchIndicator){state.cinemaSwitchIndicator.material.color.setHex(state.cinemaLightsOn?0x58d68d:0xe05252);state.cinemaSwitchIndicator.material.emissive.setHex(state.cinemaLightsOn?0x42d987:0x631010);state.cinemaSwitchIndicator.material.emissiveIntensity=state.cinemaLightsOn?1.2:.28;}",
"  if(state.cinemaPowerButton){state.cinemaPowerButton.material.color.setHex(state.cinemaLightsOn?0x328d5b:0x30323a);state.cinemaPowerButton.material.emissive.setHex(state.cinemaLightsOn?0x165a31:0x220709);state.cinemaPowerButton.material.emissiveIntensity=state.cinemaLightsOn?.65:.12;}",
"  if(state.cinemaPowerRing)state.cinemaPowerRing.material.color.setHex(state.cinemaLightsOn?0x9aa7b4:0x555b64);",
"  if(state.cinemaSwitchLever)state.cinemaSwitchLever.position.z=state.cinemaLightsOn?.12:.09;",
"  if(notify)toast('映画館の照明：'+(state.cinemaLightsOn?'ON':'OFF'));",
"}",
""
].join("\n"),
"rewrite cinematic lighting dimmer"
);

// E) Validate.
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
const required=[
"state.cinemaRoomRoot=cinemaRoomRoot",
"state.cinemaDimMaterialsReady=false",
"state.cinemaRoomRoot.traverse",
"material.isMeshBasicMaterial",
"multiplyScalar(.012)",
"cinemaEntranceWallMaterial=wallMat",
"cinemaOnlyFinish=true",
"cinemaFace.position.set(entranceX,6,16.184)",
"cinemaSwitch.position.set(2.12,1.72,16.43)",
"state.cinemaPowerButton=cinemaPowerButton",
"state.cinemaPowerRing=cinemaPowerRing",
"position.set(0,.10,.075)"
];
for(const x of required)if(!html.includes(x))throw new Error("missing feature: "+x);
if(!html.includes("state.cinemaProjectorLight.intensity=state.cinemaLightsOn?.48:0"))throw new Error("projector light off state not set");

let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-darkroom-ceiling-power-v39",newToken="20261225-cinema-darkroom-power-fix-v40";
if(!index.includes(oldToken))throw new Error("cache token v39 absent");
index=index.replaceAll(oldToken,newToken);
fs.writeFileSync(indexPath,index);
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error("payload too large: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(paths[i],chunk);offset+=capacities[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part gzip roundtrip mismatch");
console.log("CINEMA_POWER_FIX_V40_OK",JSON.stringify({html:html.length,base64:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("ROOM_ROOT_REGISTERED; STANDARD_PHYSICAL_AND_BASIC_MATERIALS_DIMMED_1_2_PERCENT; SCREEN_PROJECTOR_AND_POWER_SWITCH_EXCLUDED; PROJECTOR_BEAM_OFF; POWER_BUTTON_REPOSITIONED_FACING_CINEMA; TERMINAL_SIDE_WALL_REMAINS_WALLMAT; CINEMA_SIDE_ONLY_BLACK_PLANES.");
console.log("MAIN_JS_SYNTAX_OK; 12_PART_GZIP_ROUNDTRIP_OK.");
