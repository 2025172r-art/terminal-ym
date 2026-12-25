const fs = require("fs");
const zlib = require("zlib");
const vm = require("vm");

const paths = Array.from({length:12}, (_,i) =>
  "public/classroom_payload.part-" + String(i+1).padStart(2,"0") + ".b64"
);
let encoded = "";
for (const path of paths) {
  if (!fs.existsSync(path)) throw new Error("Missing payload: " + path);
  encoded += fs.readFileSync(path, "utf8").trim();
}
let html = zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8");

function once(oldText, newText, label) {
  const count = html.split(oldText).length - 1;
  if (count !== 1) throw new Error(label + ": expected 1 match, got " + count);
  html = html.replace(oldText, newText);
}
function replaceRange(startText, endText, replacement, label) {
  const start = html.indexOf(startText);
  const end = html.indexOf(endText, start + startText.length);
  if (start < 0 || end < 0) throw new Error(label + ": range not found");
  html = html.slice(0, start) + replacement + html.slice(end);
}

// Double-sided door panel and handles.
once(
  "const inset=addBox(pivot,.95,2.55,.03,.9,1.83,.11,mat(active?0x506c65:0x9caba4,.62),false,false);inset.userData.doorInset=true;",
  "const inset=addBox(pivot,.95,2.55,.03,.9,1.83,.11,mat(active?0x506c65:0x9caba4,.62),false,false);inset.userData.doorInset=true;const insetBack=addBox(pivot,.95,2.55,.03,.9,1.83,-.065,mat(active?0x506c65:0x9caba4,.62),false,false);insetBack.userData.doorInset=true;",
  "mirror door inset"
);
const oldTrim = [
  "    for(const [w,h,d,px,py,pz] of [",
  "      [.055,2.48,.035,.46,1.83,.15],[.055,2.48,.035,1.34,1.83,.15],",
  "      [.93,.055,.035,.9,.59,.15],[.93,.055,.035,.9,3.07,.15],",
  "      [.88,.045,.035,.9,1.83,.15]",
  "    ]){const rail=addBox(pivot,w,h,d,px,py,pz,moulding,false,false);rail.userData.isDoor=true;}"
].join("\n");
const newTrim = [
  "    const doorTrim=[[.055,2.48,.035,.46,1.83,.15],[.055,2.48,.035,1.34,1.83,.15],",
  "      [.93,.055,.035,.9,.59,.15],[.93,.055,.035,.9,3.07,.15],[.88,.045,.035,.9,1.83,.15]];",
  "    for(const [w,h,d,px,py,pz] of [...doorTrim,...doorTrim.map(([w,h,d,px,py,pz])=>[w,h,d,px,py,-pz-.09])]){",
  "      const rail=addBox(pivot,w,h,d,px,py,pz,moulding,false,false);rail.userData.isDoor=true;",
  "    }"
].join("\n");
once(oldTrim, newTrim, "mirror door moulding");
once(
  "    const backplate=addBox(pivot,.19,.24,.04,1.55,1.8,.145,hingeMat,false,false);backplate.userData.isDoor=true;",
  "    const backplate=addBox(pivot,.19,.24,.04,1.55,1.8,.145,hingeMat,false,false);backplate.userData.isDoor=true;const backplateRear=addBox(pivot,.19,.24,.04,1.55,1.8,-.125,hingeMat,false,false);backplateRear.userData.isDoor=true;",
  "mirror door backplate"
);
once(
  "  const handle=new THREE.Mesh(new THREE.SphereGeometry(.075,16,16),mat(0xd4a84f,.25,.8));handle.position.set(1.55,1.8,.19);handle.userData.doorId=index;handle.userData.isDoor=true;pivot.add(handle);",
  "  const handleMat=mat(0xd4a84f,.25,.8);const handle=new THREE.Mesh(new THREE.SphereGeometry(.075,16,16),handleMat);handle.position.set(1.55,1.8,.19);handle.userData.doorId=index;handle.userData.isDoor=true;pivot.add(handle);const handleBack=new THREE.Mesh(new THREE.SphereGeometry(.075,16,16),handleMat);handleBack.position.set(1.55,1.8,-.145);handleBack.userData.doorId=index;handleBack.userData.isDoor=true;pivot.add(handleBack);",
  "add matching door handles"
);

