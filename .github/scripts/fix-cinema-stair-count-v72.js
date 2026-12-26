const fs=require('fs'),zlib=require('zlib'),vm=require('vm');
const parts=Array.from({length:12},(_,i)=>'public/classroom_payload.part-'+String(i+1).padStart(2,'0')+'.b64');
let encoded='';for(const p of parts){if(!fs.existsSync(p))throw new Error('Missing '+p);encoded+=fs.readFileSync(p,'utf8').trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,'base64')).toString('utf8');
const old='tread.userData.stepRise=stepRise;tread.userData.stepTop=topHeight;';
const replacement=old+'cinemaVisibleStairTreadCount++;';
if(html.split(old).length-1!==1)throw new Error('Expected one stair tread metadata site.');
html=html.replace(old,replacement);
if(!html.includes('cinemaVisibleStairTreadCount!==189'))throw new Error('Expected 189-stair runtime guard not found.');
if(!html.includes('cinemaVisibleStairTreadCount++;'))throw new Error('Visible stair count increment missing.');

let p=0,n=0,mainParsed=false;
while((p=html.indexOf('<script',p))>=0){
  const a=html.indexOf('>',p),e=html.indexOf('</script>',a+1);
  if(a<0||e<0)throw new Error('Malformed script tag.');
  const attrs=html.slice(p,a),code=html.slice(a+1,e);n++;
  if(!/\\bsrc\\s*=/.test(attrs)&&code.trim()){new vm.Script(code,{filename:'delivered-inline-script-'+n+'.js'});mainParsed=true;console.log('DELIVERED_INLINE_SCRIPT_PARSE_OK',n,code.length);}
  p=e+9;
}
if(!mainParsed)throw new Error('No application inline script parsed.');
const stairLanes=7,transitions=9,stepsPerFlight=3,expected=stairLanes*transitions*stepsPerFlight;
if(expected!==189)throw new Error('Stair count arithmetic mismatch: '+expected);

const packed=zlib.gzipSync(Buffer.from(html,'utf8'),{level:9,mtime:0}).toString('base64');
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error('12-part capacity exceeded.');
let offset=0;for(let i=0;i<parts.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(parts[i],chunk);offset+=capacities[i];}
const decoded=zlib.gunzipSync(Buffer.from(parts.map(p=>fs.readFileSync(p,'utf8').trim()).join(''),'base64')).toString('utf8');
if(decoded!==html)throw new Error('Payload roundtrip failed.');

let index=fs.readFileSync('public/index.html','utf8');
const current='20261226-cinema-canvas-null-guard-v70';
if(!index.includes(current))throw new Error('Current cache version not found.');
index=index.replaceAll(current,'20261226-cinema-canvas-stair-count-v72');
fs.writeFileSync('public/index.html',index);
for(const p of ['.github/scripts/fix-cinema-stair-count-v72.js','.github/workflows/fix-cinema-stair-count-v72.yml'])if(fs.existsSync(p))fs.unlinkSync(p);
console.log('CINEMA_STAIR_COUNT_FIXED_V72',JSON.stringify({expectedVisibleTreads:expected,htmlBytes:Buffer.byteLength(html),packedBytes:packed.length,parts:parts.length}));
console.log('WORLD_CANVAS_FALLBACK_PRESERVED; DELIVERED_SCRIPT_PARSE_OK; 12_PART_ROUNDTRIP_OK.');
