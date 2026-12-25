const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
const htmlPath="public/index.html";
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
const wrong=(html.match(/\bcinSeatMat\b/g)||[]).length;
if(wrong<1)throw new Error("expected cinema material identifier typo; found 0");
html=html.replace(/\bcinSeatMat\b/g,"cinemaSeatMat");
if(/\bcinSeatMat\b/.test(html))throw new Error("unfixed cinSeatMat identifier remains");
const scriptMarker="const SUPABASE_URL",at=html.indexOf(scriptMarker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
if((html.match(/\bcinemaSeatMat\b/g)||[]).length<3)throw new Error("cinemaSeatMat references unexpectedly missing");
let index=fs.readFileSync(htmlPath,"utf8");
if(!index.includes("20261225-cinema-auditorium-steps-v37"))throw new Error("expected v37 cache key not found");
index=index.replaceAll("20261225-cinema-auditorium-steps-v37","20261225-cinema-auditorium-steps-v38");
fs.writeFileSync(htmlPath,index);
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("payload too large "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("gzip roundtrip failed");
console.log("CINEMA_MATERIAL_SCOPE_FIX_OK",JSON.stringify({wrongIdentifiersFixed:wrong,remainingWrong:(html.match(/\bcinSeatMat\b/g)||[]).length,correctIdentifiers:(html.match(/\bcinemaSeatMat\b/g)||[]).length,htmlLength:html.length,packedLength:packed.length}));
console.log("MAIN_JS_SYNTAX_OK; 12_PART_GZIP_ROUNDTRIP_OK; CACHE_V38_SET");