// Height-aware walkable tiers.
once(
  "cinemaFinishPending:false, cinemaAudioUnlocked:false,",
  "cinemaFinishPending:false, cinemaAudioUnlocked:false, cinemaGroundY:0,",
  "add cinema ground state"
);
once(
  "function isInsideRoom1(x,z){return x>-33.7&&x<-2.3&&z<-16&&z>-53.7;}",
  "function getCinemaGroundHeight(x,z){if(!isInsideCinema(x,z))return 0;const row=Math.floor((z-26.175)/3.25);return Math.max(0,Math.min(9,row))*.28;}\nfunction isInsideRoom1(x,z){return x>-33.7&&x<-2.3&&z<-16&&z>-53.7;}",
  "add cinema tier height function"
);
once(
  "const feet=Math.max(0,Number(state.jumpHeight)||0);",
  "const feet=Math.max(0,Number(state.cinemaGroundY)||0)+Math.max(0,Number(state.jumpHeight)||0);",
  "collision feet use current tier"
);
once(
  "  if(crossSouth&&(!state.cinemaDoor?.open||Math.abs(centerX)>.58))return false;\n  return !collidesAt(nx,nz,.34);",
  "  if(crossSouth&&(!state.cinemaDoor?.open||Math.abs(centerX)>.58))return false;\n  const fromHeight=getCinemaGroundHeight(fromX,fromZ),nextHeight=getCinemaGroundHeight(nx,nz);\n  if(nextHeight-fromHeight>.30)return false;\n  return !collidesAt(nx,nz,.34);",
  "allow 28 cm walk-up step"
);
replaceRange(
  "function updateMovement(dt){",
  "function updateJump(dt){",
  [
    "function updateMovement(dt){",
    "  if(!movementAllowed())return;",
    "  let f=(state.keys.has('w')||state.keys.has('arrowup')?1:0)-(state.keys.has('s')||state.keys.has('arrowdown')?1:0);",
    "  let r=(state.keys.has('d')||state.keys.has('arrowright')?1:0)-(state.keys.has('a')||state.keys.has('arrowleft')?1:0);",
    "  if(!f&&!r)return;",
    "  const len=Math.hypot(f,r)||1;f/=len;r/=len;",
    "  const speed=4.3,dx=(-Math.sin(state.yaw)*f+Math.cos(state.yaw)*r)*speed*dt,dz=(-Math.cos(state.yaw)*f-Math.sin(state.yaw)*r)*speed*dt;",
    "  const x=state.camera.position.x,z=state.camera.position.z;let moved=false;",
    "  if(canMoveTo(x+dx,z,x,z)){state.camera.position.x=x+dx;moved=true;}",
    "  const cx=state.camera.position.x,cz=state.camera.position.z;",
    "  if(canMoveTo(cx,cz+dz,cx,cz)){state.camera.position.z=cz+dz;moved=true;}",
    "  if(moved){",
    "    const nextGround=getCinemaGroundHeight(state.camera.position.x,state.camera.position.z);",
    "    const delta=nextGround-(Number(state.cinemaGroundY)||0);",
    "    if(Math.abs(delta)>.0001){state.cinemaGroundY=nextGround;state.camera.position.y+=delta;if(state.playerAvatar)state.playerAvatar.position.y+=delta;}",
    "    updateRoomState();",
    "  }",
    "}",
    ""
  ].join("\n"),
  "player movement follows cinema tier elevation"
);
replaceRange(
  "function updateJump(dt){",
  "function startJump(){",
  [
    "function updateJump(dt){",
    "  if(state.seatedAt)return;",
    "  const groundY=Math.max(0,Number(state.cinemaGroundY)||0);",
    "  const oldFeet=groundY+Math.max(0,Number(state.jumpHeight)||0);",
    "  const bodyHeight=state.crouched?1.22:1.78,radius=.34,x=state.camera.position.x,z=state.camera.position.z;",
    "  if(state.jumpHeight>0||state.jumpVelocity>0){",
    "    state.jumpVelocity-=13.5*dt;",
    "    let nextFeet=Math.max(groundY,oldFeet+state.jumpVelocity*dt),landing=null,ceiling=null;",
    "    for(const b of state.colliders){",
    "      const px=Math.max(b.minX,Math.min(x,b.maxX)),pz=Math.max(b.minZ,Math.min(z,b.maxZ)),dx=x-px,dz=z-pz;",
    "      if(dx*dx+dz*dz>radius*radius)continue;",
    "      const width=b.maxX-b.minX,depth=b.maxZ-b.minZ;",
    "      if(width>=.28&&depth>=.28&&state.jumpVelocity<=0&&b.maxY>groundY+.12&&b.maxY<groundY+2.65&&oldFeet>=b.maxY-.02&&nextFeet<=b.maxY){if(landing===null||b.maxY>landing)landing=b.maxY;}",
    "      const oldHead=oldFeet+bodyHeight,nextHead=nextFeet+bodyHeight;",
    "      if(state.jumpVelocity>0&&oldHead<=b.minY+.015&&nextHead>=b.minY&&b.minY>groundY+.2){if(ceiling===null||b.minY<ceiling)ceiling=b.minY;}",
    "    }",
    "    if(landing!==null){nextFeet=landing;state.jumpVelocity=0;}else if(ceiling!==null){nextFeet=Math.max(groundY,ceiling-bodyHeight);state.jumpVelocity=0;}",
    "    state.jumpHeight=Math.max(0,nextFeet-groundY);",
    "    if(state.jumpHeight===0&&state.jumpVelocity<0)state.jumpVelocity=0;",
    "  }",
    "  state.camera.position.y=groundY+(state.crouched?1.08:1.68)+state.jumpHeight;",
    "}",
    ""
  ].join("\n"),
  "jump height uses stair floor elevation"
);
once(
  "state.seatClaims.set(seat.id,state.user.id);state.seatedAt=seat;state.lastSeatHeartbeat=Date.now();state.crouched=false;state.jumpHeight=0;state.jumpVelocity=0;",
  "state.seatClaims.set(seat.id,state.user.id);state.seatedAt=seat;state.lastSeatHeartbeat=Date.now();state.cinemaGroundY=getCinemaGroundHeight(seat.x,seat.z);state.crouched=false;state.jumpHeight=0;state.jumpVelocity=0;",
  "remember seat tier"
);
once(
  "const released=await releaseSeat();if(!released)return;state.crouched=false;state.jumpVelocity=0;state.jumpHeight=0;state.camera.position.set(safe.x,1.68,safe.z);",
  "const released=await releaseSeat();if(!released)return;state.crouched=false;state.jumpVelocity=0;state.jumpHeight=0;state.cinemaGroundY=getCinemaGroundHeight(safe.x,safe.z);state.camera.position.set(safe.x,state.cinemaGroundY+1.68,safe.z);",
  "stand at tier height"
);
once(
  "state.camera.position.y=1.68+state.jumpHeight;",
  "state.camera.position.y=(state.cinemaGroundY||0)+1.68+state.jumpHeight;",
  "cancel crouch at tier height"
);

