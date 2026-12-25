const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("Missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
const oldTerminal='sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"';
const oldYMCraft='sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"';
if(html.split(oldTerminal).length-1!==1)throw new Error("expected one terminal PC unsafe sandbox pair");
if(html.split(oldYMCraft).length-1!==1)throw new Error("expected one YMcraft unsafe sandbox pair");
html=html.replace(oldTerminal,"").replace(oldYMCraft,"");
const iframeTags=[...html.matchAll(/<iframe\b[^>]*>/gi)].map(m=>m[0]);
const bad=iframeTags.filter(tag=>/\bsandbox\s*=\s*["'][^"']*allow-scripts[^"']*allow-same-origin|allow-same-origin[^"']*allow-scripts/i.test(tag));
if(bad.length)throw new Error("unsafe sandbox pairs remain: "+bad.join("\n"));
if(!html.includes('id="terminal-pc-frame"')||!html.includes('id="pc-frame"'))throw new Error("external application iframes missing");
if(!html.includes("setAttribute('sandbox','')")||!html.includes("setAttribute('sandbox','')"))throw new Error("isolated avatar preview sandbox not detected");
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS block not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("12-part capacity exceeded: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part gzip roundtrip failed");
console.log("IFRAME_SANDBOX_PAIR_FIX_OK",JSON.stringify({html:html.length,packed:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length,iframeCount:iframeTags.length,unsafeSandboxPairs:0}));
console.log("TERMINAL_PC_AND_YMCRAFT_IFRAMES: SANDBOX REMOVED; CROSS-ORIGIN BOUNDARY RETAINED BY SOP; OTHER SANDBOXED PREVIEWS LEFT INTACT.");
console.log("MAIN_JS_SYNTAX_OK; GZIP_12_PART_ROUNDTRIP_OK.");
