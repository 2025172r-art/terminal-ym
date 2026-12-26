const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
const wrong=(html.match(/\bcinSeatGlowMaterial\b/g)||[]).length;
if(wrong!==1)throw new Error("expected exactly one typo cinSeatGlowMaterial, found "+wrong);
if((html.match(/\bcinemaSeatGlowMaterial\b/g)||[]).length<5)throw new Error("correct cinemaSeatGlowMaterial references missing");
html=html.replace(/\bcinSeatGlowMaterial\b/g,"cinemaSeatGlowMaterial");
if(/\bcinSeatGlowMaterial\b/.test(html))throw new Error("undefined glow material typo remains");
if(!html.includes("const cinemaSeatGlowMaterial=cinemaSeatMat.clone()"))throw new Error("seat glow material declaration not found");
if(!html.includes("state.cinemaSeatGlowMaterial=cinemaSeatGlowMaterial"))throw new Error("state glow material registration missing");
if(!html.includes("seatTarget.material=cinemaSeatGlowMaterial"))throw new Error("seat cushion material assignment missing");
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS block not found");
const main=html.slice(start,end);
new vm.Script(main,{filename:"classroom-main.js"});
const unresolvedGlowNames=[...new Set((main.match(/\bcin[A-Za-z]*GlowMaterial\b/g)||[]).filter(n=>n!=="cinemaSeatGlowMaterial"))];
if(unresolvedGlowNames.length)throw new Error("unexpected glow material identifiers: "+unresolvedGlowNames.join(","));
if((html.match(/cinSeatGlowMaterial/g)||[]).length!==0)throw new Error("typo remains");

const indexPath="public/index.html";
let index=fs.readFileSync(indexPath,"utf8");
const keyMatches=[...index.matchAll(/classroom_payload\.part-[^"' ]+|20261225-[a-z0-9-]+/g)].map(m=>m[0]);
if(!index.includes("classroom_payload.part-"))throw new Error("packed payload loader not found");
index=index.replace(/20261225-cinema-[a-z0-9-]+/g,"20261225-cinema-seat-glow-fix-v46");
if(!index.includes("20261225-cinema-seat-glow-fix-v46"))throw new Error("cache key not set");
fs.writeFileSync(indexPath,index);
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("12-part capacity overflow "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("gzip roundtrip failed");
console.log("CINEMA_SEAT_GLOW_V46_OK",JSON.stringify({fixedReferences:wrong,validReferences:(html.match(/\bcinemaSeatGlowMaterial\b/g)||[]).length,unresolvedGlowNames,html:html.length,packed:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("MAIN_JS_SYNTAX_OK; GLOW_IDENTIFIER_SCAN_OK; GZIP_12_PART_ROUNDTRIP_OK.");
