const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(a,b,label){const n=html.split(a).length-1;if(n!==1)throw new Error(label+": expected one match, got "+n);html=html.replace(a,b);}
function range(a,b,replacement,label){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw new Error(label+": range not found");html=html.slice(0,i)+replacement+html.slice(j);}

// Put black finish on the cinema-facing surface of the actual terminal south wall.
// The beige wall shell is at z=16.17 with its camera-facing surface at z=16.345.
// Previous overlay boxes were behind it; these one-sided planes now sit just in front.
const old=[
"  const cinemaEntranceWallMaterial=mat(0x030407,.99,0);",
"  const cinemaEntranceWallFaces=[wallMat,wallMat,wallMat,wallMat,cinemaEntranceWallMaterial,wallMat];",
"  function addCinemaEntranceWall(x){const mesh=new THREE.Mesh(new THREE.BoxGeometry(19.7,12,.35),cinemaEntranceWallFaces);mesh.position.set(x,6,16);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.cinemaSideOnlyFinish=true;world.add(mesh);return mesh;}",
"  addCinemaEntranceWall(-11.15);addCinemaEntranceWall(11.15);"
].join("\n");
const replacement=[
"  // Cinema-only finish is a one-sided plane placed in front of the existing terminal wall.",
"  // Its back face remains invisible from the terminal; the terminal wall itself stays beige.",
"  const cinemaEntranceWallMaterial=new THREE.MeshStandardMaterial({color:0x020305,roughness:.98,metalness:0,side:THREE.FrontSide});",
"  for(const entranceCenterX of [-11.08,11.08]){",
"    const cinemaFacingWall=new THREE.Mesh(new THREE.PlaneGeometry(19.84,12),cinemaEntranceWallMaterial);",
"    cinemaFacingWall.position.set(entranceCenterX,6,16.365);cinemaFacingWall.renderOrder=5;",
"    cinemaFacingWall.userData.nonCollidingDecoration=true;cinemaFacingWall.userData.cinemaOnlyFinish=true;world.add(cinemaFacingWall);",
"  }"
].join("\n");
once(old,replacement,"move black finish in front of the original terminal wall");

once(
"const screenFrame=addBox(cinemaRoomRoot,17.8,6.7,.38,0,3.72,21.92,mat(0x171a20,.32,.34),false,false);",
"const screenFrame=addBox(cinemaRoomRoot,36,8.4,.38,0,4.75,21.92,mat(0x171a20,.32,.34),false,false);",
"widen screen frame to preserve 3m aisles"
);
once(
"new THREE.PlaneGeometry(17.2,6.25)",
"new THREE.PlaneGeometry(35.2,7.8)",
"widen projection surface"
);
once(
"screenPlane.position.set(0,3.72,21.70)",
"screenPlane.position.set(0,4.75,21.70)",
"raise large screen to center"
);
once(
"addTextSign(cinemaRoomRoot,'SCREEN',0,6.15,21.61,0,2.6,.42",
"addTextSign(cinemaRoomRoot,'SCREEN',0,9.05,21.61,0,3.3,.48",
"move screen sign"
);
once(
"projectorTarget.position.set(0,3.6,21.6)",
"projectorTarget.position.set(0,4.75,21.6)",
"aim projector at larger screen center"
);

const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
const expected=[
"cinemaFacingWall.position.set(entranceCenterX,6,16.365)",
"new THREE.PlaneGeometry(19.84,12)",
"side:THREE.FrontSide",
"new THREE.PlaneGeometry(35.2,7.8)",
"addBox(cinemaRoomRoot,36,8.4,.38,0,4.75,21.92",
"projectorTarget.position.set(0,4.75,21.6)"
];
for(const x of expected)if(!html.includes(x))throw new Error("missing expected fix: "+x);
if(html.includes("addCinemaEntranceWall("))throw new Error("old entrance boxes remain");

const indexPath="public/index.html";let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-entrance-two-sided-wall-v41",newToken="20261225-cinema-frontwall-screen-wide-v42";
if(index.split(oldToken).length-1!==2)throw new Error("cache token v41 expected twice");
index=index.replaceAll(oldToken,newToken);fs.writeFileSync(indexPath,index);
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("12-part payload overflow "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const merged=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(merged,"base64")).toString("utf8")!==html)throw new Error("12-part gzip roundtrip mismatch");
console.log("CINEMA_FRONT_WALL_SCREEN_V42_OK",JSON.stringify({html:html.length,packed:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("WALL: cinema-only plane at z=16.365 in front of original wall face; terminal beige backside unchanged; no physics/collision altered.");
console.log("SCREEN: frame width36m; active screen width35.2m; room width42m leaves 3m passage each side; height7.8m; projector aim updated.");
console.log("MAIN_JS_SYNTAX_OK; GZIP_12_PART_ROUNDTRIP_OK.");
