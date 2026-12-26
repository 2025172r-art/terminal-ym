const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(a,b,label){const n=html.split(a).length-1;if(n!==1)throw new Error(label+": expected 1 match, got "+n);html=html.replace(a,b);}
function replaceRange(a,b,replacement,label){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw new Error(label+": source range not found");html=html.slice(0,i)+replacement+html.slice(j);}

// 1) Ensure both existing and legacy seat-glow variable names resolve inside the
// world-building scope, and expose a defensive global alias for any helper callback.
const glowDecl="const cinemaSeatGlowMaterial=cinemaSeatMat.clone();cinemaSeatGlowMaterial.emissive=new THREE.Color(0x620012);cinemaSeatGlowMaterial.emissiveIntensity=.12;state.cinemaSeatGlowMaterial=cinemaSeatGlowMaterial;";
once(glowDecl,
glowDecl+"const cinSeatGlowMaterial=cinemaSeatGlowMaterial;window.cinSeatGlowMaterial=cinSeatGlowMaterial;state.cinSeatGlowMaterial=cinSeatGlowMaterial;",
"declare seat glow compatibility alias");
once(
"addSoftFurnitureCushion(bankGroup,.84,.24,1.08,localX,.91,0,cinemaSeatGlowMaterial,true);",
"addSoftFurnitureCushion(bankGroup,.84,.24,1.08,localX,.91,0,cinSeatGlowMaterial,true);",
"use compatible seat glow variable in cushion creation"
);
once(
"seatTarget.material=cinemaSeatGlowMaterial;seatTarget.userData.cinemaSeatCushionGlow=true;",
"seatTarget.material=cinSeatGlowMaterial;seatTarget.userData.cinemaSeatCushionGlow=true;",
"use compatible seat glow variable in seat mesh material"
);

// 2) Replace nearly black single 40cm slabs with three clearly visible stair treads
// for every row transition, in all seven side/inter-block aisles.
once(
"cinemaStairLaneXs.unshift(-18.5);cinemaStairLaneXs.push(18.5);",
[
"cinemaStairLaneXs.unshift(-18.5);cinemaStairLaneXs.push(18.5);",
"  const cinemaStairTreadMaterial=new THREE.MeshStandardMaterial({color:0x4b535f,roughness:.84,metalness:.06});",
"  const cinemaStairRiserMaterial=new THREE.MeshStandardMaterial({color:0x262c35,roughness:.94,metalness:.02});",
"  const cinemaStairEdgeMaterial=new THREE.MeshStandardMaterial({color:0xffc276,roughness:.38,metalness:.16,emissive:0xa75a18,emissiveIntensity:.78});"
].join("\n"),
"add visible cinema stair materials"
);
once("  let cinemaSeatSerial=0;","  let cinemaSeatSerial=0,cinemaVisibleStairTreadCount=0;","count visible stair treads");
const stairs=[
"    // Three visible mini-treads make each 40cm row rise readable in the dark auditorium.",
"    if(row>0){",
"      const transition=row,stepZ=26.175+transition*3.25,flight=Math.floor((transition-1)/3)+1,baseHeight=(transition-1)*.4;",
"      for(const laneX of cinemaStairLaneXs){",
"        for(let step=1;step<=3;step++){",
"          const topY=baseHeight+step*(.4/3),z=stepZ+(step-2)*.58;",
"          const tread=addBox(cinemaRoomRoot,1.34,.12,.72,laneX,topY-.06,z,cinemaStairTreadMaterial,true,true);",
"          tread.userData.cinemaStairStep=true;tread.userData.stairFlight=flight;tread.userData.stepWithinFlight=step;tread.userData.stepRise=.4/3;tread.userData.visibleStairTread=true;tread.castShadow=true;tread.receiveShadow=true;",
"          const riser=addBox(cinemaRoomRoot,1.32,.134,.075,laneX,baseHeight+(step-.5)*(.4/3),z-.345,cinemaStairRiserMaterial,true,true);",
"          riser.userData.cinemaStairRiser=true;riser.userData.stairFlight=flight;riser.userData.stepWithinFlight=step;riser.userData.visibleStairTread=true;",
"          const edge=addBox(cinemaRoomRoot,1.38,.026,.055,laneX,topY-.013,z-.325,cinemaStairEdgeMaterial,false,false);",
"          edge.userData.cinemaStairNosing=true;edge.userData.nonCollidingDecoration=true;",
"          cinemaVisibleStairTreadCount++;",
"        }",
"      }",
"    }"
].join("\n");
replaceRange(
"    // Each aisle contains three-step flights. Each tread rises 40cm and three treads form one stacked flight.\n    if(row>0){",
"    for(const bank of cinemaBanks){",
stairs+"\n",
"replace invisible stair blocks with visible stepped geometry"
);
once(
"if(cinemaSeatSerial!==240)throw new Error('Cinema seat count mismatch: '+cinemaSeatSerial);",
"if(cinemaSeatSerial!==240)throw new Error('Cinema seat count mismatch: '+cinemaSeatSerial);if(cinemaVisibleStairTreadCount!==189)throw new Error('Cinema stair count mismatch: '+cinemaVisibleStairTreadCount);",
"assert 189 visible stair treads"
);

// Keep the dark stair surfaces legible when lights are on; the warm nosings are
// included in the normal room dimmer and will fade down during blackout.
const indexPath="public/index.html";
let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-seat-glow-fix-v46",newToken="20261226-cinema-glow-visible-stairs-v47";
if(!index.includes(oldToken))throw new Error("current v46 config cache key not found");
index=index.replaceAll(oldToken,newToken);fs.writeFileSync(indexPath,index);

// Validate main inline JS syntax and all relevant identifiers.
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main script not found");
const main=html.slice(start,end);
new vm.Script(main,{filename:"classroom-main.js"});
for(const key of [
"const cinSeatGlowMaterial=cinemaSeatGlowMaterial",
"window.cinSeatGlowMaterial=cinemaSeatGlowMaterial",
"addSoftFurnitureCushion(bankGroup,.84,.24,1.08,localX,.91,0,cinSeatGlowMaterial,true)",
"cinemaStairTreadMaterial","cinemaStairRiserMaterial","cinemaStairEdgeMaterial",
"tread.userData.visibleStairTread=true","riser.userData.cinemaStairRiser=true",
"cinemaVisibleStairTreadCount!==189"
])if(!html.includes(key))throw new Error("missing expected update: "+key);
if(/cinSeatGlowMaterial is referenced but not declared/.test(main))throw new Error("unreachable sentinel");
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("12-part capacity overflow: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part roundtrip failed");
console.log("CINEMA_GLOW_AND_VISIBLE_STAIRS_V47_OK",JSON.stringify({html:html.length,packed:packed.length,activeParts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length,seatGlowAlias:"declared",seatCount:240,visibleStairTreads:189,aisles:7}));
console.log("MAIN_JS_SYNTAX_OK; 12_PART_GZIP_ROUNDTRIP_OK; SEAT_GLOW_IDENTIFIERS_OK; VISIBLE_STAIRS_ADDED.");
