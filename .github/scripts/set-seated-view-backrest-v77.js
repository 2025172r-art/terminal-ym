const fs=require('fs'),zlib=require('zlib'),vm=require('vm');
const parts=Array.from({length:12},(_,i)=>'public/classroom_payload.part-'+String(i+1).padStart(2,'0')+'.b64');
let encoded='';for(const p of parts){if(!fs.existsSync(p))throw new Error('Missing '+p);encoded+=fs.readFileSync(p,'utf8').trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,'base64')).toString('utf8');
function replaceOnce(before,after,label){
  const count=html.split(before).length-1;
  if(count!==1)throw new Error(label+': expected 1 match, found '+count);
  html=html.replace(before,after);
}
replaceOnce(
  'for(let i=0;i<3;i++)addSoftFurnitureCushion(g,1.18,.96,.34,-1.18+i*1.18,1.38,-.39,accent,false);',
  'for(let i=0;i<3;i++){const backrest=addSoftFurnitureCushion(g,1.18,.96,.34,-1.18+i*1.18,1.38,-.39,accent,false);backrest.userData.seatBackrest=true;}',
  'sofa backrests'
);
replaceOnce(
  'addSoftFurnitureCushion(g,.98,1.02,.25,0,1.5,-.34,seat,false);',
  'const backrest=addSoftFurnitureCushion(g,.98,1.02,.25,0,1.5,-.34,seat,false);backrest.userData.seatBackrest=true;',
  'chair backrest'
);
replaceOnce(
  'addSoftFurnitureCushion(bankGroup,.86,1.16,.22,localX,1.57,.47,cinBackMat,false);',
  'const backrest=addSoftFurnitureCushion(bankGroup,.86,1.16,.22,localX,1.57,.47,cinBackMat,false);backrest.userData.seatBackrest=true;',
  'cinema backrest'
);
const registration='function registerSeat(seatId,mesh,group,type=\'chair\',index=0){';
const helper=`function getSeatBackrestCameraHeight(seat){
  if(seat?.group){
    seat.group.updateMatrixWorld(true);
    let totalY=0,count=0;
    seat.group.traverse(object=>{
      if(!object.userData?.seatBackrest)return;
      const bounds=new THREE.Box3().setFromObject(object);
      if(bounds.isEmpty())return;
      totalY+=(bounds.min.y+bounds.max.y)/2;
      count++;
    });
    if(count)return totalY/count;
  }
  return Math.max(1.25,(Number(seat?.avatarYOffset)||0)+1.3);
}
${registration}`;
replaceOnce(registration,helper,'seat backrest camera helper');
replaceOnce(
  "state.camera.position.set(seat.x,Math.max(1.25,(seat.avatarYOffset||0)+1.3),seat.z);state.camera.rotation.set(state.pitch,state.yaw,0);",
  "const seatedCameraY=getSeatBackrestCameraHeight(seat);state.camera.position.set(seat.x,seatedCameraY,seat.z);state.camera.rotation.set(state.pitch,state.yaw,0);",
  'seated camera height'
);
let p=0,n=0,parsed=false;
while((p=html.indexOf('<script',p))>=0){
  const a=html.indexOf('>',p),e=html.indexOf('</script>',a+1);
  if(a<0||e<0)throw new Error('Malformed script tag');
  const attrs=html.slice(p,a),code=html.slice(a+1,e);n++;
  if(!/\\bsrc\\s*=/.test(attrs)&&code.trim()){new vm.Script(code,{filename:'delivered-inline-script-'+n+'.js'});parsed=true;console.log('DELIVERED_INLINE_SCRIPT_PARSE_OK',n,code.length);}
  p=e+9;
}
if(!parsed)throw new Error('Application inline script missing');
for(const token of ['function getSeatBackrestCameraHeight(seat)','backrest.userData.seatBackrest=true;','const seatedCameraY=getSeatBackrestCameraHeight(seat);'])
  if(!html.includes(token))throw new Error('Missing seated view patch: '+token);
for(const token of ['cinemaStairTreadMat','function extractCinemaYoutubeId(raw)','id="cinema-embed-url"','cinemaVisibleStairTreadCount++;','canvas.setAttribute(\'aria-label\',\'3Dオンラインワールド\')'])
  if(!html.includes(token))throw new Error('Existing feature was not preserved: '+token);
const packed=zlib.gzipSync(Buffer.from(html,'utf8'),{level:9,mtime:0}).toString('base64');
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error('12-part payload capacity exceeded');
let offset=0;for(let i=0;i<parts.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(parts[i],chunk);offset+=capacities[i];}
const roundtrip=zlib.gunzipSync(Buffer.from(parts.map(p=>fs.readFileSync(p,'utf8').trim()).join(''),'base64')).toString('utf8');
if(roundtrip!==html)throw new Error('12-part gzip roundtrip failed');
let index=fs.readFileSync('public/index.html','utf8');
const current='20261226-cinema-canvas-stair-count-v72';
if(!index.includes(current))throw new Error('Expected current cache token v72 not found');
index=index.replaceAll(current,'20261226-seated-view-backrest-v77');
fs.writeFileSync('public/index.html',index);
for(const p of ['.github/scripts/set-seated-view-backrest-v77.js','.github/workflows/set-seated-view-backrest-v77.yml'])if(fs.existsSync(p))fs.unlinkSync(p);
console.log('SEATED_VIEW_ALIGNED_TO_BACKREST_V77',JSON.stringify({htmlBytes:Buffer.byteLength(html),packedBytes:packed.length,parts:parts.length,seatTypes:['chair','cinema','sofa'],fallback:'existing camera height if no backrest metadata'}));
console.log('DELIVERED_SCRIPT_PARSE_OK; EXISTING_CINEMA_STAIRS_YOUTUBE_CANVAS_FEATURES_PRESERVED; GZIP_ROUNDTRIP_OK.');
