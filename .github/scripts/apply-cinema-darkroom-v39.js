const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const path of paths){if(!fs.existsSync(path))throw new Error("Missing payload "+path);encoded+=fs.readFileSync(path,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(oldText,newText,label){const n=html.split(oldText).length-1;if(n!==1)throw new Error(label+": expected one match, found "+n);html=html.replace(oldText,newText);}
function range(startText,endText,replacement,label){const a=html.indexOf(startText),b=html.indexOf(endText,a+startText.length);if(a<0||b<0)throw new Error(label+": source range not found");html=html.slice(0,a)+replacement+html.slice(b);}

// 1) The entrance wall sections belong to the cinema: use its own black finish.
once(
"  addBox(world,19.7,7,.35,-11.15,3.5,16,wallMat,false,true);addBox(world,19.7,7,.35,11.15,3.5,16,wallMat,false,true);",
"  const cinemaEntranceWallMaterial=mat(0x030407,.99,0);addBox(world,19.7,12,.35,-11.15,6,16,cinemaEntranceWallMaterial,false,true);addBox(world,19.7,12,.35,11.15,6,16,cinemaEntranceWallMaterial,false,true);",
"blacken and raise cinema entrance wall sections"
);
once(
"  const cinemaWallMaterial=mat(0x050609,.98,0),cinemaFloorMaterial=mat(0x07080c,.92,.02);",
"  const cinemaWallMaterial=cinemaEntranceWallMaterial,cinemaFloorMaterial=mat(0x07080c,.92,.02),cinemaCeilingMaterial=mat(0x020306,.99,0);",
"share black wall material and add ceiling material"
);
once(
"  addRoomShell(cinemaRoomRoot,0,40,42,48,7,false,true,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});",
"  addRoomShell(cinemaRoomRoot,0,40,42,48,12,false,true,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});\n  const cinemaCeiling=addBox(cinemaRoomRoot,42.45,.42,48.45,0,12.02,40,cinemaCeilingMaterial,false,true);cinemaCeiling.userData.surface='ceiling';cinemaCeiling.userData.nonCollidingDecoration=true;\n  const ceilingPanelMaterial=mat(0x080a0e,.96,.02);for(let i=0;i<7;i++){const panel=addBox(cinemaRoomRoot,5.7,.035,37.5,-17.1+i*5.7,11.79,40,ceilingPanelMaterial,false,false);panel.userData.nonCollidingDecoration=true;}",
"raise cinema walls and install a black ceiling"
);
once(
"cinemaProjector.position.set(0,6.08,60.2)",
"cinemaProjector.position.set(0,10.45,60.2)",
"raise ceiling-mounted projector"
);
once(
"projectorBeam.position.set(0,6.0,59.7)",
"projectorBeam.position.set(0,10.35,59.7)",
"raise projector beam origin"
);
once(
"new THREE.PointLight(0xffd7ad,.86,17,2);light.position.set(lx,6.05,lz)",
"new THREE.PointLight(0xffd7ad,.86,17,2);light.position.set(lx,10.85,lz)",
"raise ceiling light sources"
);
once(
"addBox(cinemaRoomRoot,1.65,.075,.32,lx,6.78,lz,cinemaFixtureMaterial,false,false)",
"addBox(cinemaRoomRoot,1.65,.075,.32,lx,11.69,lz,cinemaFixtureMaterial,false,false)",
"raise ceiling light fixtures"
);

// 2) Move the switch to the right of the entrance and turn it into a power button.
range(
"  const cinemaSwitch=new THREE.Group();cinemaSwitch.position.set(-2.28,1.72,16.04);",
"  const cinemaSeatMat=",
[
"  const cinemaSwitch=new THREE.Group();cinemaSwitch.name='CinemaPowerSwitch';cinemaSwitch.position.set(2.32,1.72,16.04);cinemaRoomRoot.add(cinemaSwitch);",
"  const cinemaSwitchPlate=addBox(cinemaSwitch,.68,.92,.14,0,0,0,mat(0x171b22,.38,.55),false,false);cinemaSwitchPlate.userData.nonCollidingDecoration=true;",
"  const powerRing=new THREE.Mesh(new THREE.TorusGeometry(.255,.035,10,32),mat(0x8f9aa7,.34,.65));powerRing.rotation.x=Math.PI/2;powerRing.position.set(0,.04,.105);powerRing.userData.nonCollidingDecoration=true;cinemaSwitch.add(powerRing);",
"  const powerButtonMaterial=new THREE.MeshStandardMaterial({color:0x3b4652,roughness:.24,metalness:.42,emissive:0x173c29,emissiveIntensity:.45});",
"  const powerButton=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,.09,32),powerButtonMaterial);powerButton.rotation.x=Math.PI/2;powerButton.position.set(0,.04,.14);powerButton.userData.nonCollidingDecoration=true;cinemaSwitch.add(powerButton);state.cinemaSwitchLever=powerButton;",
"  const cinemaSwitchIndicatorMaterial=new THREE.MeshStandardMaterial({color:0x58d68d,emissive:0x42d987,emissiveIntensity:1.2,roughness:.2});",
"  const cinemaSwitchIndicator=new THREE.Mesh(new THREE.SphereGeometry(.065,16,12),cinemaSwitchIndicatorMaterial);cinemaSwitchIndicator.position.set(0,-.31,.13);cinemaSwitchIndicator.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaSwitchIndicator);state.cinemaSwitchIndicator=cinemaSwitchIndicator;",
"  addTextSign(cinemaSwitch,'POWER',0,-.49,.075,0,.48,.13,'#dce4eb','#20252c');state.cinemaLightSwitch=cinemaSwitch;"
].join("\n"),
"replace left lighting rocker with right-side power push button"
);

// 3) Increase tier rise slightly and keep normal walk-up support in sync.
once(
"return Math.max(0,Math.min(9,row))*.28;",
"return Math.max(0,Math.min(9,row))*.36;",
"increase cinema tier ground height"
);
once(
"if(nextHeight-fromHeight>.30)return false;",
"if(nextHeight-fromHeight>.38)return false;",
"allow normal walking up 36cm tier"
);
once(
"const rowZ=27.8+row*3.25,rowHeight=row*.28;",
"const rowZ=27.8+row*3.25,rowHeight=row*.36;",
"increase visual tier rise"
);
once(
"addBox(cinemaRoomRoot,39.5,.28,3.20,0,rowHeight-.14,rowZ,cinTierMat,false,true)",
"addBox(cinemaRoomRoot,39.5,.36,3.20,0,rowHeight-.18,rowZ,cinTierMat,false,true)",
"increase physical tier thickness"
);

// 4) Lights OFF must darken actual cinema surfaces as well as disabling point lights.
// Clone each Standard/Physical material so global/shared furniture materials elsewhere are untouched.
const oldLights=[
"function setCinemaLights(on,notify=true){",
"  state.cinemaLightsOn=Boolean(on);",
"  for(const item of state.cinemaRoomLights||[])item.light.intensity=state.cinemaLightsOn?item.intensity:0;",
"  if(state.cinemaBaseLight)state.cinemaBaseLight.intensity=state.cinemaLightsOn?.9:0;",
"  for(const material of state.cinemaLightMaterials||[])material.emissiveIntensity=state.cinemaLightsOn?(material===state.cinemaLightMaterials[0]?.38:.62):0;",
"  if(state.cinemaSwitchIndicator){state.cinemaSwitchIndicator.material.color.setHex(state.cinemaLightsOn?0x58d68d:0xe05252);state.cinemaSwitchIndicator.material.emissive.setHex(state.cinemaLightsOn?0x42d987:0xa82020);}",
"  if(state.cinemaSwitchLever)state.cinemaSwitchLever.position.y=state.cinemaLightsOn?-.08:.08;",
"  if(notify)toast('映画館の照明：'+(state.cinemaLightsOn?'ON':'OFF'));",
"}"
].join("\n");
const newLights=[
"function prepareCinemaDimMaterials(){",
"  if(state.cinemaDimMaterialsReady||!state.cinemaRoomRoot)return;",
"  state.cinemaDimMaterials=[];",
"  state.cinemaRoomRoot.traverse(object=>{",
"    if(!object.isMesh||object===state.cinemaScreen||state.cinemaProjector?.getObjectById(object.id)||state.cinemaLightSwitch?.getObjectById(object.id))return;",
"    const source=object.material;if(!source)return;",
"    const prepare=material=>{",
"      if(!material?.isMeshStandardMaterial&&!material?.isMeshPhysicalMaterial)return material;",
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
"  if(state.cinemaProjectorLight)state.cinemaProjectorLight.intensity=state.cinemaLightsOn?.48:.12;",
"  for(const material of state.cinemaLightMaterials||[])material.emissiveIntensity=state.cinemaLightsOn?(material===state.cinemaLightMaterials[0]?.38:.62):0;",
"  for(const entry of state.cinemaDimMaterials||[]){",
"    if(entry.color){if(state.cinemaLightsOn)entry.material.color.copy(entry.color);else entry.material.color.copy(entry.color).multiplyScalar(.055);}",
"    if(entry.emissive){if(state.cinemaLightsOn){entry.material.emissive.copy(entry.emissive);entry.material.emissiveIntensity=entry.emissiveIntensity;}else{entry.material.emissive.setRGB(0,0,0);entry.material.emissiveIntensity=0;}}",
"  }",
"  if(state.cinemaSwitchIndicator){state.cinemaSwitchIndicator.material.color.setHex(state.cinemaLightsOn?0x58d68d:0xe05252);state.cinemaSwitchIndicator.material.emissive.setHex(state.cinemaLightsOn?0x42d987:0xa82020);}",
"  if(state.cinemaSwitchLever){state.cinemaSwitchLever.position.z=state.cinemaLightsOn?.14:.10;}",
"  if(notify)toast('映画館の照明：'+(state.cinemaLightsOn?'ON':'OFF'));",
"}"
].join("\n");
once(oldLights,newLights,"replace cinema lights logic with darkness mode");

const indexPath="public/index.html";
let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-auditorium-steps-v38",newToken="20261225-cinema-darkroom-ceiling-power-v39";
if(index.split(oldToken).length-1!==2)throw new Error("expected 2 cache token v38 references");
index=index.split(oldToken).join(newToken);
fs.writeFileSync(indexPath,index);

// Syntax validate main script.
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS block not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
for(const key of [
"addBox(cinemaRoomRoot,42.45,.42,48.45,0,12.02,40,cinemaCeilingMaterial",
"addRoomShell(cinemaRoomRoot,0,40,42,48,12",
"cinemaSwitch.position.set(2.32,1.72,16.04)",
"function prepareCinemaDimMaterials()",
"multiplyScalar(.055)",
"rowHeight=row*.36",
"return Math.max(0,Math.min(9,row))*.36",
"cinemaProjector.position.set(0,10.45,60.2)"
])if(!html.includes(key))throw new Error("missing expected feature "+key);

const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error("12-part payload capacity exceeded: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(paths[i],chunk);offset+=capacities[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part roundtrip failed");
console.log("CINEMA_DARKROOM_V39_OK",JSON.stringify({html:html.length,base64:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("BLACK_CEILING; BLACK_ENTRANCE_AND_SIDE_WALLS; CEILING_12M; PROJECTOR_MOVED_TO_CEILING; SWITCH_RIGHT_SIDE_POWER_BUTTON; LIGHTS_OFF_SURFACES_DIMMED_5_5_PERCENT; SCREEN_AND_PROJECTOR_KEEP_IMAGE; TIER_RISE_36CM; WALK_UP_LIMIT_38CM.");
console.log("MAIN_JS_SYNTAX_OK; GZIP_12_PART_ROUNDTRIP_OK.");
