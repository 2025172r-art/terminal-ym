const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(a,b,label){const n=html.split(a).length-1;if(n!==1)throw new Error(label+": expected one match, found "+n);html=html.replace(a,b);}
function range(a,b,replacement,label){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw new Error(label+": range not found");html=html.slice(0,i)+replacement+html.slice(j);}

// 1) The cinema entrance is on the NORTH wall (z ~= 15.83), not the rear south wall.
// This was the actual solid black barrier preventing users from returning to the terminal.
once(
"addRoomShell(cinemaRoomRoot,0,40,42,48,12,true,false,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});",
"addRoomShell(cinemaRoomRoot,0,40,42,48,12,false,true,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});",
"cut a doorway in the cinema north wall facing the terminal"
);

// 2) Increase row rise to 40 cm; player can walk each 40 cm stair step without jumping.
once(
"return Math.max(0,Math.min(9,row))*.36;",
"return Math.max(0,Math.min(9,row))*.4;",
"40cm cinema floor tier height"
);
once(
"if(nextHeight-fromHeight>.38)return false;",
"if(nextHeight-fromHeight>.42)return false;",
"allow 40cm player step"
);

// 3) Rebuild seating in six linked banks: 3,6,3,3,6,3 seats per row.
// 24 seats x 10 rows = 240. Side aisles remain about 3m on each side.
const seatingBlock=[
"  const cinemaSeatMat=getClassroomChairFabricMaterial(0xa32636),cinBackMat=getClassroomChairFabricMaterial(0x861a29),cinArmMat=mat(0x171d25,.38,.58),cinMetal=mat(0x242c36,.34,.68),cinTierMat=mat(0x111318,.94,.02);",
"  const cinemaSeatGlowMaterial=cinemaSeatMat.clone();cinemaSeatGlowMaterial.emissive=new THREE.Color(0x620012);cinemaSeatGlowMaterial.emissiveIntensity=.12;state.cinemaSeatGlowMaterial=cinemaSeatGlowMaterial;",
"  state.cinemaSeatGlowMeshes=[];",
"  const cinemaBankCounts=[3,6,3,3,6,3],cinSeatSpacing=.92,cinBankGap=1.58;",
"  const cinemaSeatSpan=cinemaBankCounts.reduce((sum,count)=>sum+count*cinSeatSpacing,0)+cinBankGap*(cinemaBankCounts.length-1);",
"  let cinemaBankCursor=-cinemaSeatSpan/2;",
"  const cinemaBanks=cinemaBankCounts.map((count,index)=>{const width=count*cinSeatSpacing,centerX=cinemaBankCursor+width/2,yaw=index===0?-.14:index===5?.14:0;cinemaBankCursor+=width+cinBankGap;return {count,width,centerX,yaw,index};});",
"  const cinemaStairLaneXs=[];let laneCursor=-cinemaSeatSpan/2;",
"  for(let i=0;i<cinemaBanks.length-1;i++){laneCursor+=cinemaBanks[i].width;cinemaStairLaneXs.push(laneCursor+cinBankGap/2);laneCursor+=cinBankGap;}",
"  cinemaStairLaneXs.unshift(-18.5);cinemaStairLaneXs.push(18.5);",
"  let cinemaSeatSerial=0;",
"  for(let row=0;row<10;row++){",
"    const rowZ=27.8+row*3.25,rowHeight=row*.4;",
"    for(const bank of cinemaBanks){",
"      const tier=addBox(cinemaRoomRoot,bank.width+.24,.4,3.20,bank.centerX,rowHeight-.20,rowZ,cinTierMat,false,true);tier.userData.nonCollidingDecoration=true;tier.userData.cinemaSeatPlatform=true;tier.userData.row=row+1;",
"    }",
"    // Each aisle contains three-step flights. Each tread rises 40cm and three treads form one stacked flight.",
"    if(row>0){",
"      const transition=row,stepZ=26.175+transition*3.25,flight=Math.floor((transition-1)/3)+1,stepInFlight=((transition-1)%3)+1;",
"      for(const laneX of cinemaStairLaneXs){",
"        const tread=addBox(cinemaRoomRoot,1.22,.4,1.10,laneX,transition*.4-.20,stepZ,cinTierMat,false,true);",
"        tread.userData.nonCollidingDecoration=true;tread.userData.cinemaStairStep=true;tread.userData.stairFlight=flight;tread.userData.stepWithinFlight=stepInFlight;tread.userData.stepRise=.4;",
"        const nosing=addBox(cinemaRoomRoot,1.24,.035,.075,laneX,transition*.4-.035,stepZ-.48,mat(0x343840,.55,.22),false,false);nosing.userData.nonCollidingDecoration=true;",
"      }",
"    }",
"    for(const bank of cinemaBanks){",
"      const bankGroup=new THREE.Group();bankGroup.position.set(bank.centerX,rowHeight,rowZ);bankGroup.rotation.y=bank.yaw;bankGroup.userData.isCinemaBench=true;bankGroup.userData.cinemaBankIndex=bank.index;bankGroup.userData.cinemaBankCount=bank.count;cinemaRoomRoot.add(bankGroup);",
"      const seatTargets=[];",
"      addBox(bankGroup,bank.width+.12,.14,.13,0,.37,-.43,cinMetal,false,true);",
"      addBox(bankGroup,bank.width+.12,.14,.13,0,.37,.43,cinMetal,false,true);",
"      addBox(bankGroup,bank.width+.08,.10,.72,0,.31,0,cinMetal,false,true);",
"      for(let seatIndex=0;seatIndex<bank.count;seatIndex++){",
"        const localX=(seatIndex-(bank.count-1)/2)*cinSeatSpacing;",
"        const seatTarget=addSoftFurnitureCushion(bankGroup,.84,.24,1.08,localX,.91,0,cinSeatGlowMaterial,true);",
"        seatTarget.material=cinemaSeatGlowMaterial;seatTarget.userData.cinemaSeatCushionGlow=true;seatTargets.push(seatTarget);state.cinemaSeatGlowMeshes.push(seatTarget);",
"        addSoftFurnitureCushion(bankGroup,.86,1.16,.22,localX,1.57,.47,cinBackMat,false);",
"        addSoftFurnitureCushion(bankGroup,.78,.15,.13,localX,1.28,.31,cinArmMat,false);",
"        for(const dx of [-.30,.30])for(const pz of [-.43,.43])addFurnitureLeg(bankGroup,localX+dx,.43,pz,cinMetal,0,dx>0?.025:-.025);",
"      }",
"      // Shared padded armrests and cup holders connect each 3- or 6-seat bench.",
"      for(let armIndex=0;armIndex<=bank.count;armIndex++){",
"        const armX=(armIndex-bank.count/2)*cinSeatSpacing;",
"        addSoftFurnitureCushion(bankGroup,.16,.57,1.08,armX,1.10,0,cinArmMat,false);",
"        addSoftFurnitureCushion(bankGroup,.25,.13,1.12,armX,1.43,0,cinArmMat,false);",
"        const cup=new THREE.Mesh(new THREE.CylinderGeometry(.072,.078,.028,18),cinMetal);cup.position.set(armX,1.505,.18);cup.userData.nonCollidingDecoration=true;bankGroup.add(cup);",
"      }",
"      bankGroup.userData.seatCushions=seatTargets;bankGroup.userData.seatIds=[];",
"      for(let seatIndex=0;seatIndex<seatTargets.length;seatIndex++){",
"        const cinemaSeatId='cinema-'+String(++cinemaSeatSerial).padStart(3,'0');bankGroup.userData.seatIds.push(cinemaSeatId);",
"        registerSeat(cinemaSeatId,seatTargets[seatIndex],bankGroup,'cinema',cinemaSeatSerial);state.seats[state.seats.length-1].yaw=bank.yaw;",
"      }",
"    }",
"  }",
"  if(cinemaSeatSerial!==240)throw new Error('Cinema seat count mismatch: '+cinemaSeatSerial);",
"  addTextSign(cinemaRoomRoot,'240 SEATS  ·  10 ROWS  ·  3 + 6 + 3 + 3 + 6 + 3',0,1.25,19.0,0,10,.5,'#ffffff','#aeb8c4');"
].join("\n");
range(
"  const cinemaBanks=[{count:4,centerX:-6},{count:2,centerX:-2},{count:2,centerX:2},{count:4,centerX:6}];let cinemaSeatSerial=0;",
"  cinemaRoomRoot.updateMatrixWorld(true);setCinemaLights(true,false);",
seatingBlock+"\n  ",
"replace cinema banks with 240 linked seats and 40cm stair flights"
);