// Move front screen to the door-side, flip seats toward it and add rising rows.
const cinemaBlock = [
  "  // Cinema doorway at the south of the terminal. Walls leave only the doorway gap.",
  "  addBox(world,19.7,7,.35,-11.15,3.5,16,wallMat,false,true);addBox(world,19.7,7,.35,11.15,3.5,16,wallMat,false,true);",
  "  buildDoor(world,0,16,'CINEMA',true);state.cinemaDoor=state.doorMeshes[state.doorMeshes.length-1];state.cinemaDoor.group.rotation.y=Math.PI;state.cinemaDoor.pivot.rotation.y=0;",
  "  // Entrance-side projection screen; rear rows rise gradually toward the projector.",
  "  const cinemaRoomRoot=new THREE.Group();cinemaRoomRoot.name=\"CinemaRoom\";world.add(cinemaRoomRoot);",
  "  const cinemaWallMaterial=mat(0x050609,.98,0),cinemaFloorMaterial=mat(0x07080c,.92,.02);",
  "  const cinemaStripMaterial=new THREE.MeshStandardMaterial({color:0x17191d,emissive:0xffca83,emissiveIntensity:.38,roughness:.42});",
  "  addRoomShell(cinemaRoomRoot,0,40,42,48,7,false,true,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});",
  "  addTextSign(cinemaRoomRoot,'CLASSROOM CINEMA',0,6.0,63.45,Math.PI,7.4,.8,'#111318','#f4e9d8');",
  "  addTextSign(cinemaRoomRoot,'EXIT // TERMINAL',0,4.75,16.28,Math.PI,3.2,.58,'#16191e','#ffffff');",
  "  const screenFrame=addBox(cinemaRoomRoot,17.8,6.7,.38,0,3.72,21.92,mat(0x171a20,.32,.34),false,false);",
  "  const screenPlane=new THREE.Mesh(new THREE.PlaneGeometry(17.2,6.25),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthWrite:false}));screenPlane.position.set(0,3.72,21.70);screenPlane.rotation.y=0;screenPlane.renderOrder=10;cinemaRoomRoot.add(screenPlane);state.cinemaScreen=screenPlane;",
  "  addTextSign(cinemaRoomRoot,'SCREEN',0,6.15,21.61,0,2.6,.42,'#17191d','#ffffff');",
  "  const cinemaProjector=new THREE.Group();cinemaProjector.position.set(0,6.08,60.2);cinemaRoomRoot.add(cinemaProjector);state.cinemaProjector=cinemaProjector;",
  "  const projectorBodyMat=mat(0x20262e,.34,.62),projectorGlass=new THREE.MeshStandardMaterial({color:0x91c5df,emissive:0x4c9fc4,emissiveIntensity:.8,metalness:.62,roughness:.18});",
  "  addBox(cinemaProjector,1.12,.42,.82,0,0,0,projectorBodyMat,true,true);",
  "  addBox(cinemaProjector,.34,.12,.92,0,-.26,0,mat(0x303944,.42,.64),false,false);",
  "  const projectorLens=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,.13,28),projectorGlass);projectorLens.rotation.x=Math.PI/2;projectorLens.position.set(0,0,-.48);cinemaProjector.add(projectorLens);",
  "  const projectorVentMat=mat(0x080c11,.78,.24);for(let i=0;i<5;i++)addBox(cinemaProjector,.025,.22,.012,-.38+i*.095,.02,.19,projectorVentMat,false,false);",
  "  const projectorTarget=new THREE.Object3D();projectorTarget.position.set(0,3.6,21.6);cinemaRoomRoot.add(projectorTarget);",
  "  const projectorBeam=new THREE.SpotLight(0xe5f2ff,.48,58,.15,.55,1.3);projectorBeam.position.set(0,6.0,59.7);projectorBeam.target=projectorTarget;cinemaRoomRoot.add(projectorBeam);state.cinemaProjectorLight=projectorBeam;",
  "  state.cinemaRoomLights=[];state.cinemaLightMaterials=[cinemaStripMaterial];state.cinemaLightsOn=true;",
  "  const cinemaLightPositions=[[-10,25],[0,25],[10,25],[-10,41],[0,41],[10,41],[-10,57],[0,57],[10,57]];",
  "  for(const [lx,lz] of cinemaLightPositions){const light=new THREE.PointLight(0xffd7ad,.86,17,2);light.position.set(lx,6.05,lz);cinemaRoomRoot.add(light);state.cinemaRoomLights.push({light,intensity:.86});}",
  "  const cinemaFixtureMaterial=new THREE.MeshStandardMaterial({color:0x24262b,emissive:0xffd39a,emissiveIntensity:.62,roughness:.38});state.cinemaLightMaterials.push(cinemaFixtureMaterial);",
  "  for(const [lx,lz] of cinemaLightPositions){addBox(cinemaRoomRoot,1.65,.075,.32,lx,6.78,lz,cinemaFixtureMaterial,false,false);}",
  "  const cinemaSwitch=new THREE.Group();cinemaSwitch.position.set(-2.28,1.72,16.04);cinemaRoomRoot.add(cinemaSwitch);",
  "  const cinemaSwitchPlate=addBox(cinemaSwitch,.58,.88,.12,0,0,0,mat(0x20252c,.48,.48),false,false);cinemaSwitchPlate.userData.nonCollidingDecoration=true;",
  "  addTextSign(cinemaSwitch,'照明',0,.29,.075,0,.44,.18,'#f3f4f6','#20252c');",
  "  const cinemaSwitchLeverMaterial=new THREE.MeshStandardMaterial({color:0x8e9aa7,roughness:.32,metalness:.55});",
  "  const cinemaSwitchLever=new THREE.Mesh(getClassroomPCRoundedPanelGeometry(.17,.25,.085,.035),cinemaSwitchLeverMaterial);cinemaSwitchLever.position.set(0,-.08,.12);cinemaSwitchLever.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaSwitchLever);state.cinemaSwitchLever=cinemaSwitchLever;",
  "  const cinemaSwitchIndicatorMaterial=new THREE.MeshStandardMaterial({color:0x58d68d,emissive:0x42d987,emissiveIntensity:1.15,roughness:.22});",
  "  const cinemaSwitchIndicator=new THREE.Mesh(new THREE.SphereGeometry(.065,14,10),cinemaSwitchIndicatorMaterial);cinemaSwitchIndicator.position.set(0,-.34,.13);cinemaSwitchIndicator.userData.nonCollidingDecoration=true;cinemaSwitch.add(cinemaSwitchIndicator);state.cinemaSwitchIndicator=cinemaSwitchIndicator;",
  "  addTextSign(cinemaSwitch,'LIGHT',0,-.52,.075,0,.35,.12,'#dce4eb','#20252c');state.cinemaLightSwitch=cinemaSwitch;",
  "  const cinemaSeatMat=getClassroomChairFabricMaterial(0xa32636),cinBackMat=getClassroomChairFabricMaterial(0x861a29),cinArmMat=mat(0x171d25,.38,.58),cinMetal=mat(0x242c36,.34,.68),cinTierMat=mat(0x111318,.94,.02);",
  "  const cinemaBanks=[{count:4,centerX:-6},{count:2,centerX:-2},{count:2,centerX:2},{count:4,centerX:6}];let cinemaSeatSerial=0;",
  "  for(let row=0;row<10;row++){",
  "    const rowZ=27.8+row*3.25,rowHeight=row*.28;",
  "    if(row>0){const tier=addBox(cinemaRoomRoot,39.5,.28,3.20,0,rowHeight-.14,rowZ,cinTierMat,false,true);tier.userData.nonCollidingDecoration=true;const nosing=addBox(cinemaRoomRoot,39.2,.035,.075,0,rowHeight-.035,rowZ-1.56,mat(0x25272c,.65,.18),false,false);nosing.userData.nonCollidingDecoration=true;}",
  "    for(const bank of cinemaBanks){",
  "      const bankGroup=new THREE.Group();bankGroup.position.set(bank.centerX,rowHeight,rowZ);bankGroup.rotation.y=0;bankGroup.userData.isCinemaBench=true;cinemaRoomRoot.add(bankGroup);",
  "      const bankWidth=bank.count*1.0,seatTargets=[];",
  "      addBox(bankGroup,bankWidth+.12,.14,.13,0,.37,-.43,cinMetal,false,true);addBox(bankGroup,bankWidth+.12,.14,.13,0,.37,.43,cinMetal,false,true);addBox(bankGroup,bankWidth+.08,.10,.72,0,.31,0,cinMetal,false,true);",
  "      for(let seatIndex=0;seatIndex<bank.count;seatIndex++){const localX=(seatIndex-(bank.count-1)/2)*1.0;const seatTarget=addSoftFurnitureCushion(bankGroup,.90,.24,1.08,localX,.91,0,cinSeatMat,true);seatTargets.push(seatTarget);addSoftFurnitureCushion(bankGroup,.90,1.16,.22,localX,1.57,.47,cinBackMat,false);addSoftFurnitureCushion(bankGroup,.82,.15,.13,localX,1.28,.31,cinSeatMat,false);for(const dx of [-.30,.30])for(const pz of [-.43,.43])addFurnitureLeg(bankGroup,localX+dx,.43,pz,cinMetal,0,dx>0?.025:-.025);}",
  "      for(let armIndex=0;armIndex<=bank.count;armIndex++){const armX=(armIndex-bank.count/2)*1.0;addSoftFurnitureCushion(bankGroup,.16,.57,1.08,armX,1.10,0,cinArmMat,false);addSoftFurnitureCushion(bankGroup,.25,.13,1.12,armX,1.43,0,cinArmMat,false);const cup=new THREE.Mesh(new THREE.CylinderGeometry(.072,.078,.028,18),cinMetal);cup.position.set(armX,1.505,.18);cup.userData.nonCollidingDecoration=true;bankGroup.add(cup);}",
  "      bankGroup.userData.seatCushions=seatTargets;bankGroup.userData.seatIds=[];",
  "      for(let seatIndex=0;seatIndex<seatTargets.length;seatIndex++){const cinemaSeatId='cinema-'+String(++cinemaSeatSerial).padStart(3,'0');bankGroup.userData.seatIds.push(cinemaSeatId);registerSeat(cinemaSeatId,seatTargets[seatIndex],bankGroup,'cinema',cinemaSeatSerial);state.seats[state.seats.length-1].yaw=0;}",
  "    }",
  "  }",
  "  if(cinemaSeatSerial!==120)throw new Error('Cinema seat count mismatch: '+cinemaSeatSerial);",
  "  addTextSign(cinemaRoomRoot,'120 SEATS  ·  10 RISING ROWS  ·  4 + 2 + 2 + 4',0,1.25,19.0,0,9,.5,'#ffffff','#aeb8c4');cinemaRoomRoot.updateMatrixWorld(true);setCinemaLights(true,false);"
].join("\n");
replaceRange(
  "// Cinema doorway at the south of the terminal.",
  "world.updateMatrixWorld(true);ensureBuildableSeatRegistrations();enrichAllClassroomPCs();softenRegisteredSeatCushions();buildWorldColliders(world);",
  cinemaBlock + "\n  ",
  "replace cinema room"
);

