const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
const indexPath="public/index.html";
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(a,b,label){const n=html.split(a).length-1;if(n!==1)throw new Error(label+": expected one match, got "+n);html=html.replace(a,b);}

const oldEntrance=[
"  const cinemaEntranceWallMaterial=wallMat;",
"  addBox(world,19.7,12,.35,-11.15,6,16,wallMat,false,true);addBox(world,19.7,12,.35,11.15,6,16,wallMat,false,true);",
"  const cinemaEntranceFaceMaterial=new THREE.MeshStandardMaterial({color:0x030407,roughness:.99,metalness:0,side:THREE.FrontSide});",
"  for(const entranceX of [-11.15,11.15]){const cinemaFace=new THREE.Mesh(new THREE.PlaneGeometry(19.7,12),cinemaEntranceFaceMaterial);cinemaFace.position.set(entranceX,6,16.184);cinemaFace.userData.nonCollidingDecoration=true;cinemaFace.userData.cinemaOnlyFinish=true;world.add(cinemaFace);}"
].join("\n");
const newEntrance=[
"  const cinemaEntranceWallMaterial=mat(0x030407,.99,0);",
"  const cinemaEntranceWallFaces=[wallMat,wallMat,wallMat,wallMat,cinemaEntranceWallMaterial,wallMat];",
"  function addCinemaEntranceWall(x){const mesh=new THREE.Mesh(new THREE.BoxGeometry(19.7,12,.35),cinemaEntranceWallFaces);mesh.position.set(x,6,16);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.cinemaSideOnlyFinish=true;world.add(mesh);return mesh;}",
"  addCinemaEntranceWall(-11.15);addCinemaEntranceWall(11.15);"
].join("\n");
once(oldEntrance,newEntrance,"replace entrance wall with two-sided material geometry");

once(
"  const cinemaWallMaterial=cinemaEntranceWallMaterial,cinemaFloorMaterial=mat(0x07080c,.92,.02),cinemaCeilingMaterial=mat(0x020306,.99,0);",
"  const cinemaWallMaterial=mat(0x030407,.99,0),cinemaFloorMaterial=mat(0x07080c,.92,.02),cinemaCeilingMaterial=mat(0x020306,.99,0);",
"make all cinema interior walls black"
);
once(
"  addRoomShell(cinemaRoomRoot,0,40,42,48,12,false,true,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});",
"  addRoomShell(cinemaRoomRoot,0,40,42,48,12,true,false,0,0,{floor:cinemaFloorMaterial,wall:cinemaWallMaterial,strip:cinemaStripMaterial});",
"open south entrance in cinema room shell"
);

const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS block not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});

const expected=[
"const cinemaEntranceWallFaces=[wallMat,wallMat,wallMat,wallMat,cinemaEntranceWallMaterial,wallMat]",
"addCinemaEntranceWall(-11.15);addCinemaEntranceWall(11.15)",
"cinemaWallMaterial=mat(0x030407,.99,0)",
"addRoomShell(cinemaRoomRoot,0,40,42,48,12,true,false,0,0"
];
for(const key of expected)if(!html.includes(key))throw new Error("missing expected wall fix: "+key);
if(html.includes("cinemaEntranceFaceMaterial")||html.includes("cinemaFace.position.set(entranceX"))throw new Error("old overlay wall planes remain");

let index=fs.readFileSync(indexPath,"utf8");
const oldToken="20261225-cinema-darkroom-power-fix-v40",newToken="20261225-cinema-entrance-two-sided-wall-v41";
if(index.split(oldToken).length-1!==2)throw new Error("expected two v40 loader tokens");
index=index.replaceAll(oldToken,newToken);fs.writeFileSync(indexPath,index);

const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("payload capacity exceeded: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part gzip roundtrip failed");
console.log("CINEMA_ENTRANCE_WALL_V41_OK",JSON.stringify({html:html.length,packed:packed.length,activeParts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("ENTRANCE_WALL: BEIGE ON TERMINAL -Z FACE; BLACK ON CINEMA +Z FACE; SINGLE WALL BOXES; DOOR OPENING ALIGNED; INTERNAL CINEMA SOUTH WALL OPEN; SIDE WALLS BLACK.");
console.log("MAIN_JS_SYNTAX_OK; GZIP_12_PART_ROUNDTRIP_OK.");
