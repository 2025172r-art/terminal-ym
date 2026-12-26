const fs=require('fs'),zlib=require('zlib'),vm=require('vm');
const parts=Array.from({length:12},(_,i)=>'public/classroom_payload.part-'+String(i+1).padStart(2,'0')+'.b64');
let encoded='';
for(const p of parts){if(!fs.existsSync(p))throw new Error('Missing payload part: '+p);encoded+=fs.readFileSync(p,'utf8').trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,'base64')).toString('utf8');
const old="function createWorld(){\n  const canvas=$('world');const renderer=";
const replacement=`function createWorld(){
  let canvas=$('world');
  if(!(canvas instanceof HTMLCanvasElement)){
    const previous=document.getElementById('world');
    if(previous)previous.remove();
    canvas=document.createElement('canvas');
    canvas.id='world';
    canvas.setAttribute('aria-label','3Dオンラインワールド');
    canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;';
    const host=document.body||document.documentElement;
    if(!host)throw new Error('3Dキャンバスを配置するHTML領域が見つかりません。');
    host.insertBefore(canvas,host.firstChild);
  }
  const renderer=`;
const count=html.split(old).length-1;
if(count!==1)throw new Error('Expected one createWorld canvas initialization site, found '+count);
html=html.replace(old,replacement);
if(!html.includes("canvas.setAttribute('aria-label','3Dオンラインワールド')"))throw new Error('Canvas fallback was not inserted.');
if(!html.includes("const renderer=new THREE.WebGLRenderer({canvas,antialias:true"))throw new Error('Renderer initialization was unexpectedly changed.');

let p=0,n=0,mainParsed=false;
while((p=html.indexOf('<script',p))>=0){
  const tagEnd=html.indexOf('>',p),end=html.indexOf('</script>',tagEnd+1);
  if(tagEnd<0||end<0)throw new Error('Malformed script tag at '+p);
  const attrs=html.slice(p,tagEnd),code=html.slice(tagEnd+1,end);n++;
  if(!/\\bsrc\\s*=/.test(attrs)&&code.trim()){
    new vm.Script(code,{filename:'delivered-inline-script-'+n+'.js'});
    mainParsed=true;
    console.log('DELIVERED_INLINE_SCRIPT_PARSE_OK',n,code.length);
  }
  p=end+9;
}
if(!mainParsed)throw new Error('No inline application script was parsed.');
for(const token of ['cinemaStairTreadMat','function extractCinemaYoutubeId(raw)','function queueCinemaYoutubeUrl()','id="cinema-embed-url"','id="cinema-embed-submit"','cinSeatGlowMaterial'])
  if(!html.includes(token))throw new Error('Existing feature missing: '+token);

const packed=zlib.gzipSync(Buffer.from(html,'utf8'),{level:9,mtime:0}).toString('base64');
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error('Payload capacity exceeded: '+packed.length);
let offset=0;
for(let i=0;i<parts.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(parts[i],chunk);offset+=capacities[i];}
const roundtrip=zlib.gunzipSync(Buffer.from(parts.map(p=>fs.readFileSync(p,'utf8').trim()).join(''),'base64')).toString('utf8');
if(roundtrip!==html)throw new Error('12-part gzip roundtrip failed.');

const indexPath='public/index.html';
let index=fs.readFileSync(indexPath,'utf8');
const oldVersion='20261226-cinema-visible-stairs-youtube-v59';
if(!index.includes(oldVersion))throw new Error('Expected current payload cache token was not found.');
index=index.replaceAll(oldVersion,'20261226-cinema-canvas-null-guard-v70');
fs.writeFileSync(indexPath,index);

for(const p of ['.github/scripts/fix-null-world-canvas-v70.js','.github/workflows/fix-null-world-canvas-v70.yml'])if(fs.existsSync(p))fs.unlinkSync(p);
console.log('WORLD_CANVAS_FALLBACK_V70_OK',JSON.stringify({htmlBytes:Buffer.byteLength(html),packedBytes:packed.length,parts:parts.length,removedInvalidElement:true,canvasFallbackAdded:true}));
console.log('EXISTING_CINEMA_STAIRS_AND_YOUTUBE_URL_FEATURES_PRESERVED; DELIVERED_SCRIPT_PARSE_OK; GZIP_ROUNDTRIP_OK.');