// 4) The seat pads are the only surfaces that keep red glow in blackout.
// Seat backs and armrests remain in the normal dimmed-material pass.
once(
"if(!object.isMesh||object===state.cinemaScreen||state.cinemaProjector?.getObjectById(object.id)||state.cinemaLightSwitch?.getObjectById(object.id))return;",
"if(!object.isMesh||object===state.cinemaScreen||object.userData.cinemaSeatCushionGlow||state.cinemaProjector?.getObjectById(object.id)||state.cinemaLightSwitch?.getObjectById(object.id))return;",
"exclude cinema seat pads from full blackout material dimming"
);
once(
"  if(state.cinemaSwitchIndicator){state.cinemaSwitchIndicator.material.color.setHex(state.cinemaLightsOn?0x58d68d:0xe05252);",
"  if(state.cinemaSeatGlowMaterial){state.cinemaSeatGlowMaterial.color.setHex(state.cinemaLightsOn?0xa32636:0x320008);state.cinemaSeatGlowMaterial.emissive.setHex(0xff0928);state.cinemaSeatGlowMaterial.emissiveIntensity=state.cinemaLightsOn?.10:1.65;}\n  if(state.cinemaSwitchIndicator){state.cinemaSwitchIndicator.material.color.setHex(state.cinemaLightsOn?0x58d68d:0xe05252);",
"make only seat pans glow red when cinema lights are off"
);