// Apply starting tier after last-position restore.
once(
  "state.room=isInsideRoom1(camera.position.x,camera.position.z)?'game1':isInsideCinema(camera.position.x,camera.position.z)?'cinema':'terminal';\n  $('cinema-hud').classList.toggle('show',state.room==='cinema');",
  "state.room=isInsideRoom1(camera.position.x,camera.position.z)?'game1':isInsideCinema(camera.position.x,camera.position.z)?'cinema':'terminal';state.cinemaGroundY=getCinemaGroundHeight(camera.position.x,camera.position.z);camera.position.y=1.68+state.cinemaGroundY;\n  $('cinema-hud').classList.toggle('show',state.room==='cinema');",
  "initialize saved position tier"
);
once(
  "state.camera.position.set(0,1.68,6.5);state.yaw=0;state.pitch=0;state.camera.rotation.set(0,0,0);",
  "state.cinemaGroundY=0;state.camera.position.set(0,1.68,6.5);state.yaw=0;state.pitch=0;state.camera.rotation.set(0,0,0);",
  "reset ground level on terminal return"
);

// Collapsible cinema queue HUD.
once(
  '  <div class="cinema-queue-head"><strong>２年B組 映画館 · 共通上映</strong><span id="cinema-live-status">上映状態を確認中…</span></div>',
  '  <div class="cinema-queue-head"><div class="cinema-queue-heading"><strong>２年B組 映画館 · 共通上映</strong><span id="cinema-live-status">上映状態を確認中…</span></div><button id="cinema-hud-toggle" class="cinema-hud-toggle" type="button" aria-label="上映パネルを縮小" aria-expanded="true">−</button></div>',
  "HUD collapse button"
);
once(
  "#cinema-hud .cinema-queue-head{display:flex;flex-direction:column;gap:3px}",
  "#cinema-hud .cinema-queue-head{display:flex;flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px}#cinema-hud .cinema-queue-heading{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}#cinema-hud .cinema-hud-toggle{flex:0 0 30px;width:30px;height:30px;margin-top:-2px;border:1px solid #8da9a0;border-radius:8px;background:#ffffff18;color:#fff;font:700 21px/1 system-ui,sans-serif;cursor:pointer}#cinema-hud.is-collapsed{width:min(360px,calc(100vw - 28px));max-height:none}#cinema-hud.is-collapsed .cinema-controls,#cinema-hud.is-collapsed #cinema-queue-box{display:none}",
  "HUD collapsed CSS"
);
once(
  "function toggleCinemaLights(){setCinemaLights(!state.cinemaLightsOn,true);}",
  "function toggleCinemaLights(){setCinemaLights(!state.cinemaLightsOn,true);}\nconst cinemaHudToggle=$('cinema-hud-toggle');if(cinemaHudToggle)cinemaHudToggle.addEventListener('click',()=>{const collapsed=$('cinema-hud').classList.toggle('is-collapsed');cinemaHudToggle.textContent=collapsed?'＋':'−';cinemaHudToggle.setAttribute('aria-expanded',collapsed?'false':'true');cinemaHudToggle.setAttribute('aria-label',collapsed?'上映パネルを拡大':'上映パネルを縮小');});",
  "HUD toggle events"
);

// Validate exact JS and generated data.
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const scriptStart=html.indexOf(">",open)+1,scriptEnd=html.indexOf("</script>",at);
if(at<0||open<0||scriptStart<=0||scriptEnd<0)throw new Error("main script block not found");
new vm.Script(html.slice(scriptStart,scriptEnd),{filename:"classroom-main.js"});
const required=[
  "handleBack.position.set(1.55,1.8,-.145)",
  "function getCinemaGroundHeight(",
  "nextHeight-fromHeight>.30",
  "rowHeight=row*.28",
  "bankGroup.rotation.y=0",
  "state.seats[state.seats.length-1].yaw=0",
  "screenPlane.position.set(0,3.72,21.70)",
  "cinemaProjector.position.set(0,6.08,60.2)",
  'id="cinema-hud-toggle"',
  "classList.toggle('is-collapsed')"
];
for(const text of required)if(!html.includes(text))throw new Error("missing expected feature: "+text);

const indexPath="public/index.html";
let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-120-seat-layout-v36",newToken="20261225-cinema-auditorium-steps-v37";
if(index.split(oldToken).length-1!==2)throw new Error("expected exactly two cache tokens for v36");
index=index.split(oldToken).join(newToken);
fs.writeFileSync(indexPath,index);

const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error("12-part capacity exceeded: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){
  const chunk=packed.slice(offset,offset+capacities[i]);
  fs.writeFileSync(paths[i],chunk);
  offset+=capacities[i];
}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("gzip roundtrip failed");

console.log("CINEMA_AUDITORIUM_V37_OK html="+html.length+" packed="+packed.length);
console.log("DOOR: front and rear inset, decorative trim, backplate and handles mirrored.");
console.log("AUDITORIUM: screen near entrance; rear projector points to screen; 10 rows rise by 0.28 m; 120 seats and per-seat IDs preserved; 4+2+2+4 banks flipped to face screen.");
console.log("WALKING: step height <= 0.30 m and camera/player ground height tracks rows.");
console.log("HUD: − collapses, ＋ restores, reservation queue remains intact.");
console.log("MAIN_JS_SYNTAX_OK; 12_PART_GZIP_ROUNDTRIP_OK.");