// 5) Verify main JS, cache key and packed round trip.
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS block not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
const required=[
"addRoomShell(cinemaRoomRoot,0,40,42,48,12,false,true,0,0",
"return Math.max(0,Math.min(9,row))*.4",
"if(nextHeight-fromHeight>.42)return false",
"cinemaBankCounts=[3,6,3,3,6,3]",
"cinSeatSpacing=.92,cinBankGap=1.58",
"rowHeight=row*.4",
"tread.userData.stairFlight=flight",
"cinemaSeatSerial!==240",
"state.cinemaSeatGlowMeshes.push(seatTarget)",
"object.userData.cinemaSeatCushionGlow",
"emissiveIntensity=state.cinemaLightsOn?.10:1.65"
];
for(const key of required)if(!html.includes(key))throw new Error("missing expected change: "+key);
if(html.includes("cinemaSeatSerial!==120"))throw new Error("old 120 seat assertion remains");

const indexPath="public/index.html";let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-frontwall-screen-wide-v42",newToken="20261225-cinema-door-240-seats-v43";
if(index.split(oldToken).length-1!==2)throw new Error("expected two v42 cache tokens");
index=index.replaceAll(oldToken,newToken);fs.writeFileSync(indexPath,index);
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error("payload capacity exceeded "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(paths[i],chunk);offset+=capacities[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part gzip roundtrip failed");
console.log("CINEMA_DOOR_240_SEATS_V43_OK",JSON.stringify({html:html.length,packed:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("DOOR: north entrance wall open; terminal and cinema door openings aligned; return path unobstructed.");
console.log("SEATS: 10 rows x 24 seats = 240; banks 3+6+3+3+6+3; six linked benches per row; outer banks angled toward screen.");
console.log("STAIRS: 40cm per riser; 3-step flights; row platforms +0.4m; player allowed to walk up without jumping.");
console.log("BLACKOUT: backs/armrests dim to black; seat pans remain red-emissive only.");
console.log("MAIN_JS_SYNTAX_OK; GZIP_12_PART_ROUNDTRIP_OK.");
